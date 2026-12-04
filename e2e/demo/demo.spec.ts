import { expect } from "@playwright/test";

import { E2E_DEMO_CRON_SECRET } from "../db";
import { PASSWORD, test, text, unique } from "../helpers";

// A demonstração pública (servidor em 3201, `CLOSERY_DEMO=1`, o mundo inventado restaurado por `restore.setup.ts`).
// Os cenários rodam na ordem do arquivo; o reset é o último, porque apaga e recria a operação.

const SKIP_TOUR = "Pular para o Início";
const RESET_PATH = "/api/demo/reset";

test("visitante: entra com um clique, passa pelo tour e conclui no Início com os dados do mundo inventado", async ({
  page,
}) => {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Entrar como visitante" }).click();

  // O administrador (o visitante é um) cai no tour a cada login: a Configuração com a operação já montada.
  await expect(page).toHaveURL(/\/configuracao/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Setores");
  await expect(page.getByRole("button", { name: SKIP_TOUR })).toBeVisible();

  // Navegação livre: sem validação, uma etapa de cada vez até Convites, onde o botão principal é "Concluir".
  for (const label of ["Turnos", "Itens", "Destinos", "Revisão", "Convites"]) {
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(label);
  }
  await expect(
    text(page, /qualquer pessoa cria a própria conta/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Concluir", exact: true }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-slot="home-cards"]')).toBeVisible();
  await expect(text(page, "ULD").first()).toBeVisible();

  // O tour vale uma vez por sessão: recarregar não leva de volta.
  await page.reload();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-slot="home-cards"]')).toBeVisible();
});

test("criar conta: passa pelo Configurar perfil, cai no tour e Pular leva ao Início", async ({
  page,
}) => {
  const email = `e2e-${unique()}@example.test`;

  await page.goto("/entrar");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByLabel("Nome").fill("Pessoa de Teste");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();

  // A oferta de passkey não se exerce sem autenticador virtual: só se pula.
  await expect(page).toHaveURL(/\/bem-vindo$/);
  await page.getByRole("link", { name: "Agora não" }).click();

  await expect(page).toHaveURL(/\/perfil\/configurar$/);
  await page.getByRole("button", { name: /Entrar no Closery/ }).click();

  await expect(page).toHaveURL(/\/configuracao/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Setores");
  await page.getByRole("button", { name: SKIP_TOUR }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-slot="home-cards"]')).toBeVisible();
});

test("reset diário: 401 sem o segredo certo, 200 com ele, e o visitante continua entrando", async ({
  page,
  request,
}) => {
  expect((await request.get(RESET_PATH)).status()).toBe(401);
  expect(
    (
      await request.get(RESET_PATH, {
        headers: { authorization: "Bearer segredo-errado" },
      })
    ).status(),
  ).toBe(401);

  const reset = await request.get(RESET_PATH, {
    headers: { authorization: `Bearer ${E2E_DEMO_CRON_SECRET}` },
  });
  expect(reset.status()).toBe(200);
  expect(await reset.json()).toEqual({ ok: true });

  // A conta do visitante (e a senha dela) sobrevive à restauração: entra e vê o tour de novo (sessão nova).
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Entrar como visitante" }).click();
  await expect(page).toHaveURL(/\/configuracao/);
  await expect(page.getByRole("button", { name: SKIP_TOUR })).toBeVisible();
});
