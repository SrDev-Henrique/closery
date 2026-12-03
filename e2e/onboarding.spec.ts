import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import type { Pool } from "pg";

import { sector } from "@/db/schema";
import type { Db } from "@/db/types";

import {
  insertDestination,
  insertInvite,
  insertItem,
  insertSector,
  insertShift,
  isolateOperation,
  openE2eDb,
  setSetupCompletedAt,
  setupCompletedAtOf,
} from "./db";
import {
  seedSector,
  signUpAdmin,
  signUpOperator,
  signUpWithInviteToken,
  test,
  unique,
  uniqueEmail,
} from "./helpers";

// A Configuração inicial do primeiro administrador (/configuracao). O banco é o mesmo de todos os specs
// (`workers: 1`) e o e2e/global-setup.ts o deixa com a configuração concluída; aqui cada teste a reabre e tira de
// uso os setores e destinos que já estavam ativos (`isolateOperation`), cadastra a operação do zero com nomes
// só dele e, no fim, devolve o banco como estava.

let pool: Pool;
let db: Db;
let restore: () => Promise<void> = async () => {};

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.beforeEach(async () => {
  restore = await isolateOperation(db);
});

test.afterEach(async () => {
  await restore();
  restore = async () => {};
});

test.afterAll(async () => {
  await pool.end();
});

// O primeiro administrador entra pelo convite e, no "Agora não" do /bem-vindo, cai na configuração (é o que o
// portão faz com quem ainda não a concluiu).
async function signUpFirstAdmin(page: Page, name = "Ana Teste") {
  const { token } = await insertInvite(db, { role: "admin" });
  await signUpWithInviteToken(page, token, { name, email: uniqueEmail() });
  await page.getByRole("link", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/configuracao/);
  await hydrated(page);
}

// Clicar antes de o React assumir a página não faz nada: espera a rede parar (o JS já chegou e hidratou).
async function hydrated(page: Page) {
  await page.waitForLoadState("networkidle");
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await hydrated(page);
}

const title = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });
const next = (page: Page) =>
  page.getByRole("button", { name: "Continuar", exact: true });
const footer = (page: Page) => page.locator('[data-slot="onboarding-footer"]');
const adicionar = (page: Page) =>
  page.getByRole("button", { name: "Adicionar", exact: true });

async function sectorsNamed(name: string) {
  return db
    .select({ id: sector.id, active: sector.active })
    .from(sector)
    .where(eq(sector.name, name));
}

test("primeiro administrador: monta a operação nas seis etapas, conclui e chega a Configurar perfil", async ({
  page,
}) => {
  test.slow();
  const suffix = unique();
  const doca = `Doca ${suffix}`;
  const patio = `Pátio ${suffix}`;
  const balcao = `Balcão ${suffix}`;
  const redes = `Redes ${suffix}`;
  await signUpFirstAdmin(page);

  // 1. Setores. Sem nenhum, o "Continuar" não passa e o rodapé diz o que falta.
  await expect(page).toHaveTitle(/Configuração inicial/);
  await expect(title(page, "Setores")).toBeVisible();
  await next(page).click();
  await expect(footer(page).getByRole("alert")).toHaveText(
    /Cadastre pelo menos um setor/,
  );
  await expect(title(page, "Setores")).toBeVisible();

  for (const name of [doca, patio]) {
    await page.getByLabel("Nome do setor").fill(name);
    await adicionar(page).click();
    await expect(
      page
        .getByRole("list", { name: "Setores cadastrados" })
        .getByRole("heading", { name }),
    ).toBeVisible();
    await expect(page.getByLabel("Nome do setor")).toHaveValue("");
  }
  await expect(footer(page).getByRole("alert")).toHaveCount(0);
  await next(page).click();

  // 2. Turnos: o formulário já vem preenchido; o segundo setor copia os turnos do primeiro.
  await expect(title(page, "Turnos")).toBeVisible();
  await expect(page).toHaveURL(/etapa=turnos/);
  await expect(page.getByRole("tab", { name: doca })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByLabel("Nome do turno")).not.toHaveValue("");
  await adicionar(page).click();
  await expect(
    page.getByRole("list", { name: `Turnos de ${doca}` }).getByRole("listitem"),
  ).toHaveCount(1);
  await page.getByRole("tab", { name: patio }).click();
  await page
    .getByRole("button", { name: `Copiar os turnos de ${doca}` })
    .click();
  await expect(
    page
      .getByRole("list", { name: `Turnos de ${patio}` })
      .getByRole("listitem"),
  ).toHaveCount(1);
  await next(page).click();

  // 3. Itens: um item no primeiro setor e a cópia para o segundo.
  await expect(title(page, "Itens")).toBeVisible();
  await page.getByLabel("Nome do item").fill(redes);
  // A unidade é o Select do app (lista em popover), não o seletor do aparelho: abre pelo gatilho e escolhe pela opção.
  await page.getByRole("combobox", { name: "Unidade" }).click();
  await page.getByRole("option", { name: "Rolo", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Unidade" })).toContainText(
    "Rolo",
  );
  await adicionar(page).click();
  const docaItems = page.getByRole("list", { name: `Itens de ${doca}` });
  await expect(docaItems.getByText(redes)).toBeVisible();
  await expect(docaItems.getByText("Rolo", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: patio }).click();
  await page
    .getByRole("button", { name: `Copiar os itens de ${doca}` })
    .click();
  await expect(
    page.getByRole("list", { name: `Itens de ${patio}` }).getByText(redes),
  ).toBeVisible();
  await next(page).click();

  // 4. Destinos.
  await expect(title(page, "Destinos")).toBeVisible();
  await page.getByLabel("Nome do destino").fill(balcao);
  await adicionar(page).click();
  await expect(
    page.getByRole("list", { name: "Destinos cadastrados" }).getByText(balcao),
  ).toBeVisible();
  await next(page).click();

  // 5. Revisão: o resumo bate com o cadastrado, sem pendência, e recarregar volta para a mesma etapa.
  await expect(title(page, "Revisão")).toBeVisible();
  const summary = page.locator('[data-slot="review-summary"]');
  await expect(summary).toContainText(/2 setores/i);
  await expect(summary).toContainText(/2 turnos/i);
  await expect(summary).toContainText(/2 itens/i);
  await expect(summary).toContainText(/1 destino/i);
  await expect(page.getByText("Falta pouco para continuar")).toHaveCount(0);
  await page.reload();
  await expect(page).toHaveURL(/etapa=revisao/);
  await expect(title(page, "Revisão")).toBeVisible();

  // Excluir direto da Revisão: confirma no modal e o resumo acompanha.
  await page.getByRole("button", { name: `Excluir ${patio}` }).click();
  const deleting = page.getByRole("alertdialog");
  await expect(deleting).toBeVisible();
  await deleting.getByRole("button", { name: "Excluir setor" }).click();
  await expect(deleting).toHaveCount(0);
  // O botão que abriu o modal saiu junto com o setor: o foco vai ao título da etapa, não ao body.
  await expect(title(page, "Revisão")).toBeFocused();
  await expect(summary).toContainText(/1 setor/i);
  await expect(summary).toContainText(/1 turno/i);
  expect(await sectorsNamed(patio)).toEqual([]);

  await footer(page)
    .getByRole("button", { name: "Confirmar e continuar", exact: true })
    .click();

  // 6. Convites: o link aparece uma vez, com o convite na lista.
  await expect(title(page, "Convites")).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Bruno Teste");
  await page.getByRole("button", { name: "Criar convite" }).click();
  const row = page
    .locator('[data-slot="invite-row"]')
    .filter({ hasText: "Bruno Teste" });
  await expect(row).toBeVisible();
  await expect(row).toContainText(/\/convite\//);
  await expect(
    row.getByRole("button", { name: "Copiar o link de Bruno Teste" }),
  ).toBeVisible();

  // Concluir pede confirmação; só aí a configuração é gravada como concluída.
  expect(await setupCompletedAtOf(db)).toBeNull();
  await footer(page)
    .getByRole("button", { name: "Concluir", exact: true })
    .click();
  const confirm = page.getByRole("alertdialog", {
    name: "Concluir a configuração?",
  });
  await expect(confirm).toBeVisible();
  expect(await setupCompletedAtOf(db)).toBeNull();
  await confirm.getByRole("button", { name: "Concluir", exact: true }).click();

  // Quem acabou de configurar a operação cai na tela do próprio perfil.
  await expect(page).toHaveURL(/\/perfil\/configurar$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Olá, Ana." }),
  ).toBeVisible();
  expect(await setupCompletedAtOf(db)).not.toBeNull();
  const saved = await sectorsNamed(doca);
  expect(saved).toHaveLength(1);
  expect(saved[0]?.active).toBe(true);

  // Concluída, a tela de configuração não volta: o portão leva ao que falta (o perfil).
  await page.goto("/configuracao");
  await expect(page).toHaveURL(/\/perfil\/configurar$/);
});

test("com pendência o Continuar não passa; resolvida, passa", async ({
  page,
}) => {
  test.slow();
  const suffix = unique();
  const doca = await insertSector(db, `Doca ${suffix}`);
  await insertShift(db, { sectorId: doca.id });
  await insertDestination(db, { name: `Balcão ${suffix}` });
  await signUpFirstAdmin(page);

  await open(page, "/configuracao?etapa=itens");
  await expect(title(page, "Itens")).toBeVisible();
  await next(page).click();

  // O rodapé diz qual setor está sem item, a etapa continua a mesma e o stepper marca a pendência.
  await expect(footer(page).getByRole("alert")).toContainText(
    `${doca.name} ainda não tem itens`,
  );
  await expect(title(page, "Itens")).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Etapas da configuração" })
      .getByRole("button", { name: /^Itens\s*,/ }),
  ).toHaveAccessibleName(/pendência/i);

  // Cadastrar o item resolve: o mesmo botão agora avança.
  await page.getByLabel("Nome do item").fill(`Redes ${suffix}`);
  await adicionar(page).click();
  await expect(
    page
      .getByRole("list", { name: `Itens de ${doca.name}` })
      .getByText(`Redes ${suffix}`),
  ).toBeVisible();
  await next(page).click();
  await expect(title(page, "Destinos")).toBeVisible();
  await expect(footer(page).getByRole("alert")).toHaveCount(0);
});

test("o servidor recusa Concluir se o banco ficou incompleto, e a configuração continua por concluir", async ({
  page,
}) => {
  test.slow();
  const suffix = unique();
  await seedSector(db);
  await signUpFirstAdmin(page);
  await open(page, "/configuracao?etapa=convites");
  await expect(title(page, "Convites")).toBeVisible();

  // Outra aba (ou outra pessoa) cadastrou um setor sem turnos depois de a tela abrir: a tela ainda não sabe.
  const norte = await insertSector(db, `Norte ${suffix}`);
  await insertItem(db, { sectorId: norte.id });

  await footer(page)
    .getByRole("button", { name: "Concluir", exact: true })
    .click();
  const confirm = page.getByRole("alertdialog", {
    name: "Concluir a configuração?",
  });
  await confirm.getByRole("button", { name: "Concluir", exact: true }).click();

  await expect(confirm.getByRole("alert")).toContainText(
    `${norte.name} ainda não tem turnos`,
  );
  await expect(confirm).toBeVisible();
  await expect(page).toHaveURL(/\/configuracao/);
  expect(await setupCompletedAtOf(db)).toBeNull();

  // "Voltar" fecha o modal e a pessoa segue na tela.
  await confirm.getByRole("button", { name: "Voltar" }).click();
  await expect(confirm).toHaveCount(0);
  await expect(title(page, "Convites")).toBeVisible();
});

test("permissão: operador recebe 404; administrador com a configuração concluída volta ao painel; sem sessão vai à entrada", async ({
  page,
  browser,
  clientIp,
}) => {
  test.slow();
  await setSetupCompletedAt(db, new Date());
  const world = await insertSector(db, `Setor ${unique()}`);

  await signUpOperator(page, db, world.id, "Caio Teste");
  await page.goto("/configuracao");
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Etapas da configuração" }),
  ).toHaveCount(0);

  const adminContext = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": clientIp },
  });
  try {
    const adminPage = await adminContext.newPage();
    await signUpAdmin(adminPage, db, "Dora Admin");
    await adminPage.goto("/configuracao");
    await expect(adminPage).toHaveURL(/\/admin$/);
    await expect(
      adminPage.getByRole("navigation", { name: "Etapas da configuração" }),
    ).toHaveCount(0);
  } finally {
    await adminContext.close();
  }

  const visitorContext = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": clientIp },
  });
  try {
    const visitor = await visitorContext.newPage();
    await visitor.goto("/configuracao");
    await expect(visitor).toHaveURL(/\/entrar/);
  } finally {
    await visitorContext.close();
  }
});

test("no celular a lista da unidade é do app: oito opções de pelo menos 44px, o Esc fecha só a lista", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  const suffix = unique();
  const doca = await insertSector(db, `Doca ${suffix}`);
  await insertShift(db, { sectorId: doca.id });
  await insertDestination(db, { name: `Balcão ${suffix}` });
  await signUpFirstAdmin(page);
  await open(page, "/configuracao?etapa=itens");
  await expect(title(page, "Itens")).toBeVisible();

  const unit = page.getByRole("combobox", { name: "Unidade" });
  await unit.click();
  const options = page.getByRole("option");
  await expect(options).toHaveCount(8);
  // O popup entra por escala: a medida só vale depois que ele assenta, então cada opção é sondada até chegar a 44.
  for (const option of await options.all()) {
    await expect
      .poll(async () => (await option.boundingBox())?.height ?? 0)
      .toBeGreaterThanOrEqual(44);
  }

  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(title(page, "Itens")).toBeVisible();
  await expect(page).toHaveURL(/etapa=itens/);
});

test("no celular as etapas ficam numa folha: o resumo abre, a etapa alcançada leva até ela e a barra lateral não aparece", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 844 });
  const suffix = unique();
  const doca = await insertSector(db, `Doca ${suffix}`);
  await insertShift(db, { sectorId: doca.id });
  await insertItem(db, { sectorId: doca.id });
  await insertDestination(db, { name: `Balcão ${suffix}` });
  await signUpFirstAdmin(page);
  await open(page, "/configuracao?etapa=destinos");
  await expect(title(page, "Destinos")).toBeVisible();

  // A barra lateral (com o stepper) é de tela larga: aqui o stepper só existe dentro da folha.
  await expect(
    page.getByRole("navigation", { name: "Etapas da configuração" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Ver etapas da configuração" })
    .click();
  const sheet = page.getByRole("dialog", { name: "Etapas da configuração" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: /^Turnos\s*,/ }).click();

  await expect(sheet).toHaveCount(0);
  await expect(title(page, "Turnos")).toBeVisible();
  await expect(page).toHaveURL(/etapa=turnos/);
});
