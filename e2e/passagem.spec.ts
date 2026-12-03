import { randomUUID } from "node:crypto";

import { test as base, expect, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";
import { addDays, todayInSaoPaulo } from "@/features/handovers/saoPaulo";

import { hasRing } from "../test/styleProbe";
import {
  buildInviteUrl,
  countCorrections,
  E2E_BASE_URL,
  handoverItemsOf,
  handoverOf,
  insertHandover,
  insertHandoverItem,
  insertInvite,
  insertItem,
  insertSector,
  insertShift,
  insertUser,
  openE2eDb,
  userIdByEmail,
} from "./db";
import {
  contrastOf,
  distanceFromBottom,
  ringOf,
  setStoredTheme,
  tokenColor,
} from "./estilo";
import { completeFirstProfile } from "./helpers";

const PASSWORD = "senha-de-teste-123";

// Determinismo (F3-14): o servidor do E2E usa o relógio de verdade, então todo
// cenário usa um turno 00:00–23:59 e abre /passagens/nova com ?turno=&data= de
// hoje em São Paulo. Só o cenário (f) passa pelo cartão do Início (que sugere o
// turno pelo relógio) e funciona com um único turno, em qualquer hora.
const SHIFT_START = "00:00";
const SHIFT_END = "23:59";

// Mesma estratégia dos outros specs: o app roda em produção (`next start`) com
// rate limit, então cada teste usa um IP próprio (x-forwarded-for). A base
// aleatória evita colidir com os IPs de auth.spec.ts e cadastros.spec.ts.
const ipPrefix = `10.${Math.floor(Math.random() * 200) + 20}.${Math.floor(Math.random() * 250)}`;
let nextClientIp = 1;

const test = base.extend<{ clientIp: string }>({
  // biome-ignore lint/correctness/noEmptyPattern: o Playwright exige o padrão de desestruturação.
  clientIp: async ({}, use) => {
    await use(`${ipPrefix}.${nextClientIp++}`);
  },
  extraHTTPHeaders: async ({ clientIp }, use) => {
    await use({ "x-forwarded-for": clientIp });
  },
});

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

// O Next mantém a página anterior escondida na navegação (Activity): getByText
// também casa texto escondido e o modo estrito reprova. Sempre só o visível.
function text(page: Page, ...args: Parameters<Page["getByText"]>) {
  return page.getByText(...args).filter({ visible: true });
}

function unique(): string {
  return randomUUID().slice(0, 8);
}

function uniqueEmail(): string {
  return `e2e-${randomUUID()}@example.com`;
}

async function signUpWithInviteToken(
  page: Page,
  token: string,
  person: { name: string; email: string },
) {
  await page.goto(buildInviteUrl(E2E_BASE_URL, token));
  await expect(
    page.getByRole("heading", { name: "Você foi convidado" }),
  ).toBeVisible();
  await page.getByLabel("Nome").fill(person.name);
  await page.getByLabel("E-mail").fill(person.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/bem-vindo$/);
}

// Cadastra um operador do setor pelo convite e deixa a sessão aberta no Início.
async function signUpOperator(
  page: Page,
  sectorId: string,
  name: string,
): Promise<string> {
  const email = uniqueEmail();
  const { token } = await insertInvite(db, { role: "operator", sectorId });
  await signUpWithInviteToken(page, token, { name, email });
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
  return email;
}

async function signUpAdmin(page: Page, name: string): Promise<void> {
  const { token } = await insertInvite(db, { role: "admin" });
  await signUpWithInviteToken(page, token, { name, email: uniqueEmail() });
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
}

// Setor com um turno 00:00–23:59 e três itens: dois de controle e um de estoque.
async function seedSector() {
  const sector = await insertSector(db, `Setor ${unique()}`);
  const shift = await insertShift(db, {
    sectorId: sector.id,
    name: "Turno Dia",
    startsAt: SHIFT_START,
    endsAt: SHIFT_END,
  });
  const net = await insertItem(db, {
    sectorId: sector.id,
    name: "Rede de proteção",
    unit: "rolo",
    kind: "control",
  });
  const tape = await insertItem(db, {
    sectorId: sector.id,
    name: "Fita de arqueação",
    unit: "unidade",
    kind: "control",
  });
  const stretch = await insertItem(db, {
    sectorId: sector.id,
    name: "Stretch",
    unit: "rolo",
    kind: "stock",
  });
  return {
    sector,
    shift,
    net,
    tape,
    stretch,
    today: todayInSaoPaulo(new Date()),
  };
}

function newHandoverPath(data: {
  shift: { id: string };
  today: string;
}): string {
  return `/passagens/nova?turno=${data.shift.id}&data=${data.today}`;
}

const HANDOVER_PATH = /\/passagens\/[0-9a-f-]{36}$/;

// "2 rolo": no resumo restilizado o valor e a unidade podem ser elementos irmãos, com ou sem espaço entre eles.
function quantity(page: Page, value: number, unit: string) {
  return text(page, new RegExp(`^${value}\\s*${unit}$`));
}

type Ref = Parameters<typeof handoverOf>[1];

// A observação de um item como o banco a guarda: undefined = a passagem ainda não existe; null = sem observação (null e "" são o mesmo).
async function noteOf(
  ref: Ref,
  itemId: string,
): Promise<string | null | undefined> {
  const found = await handoverOf(db, ref);
  if (!found) return undefined;
  const line = (await handoverItemsOf(db, found.id)).find(
    (row) => row.itemId === itemId,
  );
  return line?.note ? line.note : null;
}

// Rascunho de hoje já salvo, com a observação na Rede de proteção (o estado "salva" da observação).
async function seedDraftWithNote(
  data: Awaited<ReturnType<typeof seedSector>>,
  note: string,
  updatedBy: string,
) {
  const draft = await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
    status: "draft",
    updatedBy,
  });
  await insertHandoverItem(db, {
    handoverId: draft.id,
    itemId: data.net.id,
    quantity: 2,
    note,
  });
  return draft;
}

// Passagem entregue por `deliveredBy` com uma contagem e os dois textos.
async function seedDeliveredHandover(
  data: Awaited<ReturnType<typeof seedSector>>,
  deliveredBy: string,
  extra: { confirmedBy?: string } = {},
) {
  const status = extra.confirmedBy ? "confirmed" : "delivered";
  const created = await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
    status,
    deliveredBy,
    ...(extra.confirmedBy ? { confirmedBy: extra.confirmedBy } : {}),
    nextShiftText: "Conferir o lacre do ULD 12",
    occurrencesText: "Carga atrasada no portão 3",
    shiftNameSnapshot: "Turno Dia",
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: data.net.id,
    quantity: 2,
    note: "Rasgada na ponta",
    snapshot: true,
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: data.tape.id,
    quantity: 0,
    snapshot: true,
  });
  await insertHandoverItem(db, {
    handoverId: created.id,
    itemId: data.stretch.id,
    quantity: 12,
    snapshot: true,
  });
  return created;
}

test("(a) operador preenche, recarrega e vê tudo salvo (a observação já como 'salva'), e entrega o turno", async ({
  page,
}) => {
  // O rail e o status completo ("Último salvamento às…") só aparecem com 1080 de área útil: 1440 de janela.
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };

  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  // Abrir o formulário não cria nada (GET nunca escreve) e nada começa vazio.
  await expect(page.getByRole("status")).toContainText("Nada salvo ainda.");
  expect(await handoverOf(db, ref)).toBeNull();
  const net = page.getByLabel("Quantidade de Rede de proteção");
  await expect(net).toHaveValue("0");
  await expect(
    page.getByRole("button", { name: "Diminuir Rede de proteção" }),
  ).toBeDisabled();

  // Controle: −/+ e observação (o ✓ confirma e o campo vira o bloco "salva").
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Diminuir Rede de proteção" }).click();
  await expect(net).toHaveValue("2");
  await page
    .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
    .click();
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Rasgada na ponta");
  await page
    .getByRole("button", { name: "Salvar observação de Rede de proteção" })
    .click();
  const savedNote = page.getByLabel("Editar observação de Rede de proteção", {
    exact: true,
  });
  await expect(savedNote).toContainText("Rasgada na ponta");

  // Estoque: digitado, e o campo vazio ao sair vira 0.
  const stretch = page.getByLabel("Quantidade de Stretch");
  await stretch.fill("12");
  await stretch.blur();
  const tape = page.getByLabel("Quantidade de Fita de arqueação");
  await tape.fill("");
  await tape.blur();
  await expect(tape).toHaveValue("0");

  // Os dois textos.
  await page
    .getByLabel("Ocorrências do turno")
    .fill("Carga atrasada no portão 3");
  const nextShift = page.getByLabel("Fica para o próximo turno");
  await nextShift.fill("Conferir o lacre do ULD 12");
  await nextShift.blur();
  await expect(page.getByRole("status")).toContainText("Salvo às");

  // Salvou de verdade: o banco já tem o rascunho com os textos e a observação.
  await expect
    .poll(async () => (await handoverOf(db, ref))?.nextShiftText)
    .toBe("Conferir o lacre do ULD 12");
  expect((await handoverOf(db, ref))?.status).toBe("draft");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");

  // Recarrega: tudo continua lá, e a observação volta no estado "salva" (nunca como campo aberto).
  await page.reload();
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "2",
  );
  await expect(savedNote).toContainText("Rasgada na ponta");
  await expect(
    page.getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Quantidade de Stretch")).toHaveValue("12");
  await expect(page.getByLabel("Ocorrências do turno")).toHaveValue(
    "Carga atrasada no portão 3",
  );
  await expect(page.getByLabel("Fica para o próximo turno")).toHaveValue(
    "Conferir o lacre do ULD 12",
  );
  await expect(page.getByRole("status")).toContainText("Último salvamento às");

  // Entrega: o toast, o resumo na ordem do briefing.
  await page.getByRole("button", { name: "Entregar turno" }).click();
  await expect(text(page, "Turno entregue.")).toBeVisible();
  await expect(page).toHaveURL(HANDOVER_PATH);
  // `exact: true` (Task 16): o rail "Entrega" também diz "Aguardando recebimento.", e `getByText` por substring acharia dois.
  await expect(
    text(page, "Aguardando recebimento", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Fica para o próximo turno" }),
  ).toBeVisible();
  await expect(text(page, "Conferir o lacre do ULD 12")).toBeVisible();
  await expect(text(page, "Rasgada na ponta")).toBeVisible();
  await expect(text(page, "Carga atrasada no portão 3")).toBeVisible();
  // O item zerado fica recolhido.
  await expect(text(page, "Demais itens: 0 (1)")).toBeVisible();

  const delivered = await handoverOf(db, ref);
  expect(delivered?.status).toBe("delivered");
  expect(delivered?.deliveredBy).toBe(await userIdByEmail(db, email));
  // A observação e as quantidades foram junto.
  const lines = await handoverItemsOf(db, delivered?.id ?? "");
  expect(lines.find((line) => line.itemId === data.net.id)).toMatchObject({
    quantity: 2,
    note: "Rasgada na ponta",
  });
  expect(lines.find((line) => line.itemId === data.stretch.id)).toMatchObject({
    quantity: 12,
  });
});

test("(b) outra pessoa do setor vê a passagem no Início, lê o resumo e confirma o recebimento", async ({
  page,
}) => {
  const data = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Ana Teste",
  });
  const created = await seedDeliveredHandover(data, ana.id);
  const bia = await signUpOperator(page, data.sector.id, "Bia Teste");

  // Início: o cartão no topo, com o que fica para o próximo turno.
  await expect(
    page.getByRole("heading", { name: "Passagem para confirmar" }),
  ).toBeVisible();
  // Âncoras: a mesma frase aparece no cartão "Passagem do meu turno" com
  // ". Aguardando recebimento." no fim, quando o turno sugerido é o de hoje.
  await expect(
    text(page, /^Entregue às \d{2}:\d{2} por Ana Teste$/),
  ).toBeVisible();
  await expect(text(page, "Conferir o lacre do ULD 12")).toBeVisible();
  await page.getByRole("link", { name: "Ver passagem" }).first().click();
  await expect(page).toHaveURL(`/passagens/${created.id}`);

  // Resumo: quem recebe pode confirmar.
  await expect(
    text(page, "Aguardando recebimento", { exact: true }),
  ).toBeVisible();
  await expect(text(page, "Rede de proteção")).toBeVisible();
  await expect(quantity(page, 2, "rolo")).toBeVisible();
  await page
    .getByLabel("Observação do recebimento (opcional)")
    .fill("Tudo conferido");
  await page.getByRole("button", { name: "Confirmar recebimento" }).click();
  await expect(text(page, "Recebimento confirmado.")).toBeVisible();
  await expect(text(page, "Confirmada por Bia Teste")).toBeVisible();
  await expect(
    text(page, "Observação do recebimento: Tudo conferido"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar recebimento" }),
  ).toHaveCount(0);

  const confirmed = await handoverOf(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  });
  expect(confirmed?.status).toBe("confirmed");
  expect(confirmed?.confirmedBy).toBe(await userIdByEmail(db, bia));

  // Confirmada: o cartão sai do Início.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Passagem para confirmar" }),
  ).toHaveCount(0);
});

test("(c) quem entregou o turno não vê 'Confirmar recebimento' nem o cartão no Início", async ({
  page,
}) => {
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const created = await seedDeliveredHandover(
    data,
    await userIdByEmail(db, email),
  );

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Passagem do meu turno" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Passagem para confirmar" }),
  ).toHaveCount(0);

  await page.goto(`/passagens/${created.id}`);
  await expect(
    text(
      page,
      "Você entregou este turno. Outra pessoa do setor confirma o recebimento.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar recebimento" }),
  ).toHaveCount(0);
  // Quem entregou ainda corrige, até alguém confirmar.
  await expect(
    page.getByRole("link", { name: "Corrigir", exact: true }),
  ).toBeVisible();
});

test("(d) operador de outro setor não vê a passagem nem o setor alheio", async ({
  page,
}) => {
  const mine = await seedSector();
  const theirs = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: theirs.sector.id,
    name: "Ana Teste",
  });
  const created = await seedDeliveredHandover(theirs, ana.id);
  await signUpOperator(page, mine.sector.id, "Caio Teste");

  // A passagem de outro setor é "Página não encontrada", nunca "sem permissão".
  await page.goto(`/passagens/${created.id}`);
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
  await expect(text(page, "Conferir o lacre do ULD 12")).toHaveCount(0);

  // Montar a URL de nova passagem com o setor e o turno alheios não funciona:
  // a tela é do setor dele.
  await page.goto(
    `/passagens/nova?turno=${theirs.shift.id}&data=${theirs.today}&setor=${theirs.sector.id}`,
  );
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  await expect(text(page, mine.sector.name)).toBeVisible();
  await expect(text(page, theirs.sector.name)).toHaveCount(0);

  // O histórico também é só do setor dele, e não tem seletor de setor.
  await page.goto(`/passagens?setor=${theirs.sector.id}&situacao=aguardando`);
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await expect(text(page, /Entregue por Ana Teste/)).toHaveCount(0);
  await expect(page.getByRole("radiogroup", { name: "Setor" })).toHaveCount(0);
});

test("(e) admin escolhe o setor, corrige a confirmada com motivo e o histórico mostra 'Corrigida'", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Ana Teste",
  });
  const bia = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Bia Teste",
  });
  const created = await seedDeliveredHandover(data, ana.id, {
    confirmedBy: bia.id,
  });
  // Outro setor ativo, aberto primeiro: clicar no setor já selecionado não faz
  // nada, e sem isso o teste dependeria da ordem alfabética dos nomes.
  const decoy = await insertSector(db, `Setor ${unique()}`);
  await signUpAdmin(page, "Dora Admin");
  await page.goto(`/?setor=${decoy.id}`);

  // O seletor de setor fica no Início; a escolha é lembrada no histórico.
  const picker = page.getByRole("radiogroup", { name: "Setor" });
  await expect(picker.getByRole("radio", { name: decoy.name })).toBeChecked();
  await picker.getByRole("radio", { name: data.sector.name }).click();
  await expect(page).toHaveURL(`/?setor=${data.sector.id}`);
  await expect(
    page
      .getByRole("radiogroup", { name: "Setor" })
      .getByRole("radio", { name: data.sector.name }),
  ).toBeChecked();

  await page.goto("/passagens");
  await expect(
    page
      .getByRole("radiogroup", { name: "Setor" })
      .getByRole("radio", { name: data.sector.name }),
  ).toBeChecked();
  const row = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: "Confirmada por Bia Teste" });
  await expect(row).toContainText("Entregue por Ana Teste");
  await expect(row).not.toContainText("Corrigida");
  await row.getByRole("link", { name: /^Abrir passagem/ }).click();
  await expect(page).toHaveURL(`/passagens/${created.id}`);

  // Corrigir com motivo: o hero, o rail sem alteração, o selo "Era 2" e o erro do motivo com foco; o digitado fica.
  await page.getByRole("link", { name: "Corrigir com motivo" }).click();
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  await expect(text(page, "Nenhuma alteração ainda")).toBeVisible();
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(text(page, "Era 2", { exact: true })).toBeVisible();
  await expect(text(page, "1 campo alterado")).toBeVisible();
  await page
    .getByLabel("Fica para o próximo turno")
    .fill("Lacre do ULD 12 conferido");
  await expect(text(page, "2 campos alterados")).toBeVisible();
  await page.getByRole("button", { name: "Registrar correção" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Informe o motivo da correção." }),
  ).toBeVisible();
  // O foco vai ao motivo (PD-E17) e o que foi digitado continua lá.
  await expect(page.getByLabel("Motivo da correção")).toBeFocused();
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "3",
  );
  expect(await countCorrections(db, created.id)).toBe(0);

  await page.getByLabel("Motivo da correção").fill("Contagem errada");
  await page.getByRole("button", { name: "Registrar correção" }).click();
  await expect(text(page, "Correção registrada.")).toBeVisible();
  await expect(page).toHaveURL(`/passagens/${created.id}`);

  // O resumo mostra os valores corrigidos, o selo e a linha do tempo.
  await expect(text(page, "Corrigida", { exact: true })).toBeVisible();
  await expect(quantity(page, 3, "rolo")).toBeVisible();
  await expect(text(page, "Lacre do ULD 12 conferido").first()).toBeVisible();
  const entry = page
    .getByRole("listitem")
    .filter({ hasText: "Rede de proteção: quantidade" });
  await expect(entry).toContainText(/2\s*(→\s*)?3/);
  await expect(text(page, "Motivo: Contagem errada").first()).toBeVisible();
  expect(await countCorrections(db, created.id)).toBe(2);

  // O histórico também mostra "Corrigida".
  await page.goto("/passagens");
  await expect(
    page
      .getByRole("main")
      .getByRole("listitem")
      .filter({ hasText: "Confirmada por Bia Teste" }),
  ).toContainText("Corrigida");
});

test("(f) o cartão do Início vai de 'Começar passagem' a 'Continuar passagem' depois do primeiro salvamento", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Davi Teste");

  await expect(
    page.getByRole("heading", { name: "Passagem do meu turno" }),
  ).toBeVisible();
  await expect(
    text(page, "Turno sugerido pelo horário de agora."),
  ).toBeVisible();
  await expect(text(page, "Turno Dia")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Continuar passagem" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Começar passagem" }).click();

  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  const occurrences = page.getByLabel("Ocorrências do turno");
  await occurrences.fill("Primeiro registro do turno");
  await occurrences.blur();
  await expect(page.getByRole("status")).toContainText("Salvo às");

  // Risco aceito: entre 11:59 e 12:00 (São Paulo) a sugestão troca de dia.
  await page.goto("/");
  await expect(text(page, /Rascunho salvo às/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Começar passagem" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Continuar passagem" }).click();
  await expect(page.getByLabel("Ocorrências do turno")).toHaveValue(
    "Primeiro registro do turno",
  );
});

test("(g) PT-D1: a observação digitada sem ✓ nem Enter vai junto ao entregar, e recarregar avisa", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
    .click();
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Digitada e nunca confirmada");

  // Recarregar ou fechar a aba com texto ainda não confirmado avisa (PD-E6).
  const warning = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await warning;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  expect(page.isClosed()).toBe(false);

  // Entregar confirma o que estiver aberto: nada do que foi digitado se perde.
  await page.getByRole("button", { name: "Entregar turno" }).click();
  await expect(page).toHaveURL(HANDOVER_PATH);
  await expect(text(page, "Digitada e nunca confirmada")).toBeVisible();
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  expect((await handoverOf(db, ref))?.status).toBe("delivered");
  expect(await noteOf(ref, data.net.id)).toBe("Digitada e nunca confirmada");
});

test("(h) PT-D1: o X e o Esc descartam sem gravar, o ✓ salva e excluir apaga com 'Desfazer'", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  await page.goto(newHandoverPath(data));
  const add = page.getByRole("button", {
    name: "Adicionar observação em Rede de proteção",
  });
  const field = page.getByRole("textbox", {
    name: "Observação de Rede de proteção",
    exact: true,
  });
  const saved = page.getByLabel("Editar observação de Rede de proteção", {
    exact: true,
  });

  // O X descarta o que foi digitado e nunca grava (o clique de verdade tira o foco do campo antes do clique).
  await add.click();
  await field.fill("Descartada pelo X");
  await page
    .getByRole("button", { name: "Cancelar observação de Rede de proteção" })
    .click();
  await expect(field).toHaveCount(0);
  await expect(add).toBeVisible();
  // Um salvamento de verdade (a quantidade) prova que o texto descartado não foi junto.
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(page.getByRole("status")).toContainText("Salvo às");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe(null);

  // O ✓ salva e o campo vira o bloco "salva".
  await add.click();
  await field.fill("Rasgada na ponta");
  await page
    .getByRole("button", { name: "Salvar observação de Rede de proteção" })
    .click();
  await expect(saved).toContainText("Rasgada na ponta");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");

  // O Esc descarta a edição: o texto salvo continua.
  await saved.click();
  await field.fill("Rasgada na ponta e mais um pouco");
  await field.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(saved).toHaveText("Rasgada na ponta");

  // Excluir apaga na hora (vai ao autosave) e o "Desfazer" repõe o texto anterior.
  await page
    .getByRole("button", { name: "Excluir observação de Rede de proteção" })
    .click();
  await expect(saved).toHaveCount(0);
  await expect(text(page, "Observação excluída.")).toBeVisible();
  await expect.poll(() => noteOf(ref, data.net.id)).toBe(null);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(saved).toContainText("Rasgada na ponta");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");
});

test("(i) o rail e a barra: só um aparece, o rail a 1440 e a barra a 1280 e a 390, sem recarregar a página", async ({
  page,
}) => {
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();

  const rail = page.locator('[data-slot="rail"]');
  const bar = page.locator('[data-slot="bar"]');
  // O corte é CSS (PD-E3): trocar a largura da janela troca a região visível na hora, sem recarregar.
  const steps = [
    { width: 1440, height: 900, railVisible: true },
    { width: 1280, height: 900, railVisible: false },
    { width: 390, height: 844, railVisible: false },
    { width: 1440, height: 900, railVisible: true },
  ];
  for (const step of steps) {
    await page.setViewportSize({ width: step.width, height: step.height });
    const where = `a ${step.width}`;
    await expect(rail, `rail ${where}`).toBeVisible({
      visible: step.railVisible,
    });
    await expect(bar, `barra ${where}`).toBeVisible({
      visible: !step.railVisible,
    });
    // Um botão e um status na árvore de acessibilidade: o escondido sai dela (`display: none`).
    await expect(
      page.getByRole("button", { name: "Entregar turno" }),
      `botão ${where}`,
    ).toHaveCount(1);
    await expect(page.getByRole("status"), `status ${where}`).toHaveCount(1);
    await expect(
      (step.railVisible ? rail : bar).getByRole("button", {
        name: "Entregar turno",
      }),
    ).toBeVisible();
    // O checklist "Antes de entregar" mora no rail do rascunho.
    await expect(
      page.getByRole("heading", { name: "Antes de entregar" }),
      `checklist ${where}`,
    ).toHaveCount(step.railVisible ? 1 : 0);
  }
});

test("(j) o toast em pílula: 48px, as cores do tema, a 24px da borda a 1440 e a 96px com a barra a 1280 e a 390", async ({
  page,
}) => {
  test.slow();
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  await seedDraftWithNote(
    data,
    "Rasgada na ponta",
    await userIdByEmail(db, email),
  );
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  const saved = page.getByLabel("Editar observação de Rede de proteção", {
    exact: true,
  });
  // Excluir a observação dispara o toast com "Desfazer" (7s: dá tempo de medir); o "Desfazer" repõe o texto para a volta seguinte.
  async function showToast() {
    await page.goto(newHandoverPath(data));
    await expect(saved).toContainText("Rasgada na ponta");
    await page
      .getByRole("button", { name: "Excluir observação de Rede de proteção" })
      .click();
    const toast = page
      .locator("[data-sonner-toast]")
      .filter({ hasText: "Observação excluída." });
    await expect(toast).toBeVisible();
    return toast;
  }
  async function undo() {
    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(saved).toContainText("Rasgada na ponta");
    // O texto de volta ao banco antes da volta seguinte recarregar a página.
    await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");
  }

  // O deslocamento: 24px sem a barra (1440); 96px com ela (1280 e 390).
  for (const { width, height, offset } of [
    { width: 1440, height: 900, offset: 24 },
    { width: 1280, height: 900, offset: 96 },
    { width: 390, height: 844, offset: 96 },
  ]) {
    await page.setViewportSize({ width, height });
    const toast = await showToast();
    await expect
      .poll(async () => Math.abs((await distanceFromBottom(toast)) - offset), {
        message: `o toast a ${width}px de janela`,
        timeout: 5_000,
      })
      .toBeLessThanOrEqual(2);
    await undo();
  }

  // O visual, nos dois temas: 48px, --primary sobre --primary-foreground, a sombra do toast e o contraste de texto normal.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    const toast = await showToast();
    const style = await toast.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        background: computed.backgroundColor,
        color: computed.color,
        shadow: computed.boxShadow,
        height: element.getBoundingClientRect().height,
      };
    });
    expect(style.background, `fundo (${theme})`).toBe(
      await tokenColor(page, "--primary"),
    );
    expect(style.color, `texto (${theme})`).toBe(
      await tokenColor(page, "--primary-foreground"),
    );
    expect(style.shadow, `sombra (${theme})`).toMatch(/0px 16px 40px/);
    expect(
      Math.abs(style.height - 48),
      `altura (${theme})`,
    ).toBeLessThanOrEqual(1);
    expect(
      await contrastOf(toast),
      `contraste (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await undo();
  }
});

test("(k) celular: a barra repousa depois do último campo e não cobre o campo em foco, nem com o teclado aberto", async ({
  page,
}) => {
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(newHandoverPath(data));
  const bar = page.locator('[data-slot="bar"]');
  await expect(bar).toBeVisible();
  await expect(
    bar.getByRole("button", { name: "Entregar turno" }),
  ).toBeVisible();

  const last = page.getByLabel("Fica para o próximo turno");
  // O Chromium sem cabeça não abre teclado: 480 de altura aproxima a janela com o teclado virtual aberto (spec §7, risco 6).
  for (const height of [844, 480]) {
    await page.setViewportSize({ width: 390, height });
    // Tira e devolve o foco: com o campo já focado o navegador não rola de novo ao mudar a altura.
    await last.blur();
    await last.focus();
    await expect(last).toBeFocused();
    await page.waitForTimeout(300); // a rolagem do foco
    const field = await last.boundingBox();
    const bottom = await bar.boundingBox();
    if (!field || !bottom) throw new Error("sem caixa do campo ou da barra");
    const overlaps =
      field.y < bottom.y + bottom.height && field.y + field.height > bottom.y;
    expect(
      overlaps,
      `a barra cobre o campo em foco a ${height}px de altura`,
    ).toBe(false);
    expect(field.y + field.height).toBeLessThanOrEqual(height);
  }
});

test("(l) Corrigir (entregue): hero, rail só com 'Ver resumo' (sem checklist), autosave e a barra no celular", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const created = await seedDeliveredHandover(
    data,
    await userIdByEmail(db, email),
  );

  await page.goto(`/passagens/${created.id}`);
  await page.getByRole("link", { name: "Corrigir", exact: true }).click();
  await expect(page).toHaveURL(`/passagens/${created.id}?editar=1`);
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  // O rail do modo edit: só o cartão de ação, sem o checklist do rascunho e sem "Entregar turno".
  const rail = page.locator('[data-slot="rail"]');
  await expect(
    page.getByRole("heading", { name: "Antes de entregar" }),
  ).toHaveCount(0);
  await expect(rail.getByRole("button", { name: "Ver resumo" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entregar turno" }),
  ).toHaveCount(0);

  // As alterações valem na hora (autosave) e o "Ver resumo" leva ao resumo já com o valor novo.
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(page.getByRole("status")).toContainText("Salvo às");
  await rail.getByRole("button", { name: "Ver resumo" }).click();
  await expect(page).toHaveURL(`/passagens/${created.id}`);
  await expect(quantity(page, 3, "rolo")).toBeVisible();

  // No celular a barra leva o mesmo botão e o rail some.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/passagens/${created.id}?editar=1`);
  await expect(
    page
      .locator('[data-slot="bar"]')
      .getByRole("button", { name: "Ver resumo" }),
  ).toBeVisible();
  await expect(rail).toBeHidden();
});

test("(m) Corrigir com motivo: com alteração, o voltar 'Resumo' e o 'Cancelar' pedem confirmação e recarregar avisa; sem alteração, saem direto", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Ana Teste",
  });
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Bruno Teste",
  });
  const created = await seedDeliveredHandover(data, ana.id, {
    confirmedBy: bruno.id,
  });
  await signUpAdmin(page, "Carla Teste");
  const correction = `/passagens/${created.id}?editar=1`;
  const summary = `/passagens/${created.id}`;
  const dialog = page.getByRole("dialog", { name: "Descartar a correção?" });
  const back = text(page, "Resumo", { exact: true });

  // Sem alteração: o voltar do hero sai direto, sem diálogo.
  await page.goto(correction);
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(summary);
  await expect(dialog).toHaveCount(0);

  // Com alteração: o voltar abre o diálogo; "Continuar corrigindo" fica e mantém o valor.
  await page.goto(correction);
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await back.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Continuar corrigindo" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(correction);
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "3",
  );

  // O "Cancelar" usa o mesmo diálogo; "Descartar correção" volta ao resumo e nada foi gravado.
  await page.getByRole("link", { name: "Cancelar", exact: true }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Descartar correção" }).click();
  await expect(page).toHaveURL(summary);
  expect(await countCorrections(db, created.id)).toBe(0);
  await expect(quantity(page, 2, "rolo")).toBeVisible();

  // Só o motivo digitado já conta: recarregar ou fechar a aba avisa (PD-E14).
  await page.goto(correction);
  await page.getByLabel("Motivo da correção").fill("Só o motivo");
  const warning = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const native = await warning;
  expect(native.type()).toBe("beforeunload");
  await native.dismiss();
  expect(page.isClosed()).toBe(false);
});

test("(n) 'Não confirmada': o bloco mantém a tinta do token e o contraste de texto normal nos temas escuro e claro", async ({
  page,
}) => {
  test.slow();
  const data = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Ana Teste",
  });
  // Uma entregue de ontem e outra mais nova de hoje no mesmo setor: a de ontem é "Não confirmada".
  const older = await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: addDays(data.today, -1),
    status: "delivered",
    deliveredBy: ana.id,
    deliveredAt: new Date(Date.now() - 2 * 24 * 3_600_000),
    shiftNameSnapshot: "Turno Dia",
  });
  await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
    status: "delivered",
    deliveredBy: ana.id,
    deliveredAt: new Date(Date.now() - 3_600_000),
    shiftNameSnapshot: "Turno Dia",
  });
  await signUpOperator(page, data.sector.id, "Bruno Teste");

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.goto(`/passagens/${older.id}`);
    const block = text(page, "Não confirmada", { exact: true });
    await expect(block).toBeVisible();
    expect(
      await block.evaluate((element) => getComputedStyle(element).color),
      `tinta do bloco (${theme})`,
    ).toBe(await tokenColor(page, "--on-pastel-warning"));
    expect(
      await contrastOf(block),
      `contraste (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
  }
});

for (const viewport of [
  { name: "celular", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const) {
  test(`(o) campos surface (${viewport.name}): 16px e o anel de foco de 2px na tinta do tom, nos dois temas`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    const data = await seedSector();
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: data.sector.id,
      name: "Ana Teste",
    });
    // Ontem: no dia de hoje o /passagens/nova já levaria para a passagem entregue.
    const delivered = await insertHandover(db, {
      sectorId: data.sector.id,
      shiftId: data.shift.id,
      operationalDate: addDays(data.today, -1),
      status: "delivered",
      deliveredBy: ana.id,
      shiftNameSnapshot: "Turno Dia",
    });
    await signUpOperator(page, data.sector.id, "Bruno Teste");

    for (const theme of ["dark", "light"] as const) {
      await setStoredTheme(page, theme);
      await page.goto(newHandoverPath(data));
      await expect(
        page.getByRole("heading", { name: "Passagem de turno" }),
      ).toBeVisible();
      const ink = await tokenColor(page, "--foreground");
      const onPastel = await tokenColor(page, "--on-pastel");

      await page
        .getByRole("button", {
          name: "Adicionar observação em Rede de proteção",
        })
        .click();
      const fields = [
        {
          label: "a observação do item",
          field: page.getByRole("textbox", {
            name: "Observação de Rede de proteção",
            exact: true,
          }),
          ring: ink,
        },
        {
          label: "as ocorrências",
          field: page.getByLabel("Ocorrências do turno"),
          ring: ink,
        },
        {
          label: "o próximo turno (cartão amarelo)",
          field: page.getByLabel("Fica para o próximo turno"),
          ring: onPastel,
        },
      ];
      for (const { label, field, ring } of fields) {
        await expect(field, `${label} (${theme})`).toHaveCSS(
          "font-size",
          "16px",
        );
        await field.focus();
        expect(
          hasRing(await ringOf(field), ring),
          `anel de 2px de ${label} (${theme})`,
        ).toBe(true);
      }

      await page.goto(`/passagens/${delivered.id}`);
      const receipt = page
        .getByLabel("Observação do recebimento (opcional)")
        .filter({ visible: true });
      await expect(receipt).toHaveCSS("font-size", "16px");
      await receipt.focus();
      expect(
        hasRing(await ringOf(receipt), ink),
        `anel de 2px da observação do recebimento (${theme})`,
      ).toBe(true);
    }
  });
}

test("(p) as artes dos vazios (itens e turnos) respondem 200 com sessão", async ({
  page,
}) => {
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  for (const seed of ["vazio-itens", "vazio-turnos"]) {
    const response = await page.request.get(`/api/avatar/v2/${seed}`);
    expect(response.status(), `a arte ${seed}`).toBe(200);
  }
});

test("(q) no cartão do setor, o turno e a data ficam na mesma linha a 1440 e empilhados a 390", async ({
  page,
}) => {
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(newHandoverPath(data));
  const shift = page.getByRole("combobox", { name: "Turno" });
  const date = page.getByLabel("Data", { exact: true });
  await expect(shift).toBeVisible();
  await expect(date).toBeVisible();

  const wide = {
    shift: await shift.boundingBox(),
    date: await date.boundingBox(),
  };
  if (!wide.shift || !wide.date)
    throw new Error("sem caixa do turno ou da data");
  // Mesma linha: as caixas se sobrepõem na vertical e a data vem à direita do turno.
  expect(wide.date.y).toBeLessThan(wide.shift.y + wide.shift.height);
  expect(wide.date.x).toBeGreaterThan(wide.shift.x + wide.shift.width - 1);

  await page.setViewportSize({ width: 390, height: 844 });
  const narrow = {
    shift: await shift.boundingBox(),
    date: await date.boundingBox(),
  };
  if (!narrow.shift || !narrow.date) {
    throw new Error("sem caixa do turno ou da data no celular");
  }
  // Empilhados: a data começa abaixo do fim do turno.
  expect(narrow.date.y).toBeGreaterThanOrEqual(
    narrow.shift.y + narrow.shift.height - 1,
  );
});

test("(r) PT-D1: no Corrigir, a observação digitada sem confirmar e o voltar 'Resumo' não perdem o texto", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const created = await seedDeliveredHandover(
    data,
    await userIdByEmail(db, email),
  );
  const summary = `/passagens/${created.id}`;

  await page.goto(`${summary}?editar=1`);
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Adicionar observação em Stretch" })
    .click();
  await page
    .getByRole("textbox", { name: "Observação de Stretch", exact: true })
    .fill("Digitada no corrigir");
  await text(page, "Resumo", { exact: true }).click();
  await expect(page).toHaveURL(summary);
  await expect(text(page, "Digitada no corrigir")).toBeVisible();
  expect(
    await noteOf(
      {
        sectorId: data.sector.id,
        shiftId: data.shift.id,
        operationalDate: data.today,
      },
      data.stretch.id,
    ),
  ).toBe("Digitada no corrigir");
});

test("(s) PT-D1: sair pelo link 'Passagens' do shell com a observação aberta não perde o texto", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  // Um primeiro salvamento cria o rascunho: o "Continuar passagem" do Início depende dele.
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(page.getByRole("status")).toContainText("Salvo às");

  await page
    .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
    .click();
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Aberta e nunca confirmada");

  // O link do shell tira a tela sem passar por "Entregar" nem pelo ✓.
  await page
    .getByRole("link", { name: "Passagens", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/passagens$/);
  await expect(
    page.getByRole("heading", { name: "Passagens", level: 1 }),
  ).toBeVisible();

  await expect
    .poll(() => noteOf(ref, data.net.id))
    .toBe("Aberta e nunca confirmada");

  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("button", { name: "Editar observação de Rede de proteção" }),
  ).toContainText("Aberta e nunca confirmada");
});

test("(t) o foco do teclado no contador e no 'Demais itens' é um contorno sólido de 2px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const outlineOf = (locator: ReturnType<Page["locator"]>) =>
    locator.evaluate((el) => {
      const style = getComputedStyle(el);
      return { style: style.outlineStyle, width: style.outlineWidth };
    });

  await page.goto(newHandoverPath(data));
  await page.getByLabel("Quantidade de Stretch").click();
  await page.keyboard.press("Tab");
  const plus = page.getByRole("button", { name: "Aumentar Stretch" });
  await expect(plus).toBeFocused();
  expect(await outlineOf(plus)).toEqual({ style: "solid", width: "2px" });

  const created = await seedDeliveredHandover(
    data,
    await userIdByEmail(db, email),
  );
  await page.goto(`/passagens/${created.id}`);
  const summary = page.locator("summary", { hasText: "Demais itens" });
  await expect(summary).toBeVisible();
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await summary.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(summary).toBeFocused();
  expect(await outlineOf(summary)).toEqual({ style: "solid", width: "2px" });
});
