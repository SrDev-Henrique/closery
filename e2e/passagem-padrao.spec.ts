import { expect, type Locator } from "@playwright/test";
import { asc, eq } from "drizzle-orm";
import type { Pool } from "pg";

import { handoverItem } from "@/db/schema";
import type { Db } from "@/db/types";

import { handoverOf, insertItem, openE2eDb } from "./db";
import { seedSector, signUpOperator, test } from "./helpers";

// PT-D15 (spec §9 e §13; roteiro §4.4): a regra de ouro medida. A "passagem padrão" é a que um operador faz todo turno: três
// itens com valor, duas observações, uma ocorrência e a entrega. O teste conta as ações (cliques, teclas e campos preenchidos) e o
// tempo, e grava os dois num anexo do teste, no console ("PT-D15 {...}") e na anotação do relatório.
//
// O MESMO ARQUIVO roda na `main` (antes) e na branch (depois): só usa helpers e rótulos que existem nos dois lados (`./db`,
// `./helpers`, "Quantidade de …", "Adicionar observação em …", "Observação de …", "Ocorrências do turno", "Entregar turno") e o
// Enter para confirmar a observação (na `main` o Enter salva; na branch, o Enter e o ✓ são o mesmo gesto). O número de ações da
// branch NÃO pode ser maior que o da `main`; o tempo, nesta máquina, só informa (oscila demais para comparar duas rodadas).
// Para rodar na `main`, veja a nota no fim da Task 20 do plano.
// Medido na `main` (012e5e8) em 2026-12-01: 11 ações a 1440. A passagem refeita não pode passar disso (spec §13).
const MAIN_ACTIONS = 11;

let pool: Pool;
let db: Db;

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

const HANDOVER_PATH = /\/passagens\/[0-9a-f-]{36}$/;

// Cada gesto da pessoa passa por aqui: o contador soma depois que o gesto deu certo.
class ActionCounter {
  readonly log: string[] = [];

  get total(): number {
    return this.log.length;
  }

  async click(target: Locator, what: string): Promise<void> {
    await target.click();
    this.log.push(`clique · ${what}`);
  }

  async fill(target: Locator, value: string, what: string): Promise<void> {
    await target.fill(value);
    this.log.push(`campo · ${what}`);
  }

  async press(target: Locator, key: string, what: string): Promise<void> {
    await target.press(key);
    this.log.push(`tecla · ${key} · ${what}`);
  }
}

// As linhas de item como o banco as guarda. Local de propósito: o arquivo precisa rodar na `main`, que não tem o helper de `./db`.
async function itemLines(handoverId: string) {
  return db
    .select({
      itemId: handoverItem.itemId,
      quantity: handoverItem.quantity,
      note: handoverItem.note,
    })
    .from(handoverItem)
    .where(eq(handoverItem.handoverId, handoverId))
    .orderBy(asc(handoverItem.itemId));
}

test("PT-D15: a passagem padrão (3 itens com valor, 2 observações, uma ocorrência e a entrega) e o número de ações", async ({
  page,
}, testInfo) => {
  const world = await seedSector(db);
  const tape = await insertItem(db, {
    sectorId: world.sector.id,
    name: "Fita de arqueação",
    unit: "unidade",
    kind: "control",
  });
  await signUpOperator(page, db, world.sector.id, "Ana Teste");

  await page.goto(
    `/passagens/nova?turno=${world.shift.id}&data=${world.today}`,
  );
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "0",
  );

  const run = new ActionCounter();
  const startedAt = Date.now();

  // Os três itens com valor: duas contagens de controle e o estoque.
  await run.fill(
    page.getByLabel("Quantidade de Rede de proteção"),
    "3",
    "Rede de proteção = 3",
  );
  await run.fill(
    page.getByLabel("Quantidade de Fita de arqueação"),
    "1",
    "Fita de arqueação = 1",
  );
  await run.fill(
    page.getByLabel("Quantidade de Stretch"),
    "12",
    "Stretch = 12",
  );

  // As duas observações: abrir, digitar e confirmar com Enter.
  for (const [item, note] of [
    ["Rede de proteção", "Rasgada na ponta"],
    ["Stretch", "Conferir o rolo da doca"],
  ] as const) {
    await run.click(
      page.getByRole("button", { name: `Adicionar observação em ${item}` }),
      `abrir a observação de ${item}`,
    );
    const field = page.getByRole("textbox", {
      name: `Observação de ${item}`,
      exact: true,
    });
    await run.fill(field, note, `observação de ${item}`);
    await run.press(field, "Enter", `confirmar a observação de ${item}`);
  }

  // A ocorrência.
  await run.fill(
    page.getByLabel("Ocorrências do turno"),
    "Carga atrasada no portão 3",
    "ocorrências do turno",
  );

  // A entrega.
  await run.click(
    page.getByRole("button", { name: "Entregar turno" }),
    "Entregar turno",
  );
  await expect(page).toHaveURL(HANDOVER_PATH);
  const elapsedMs = Date.now() - startedAt;

  // Nada digitado se perdeu: o banco tem a entrega com tudo.
  const delivered = await handoverOf(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
  });
  expect(delivered?.status).toBe("delivered");
  expect(delivered?.occurrencesText).toBe("Carga atrasada no portão 3");
  const lines = await itemLines(delivered?.id ?? "");
  const lineOf = (itemId: string) =>
    lines.find((line) => line.itemId === itemId);
  expect(lineOf(world.net.id)).toMatchObject({
    quantity: 3,
    note: "Rasgada na ponta",
  });
  expect(lineOf(tape.id)).toMatchObject({ quantity: 1 });
  expect(lineOf(world.stretch.id)).toMatchObject({
    quantity: 12,
    note: "Conferir o rolo da doca",
  });

  // O resultado: no console (a saída do `list`), no anexo e na anotação do relatório.
  const result = { acoes: run.total, tempoMs: elapsedMs };
  console.log(`PT-D15 ${JSON.stringify(result)}`);
  testInfo.annotations.push({
    type: "PT-D15",
    description: `${run.total} ações em ${elapsedMs} ms`,
  });
  await testInfo.attach("passagem-padrao.json", {
    body: JSON.stringify({ ...result, passos: run.log }, null, 2),
    contentType: "application/json",
  });

  expect(run.total).toBeLessThanOrEqual(MAIN_ACTIONS);
});
