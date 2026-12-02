import { randomUUID } from "node:crypto";

import {
  test as base,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";
import {
  addDays,
  formatDateBR,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";

import {
  buildInviteUrl,
  commentsOf,
  countRequestEvents,
  E2E_BASE_URL,
  forceRequestStatus,
  handoverOf,
  insertDestination,
  insertHandover,
  insertInvite,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertRequestItem,
  insertSector,
  insertShift,
  insertUser,
  openE2eDb,
  requestByDescription,
  requestOf,
} from "./db";
import {
  contrastOf,
  focusRingVisible,
  setStoredTheme,
  tokenColor,
} from "./estilo";
import { seedRequestBatch, signUpAdmin } from "./helpers";

const PASSWORD = "senha-de-teste-123";
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

// O Quadro abre com `visao=quadro` explícito: sem `visao` o Quadro e a Lista
// estão os dois no DOM (a Lista fica escondida por CSS no desktop).
const BOARD_PATH = "/solicitacoes?visao=quadro";
const BOARD_URL = /\/solicitacoes\?visao=quadro$/;

// Turno 00:00–23:59 e a data na URL: o E2E nunca depende do relógio (F3-14).
const SHIFT_START = "00:00";
const SHIFT_END = "23:59";

// Mesma estratégia dos outros specs: o app roda em produção (`next start`) com
// rate limit, então cada teste usa um IP próprio (x-forwarded-for). A base
// aleatória evita colidir com os IPs dos outros specs.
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

// Datas das fixtures sempre relativas a Date.now(): o padrão fixo da fixture
// sairia da janela de 30 dias com o tempo e daria "parada" diferente a cada dia.
// Para "status mudou na criação", passe só createdAt (a fixture copia para
// statusChangedAt): duas chamadas de ago() podem cair em milissegundos
// diferentes, e a fixture recusa 'requested' com as duas datas diferentes.
function ago(milliseconds: number): Date {
  return new Date(Date.now() - milliseconds);
}

// A coluna (ou o grupo) de um status no Quadro ou na Lista, só a visível. Por
// CSS e não por papel: com o Sheet aberto o Base UI põe aria-hidden no resto
// da página e getByRole não enxerga mais o que está por baixo.
function columnOf(page: Page, label: string): Locator {
  const heading = new RegExp(
    `^${label.replace(/[/\\^$*+?.()|[\]{}]/g, "\\$&")}`,
  );
  return page.locator("section:visible", {
    has: page.locator("h2", { hasText: heading }),
  });
}

// O total que o servidor mostra no cabeçalho da coluna: o número que vem logo
// antes do texto "solicitações" (sr-only).
async function columnTotal(column: Locator): Promise<number> {
  const content = (await column.first().textContent()) ?? "";
  const match = /(\d+)\s*solicitações/.exec(content);
  if (!match?.[1])
    throw new Error(`total da coluna não encontrado em: ${content}`);
  return Number(match[1]);
}

function cardOf(column: Locator, description: string): Locator {
  return column.locator("article", { hasText: description });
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
  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/bem-vindo$/);
}

// Cadastra um operador do setor pelo convite e deixa a sessão aberta no Início.
async function signUpOperator(page: Page, sectorId: string, name: string) {
  const { token } = await insertInvite(db, { role: "operator", sectorId });
  await signUpWithInviteToken(page, token, { name, email: uniqueEmail() });
  await page.getByRole("link", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/$/);
}

// Setor com um turno 00:00–23:59, um item de estoque (Stretch, em rolo), um de
// controle e um destino com nome único (o destino é global).
async function seedSector() {
  const sector = await insertSector(db, `Setor ${unique()}`);
  const shift = await insertShift(db, {
    sectorId: sector.id,
    name: "Turno Dia",
    startsAt: SHIFT_START,
    endsAt: SHIFT_END,
  });
  const stretch = await insertItem(db, {
    sectorId: sector.id,
    name: "Stretch",
    unit: "rolo",
    kind: "stock",
  });
  await insertItem(db, {
    sectorId: sector.id,
    name: "Rede de proteção",
    unit: "rolo",
    kind: "control",
  });
  const destination = await insertDestination(db, {
    name: `Doca ${unique()}`,
  });
  return {
    sector,
    shift,
    stretch,
    destination,
    today: todayInSaoPaulo(new Date()),
  };
}

type World = Awaited<ReturnType<typeof seedSector>>;

// Preenche e envia o diálogo "Nova solicitação" já aberto.
async function createRequestInDialog(
  page: Page,
  world: World,
  description: string,
) {
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Nova solicitação" }),
  ).toBeVisible();
  await dialog
    .getByLabel("Destino", { exact: true })
    .selectOption({ label: world.destination.name });
  await dialog.getByLabel("Descrição", { exact: true }).fill(description);
  return dialog;
}

test("(a) operador cria pelo Quadro, o cartão nasce em Solicitada e anda até Entregue", async ({
  page,
}) => {
  const world = await seedSector();
  await signUpOperator(page, world.sector.id, "Ana Teste");
  const description = `Trocar redes ${unique()}`;

  // Sem `visao`, no desktop, a pessoa cai no Quadro.
  await page.goto("/solicitacoes");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  // Setor ainda sem solicitações: o estado vazio do contrato no lugar das colunas.
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Nenhuma solicitação para mostrar.",
    }),
  ).toBeVisible();
  const requested = columnOf(page, "Solicitada");

  await page.getByRole("button", { name: "Nova solicitação" }).click();
  const dialog = await createRequestInDialog(page, world, description);
  await dialog.getByRole("button", { name: "Adicionar item" }).click();
  const quantity = dialog.getByLabel("Quantidade de Stretch");
  await expect(quantity).toHaveValue("1");
  await quantity.fill("12");
  await quantity.blur();
  await dialog.getByRole("button", { name: "Criar solicitação" }).click();
  await expect(text(page, "Solicitação criada.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // O cartão aparece em Solicitada, com a contagem do servidor e "1 item".
  const card = cardOf(requested, description);
  await expect(card).toBeVisible();
  await expect.poll(() => columnTotal(requested)).toBe(1);
  await expect(card.getByText("1 item", { exact: true })).toBeVisible();
  const created = await requestByDescription(db, description);
  if (!created) throw new Error("a solicitação criada não está no banco");
  expect(created.status).toBe("requested");
  expect(created.originHandoverId).toBeNull();

  // Do cartão até Entregue, só pelos botões do próprio cartão.
  await card
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  const transit = columnOf(page, "Em separação / Trânsito");
  const inTransit = cardOf(transit, description);
  await expect(inTransit).toBeVisible();
  await expect.poll(() => columnTotal(transit)).toBe(1);
  await expect(cardOf(requested, description)).toHaveCount(0);

  await inTransit.getByRole("button", { name: "Mover para Entregue" }).click();
  const delivered = columnOf(page, "Entregue");
  const done = cardOf(delivered, description);
  await expect(done).toBeVisible();
  await expect.poll(() => columnTotal(delivered)).toBe(1);
  await expect(done.getByRole("button", { name: /^Mover para/ })).toHaveCount(
    0,
  );

  // Criada, movida e entregue: três eventos, e o status final no banco.
  await expect.poll(() => countRequestEvents(db, created.id)).toBe(3);
  expect((await requestOf(db, created.id))?.status).toBe("delivered");

  // A quantidade digitada (12) chegou ao banco: o detalhe mostra o item.
  await page.goto(`/solicitacoes/${created.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await expect(text(page, "12 rolo", { exact: true })).toBeVisible();
});

test("(b) o detalhe abre em Sheet sobre o Quadro: comenta, move, fecha, volta e recarrega", async ({
  page,
}) => {
  const world = await seedSector();
  const caio = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Caio Teste",
  });
  const description = `Repor stretch ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: caio.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  const detailUrl = new RegExp(`/solicitacoes/${seeded.id}$`);
  const cardLink = () =>
    page.getByRole("link", { name: description, exact: true });

  // Abrir pelo cartão: a URL vira a da solicitação e o Sheet aparece sobre o Quadro.
  await page.goto(BOARD_PATH);
  await cardLink().click();
  await expect(page).toHaveURL(detailUrl);
  const sheet = page.getByRole("dialog");
  await expect(
    sheet.getByText(`Solicitação para ${world.destination.name}`, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("h1", { hasText: "Solicitações" })).toBeVisible();

  // Comentar sem sair da tela.
  const comment = `Separar na doca ${unique()}`;
  await sheet.getByLabel("Novo comentário").fill(comment);
  await sheet.getByRole("button", { name: "Comentar" }).click();
  await expect(sheet.getByText(comment, { exact: true })).toBeVisible();
  await expect(sheet.getByLabel("Novo comentário")).toHaveValue("");

  // Mover pelo Sheet: o selo muda, o Sheet e a URL ficam, e o Quadro por baixo atualiza.
  await sheet
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect(
    text(page, `“${description}” movida para Em separação / Trânsito.`),
  ).toBeVisible();
  await expect(
    sheet.getByText("Em separação / Trânsito", { exact: true }).first(),
  ).toBeVisible();
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(detailUrl);
  const transit = columnOf(page, "Em separação / Trânsito");
  await expect(cardOf(transit, description)).toBeVisible();
  await expect.poll(() => columnTotal(transit)).toBe(1);
  await expect.poll(() => columnTotal(columnOf(page, "Solicitada"))).toBe(0);

  // Fechar volta ao Quadro, com o cartão na coluna nova.
  await sheet.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  await expect(cardOf(transit, description)).toBeVisible();

  // Reabrir e fechar de novo com "Fechar": o Sheet some e a URL volta à do Quadro.
  await cardLink().click();
  await expect(page).toHaveURL(detailUrl);
  const reopened = page.getByRole("dialog", { name: /^Solicitação para / });
  await expect(reopened).toBeVisible();

  // Escape num diálogo de dentro do Sheet fecha só o diálogo de dentro: o
  // Sheet e a URL ficam.
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  const cancelDialog = page.getByRole("dialog", {
    name: "Cancelar solicitação",
  });
  await expect(cancelDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cancelDialog).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await expect(page).toHaveURL(detailUrl);

  await reopened
    .getByRole("button", { name: /^Apagar comentário de / })
    .click();
  const deleteDialog = page.getByRole("dialog", { name: "Apagar comentário?" });
  await expect(deleteDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(deleteDialog).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await expect(reopened.getByText(comment, { exact: true })).toBeVisible();
  // Usar o Sheet depois do Escape: se o Escape tivesse vazado para o Sheet, o
  // router.back() assíncrono o tiraria daqui e o campo não aceitaria o texto.
  const draft = `Rascunho ${unique()}`;
  await reopened.getByLabel("Novo comentário").fill(draft);
  await expect(reopened.getByLabel("Novo comentário")).toHaveValue(draft);
  await expect(page).toHaveURL(detailUrl);

  await reopened.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);

  // Voltar no histórico também fecha, com o Quadro intacto.
  await cardLink().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  await expect(page.locator("h1", { hasText: "Solicitações" })).toBeVisible();
  await expect(cardOf(transit, description)).toBeVisible();

  // Recarregar com o Sheet aberto abre a página completa (sem Sheet), com o comentário.
  await cardLink().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(detailUrl);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(text(page, comment, { exact: true })).toBeVisible();

  // O ↗ do cartão também abre a página completa.
  await page.goto(BOARD_PATH);
  await page
    .getByRole("link", { name: `Abrir página completa de ${description}` })
    .click();
  await expect(page).toHaveURL(detailUrl);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  expect((await requestOf(db, seeded.id))?.status).toBe("in_transit");
  expect((await commentsOf(db, seeded.id)).map((row) => row.body)).toContain(
    comment,
  );
});

test("(c) outra pessoa do mesmo setor abre a página completa e vê o comentário", async ({
  page,
}) => {
  const world = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Ana Teste",
  });
  const description = `Levar fita à doca ${unique()}`;
  const comment = `Já separei metade ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: ana.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(3 * HOUR_MS),
  });
  await insertRequestComment(db, {
    requestId: seeded.id,
    authorId: ana.id,
    body: comment,
    createdAt: ago(HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Bia Teste");

  await page.goto(`/solicitacoes/${seeded.id}`);

  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await expect(text(page, description, { exact: true })).toBeVisible();
  await expect(text(page, comment, { exact: true })).toBeVisible();
  await expect(text(page, "Ana Teste", { exact: true }).first()).toBeVisible();
  // Só quem escreveu apaga: Bia não vê "Apagar" no comentário da Ana.
  await expect(
    page.getByRole("button", { name: /^Apagar comentário/ }),
  ).toHaveCount(0);
  // Mas pode comentar e mover (qualquer pessoa do setor).
  await expect(page.getByLabel("Novo comentário")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Mover para Em separação / Trânsito" }),
  ).toBeVisible();
});

test("(d) cancelar exige o motivo; o motivo vai para a linha do tempo e a solicitação para o grupo Cancelada", async ({
  page,
}) => {
  const world = await seedSector();
  const caio = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Caio Teste",
  });
  const description = `Pedido duplicado ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: caio.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  const reason = `Já tinha sido pedido ${unique()}`;

  await page.goto(`/solicitacoes/${seeded.id}`);
  await page.getByRole("button", { name: "Cancelar solicitação" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Cancelar solicitação" }),
  ).toBeVisible();

  // Sem motivo: o erro fica no campo e nada é gravado.
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(
    dialog.getByText("Informe o motivo do cancelamento."),
  ).toBeVisible();
  expect((await requestOf(db, seeded.id))?.status).toBe("requested");

  // Com motivo: cancela, e a linha do tempo mostra quem e por quê.
  await dialog.getByLabel("Motivo do cancelamento").fill(reason);
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(text(page, "Solicitação cancelada.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(text(page, /Ana Teste cancelou/)).toBeVisible();
  await expect(text(page, `Motivo: ${reason}`, { exact: true })).toBeVisible();
  // O motivo também está nos comentários, com o rótulo, e não se apaga.
  await expect(
    text(page, "Motivo do cancelamento", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Apagar comentário/ }),
  ).toHaveCount(0);

  expect((await requestOf(db, seeded.id))?.status).toBe("cancelled");
  expect(await commentsOf(db, seeded.id)).toEqual([
    { body: reason, deleted: false, isReason: true },
  ]);
  expect(await countRequestEvents(db, seeded.id)).toBe(2);

  // Na Lista, a solicitação está no grupo Cancelada.
  await page.goto("/solicitacoes?visao=lista");
  const group = columnOf(page, "Cancelada");
  await expect(group).toBeVisible();
  await expect(
    group.getByRole("link", { name: description, exact: true }),
  ).toBeVisible();
  await expect.poll(() => columnTotal(group)).toBe(1);
});

test("(e) cria a solicitação pela passagem: fica ligada a ela, abre em Sheet sem perder o formulário e volta pela origem", async ({
  page,
}) => {
  const world = await seedSector();
  await signUpOperator(page, world.sector.id, "Ana Teste");
  // Ontem, para que um parâmetro perdido na navegação apareça como outro dia.
  const yesterday = addDays(world.today, -1);
  const ref = {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: yesterday,
  };
  const occurrences = `Carga atrasada no portão ${unique()}`;
  const description = `Pedir stretch ${unique()}`;

  await page.goto(`/passagens/nova?turno=${world.shift.id}&data=${yesterday}`);
  await page.getByLabel("Ocorrências do turno").fill(occurrences);
  await page.getByLabel("Ocorrências do turno").blur();
  await expect(page.getByRole("status")).toContainText("Salvo às");

  // A seção do formulário: abertas agora + "Nova solicitação" ligada a esta passagem.
  const section = page.locator("section", {
    has: page.locator("h2", { hasText: "Solicitações abertas" }),
  });
  await expect(text(page, "Nenhuma solicitação aberta.")).toBeVisible();
  await section.getByRole("button", { name: "Nova solicitação" }).click();
  const dialog = await createRequestInDialog(page, world, description);
  await dialog.getByRole("button", { name: "Criar solicitação" }).click();
  await expect(text(page, "Solicitação criada.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const link = section.getByRole("link", { name: description, exact: true });
  await expect(link).toBeVisible();

  // A ligação está no banco: a solicitação aponta para o rascunho desta passagem.
  const created = await requestByDescription(db, description);
  const draft = await handoverOf(db, ref);
  if (!created || !draft) throw new Error("solicitação ou rascunho ausentes");
  expect(draft.status).toBe("draft");
  expect(created.originHandoverId).toBe(draft.id);

  // Abrir pela seção: Sheet sobre o formulário. Comentar não fecha nem mexe nele.
  await link.click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/solicitacoes/${created.id}$`));
  const comment = `Pedido feito pela passagem ${unique()}`;
  await sheet.getByLabel("Novo comentário").fill(comment);
  await sheet.getByRole("button", { name: "Comentar" }).click();
  await expect(sheet.getByText(comment, { exact: true })).toBeVisible();
  await expect(sheet).toBeVisible();
  await expect(page.getByLabel("Ocorrências do turno")).toHaveValue(
    occurrences,
  );
  await expect(page.getByLabel("Turno", { exact: true })).toContainText(
    world.shift.name,
  );
  await expect(page.getByLabel("Data", { exact: true })).toHaveValue(yesterday);

  // A origem: "Criada na passagem de Turno Dia de {ontem}" leva de volta ao formulário.
  await sheet
    .getByRole("link", {
      name: `Criada na passagem de Turno Dia de ${formatDateBR(yesterday)}`,
    })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/passagens\/nova\?/);
  await expect(page.getByLabel("Ocorrências do turno")).toHaveValue(
    occurrences,
  );
  await expect(page.getByLabel("Data", { exact: true })).toHaveValue(yesterday);
});

test("(f) operador de outro setor não vê a solicitação nem o setor alheio", async ({
  page,
}) => {
  const mine = await seedSector();
  const theirs = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: theirs.sector.id,
    name: "Ana Teste",
  });
  const description = `Pedido do outro setor ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: theirs.sector.id,
    createdBy: ana.id,
    destinationId: theirs.destination.id,
    description,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, mine.sector.id, "Caio Teste");

  // A página completa de outro setor é "Página não encontrada", nunca "sem permissão".
  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
  await expect(text(page, description)).toHaveCount(0);

  // Montar o ?setor= do outro setor não vale: a tela é do setor dele.
  await page.goto(`/solicitacoes?visao=quadro&setor=${theirs.sector.id}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await expect(text(page, description)).toHaveCount(0);
  expect((await requestOf(db, seeded.id))?.status).toBe("requested");
});

test("(g) a passagem entregue mostra as abertas na entrega, com o status daquele instante e o de agora", async ({
  page,
}) => {
  const world = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Ana Teste",
  });
  const delivered = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "delivered",
    deliveredBy: ana.id,
    deliveredAt: ago(HOUR_MS),
    shiftNameSnapshot: "Turno Dia",
  });
  // Criada há 2 h (aberta na entrega) e entregue há 30 min (depois da entrega).
  // insertRequest grava também os eventos e o status de agora; um
  // insertRequestEvent sozinho não mudaria `request.status`.
  const description = `Repor fita ${unique()}`;
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: ana.id,
    destinationId: world.destination.id,
    description,
    status: "delivered",
    createdAt: ago(2 * HOUR_MS),
    statusChangedAt: ago(HOUR_MS / 2),
  });
  await signUpOperator(page, world.sector.id, "Bia Teste");

  await page.goto(`/passagens/${delivered.id}`);

  const section = page.locator("section", {
    has: page.getByRole("heading", { name: "Solicitações abertas" }),
  });
  await expect(section).toBeVisible();
  await expect(
    section.getByText(
      /^Como estavam na entrega, em \d{2}\/\d{2}\/\d{4} às \d{2}:\d{2}\.$/,
    ),
  ).toBeVisible();
  await expect(
    section.getByRole("link", { name: description, exact: true }),
  ).toBeVisible();
  await expect(section.getByText("Solicitada", { exact: true })).toBeVisible();
  await expect(
    section.getByText("Agora: Entregue", { exact: true }),
  ).toBeVisible();
  // A seção vem logo depois de "Fica para o próximo turno".
  await expect(
    page.getByRole("heading", { name: "Fica para o próximo turno" }),
  ).toBeVisible();
});

test("(h) a solicitação parada aparece com o selo no Quadro e no cartão do Início", async ({
  page,
}) => {
  const world = await seedSector();
  const caio = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Caio Teste",
  });
  const description = `Esquecida há dias ${unique()}`;
  // 5 dias e 1 hora: o selo diz "5 dias" em qualquer hora do dia.
  const stuckSince = ago(5 * DAY_MS + HOUR_MS);
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: caio.id,
    destinationId: world.destination.id,
    description,
    createdAt: stuckSince,
    statusChangedAt: stuckSince,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");

  await page.goto(BOARD_PATH);
  const card = cardOf(columnOf(page, "Solicitada"), description);
  await expect(card).toBeVisible();
  await expect(
    card.getByText("Parada há 5 dias", { exact: true }),
  ).toBeVisible();

  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 2, name: "Solicitações" }),
  ).toBeVisible();
  await expect(text(page, /\b1 parada\b/)).toBeVisible();
  await expect(text(page, "Paradas há mais tempo")).toBeVisible();
  await expect(
    page.getByRole("link", { name: description, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver solicitações" }),
  ).toHaveAttribute("href", "/solicitacoes");
});

test("(i) uma URL desconhecida, logado, continua 404 (o slot do detalhe não a engole)", async ({
  page,
}) => {
  const world = await seedSector();
  await signUpOperator(page, world.sector.id, "Ana Teste");

  const missing = await page.goto("/nao-existe");
  expect(missing?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();

  const deep = await page.goto("/rota-que-nao-existe/abc");
  expect(deep?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
});

// ------------------------------------------------------------------ apoio dos cenários da tela refeita (j) a (y)

const DESKTOP = { width: 1440, height: 900 } as const;
const MID = { width: 1280, height: 900 } as const;
const PHONE = { width: 390, height: 844 } as const;

const FILTERS_BUTTON = /^Filtros/;

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("o elemento não tem caixa na página");
  return box;
}

/** A caixa depois que a animação de entrada acaba (duas medidas iguais seguidas). */
async function settledBox(locator: Locator) {
  let previous = await boxOf(locator);
  for (let attempt = 0; attempt < 30; attempt++) {
    await locator.page().waitForTimeout(100);
    const current = await boxOf(locator);
    if (
      Math.abs(current.x - previous.x) < 0.1 &&
      Math.abs(current.y - previous.y) < 0.1 &&
      Math.abs(current.width - previous.width) < 0.1 &&
      Math.abs(current.height - previous.height) < 0.1
    ) {
      return current;
    }
    previous = current;
  }
  return previous;
}

function near(actual: number, expected: number, label: string, tolerance = 1) {
  expect
    .soft(
      Math.abs(actual - expected),
      `${label}: ${actual.toFixed(1)} (esperado ${expected} ±${tolerance})`,
    )
    .toBeLessThanOrEqual(tolerance);
}

/** O sheet de filtros: o diálogo que tem o "Fechar filtros" (o diálogo "Nova solicitação" nunca tem). */
function filtersSheet(page: Page): Locator {
  return page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Fechar filtros" }),
  });
}

/** Uma opção de um grupo do sheet (Status, Período, Entregue em, Destino, Quem criou, Item). */
function optionOf(sheet: Locator, group: string, name: string): Locator {
  return sheet
    .getByRole("radiogroup", { name: group })
    .getByRole("radio", { name, exact: true });
}

/** O elemento arrastável do cartão: o que leva `draggable="true"` e contém o link com a descrição. */
function draggableOf(page: Page, description: string): Locator {
  return page.locator('[draggable="true"]', {
    has: page.getByRole("link", { name: description, exact: true }),
  });
}

/** Sem foco: sem anel. Com foco pelo teclado: anel (`:focus-visible` só vale depois de uma tecla). */
async function expectFocusRing(page: Page, focusable: Locator, what: string) {
  await page.keyboard.press("Tab");
  await focusable.evaluate((element) => (element as HTMLElement).blur());
  await expect
    .poll(() => focusRingVisible(focusable), { message: `${what}: sem foco` })
    .toBe(false);
  await focusable.focus();
  await expect
    .poll(() => focusRingVisible(focusable), { message: `${what}: com foco` })
    .toBe(true);
}

// Uma solicitação em cada status (a Cancelada fica de fora do Quadro, mas entra na Lista), todas do mesmo autor e destino.
// As descrições levam o mesmo `tag`: buscar por ele acha o grupo todo, e cada descrição sozinha é única.
async function seedOnePerStatus(world: World, author: { id: string }) {
  const tag = unique();
  const descriptions = {
    requested: `Repor fita ${tag}`,
    in_transit: `Levar redes ${tag}`,
    delivered: `Trocar lacres ${tag}`,
    cancelled: `Pedido repetido ${tag}`,
  };
  const common = {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
  };
  const requested = await insertRequest(db, {
    ...common,
    description: descriptions.requested,
    createdAt: ago(2 * HOUR_MS),
  });
  const inTransit = await insertRequest(db, {
    ...common,
    description: descriptions.in_transit,
    status: "in_transit",
    createdAt: ago(5 * HOUR_MS),
    statusChangedAt: ago(HOUR_MS),
  });
  const delivered = await insertRequest(db, {
    ...common,
    description: descriptions.delivered,
    status: "delivered",
    createdAt: ago(6 * HOUR_MS),
    statusChangedAt: ago(2 * HOUR_MS),
  });
  const cancelled = await insertRequest(db, {
    ...common,
    description: descriptions.cancelled,
    status: "cancelled",
    cancelReason: "Pedido duplicado",
    createdAt: ago(7 * HOUR_MS),
    statusChangedAt: ago(3 * HOUR_MS),
  });
  return {
    tag,
    descriptions,
    ids: {
      requested: requested.id,
      in_transit: inTransit.id,
      delivered: delivered.id,
      cancelled: cancelled.id,
    },
  };
}

// O Quadro vazio de dados mais o operador já dentro: o começo de quase todo cenário.
async function openBoardAsOperator(
  page: Page,
  viewport: { width: number; height: number },
) {
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await seedOnePerStatus(world, bruno);
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(viewport);
  return { world, bruno, seeded };
}

test("(j) o filtro vale na hora, sem 'Aplicar filtros': o sheet escolhe, a URL segue, o contador aparece e 'Ver N' é o total do servidor", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await expect(trigger).toHaveAccessibleName("Filtros");
  await trigger.click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();

  // Nenhum botão "Aplicar" em lugar nenhum, e "Limpar" começa desligado (sem filtro).
  await expect(page.getByRole("button", { name: /Aplicar/ })).toHaveCount(0);
  const clear = sheet.getByRole("button", { name: "Limpar", exact: true });
  await expect(clear).toHaveAttribute("aria-disabled", "true");
  // Sem `visao=` o rodapé traria os dois rótulos; com `visao=quadro` há um só: a soma das três colunas.
  await expect(
    sheet.getByRole("button", { name: "Ver 3 solicitações" }),
  ).toBeVisible();

  await optionOf(sheet, "Status", "Em separação / Trânsito").click();
  await expect(page).toHaveURL(/status=transito/);
  expect(new URL(page.url()).searchParams.get("visao")).toBe("quadro");
  // O sheet continua aberto, "Limpar" liga e o "Ver N" é o do servidor para o filtro novo.
  await expect(sheet).toBeVisible();
  await expect(clear).not.toHaveAttribute("aria-disabled", "true");
  await expect(
    sheet.getByRole("button", { name: "Ver 1 solicitação" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toHaveAccessibleName("Filtros (1 ativo)");
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole("button", {
      name: "Remover filtro Status: Em separação / Trânsito",
    }),
  ).toBeVisible();
  await expect
    .poll(() => columnTotal(columnOf(page, "Em separação / Trânsito")))
    .toBe(1);
  await expect.poll(() => columnTotal(columnOf(page, "Solicitada"))).toBe(0);
  await expect(
    cardOf(
      columnOf(page, "Em separação / Trânsito"),
      seeded.descriptions.in_transit,
    ),
  ).toBeVisible();

  // "Limpar" do sheet volta ao padrão e mantém a visão.
  await trigger.click();
  await sheet.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("status"))
    .toBeNull();
  expect(new URL(page.url()).searchParams.get("visao")).toBe("quadro");
  // O sheet segue aberto (o resto da página fica `aria-hidden`): fecha para ler o gatilho.
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toHaveAccessibleName("Filtros");
});

test("(k) a escolha aparece na hora e a lista fica a .6 até a resposta; o 'Ver N' só muda quando o servidor responde", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  // O servidor "demora": só a resposta RSC de /solicitacoes espera o teste soltar.
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === "/solicitacoes",
    async (route) => {
      if (route.request().headers().rsc === "1") await gate;
      await route.continue();
    },
  );

  await page.getByRole("button", { name: FILTERS_BUTTON }).click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();
  const delivered = optionOf(sheet, "Status", "Entregue");
  await delivered.click();

  // Na hora: o chip já está marcado, a URL ainda é a de antes, a lista está a .6 e o "Ver N" ainda é o do filtro antigo.
  await expect(delivered).toBeChecked();
  expect(page.url()).not.toContain("status=");
  const pending = page.locator('[data-slot="requests-pending-area"]');
  await expect(pending).toHaveCount(1);
  await expect(pending).toHaveCSS("opacity", "0.6");
  await expect(
    sheet.getByRole("button", { name: "Ver 3 solicitações" }),
  ).toBeVisible();

  release();
  await expect(page).toHaveURL(/status=entregue/);
  await expect(pending).toHaveCSS("opacity", "1");
  await expect(
    sheet.getByRole("button", { name: "Ver 1 solicitação" }),
  ).toBeVisible();
});

test("(l) a pílula remove só o seu filtro; 'Limpar filtros' mantém visão e setor; nenhum dos dois cresce o histórico", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  await seedSector(); // um segundo setor ativo: o seletor aparece
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await seedOnePerStatus(world, bruno);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);

  const base = `/solicitacoes?visao=lista&setor=${world.sector.id}`;
  await page.goto(
    `${base}&status=abertas&periodo=30&destino=${world.destination.id}`,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await expect(trigger).toHaveAccessibleName("Filtros (3 ativos)");
  const statusPill = page.getByRole("button", {
    name: "Remover filtro Status: Abertas",
  });
  const periodPill = page.getByRole("button", {
    name: "Remover filtro Período: Últimos 30 dias",
  });
  const destinationPill = page.getByRole("button", {
    name: `Remover filtro Destino: ${world.destination.name}`,
  });
  for (const pill of [statusPill, periodPill, destinationPill]) {
    await expect(pill).toBeVisible();
  }

  // Remover o Período: sobram Status e Destino, a visão e o setor ficam, e o histórico do navegador não cresce.
  const historyBefore = await page.evaluate(() => history.length);
  await periodPill.click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("periodo"))
    .toBeNull();
  const params = new URL(page.url()).searchParams;
  expect(params.get("status")).toBe("abertas");
  expect(params.get("destino")).toBe(world.destination.id);
  expect(params.get("visao")).toBe("lista");
  expect(params.get("setor")).toBe(world.sector.id);
  await expect(periodPill).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName("Filtros (2 ativos)");
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);

  // Foco visível na pílula que sobrou (foco por contorno).
  await expectFocusRing(page, statusPill, "pílula de filtro ativo");

  // "Limpar filtros": replace, a visão e o setor ficam, e a Lista volta a ter os quatro grupos.
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page).toHaveURL(
    `/solicitacoes?visao=lista&setor=${world.sector.id}`,
  );
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);
  await expect(
    columnOf(page, "Cancelada").getByRole("link", {
      name: seeded.descriptions.cancelled,
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Setor" })).toBeVisible();
});

test("(m) busca: um commit só depois da digitação, o X limpa na hora, o teto é 80, não conta como filtro e faz aparecer 'Limpar filtros'", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  const rscSearches: string[] = [];
  page.on("request", (request) => {
    if (request.headers().rsc === "1" && request.url().includes("busca=")) {
      rscSearches.push(new URL(request.url()).searchParams.get("busca") ?? "");
    }
  });
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const search = page.getByLabel("Busca", { exact: true });
  await expect(search).toHaveCSS("font-size", "15px");
  const needle = `fita ${seeded.tag}`;
  // Digita devagar (menos que o debounce entre as teclas): nenhuma consulta com a palavra pela metade.
  await search.pressSequentially(needle, { delay: 25 });
  await expect(search).toHaveValue(needle);
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBe(needle);
  expect(
    rscSearches.every((term) => term === needle),
    "nenhuma consulta com o termo incompleto",
  ).toBe(true);
  await expect.poll(() => columnTotal(columnOf(page, "Solicitada"))).toBe(1);
  await expect
    .poll(() => columnTotal(columnOf(page, "Em separação / Trânsito")))
    .toBe(0);

  // A busca não conta no contador (o botão segue "Filtros"), mas "Limpar filtros" aparece.
  await expect(
    page.getByRole("button", { name: FILTERS_BUTTON }),
  ).toHaveAccessibleName("Filtros");
  const clearAll = page.getByRole("button", { name: "Limpar filtros" });
  await expect(clearAll).toBeVisible();

  // O X zera o campo na hora e a URL logo depois, sem empilhar histórico.
  const historyBefore = await page.evaluate(() => history.length);
  await page.getByRole("button", { name: "Limpar busca" }).click();
  await expect(search).toHaveValue("");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBeNull();
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);
  await expect(clearAll).toHaveCount(0);

  // O teto de 80: digitar mais do que isso para no 80.
  await expect(search).toHaveAttribute("maxlength", "80");
  await search.pressSequentially("x".repeat(90));
  expect((await search.inputValue()).length).toBe(80);

  // A busca de 80 "x" não acha nada: depois do commit, o vazio aparece com o próprio "Limpar filtros" (pílula), ao
  // lado do da barra. Espera os dois antes de clicar: sem isso o clique corria com a resposta do servidor e o
  // `getByRole` da página achava um ou dois botões, conforme quem chegasse primeiro.
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBe("x".repeat(80));
  await expect(
    text(page, "Nenhuma solicitação com esses filtros.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Limpar filtros" }),
  ).toHaveCount(2);

  // "Limpar filtros" da barra (a busca vale) zera o campo e a URL.
  await page
    .getByRole("group", { name: "Busca e filtros" })
    .getByRole("button", { name: "Limpar filtros" })
    .click();
  await expect(search).toHaveValue("");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBeNull();
});

test("(n) desktop: o sheet ancora embaixo, centrado e com 640; Intervalo abre a última semana e não corta em 93 dias; 'Só as paradas' liga na hora", async ({
  page,
}) => {
  test.slow();
  const { world } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await trigger.click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();

  // Pele larga (SE-E3): 640, centrada na janela, encostada embaixo, nunca mais alta que a janela menos 48.
  const box = await settledBox(sheet);
  near(box.width, 640, "largura do sheet");
  near(box.x + box.width / 2, DESKTOP.width / 2, "centrado na janela");
  near(box.y + box.height, DESKTOP.height, "encostado embaixo");
  expect(box.height).toBeLessThanOrEqual(DESKTOP.height - 48 + 1);

  // Período: Intervalo aplica a última semana e mostra os cartões De e Até.
  await optionOf(sheet, "Período", "Intervalo").click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  const params = new URL(page.url()).searchParams;
  expect(params.get("de")).toBe(addDays(world.today, -6));
  expect(params.get("ate")).toBe(world.today);
  const from = sheet.getByLabel("De", { exact: true });
  await expect(from).toBeVisible();
  await expect(sheet.getByLabel("Até", { exact: true })).toBeVisible();

  // Sem o teto de 93 dias de Passagens: 200 dias atrás vai para a URL como foi digitado.
  const farBack = addDays(world.today, -200);
  await from.fill(farBack);
  await expect(page).toHaveURL(new RegExp(`de=${farBack}`));

  // Entregue em: o mesmo, com os rótulos próprios.
  await optionOf(sheet, "Entregue em", "Intervalo").click();
  await expect(page).toHaveURL(/entrega=intervalo/);
  const delivery = new URL(page.url()).searchParams;
  expect(delivery.get("entrega_de")).toBe(addDays(world.today, -6));
  expect(delivery.get("entrega_ate")).toBe(world.today);
  await expect(sheet.getByLabel("Entregue de", { exact: true })).toBeVisible();
  await expect(sheet.getByLabel("Entregue até", { exact: true })).toBeVisible();

  // "Só as paradas": o interruptor marca na hora e a URL leva `parada=1`.
  const stale = sheet.getByRole("switch", { name: "Só as paradas" });
  await stale.click();
  await expect(stale).toBeChecked();
  await expect(page).toHaveURL(/parada=1/);

  // Foco visível nos chips do sheet.
  await expectFocusRing(
    page,
    optionOf(sheet, "Status", "Entregue"),
    "chip de status do sheet",
  );

  // Esc fecha e o foco volta ao gatilho; os filtros somados não deixam resultado, e o vazio oferece "Limpar filtros".
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Nenhuma solicitação com esses filtros.",
    }),
  ).toBeVisible();
  await page
    .locator('[data-slot="empty-card"]')
    .getByRole("button", { name: "Limpar filtros" })
    .click();
  await expect(page).toHaveURL(BOARD_URL);
});

test("(o) celular (390): o sheet ocupa a largura toda até 88% da altura, o véu e o Esc fecham, a busca e as datas têm 16px e o 'Ver N' é o da Lista", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, PHONE);
  // Sem `visao`: o celular abre na Lista, mas Quadro e Lista estão os dois no DOM (rótulos de "Ver N" por CSS).
  await page.goto("/solicitacoes");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const search = page.getByLabel("Busca", { exact: true });
  await expect(search).toHaveCSS("font-size", "16px");
  await search.focus();
  await expect(search).toHaveCSS("font-size", "16px");
  await search.blur();

  // No celular só o círculo "Filtros" é visível (a pílula do desktop é `max-md:hidden`).
  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await expect(trigger).toHaveCount(1);
  await trigger.click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();

  const box = await settledBox(sheet);
  near(box.width, PHONE.width, "largura do sheet no celular");
  near(box.y + box.height, PHONE.height, "encostado embaixo");
  expect(box.height).toBeLessThanOrEqual(PHONE.height * 0.88 + 1);
  const close = await boxOf(
    sheet.getByRole("button", { name: "Fechar filtros" }),
  );
  expect(Math.round(close.width)).toBeGreaterThanOrEqual(44);
  expect(Math.round(close.height)).toBeGreaterThanOrEqual(44);

  // "Limpar" desligado sem filtro (.45, não navega); "Ver N" é o da Lista (quatro totais), não o do Quadro.
  const clear = sheet.getByRole("button", { name: "Limpar", exact: true });
  await expect(clear).toHaveAttribute("aria-disabled", "true");
  await expect(clear).toHaveCSS("opacity", "0.45");
  const urlBefore = page.url();
  await clear.click({ force: true });
  await page.waitForTimeout(400);
  expect(page.url(), "'Limpar' sem filtro não navega").toBe(urlBefore);
  await expect(
    sheet.getByRole("button", { name: "Ver 4 solicitações" }),
  ).toBeVisible();

  // Os chips do sheet medem pelo menos 44 de altura abaixo de 860.
  const chips = sheet
    .getByRole("radiogroup", { name: "Status" })
    .getByRole("radio");
  expect(await chips.count()).toBeGreaterThan(0);
  for (const chip of await chips.all()) {
    expect(
      Math.round((await boxOf(chip)).height),
      "altura do chip do sheet no celular",
    ).toBeGreaterThanOrEqual(44);
  }

  // Intervalo: os dois campos de data, de 16px (o iOS não dá zoom).
  await optionOf(sheet, "Período", "Intervalo").click();
  const dates = sheet.locator('input[type="date"]:visible');
  await expect(dates).toHaveCount(2);
  for (const field of await dates.all()) {
    await expect(field).toHaveCSS("font-size", "16px");
  }

  // Esc fecha e devolve o foco; o véu acima do sheet também fecha.
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(195, 24);
  await expect(sheet).toBeHidden();

  // Largo, o mesmo HTML mostra o rótulo do Quadro (a soma dos três totais): a escolha é CSS, o render não lê largura.
  await page.setViewportSize(DESKTOP);
  await page.getByRole("button", { name: FILTERS_BUTTON }).click();
  await expect(
    filtersSheet(page).getByRole("button", { name: "Ver 3 solicitações" }),
  ).toBeVisible();
});

test("(p) desktop: arrastar o cartão para outra coluna muda o status na hora, com 'Desfazer'; a mesma coluna não faz nada; de Entregue volta a Solicitada", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const description = seeded.descriptions.requested;
  const statusOf = async (id: string) => (await requestOf(db, id))?.status;

  // O link esticado e o ↗ nunca são arrastáveis sozinhos (o clique sem arrasto continua abrindo o preview).
  const card = cardOf(requested, description);
  await expect(
    card.getByRole("link", { name: description, exact: true }),
  ).toHaveAttribute("draggable", "false");
  await expect(
    card.getByRole("link", { name: /^Abrir página completa de / }),
  ).toHaveAttribute("draggable", "false");

  // Soltar na própria coluna não faz nada (nem evento, nem toast de "movida").
  await draggableOf(page, description).dragTo(requested);
  await page.waitForTimeout(700);
  expect(await statusOf(seeded.ids.requested)).toBe("requested");
  expect(await countRequestEvents(db, seeded.ids.requested)).toBe(1);
  await expect(text(page, /movida para/)).toHaveCount(0);

  // Solicitada -> Em separação: o cartão muda de coluna antes da resposta e o toast oferece "Desfazer".
  await draggableOf(page, description).dragTo(transit);
  await expect(cardOf(transit, description)).toBeVisible();
  await expect(cardOf(requested, description)).toHaveCount(0);
  await expect(
    text(page, `“${description}” movida para Em separação / Trânsito.`),
  ).toBeVisible();
  await expect.poll(() => statusOf(seeded.ids.requested)).toBe("in_transit");

  // "Desfazer" move de volta ao status anterior, e o movimento de desfazer não oferece outro "Desfazer".
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(cardOf(requested, description)).toBeVisible();
  await expect(cardOf(transit, description)).toHaveCount(0);
  await expect.poll(() => statusOf(seeded.ids.requested)).toBe("requested");
  await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);
  // Criada + movida + desfeita: três eventos (a linha do tempo guarda as duas mudanças).
  await expect.poll(() => countRequestEvents(db, seeded.ids.requested)).toBe(3);

  // De Entregue pode voltar a Solicitada (moveTargets): o cartão arrastado reabre.
  const done = seeded.descriptions.delivered;
  await draggableOf(page, done).dragTo(requested);
  await expect(cardOf(requested, done)).toBeVisible();
  await expect.poll(() => statusOf(seeded.ids.delivered)).toBe("requested");
});

test("(q) o 'Desfazer' de um movimento por botão e o conflito: se o status mudou de novo no servidor, cai na mensagem de sempre", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const delivered = columnOf(page, "Entregue");
  const description = seeded.descriptions.requested;
  const statusOf = async () =>
    (await requestOf(db, seeded.ids.requested))?.status;

  // Pelo botão também há "Desfazer" (SO-D15).
  await cardOf(requested, description)
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect(cardOf(transit, description)).toBeVisible();
  await expect.poll(statusOf).toBe("in_transit");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(cardOf(requested, description)).toBeVisible();
  await expect.poll(statusOf).toBe("requested");
  // O toast do primeiro movimento sai antes do próximo: dois "Desfazer" na tela ambiguariam o clique.
  await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);

  // Outra pessoa leva a solicitação a Entregue por fora da tela; o "Desfazer" do movimento seguinte vira conflito.
  await cardOf(requested, description)
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect.poll(statusOf).toBe("in_transit");
  await forceRequestStatus(db, seeded.ids.requested, "delivered");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(
    text(page, /Não foi possível mover .*Esta solicitação mudou para Entregue/),
  ).toBeVisible();
  // O banco não foi tocado pelo desfazer, e a tela se corrige: o cartão aparece em Entregue.
  expect(await statusOf()).toBe("delivered");
  await expect(cardOf(delivered, description)).toBeVisible();
  await expect(cardOf(requested, description)).toHaveCount(0);
});

test("(r) ponteiro grosso não arrasta: o cartão fica onde está e 'Mover para…' continua o caminho", async ({
  page,
}) => {
  test.slow();
  // A mídia do ponteiro só se lê dentro do `onDragStart`: aqui a tela diz que o ponteiro é grosso.
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query: string) => {
      if (!query.includes("pointer: coarse")) return original(query);
      const stub = {
        matches: true,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      };
      return stub as unknown as MediaQueryList;
    };
  });
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const description = seeded.descriptions.requested;

  await draggableOf(page, description).dragTo(transit);
  await page.waitForTimeout(700);
  expect((await requestOf(db, seeded.ids.requested))?.status).toBe("requested");
  await expect(cardOf(requested, description)).toBeVisible();
  await expect(cardOf(transit, description)).toHaveCount(0);

  // O botão continua funcionando (WCAG 2.5.7: arrastar é só um atalho).
  await cardOf(requested, description)
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect(cardOf(transit, description)).toBeVisible();
  await expect
    .poll(async () => (await requestOf(db, seeded.ids.requested))?.status)
    .toBe("in_transit");
});

test("(s) durante o arrasto só as colunas válidas realçam; a que está embaixo do cartão ganha o fundo e o contorno do status", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const delivered = columnOf(page, "Entregue");
  const description = seeded.descriptions.requested;
  const resting = await transit.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );

  const source = draggableOf(page, description);
  const from = await boxOf(source);
  const to = await boxOf(transit);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    from.x + from.width / 2 + 12,
    from.y + from.height / 2 + 12,
    { steps: 4 },
  );
  await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 10 });

  // Só as duas colunas que o cartão aceita; a de origem não realça.
  await expect(transit).toHaveAttribute("data-drop", "over");
  await expect(delivered).toHaveAttribute("data-drop", "valid");
  await expect(requested).not.toHaveAttribute("data-drop", /.+/);
  // A opacidade é do `<article>` dentro do `<li>` arrastável.
  await expect(source.locator("article")).toHaveCSS("opacity", "0.4");

  const over = await transit.evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, shadow: style.boxShadow };
  });
  expect(over.background, "o fundo muda na cor do status").not.toBe(resting);
  expect(over.shadow).toContain("inset");
  expect(over.shadow).toContain("0px 0px 0px 2px");
  // A coluna válida sem o cartão em cima traz só o contorno da borda; a de origem, nada.
  const valid = await delivered.evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(valid).toContain("inset");
  expect(valid).toContain("0px 0px 0px 2px");
  const own = await requested.evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(own).not.toContain("inset");

  // Soltar conclui o movimento e limpa o realce.
  await page.mouse.up();
  await expect(cardOf(transit, description)).toBeVisible();
  await expect(page.locator("[data-drop]")).toHaveCount(0);
  await expect
    .poll(async () => (await requestOf(db, seeded.ids.requested))?.status)
    .toBe("in_transit");
});

test("(t) o operador não vê o seletor de setor, nem com a URL de outro setor", async ({
  page,
}) => {
  test.slow();
  const mine = await seedSector();
  const theirs = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: mine.sector.id,
    name: "Bruno Teste",
  });
  await seedOnePerStatus(mine, bruno);
  await signUpOperator(page, mine.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  for (const path of [
    BOARD_PATH,
    `/solicitacoes?visao=lista&setor=${theirs.sector.id}`,
    "/solicitacoes?visao=tabela&setor=todos",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitações" }),
    ).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Setor" })).toHaveCount(
      0,
    );
  }
  // O setor dele continua sendo o que a tela mostra (a Tabela, mesmo com `setor=todos` na URL, traz só o dele).
  await expect(
    page.getByRole("columnheader", { name: "Setor", exact: true }),
  ).toHaveCount(0);
});

test("(u) o admin vê o seletor com 'Todos' por último; em 'Todos' o cartão mostra o setor e a Tabela ganha a coluna Setor", async ({
  page,
}) => {
  test.slow();
  const a = await seedSector();
  const b = await seedSector();
  const tag = unique();
  const authorA = await insertUser(db, {
    role: "operator",
    sectorId: a.sector.id,
    name: "Bruno Teste",
  });
  const authorB = await insertUser(db, {
    role: "operator",
    sectorId: b.sector.id,
    name: "Carla Teste",
  });
  const descriptionA = `Fita comum ${tag} A`;
  const descriptionB = `Fita comum ${tag} B`;
  await insertRequest(db, {
    sectorId: a.sector.id,
    createdBy: authorA.id,
    destinationId: a.destination.id,
    description: descriptionA,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequest(db, {
    sectorId: b.sector.id,
    createdBy: authorB.id,
    destinationId: b.destination.id,
    description: descriptionB,
    createdAt: ago(3 * HOUR_MS),
  });
  await signUpAdmin(page, db, "Diego Teste");
  await page.setViewportSize(DESKTOP);

  // Num setor só: o seletor aparece, "Todos" é o último, e o cartão não repete o setor.
  await page.goto(
    `/solicitacoes?visao=quadro&setor=${a.sector.id}&busca=${tag}`,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  const picker = page.getByRole("radiogroup", { name: "Setor" });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("radio").last()).toHaveAccessibleName(
    "Todos os setores",
  );
  const requested = columnOf(page, "Solicitada");
  const cardA = cardOf(requested, descriptionA);
  await expect(cardA).toBeVisible();
  await expect(cardOf(requested, descriptionB)).toHaveCount(0);
  await expect(cardA.getByText(a.sector.name, { exact: true })).toHaveCount(0);

  // Em "Todos" (pelo seletor): a busca fica na URL, os dois cartões aparecem e cada um mostra o próprio setor.
  await picker.getByRole("radio", { name: "Todos os setores" }).click();
  await expect(page).toHaveURL(/setor=todos/);
  expect(new URL(page.url()).searchParams.get("busca")).toBe(tag);
  const cardB = cardOf(columnOf(page, "Solicitada"), descriptionB);
  await expect(
    cardOf(columnOf(page, "Solicitada"), descriptionA),
  ).toBeVisible();
  await expect(cardB).toBeVisible();
  await expect(
    cardOf(columnOf(page, "Solicitada"), descriptionA).getByText(
      a.sector.name,
      {
        exact: true,
      },
    ),
  ).toBeVisible();
  await expect(cardB.getByText(b.sector.name, { exact: true })).toBeVisible();

  // Tabela em "Todos": a coluna Setor existe e cada linha traz o setor.
  await page.goto(`/solicitacoes?visao=tabela&setor=todos&busca=${tag}`);
  await expect(
    page.getByRole("columnheader", { name: "Setor", exact: true }),
  ).toBeVisible();
  const rows = page.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(2);
  await expect(
    rows.filter({ hasText: descriptionA }).getByText(a.sector.name, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    rows.filter({ hasText: descriptionB }).getByText(b.sector.name, {
      exact: true,
    }),
  ).toBeVisible();
});

test("(v) a Tabela mostra 20 por página, com os papéis de tabela e a paginação numerada", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const prefix = `Lote ${unique()}`;
  const descriptions = await seedRequestBatch(db, world, {
    createdBy: bruno.id,
    count: 25,
    prefix,
    status: "delivered",
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  await page.goto("/solicitacoes?visao=tabela");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  for (const name of [
    "Descrição",
    "Destino",
    "Itens",
    "Quem criou",
    "Criada em",
    "Status",
    "Dias no status",
  ]) {
    await expect(
      page.getByRole("columnheader", { name, exact: true }),
    ).toBeVisible();
  }
  // O operador não tem a coluna Setor.
  await expect(
    page.getByRole("columnheader", { name: "Setor", exact: true }),
  ).toHaveCount(0);

  const rows = page.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(20);
  const newest = descriptions[0] ?? "";
  const oldest = descriptions[24] ?? "";
  const fiftheenth = descriptions[19] ?? "";
  const twentyFirst = descriptions[20] ?? "";
  await expect(
    rows.first().getByRole("link", { name: newest, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: fiftheenth, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: twentyFirst, exact: true }),
  ).toHaveCount(0);

  // Paginação numerada: o resumo do servidor e as setas.
  const nav = page.getByRole("navigation", { name: "Paginação" });
  await expect(nav.getByText("Mostrando 1–20 de 25")).toBeVisible();
  await expect(nav.locator('[aria-label="Anterior"]')).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await nav.getByRole("link", { name: "Próxima" }).click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByText("Mostrando 21–25 de 25")).toBeVisible();
  await expect(rows).toHaveCount(5);
  await expect(
    page.getByRole("link", { name: oldest, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: newest, exact: true }),
  ).toHaveCount(0);

  // Limites: página além do fim vira a última; lixo vira a primeira.
  await page.goto("/solicitacoes?visao=tabela&pagina=9");
  await expect(page.getByText("Mostrando 21–25 de 25")).toBeVisible();
  await page.goto("/solicitacoes?visao=tabela&pagina=abc");
  await expect(page.getByText("Mostrando 1–20 de 25")).toBeVisible();

  // A linha inteira abre o preview pelo link da descrição (a URL vira a da solicitação).
  await page.getByRole("link", { name: newest, exact: true }).click();
  await expect(page).toHaveURL(/\/solicitacoes\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("(w) o trilho do Quadro: colunas iguais e sem rolagem no 1440, 340 com rolagem no 1280 e uma coluna quase inteira no celular, sempre com snap", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, DESKTOP);

  async function expectPageNotScrollingX(label: string) {
    const doc = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(
      doc.scrollWidth,
      `a página rola na horizontal (${label})`,
    ).toBeLessThanOrEqual(doc.clientWidth);
  }

  async function measure() {
    const rail = await columnOf(page, "Solicitada")
      .first()
      .evaluate((section) => {
        let node: HTMLElement | null = section.parentElement;
        while (node && getComputedStyle(node).scrollSnapType === "none") {
          node = node.parentElement;
        }
        if (!node) return null;
        const style = getComputedStyle(node);
        return {
          snapType: style.scrollSnapType,
          scrollbarWidth: style.scrollbarWidth,
          overscrollX: style.overscrollBehaviorX,
          scrollWidth: node.scrollWidth,
          clientWidth: node.clientWidth,
        };
      });
    if (!rail) throw new Error("o trilho com scroll-snap não foi encontrado");
    return {
      rail,
      first: await boxOf(columnOf(page, "Solicitada")),
      second: await boxOf(columnOf(page, "Em separação / Trânsito")),
      third: await boxOf(columnOf(page, "Entregue")),
    };
  }

  // 1440: área útil de 1080, as três colunas dividem o trilho por igual e não há rolagem.
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const wide = await measure();
  await expectPageNotScrollingX("1440");
  near(wide.second.width, wide.first.width, "coluna 2 = coluna 1 (1440)");
  near(wide.third.width, wide.first.width, "coluna 3 = coluna 1 (1440)");
  expect(wide.rail.scrollWidth).toBeLessThanOrEqual(wide.rail.clientWidth + 1);
  expect(wide.rail.snapType).toMatch(/^x mandatory/);
  expect(wide.rail.scrollbarWidth).toBe("none");
  expect(wide.rail.overscrollX).toBe("contain");

  // 1280: área útil de 920 (< 1020): colunas de 340 e o trilho rola.
  await page.setViewportSize(MID);
  await expect
    .poll(async () => (await measure()).first.width)
    .toBeCloseTo(340, 0);
  const mid = await measure();
  near(mid.second.width, 340, "coluna 2 (1280)");
  near(mid.third.width, 340, "coluna 3 (1280)");
  expect(mid.rail.scrollWidth).toBeGreaterThan(mid.rail.clientWidth);
  await expectPageNotScrollingX("1280");

  // 820: a rolagem é só do trilho, nunca da página (os filhos absolutos, como o sr-only, ficam contidos nele).
  await page.setViewportSize({ width: 820, height: 1000 });
  await expect
    .poll(async () => (await measure()).first.width)
    .toBeGreaterThan(340);
  await expectPageNotScrollingX("820");

  // 390: uma coluna quase inteira, a seguinte espiando pela direita, a terceira fora da tela.
  await page.setViewportSize(PHONE);
  await expect
    .poll(async () => (await measure()).first.width)
    .toBeLessThan(330);
  const phone = await measure();
  expect(phone.first.width).toBeGreaterThan(290);
  expect(phone.second.x).toBeLessThan(PHONE.width);
  expect(phone.third.x).toBeGreaterThanOrEqual(PHONE.width);
  expect(phone.rail.snapType).toMatch(/^x mandatory/);
  await expectPageNotScrollingX("390");
});

test("(x) o seletor de visão por links (390 no desktop, largura toda no celular), as notas, o botão de criar e o Quadro que vira Lista na Cancelada", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const nav = page.getByRole("navigation", { name: "Visão" });
  await expect(nav.getByRole("link", { name: "Quadro" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const navBox = await boxOf(nav);
  near(navBox.width, 390, "seletor de visão no desktop");
  near(navBox.height, 48, "altura do seletor de visão");
  const note = text(
    page,
    "Arraste um cartão para outra coluna para mudar o status",
    { exact: true },
  );
  await expect(note).toBeVisible();

  // "Nova solicitação" é um botão só: pílula de 48 no desktop, com o texto.
  const create = page.getByRole("button", { name: "Nova solicitação" });
  await expect(create).toHaveCount(1);
  const createBox = await boxOf(create);
  near(createBox.height, 48, "altura do botão de criar");
  expect(createBox.width).toBeGreaterThan(120);

  // Trocar de visão navega por link (push) e troca a nota.
  const historyBefore = await page.evaluate(() => history.length);
  await nav.getByRole("link", { name: "Lista" }).click();
  await expect(page).toHaveURL(/visao=lista/);
  await expect(nav.getByRole("link", { name: "Lista" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(await page.evaluate(() => history.length)).toBeGreaterThan(
    historyBefore,
  );
  await expect(
    text(page, "Abertas + encerradas nos últimos 30 dias", { exact: true }),
  ).toBeVisible();
  await expect(note).toHaveCount(0);
  await nav.getByRole("link", { name: "Tabela" }).click();
  await expect(page).toHaveURL(/visao=tabela/);
  await expect(
    text(page, "Todas as datas, da mais recente à mais antiga", {
      exact: true,
    }),
  ).toBeVisible();

  // Status = Cancelada: o Quadro vira Lista, o seletor diz Lista, a nota do Quadro some e o subtítulo diz a janela.
  await page.goto("/solicitacoes?visao=quadro&status=cancelada");
  await expect(
    page.getByRole("navigation", { name: "Visão" }).getByRole("link", {
      name: "Lista",
    }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    text(page, "1 cancelada nos últimos 30 dias", { exact: true }),
  ).toBeVisible();
  await expect(note).toHaveCount(0);
  // Com período escolhido não há janela de 30 dias: o subtítulo só conta.
  await page.goto("/solicitacoes?visao=quadro&status=cancelada&periodo=30");
  await expect(text(page, "1 cancelada", { exact: true })).toBeVisible();

  // No celular: o seletor ocupa a largura toda, o botão é um círculo de 48 com o mesmo nome e a nota some.
  await page.setViewportSize(PHONE);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  const phoneNav = await boxOf(page.getByRole("navigation", { name: "Visão" }));
  near(phoneNav.width, PHONE.width - 32, "seletor de visão no celular");
  near(phoneNav.height, 48, "altura no celular");
  const phoneCreate = await boxOf(
    page.getByRole("button", { name: "Nova solicitação" }),
  );
  near(phoneCreate.width, 48, "botão de criar no celular (largura)");
  near(phoneCreate.height, 48, "botão de criar no celular (altura)");
  await expect(
    text(page, "Arraste um cartão para outra coluna para mudar o status", {
      exact: true,
    }),
  ).toHaveCount(0);
});

test("(y) estilo computado: o Quadro tem contraste sobre a coluna nos dois temas, o 'Mover para' escurece no hover, o cartão é 'grab' e a coluna usa --column", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.reload();
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitações" }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const column = columnOf(page, "Solicitada");
    // A coluna é do token --column (escuro #222120, claro #ebe7de).
    await expect(column).toHaveCSS(
      "background-color",
      await tokenColor(page, "--column"),
    );
    // Texto sobre o fundo real da coluna: o título (foreground) e a meta (muted-foreground) passam de 4,5.
    const heading = column.locator("h2").first();
    expect(
      await contrastOf(heading),
      `título da coluna (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    // No escuro a sombra do cartão não tem cor visível (`--shadow-card` é `0 0 #0000`, não `none`): confere o alfa, não a palavra.
    if (theme === "dark") {
      const shadow = await cardOf(
        column,
        seeded.descriptions.requested,
      ).evaluate((element) => getComputedStyle(element).boxShadow);
      const alphas = (shadow.match(/rgba?\([^)]*\)/g) ?? []).map((color) => {
        const parts = color.replace(/^rgba?\(|\)$/g, "").split(/[\s,/]+/);
        return parts.length > 3 ? Number(parts[3]) : 1;
      });
      // A sombra escura é uma camada transparente (`0 0 #0000`): lista vazia seria `box-shadow: none`, que não vale.
      expect(alphas.length, `camadas da sombra: ${shadow}`).toBeGreaterThan(0);
      expect(
        alphas.every((alpha) => alpha === 0),
        `sombra do cartão no escuro: ${shadow}`,
      ).toBe(true);
    }
    const meta = cardOf(column, seeded.descriptions.requested)
      .getByText(/^Criada por/)
      .first();
    expect(
      await contrastOf(meta),
      `"Criada por" sobre a coluna (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
  }

  // Hover do "Mover para…": brilho 1,08 (SE-E20), no Quadro; a mesma classe vale na Lista e no preview.
  const move = cardOf(
    columnOf(page, "Solicitada"),
    seeded.descriptions.requested,
  ).getByRole("button", { name: "Mover para Em separação / Trânsito" });
  await expect(move).toHaveCSS("filter", "none");
  await move.hover();
  await expect(move).toHaveCSS("filter", "brightness(1.08)");

  // Cursor de arrastar só com ponteiro fino (o Chromium desktop é fino): "grab" no elemento arrastável.
  await expect(draggableOf(page, seeded.descriptions.requested)).toHaveCSS(
    "cursor",
    "grab",
  );

  // O foco do cartão (`has-[:focus-visible]`): o anel de 2px na cor `--ring` só com o foco pelo teclado no link esticado.
  // O mouse sai de cima do cartão (o hover também desenha 2px, mas em `--border`).
  await page.mouse.move(0, 0);
  const focusCard = cardOf(
    columnOf(page, "Solicitada"),
    seeded.descriptions.requested,
  );
  const focusLink = focusCard.getByRole("link", {
    name: seeded.descriptions.requested,
    exact: true,
  });
  const ringColor = await tokenColor(page, "--ring");
  const cardRing = `${ringColor} 0px 0px 0px 2px`;
  const cardShadow = () =>
    focusCard.evaluate((element) => getComputedStyle(element).boxShadow);
  await page.keyboard.press("Tab");
  await focusLink.evaluate((element) => (element as HTMLElement).blur());
  await expect
    .poll(cardShadow, { message: "cartão sem foco" })
    .not.toContain(cardRing);
  await focusLink.focus();
  await expect
    .poll(cardShadow, { message: "cartão com foco" })
    .toContain(cardRing);

  // Foco por contorno nas pílulas dos filtros ativos e nos chips: já provado em (l) e (n); aqui o botão do contador.
  await page.goto(`${BOARD_PATH}&status=abertas`);
  await expect(
    page.getByRole("button", { name: "Remover filtro Status: Abertas" }),
  ).toBeVisible();
  await expectFocusRing(
    page,
    page.getByRole("button", { name: FILTERS_BUTTON }),
    "pílula Filtros",
  );
});
