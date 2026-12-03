import { type ConsoleMessage, expect, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";
import { addDays } from "@/features/handovers/saoPaulo";

import {
  CLIENT_ID_PATTERN,
  hydrationProblems,
  snapshotDom,
  withoutIds,
} from "../test/hydrationCheck";
import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertHandover,
  insertHandoverItem,
  insertInvite,
  insertRequest,
  insertRequestComment,
  insertRequestItem,
  insertUser,
  openE2eDb,
} from "./db";
import {
  ago,
  seedRequestBatch,
  seedSector,
  signUpAdmin,
  signUpOperator,
  test,
} from "./helpers";

// Guarda de hidratação (PR B, spec §8). O PR A perdeu horas com conteúdo
// duplicado: um <script> num componente client acima dos <Suspense> fazia o
// React refazer a página no cliente, com o console vazio. O que denunciou foram
// os ids de useId: `_R_…_` (servidor, hidratado) contra `_r_…_` (cliente).
// Cada página abre com page.goto (documento novo: depois de uma navegação no
// cliente a Activity deixa a página anterior escondida no DOM) e é conferida
// antes de qualquer interação. O h1 esperado foi conferido lendo cada página:
// nas de auth o título é um CardTitle com role="heading" (0 <h1>).

type PageCheck = { label: string; url: string; h1: number };

/** Quanto cada página tem para a rede parar (o `networkidle`: 500 ms sem pedido). */
const NETWORK_IDLE_MS = 15_000;

const DAY_MS = 24 * 3_600_000;

/**
 * Ids `_r_…_` legítimos: componente que só existe no cliente, montado depois da
 * hidratação de propósito. Lista fechada por página (o `label` da tabela), com
 * o seletor do elemento e o motivo; nunca um filtro genérico. Uma entrada cujo
 * seletor não acha mais um id do cliente reprova (e a página da entrada tem que
 * mostrar o elemento em toda rodada, ou a exceção não diz nada).
 */
const CLIENT_ONLY_IDS: Record<
  string,
  readonly { selector: string; reason: string }[]
> = {
  // P119. O Recharts 3 não renderiza o <svg> no servidor: o tamanho do gráfico
  // no store começa em 0 e só é gravado num useEffect (ReportChartSize), e o
  // MainChartSurface devolve null até lá. O servidor manda o .recharts-wrapper
  // vazio, e o <Line> monta depois da hidratação: o useId dele é sempre do
  // cliente, e o id vai para o <path> da linha.
  "/dashboard?setor=<id>": [
    {
      selector:
        'section[aria-labelledby="dashboard-stock-title"] [data-slot="chart"] path.recharts-line-curve',
      reason:
        "o Recharts só monta o <svg> do gráfico de estoque no cliente, depois da hidratação",
    },
  ],
};

/** Quanto a exceção espera o elemento aparecer (depois do `networkidle` ele já está lá). */
const CLIENT_ONLY_LOOKUP_MS = 5_000;

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

async function clientOnlyIds(page: Page, label: string): Promise<string[]> {
  const ids: string[] = [];
  for (const { selector, reason } of CLIENT_ONLY_IDS[label] ?? []) {
    // Sem o limite, um elemento que sumiu só acabava no timeout do teste.
    const id =
      (await page
        .locator(selector)
        .getAttribute("id", { timeout: CLIENT_ONLY_LOOKUP_MS })) ?? "";
    expect(
      CLIENT_ID_PATTERN.test(id),
      `${label}: a exceção "${reason}" (${selector}) não acha mais um id do cliente; tire-a da lista`,
    ).toBe(true);
    ids.push(id);
  }
  return ids;
}

// Abre cada página, espera o título e a rede parar e confere o instantâneo.
// `expect.soft`: o relatório lista os problemas de todas as páginas de uma vez.
async function expectHydrated(page: Page, checks: readonly PageCheck[]) {
  const errors: string[] = [];
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() === "error") errors.push(message.text());
  };
  // Na produção o Next manda o erro recuperável de hidratação ao reportError:
  // ele chega como pageerror, não como console.error.
  const onPageError = (error: Error) => {
    errors.push(`${error.name}: ${error.message}`);
  };
  page.on("console", onConsole);
  page.on("pageerror", onPageError);
  try {
    for (const { label, url, h1 } of checks) {
      errors.length = 0;
      await page.goto(url);
      await expect(
        page.getByRole("heading", { level: 1 }).first(),
        label,
      ).toBeVisible();
      // Limite próprio, com a página na mensagem: sem ele, uma rede que nunca
      // para (o laço de prefetch do e2e/prefetch.spec.ts) só acabava no timeout
      // do teste, sem dizer onde.
      await page
        .waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS })
        .catch((error: unknown) => {
          throw new Error(
            `${label}: a rede não ficou ociosa em ${NETWORK_IDLE_MS / 1000} s (laço de prefetch?)`,
            { cause: error },
          );
        });
      const snapshot = withoutIds(
        await page.evaluate(snapshotDom),
        await clientOnlyIds(page, label),
      );
      expect.soft(hydrationProblems(snapshot, h1, errors), label).toEqual([]);
    }
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
  }
}

test("(a) sem sessão: entrada, redefinição, convite e privacidade", async ({
  page,
}) => {
  const { token } = await insertInvite(db, { role: "admin" });
  // A ordem importa: dois goto seguidos que só mudam o fragmento (#token=…) não
  // recarregam a página, então as duas visitas da redefinição ficam separadas.
  await expectHydrated(page, [
    { label: "/redefinir-senha", url: "/redefinir-senha", h1: 0 },
    { label: "/entrar", url: "/entrar", h1: 0 },
    // Com um token no fragmento a página mostra o formulário (o único estado
    // dela com ids de useId). O token só é conferido no envio, que não acontece.
    {
      label: "/redefinir-senha#token",
      url: "/redefinir-senha#token=token-de-teste-0123456789",
      h1: 0,
    },
    {
      label: "/convite/<token>",
      url: buildInviteUrl(E2E_BASE_URL, token),
      h1: 1,
    },
    { label: "/privacidade", url: "/privacidade", h1: 1 },
  ]);
});

test("(b) admin: Início, Passagens, Solicitações, Dashboard, Conta e Administração", async ({
  page,
}) => {
  // Um cadastro e sete páginas: com a máquina carregada os 30 s padrão não bastam.
  test.slow();
  // Sem `?setor=` o dashboard do admin abre o primeiro setor ativo em ordem
  // alfabética, e os nomes do E2E são sorteados (`Setor <uuid>`): o gráfico de
  // estoque aparecia ou não conforme o setor que caía primeiro (P119). Este
  // setor, com uma contagem de ontem, garante o gráfico em toda rodada.
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const counter = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bia Teste",
  });
  const counted = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "delivered",
    deliveredBy: counter.id,
    deliveredAt: ago(DAY_MS),
  });
  await insertHandoverItem(db, {
    handoverId: counted.id,
    itemId: world.stretch.id,
    quantity: 12,
    snapshot: true,
  });
  await signUpAdmin(page, db, "Ana Teste");
  await expectHydrated(page, [
    { label: "/", url: "/", h1: 1 },
    { label: "/passagens", url: "/passagens", h1: 1 },
    // Sem `visao` a tela renderiza o Quadro e a Lista (uma escondida): ids
    // repetidos de propósito. A guarda olha uma visão só.
    {
      label: "/solicitacoes?visao=lista",
      url: "/solicitacoes?visao=lista",
      h1: 1,
    },
    {
      label: "/dashboard?setor=<id>",
      url: `/dashboard?setor=${world.sector.id}`,
      h1: 1,
    },
    { label: "/conta", url: "/conta", h1: 1 },
    { label: "/admin", url: "/admin", h1: 1 },
    { label: "/admin/equipe", url: "/admin/equipe", h1: 1 },
  ]);
});

test("(c) operador: Início e Passagens", async ({ page }) => {
  const world = await seedSector(db);
  await signUpOperator(page, db, world.sector.id, "Bruno Teste");
  await expectHydrated(page, [
    { label: "/", url: "/", h1: 1 },
    { label: "/passagens", url: "/passagens", h1: 1 },
  ]);
});

test("(d) celular: Passagens com a folha de filtros aberta não deixa id do cliente na página nem erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  await signUpAdmin(page, db, "Ana Teste");
  await page.setViewportSize({ width: 390, height: 844 });

  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) =>
    errors.push(`${error.name}: ${error.message}`),
  );

  await page.goto(`/passagens?setor=${world.sector.id}`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
  const closedSnapshot = await page.evaluate(snapshotDom);
  expect
    .soft(hydrationProblems(closedSnapshot, 1, errors), "folha fechada")
    .toEqual([]);

  // Aberta: a folha monta no cliente, depois da hidratação, então os ids `_r_` dela são legítimos
  // (lista fechada pelo próprio diálogo, nunca um filtro genérico). Qualquer outro id `_r_` na
  // página, ou uma mensagem de hidratação, reprova.
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const dialog = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(dialog).toBeVisible();
  const serverIds = new Set(closedSnapshot.ids);
  // Os ids dos portais do Base UI (o da folha e o do tooltip do botão): eles só existem no cliente.
  const dialogIds = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "[data-base-ui-portal], [data-base-ui-portal] [id]",
      ),
    )
      .map((node) => node.id)
      .filter((id) => id !== ""),
  );
  const open = withoutIds(await page.evaluate(snapshotDom), dialogIds);
  expect.soft(hydrationProblems(open, 1, errors), "folha aberta").toEqual([]);
  expect(
    dialogIds.filter((id) => serverIds.has(id)),
    "nenhum id do diálogo aparece no HTML do servidor (a folha só existe no cliente)",
  ).toEqual([]);
});

test("(e) celular: entrar com a janela larga, estreitar e recarregar não dá erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  await signUpAdmin(page, db, "Ana Teste");

  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) =>
    errors.push(`${error.name}: ${error.message}`),
  );

  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });

  for (const url of ["/", `/passagens?setor=${world.sector.id}`]) {
    errors.length = 0;
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
    expect
      .soft(hydrationProblems(await page.evaluate(snapshotDom), 1, errors), url)
      .toEqual([]);
  }
});

// A Passagem de turno refeita (D): o formulário, o resumo e as duas correções. O rail e a barra existem no DOM nas duas larguras
// (PD-E3), então a hidratação não pode depender da largura, e o ToastOffsetMarker só age depois dela.
async function seedPassagemPages() {
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const author = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const reviewer = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Carla Teste",
  });
  async function lines(handoverId: string) {
    await insertHandoverItem(db, {
      handoverId,
      itemId: world.net.id,
      quantity: 2,
      note: "Rasgada",
      snapshot: true,
    });
    await insertHandoverItem(db, {
      handoverId,
      itemId: world.stretch.id,
      quantity: 12,
      snapshot: true,
    });
  }
  const awaiting = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "delivered",
    deliveredBy: author.id,
    deliveredAt: ago(DAY_MS),
    shiftNameSnapshot: "Turno Dia",
    nextShiftText: "Conferir o lacre do ULD 12",
  });
  await lines(awaiting.id);
  const confirmed = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -2),
    status: "confirmed",
    deliveredBy: author.id,
    deliveredAt: ago(2 * DAY_MS),
    confirmedBy: reviewer.id,
    shiftNameSnapshot: "Turno Dia",
    occurrencesText: "Carga atrasada no portão 3",
  });
  await lines(confirmed.id);
  const checks: PageCheck[] = [
    {
      label: "/passagens/nova?setor=<id>",
      url: `/passagens/nova?setor=${world.sector.id}`,
      h1: 1,
    },
    {
      label: "/passagens/<aguardando>",
      url: `/passagens/${awaiting.id}`,
      h1: 1,
    },
    {
      label: "/passagens/<confirmada>",
      url: `/passagens/${confirmed.id}`,
      h1: 1,
    },
    {
      label: "/passagens/<aguardando>?editar=1",
      url: `/passagens/${awaiting.id}?editar=1`,
      h1: 1,
    },
    {
      label: "/passagens/<confirmada>?editar=1",
      url: `/passagens/${confirmed.id}?editar=1`,
      h1: 1,
    },
  ];
  return checks;
}

test("(f) admin: Passagem de turno, resumo e as duas correções", async ({
  page,
}) => {
  test.slow();
  const checks = await seedPassagemPages();
  await signUpAdmin(page, db, "Ana Teste");
  await expectHydrated(page, checks);
});

test("(g) celular: a Passagem de turno com a barra fixa, o resumo e as correções, com a sessão aberta na janela larga", async ({
  page,
}) => {
  test.slow();
  const checks = await seedPassagemPages();
  await signUpAdmin(page, db, "Ana Teste");
  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHydrated(page, checks);
});

// Solicitações refeita (E): o Quadro e a Lista estão os dois no DOM sem `visao`, e o trilho, as colunas e o seletor são CSS puro
// (PD-E3); com `visao` explícita a hidratação confere uma visão por vez. O sheet de filtros só existe no cliente depois do clique.
async function seedSolicitacoesPages() {
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const author = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const commented = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Repor stretch do ULD 12",
    createdAt: ago(2 * 3_600_000),
  });
  await insertRequestComment(db, {
    requestId: commented.id,
    authorId: author.id,
    body: "Já separei metade",
    createdAt: ago(3_600_000),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * DAY_MS),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Levar redes à doca",
    status: "in_transit",
    createdAt: ago(5 * 3_600_000),
    statusChangedAt: ago(3_600_000),
  });
  await seedRequestBatch(db, world, {
    createdBy: author.id,
    count: 22,
    prefix: "Lote",
    status: "delivered",
  });
  return world;
}

test("(h) celular: o Quadro, a Lista e a Tabela de Solicitações, com a sessão aberta na janela larga", async ({
  page,
}) => {
  test.slow();
  const world = await seedSolicitacoesPages();
  await signUpAdmin(page, db, "Ana Teste");
  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });

  const base = `/solicitacoes?setor=${world.sector.id}`;
  await expectHydrated(page, [
    {
      label: "/solicitacoes?visao=quadro (390)",
      url: `${base}&visao=quadro`,
      h1: 1,
    },
    {
      label: "/solicitacoes?visao=lista (390)",
      url: `${base}&visao=lista`,
      h1: 1,
    },
    {
      label: "/solicitacoes?visao=tabela (390)",
      url: `${base}&visao=tabela`,
      h1: 1,
    },
    {
      label: "/solicitacoes?visao=tabela&pagina=2 (390)",
      url: `${base}&visao=tabela&pagina=2`,
      h1: 1,
    },
    // Com filtro, busca e Status = Cancelada (o Quadro vira Lista): a pílula e o subtítulo também hidratam.
    {
      label: "/solicitacoes com filtros (390)",
      url: `${base}&visao=quadro&status=abertas&busca=Repor`,
      h1: 1,
    },
  ]);
});

test("(i) celular: Solicitações com a folha de filtros aberta não deixa id do cliente na página nem erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const world = await seedSolicitacoesPages();
  await signUpAdmin(page, db, "Ana Teste");
  await page.setViewportSize({ width: 390, height: 844 });

  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) =>
    errors.push(`${error.name}: ${error.message}`),
  );

  await page.goto(`/solicitacoes?setor=${world.sector.id}&visao=quadro`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
  const closedSnapshot = await page.evaluate(snapshotDom);
  expect
    .soft(hydrationProblems(closedSnapshot, 1, errors), "folha fechada")
    .toEqual([]);

  // Aberta: o sheet monta no cliente, depois da hidratação, então os ids `_r_` dele são legítimos (a lista fechada é o próprio
  // portal). Qualquer outro id `_r_` na página, ou uma mensagem de hidratação, reprova.
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const dialog = page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Fechar filtros" }),
  });
  await expect(dialog).toBeVisible();
  const serverIds = new Set(closedSnapshot.ids);
  const dialogIds = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "[data-base-ui-portal], [data-base-ui-portal] [id]",
      ),
    )
      .map((node) => node.id)
      .filter((id) => id !== ""),
  );
  const open = withoutIds(await page.evaluate(snapshotDom), dialogIds);
  expect.soft(hydrationProblems(open, 1, errors), "folha aberta").toEqual([]);
  expect(
    dialogIds.filter((id) => serverIds.has(id)),
    "nenhum id do sheet aparece no HTML do servidor (o sheet só existe no cliente)",
  ).toEqual([]);
});

// A Solicitação completa e o preview refeitos (F): a página tem o cabeçalho e a grade (wrappers `display: contents`, ordem do celular por
// CSS, PD-E3) do servidor e o compositor e os botões do cliente; o preview só monta no cliente (a rota interceptada). Os quatro estados
// do protótipo: em separação (origem, item e comentário), parada, cancelada (motivo) e entregue.
async function seedDetailPages() {
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const author = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const origin = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: author.id,
  });
  const description = "Repor stretch do ULD 12";
  const moving = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description,
    status: "in_transit",
    createdAt: ago(3 * DAY_MS),
    statusChangedAt: ago(DAY_MS),
    originHandoverId: origin.id,
  });
  await insertRequestItem(db, {
    requestId: moving.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await insertRequestComment(db, {
    requestId: moving.id,
    authorId: author.id,
    body: "Já separei metade",
    createdAt: ago(3_600_000),
  });
  const stale = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * DAY_MS),
  });
  const done = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Trocar lacres",
    status: "delivered",
    createdAt: ago(2 * DAY_MS),
    statusChangedAt: ago(DAY_MS),
  });
  const cancelled = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Pedido repetido",
    status: "cancelled",
    cancelReason: "Pedido duplicado",
    createdAt: ago(2 * DAY_MS),
    statusChangedAt: ago(DAY_MS),
  });
  const checks: PageCheck[] = [
    {
      label: "/solicitacoes/<em separação>",
      url: `/solicitacoes/${moving.id}`,
      h1: 1,
    },
    {
      label: "/solicitacoes/<parada>",
      url: `/solicitacoes/${stale.id}`,
      h1: 1,
    },
    {
      label: "/solicitacoes/<entregue>",
      url: `/solicitacoes/${done.id}`,
      h1: 1,
    },
    {
      label: "/solicitacoes/<cancelada>",
      url: `/solicitacoes/${cancelled.id}`,
      h1: 1,
    },
    {
      label: "/solicitacoes/<em separação>?comentarios=100",
      url: `/solicitacoes/${moving.id}?comentarios=100`,
      h1: 1,
    },
  ];
  return { world, description, checks };
}

test("(j) admin: a Solicitação completa nos quatro estados e com ?comentarios=, a 1440", async ({
  page,
}) => {
  test.slow();
  const { checks } = await seedDetailPages();
  await signUpAdmin(page, db, "Ana Teste");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectHydrated(page, checks);
});

test("(k) celular: a Solicitação completa nos quatro estados, com a sessão aberta na janela larga", async ({
  page,
}) => {
  test.slow();
  const { checks } = await seedDetailPages();
  await signUpAdmin(page, db, "Ana Teste");
  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois (a ordem do celular e os tamanhos são CSS).
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHydrated(page, checks);
});

test("(l) Solicitações com o preview aberto (1440 e 390): nenhum id do cliente fora do portal e nenhum erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const { world, description } = await seedDetailPages();
  await signUpAdmin(page, db, "Ana Teste");
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) =>
    errors.push(`${error.name}: ${error.message}`),
  );

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    errors.length = 0;
    await page.setViewportSize(viewport);
    await page.goto(`/solicitacoes?setor=${world.sector.id}&visao=quadro`);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
    const closed = await page.evaluate(snapshotDom);
    expect
      .soft(hydrationProblems(closed, 1, errors), `fechado (${viewport.width})`)
      .toEqual([]);

    // Abre pelo cartão (navegação no cliente: a rota interceptada) e espera o conteúdo trocar o esqueleto.
    await page.getByRole("link", { name: description, exact: true }).click();
    const sheet = page.getByRole("dialog", { name: /^Solicitação para / });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Comentar" })).toBeVisible();
    await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });

    // Os ids `_r_` do painel (e do tooltip do "Fechar") são legítimos: só existem no cliente, depois da hidratação. Qualquer outro
    // id do cliente na página, ou uma mensagem de hidratação, reprova.
    const portalIds = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "[data-base-ui-portal], [data-base-ui-portal] [id]",
        ),
      )
        .map((node) => node.id)
        .filter((id) => id !== ""),
    );
    const open = withoutIds(await page.evaluate(snapshotDom), portalIds);
    expect
      .soft(
        hydrationProblems(open, 1, errors),
        `preview aberto (${viewport.width})`,
      )
      .toEqual([]);
    expect(
      portalIds.filter((id) => new Set(closed.ids).has(id)),
      "nenhum id do painel aparece no HTML do servidor (o painel só existe no cliente)",
    ).toEqual([]);
  }
});
