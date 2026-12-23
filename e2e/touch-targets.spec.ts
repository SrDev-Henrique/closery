import { expect, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";
import { addDays } from "@/features/handovers/saoPaulo";

import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertInvite,
  insertRequest,
  insertRequestComment,
  insertRequestItem,
  insertUser,
  isolateFirstAccess,
  openE2eDb,
  userIdByEmail,
} from "./db";
import {
  ago,
  seedComments,
  seedRequestBatch,
  seedSector,
  signUpAdmin,
  signUpOperator,
  signUpWithInviteToken,
  test,
  unique,
  uniqueEmail,
} from "./helpers";

// Guarda de alvos de toque (P12, ui-rules §1.4): no celular (390x844) todo
// controle visível mede pelo menos 44x44. Os testes de classe (touchTargets
// do ui/) cobrem só os primitivos; os links soltos dos nossos componentes só
// aparecem medindo a tela de verdade. Os primitivos que a P12 citava
// (SidebarMenuButton sm e ícone, InputGroup, SidebarInput) não aparecem em
// nenhuma tela: se um aparecer, este guarda reprova.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

let pool: Pool;
let db: Db;
// Os `restore` do `isolateFirstAccess` (teste do Início do admin), desfeitos em
// ordem inversa antes de fechar o pool: os specs seguintes acham o banco como antes.
const restores: (() => Promise<void>)[] = [];
test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});
test.afterAll(async () => {
  for (const restore of restores.reverse()) await restore();
  await pool.end();
});

const MIN = 44;

// Um token no formato do link de redefinição (43 caracteres base64url): só
// abre o formulário, nenhuma requisição é feita até a pessoa enviar.
const FORMAT_ONLY_TOKEN = "a".repeat(43);

// Lista os controles visíveis menores que 44px. Ficam de fora: o link `inline`
// no meio de uma frase (dentro de p, li ou label que tem mais texto que ele; um
// link `inline` sozinho numa linha, ou dentro de div, td ou span, é medido) e o
// "link esticado" do cartão (after:inset-0), cuja área de toque é o cartão
// inteiro.
async function smallTargets(page: Page): Promise<string[]> {
  // Diálogo e menu entram com zoom/deslize: medir no meio da animação dá 43px.
  await page.waitForTimeout(500);
  return page.evaluate((min) => {
    const selector =
      "a, button, input, select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=switch], [role=checkbox], [role=option], [role=combobox], [role=radio]";
    const small: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") continue;
      // Só o input de rádio ou de caixa escondido do Base UI (type=radio ou checkbox, aria-hidden, caixa de
      // até 1x1; o do `Switch` é o checkbox) não é um alvo: o alvo é o `role=radio` ou `role=switch` ao lado, que
      // é medido. Um input escondido de outro tipo ou de tamanho real continua sendo medido.
      if (
        el.tagName === "INPUT" &&
        el.getAttribute("aria-hidden") === "true" &&
        ((el as HTMLInputElement).type === "radio" ||
          (el as HTMLInputElement).type === "checkbox") &&
        rect.width <= 1 &&
        rect.height <= 1
      )
        continue;
      // O input de formulário escondido do `Select` do Base UI (aria-hidden, fora do Tab, até 1x1, logo depois do
      // gatilho `role=combobox`): o alvo é o gatilho, que é medido. Só aparece aqui dentro de um diálogo.
      if (
        el.tagName === "INPUT" &&
        el.getAttribute("aria-hidden") === "true" &&
        el.tabIndex === -1 &&
        el.previousElementSibling?.getAttribute("role") === "combobox" &&
        rect.width <= 1 &&
        rect.height <= 1
      )
        continue;
      // Campo de data dentro de um rótulo (o cartão da folha): o toque cai no rótulo e foca o
      // campo, então o alvo é o rótulo. Só `type=date`: qualquer outro input continua sendo medido.
      if (el.tagName === "INPUT" && (el as HTMLInputElement).type === "date") {
        const wrapper = el.closest("label")?.getBoundingClientRect();
        if (wrapper && wrapper.width >= min && wrapper.height >= min) continue;
      }
      if (
        el.closest("[aria-hidden=true],[inert],[hidden]") &&
        !el.closest("[role=dialog]")
      )
        continue;
      if (rect.right < 0 || rect.left > window.innerWidth) continue;
      if (rect.width >= min && rect.height >= min) continue;
      // O desenho pode ter menos de 44px quando um pseudo-elemento absoluto amplia só a área de toque (os botões do contador,
      // PD-E16: desenho de 40, área de 44): vale a caixa dele, desde que comece no elemento ou além dele.
      const stretched = ["::before", "::after"].some((pseudo) => {
        const area = getComputedStyle(el, pseudo);
        const width = Number.parseFloat(area.width);
        const height = Number.parseFloat(area.height);
        const top = Number.parseFloat(area.top);
        const left = Number.parseFloat(area.left);
        // Cobre o elemento inteiro: além da esquerda e do topo, também a direita e embaixo.
        return (
          area.position === "absolute" &&
          area.content !== "none" &&
          width >= min &&
          height >= min &&
          top <= 0 &&
          left <= 0 &&
          left + width >= rect.width &&
          top + height >= rect.height
        );
      });
      if (stretched) continue;
      const block = el.closest("p, li, label");
      if (
        el.tagName === "A" &&
        style.display === "inline" &&
        block !== null &&
        (block.textContent ?? "").trim() !== (el.textContent ?? "").trim()
      )
        continue;
      if ((el.getAttribute("class") ?? "").includes("after:inset-0")) continue;
      const label = (
        el.getAttribute("aria-label") ??
        el.textContent ??
        el.tagName
      )
        .trim()
        .slice(0, 40);
      small.push(
        `${el.tagName.toLowerCase()} "${label}" ${Math.round(rect.width)}x${Math.round(rect.height)}`,
      );
    }
    return small;
  }, MIN);
}

// `expect.soft`: o teste continua nas outras telas e o relatório lista todos os
// achados de uma vez (uma tela por linha), em vez de parar no primeiro.
async function expectTouchSized(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  expect.soft(await smallTargets(page), `${path} no celular`).toEqual([]);
}

test("operador: telas públicas e do operador, menu e diálogo têm alvos de toque de 44px", async ({
  page,
}) => {
  // Cada teste mede dezenas de telas (500 ms de espera e networkidle em cada
  // uma): com a máquina carregada os 30 s padrão não bastam.
  test.slow();
  const world = await seedSector(db);
  const caio = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Caio Teste",
  });
  const request = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: caio.id,
    destinationId: world.destination.id,
    description: "Repor stretch",
    createdAt: ago(2 * 3_600_000),
  });
  await insertRequestItem(db, {
    requestId: request.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  // Parada há 5 dias: entra em "Paradas há mais tempo" no Início (a linha
  // inteira é um link esticado, que este guarda não mede pelo próprio link).
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: caio.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * 24 * 3_600_000),
  });
  // Uma passagem entregue ontem, com contagem: sem ela o /dashboard mostra o
  // estado vazio e nem o link da última contagem nem o total do anel aparecem
  // (hoje fica livre: /passagens/nova abre o formulário do turno).
  const handover = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "delivered",
    deliveredBy: caio.id,
    deliveredAt: ago(24 * 3_600_000),
    nextShiftText: "Conferir o lacre do ULD 12",
    occurrencesText: "Carga atrasada no portão 3",
    shiftNameSnapshot: "Turno Dia",
  });
  await insertHandoverItem(db, {
    handoverId: handover.id,
    itemId: world.stretch.id,
    quantity: 12,
    snapshot: true,
  });
  await insertHandoverItem(db, {
    handoverId: handover.id,
    itemId: world.net.id,
    quantity: 2,
    note: "Rasgada",
    snapshot: true,
  });

  // Antes de entrar: sem o fragmento (Link incompleto), com ele (o formulário).
  // A página anterior é sempre outra, senão a troca de fragmento não recarrega.
  await expectTouchSized(page, "/redefinir-senha");
  await expectTouchSized(page, "/entrar");
  await expectTouchSized(page, "/privacidade");
  await expectTouchSized(page, `/redefinir-senha#token=${FORMAT_ONLY_TOKEN}`);
  // O convite válido (só se abre a página, o formulário não é enviado).
  const { token } = await insertInvite(db, {
    role: "operator",
    sectorId: world.sector.id,
  });
  await expectTouchSized(page, buildInviteUrl(E2E_BASE_URL, token));
  await signUpOperator(page, db, world.sector.id, "Ana Teste");

  for (const path of [
    "/bem-vindo",
    "/",
    "/passagens",
    `/passagens/nova?turno=${world.shift.id}&data=${world.today}`,
    `/passagens/${handover.id}`,
    "/solicitacoes?visao=lista",
    `/solicitacoes/${request.id}`,
    "/dashboard",
    "/conta",
  ]) {
    await expectTouchSized(page, path);
  }

  // A linha da solicitação parada do Início é um link esticado (after:inset-0):
  // o guarda ignora o link, então mede a linha.
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const rowHeights = await page
    .locator('[data-slot="open-request-row"]')
    .evaluateAll((rows) =>
      rows.map((row) => Math.round(row.getBoundingClientRect().height)),
    );
  expect(
    rowHeights.length,
    "o Início lista a solicitação parada",
  ).toBeGreaterThan(0);
  expect
    .soft(
      rowHeights.filter((height) => height < MIN),
      "linhas de solicitação do Início",
    )
    .toEqual([]);

  await page.goto("/");
  await page.getByRole("button", { name: "Alternar menu" }).click();
  await expect(
    page.getByRole("button", { name: "Fechar menu", exact: true }),
  ).toBeVisible();
  expect.soft(await smallTargets(page), "menu lateral").toEqual([]);
  await page.keyboard.press("Escape");

  await page.goto("/solicitacoes?visao=lista");
  await page.getByRole("button", { name: "Nova solicitação" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect.soft(await smallTargets(page), "diálogo Nova solicitação").toEqual([]);
  // A lista de escolha aberta e a linha de um item (contador e remover).
  const requestDialog = page.getByRole("dialog");
  await requestDialog.getByRole("button", { name: "Adicionar item" }).click();
  const option = requestDialog.getByRole("button", { name: /^Stretch/ });
  await expect(option).toBeVisible();
  expect.soft(await smallTargets(page), "lista de itens").toEqual([]);
  await option.click();
  await expect(
    requestDialog.getByRole("button", { name: "Remover Stretch" }),
  ).toBeVisible();
  expect.soft(await smallTargets(page), "linha de item").toEqual([]);
});

test("admin: o Início com seletor de setor, convite, cartões e tema têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  // Um segundo setor ativo: o seletor aparece com mais de uma opção.
  await seedSector(db);
  restores.push(await isolateFirstAccess(db));
  await signUpAdmin(page, db, "Carla Teste");

  // Primeiro acesso: o cartão "Convide sua equipe" (Gerar convites e Agora não)
  // está na tela medida, junto do seletor e do switch de tema do cabeçalho.
  await expectTouchSized(page, `/?setor=${world.sector.id}`);
  await expect(
    page.getByRole("heading", { name: "Convide sua equipe" }),
  ).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Setor" })).toBeVisible();
  await expect(page.getByRole("switch", { name: "Tema escuro" })).toBeVisible();
});

test("admin: telas de cadastro e o diálogo do link de nova senha têm alvos de toque de 44px", async ({
  page,
}) => {
  // Cada teste mede dezenas de telas (500 ms de espera e networkidle em cada
  // uma): com a máquina carregada os 30 s padrão não bastam.
  test.slow();
  const world = await seedSector(db);
  // O banco do E2E só é limpo entre execuções e a Equipe pagina de 50 em 50,
  // em ordem alfabética: o nome é único e começa por "Aaa" para ficar na
  // primeira página mesmo depois dos outros specs.
  const personName = `Aaa Teste ${unique()}`;
  await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: personName,
  });
  await signUpAdmin(page, db, "Gabriela Cadastros");

  for (const path of [
    "/admin",
    "/admin/setores",
    "/admin/turnos",
    "/admin/itens",
    "/admin/destinos",
    "/admin/equipe",
  ]) {
    await expectTouchSized(page, path);
  }

  await page.goto("/admin/equipe");
  await page
    .getByRole("button", {
      name: `Gerar link de nova senha para ${personName}`,
    })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Link de nova senha" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "diálogo Link de nova senha")
    .toEqual([]);
});

test("admin: /passagens tem alvos de toque de 44px", async ({ page }) => {
  test.slow();
  await seedSector(db);
  await signUpAdmin(page, db, "Helena Cadastros");
  await expectTouchSized(page, "/passagens");
});

test("admin: Passagem de turno (turno, observação e barra), resumo e correções têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  // Um segundo setor ativo: o seletor de setor aparece em /passagens/nova.
  await seedSector(db);
  const carla = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Carla Teste",
  });
  const diego = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Diego Teste",
  });
  // O item zerado cria o acordeão "Demais itens" no resumo.
  async function withLines(handoverId: string) {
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
      quantity: 0,
      snapshot: true,
    });
  }
  const confirmed = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -2),
    status: "confirmed",
    deliveredBy: carla.id,
    deliveredAt: ago(2 * 24 * 3_600_000),
    confirmedBy: diego.id,
    shiftNameSnapshot: "Turno Dia",
    occurrencesText: "Carga atrasada no portão 3",
    nextShiftText: "Conferir o lacre do ULD 12",
  });
  await withLines(confirmed.id);
  await insertHandoverCorrection(db, {
    handoverId: confirmed.id,
    field: "item_quantity",
    itemId: world.net.id,
    oldValue: "1",
    newValue: "2",
    reason: "Contagem errada",
    correctedBy: diego.id,
  });
  const awaiting = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "delivered",
    deliveredBy: carla.id,
    deliveredAt: ago(24 * 3_600_000),
    shiftNameSnapshot: "Turno Dia",
    nextShiftText: "Conferir o lacre do ULD 12",
  });
  await withLines(awaiting.id);
  // O rascunho de hoje, com a observação já salva (o estado "salva" e o excluir).
  const draft = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: carla.id,
  });
  await insertHandoverItem(db, {
    handoverId: draft.id,
    itemId: world.net.id,
    quantity: 2,
    note: "Rasgada",
  });
  await signUpAdmin(page, db, "Ana Teste");

  // O formulário do admin: o cartão do setor, o turno, as solicitações, a observação salva, aberta e o menu do turno.
  await expectTouchSized(
    page,
    `/passagens/nova?setor=${world.sector.id}&turno=${world.shift.id}&data=${world.today}`,
  );
  await page
    .getByLabel("Editar observação de Rede de proteção", { exact: true })
    .click();
  expect
    .soft(await smallTargets(page), "observação aberta (X e ✓)")
    .toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("combobox", { name: "Turno" }).click();
  expect.soft(await smallTargets(page), "menu do turno aberto").toEqual([]);
  await page.keyboard.press("Escape");

  // O resumo (aguardando e confirmada com correção) e as duas correções, com a barra do celular.
  for (const path of [
    `/passagens/${awaiting.id}`,
    `/passagens/${confirmed.id}`,
    `/passagens/${awaiting.id}?editar=1`,
    `/passagens/${confirmed.id}?editar=1`,
  ]) {
    await expectTouchSized(page, path);
  }

  // O acordeão "Demais itens" aberto e o diálogo do "Cancelar" da correção alterada.
  await page.goto(`/passagens/${confirmed.id}`);
  await page.getByText("Demais itens").first().click();
  expect.soft(await smallTargets(page), "Demais itens aberto").toEqual([]);
  await page.goto(`/passagens/${confirmed.id}?editar=1`);
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("link", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Descartar a correção?" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "diálogo Descartar a correção?")
    .toEqual([]);
});

test("admin: a folha de filtros aberta em /passagens tem alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  await seedSector(db);
  await signUpAdmin(page, db, "Helena Cadastros");
  await page.goto("/passagens");
  await page.waitForLoadState("networkidle");

  // O botão de fechar, os rádios do período e os chips ficam dentro do diálogo,
  // que o guarda mede mesmo com o resto da página inerte.
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(sheet).toBeVisible();
  await expect(
    sheet.getByRole("button", { name: "Fechar filtros" }),
  ).toBeVisible();
  await expect(sheet.getByRole("radio").first()).toBeVisible();
  expect
    .soft(await smallTargets(page), "folha de filtros em /passagens")
    .toEqual([]);

  // O círculo de fechar (40px) continua onde o desenho o põe: a borda direita dele encosta na borda de conteúdo do
  // cabeçalho (o padding de 20px), e a área de toque de 44px é que avança 2px além dela (-mr-0.5).
  const close = await sheet
    .getByRole("button", { name: "Fechar filtros" })
    .evaluate((el) => {
      const outer = el.getBoundingClientRect();
      const inner = (
        el.firstElementChild as HTMLElement
      ).getBoundingClientRect();
      const header = el.parentElement as HTMLElement;
      const contentRight =
        header.getBoundingClientRect().right -
        Number.parseFloat(getComputedStyle(header).paddingRight);
      return {
        circle: Math.round(inner.width),
        target: Math.round(outer.width),
        circleToContentEdge: Math.round(contentRight - inner.right),
      };
    });
  expect(close).toEqual({ circle: 40, target: 44, circleToContentEdge: 0 });

  // O anel de foco do rádio é a pílula visível (36px, 4px para dentro do alvo de 44px), não o alvo.
  await page.keyboard.press("Tab");
  const radio = sheet.getByRole("radio").first();
  await radio.focus();
  const ring = await radio.evaluate((el) => {
    const own = getComputedStyle(el);
    const after = getComputedStyle(el, "::after");
    const target = el.getBoundingClientRect();
    return {
      // o alvo de 44px em si não desenha anel nem contorno: o foco aparece só na pílula
      ownRing:
        (own.boxShadow !== "none" &&
          !own.boxShadow.startsWith("rgba(0, 0, 0, 0)")) ||
        own.outlineStyle !== "none",
      pillRing: after.boxShadow !== "none",
      pillHeight: Number.parseFloat(after.height),
      targetHeight: target.height,
    };
  });
  expect(ring.targetHeight).toBe(44);
  expect(ring.pillHeight).toBe(36);
  expect(ring.pillRing).toBe(true);
  expect(ring.ownRing).toBe(false);
});

test("admin: /passagens com mais de 20 linhas (paginação numerada, páginas 1 e 2) tem alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, {
    shiftCreatedAt: ago(40 * 24 * 3_600_000),
  });
  await signUpAdmin(page, db, "Helena Cadastros");

  await expectTouchSized(
    page,
    `/passagens?setor=${world.sector.id}&periodo=30`,
  );
  await expect(
    page.getByRole("navigation", { name: "Paginação" }),
  ).toBeVisible();
  await expect(page.locator("main ul > li")).toHaveCount(20);
  await expectTouchSized(
    page,
    `/passagens?setor=${world.sector.id}&periodo=30&pagina=2`,
  );
});

test("admin: a folha com o Intervalo aberto (os dois campos de data) tem alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  await signUpAdmin(page, db, "Helena Cadastros");
  await page.goto(`/passagens?setor=${world.sector.id}`);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("radio", { name: "Intervalo", exact: true }).click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  await expect(
    sheet.locator('input[type="date"]:visible').first(),
  ).toBeVisible();
  await expect(sheet.locator('input[type="date"]:visible')).toHaveCount(2);
  expect
    .soft(await smallTargets(page), "folha com o Intervalo em /passagens")
    .toEqual([]);
});

test("operador: o Quadro, a Lista, a Tabela (com paginação) e a folha de filtros (com os dois Intervalos) em /solicitacoes têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const diego = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Diego Teste",
  });
  // Descrição longa (clamp de 2 linhas), item, comentário e uma parada há 5 dias: todos os controles do cartão aparecem.
  const first = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: diego.id,
    destinationId: world.destination.id,
    description:
      "Repor stretch do ULD 12 e conferir o lacre da doca com a equipe da noite antes da saída",
    createdAt: ago(2 * 3_600_000),
  });
  await insertRequestItem(db, {
    requestId: first.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await insertRequestComment(db, {
    requestId: first.id,
    authorId: diego.id,
    body: "Já separei metade",
    createdAt: ago(3_600_000),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: diego.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * 24 * 3_600_000),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: diego.id,
    destinationId: world.destination.id,
    description: "Levar redes à doca",
    status: "in_transit",
    createdAt: ago(5 * 3_600_000),
    statusChangedAt: ago(3_600_000),
  });
  // 21 entregues: o "Carregar mais" do Quadro (20 por coluna) e a segunda página da Tabela aparecem.
  await seedRequestBatch(db, world, {
    createdBy: diego.id,
    count: 21,
    prefix: "Lote",
    status: "delivered",
  });
  await signUpOperator(page, db, world.sector.id, "Ana Teste");

  for (const path of [
    "/solicitacoes?visao=quadro",
    "/solicitacoes?visao=quadro&busca=Repor",
    "/solicitacoes?visao=lista&busca=Repor",
    "/solicitacoes?visao=tabela",
    "/solicitacoes?visao=tabela&pagina=2",
    "/solicitacoes?visao=quadro&status=entregue&parada=1",
  ]) {
    await expectTouchSized(page, path);
  }

  // A folha de filtros aberta, depois com os dois Intervalos (quatro campos de data): o guarda mede o diálogo todo.
  await page.goto("/solicitacoes?visao=quadro");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Fechar filtros" }),
  });
  await expect(sheet).toBeVisible();
  await expect(
    sheet.getByRole("switch", { name: "Só as paradas" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "folha de filtros em /solicitacoes")
    .toEqual([]);

  await sheet
    .getByRole("radiogroup", { name: "Período" })
    .getByRole("radio", { name: "Intervalo", exact: true })
    .click();
  await sheet
    .getByRole("radiogroup", { name: "Entregue em" })
    .getByRole("radio", { name: "Intervalo", exact: true })
    .click();
  await expect(sheet.locator('input[type="date"]:visible')).toHaveCount(4);
  expect
    .soft(
      await smallTargets(page),
      "folha de filtros com os dois Intervalos em /solicitacoes",
    )
    .toEqual([]);
});

test("operador: a página da solicitação, o diálogo de cancelar, o preview aberto, o cancelamento inline e o 'Apagar comentário?' em /solicitacoes têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const email = await signUpOperator(page, db, world.sector.id, "Ana Teste");
  const ana = await userIdByEmail(db, email);
  const draft = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: bruno.id,
  });
  const description = "Repor stretch do ULD 12";
  // Em separação, com origem, item e 55 comentários (o "Ver comentários anteriores" aparece) e um da Ana (o "Apagar").
  const open = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    status: "in_transit",
    createdAt: ago(5 * 3_600_000),
    statusChangedAt: ago(3_600_000),
    originHandoverId: draft.id,
  });
  await insertRequestItem(db, {
    requestId: open.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await seedComments(db, {
    requestId: open.id,
    authorId: bruno.id,
    count: 54,
    prefix: "Nota",
  });
  await insertRequestComment(db, {
    requestId: open.id,
    authorId: ana,
    body: "Já separei metade",
    createdAt: ago(30_000),
  });
  // Cancelada (o motivo na linha do tempo e nos comentários) e parada há 5 dias (o selo âmbar).
  const cancelled = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: "Pedido repetido",
    status: "cancelled",
    cancelReason: "Pedido duplicado",
    createdAt: ago(7 * 3_600_000),
    statusChangedAt: ago(3 * 3_600_000),
  });
  const stale = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * 24 * 3_600_000),
  });

  for (const path of [
    `/solicitacoes/${open.id}`,
    `/solicitacoes/${cancelled.id}`,
    `/solicitacoes/${stale.id}`,
  ]) {
    await expectTouchSized(page, path);
  }

  // O diálogo de cancelar na página (campo, contador, "Voltar" e o botão sólido).
  await page.goto(`/solicitacoes/${open.id}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(
    page.getByRole("dialog", { name: "Cancelar solicitação" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "diálogo Cancelar solicitação (página)")
    .toEqual([]);
  await page.keyboard.press("Escape");

  // O preview aberto sobre a Lista, o bloco de cancelamento inline e o "Apagar comentário?" de dentro dele.
  await page.goto("/solicitacoes?visao=lista");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: description, exact: true }).click();
  const sheet = page.getByRole("dialog", { name: /^Solicitação para / });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Comentar" })).toBeVisible();
  expect.soft(await smallTargets(page), "preview aberto").toEqual([]);

  await sheet.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(sheet.getByLabel("Motivo do cancelamento")).toBeVisible();
  expect
    .soft(await smallTargets(page), "preview com o cancelamento inline")
    .toEqual([]);
  await page.keyboard.press("Escape");
  await expect(sheet.getByLabel("Motivo do cancelamento")).toBeHidden();

  await sheet.getByRole("button", { name: /^Apagar comentário de / }).click();
  await expect(
    page.getByRole("dialog", { name: "Apagar comentário?" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "Apagar comentário? dentro do preview")
    .toEqual([]);
});

test("primeiro acesso e Conta: o formulário de perfil, o diálogo do avatar, as abas e as grades têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const { token } = await insertInvite(db, {
    role: "operator",
    sectorId: world.sector.id,
  });
  await signUpWithInviteToken(page, token, {
    name: "Gil Teste",
    email: uniqueEmail(),
  });
  await page.getByRole("link", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/perfil\/configurar$/);

  // Sem avatar: o convite para criar. Com o editor aberto: as abas das partes, a grade do rosto e a do fundo.
  expect
    .soft(await smallTargets(page), "/perfil/configurar sem avatar")
    .toEqual([]);
  await page.getByRole("button", { name: "Criar avatar" }).click();
  await expect(page.getByRole("tab", { name: "Cabelo" })).toBeVisible();
  expect
    .soft(await smallTargets(page), "/perfil/configurar, aba do rosto")
    .toEqual([]);
  await page.getByRole("tab", { name: "Fundo" }).click();
  expect
    .soft(await smallTargets(page), "/perfil/configurar, aba Fundo")
    .toEqual([]);

  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);

  // A Conta: o cartão do perfil (o avatar e o "Editar avatar") e, aberto o diálogo (tela cheia no celular), o
  // X, as abas, as grades do rosto e do fundo, o "Aleatório" e o rodapé.
  await page.goto("/conta");
  const card = page.getByRole("region", { name: "Seu perfil" });
  await expect(
    card.getByRole("button", { name: "Editar avatar" }).last(),
  ).toBeVisible();
  expect.soft(await smallTargets(page), "/conta com o avatar").toEqual([]);

  await card.getByRole("button", { name: "Editar avatar" }).last().click();
  const dialog = page.getByRole("dialog", { name: "Editar avatar" });
  await expect(dialog.getByRole("tab", { name: "Cabelo" })).toBeVisible();
  expect
    .soft(await smallTargets(page), "/conta, diálogo do avatar, aba do rosto")
    .toEqual([]);
  await dialog.getByRole("tab", { name: "Fundo" }).click();
  expect
    .soft(await smallTargets(page), "/conta, diálogo do avatar, aba Fundo")
    .toEqual([]);
  // "Remover" troca o seletor pelo convite para criar: o botão do convite também é alvo de toque.
  await dialog.getByRole("button", { name: "Remover" }).click();
  await expect(
    dialog.getByRole("button", { name: "Criar avatar" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "/conta, diálogo do avatar sem avatar")
    .toEqual([]);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
});
