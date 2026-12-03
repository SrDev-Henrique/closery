import { expect, type Locator, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";
import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { addDays } from "@/features/handovers/saoPaulo";

import {
  insertHandover,
  insertHandoverCorrection,
  insertUser,
  openE2eDb,
  userIdByEmail,
} from "./db";
import {
  ago,
  seedSector,
  signUpAdmin,
  signUpOperator,
  test,
  unique,
} from "./helpers";

// Provas de /passagens por estilo computado e caixa no Chromium real (spec §9). Cada teste cria o
// próprio setor (o banco do E2E é um só) e abre /passagens?setor=<id>. O que o jsdom prova (ordem das
// opções, URLs, chamadas de replace) fica nos *.test.tsx.

test.use({ locale: "en-US" }); // o campo de data digita MM/DD/AAAA

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

const DAY_MS = 24 * 3_600_000;
const DESKTOP = { width: 1440, height: 900 } as const;
const PHONE = { width: 390, height: 844 } as const;

type World = Awaited<ReturnType<typeof seedSector>>;

/**
 * Setor com o turno criado há 40 dias: o período de 30 dias tem 29 linhas (os 29 dias de ontem para
 * trás; hoje o turno 00:00–23:59 ainda não acabou). Ontem é a passagem confirmada e corrigida; as 28
 * restantes são "Sem passagem". Duas páginas: 20 e 9.
 */
async function seedHistory(database: Db): Promise<World> {
  const world = await seedSector(database, {
    shiftCreatedAt: ago(40 * DAY_MS),
  });
  const ana = await insertUser(database, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Ana Teste",
  });
  const bruno = await insertUser(database, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const created = await insertHandover(database, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "confirmed",
    deliveredBy: ana.id,
    confirmedBy: bruno.id,
    deliveredAt: ago(DAY_MS),
    shiftNameSnapshot: "Turno Dia",
  });
  await insertHandoverCorrection(database, {
    handoverId: created.id,
    field: "occurrences_text",
    correctedBy: bruno.id,
  });
  return world;
}

const historyPath = (world: World, extra = "periodo=30") =>
  `/passagens?setor=${world.sector.id}${extra ? `&${extra}` : ""}`;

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

/** Anel de foco visível: um box-shadow (do próprio elemento ou do ::after) ou um contorno que não é transparente. */
async function hasRing(locator: Locator): Promise<boolean> {
  return locator.evaluate((element) => {
    const visibleShadow = (shadow: string) =>
      shadow !== "none" &&
      shadow
        .replaceAll("rgba(0, 0, 0, 0) 0px 0px 0px 0px", "")
        .replace(/[,\s]/g, "") !== "";
    const own = getComputedStyle(element);
    const after = getComputedStyle(element, "::after");
    return (
      visibleShadow(own.boxShadow) ||
      visibleShadow(after.boxShadow) ||
      (own.outlineStyle !== "none" && Number.parseFloat(own.outlineWidth) > 0)
    );
  });
}

/** Sem foco: sem anel. Com foco pelo teclado: anel (`:focus-visible` só vale depois de uma tecla). */
async function expectFocusRing(
  page: Page,
  focusable: Locator,
  what: string,
  ringHost: Locator = focusable,
) {
  await page.keyboard.press("Tab");
  await focusable.evaluate((element) => (element as HTMLElement).blur());
  await expect
    .poll(() => hasRing(ringHost), { message: `${what}: sem foco` })
    .toBe(false);
  await focusable.focus();
  await expect
    .poll(() => hasRing(ringHost), { message: `${what}: com foco` })
    .toBe(true);
}

// ------------------------------------------------------------------ filtros na hora e a lista a .6

test("admin: o filtro aparece na hora, a lista e a paginação ficam a .6 até a resposta e 'Limpar filtros' usa replace", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // O servidor "demora": só a resposta RSC de /passagens espera o teste soltar.
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === "/passagens",
    async (route) => {
      if (route.request().headers().rsc === "1") await gate;
      await route.continue();
    },
  );

  const situation = page.getByRole("combobox", { name: "Situação" });
  await situation.click();
  await page.getByRole("option", { name: "Sem passagem" }).click();

  // Na hora: a pílula já mostra a escolha e a URL ainda é a de antes.
  await expect(situation).toContainText("Sem passagem");
  expect(page.url()).not.toContain("situacao=");
  const pending = page.locator('[data-pending]:not([data-pending="false"])');
  await expect(pending).toHaveCount(1);
  await expect(pending).toHaveCSS("opacity", "0.6");
  await expect(
    pending.getByRole("navigation", { name: "Paginação" }),
  ).toBeVisible();
  await expect(
    pending.getByRole("heading", { level: 2 }).first(),
  ).toBeVisible();
  // O resumo e o "N passagens" não escurecem.
  await expect(page.getByText(/^Período:/)).toHaveCSS("opacity", "1");
  await expect(page.getByText(/^\d+ passagens?$/)).toHaveCSS("opacity", "1");

  release();
  await expect(page).toHaveURL(/situacao=sem-passagem/);
  expect(new URL(page.url()).searchParams.get("setor")).toBe(world.sector.id);
  await expect(pending).toHaveCount(0);
  await expect(situation).toContainText("Sem passagem");

  // "Limpar filtros": replace (o histórico do navegador não cresce) e o setor fica.
  const historyBefore = await page.evaluate(() => history.length);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page).toHaveURL(`/passagens?setor=${world.sector.id}`);
  await expect(situation).toContainText("Todas");
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);
});

// ------------------------------------------------------------------ Intervalo no desktop

test("admin (1440): o Intervalo abre a segunda linha 12px abaixo e a data digitada navega uma vez, só com a data completa", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world, ""));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByRole("radio", { name: "Intervalo", exact: true }).click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  const from = page.getByLabel("De", { exact: true });
  const to = page.getByLabel("Até", { exact: true });
  await expect(from).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Geometria: a segunda linha fica 12px abaixo da primeira, alinhada à esquerda; as pílulas de
  // Turno, Item e Situação não descem.
  const period = page
    .getByRole("radiogroup", { name: "Período" })
    .filter({ visible: true });
  const periodBox = await boxOf(period);
  const fromPill = from.locator("xpath=ancestor::label[1]");
  const toPill = to.locator("xpath=ancestor::label[1]");
  const fromBox = await boxOf(fromPill);
  const toBox = await boxOf(toPill);
  near(
    fromBox.y - (periodBox.y + periodBox.height),
    12,
    "linha 2 abaixo da linha 1",
  );
  near(fromBox.x, periodBox.x, "linha 2 alinhada à esquerda");
  near(fromBox.height, 44, "pílula De");
  near(toBox.height, 44, "pílula Até");
  near(toBox.y, fromBox.y, "De e Até na mesma linha");
  near(
    toBox.x - (fromBox.x + fromBox.width),
    10,
    "gap entre as pílulas de data",
  );
  for (const name of ["Turno", "Item", "Situação"]) {
    const box = await boxOf(page.getByRole("combobox", { name }));
    near(box.y, periodBox.y, `${name} fica na primeira linha`);
    near(box.height, 44, `${name} com 44px`);
  }

  // A data digitada não navega a cada dígito: o ano passa por 0002, 0020 e 0202 antes de 2026.
  const target = addDays(world.today, -20);
  const [year = "", month = "", day = ""] = target.split("-");
  const navigations: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname !== "/passagens" || !url.searchParams.has("_rsc")) return;
    if ("next-router-prefetch" in request.headers()) return; // prefetch de link não conta
    navigations.push(url.searchParams.get("de") ?? "");
  });
  await from.focus();
  await page.keyboard.type(`${month}${day}${year}`, { delay: 120 });
  await page.waitForTimeout(DATE_DEBOUNCE_MS + 900);
  expect(navigations, "uma navegação, com a data completa").toEqual([target]);
  await expect(page).toHaveURL(new RegExp(`de=${target}`));
});

// ------------------------------------------------------------------ h1 nos cortes de área útil

const H1_CASES = [
  { name: "1440", width: 1440, height: 900, size: 72, area: [1040, 4000] },
  {
    name: "área útil de 900 a 1039",
    width: 1240,
    height: 900,
    size: 72,
    area: [900, 1039],
  },
  {
    name: "área útil abaixo de 900",
    width: 1100,
    height: 900,
    size: 60,
    area: [0, 899],
  },
  { name: "861", width: 861, height: 900, size: 60, area: [0, 899] },
  { name: "859", width: 859, height: 900, size: 44, area: null },
  { name: "390", width: 390, height: 844, size: 44, area: null },
] as const;

/** O h1 da página e a área útil (a largura do `@container/main`: a tela menos a sidebar real). */
async function h1Metrics(page: Page) {
  return page.evaluate(() => {
    const h1 = document.querySelector("main h1");
    const container = document.querySelector('div[class*="@container/main"]');
    if (!h1 || !container)
      throw new Error("sem h1 ou sem o contêiner da área útil");
    const style = getComputedStyle(h1);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
      letterSpacing: Number.parseFloat(style.letterSpacing),
      fontWeight: style.fontWeight,
      area: container.clientWidth,
    };
  });
}

test("operador: o h1 de Passagens e o da passagem de turno (D) seguem 72/60/44 pela área útil", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  await signUpOperator(page, db, world.sector.id, "Bruno Teste");

  const screens = [
    { label: "Passagens", path: "/passagens", heading: "Passagens" },
    {
      label: "Passagem de turno (D)",
      path: `/passagens/nova?turno=${world.shift.id}&data=${world.today}`,
      heading: "Passagem de turno",
    },
  ];
  for (const screen of screens) {
    for (const viewport of H1_CASES) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto(screen.path);
      await expect(
        page.getByRole("heading", { level: 1, name: screen.heading }),
      ).toBeVisible();
      const metrics = await h1Metrics(page);
      const label = `${screen.label} a ${viewport.name} (área útil ${metrics.area})`;
      expect.soft(metrics.fontSize, label).toBe(viewport.size);
      expect.soft(metrics.fontWeight, `${label}: peso`).toBe("900");
      near(
        metrics.lineHeight,
        viewport.size * 0.95,
        `${label}: altura de linha`,
        0.2,
      );
      near(
        metrics.letterSpacing,
        viewport.size * -0.04,
        `${label}: espaçamento`,
        0.1,
      );
      if (viewport.area) {
        expect
          .soft(metrics.area, `${label}: a área útil cai na faixa do caso`)
          .toBeGreaterThanOrEqual(viewport.area[0]);
        expect.soft(metrics.area, label).toBeLessThanOrEqual(viewport.area[1]);
      }
    }
  }
});

// ------------------------------------------------------------------ distâncias da §6.1

type Box = { top: number; bottom: number; left: number; right: number };
type Layout = {
  header: Box | null;
  h1: Box | null;
  filtersButton: Box | null;
  description: Box | null;
  picker: Box | null;
  bar: Box | null;
  summaryText: Box | null;
  summaryCount: Box | null;
  sections: Box[];
  pagination: Box | null;
};

async function measureLayout(page: Page): Promise<Layout> {
  return page.evaluate(() => {
    const visible = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        getComputedStyle(element).visibility !== "hidden"
      );
    };
    const box = (element: Element | null | undefined) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
      };
    };
    const all = (selector: string) =>
      Array.from(document.querySelectorAll(selector)).filter(visible);
    const sections = Array.from(
      new Set(
        all("main h2")
          .map((heading) => heading.closest("section"))
          .filter((section): section is HTMLElement => section !== null),
      ),
    );
    return {
      header: box(all("main header")[0]),
      h1: box(all("main h1")[0]),
      filtersButton: box(
        all("button").find((button) =>
          /^Filtros/.test(button.getAttribute("aria-label") ?? ""),
        ),
      ),
      description: box(
        all("main p").find((paragraph) =>
          (paragraph.textContent ?? "").startsWith("Histórico de passagens"),
        ),
      ),
      picker: box(all('[role="radiogroup"][aria-label="Setor"]')[0]),
      bar: box(all('[role="radiogroup"][aria-label="Período"]')[0]),
      summaryText: box(
        all("main p").find((paragraph) =>
          (paragraph.textContent ?? "").startsWith("Período:"),
        ),
      ),
      summaryCount: box(
        all("main span").find((span) =>
          /^\d+ passagens?$/.test((span.textContent ?? "").trim()),
        ),
      ),
      sections: sections.map((section) => box(section) as Box),
      pagination: box(all('nav[aria-label="Paginação"]')[0]),
    };
  });
}

function must<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`não achei: ${what}`);
  return value;
}

function expectDistances(
  layout: Layout,
  role: "admin" | "operator",
  where: "desktop" | "celular",
) {
  const tag = `${role} no ${where}`;
  const header = must(layout.header, "cabeçalho do shell");
  const h1 = must(layout.h1, "h1");
  const description = must(layout.description, "descrição");
  const summaryText = must(layout.summaryText, "resumo");
  const summaryCount = must(layout.summaryCount, "contagem");
  const sections = layout.sections;
  const pagination = must(layout.pagination, "paginação");
  expect(sections.length, `${tag}: grupos de dia`).toBeGreaterThan(1);

  // A linha do título: no celular o botão de filtros (48px) é a maior caixa e o h1 fica centrado nela.
  let titleRowBottom = h1.bottom;
  if (where === "celular") {
    const button = must(layout.filtersButton, "botão de filtros");
    near(button.top - header.bottom, 12, `${tag}: topo → linha do título`);
    near(
      (h1.top + h1.bottom) / 2,
      (button.top + button.bottom) / 2,
      `${tag}: h1 centrado na linha do botão`,
    );
    titleRowBottom = Math.max(h1.bottom, button.bottom);
  } else {
    near(h1.top - header.bottom, 28, `${tag}: topo → h1`);
  }
  near(description.top - titleRowBottom, 14, `${tag}: título → descrição`);

  const summaryTop = Math.min(summaryText.top, summaryCount.top);
  const summaryBottom = Math.max(summaryText.bottom, summaryCount.bottom);
  if (where === "desktop") {
    const bar = must(layout.bar, "barra de filtros");
    if (role === "admin") {
      const picker = must(layout.picker, "seletor de setor");
      near(picker.top - description.bottom, 28, `${tag}: descrição → seletor`);
      near(bar.top - picker.bottom, 32, `${tag}: seletor → barra`);
    } else {
      expect(layout.picker, `${tag}: operador sem seletor`).toBeNull();
      near(bar.top - description.bottom, 32, `${tag}: descrição → barra`);
    }
    // Medido da caixa da barra até a caixa do texto do resumo, como no protótipo.
    near(summaryText.top - bar.bottom, 27, `${tag}: barra → resumo`, 2);
  } else if (role === "admin") {
    const picker = must(layout.picker, "seletor de setor");
    near(picker.top - description.bottom, 20, `${tag}: descrição → seletor`);
    near(summaryTop - picker.bottom, 24, `${tag}: seletor → resumo`);
  } else {
    expect(layout.picker, `${tag}: operador sem seletor`).toBeNull();
    near(summaryTop - description.bottom, 24, `${tag}: descrição → resumo`);
  }

  const first = must(sections[0] ?? null, "primeiro grupo");
  const last = must(sections.at(-1) ?? null, "último grupo");
  near(first.top - summaryBottom, 16, `${tag}: resumo → lista`);
  for (let index = 1; index < sections.length; index++) {
    const previous = must(sections[index - 1] ?? null, "grupo anterior");
    const current = must(sections[index] ?? null, "grupo");
    near(current.top - previous.bottom, 28, `${tag}: entre os grupos ${index}`);
  }
  near(pagination.top - last.bottom, 32, `${tag}: lista → paginação`);
}

for (const role of ["admin", "operator"] as const) {
  test(`${role}: as distâncias da §6.1 a 1440 e a 390`, async ({ page }) => {
    test.slow();
    const world = await seedHistory(db);
    if (role === "admin") await signUpAdmin(page, db, "Carla Teste");
    else await signUpOperator(page, db, world.sector.id, "Diego Teste");

    for (const [where, viewport] of [
      ["desktop", DESKTOP],
      ["celular", PHONE],
    ] as const) {
      await page.setViewportSize(viewport);
      // O operador é forçado ao próprio setor; o admin escolhe pela URL.
      await page.goto(
        role === "admin" ? historyPath(world) : "/passagens?periodo=30",
      );
      await expect(
        page.getByRole("heading", { name: "Passagens", level: 1 }),
      ).toBeVisible();
      await page.waitForLoadState("networkidle");
      // A fonte entra depois do primeiro desenho e muda a altura das linhas.
      await page.evaluate(() => document.fonts.ready);
      expectDistances(await measureLayout(page), role, where);
    }
  });
}

// ------------------------------------------------------------------ popup do Select

test("admin (1440): o popup do Select abre 52px abaixo do gatilho, com 232 (Turno) e 332 (Item) de largura mínima e opção com a largura do popup menos 12 (220 e 320)", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const cases = [
    { name: "Turno", width: 232, options: 2 },
    { name: "Item", width: 332, options: 3 },
    { name: "Situação", width: 232, options: 8 },
  ] as const;
  for (const { name, width, options } of cases) {
    const trigger = page.getByRole("combobox", { name });
    const triggerBox = await boxOf(trigger);
    await trigger.click();
    const popup = page.locator(".shadow-menu").filter({ visible: true }).last();
    await expect(popup).toBeVisible();
    const popupBox = await settledBox(popup);

    near(
      popupBox.y - triggerBox.y,
      52,
      `${name}: popup abaixo do topo do gatilho`,
    );
    near(
      popupBox.x,
      triggerBox.x,
      `${name}: popup alinhado à esquerda do gatilho`,
    );
    expect
      .soft(popupBox.y, `${name}: o popup não cobre o gatilho`)
      .toBeGreaterThanOrEqual(triggerBox.y + triggerBox.height);
    near(popupBox.width, width, `${name}: largura mínima`, 0.6);
    // 1 opção por 42px, 1px entre elas e 6px de padding em cima e embaixo.
    near(popupBox.height, options * 42 + (options - 1) + 12, `${name}: altura`);

    const items = popup.getByRole("option");
    await expect(items).toHaveCount(options);
    const firstBox = await boxOf(items.first());
    near(firstBox.width, width - 12, `${name}: largura da opção`);
    near(firstBox.height, 42, `${name}: altura da opção`);

    // A marcada em 600 e as demais em 400; o Check de 16px fica reservado (opacity 0), o texto não anda.
    const selected = popup.locator('[role="option"][aria-selected="true"]');
    await expect(selected).toHaveCSS("font-weight", "600");
    await expect(items.last()).toHaveCSS("font-weight", "400");
    const unselectedCheck = items.last().locator("svg").first();
    // A opacidade 0 é do invólucro do ícone (o `svg` em si fica a 1).
    await expect(unselectedCheck.locator("xpath=..")).toHaveCSS("opacity", "0");
    const checkBox = await boxOf(unselectedCheck);
    near(checkBox.width, 16, `${name}: Check reservado (largura)`);
    near(checkBox.height, 16, `${name}: Check reservado (altura)`);

    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
  }
});

// ------------------------------------------------------------------ selo da linha

test("admin (1440): o selo de situação e o 'Corrigida' têm 26px, fonte 12,5, gap 6 e ícone de 13px", async ({
  page,
}) => {
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();

  for (const label of ["Sem passagem", "Corrigida", /^Confirmada por/]) {
    const badge = page
      .getByRole("listitem")
      .getByText(label, { exact: typeof label === "string" })
      .first();
    await expect(badge, String(label)).toBeVisible();
    const metrics = await badge.evaluate((element) => {
      const style = getComputedStyle(element);
      const icon = element.querySelector("svg")?.getBoundingClientRect();
      return {
        height: element.getBoundingClientRect().height,
        fontSize: style.fontSize,
        gap: style.columnGap,
        iconWidth: icon?.width ?? 0,
        iconHeight: icon?.height ?? 0,
      };
    });
    expect.soft(metrics.height, `${String(label)}: altura`).toBe(26);
    expect.soft(metrics.fontSize, `${String(label)}: fonte`).toBe("12.5px");
    expect.soft(metrics.gap, `${String(label)}: gap`).toBe("6px");
    expect
      .soft(metrics.iconWidth, `${String(label)}: ícone (largura)`)
      .toBe(13);
    expect
      .soft(metrics.iconHeight, `${String(label)}: ícone (altura)`)
      .toBe(13);
  }
});

// ------------------------------------------------------------------ foco, opacidades e campo de 16px

test("admin (1440): foco visível nas pílulas de data, nas opções e nas setas; a seta desabilitada fica a .35 e continua focável", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Pílulas de data: o anel de 2px é do rótulo (focus-within), o foco é do campo.
  await page.getByRole("radio", { name: "Intervalo", exact: true }).click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  for (const name of ["De", "Até"]) {
    const input = page.getByLabel(name, { exact: true });
    await expectFocusRing(
      page,
      input,
      `pílula ${name}`,
      input.locator("xpath=ancestor::label[1]"),
    );
    await expect(input).toHaveCSS("font-size", "14px");
  }

  // Opções do Select: a destacada pelo teclado leva o anel.
  const trigger = page.getByRole("combobox", { name: "Situação" });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const highlighted = page
    .locator('[role="option"][data-highlighted]')
    .filter({ visible: true })
    .first();
  await expect(highlighted).toBeVisible();
  await expect
    .poll(() => hasRing(highlighted), { message: "opção destacada" })
    .toBe(true);
  await page.keyboard.press("Escape");

  // Setas da paginação (período de 30 dias: 2 páginas).
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Paginação" });
  await expect(nav).toBeVisible();
  const next = nav.getByRole("link", { name: "Próxima" });
  await expectFocusRing(page, next, "seta Próxima");
  const previous = nav.locator('[aria-label="Anterior"]');
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  await expect(previous).toHaveCSS("opacity", "0.35");
  await previous.focus();
  await expect(previous).toBeFocused();
  // O tooltip das setas é só do celular: no desktop nada abre.
  await next.hover();
  await page.waitForTimeout(700);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("admin (390): na folha, os chips têm 44px e foco visível, 'Limpar' fica a .45 e não navega, e o campo de data tem 16px", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.goto(historyPath(world, ""));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(sheet).toBeVisible();

  const clear = sheet.getByRole("button", { name: "Limpar", exact: true });
  const urlBefore = page.url();
  await expect(clear).toHaveAttribute("aria-disabled", "true");
  await expect(clear).toHaveCSS("opacity", "0.45");
  await settledBox(clear); // a folha entra deslizando
  await clear.click({ force: true }); // aria-disabled: o Playwright o trata como desabilitado
  await page.waitForTimeout(400);
  expect(page.url(), "'Limpar' sem filtro não navega").toBe(urlBefore);
  await clear.focus();
  await expect(clear).toBeFocused();

  const chips = sheet
    .getByRole("radiogroup", { name: "Situação" })
    .getByRole("radio");
  expect(await chips.count()).toBeGreaterThan(1);
  for (const chip of await chips.all()) {
    const box = await boxOf(chip);
    expect
      .soft(Math.round(box.height), `chip ${await chip.innerText()}`)
      .toBe(44);
  }
  await expectFocusRing(page, chips.nth(1), "chip da folha");

  // Com um filtro ativo, "Limpar" volta a 1 e navega.
  await sheet.getByRole("radio", { name: "Sem passagem" }).click();
  await expect(page).toHaveURL(/situacao=sem-passagem/);
  await expect(clear).not.toHaveAttribute("aria-disabled", "true");
  await expect(clear).toHaveCSS("opacity", "1");

  // O campo de data da folha é de 16px (o iOS não dá zoom).
  await sheet.getByRole("radio", { name: "Intervalo", exact: true }).click();
  const dates = sheet.locator('input[type="date"]:visible');
  await expect(dates.first()).toBeVisible();
  for (const field of await dates.all()) {
    await expect(field).toHaveCSS("font-size", "16px");
  }
});

// ------------------------------------------------------------------ rótulo do setor antes da medida

test("admin: o rótulo do setor marcado é legível antes de o thumb ser medido (sem JavaScript do app)", async ({
  page,
}) => {
  const world = await seedSector(db);
  await seedSector(db); // dois setores: o seletor aparece
  await signUpAdmin(page, db, "Carla Teste");
  await page.evaluate(() => localStorage.setItem("closery-tema", "dark"));
  // Sem os chunks do app o React não hidrata e o useLayoutEffect do thumb nunca roda: é o
  // que o HTML do servidor mostra até a medida. O script do tema é inline e continua.
  await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort());
  await page.setViewportSize(DESKTOP);
  await page.goto(`/passagens?setor=${world.sector.id}`);
  await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);

  const checked = page.locator(
    '[role="radiogroup"][aria-label="Setor"] [role="radio"][aria-checked="true"]',
  );
  await expect(checked).toBeVisible();
  const result = await checked.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("sem canvas");
    // O canvas normaliza qualquer cor CSS (rgb, oklch, color-mix) para sRGB.
    const rgba = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = "#000";
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(
        0,
        0,
        1,
        1,
      ).data;
      return { r, g, b, a: a / 255 };
    };
    const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const channel = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const text = rgba(getComputedStyle(element).color);
    let background = rgba(getComputedStyle(document.body).backgroundColor);
    for (let node: Element | null = element; node; node = node.parentElement) {
      const color = rgba(getComputedStyle(node).backgroundColor);
      if (color.a >= 0.99) {
        background = color;
        break;
      }
    }
    const [light, dark] = [luminance(text), luminance(background)].sort(
      (a, b) => b - a,
    );
    const thumb = document.querySelector('[data-slot="sector-picker-thumb"]');
    const thumbRect = thumb?.getBoundingClientRect();
    return {
      ratio: ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05),
      thumbVisible:
        !!thumb &&
        (thumbRect?.width ?? 0) > 1 &&
        Number(getComputedStyle(thumb).opacity) > 0,
    };
  });
  expect(result.thumbVisible, "o thumb só aparece depois da medida").toBe(
    false,
  );
  expect(
    result.ratio,
    "contraste do rótulo marcado sobre o trilho",
  ).toBeGreaterThanOrEqual(4.5);
});

// ------------------------------------------------------------------ paginação a 390

test("admin (390): 20 por página, setas de 44px com tooltip, links com os filtros e rolagem ao topo", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls = calls;
    const original = window.scrollTo.bind(window) as (
      ...args: unknown[]
    ) => void;
    window.scrollTo = ((...args: unknown[]) => {
      calls.push(args);
      original(...args);
    }) as typeof window.scrollTo;
  });
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await expect(page.locator("main ul > li")).toHaveCount(20);
  const nav = page.getByRole("navigation", { name: "Paginação" });
  await expect(nav.getByText("Mostrando 1–20 de 29")).toBeVisible();
  const next = nav.getByRole("link", { name: "Próxima" });
  const previous = nav.locator('[aria-label="Anterior"]');
  for (const [name, arrow] of [
    ["Próxima", next],
    ["Anterior", previous],
  ] as const) {
    const box = await boxOf(arrow);
    expect
      .soft(Math.round(box.width), `${name}: largura`)
      .toBeGreaterThanOrEqual(44);
    expect
      .soft(Math.round(box.height), `${name}: altura`)
      .toBeGreaterThanOrEqual(44);
  }

  // Os links levam os filtros e o setor.
  const href = new URL((await next.getAttribute("href")) ?? "", "http://x");
  expect(Object.fromEntries(href.searchParams)).toEqual({
    setor: world.sector.id,
    periodo: "30",
    pagina: "2",
  });

  // A desabilitada é focável e tem tooltip só abaixo de 860.
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Tab"); // `:focus-visible` só vale depois de uma tecla
  await previous.focus();
  await expect(
    page.locator('[data-slot="tooltip-content"][data-open]'),
  ).toContainText("Anterior");
  await page.keyboard.press("Escape");

  // Clique com modificador segue o navegador: nada de rolagem nem de navegação nesta aba.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.evaluate(() => {
    (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls.length =
      0;
  });
  await next.click({ modifiers: ["Control"] });
  await page.waitForTimeout(600);
  expect(page.url()).not.toContain("pagina=2");
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls
          .length,
    ),
  ).toBe(0);

  // Clique primário: troca de página, a lista fica a .6 e a janela rola ao topo, suave.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await next.click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByText("Mostrando 21–29 de 29")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
    .toBe(0);
  const topCall = await page.evaluate(() => {
    const calls = (window as unknown as { __scrollCalls: unknown[][] })
      .__scrollCalls;
    return calls
      .map((args) => args[0])
      .filter(
        (arg): arg is { top: number; behavior?: string } =>
          typeof arg === "object" && arg !== null,
      )
      .at(-1);
  });
  expect(topCall?.top).toBe(0);
  expect(topCall?.behavior).toBe("smooth");
});

test("admin (390): com movimento reduzido a rolagem ao topo é imediata", async ({
  page,
}) => {
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls = calls;
    const original = window.scrollTo.bind(window) as (
      ...args: unknown[]
    ) => void;
    window.scrollTo = ((...args: unknown[]) => {
      calls.push(args);
      original(...args);
    }) as typeof window.scrollTo;
  });
  await page.goto(historyPath(world));
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page
    .getByRole("navigation", { name: "Paginação" })
    .getByRole("link", { name: "Próxima" })
    .click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
    .toBe(0);
  const behavior = await page.evaluate(() => {
    const calls = (window as unknown as { __scrollCalls: unknown[][] })
      .__scrollCalls;
    const options = calls
      .map((args) => args[0])
      .filter(
        (arg): arg is { top: number; behavior?: string } =>
          typeof arg === "object" && arg !== null,
      )
      .at(-1);
    return options?.behavior ?? "instant";
  });
  expect(behavior).not.toBe("smooth");
});

// ------------------------------------------------------------------ folha a 390

test("admin (390): a folha mostra 'Ver N' do servidor, fecha por Esc (foco volta ao botão) e pelo véu", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: /^Filtros/ });
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });

  await trigger.click();
  await expect(sheet).toBeVisible();
  await expect(
    sheet.getByRole("button", { name: "Ver 29 passagens" }),
  ).toBeVisible();
  // O "Ver N" é o total do servidor depois da navegação, não o valor da escolha.
  await sheet.getByRole("radio", { name: "Sem passagem" }).click();
  await expect(
    sheet.getByRole("button", { name: "Ver 28 passagens" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(sheet).toBeVisible();
  // O véu cobre a faixa acima da folha (86% da altura): um toque ali fecha.
  await page.mouse.click(195, 24);
  await expect(sheet).toBeHidden();
});

// ------------------------------------------------------------------ rota de avatar e HTML enxuto

test("rota de avatar: 401 sem sessão e sem Location, 200 com ETag e revalidação (304) para a pessoa, cache longo só para a arte, 404 para semente desconhecida, 400 para formato inválido, 405 fora do GET", async ({
  page,
  request,
}) => {
  const world = await seedSector(db);
  const email = await signUpOperator(page, db, world.sector.id, "Diego Teste");
  const id = await userIdByEmail(db, email);

  // Sem sessão (sem cookie e com cookie inválido).
  for (const headers of [
    {} as Record<string, string>,
    { cookie: "better-auth.session_token=lixo" },
  ]) {
    const response = await request.get(`/api/avatar/v2/${id}`, {
      maxRedirects: 0,
      headers,
    });
    expect(response.status()).toBe(401);
    expect(response.headers().location).toBeUndefined();
    expect(response.headers()["cache-control"]).toBe("private, no-store");
  }

  const session = page.context().request;
  const ok = await session.get(`/api/avatar/v2/${id}`);
  expect(ok.status()).toBe(200);
  expect(ok.headers()["content-type"]).toBe("image/svg+xml; charset=utf-8");
  // A pessoa muda o avatar quando edita o perfil: o navegador guarda, mas pergunta a cada uso (ETag).
  expect(ok.headers()["cache-control"]).toBe("private, no-cache");
  const etag = ok.headers().etag;
  expect(etag, "ETag do avatar da pessoa").toMatch(/^"[0-9a-f]{32}"$/);
  expect(await ok.text()).toContain("<svg");
  const revalidated = await session.get(`/api/avatar/v2/${id}`, {
    headers: { "if-none-match": etag ?? "" },
  });
  expect(revalidated.status()).toBe(304);
  expect(await revalidated.text()).toBe("");
  // O parâmetro ?v= só troca a URL (a rota o ignora): a mesma imagem, o mesmo ETag.
  const versioned = await session.get(`/api/avatar/v2/${id}?v=qualquer`);
  expect(versioned.status()).toBe(200);
  expect(versioned.headers().etag).toBe(etag);
  // A arte fixa dos vazios nunca muda para a mesma URL: cache longo.
  const art = await session.get("/api/avatar/v2/vazio-lilac");
  expect(art.status()).toBe(200);
  expect(art.headers()["cache-control"]).toBe(
    "private, max-age=31536000, immutable",
  );

  expect(
    (await session.get(`/api/avatar/v2/${unique()}-desconhecida`)).status(),
  ).toBe(404);
  expect((await session.get("/api/avatar/v2/a%20b")).status()).toBe(400);
  expect((await session.get(`/api/avatar/v2/${"a".repeat(65)}`)).status()).toBe(
    400,
  );
  expect((await session.post(`/api/avatar/v2/${id}`)).status()).toBe(405);
});

test("lista: os avatares das 20 linhas vêm da rota (um por pessoa), nenhum fica embutido na lista, e a segunda visita só os revalida (304)", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, { shiftCreatedAt: ago(40 * DAY_MS) });
  const confirmer = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  // Vinte pessoas diferentes entregam ontem e nos 19 dias anteriores: 20 avatares distintos.
  for (let index = 1; index <= 20; index++) {
    const person = await insertUser(db, {
      role: "operator",
      sectorId: world.sector.id,
      name: `Pessoa Teste ${index}`,
    });
    await insertHandover(db, {
      sectorId: world.sector.id,
      shiftId: world.shift.id,
      operationalDate: addDays(world.today, -index),
      status: "confirmed",
      deliveredBy: person.id,
      confirmedBy: confirmer.id,
      deliveredAt: ago(index * DAY_MS),
      shiftNameSnapshot: "Turno Dia",
    });
  }
  await signUpAdmin(page, db, "Carla Teste");
  const url = historyPath(world);

  const html = await page.context().request.get(url);
  expect(html.status()).toBe(200);
  const rawHtml = (await html.body()).toString("utf8");
  test.info().annotations.push({
    type: "html-bytes",
    description: String(Buffer.byteLength(rawHtml)),
  });
  // T11: nenhum avatar embutido na lista (o `<main>`); os do shell somam menos de 300 KB.
  const mainStart = rawHtml.indexOf("<main");
  const mainEnd = rawHtml.lastIndexOf("</main>");
  expect(mainStart, "abertura do <main> no HTML cru").toBeGreaterThanOrEqual(0);
  expect(mainEnd, "fechamento do <main> no HTML cru").toBeGreaterThan(
    mainStart,
  );
  expect(
    rawHtml.slice(mainStart, mainEnd).includes("data:image/svg+xml"),
    "nenhum data URI de avatar dentro da lista",
  ).toBe(false);
  const embeddedBytes = (
    rawHtml.match(/data:image\/svg\+xml[^"')\s]*/g) ?? []
  ).reduce((sum, uri) => sum + uri.length, 0);
  expect(embeddedBytes, "avatares embutidos do shell").toBeLessThan(300 * 1024);

  await page.goto(url);
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  // Só o <main>: a sidebar também mostra o avatar de quem está logado pela rota.
  const listAvatars = page
    .getByRole("main")
    .locator('img[src^="/api/avatar/v2/"]');
  const sources = await listAvatars.evaluateAll((images) =>
    images.map((image) => image.getAttribute("src")),
  );
  expect(new Set(sources).size, "uma URL por pessoa distinta").toBe(20);
  const loaded = await listAvatars
    .first()
    .evaluate((image) => (image as HTMLImageElement).naturalWidth);
  expect(loaded).toBeGreaterThan(0);

  // Segunda visita: o avatar de pessoa tem `no-cache` + ETag, então o navegador pergunta de novo e o
  // servidor responde 304 sem corpo (nada de imagem refeita). Só a arte fixa dos vazios é `immutable`.
  await page.goto("/conta");
  const statuses: number[] = [];
  page.on("response", (response) => {
    if (response.url().includes("/api/avatar/v2/")) {
      statuses.push(response.status());
    }
  });
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  expect(statuses.length).toBeGreaterThan(0);
  expect(
    statuses.every((status) => status === 200 || status === 304),
    "avatares: 200 ou 304",
  ).toBe(true);
  expect(
    statuses.filter((status) => status === 304).length,
    "a maioria dos avatares é revalidada, não refeita",
  ).toBeGreaterThan(statuses.length / 2);
});
