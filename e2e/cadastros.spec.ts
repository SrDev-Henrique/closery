import { randomUUID } from "node:crypto";

import {
  type Browser,
  test as base,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";

import {
  buildInviteUrl,
  countSessionsByEmail,
  E2E_BASE_URL,
  insertInvite,
  insertSector,
  insertUser,
  openE2eDb,
} from "./db";
import { tokenColor } from "./estilo";
import { completeFirstProfile } from "./helpers";

const PASSWORD = "senha-de-teste-123";

// Os dados de cada cenário (poucos registros por tela) cabem na página 1
// (PAGE_SIZE = 50): o E2E não percorre a paginação, que os testes de componente
// e de domínio já provam.

// Mesma estratégia do auth.spec.ts: o app roda em produção (`next start`) com
// rate limit; cada teste usa um IP próprio (x-forwarded-for, como chegaria atrás
// da Vercel). A base aleatória evita colidir com os IPs do auth.spec.ts.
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

function visitor(browser: Browser, clientIp: string) {
  return browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": clientIp },
  });
}

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

// Cada teste cria os próprios dados: e-mail e nomes únicos, todos fictícios.
function unique(): string {
  return randomUUID().slice(0, 8);
}

function uniqueEmail(): string {
  return `e2e-${randomUUID()}@example.com`;
}

async function signUpAtInviteUrl(
  page: Page,
  inviteUrl: string,
  person: { name: string; email: string },
) {
  await page.goto(inviteUrl);
  await expect(
    page.getByRole("heading", { name: "Você foi convidado" }),
  ).toBeVisible();
  await page.getByLabel("Nome").fill(person.name);
  await page.getByLabel("E-mail").fill(person.email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/bem-vindo$/);
  await expect(
    page.getByRole("heading", { name: "Conta criada" }),
  ).toBeVisible();
}

function signUpWithInviteToken(
  page: Page,
  token: string,
  person: { name: string; email: string },
) {
  return signUpAtInviteUrl(page, buildInviteUrl(E2E_BASE_URL, token), person);
}

async function registerAdmin(page: Page, name: string, email: string) {
  const { token } = await insertInvite(db, { role: "admin" });
  await signUpWithInviteToken(page, token, { name, email });
  // O Início e a Administração mandam quem não concluiu o perfil para Configurar perfil.
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
}

// Linha da lista (<li>) do conteúdo (<main>, fora da barra lateral) que contém
// o texto: o nome do setor, o e-mail da pessoa.
function rowWith(page: Page, text: string) {
  return page.getByRole("main").getByRole("listitem").filter({ hasText: text });
}

// O seletor de setor de Turnos e Itens é uma <nav aria-label="Setor">.
async function chooseSector(page: Page, sectorName: string) {
  await page
    .getByRole("navigation", { name: "Setor", exact: true })
    .getByRole("link", { name: sectorName })
    .click();
  await expect(page).toHaveURL(/setor=/);
}

// Espera a animação de entrada do diálogo terminar (o estado, não um tempo fixo).
async function expectNoAnimations(target: Locator) {
  await expect
    .poll(() => target.evaluate((element) => element.getAnimations().length))
    .toBe(0);
}

test("(a) admin cria setor, turno, item e destino e os vê nas listas", async ({
  page,
}) => {
  await registerAdmin(page, "Ana Cadastros", uniqueEmail());
  const sectorName = `Setor ${unique()}`;
  const destinationName = `Almoxarifado ${unique()}`;

  // Setor.
  await page.goto("/admin/setores");
  await expect(page.getByRole("heading", { name: "Setores" })).toBeVisible();
  // O formulário abre no modal "Novo setor" (botão do cabeçalho). A cor já vem marcada (sugestão do
  // servidor): o formulário nunca começa em branco.
  await page.getByRole("button", { name: "Novo setor" }).click();
  const colorChoice = page.getByRole("radiogroup", { name: "Cor" });
  await expect(colorChoice.getByRole("radio", { checked: true })).toHaveCount(
    1,
  );
  await page.getByLabel("Nome do setor").fill(sectorName);
  await colorChoice.getByRole("radio", { name: "Rosa" }).click();
  await expect(colorChoice.getByRole("radio", { name: "Rosa" })).toBeChecked();
  await page.getByRole("button", { name: "Criar setor" }).click();
  await expect(page.getByText("Setor criado.")).toBeVisible();
  await expect(rowWith(page, sectorName)).toContainText("Nenhuma pessoa");
  // O modal fecha depois de criar com sucesso.
  await expect(page.getByRole("dialog", { name: "Novo setor" })).toBeHidden();

  // A cor escolhida foi gravada: o diálogo de edição abre com ela marcada.
  await rowWith(page, sectorName)
    .getByRole("button", { name: `Editar ${sectorName}` })
    .click();
  const editDialog = page.getByRole("dialog", { name: "Editar setor" });
  await expect(editDialog.getByRole("radio", { name: "Rosa" })).toBeChecked();
  // Troca só a cor e salva.
  await editDialog.getByRole("radio", { name: "Azul" }).click();
  await editDialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  await expect(editDialog).toBeHidden();
  // Depois de recarregar (veio do banco): a cor nova persiste.
  await page.reload();
  await rowWith(page, sectorName)
    .getByRole("button", { name: `Editar ${sectorName}` })
    .click();
  await expect(
    page
      .getByRole("dialog", { name: "Editar setor" })
      .getByRole("radio", { name: "Azul" }),
  ).toBeChecked();
  await page.keyboard.press("Escape");

  // Turno: o formulário abre no modal "Novo turno" (botão do cabeçalho), com o nome e os horários já
  // preenchidos (Turno 1, 06:00–14:00).
  await page.goto("/admin/turnos");
  await expect(page.getByRole("heading", { name: "Turnos" })).toBeVisible();
  await chooseSector(page, sectorName);
  await expect(page.getByText(`Nenhum turno em ${sectorName}.`)).toBeVisible();
  await page.getByRole("button", { name: "Novo turno" }).click();
  await expect(page.getByLabel("Nome do turno")).toHaveValue("Turno 1");
  await expect(page.getByLabel("Início", { exact: true })).toHaveValue("06:00");
  await expect(page.getByLabel("Fim", { exact: true })).toHaveValue("14:00");
  await page.getByLabel("Nome do turno").fill("Turno Manhã");
  await page.getByRole("button", { name: "Criar turno" }).click();
  await expect(page.getByText("Turno criado.")).toBeVisible();
  const shiftRow = rowWith(page, "Turno Manhã");
  await expect(shiftRow).toContainText("06:00–14:00");

  // Item: o formulário abre no modal "Novo item" (botão do cabeçalho), com a unidade padrão "Unidade" e o tipo
  // padrão "Controle"; aqui escolhemos Rolo.
  await page.goto("/admin/itens");
  await expect(page.getByRole("heading", { name: "Itens" })).toBeVisible();
  await chooseSector(page, sectorName);
  await expect(page.getByText(`Nenhum item em ${sectorName}.`)).toBeVisible();
  await page.getByRole("button", { name: "Novo item" }).click();
  await expect(page.getByLabel("Unidade", { exact: true })).toHaveValue(
    "unidade",
  );
  await page.getByLabel("Nome do item").fill("Rede de proteção");
  await page.getByLabel("Unidade", { exact: true }).selectOption("rolo");
  await page.getByRole("button", { name: "Criar item" }).click();
  await expect(page.getByText("Item criado.")).toBeVisible();
  const itemRow = rowWith(page, "Rede de proteção");
  await expect(itemRow).toContainText("Rolo");
  await expect(itemRow).toContainText("Controle");

  // Destino (global, não depende de setor).
  await page.goto("/admin/destinos");
  await expect(page.getByRole("heading", { name: "Destinos" })).toBeVisible();
  // O formulário abre no modal "Novo destino" (botão do cabeçalho).
  await page.getByRole("button", { name: "Novo destino" }).click();
  await page.getByLabel("Nome do destino").fill(destinationName);
  await page.getByRole("button", { name: "Criar destino" }).click();
  await expect(page.getByText("Destino criado.")).toBeVisible();
  await expect(rowWith(page, destinationName)).toBeVisible();

  // Tudo aparece de novo depois de recarregar (veio do banco, não do estado).
  await page.goto("/admin/setores");
  await expect(rowWith(page, sectorName)).toBeVisible();
  await page.goto("/admin/destinos");
  await expect(rowWith(page, destinationName)).toBeVisible();
});

test("(b) convite de operador para o setor novo: ele se cadastra e a Equipe mostra o setor", async ({
  page,
  browser,
  clientIp,
}) => {
  await registerAdmin(page, "Bruno Cadastros", uniqueEmail());
  const sector = await insertSector(db, `Setor ${unique()}`);
  const operatorEmail = uniqueEmail();

  await page.goto("/admin/equipe");
  await expect(page.getByRole("heading", { name: "Equipe" })).toBeVisible();
  // O formulário saiu da página e virou o modal "Convidar pessoa".
  await page.getByRole("button", { name: "Convidar pessoa" }).click();
  await page.getByLabel("Nome de referência (opcional)").fill("Davi da ULD");
  // Papel já vem em Operador; o setor é escolhido pelo nome, não pelo id.
  await page.getByLabel("Setor", { exact: true }).selectOption({
    label: sector.name,
  });
  await page.getByRole("button", { name: "Gerar convite" }).click();

  // O link só aparece agora (o banco guarda só o hash do token).
  await expect(page.getByLabel("Link do convite")).toBeVisible();
  const link = await page.getByLabel("Link do convite").inputValue();
  expect(link).toContain("/convite/");
  await expect(page.getByRole("button", { name: "Copiar link" })).toBeVisible();

  // O convite já aparece na lista de pendentes, com o setor.
  await page.goto("/admin/equipe");
  await expect(rowWith(page, "Davi da ULD")).toContainText(sector.name);

  // O operador abre o link num navegador à parte e cria a conta.
  const other = await visitor(browser, clientIp);
  const operatorPage = await other.newPage();
  await signUpAtInviteUrl(operatorPage, link, {
    name: "Davi Operador",
    email: operatorEmail,
  });
  await other.close();

  // A linha dele na Equipe mostra o setor do convite; o convite sai dos pendentes.
  await page.goto("/admin/equipe");
  const personRow = rowWith(page, operatorEmail);
  await expect(personRow).toContainText("Operador");
  await expect(personRow).toContainText(sector.name);
  await expect(rowWith(page, "Davi da ULD")).toHaveCount(0);
});

test("(c) admin desativa o operador: as sessões caem e a próxima navegação vai para /entrar", async ({
  page,
  browser,
  clientIp,
}) => {
  await registerAdmin(page, "Carla Cadastros", uniqueEmail());
  const sector = await insertSector(db, `Setor ${unique()}`);
  const { token } = await insertInvite(db, {
    role: "operator",
    sectorId: sector.id,
  });
  const operatorEmail = uniqueEmail();

  const other = await visitor(browser, clientIp);
  const operatorPage = await other.newPage();
  await signUpWithInviteToken(operatorPage, token, {
    name: "Eduardo Operador",
    email: operatorEmail,
  });
  await operatorPage.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(operatorPage);
  expect(await countSessionsByEmail(db, operatorEmail)).toBeGreaterThan(0);

  await page.goto("/admin/equipe");
  await rowWith(page, operatorEmail)
    .getByRole("button", { name: "Desativar Eduardo Operador" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Desativar Eduardo Operador?" }),
  ).toBeVisible();
  // O Dialog global: botões de 48 no rodapé. O admin mantém o botão suave (`destructive`), não o sólido da Solicitações (SC-D4).
  const confirm = dialog.getByRole("button", {
    name: "Desativar",
    exact: true,
  });
  const keep = dialog.getByRole("button", { name: "Voltar", exact: true });
  expect(Math.round((await confirm.boundingBox())?.height ?? 0)).toBe(48);
  expect(Math.round((await keep.boundingBox())?.height ?? 0)).toBe(48);
  expect(
    await confirm.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  ).not.toBe(await tokenColor(page, "--danger-foreground"));
  await confirm.click();
  await expect(page.getByText("Pessoa desativada.")).toBeVisible();
  await expect(rowWith(page, operatorEmail)).toContainText("Inativo");

  // P11: as sessões foram apagadas na mesma transação.
  expect(await countSessionsByEmail(db, operatorEmail)).toBe(0);
  await operatorPage.goto("/");
  await expect(operatorPage).toHaveURL(/\/entrar$/);
  await other.close();

  // Reativar volta a pessoa para ativa (o banco não apaga ninguém).
  await rowWith(page, operatorEmail)
    .getByRole("button", { name: "Reativar Eduardo Operador" })
    .click();
  await expect(page.getByText("Pessoa reativada.")).toBeVisible();
});

test("(d) operador em /admin/setores, /admin/equipe e nas outras rotas vê Página não encontrada", async ({
  page,
}) => {
  const sector = await insertSector(db, `Setor ${unique()}`);
  const { token } = await insertInvite(db, {
    role: "operator",
    sectorId: sector.id,
  });
  await signUpWithInviteToken(page, token, {
    name: "Fábio Operador",
    email: uniqueEmail(),
  });
  await page.getByRole("link", { name: "Agora não" }).click();
  await completeFirstProfile(page);
  await expect(page.getByRole("heading", { name: "Olá, Fábio" })).toBeVisible();

  for (const route of [
    "/admin/setores",
    "/admin/turnos",
    "/admin/itens",
    "/admin/destinos",
    "/admin/equipe",
  ]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeVisible();
    // P19: o 404 da raiz vinha dentro do <main> do SidebarInset (dois <main>
    // aninhados); o (app)/not-found.tsx deixa um só e a barra lateral ao lado.
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Passagens" })).toBeVisible();
    await expect(page.getByLabel("Nome do setor")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Gerar convite" }),
    ).toHaveCount(0);
    // O <title> também não revela a rota (T12).
    await expect(page).not.toHaveTitle(
      /Administração|Setores|Turnos|Itens|Destinos|Equipe/,
    );
  }
});

test("(e) a linha da própria conta do admin mostra Você, a ajuda e só o botão Nova senha", async ({
  page,
}) => {
  const email = uniqueEmail();
  await registerAdmin(page, "Gabriela Cadastros", email);

  await page.goto("/admin/equipe");
  const ownRow = rowWith(page, email);
  await expect(ownRow).toContainText("Você");
  await expect(ownRow).toContainText(
    "Peça a outro administrador para mudar a sua conta.",
  );
  await expect(ownRow.getByRole("button")).toHaveCount(1);
  await expect(
    ownRow.getByRole("button", { name: /^Gerar link de nova senha para / }),
  ).toBeVisible();
});

test("(f) setor com operador ativo não se desativa e mostra o motivo", async ({
  page,
}) => {
  await registerAdmin(page, "Hélio Cadastros", uniqueEmail());
  const sector = await insertSector(db, `Setor ${unique()}`);
  await insertUser(db, { role: "operator", sectorId: sector.id });

  await page.goto("/admin/setores");
  const row = rowWith(page, sector.name);
  await expect(row).toContainText("1 pessoa ativa");
  await row.getByRole("button", { name: `Desativar ${sector.name}` }).click();

  await expect(
    page.getByText("Este setor tem 1 pessoa ativa. Mova ou desative antes."),
  ).toBeVisible();
  // Nada mudou: continua ativo, com o botão de desativar.
  await expect(row).not.toContainText("Inativo");
  await expect(
    row.getByRole("button", { name: `Desativar ${sector.name}` }),
  ).toBeVisible();
});

test("(g) o diálogo de editar (CadastroDialog) leva a casca nova: 480 no desktop, preso embaixo no celular com a janela baixa, X com tooltip 'Fechar' e os nomes de hoje", async ({
  page,
}) => {
  await registerAdmin(page, "Ana Teste", uniqueEmail());
  const sector = await insertSector(db, `Setor ${unique()}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/setores");
  const edit = rowWith(page, sector.name).getByRole("button", {
    name: `Editar ${sector.name}`,
  });
  await edit.click();

  // Os nomes de hoje: o diálogo "Editar setor", o campo com o nome do setor e o "Salvar alterações".
  const dialog = page.getByRole("dialog", { name: "Editar setor" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Nome do setor")).toHaveValue(sector.name);
  await expect(
    dialog.getByRole("button", { name: "Salvar alterações" }),
  ).toBeVisible();

  // Desktop: 480 centrado, raio 32.
  await expectNoAnimations(dialog);
  const box = await dialog.boundingBox();
  if (!box) throw new Error("o diálogo não tem caixa");
  expect(Math.abs(box.width - 480)).toBeLessThanOrEqual(1);
  expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThanOrEqual(2);
  await expect(dialog).toHaveCSS("border-top-left-radius", "32px");

  // O X: só ícone, com o nome "Fechar" e o tooltip "Fechar" (P47).
  const close = dialog.getByRole("button", { name: "Fechar" });
  await close.hover();
  await expect(
    page.locator('[data-slot="tooltip-content"]', { hasText: "Fechar" }),
  ).toBeVisible();

  // Esc fecha e o foco volta ao "Editar".
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(edit).toBeFocused();

  // Celular com a janela baixa (o teclado): preso embaixo a 12 das bordas, nunca mais alto que a janela menos 24, rolando por dentro.
  await page.setViewportSize({ width: 390, height: 420 });
  await edit.click();
  const phone = page.getByRole("dialog", { name: "Editar setor" });
  await expect(phone).toBeVisible();
  await expectNoAnimations(phone);
  const phoneBox = await phone.boundingBox();
  if (!phoneBox) throw new Error("o diálogo não tem caixa");
  expect(Math.abs(phoneBox.x - 12)).toBeLessThanOrEqual(1);
  expect(Math.abs(phoneBox.width - 366)).toBeLessThanOrEqual(1);
  expect(
    Math.abs(phoneBox.y + phoneBox.height - (420 - 12)),
  ).toBeLessThanOrEqual(1);
  expect(phoneBox.height).toBeLessThanOrEqual(420 - 24 + 1);
  await expect(phone).toHaveCSS("max-height", "396px");
  await expect(phone).toHaveCSS("overflow-y", "auto");
  await expect(phone).toHaveCSS("border-top-left-radius", "32px");
});

test("(h) o diálogo do link de nova senha cabe a 390 sem rolagem horizontal e o X tem tooltip", async ({
  page,
}) => {
  const email = uniqueEmail();
  await registerAdmin(page, "Ana Teste", email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/equipe");
  await rowWith(page, email)
    .getByRole("button", { name: /^Gerar link de nova senha para / })
    .click();

  const dialog = page.getByRole("dialog", { name: "Link de nova senha" });
  await expect(dialog).toBeVisible();
  const link = dialog.getByLabel("Link para copiar");
  await expect(link).toHaveValue(/\/redefinir-senha/);
  await expectNoAnimations(dialog);
  // A URL longa vive dentro do campo: o diálogo e a página não ganham rolagem horizontal.
  const overflow = await dialog.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
    page:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  }));
  expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
  expect(overflow.page).toBeLessThanOrEqual(0);
  const dialogBox = await dialog.boundingBox();
  const linkBox = await link.boundingBox();
  if (!dialogBox || !linkBox) throw new Error("sem caixa");
  expect(linkBox.x + linkBox.width).toBeLessThanOrEqual(
    dialogBox.x + dialogBox.width,
  );

  // O X com tooltip; o "Copiar link" de hoje continua.
  await expect(
    dialog.getByRole("button", { name: "Copiar link" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar" }).hover();
  await expect(
    page.locator('[data-slot="tooltip-content"]', { hasText: "Fechar" }),
  ).toBeVisible();
});
