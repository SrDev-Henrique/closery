import { expect, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";

import { insertHandover, insertUser, openE2eDb } from "./db";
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

type Theme = (typeof THEMES)[number];

// Abre a página já no tema pedido (o tema vive no localStorage e é lido no carregamento) e confere a classe do <html>.
async function gotoThemed(page: Page, theme: Theme, url: string) {
  await page.evaluate((value) => {
    localStorage.setItem("closery-tema", value);
  }, theme);
  await page.goto(url);
  await expect(page.locator("html")).toHaveClass(
    theme === "dark" ? /(^|\s)dark(\s|$)/ : /^(?!.*(^|\s)dark(\s|$))/,
  );
}

// O fundo de um token no tema atual: um elemento sonda com `background-color: var(--x)`.
async function tokenBackground(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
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
      .getByRole("textbox", { name: "Quantidade de Rede de proteção" })
      .filter({ visible: true })
      .locator("xpath=..");
    const accent = await tokenBackground(page, "--accent");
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

// ---------------------------------------------------------------- campos legíveis e com foco (Task 2)
const WIDTHS = [
  { name: "celular", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

const VIEWPORT_THEMES = WIDTHS.flatMap((viewport) =>
  THEMES.map((theme) => ({ viewport, theme })),
);

for (const { viewport, theme } of VIEWPORT_THEMES) {
  test(`campos (${viewport.name}, ${theme}): digitação com 16px e contador com ${viewport.name === "celular" ? 16 : 20}px`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    const data = await seedSector(db);
    await signUpOperator(page, db, data.sector.id, "Ana Teste");
    await gotoThemed(
      page,
      theme,
      `/passagens/nova?turno=${data.shift.id}&data=${data.today}`,
    );
    await expect(
      page.getByRole("heading", { name: "Passagem de turno" }),
    ).toBeVisible();

    await expect(
      page
        .getByLabel("Quantidade de Rede de proteção")
        .filter({ visible: true }),
    ).toHaveCSS("font-size", viewport.name === "celular" ? "16px" : "20px");
    await page
      .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
      .click();
    await expect(
      page
        .getByRole("textbox", {
          name: "Observação de Rede de proteção",
          exact: true,
        })
        .filter({ visible: true }),
    ).toHaveCSS("font-size", "16px");
    for (const name of [/^Ocorrências/, /^Fica para/]) {
      await expect(page.getByRole("textbox", { name })).toHaveCSS(
        "font-size",
        "16px",
      );
    }
  });

  test(`campos (${viewport.name}, ${theme}): observação do recebimento com 16px e datas do Intervalo com ${viewport.name === "celular" ? 16 : 14}px`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    const data = await seedSector(db);
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: data.sector.id,
      name: "Ana Teste",
    });
    const created = await insertHandover(db, {
      sectorId: data.sector.id,
      shiftId: data.shift.id,
      operationalDate: data.today,
      status: "delivered",
      deliveredBy: ana.id,
      shiftNameSnapshot: "Turno Dia",
    });
    await signUpOperator(page, db, data.sector.id, "Bia Teste");

    await gotoThemed(page, theme, `/passagens/${created.id}`);
    await expect(
      page
        .getByLabel("Observação do recebimento (opcional)")
        .filter({ visible: true }),
    ).toHaveCSS("font-size", "16px");

    await gotoThemed(
      page,
      theme,
      `/passagens?periodo=intervalo&de=${data.today}&ate=${data.today}`,
    );
    // No celular as datas ficam no sheet de filtros.
    if (viewport.name === "celular") {
      await page.getByRole("button", { name: /^Filtros/ }).click();
    }
    const dates = page.locator('input[type="date"]:visible');
    await expect(dates.first()).toBeVisible();
    // A folha (celular) usa 16px para o iOS não dar zoom; a pílula do desktop usa 14px.
    const expected = viewport.name === "celular" ? "16px" : "14px";
    for (const field of await dates.all()) {
      if (await field.isVisible())
        await expect(field).toHaveCSS("font-size", expected);
    }
  });
}

for (const theme of THEMES) {
  test(`foco por teclado (${theme}): o campo de data escuro e o gatilho do turno mostram contorno de 2px`, async ({
    page,
  }) => {
    const data = await seedSector(db);
    await signUpOperator(page, db, data.sector.id, "Ana Teste");
    await gotoThemed(
      page,
      theme,
      `/passagens/nova?turno=${data.shift.id}&data=${data.today}`,
    );
    await expect(
      page.getByRole("heading", { name: "Passagem de turno" }),
    ).toBeVisible();

    const date = page.getByLabel("Data", { exact: true });
    const label = date.locator("xpath=..");
    // O ícone nativo do calendário sai claro sobre o fundo escuro.
    await expect(date).toHaveCSS("color-scheme", "dark");
    await expect(label).toHaveCSS("color-scheme", "dark");

    await page.getByRole("combobox", { name: "Turno" }).focus();
    await page.keyboard.press("Tab");
    await expect(date).toBeFocused();
    await expect(label).toHaveCSS("outline-style", "solid");
    await expect(label).toHaveCSS("outline-width", "2px");
    await expect(label).toHaveCSS("outline-offset", "2px");

    await page.getByRole("combobox", { name: "Turno" }).focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const trigger = page.getByRole("combobox", { name: "Turno" });
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveCSS("outline-style", "solid");
    await expect(trigger).toHaveCSS("outline-offset", "2px");

    // O cartão amarelo (PD-E12): campo surface, foco por anel de 2px na tinta do tom
    // (box-shadow, sem outline) e sem o anel de 3px do campo base.
    const nextShift = page.getByRole("textbox", {
      name: /^Fica para/,
    });
    await nextShift.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(nextShift).toBeFocused();
    const ring = await nextShift.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(ring).toContain("0px 0px 0px 2px");
    expect(ring).toContain("rgb(28, 27, 25)");
    expect(ring).not.toContain("3px");
  });

  test(`foco por teclado (${theme}): as datas do Intervalo mostram o anel no rótulo`, async ({
    page,
  }) => {
    const data = await seedSector(db);
    await signUpOperator(page, db, data.sector.id, "Ana Teste");
    await gotoThemed(
      page,
      theme,
      `/passagens?periodo=intervalo&de=${data.today}&ate=${data.today}`,
    );
    const date = page.locator('input[type="date"]:visible').first();
    await expect(date).toBeVisible();
    await date.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(date).toBeFocused();
    const label = date.locator("xpath=..");
    const shadow = await label.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).not.toBe("none");
  });
}

// ---------------------------------------------------------------- fundos por token nos dois temas
for (const theme of THEMES) {
  test(`fundos (${theme}): textarea do cartão amarelo, observação do item e do recebimento usam o token`, async ({
    page,
  }) => {
    const data = await seedSector(db);
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: data.sector.id,
      name: "Ana Teste",
    });
    const created = await insertHandover(db, {
      sectorId: data.sector.id,
      shiftId: data.shift.id,
      // Outro dia: no dia de hoje o /passagens/nova já levaria para esta passagem.
      operationalDate: new Date(
        Date.parse(`${data.today}T12:00:00Z`) - 86_400_000,
      )
        .toISOString()
        .slice(0, 10),
      status: "delivered",
      deliveredBy: ana.id,
      shiftNameSnapshot: "Turno Dia",
    });
    await signUpOperator(page, db, data.sector.id, "Bia Teste");

    // (a) o cartão amarelo e (b) a observação do item.
    await gotoThemed(
      page,
      theme,
      `/passagens/nova?turno=${data.shift.id}&data=${data.today}`,
    );
    await expect(
      page.getByRole("heading", { name: "Passagem de turno" }),
    ).toBeVisible();
    const soft = await tokenBackground(page, "--on-pastel-soft");
    expect(soft).not.toBe("rgba(0, 0, 0, 0)");
    await expect(page.getByRole("textbox", { name: /^Fica para/ })).toHaveCSS(
      "background-color",
      soft,
    );

    const accent = await tokenBackground(page, "--accent");
    await page
      .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
      .click();
    await expect(
      page
        .getByRole("textbox", {
          name: "Observação de Rede de proteção",
          exact: true,
        })
        .filter({ visible: true }),
    ).toHaveCSS("background-color", accent);

    // (b) a observação do recebimento.
    await gotoThemed(page, theme, `/passagens/${created.id}`);
    await expect(
      page
        .getByLabel("Observação do recebimento (opcional)")
        .filter({ visible: true }),
    ).toHaveCSS("background-color", await tokenBackground(page, "--accent"));
  });
}

// ---------------------------------------------------------------- Período centralizado (Task 4, PA-01)
// O Radio da Base UI é um <span>: sem `inline-flex`, o texto cola no topo/esquerda da opção.
for (const viewport of WIDTHS) {
  test(`passagens (${viewport.name}): o texto de cada opção do Período fica centralizado`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    const data = await seedSector(db);
    await signUpOperator(page, db, data.sector.id, "Ana Teste");
    await page.goto("/passagens");
    await expect(
      page.getByRole("heading", { name: "Passagens" }),
    ).toBeVisible();
    // No celular o Período fica na folha de filtros.
    if (viewport.name === "celular") {
      await page.getByRole("button", { name: /^Filtros/ }).click();
    }

    const options = page
      .getByRole("radiogroup", { name: "Período" })
      .filter({ visible: true })
      .getByRole("radio");
    await expect(options).toHaveCount(3);
    for (const option of await options.all()) {
      const offsets = await option.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        const text = range.getBoundingClientRect();
        return {
          x: text.left + text.width / 2 - (box.left + box.width / 2),
          y: text.top + text.height / 2 - (box.top + box.height / 2),
        };
      });
      expect(Math.abs(offsets.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(offsets.y)).toBeLessThanOrEqual(2);
    }
  });
}
