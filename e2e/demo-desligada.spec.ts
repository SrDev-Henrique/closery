import { expect } from "@playwright/test";

import { E2E_DEMO_CRON_SECRET } from "./db";
import { test } from "./helpers";

// O servidor normal (3200, sem `CLOSERY_DEMO`): nada da demonstração existe. O mesmo build serve os dois, então o que
// separa produção e demo é só a variável lida em tempo de execução (os cenários da demo estão em `e2e/demo/`).

test("/entrar sem a demonstração: só o acesso por convite, sem Criar conta nem visitante", async ({
  page,
}) => {
  await page.goto("/entrar");

  await expect(page.getByText("O acesso é só por convite.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entrar" }).first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar conta" })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: "Entrar como visitante" }),
  ).toHaveCount(0);
});

test("GET /api/demo/reset sem a demonstração: 404 mesmo com o segredo certo", async ({
  request,
}) => {
  const path = "/api/demo/reset";

  expect((await request.get(path)).status()).toBe(404);
  expect(
    (
      await request.get(path, {
        headers: { authorization: `Bearer ${E2E_DEMO_CRON_SECRET}` },
      })
    ).status(),
  ).toBe(404);
});
