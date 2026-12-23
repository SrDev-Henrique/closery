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
  userIdByEmail,
} from "./db";
import {
  contrastOf,
  focusRingVisible,
  setStoredTheme,
  tokenColor,
} from "./estilo";
import {
  completeFirstProfile,
  seedComments,
  seedRequestBatch,
  seedTimelineEvents,
  signUpAdmin,
} from "./helpers";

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
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/bem-vindo$/);
}

// Cadastra um operador do setor pelo convite e deixa a sessão aberta no Início. Devolve o e-mail usado.
async function signUpOperator(
  page: Page,
  sectorId: string,
  name: string,
): Promise<string> {
  const { token } = await insertInvite(db, { role: "operator", sectorId });
  const email = uniqueEmail();
  await signUpWithInviteToken(page, token, { name, email });
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
  return email;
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
  // O Destino é o `Select` do app: a lista abre em popover, fora do diálogo.
  await dialog.getByRole("combobox", { name: "Destino" }).click();
  await page
    .getByRole("option", { name: world.destination.name, exact: true })
    .click();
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
  await dialog.getByRole("button", { name: /^Stretch/ }).click();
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

test("(b) o detalhe abre em painel sobre o Quadro: comenta, move, cancela no próprio painel, fecha, volta e recarrega", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Repor stretch ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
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
  await page.setViewportSize(DESKTOP);
  const detailUrl = new RegExp(`/solicitacoes/${seeded.id}$`);
  const cardLink = () =>
    page.getByRole("link", { name: description, exact: true });
  const panel = () => page.getByRole("dialog", { name: /^Solicitação para / });

  // Abrir pelo cartão: a URL vira a da solicitação e o painel aparece sobre o Quadro, com o "Fechar" no foco.
  await page.goto(BOARD_PATH);
  await cardLink().click();
  await expect(page).toHaveURL(detailUrl);
  const sheet = panel();
  await expect(sheet).toBeVisible();
  await expect(
    sheet.getByText(`Solicitação para ${world.destination.name}`, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("h1", { hasText: "Solicitações" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Fechar" })).toBeFocused();
  await expect(sheet.getByText("12 rolo", { exact: true })).toBeVisible();

  // Comentar sem sair da tela: "Comentar" só liga com texto de verdade, e o painel não tem contador.
  const composer = sheet.getByLabel("Novo comentário");
  const submit = sheet.getByRole("button", { name: "Comentar" });
  await expect(submit).toBeDisabled();
  await composer.fill("   ");
  await expect(submit).toBeDisabled();
  const comment = `Separar na doca ${unique()}`;
  await composer.fill(comment);
  await expect(submit).toBeEnabled();
  await expect(sheet.getByText(/\/2000$/)).toHaveCount(0);
  await submit.click();
  await expect(sheet.getByText(comment, { exact: true })).toBeVisible();
  await expect(composer).toHaveValue("");
  await expect(submit).toBeDisabled();

  // Mover pelo painel: o selo muda, o painel e a URL ficam, e o Quadro por baixo atualiza.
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

  // Reabrir: agora em Em separação, com "Cancelar solicitação". Cancelar não abre diálogo: o bloco é do próprio painel
  // e toma o lugar dos botões de mover.
  await cardLink().click();
  await expect(page).toHaveURL(detailUrl);
  const reopened = panel();
  await expect(reopened).toBeVisible();
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  const reason = reopened.getByLabel("Motivo do cancelamento");
  await expect(reason).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(
    reopened.getByRole("button", { name: /^Mover para / }),
  ).toHaveCount(0);
  await expect(reopened.getByText("Obrigatório.", { exact: true })).toHaveCount(
    0,
  );
  await expect(reopened.getByText(/\/500$/)).toHaveCount(0);

  // Sem texto (ou só espaços) o botão fica desligado; com texto liga. Nada é gravado enquanto o bloco não for confirmado.
  const confirmCancel = reopened.getByRole("button", {
    name: "Cancelar solicitação",
  });
  await expect(confirmCancel).toBeDisabled();
  await reason.fill("   ");
  await expect(confirmCancel).toBeDisabled();
  const draftReason = `Rascunho do motivo ${unique()}`;
  await reason.fill(draftReason);
  await expect(confirmCancel).toBeEnabled();

  // O primeiro Esc fecha só o bloco: o painel e a URL ficam e os botões de mover voltam.
  await page.keyboard.press("Escape");
  await expect(reopened.getByLabel("Motivo do cancelamento")).toBeHidden();
  await expect(reopened).toBeVisible();
  await expect(page).toHaveURL(detailUrl);
  await expect(
    reopened.getByRole("button", { name: "Mover para Entregue" }),
  ).toBeVisible();

  // O motivo digitado fica enquanto o painel estiver aberto; "Voltar" também fecha o bloco.
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(reopened.getByLabel("Motivo do cancelamento")).toHaveValue(
    draftReason,
  );
  await reopened.getByRole("button", { name: "Voltar" }).click();
  await expect(reopened.getByLabel("Motivo do cancelamento")).toBeHidden();
  await expect(page).toHaveURL(detailUrl);

  // "Apagar comentário?" é um diálogo de dentro do painel: o primeiro Esc fecha só ele.
  await reopened
    .getByRole("button", { name: /^Apagar comentário de / })
    .click();
  const deleteDialog = page.getByRole("dialog", { name: "Apagar comentário?" });
  await expect(deleteDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(deleteDialog).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await expect(reopened.getByText(comment, { exact: true })).toBeVisible();
  // Usar o painel depois do Esc: se o Esc tivesse vazado para o painel, o router.back() o tiraria daqui.
  const draft = `Rascunho ${unique()}`;
  await reopened.getByLabel("Novo comentário").fill(draft);
  await expect(reopened.getByLabel("Novo comentário")).toHaveValue(draft);
  await expect(page).toHaveURL(detailUrl);

  // Com o bloco aberto: o primeiro Esc fecha o bloco, o segundo fecha o painel e a URL volta à do Quadro.
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  await reopened.getByLabel("Motivo do cancelamento").fill("Só para fechar");
  await page.keyboard.press("Escape");
  await expect(reopened.getByLabel("Motivo do cancelamento")).toBeHidden();
  await expect(reopened).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  expect((await requestOf(db, seeded.id))?.status).toBe("in_transit");

  // Fechar o painel descarta de propósito o rascunho do comentário e o bloco de cancelamento.
  await cardLink().click();
  const again = panel();
  await expect(again).toBeVisible();
  await expect(again.getByLabel("Novo comentário")).toHaveValue("");
  await expect(again.getByLabel("Motivo do cancelamento")).toBeHidden();

  // Voltar no histórico também fecha, com o Quadro intacto.
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  await expect(page.locator("h1", { hasText: "Solicitações" })).toBeVisible();
  await expect(cardOf(transit, description)).toBeVisible();

  // Recarregar com o painel aberto abre a página completa (sem painel), com o comentário.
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

test("(d) cancelar na página exige o motivo no diálogo novo: o erro toma o lugar do 'Obrigatório.', o contador conta pontos de código e o motivo vai para a linha do tempo e para o grupo Cancelada", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Pedido duplicado ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  const reason = `Já tinha sido pedido ${unique()}`;

  await page.goto(`/solicitacoes/${seeded.id}`);
  await page.getByRole("button", { name: "Cancelar solicitação" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Cancelar solicitação" }),
  ).toBeVisible();
  await expect(
    dialog.getByText("O motivo fica na linha do tempo e nos comentários."),
  ).toBeVisible();
  const field = dialog.getByLabel("Motivo do cancelamento");
  await expect(field).toHaveValue("");
  await expect(dialog.getByText("Obrigatório.", { exact: true })).toBeVisible();
  await expect(dialog.getByText("0/500", { exact: true })).toBeVisible();

  // Sem motivo: a mensagem do schema toma o lugar do "Obrigatório.", o contador fica, o campo vira inválido e nada é gravado.
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  const error = dialog.getByText("Informe o motivo do cancelamento.");
  await expect(error).toBeVisible();
  await expect(dialog.getByText("Obrigatório.", { exact: true })).toHaveCount(
    0,
  );
  await expect(dialog.getByText("0/500", { exact: true })).toBeVisible();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  expect((await requestOf(db, seeded.id))?.status).toBe("requested");

  // Só espaços também não passa; o contador conta pontos de código (3 emoji = 3), não unidades UTF-16.
  await field.fill("   ");
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(error).toBeVisible();
  await field.fill("👍👍👍");
  await expect(dialog.getByText("3/500", { exact: true })).toBeVisible();

  // O teto de 500 vale: digitar mais do que isso para no 500.
  await expect(field).toHaveAttribute("maxlength", "500");
  await field.fill("");
  await field.pressSequentially("x".repeat(510));
  expect((await field.inputValue()).length).toBe(500);
  await expect(dialog.getByText("500/500", { exact: true })).toBeVisible();

  // Com motivo: cancela, e a linha do tempo mostra quem e por quê.
  await field.fill(reason);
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

// ------------------------------------------------------------------ apoio da Solicitação completa, do preview e do Dialog global (F)

const PHONE_SHORT = { width: 390, height: 360 } as const; // celular com o teclado aberto: a janela perde mais da metade da altura

type PanelInfo = {
  name: string;
  order: number;
  x: number;
  y: number;
  width: number;
  height: number;
  steps: number;
};

/**
 * Os cartões `panel` (raio 30) da página, na ordem do DOM: o nome do `h2`, o `order` computado, a caixa (y já com a rolagem) e quantos
 * passos da linha do tempo ele tem. É assim que o teste enxerga a grade sem depender da marcação: o cartão é o primeiro ancestral do
 * `h2` com raio 30.
 */
async function panelsOf(page: Page): Promise<PanelInfo[]> {
  return page.evaluate(() => {
    const out: PanelInfo[] = [];
    for (const heading of Array.from(document.querySelectorAll("main h2"))) {
      let node: Element | null = heading.parentElement;
      while (node && getComputedStyle(node).borderTopLeftRadius !== "30px") {
        node = node.parentElement;
      }
      if (!node) continue;
      const box = node.getBoundingClientRect();
      out.push({
        name: (heading.textContent ?? "").replace(/\s*\(\d+\)\s*$/, "").trim(),
        order: Number(getComputedStyle(node).order),
        x: box.x,
        y: box.y + window.scrollY,
        width: box.width,
        height: box.height,
        steps: node.querySelectorAll('[data-slot="timeline-step"]').length,
      });
    }
    return out;
  });
}

function panelNamed(panels: PanelInfo[], name: string): PanelInfo {
  const found = panels.find((panel) => panel.name === name);
  if (!found) throw new Error(`o cartão "${name}" não está na página`);
  return found;
}

/** A largura do `@container/main` (a tela menos a sidebar, com o padding): o que os cortes da página medem. */
async function mainContainerWidth(page: Page): Promise<number> {
  return page
    .locator('[class~="@container/main"]')
    .first()
    .evaluate((element) => element.getBoundingClientRect().width);
}

type Lateral = {
  top: string;
  maxHeight: string;
  overflowY: string;
  clientHeight: number;
  scrollHeight: number;
  scrollTop: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

/** A lateral da página: o primeiro ancestral `position: sticky` do `h2` "Mudar status" (null se não há). */
async function readLateral(page: Page): Promise<Lateral | null> {
  return page
    .getByRole("heading", { level: 2, name: "Mudar status" })
    .evaluate((heading) => {
      for (
        let node: HTMLElement | null = heading.parentElement;
        node;
        node = node.parentElement
      ) {
        const style = getComputedStyle(node);
        if (style.position !== "sticky") continue;
        const box = node.getBoundingClientRect();
        return {
          top: style.top,
          maxHeight: style.maxHeight,
          overflowY: style.overflowY,
          clientHeight: node.clientHeight,
          scrollHeight: node.scrollHeight,
          scrollTop: node.scrollTop,
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
        };
      }
      return null;
    });
}

function px(value: string): number {
  return Number.parseFloat(value);
}

test("(z) depois de mover na página a tela volta ao topo e mostra o selo novo; com movimento reduzido a rolagem é na hora", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const first = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Primeira ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  const second = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Segunda ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  for (const request of [first, second]) {
    await seedComments(db, {
      requestId: request.id,
      authorId: bruno.id,
      count: 40,
      prefix: `Coment ${unique()}`,
    });
  }
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  // Registra o que a tela pede ao `window.scrollTo` (o teste lê o `behavior` do pedido de volta ao topo).
  await page.addInitScript(() => {
    const calls: unknown[] = [];
    Object.assign(window, { __scrolls: calls });
    const original = window.scrollTo.bind(window) as (
      ...args: unknown[]
    ) => void;
    window.scrollTo = ((...args: unknown[]) => {
      calls.push(args[0]);
      original(...args);
    }) as typeof window.scrollTo;
  });
  const scrollY = () => page.evaluate(() => window.scrollY);
  const topRequests = () =>
    page.evaluate(() => {
      const calls =
        (window as unknown as { __scrolls?: unknown[] }).__scrolls ?? [];
      return calls.filter(
        (call): call is { top: number; behavior?: string } =>
          typeof call === "object" &&
          call !== null &&
          (call as { top?: number }).top === 0,
      );
    });

  async function moveFromScrolledPage(requestId: string) {
    await page.goto(`/solicitacoes/${requestId}`);
    await expect(
      page.locator("h1", {
        hasText: `Solicitação para ${world.destination.name}`,
      }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => window.scrollTo({ top: 900 }));
    await expect.poll(scrollY).toBeGreaterThan(400);
    // A lateral é sticky: o botão continua à vista com a página rolada, e é ele que a pessoa clica.
    const move = page.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    await expect(move).toBeInViewport();
    await move.click();
    await expect(text(page, /movida para Em separação/)).toBeVisible();
    await expect.poll(scrollY).toBe(0);
    // O selo novo está à vista no cabeçalho.
    await expect(
      page.getByText("Em separação / Trânsito", { exact: true }).first(),
    ).toBeInViewport();
  }

  // Com movimento: pede o topo (não "auto", que é o ramo reduzido).
  await moveFromScrolledPage(first.id);
  const withMotion = await topRequests();
  expect(withMotion.length).toBeGreaterThan(0);
  expect(withMotion.at(-1)?.behavior).not.toBe("auto");
  expect((await requestOf(db, first.id))?.status).toBe("in_transit");

  // Com movimento reduzido: nada de rolagem suave.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await moveFromScrolledPage(second.id);
  const reduced = await topRequests();
  expect(reduced.length).toBeGreaterThan(0);
  expect(reduced.at(-1)?.behavior).toBe("auto");
  expect((await requestOf(db, second.id))?.status).toBe("in_transit");
});

test("(aa) 'Ver comentários anteriores' abre a página completa nos comentários, com a âncora, e sai do painel", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Muitos comentários ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(3 * HOUR_MS),
  });
  const prefix = `Nota ${unique()}`;
  await seedComments(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    count: 60,
    prefix,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  const detailPath = `/solicitacoes/${seeded.id}`;
  const anchoredUrl = new RegExp(
    `${detailPath}\\?comentarios=100#comentarios$`,
  );

  // Na página: os 50 mais novos (11 a 60); o 10 e os mais velhos ficam atrás do link, que leva ao próximo passo de 50 com a âncora.
  await page.goto(detailPath);
  await expect(
    page.getByRole("heading", { level: 2, name: "Comentários (60)" }),
  ).toBeVisible();
  await expect(text(page, `${prefix} 11`, { exact: true })).toBeVisible();
  await expect(text(page, `${prefix} 10`, { exact: true })).toHaveCount(0);
  const earlier = page.getByRole("link", {
    name: "Ver comentários anteriores",
  });
  await expect(earlier).toHaveAttribute(
    "href",
    `${detailPath}?comentarios=100#comentarios`,
  );
  await earlier.click();
  await expect(page).toHaveURL(anchoredUrl);
  await expect(
    page.getByRole("heading", { level: 2, name: "Comentários (60)" }),
  ).toBeVisible();
  // Todos aparecem (60 ≤ 100), o link some, a âncora é única e a tela parou nos comentários, não no topo.
  await expect(text(page, `${prefix} 01`, { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver comentários anteriores" }),
  ).toHaveCount(0);
  await expect(page.locator('[id="comentarios"]')).toHaveCount(1);
  await expect
    .poll(async () => (await boxOf(page.locator("#comentarios"))).y)
    .toBeLessThan(200);

  // No painel o mesmo link sai da interceptação de propósito: documento novo, sem painel, nos comentários.
  await page.goto(BOARD_PATH);
  await page.getByRole("link", { name: description, exact: true }).click();
  const sheet = page.getByRole("dialog", { name: /^Solicitação para / });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("link", { name: "Ver comentários anteriores" }).click();
  await expect(page).toHaveURL(anchoredUrl);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
});

test("(ab) no celular a ordem na tela é Mudar status, Dados, Itens, Linha do tempo, Comentários; no DOM e no foco, Itens e Comentários vêm antes da lateral; nenhum id se repete", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const cinta = await insertItem(db, {
    sectorId: world.sector.id,
    name: "Cinta azul",
    unit: "unidade",
    kind: "stock",
  });
  const origin = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: bruno.id,
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Ordem do celular ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
    originHandoverId: origin.id,
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: cinta.id,
    quantity: 3,
  });
  await seedComments(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    count: 3,
    prefix: `Nota ${unique()}`,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE);

  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Uma coluna só: todos os cartões com a largura toda (a janela menos os 16 de cada lado).
  const panels = await panelsOf(page);
  for (const panel of panels) {
    near(panel.width, PHONE.width - 32, `largura de "${panel.name}"`);
    near(panel.x, 16, `margem de "${panel.name}"`);
  }

  // A ordem do DOM (e do foco): a coluna principal, depois a lateral.
  expect(panels.map((panel) => panel.name)).toEqual([
    "Itens",
    "Comentários",
    "Mudar status",
    "Dados",
    "Linha do tempo",
  ]);
  // A ordem na tela: a do `order` computado, e as duas leituras (posição e `order`) concordam.
  const visual = [...panels].sort((a, b) => a.y - b.y).map((p) => p.name);
  expect(visual).toEqual([
    "Mudar status",
    "Dados",
    "Itens",
    "Linha do tempo",
    "Comentários",
  ]);
  expect(
    [...panels].sort((a, b) => a.order - b.order).map((p) => p.name),
  ).toEqual(visual);

  // Nenhum id repetido (os wrappers com `display: contents` não duplicam nada).
  const repeated = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll("[id]"))
      .map((element) => element.id)
      .filter((id) => id !== "");
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  });
  expect(repeated).toEqual([]);

  // O foco segue o DOM: o campo de comentário (coluna principal) vem antes de "Mover para…" (lateral).
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  const order: string[] = [];
  for (let press = 0; press < 60; press++) {
    await page.keyboard.press("Tab");
    order.push(
      await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element) return "";
        const label =
          element.getAttribute("aria-label") ??
          (element as HTMLInputElement).labels?.[0]?.textContent ??
          element.textContent ??
          "";
        return `${element.tagName}:${label.trim().slice(0, 40)}`;
      }),
    );
    if (
      order.some((entry) => entry.startsWith("TEXTAREA")) &&
      order.some((entry) => entry.includes("Mover para"))
    ) {
      break;
    }
  }
  const composerAt = order.findIndex((entry) => entry.startsWith("TEXTAREA"));
  const moveAt = order.findIndex((entry) => entry.includes("Mover para"));
  expect(
    composerAt,
    `o campo de comentário no foco: ${order.join(" | ")}`,
  ).toBeGreaterThanOrEqual(0);
  expect(
    moveAt,
    `"Mover para" no foco: ${order.join(" | ")}`,
  ).toBeGreaterThanOrEqual(0);
  expect(composerAt).toBeLessThan(moveAt);
});

test("(ac) a lateral acompanha a rolagem e rola por dentro quando a linha do tempo tem 200 passos", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Linha do tempo longa ${unique()}`,
    createdAt: ago(5 * HOUR_MS),
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  // A criação + 199 mudanças = 200 passos (o `TIMELINE_LIMIT`), e comentários para a coluna principal passar da janela.
  await seedTimelineEvents(db, {
    requestId: seeded.id,
    changedBy: bruno.id,
    extra: 199,
  });
  await seedComments(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    count: 40,
    prefix: `Nota ${unique()}`,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const panels = await panelsOf(page);
  expect(panelNamed(panels, "Linha do tempo").steps).toBe(200);
  // Duas colunas: a lateral de 380 à direita, a 16 da principal.
  const main = panelNamed(panels, "Itens");
  const side = panelNamed(panels, "Mudar status");
  expect(side.x).toBeGreaterThanOrEqual(main.x + main.width);
  near(side.width, 380, "largura da lateral");
  near(side.x - (main.x + main.width), 16, "vão entre as colunas");

  // A lateral é sticky a 24 do topo, com no máximo a janela menos 48 de altura e rolagem por dentro (SC-D12).
  const lateral = await readLateral(page);
  if (!lateral) throw new Error("nenhum ancestral sticky do 'Mudar status'");
  expect(lateral.top).toBe("24px");
  near(px(lateral.maxHeight), DESKTOP.height - 48, "max-height da lateral");
  expect(["auto", "scroll"]).toContain(lateral.overflowY);
  expect(lateral.clientHeight).toBeLessThanOrEqual(DESKTOP.height - 48 + 1);
  expect(lateral.scrollHeight).toBeGreaterThan(lateral.clientHeight);

  // A roda sobre a lateral rola a lateral, não a página.
  await page.mouse.move(lateral.x + lateral.width / 2, lateral.y + 120);
  await page.mouse.wheel(0, 700);
  await expect
    .poll(async () => (await readLateral(page))?.scrollTop ?? 0)
    .toBeGreaterThan(0);

  // Com a página rolada, a lateral fica a 24 do topo e dentro da janela.
  await page.evaluate(() => window.scrollTo({ top: 1500 }));
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(1000);
  const stuck = await readLateral(page);
  if (!stuck) throw new Error("a lateral sumiu depois da rolagem");
  near(stuck.y, 24, "topo da lateral com a página rolada", 1.5);
  expect(stuck.y + stuck.height).toBeLessThanOrEqual(DESKTOP.height);
});

test("(ad) a casca do 'Nova solicitação': no celular com o teclado aberto fica preso embaixo, rola por dentro e o fundo não rola; no desktop o Esc devolve o foco ao gatilho", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  // Uma Lista comprida: o fundo teria por onde rolar se o diálogo não o travasse.
  await seedRequestBatch(db, world, {
    createdBy: bruno.id,
    count: 14,
    prefix: `Lote ${unique()}`,
    status: "delivered",
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE_SHORT);
  await page.goto("/solicitacoes?visao=lista");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
    "a Lista precisa rolar para o teste do fundo valer",
  ).toBeGreaterThan(200);

  const create = page.getByRole("button", { name: "Nova solicitação" }).first();
  await create.click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Nova solicitação" }),
  ).toBeVisible();

  // Preso embaixo a 12 das bordas, nunca mais alto que a janela menos 24, com rolagem por dentro (SF-E15, SF-E19).
  const box = await settledBox(dialog);
  near(box.x, 12, "margem esquerda");
  near(box.width, PHONE_SHORT.width - 24, "largura");
  near(box.y + box.height, PHONE_SHORT.height - 12, "colado embaixo, a 12");
  expect(box.height).toBeLessThanOrEqual(PHONE_SHORT.height - 24 + 1);
  await expect(dialog).toHaveCSS("border-top-left-radius", "32px");
  await expect(dialog).toHaveCSS("overflow-y", "auto");
  await expect(dialog).toHaveCSS("max-height", `${PHONE_SHORT.height - 24}px`);
  const overflow = await dialog.evaluate((element) => ({
    scroll: element.scrollHeight,
    client: element.clientHeight,
  }));
  expect(overflow.scroll).toBeGreaterThan(overflow.client);

  // O fundo não rola: a roda sobre o véu (acima do diálogo) não mexe na página.
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.move(PHONE_SHORT.width / 2, 5);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  // Por dentro rola até o fim: o botão do rodapé fica à vista.
  await dialog.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(
    dialog.getByRole("button", { name: "Criar solicitação" }),
  ).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // No desktop: 480 centrado e o foco volta ao gatilho depois do Esc.
  await page.setViewportSize(DESKTOP);
  const trigger = page
    .getByRole("button", { name: "Nova solicitação" })
    .first();
  await trigger.click();
  const wide = page.getByRole("dialog");
  await expect(
    wide.getByRole("heading", { name: "Nova solicitação" }),
  ).toBeVisible();
  const wideBox = await settledBox(wide);
  near(wideBox.width, 480, "largura no desktop");
  near(wideBox.x + wideBox.width / 2, DESKTOP.width / 2, "centrado", 2);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("(ae) o toast aparece acima do diálogo preso embaixo no celular", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Toast acima ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE);
  const detailPath = `/solicitacoes/${seeded.id}`;
  await page.goto(detailPath);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Um comentário meu, para ter o que apagar (e esperar o toast dele sair, para não confundir com o do segundo).
  const composer = page.getByLabel("Novo comentário");
  await composer.fill(`Primeiro ${unique()}`);
  await page.getByRole("button", { name: "Comentar" }).click();
  const toasts = page.locator("[data-sonner-toast]", {
    hasText: "Comentário adicionado.",
  });
  await expect(toasts).toHaveCount(1);
  await expect(toasts).toHaveCount(0, { timeout: 8_000 });

  // O servidor "demora" na action do segundo comentário: o diálogo abre antes de o toast nascer.
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === detailPath,
    async (route) => {
      const request = route.request();
      if (request.method() === "POST" && request.headers()["next-action"]) {
        await gate;
      }
      await route.continue();
    },
  );
  await composer.fill(`Segundo ${unique()}`);
  await page.getByRole("button", { name: "Comentar" }).click();
  await page
    .getByRole("button", { name: /^Apagar comentário de / })
    .first()
    .click();
  const confirm = page.getByRole("dialog", { name: "Apagar comentário?" });
  await expect(confirm).toBeVisible();
  const box = await settledBox(confirm);
  near(box.x, 12, "margem esquerda");
  near(box.width, PHONE.width - 24, "largura");
  near(box.y + box.height, PHONE.height - 12, "colado embaixo, a 12");

  // O toast nasce com o diálogo aberto e cobre parte dele: o que está no ponto do toast é o toast.
  release();
  const toast = toasts.first();
  await expect(toast).toBeVisible();
  const toastBox = await settledBox(toast);
  expect(toastBox.y).toBeGreaterThan(box.y);
  expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(box.y + box.height);
  const topmostIsToast = await page.evaluate(
    ([x, y]) =>
      document
        .elementFromPoint(x ?? 0, y ?? 0)
        ?.closest("[data-sonner-toast]") !== null,
    [toastBox.x + toastBox.width / 2, toastBox.y + toastBox.height / 2],
  );
  expect(topmostIsToast, "o toast fica sobre o diálogo, não debaixo dele").toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
});

test("(af) estilo computado do Dialog nos dois temas: casca, véu, título, rodapé sem faixa, 'Voltar' e o 'Cancelar solicitação' sólido, e o erro no lugar do 'Obrigatório.'", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Estilo do diálogo ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.goto(`/solicitacoes/${seeded.id}`);
    await expect(
      page.locator("h1", {
        hasText: `Solicitação para ${world.destination.name}`,
      }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Cancelar solicitação" }).click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Cancelar solicitação" }),
    ).toBeVisible();

    // A casca: 480 centrado, raio 32, padding 24, gap 18, a sombra do token e o anel de 1px.
    const box = await settledBox(dialog);
    near(box.width, 480, `largura (${theme})`);
    near(box.x + box.width / 2, DESKTOP.width / 2, `centro x (${theme})`, 2);
    near(box.y + box.height / 2, DESKTOP.height / 2, `centro y (${theme})`, 3);
    await expect(dialog).toHaveCSS("border-top-left-radius", "32px");
    await expect(dialog).toHaveCSS("padding-top", "24px");
    await expect(dialog).toHaveCSS("row-gap", "18px");
    const shadow = await dialog.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(shadow, `sombra do Dialog (${theme})`).toContain(
      "rgba(0, 0, 0, 0.45) 0px 30px 80px 0px",
    );
    expect(shadow, `anel do Dialog (${theme})`).toContain("0px 0px 0px 1px");

    // O véu: o token do scrim, sem desfoque.
    const overlay = page.locator('[data-slot="dialog-overlay"]');
    await expect(overlay).toHaveCSS(
      "background-color",
      await tokenColor(page, "--color-scrim"),
    );
    await expect(overlay).toHaveCSS("backdrop-filter", "none");

    // Título (Satoshi 900 26, -0.02em) e descrição (15, muted).
    const title = dialog.getByRole("heading", { name: "Cancelar solicitação" });
    await expect(title).toHaveCSS("font-size", "26px");
    await expect(title).toHaveCSS("font-weight", "900");
    await expect(title).toHaveCSS("letter-spacing", "-0.52px");
    const description = dialog.getByText(
      "O motivo fica na linha do tempo e nos comentários.",
    );
    await expect(description).toHaveCSS("font-size", "15px");
    await expect(description).toHaveCSS(
      "color",
      await tokenColor(page, "--muted-foreground"),
    );

    // O campo: bloco `accent`, raio 16, no mínimo 96 de altura; rótulo mono 11 maiúsculo; contador e "Obrigatório." legíveis.
    const field = dialog.getByLabel("Motivo do cancelamento");
    await expect(field).toHaveCSS("border-radius", "16px");
    await expect(field).toHaveCSS(
      "background-color",
      await tokenColor(page, "--accent"),
    );
    expect((await boxOf(field)).height).toBeGreaterThanOrEqual(95.5);
    const label = dialog.getByText("Motivo do cancelamento", { exact: true });
    await expect(label).toHaveCSS("font-size", "11px");
    await expect(label).toHaveCSS("text-transform", "uppercase");
    const counter = dialog.getByText("0/500", { exact: true });
    await expect(counter).toHaveCSS("font-size", "12px");
    expect(
      await contrastOf(counter),
      `contador (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    const required = dialog.getByText("Obrigatório.", { exact: true });
    await expect(required).toHaveCSS("font-size", "13px");
    expect(
      await contrastOf(required),
      `"Obrigatório." (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);

    // O rodapé sem faixa: fundo transparente e nenhuma borda em cima; os dois botões de 48, à direita, a 8 um do outro.
    const footer = dialog.locator('[data-slot="dialog-footer"]');
    await expect(footer).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(footer).toHaveCSS("border-top-width", "0px");
    const back = dialog.getByRole("button", { name: "Voltar" });
    const cancel = dialog.getByRole("button", { name: "Cancelar solicitação" });
    const backBox = await boxOf(back);
    const cancelBox = await boxOf(cancel);
    near(backBox.height, 48, `altura do "Voltar" (${theme})`);
    near(cancelBox.height, 48, `altura do "Cancelar solicitação" (${theme})`);
    near(
      cancelBox.x + cancelBox.width,
      box.x + box.width - 24,
      "o rodapé encosta no padding da direita",
    );
    near(cancelBox.x - (backBox.x + backBox.width), 8, "vão entre os botões");

    // "Voltar" é `accent`; "Cancelar solicitação" é o sólido (`--danger-foreground` com texto `--card`) e escurece no hover.
    await expect(back).toHaveCSS(
      "background-color",
      await tokenColor(page, "--accent"),
    );
    await expect(back).toHaveCSS(
      "color",
      await tokenColor(page, "--foreground"),
    );
    expect(
      await contrastOf(back),
      `"Voltar" (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await expect(cancel).toHaveCSS(
      "background-color",
      await tokenColor(page, "--danger-foreground"),
    );
    await expect(cancel).toHaveCSS("color", await tokenColor(page, "--card"));
    expect(
      await contrastOf(cancel),
      `"Cancelar solicitação" sólido (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await cancel.hover();
    await expect(cancel).toHaveCSS("filter", "brightness(1.08)");

    // O erro: a mensagem toma o lugar do "Obrigatório.", na mesma linha do contador (à esquerda dele), em `--danger-foreground`;
    // o campo ganha o contorno interno de 2px na mesma cor.
    await cancel.click();
    const error = dialog.getByText("Informe o motivo do cancelamento.");
    await expect(error).toBeVisible();
    await expect(dialog.getByText("Obrigatório.", { exact: true })).toHaveCount(
      0,
    );
    const danger = await tokenColor(page, "--danger-foreground");
    await expect(error).toHaveCSS("color", danger);
    expect(await contrastOf(error), `erro (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    const errorBox = await boxOf(error);
    const counterBox = await boxOf(counter);
    near(
      errorBox.y + errorBox.height / 2,
      counterBox.y + counterBox.height / 2,
      "erro e contador na mesma linha",
      3,
    );
    expect(errorBox.x).toBeLessThan(counterBox.x);
    const ring = await field.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(ring, `contorno de erro (${theme})`).toContain(
      `${danger} 0px 0px 0px 2px inset`,
    );

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});

test("(ag) estilo computado do preview: painel flutuante no desktop, bottom sheet no celular, véu, 'Fechar' e o lugar dos selos", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Estilo do preview ${unique()}`;
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(5 * DAY_MS + HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  const cardLink = () =>
    page.getByRole("link", { name: description, exact: true });
  const panel = () => page.getByRole("dialog", { name: /^Solicitação para / });

  // Desktop: painel com 12 de cada borda (menos a esquerda), 540 de largura, raio 32, a sombra do token e o véu do scrim.
  await page.setViewportSize(DESKTOP);
  await page.goto(BOARD_PATH);
  await cardLink().click();
  const sheet = panel();
  await expect(sheet).toBeVisible();
  const box = await settledBox(sheet);
  near(box.x + box.width, DESKTOP.width - 12, "borda direita a 12");
  near(box.y, 12, "topo a 12");
  near(box.y + box.height, DESKTOP.height - 12, "base a 12");
  near(box.width, 540, "largura do painel");
  await expect(sheet).toHaveCSS("border-top-left-radius", "32px");
  await expect(sheet).toHaveCSS("border-bottom-right-radius", "32px");
  const shadow = await sheet.evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(shadow).toContain("rgba(0, 0, 0, 0.4) 0px 30px 80px 0px");
  expect(shadow).toContain("0px 0px 0px 1px");
  await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCSS(
    "background-color",
    await tokenColor(page, "--color-scrim"),
  );

  // O "Fechar": 40, `accent`, contraste de texto, é o primeiro foco e tem anel; os selos ficam à esquerda dele, na mesma barra.
  const close = sheet.getByRole("button", { name: "Fechar" });
  await expect(close).toBeFocused();
  const closeBox = await boxOf(close);
  near(closeBox.height, 40, "altura do Fechar");
  await expect(close).toHaveCSS("font-size", "14px");
  await expect(close).toHaveCSS(
    "background-color",
    await tokenColor(page, "--accent"),
  );
  expect(await contrastOf(close), "Fechar").toBeGreaterThanOrEqual(4.5);
  await expectFocusRing(page, close, "Fechar do preview");
  const statuses = sheet.locator('[data-slot="request-sheet-status"]');
  await expect(statuses).toBeVisible();
  const statusBox = await boxOf(statuses);
  expect(statusBox.x + statusBox.width).toBeLessThanOrEqual(closeBox.x + 1);
  near(
    statusBox.y + statusBox.height / 2,
    closeBox.y + closeBox.height / 2,
    "selos e Fechar na mesma barra",
    14,
  );
  await expect(
    statuses.getByText("Parada há 5 dias", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Celular: bottom sheet a 5% do topo, raio 32 em cima e 0 embaixo, colado nas bordas; o "Fechar" de 44.
  await page.setViewportSize(PHONE);
  await page.goto(BOARD_PATH);
  await cardLink().click();
  const mobile = panel();
  await expect(mobile).toBeVisible();
  const mobileBox = await settledBox(mobile);
  near(mobileBox.x, 0, "colado na esquerda");
  near(mobileBox.width, PHONE.width, "largura toda");
  near(mobileBox.y, PHONE.height * 0.05, "topo a 5%", 1.5);
  near(mobileBox.y + mobileBox.height, PHONE.height, "colado embaixo");
  await expect(mobile).toHaveCSS("border-top-left-radius", "32px");
  await expect(mobile).toHaveCSS("border-top-right-radius", "32px");
  await expect(mobile).toHaveCSS("border-bottom-left-radius", "0px");
  near(
    (await boxOf(mobile.getByRole("button", { name: "Fechar" }))).height,
    44,
    "Fechar no celular",
  );
});

test("(ah) o h1 da página mede 60 com área útil de 900 em diante, 48 abaixo e 36 no celular, e as duas colunas começam em 940", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Cortes da página ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(`/solicitacoes/${seeded.id}`);
  const h1 = page.locator("h1", {
    hasText: `Solicitação para ${world.destination.name}`,
  });
  await expect(h1).toBeVisible();
  await page.waitForLoadState("networkidle");
  // A área útil é medida, não suposta: a janela menos a sidebar.
  const chrome = DESKTOP.width - (await mainContainerWidth(page));

  async function readH1() {
    return h1.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        size: Number.parseFloat(style.fontSize),
        spacing: Number.parseFloat(style.letterSpacing),
        line: Number.parseFloat(style.lineHeight),
        weight: style.fontWeight,
        width: element.getBoundingClientRect().width,
      };
    });
  }

  const cases = [
    { area: DESKTOP.width - chrome, size: 60, columns: 2 },
    { area: 940, size: 60, columns: 2 },
    { area: 939, size: 60, columns: 1 },
    { area: 900, size: 60, columns: 1 },
    { area: 899, size: 48, columns: 1 },
    { area: 820, size: 48, columns: 1 },
  ];
  for (const { area, size, columns } of cases) {
    await page.setViewportSize({ width: area + chrome, height: 900 });
    await expect.poll(() => mainContainerWidth(page)).toBe(area);
    const font = await readH1();
    const label = `área útil ${area}`;
    near(font.size, size, `h1 (${label})`, 0.1);
    near(font.line, size, `line-height do h1 (${label})`, 0.1);
    near(font.spacing, -0.035 * size, `letter-spacing do h1 (${label})`, 0.05);
    expect(font.weight).toBe("900");
    expect(
      font.width,
      `o bloco do cabeçalho tem no máximo 880 (${label})`,
    ).toBeLessThanOrEqual(880.5);
    const panels = await panelsOf(page);
    const main = panelNamed(panels, "Itens");
    const side = panelNamed(panels, "Mudar status");
    const twoColumns = side.x >= main.x + main.width;
    expect(twoColumns, `${columns} coluna(s) (${label})`).toBe(columns === 2);
    if (twoColumns) {
      near(side.width, 380, `lateral (${label})`);
      near(side.x - (main.x + main.width), 16, `vão (${label})`);
    }
  }

  // Abaixo de 860 de janela: 36, qualquer que seja a área útil (a de 859 é maior que 820 e ainda assim é celular).
  for (const width of [860, 859, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(width);
    const font = await readH1();
    const size = width < 860 ? 36 : 48;
    near(font.size, size, `h1 (janela ${width})`, 0.1);
    near(font.spacing, -0.035 * size, `letter-spacing (janela ${width})`, 0.05);
  }
});

test("(ai) estilo computado da página nos dois temas: alvos, cores e contraste dos controles, o 'Comentar' desabilitado sem texto e os alvos de 44 no celular", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  // Parada há 5 dias (o selo âmbar e "5 dias neste status") e com um comentário do Bruno e outro da Ana (o "Apagar").
  const stuckSince = ago(5 * DAY_MS + HOUR_MS);
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Estilo da página ${unique()}`,
    createdAt: stuckSince,
    statusChangedAt: stuckSince,
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  const email = await signUpOperator(page, world.sector.id, "Ana Teste");
  const ana = await userIdByEmail(db, email);
  await insertRequestComment(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    body: `Nota do Bruno ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequestComment(db, {
    requestId: seeded.id,
    authorId: ana,
    body: `Nota da Ana ${unique()}`,
    createdAt: ago(HOUR_MS),
  });
  await page.setViewportSize(DESKTOP);

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.goto(`/solicitacoes/${seeded.id}`);
    await expect(
      page.locator("h1", {
        hasText: `Solicitação para ${world.destination.name}`,
      }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    // Cabeçalho: o voltar em pílula de 44, a parada e a idade no status legíveis.
    const back = page.getByRole("link", { name: "Ver todas as solicitações" });
    near((await boxOf(back)).height, 44, `"Ver todas" (${theme})`);
    expect(
      await contrastOf(back),
      `"Ver todas" (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    const stale = text(page, "Parada há 5 dias", { exact: true });
    await expect(stale).toBeVisible();
    expect(await contrastOf(stale), `parada (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    const age = text(page, "5 dias neste status", { exact: true });
    await expect(age).toBeVisible();
    expect(await contrastOf(age), `idade (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );

    // Mudar status: blocos de pelo menos 52, com contraste e o hover que escurece; "Cancelar solicitação" no mesmo formato.
    const move = page.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect((await boxOf(move)).height).toBeGreaterThanOrEqual(51.5);
    expect(
      await contrastOf(move),
      `Mover para (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await move.hover();
    await expect(move).toHaveCSS("filter", "brightness(1.08)");
    const cancel = page.getByRole("button", { name: "Cancelar solicitação" });
    expect((await boxOf(cancel)).height).toBeGreaterThanOrEqual(51.5);
    expect(
      await contrastOf(cancel),
      `Cancelar solicitação (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);

    // "Apagar" (só no comentário da Ana): 32 de altura, legível sobre o bloco `accent`, e em hover vira o par `danger`.
    const erase = page.getByRole("button", { name: /^Apagar comentário de / });
    await expect(erase).toHaveCount(1);
    near((await boxOf(erase)).height, 32, `"Apagar" (${theme})`);
    expect(
      await contrastOf(erase),
      `"Apagar" (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await erase.hover();
    await expect(erase).toHaveCSS(
      "color",
      await tokenColor(page, "--danger-foreground"),
    );
    expect(
      await contrastOf(erase),
      `"Apagar" em hover (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);

    // O ponteiro sai de cima dos controles (o `fill` rola a página e um botão pode parar sob ele: seria o estado de hover).
    await page.mouse.move(0, 0);

    // Compositor: "Comentar" de 46, desligado a .45 sem texto; com texto liga, vira `--primary`, e o contador acompanha e é legível.
    const submit = page.getByRole("button", { name: "Comentar" });
    near((await boxOf(submit)).height, 46, `"Comentar" (${theme})`);
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveCSS("opacity", "0.45");
    const field = page.getByLabel("Novo comentário");
    await field.fill("abc");
    await expect(submit).toBeEnabled();
    await expect(submit).toHaveCSS("opacity", "1");
    await expect(submit).toHaveCSS(
      "background-color",
      await tokenColor(page, "--primary"),
    );
    const counter = page.getByText("3/2000", { exact: true });
    await expect(counter).toBeVisible();
    expect(
      await contrastOf(counter),
      `contador (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await field.fill("");
    await expect(page.getByText("0/2000", { exact: true })).toBeVisible();
  }

  // No celular todo controle tem 44 (T7) e os botões de mover ocupam a largura toda do cartão (358 - 2 x 20).
  await page.setViewportSize(PHONE);
  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const phoneMove = page.getByRole("button", {
    name: "Mover para Em separação / Trânsito",
  });
  near(
    (await boxOf(phoneMove)).width,
    PHONE.width - 32 - 40,
    "Mover para no celular",
  );
  for (const target of [
    page.getByRole("link", { name: "Ver todas as solicitações" }),
    phoneMove,
    page.getByRole("button", { name: "Cancelar solicitação" }),
    page.getByRole("button", { name: /^Apagar comentário de / }),
    page.getByRole("button", { name: "Comentar" }),
  ]) {
    expect((await boxOf(target)).height).toBeGreaterThanOrEqual(43.5);
  }
});

// A caixa do rodapé fixo do modal: o pai do "Criar solicitação".
function footerOf(dialog: Locator): Locator {
  return dialog
    .getByRole("button", { name: "Criar solicitação" })
    .locator("xpath=..");
}

test("(aj) no celular com o teclado aberto o 'Criar solicitação' está à vista sem rolar, e o campo em foco e o erro dele não ficam atrás do rodapé", async ({
  page,
}) => {
  const world = await seedSector();
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE_SHORT);
  await page.goto("/solicitacoes?visao=lista");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Nova solicitação" }).first().click();
  const dialog = page.getByRole("dialog");
  await settledBox(dialog);
  const submit = dialog.getByRole("button", { name: "Criar solicitação" });

  // Sem o teste rolar nada: há o que rolar e o botão já está inteiro na janela e no painel.
  const scroll = await dialog.evaluate((element) => ({
    height: element.scrollHeight,
    client: element.clientHeight,
  }));
  expect(scroll.height).toBeGreaterThan(scroll.client);
  await expect(submit).toBeInViewport({ ratio: 1 });
  const panel = await boxOf(dialog);
  const button = await boxOf(submit);
  expect(button.y).toBeGreaterThanOrEqual(panel.y);
  expect(button.y + button.height).toBeLessThanOrEqual(panel.y + panel.height);

  // Os campos rolam por trás do rodapé, e o que recebe o foco sobe para cima dele.
  const description = dialog.getByLabel("Descrição", { exact: true });
  await dialog.getByRole("combobox", { name: "Destino" }).focus();
  await page.keyboard.press("Tab");
  await expect(description).toBeFocused();
  const field = await boxOf(description);
  const footer = await boxOf(footerOf(dialog));
  expect(
    field.y + field.height,
    "base do campo em foco x topo do rodapé",
  ).toBeLessThanOrEqual(footer.y + 1);
  await expect(submit).toBeInViewport({ ratio: 1 });
  // O rodapé encosta embaixo do painel, sem faixa sobrando.
  near(footer.y + footer.height, panel.y + panel.height, "rodapé embaixo");

  // Recusado: o foco volta ao campo com erro, e a mensagem embaixo dele também fica à vista.
  await submit.click();
  await expect(description).toBeFocused();
  const message = dialog.getByRole("alert");
  await expect(message).toHaveText("Descreva a solicitação.");
  const messageBox = await boxOf(message);
  expect(
    messageBox.y + messageBox.height,
    "base da mensagem de erro x topo do rodapé",
  ).toBeLessThanOrEqual((await boxOf(footerOf(dialog))).y + 1);
});

test("(ak) em 390px um item de nome longo não corta nada e não há rolagem horizontal", async ({
  page,
}) => {
  const world = await seedSector();
  const longName =
    "Rede de contenção reforçada para paletes aeronáuticos de porão inferior";
  await insertItem(db, {
    sectorId: world.sector.id,
    name: longName,
    unit: "unidade",
    kind: "stock",
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE);
  await page.goto("/solicitacoes?visao=lista");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Nova solicitação" }).first().click();
  const dialog = page.getByRole("dialog");
  await settledBox(dialog);

  // Nem a página nem o painel rolam na horizontal, e nenhum texto ou controle sai do painel.
  async function expectNothingCut(label: string) {
    const overflow = await dialog.evaluate((element) => {
      const panel = element.getBoundingClientRect();
      const root = document.documentElement;
      const cut: string[] = [];
      for (const node of element.querySelectorAll<HTMLElement>(
        "li span, li button, li input",
      )) {
        const rect = node.getBoundingClientRect();
        if (rect.width === 0) continue;
        const clipped =
          node.tagName === "SPAN" && node.scrollWidth > node.clientWidth + 1;
        if (clipped || rect.left < panel.left || rect.right > panel.right)
          cut.push(
            node.getAttribute("aria-label") ?? node.textContent ?? node.tagName,
          );
      }
      return {
        page: root.scrollWidth - root.clientWidth,
        dialog: element.scrollWidth - element.clientWidth,
        cut,
      };
    });
    expect(overflow, label).toEqual({ page: 0, dialog: 0, cut: [] });
  }

  await dialog.getByRole("button", { name: "Adicionar item" }).click();
  const option = dialog.getByRole("button", { name: longName });
  await expect(option).toBeVisible();
  await expectNothingCut("lista de escolha");
  await option.click();
  await expect(dialog.getByLabel(`Quantidade de ${longName}`)).toHaveValue("1");
  await expect(dialog.locator("li span", { hasText: longName })).toBeVisible();
  await expectNothingCut("linha do item");
});
