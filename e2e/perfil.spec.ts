import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import type { Pool } from "pg";

import { user } from "@/db/schema/auth";
import type { Db } from "@/db/types";
import { AVATAR_TAKEN_MESSAGE } from "@/features/profile/messages";
import { AVATAR_BG_PALETTE, faceKey } from "@/lib/avatarParts";

import { insertInvite, insertUser, openE2eDb } from "./db";
import {
  seedSector,
  signUpOperator,
  signUpWithInviteToken,
  test,
  uniqueEmail,
} from "./helpers";

// Configurar perfil (primeiro acesso) e o diálogo "Editar avatar" da Conta. O banco é o mesmo de todos os specs
// (`workers: 1`): cada teste usa uma combinação de avatar só dele (cabelo e fundo próprios), porque a
// combinação rosto + fundo é única na equipe inteira.

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

// O rosto de "Criar avatar" (a combinação sugerida) com o cabelo trocado: o que os testes escolhem.
function faceWithHair(hair: number): string {
  return faceKey({
    hair,
    eyes: 3,
    brows: 8,
    nose: 2,
    lips: 20,
    beard: 0,
    glasses: 0,
    body: 6,
  });
}

// Cadastra pelo convite e para na tela de Configurar perfil (sem concluí-la).
async function signUpUntilProfile(
  page: Page,
  sectorId: string,
  name: string,
): Promise<string> {
  const { token } = await insertInvite(db, { role: "operator", sectorId });
  const email = uniqueEmail();
  await signUpWithInviteToken(page, token, { name, email });
  await page.getByRole("link", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/perfil\/configurar$/);
  return email;
}

// O campo "Nome" e os avisos do formulário. Por papel: a navegação do Next deixa o convite (com os campos
// "Nome" e "E-mail") escondido atrás, e o anunciador de rota do Next também é um `role="alert"`.
function nameField(page: Page) {
  return page.getByRole("textbox", { name: "Nome" });
}

function formAlert(page: Page) {
  return page.locator("form").getByRole("alert");
}

async function profileOf(email: string) {
  const [row] = await db
    .select({
      name: user.name,
      avatarFace: user.avatarFace,
      avatarBg: user.avatarBg,
      profileCompletedAt: user.profileCompletedAt,
    })
    .from(user)
    .where(eq(user.email, email));
  if (!row) throw new Error(`Pessoa ${email} não encontrada.`);
  return row;
}

test("primeiro acesso: monta o avatar, salva e chega ao Início com o avatar novo", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const email = await signUpUntilProfile(page, world.sector.id, "Ana Teste");

  await expect(page).toHaveTitle(/Configurar perfil/);
  await expect(page.getByText("PRIMEIRO ACESSO")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "Olá, Ana." }),
  ).toBeVisible();
  await expect(nameField(page)).toHaveValue("Ana Teste");
  // O e-mail, o papel e o setor aparecem, mas não são campos.
  await expect(page.getByRole("textbox", { name: "E-mail" })).toHaveCount(0);
  await expect(page.getByText(`Operador · ${world.sector.name}`)).toBeVisible();
  await expect(page.getByText("OPCIONAL")).toBeVisible();

  await page.getByRole("button", { name: "Criar avatar" }).click();
  await expect(page.getByText("Combinação disponível")).toBeVisible();
  // O DiceBear chega depois da hidratação: as opções do rosto trazem imagem.
  await page.getByRole("radio", { name: "Cabelo 21" }).click();
  await expect(page.getByRole("radio", { name: "Cabelo 21" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    page.getByRole("radio", { name: "Cabelo 5" }).locator("img"),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Fundo" }).click();
  await page.getByRole("radio", { name: "Fundo cor 12" }).click();

  // A prévia mostra a imagem do avatar em vez das iniciais.
  await expect(page.getByRole("img", { name: "Seu avatar" })).toBeVisible();

  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Olá, Ana" })).toBeVisible();

  const saved = await profileOf(email);
  expect(saved.avatarFace).toBe(faceWithHair(21));
  expect(saved.avatarBg).toBe(AVATAR_BG_PALETTE[11]);
  expect(saved.profileCompletedAt).not.toBeNull();

  // A sidebar já mostra a combinação nova (a versão vai na URL: o navegador não guarda a imagem velha).
  const sidebarAvatar = page.locator('img[src^="/api/avatar/v2/"]').first();
  await expect(sidebarAvatar).toHaveAttribute(
    "src",
    new RegExp(`\\?v=${faceWithHair(21)}-${AVATAR_BG_PALETTE[11]}$`),
  );

  // Concluído, a tela de primeiro acesso não volta: leva ao Início.
  await page.goto("/perfil/configurar");
  await expect(page).toHaveURL(/\/$/);
});

test("sem avatar: entra com as iniciais e o perfil fica concluído", async ({
  page,
}) => {
  const world = await seedSector(db);
  const email = await signUpUntilProfile(page, world.sector.id, "Maria Souza");

  await expect(
    page.getByText(
      "Sem avatar, a equipe vê suas iniciais. Dá para criar depois, em Conta.",
    ),
  ).toBeVisible();
  const preview = page.getByRole("region", { name: "Prévia do perfil" });
  await expect(preview.getByText("MS")).toBeVisible();

  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);

  const saved = await profileOf(email);
  expect(saved.avatarFace).toBeNull();
  expect(saved.avatarBg).toBeNull();
  expect(saved.profileCompletedAt).not.toBeNull();
});

test("nome vazio: o erro aparece no campo e nada é salvo", async ({ page }) => {
  const world = await seedSector(db);
  const email = await signUpUntilProfile(page, world.sector.id, "Carla Teste");

  await nameField(page).fill("");
  await page.getByRole("button", { name: /Entrar no Closery/ }).click();

  await expect(formAlert(page)).toHaveText("Informe seu nome.");
  await expect(nameField(page)).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/perfil\/configurar$/);
  expect((await profileOf(email)).profileCompletedAt).toBeNull();

  // Escrever de novo tira o erro e deixa salvar.
  await nameField(page).fill("Carla Nova");
  await expect(formAlert(page)).toHaveCount(0);
  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await profileOf(email)).name).toBe("Carla Nova");
});

test("permissão: sem sessão a tela leva a /entrar; sem concluir o perfil, qualquer página leva a ela; concluído, ela leva ao Início", async ({
  page,
  browser,
  clientIp,
}) => {
  const world = await seedSector(db);

  const anonymous = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": clientIp },
  });
  const anonymousPage = await anonymous.newPage();
  await anonymousPage.goto("/perfil/configurar");
  await expect(anonymousPage).toHaveURL(/\/entrar$/);
  await anonymous.close();

  await signUpUntilProfile(page, world.sector.id, "Diego Teste");
  for (const path of ["/", "/passagens", "/solicitacoes", "/conta"]) {
    await page.goto(path);
    await expect(page, `${path} sem o perfil concluído`).toHaveURL(
      /\/perfil\/configurar$/,
    );
  }

  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/conta");
  await expect(page).toHaveURL(/\/conta$/);
  await page.goto("/perfil/configurar");
  await expect(page).toHaveURL(/\/$/);
});

test("erro crítico: a combinação foi tomada por outra pessoa entre montar e salvar, a tela avisa, bloqueia a cor e deixa salvar com outra", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const owner = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Dona Antiga",
    profileCompletedAt: new Date(),
  });
  const email = await signUpUntilProfile(page, world.sector.id, "Eva Teste");

  await page.getByRole("button", { name: "Criar avatar" }).click();
  await page.getByRole("radio", { name: "Cabelo 23" }).click();
  await page.getByRole("tab", { name: "Fundo" }).click();
  await page.getByRole("radio", { name: "Fundo cor 9", exact: true }).click();
  await expect(page.getByText("Combinação disponível")).toBeVisible();

  // Outra pessoa salva a mesma combinação depois que esta tela abriu.
  await db
    .update(user)
    .set({ avatarFace: faceWithHair(23), avatarBg: AVATAR_BG_PALETTE[8] })
    .where(eq(user.id, owner.id));

  await page.getByRole("button", { name: /Entrar no Closery/ }).click();

  await expect(formAlert(page)).toHaveText(AVATAR_TAKEN_MESSAGE);
  await expect(page).toHaveURL(/\/perfil\/configurar$/);
  await expect(page.getByText("Rosto em uso: troque o fundo")).toBeVisible();
  expect((await profileOf(email)).profileCompletedAt).toBeNull();
  // A cor fica bloqueada: o clique nela não faz nada.
  const blocked = page.getByRole("radio", {
    name: "Fundo cor 9, em uso por outra pessoa",
  });
  await expect(blocked).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText("EM USO", { exact: true })).toBeVisible();

  // Outra cor livre resolve: o aviso some e o perfil salva.
  await page.getByRole("radio", { name: "Fundo cor 10", exact: true }).click();
  await expect(formAlert(page)).toHaveCount(0);
  await page.getByRole("button", { name: /Entrar no Closery/ }).click();
  await expect(page).toHaveURL(/\/$/);
  const saved = await profileOf(email);
  expect(saved.avatarFace).toBe(faceWithHair(23));
  expect(saved.avatarBg).toBe(AVATAR_BG_PALETTE[9]);
});

// O diálogo do avatar da Conta: o título nomeia o diálogo ("Criar avatar" ou "Editar avatar").
function avatarDialog(page: Page, name: "Criar avatar" | "Editar avatar") {
  return page.getByRole("dialog", { name });
}

test("Conta: o diálogo cria, edita e remove o avatar, avisa com um toast e a sidebar e o cartão trocam a imagem", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const email = await signUpOperator(page, db, world.sector.id, "Bruno Teste");

  await page.goto("/conta");
  // O formulário de perfil saiu da Conta: o nome não se edita aqui, só o avatar, e num diálogo.
  await expect(page.getByRole("region", { name: "Editar perfil" })).toHaveCount(
    0,
  );
  await expect(page.getByRole("textbox", { name: "Nome" })).toHaveCount(0);
  await expect(
    page.getByText("Você ainda não tem avatar.", { exact: false }),
  ).toBeVisible();
  const sidebarAvatar = page.locator('img[src^="/api/avatar/v2/"]').first();
  const before = await sidebarAvatar.getAttribute("src");
  expect(before).toMatch(/\?v=i-BT$/);

  // Sem avatar os dois controles do cartão se chamam "Criar avatar": o botão com texto abre o diálogo.
  const card = page.getByRole("region", { name: "Seu perfil" });
  await expect(card.getByRole("button", { name: "Criar avatar" })).toHaveCount(
    2,
  );
  const opener = card.getByRole("button", { name: "Criar avatar" }).last();
  await opener.click();
  const creating = avatarDialog(page, "Criar avatar");
  await expect(creating).toBeVisible();
  // O foco entra na aba aberta do seletor, não no X.
  await expect(creating.getByRole("tab", { name: "Cabelo" })).toBeFocused();

  // Cancelar descarta: nada foi salvo e o foco volta ao botão que abriu.
  await creating.getByRole("radio", { name: "Cabelo 22" }).click();
  await creating.getByRole("button", { name: "Cancelar" }).click();
  await expect(creating).toBeHidden();
  await expect(opener).toBeFocused();
  expect((await profileOf(email)).avatarFace).toBeNull();

  // Criar de verdade: o diálogo fecha, o toast avisa e a imagem troca sem recarregar a página.
  await opener.click();
  await creating.getByRole("radio", { name: "Cabelo 22" }).click();
  await creating.getByRole("button", { name: "Salvar avatar" }).click();
  await expect(page.getByText("Avatar criado.")).toBeVisible();
  await expect(creating).toBeHidden();
  await expect(sidebarAvatar).not.toHaveAttribute("src", before ?? "");
  await expect(sidebarAvatar).toHaveAttribute(
    "src",
    new RegExp(`\\?v=${faceWithHair(22)}-`),
  );
  await expect(
    page.getByText("Você ainda não tem avatar.", { exact: false }),
  ).toHaveCount(0);
  const created = await profileOf(email);
  expect(created.name, "o nome não muda pela Conta").toBe("Bruno Teste");
  expect(created.avatarFace).toBe(faceWithHair(22));

  // Agora o botão é "Editar avatar"; sem mexer em nada o salvar fica desabilitado.
  const edit = card.getByRole("button", { name: "Editar avatar" }).last();
  await edit.click();
  const editing = avatarDialog(page, "Editar avatar");
  await expect(editing).toBeVisible();
  await expect(
    editing.getByRole("button", { name: "Salvar avatar" }),
  ).toHaveAttribute("aria-disabled", "true");
  await expect(
    editing.getByRole("radio", { name: "Cabelo 22" }),
  ).toHaveAttribute("aria-checked", "true");
  // Esc também descarta.
  await editing.getByRole("radio", { name: "Cabelo 7" }).click();
  await page.keyboard.press("Escape");
  await expect(editing).toBeHidden();
  expect((await profileOf(email)).avatarFace).toBe(faceWithHair(22));

  // Remover o avatar volta às iniciais.
  await edit.click();
  await editing.getByRole("button", { name: "Remover" }).click();
  await editing.getByRole("button", { name: "Salvar avatar" }).click();
  await expect(page.getByText("Avatar removido.")).toBeVisible();
  await expect(sidebarAvatar).toHaveAttribute("src", /\?v=i-BT$/);
  expect((await profileOf(email)).avatarFace).toBeNull();
});

test("Conta: a combinação tomada por outra pessoa enquanto o diálogo estava aberto aparece dentro dele e bloqueia a cor", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const owner = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Dona Recente",
    profileCompletedAt: new Date(),
  });
  await signUpOperator(page, db, world.sector.id, "Caio Teste");

  await page.goto("/conta");
  const card = page.getByRole("region", { name: "Seu perfil" });
  await card.getByRole("button", { name: "Criar avatar" }).last().click();
  const dialog = avatarDialog(page, "Criar avatar");
  await dialog.getByRole("radio", { name: "Cabelo 24" }).click();
  await dialog.getByRole("tab", { name: "Fundo" }).click();
  await dialog
    .getByRole("radio", { name: "Fundo cor 13", exact: true })
    .click();
  await expect(dialog.getByText("Combinação disponível")).toBeVisible();

  // Outra pessoa salva a mesma combinação depois que o diálogo abriu.
  await db
    .update(user)
    .set({ avatarFace: faceWithHair(24), avatarBg: AVATAR_BG_PALETTE[12] })
    .where(eq(user.id, owner.id));

  await dialog.getByRole("button", { name: "Salvar avatar" }).click();

  await expect(dialog.getByRole("alert")).toHaveText(AVATAR_TAKEN_MESSAGE);
  await expect(dialog).toBeVisible();
  await expect(page.getByText("Avatar criado.")).toHaveCount(0);
  await expect(dialog.getByText("Rosto em uso: troque o fundo")).toBeVisible();
  await expect(
    dialog.getByRole("radio", {
      name: "Fundo cor 13, em uso por outra pessoa",
    }),
  ).toHaveAttribute("aria-disabled", "true");

  // Outra cor livre resolve: o aviso some e o avatar salva.
  await dialog
    .getByRole("radio", { name: "Fundo cor 14", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Salvar avatar" }).click();
  await expect(page.getByText("Avatar criado.")).toBeVisible();
  await expect(dialog).toBeHidden();
});

test("celular: sem rolagem para os lados, o rodapé com o botão sempre à vista e as abas do avatar rolam", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const world = await seedSector(db);
  await signUpUntilProfile(page, world.sector.id, "Fábio Teste");

  const button = page.getByRole("button", { name: /Entrar no Closery/ });
  await expect(button).toBeInViewport();
  const box = await button.boundingBox();
  expect(box?.width ?? 0, "o botão ocupa a largura no celular").toBeGreaterThan(
    300,
  );

  await page.getByRole("button", { name: "Criar avatar" }).click();
  await expect(page.getByRole("tab", { name: "Cabelo" })).toBeVisible();
  const overflow = await page.evaluate(() => ({
    page:
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
    main: (() => {
      const main = document.querySelector("main");
      return main ? main.scrollWidth - main.clientWidth : 0;
    })(),
  }));
  expect(overflow.page, "rolagem horizontal da página").toBeLessThanOrEqual(0);
  expect(overflow.main, "rolagem horizontal do conteúdo").toBeLessThanOrEqual(
    0,
  );
  // Mesmo rolado até o fim, o botão continua à vista (rodapé fixo).
  await page.evaluate(() => {
    document.querySelector("main")?.scrollTo({ top: 99999 });
  });
  await expect(button).toBeInViewport();
});
