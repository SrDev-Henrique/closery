import { expect, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";

import { openE2eDb } from "./db";
import { seedSector, signUpOperator, test } from "./helpers";

// Provas por estilo calculado (Chromium real) das regressões do hotfix das telas. Cada tarefa do plano
// acrescenta os casos dela; a classe sozinha não prova: o nome que não gera CSS passa no teste de classe.

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

const THEMES = ["dark", "light"] as const;

// A cor de um token no tema atual: um elemento sonda com `color: var(--x)`.
async function tokenColor(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}

for (const theme of THEMES) {
  test(`tokens (${theme}): popover do turno com sombra, opção destacada e contador com fundo`, async ({
    page,
  }) => {
    const data = await seedSector(db);
    await signUpOperator(page, db, data.sector.id, "Ana Teste");
    await page.evaluate((value) => {
      localStorage.setItem("closery-tema", value);
    }, theme);
    await page.goto(
      `/passagens/nova?turno=${data.shift.id}&data=${data.today}`,
    );
    await expect(
      page.getByRole("heading", { name: "Passagem de turno" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveClass(
      theme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/,
    );

    // O contador: a pílula tem o fundo do token --accent, nunca transparente.
    const counter = page
      .getByRole("group")
      .filter({ has: page.getByLabel("Quantidade de Rede de proteção") })
      .locator("div")
      .first();
    const accent = await tokenColor(page, "--accent");
    await expect(counter).toHaveCSS("background-color", accent);
    expect(accent).not.toBe("rgba(0, 0, 0, 0)");

    // O popover do turno: sombra do token (não `none`) e opção destacada com fundo próprio.
    await page.getByRole("combobox", { name: "Turno" }).click();
    const popup = page.locator(".shadow-menu");
    await expect(popup).toBeVisible();
    const shadow = await popup.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(shadow).not.toBe("none");
    expect(shadow).toContain("0px 20px 50px");

    await page.keyboard.press("ArrowDown");
    const option = page.getByRole("option").first();
    await expect(option).toHaveAttribute("data-highlighted", "");
    const [popupBg, optionBg] = await Promise.all([
      popup.evaluate((element) => getComputedStyle(element).backgroundColor),
      option.evaluate((element) => getComputedStyle(element).backgroundColor),
    ]);
    expect(optionBg).not.toBe(popupBg);
    expect(optionBg).not.toBe("rgba(0, 0, 0, 0)");
  });
}
