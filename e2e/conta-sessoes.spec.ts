import { type Browser, expect, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";

import { countSessionsByEmail, openE2eDb } from "./db";
import { PASSWORD, signUpAdmin, test, text } from "./helpers";

// "Sessões ativas" da Conta: a lista das sessões da própria pessoa, "Encerrar" numa delas e "Encerrar as
// outras sessões". A segunda sessão nasce de verdade: um segundo contexto do navegador entra com o mesmo e-mail e
// senha (cookie próprio, IP e navegador próprios), e o teste a derruba pela tela da primeira.

const IPHONE_USER_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const ANDROID_USER_AGENT =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";

let pool: Pool;
let db: Db;
let nextOtherIp = 1;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

// Um aparelho a mais da mesma pessoa: contexto novo, IP de documentação (RFC 5737) e navegador conhecidos, e o
// login pela tela. Devolve a página já no Início.
async function openOtherDevice(
  browser: Browser,
  email: string,
  userAgent: string,
): Promise<{ page: Page; ip: string }> {
  const ip = `203.0.113.${nextOtherIp++}`;
  const context = await browser.newContext({
    userAgent,
    extraHTTPHeaders: { "x-forwarded-for": ip },
  });
  const page = await context.newPage();
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  return { page, ip };
}

function sessionRow(page: Page, name: string | RegExp) {
  return page.getByRole("listitem").filter({ hasText: name });
}

async function openAccount(page: Page) {
  await page.goto("/conta");
  await expect(
    page.getByRole("heading", { name: "Sessões ativas" }),
  ).toBeVisible();
}

test("a lista mostra cada aparelho e Encerrar derruba só aquela sessão", async ({
  page,
  browser,
}) => {
  const email = await signUpAdmin(page, db, "Ana Teste");

  // Sozinha: só este aparelho, sem botão de encerrar as outras.
  await openAccount(page);
  await expect(page.getByText("Este aparelho", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Só este aparelho está conectado."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Encerrar as outras sessões" }),
  ).toHaveCount(0);

  const other = await openOtherDevice(browser, email, IPHONE_USER_AGENT);
  await openAccount(page);

  // O aparelho novo aparece com o navegador, o sistema e o IP que o servidor guardou; a atual não tem "Encerrar".
  const iphone = sessionRow(page, "Safari no iPhone");
  await expect(iphone).toHaveCount(1);
  await expect(iphone).toContainText(`IP ${other.ip}`);
  await expect(iphone).toContainText("Último acesso");
  await expect(page.getByText("Este aparelho", { exact: true })).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: /^Encerrar sessão de/ }),
  ).toHaveCount(1);

  // "Voltar" não encerra nada.
  await iphone
    .getByRole("button", { name: "Encerrar sessão de Safari no iPhone" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Encerrar esta sessão?" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Voltar" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(iphone).toHaveCount(1);
  expect(await countSessionsByEmail(db, email)).toBe(2);

  // Confirmar encerra: a linha some, o toast avisa e o outro aparelho perde o acesso.
  await iphone
    .getByRole("button", { name: "Encerrar sessão de Safari no iPhone" })
    .click();
  await dialog
    .getByRole("button", { name: "Encerrar sessão", exact: true })
    .click();
  await expect(text(page, "Sessão encerrada.")).toBeVisible();
  await expect(iphone).toHaveCount(0);
  await expect(
    page.getByText("Só este aparelho está conectado."),
  ).toBeVisible();
  expect(await countSessionsByEmail(db, email)).toBe(1);

  await other.page.goto("/");
  await expect(other.page).toHaveURL(/\/entrar$/);
  // Este aparelho segue conectado.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Sessões ativas" }),
  ).toBeVisible();
  await other.page.context().close();
});

test("Encerrar as outras sessões deixa só este aparelho", async ({
  page,
  browser,
}) => {
  const email = await signUpAdmin(page, db, "Bruno Teste");
  const phone = await openOtherDevice(browser, email, IPHONE_USER_AGENT);
  const android = await openOtherDevice(browser, email, ANDROID_USER_AGENT);

  await openAccount(page);
  await expect(page.getByText("3 sessões")).toBeVisible();
  expect(await countSessionsByEmail(db, email)).toBe(3);

  await page
    .getByRole("button", { name: "Encerrar as outras sessões" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Encerrar as outras sessões?" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Encerrar sessões" }).click();

  await expect(text(page, "2 sessões encerradas.")).toBeVisible();
  await expect(
    page.getByText("Só este aparelho está conectado."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Encerrar as outras sessões" }),
  ).toHaveCount(0);
  expect(await countSessionsByEmail(db, email)).toBe(1);

  for (const device of [phone, android]) {
    await device.page.goto("/");
    await expect(device.page).toHaveURL(/\/entrar$/);
    await device.page.context().close();
  }
  // A sessão de quem encerrou continua valendo.
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Sessões ativas" }),
  ).toBeVisible();
});

test("uma pessoa só vê e encerra as próprias sessões", async ({
  page,
  browser,
}) => {
  // A Ana tem uma sessão; a Carla tem duas. A lista da Carla mostra as dela e o "Encerrar as outras" dela não
  // encosta na da Ana.
  const anaEmail = await signUpAdmin(page, db, "Ana Teste");
  const carlaContext = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": `203.0.113.${nextOtherIp++}` },
  });
  const carla = await carlaContext.newPage();
  const carlaEmail = await signUpAdmin(carla, db, "Carla Teste");
  const carlaSecond = await openOtherDevice(
    browser,
    carlaEmail,
    ANDROID_USER_AGENT,
  );

  await openAccount(carla);
  await expect(carla.getByText("2 sessões")).toBeVisible();
  await expect(sessionRow(carla, "Chrome no Android")).toHaveCount(1);

  await carla
    .getByRole("button", { name: "Encerrar as outras sessões" })
    .click();
  await carla
    .getByRole("dialog")
    .getByRole("button", { name: "Encerrar sessões" })
    .click();
  await expect(text(carla, "Sessão encerrada.")).toBeVisible();

  expect(await countSessionsByEmail(db, carlaEmail)).toBe(1);
  expect(await countSessionsByEmail(db, anaEmail)).toBe(1);
  await carlaSecond.page.context().close();
  await carlaContext.close();

  // A Ana continua conectada e vê só a sessão dela.
  await openAccount(page);
  await expect(
    page.getByText("Só este aparelho está conectado."),
  ).toBeVisible();
});
