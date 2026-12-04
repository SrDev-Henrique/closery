import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { rateLimit } from "@/db/schema/auth";

import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import {
  clientBucketOf,
  takeVisitorLoginSlot,
  VISITOR_LOGIN_MAX_ATTEMPTS,
  VISITOR_LOGIN_WINDOW_MS,
  visitorRateLimitKey,
} from "./visitorRateLimit";

const T0 = 1_800_000_000_000;

let client: PGlite;
let db: TestDb;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
});

async function attempts(bucket: string, times: number, nowMs: number) {
  const results: boolean[] = [];
  for (let index = 0; index < times; index += 1) {
    results.push(await takeVisitorLoginSlot(db, bucket, nowMs));
  }
  return results;
}

describe("clientBucketOf", () => {
  it("um IP só vira o balde dele (v4 e v6, em minúsculas)", () => {
    expect(clientBucketOf("203.0.113.7")).toBe("203.0.113.7");
    expect(clientBucketOf(" 2001:DB8::1 ")).toBe("2001:db8::1");
  });

  it.each([
    ["ausente", null],
    ["vazio", ""],
    ["vários IPs (só fora da Vercel)", "203.0.113.7, 10.0.0.1"],
    ["lixo", "<script>alert(1)</script>"],
    ["texto", "unknown"],
    ["longo demais", "1".repeat(80)],
  ])("%s cai no balde compartilhado", (_label, value) => {
    expect(clientBucketOf(value)).toBe("sem-ip");
  });
});

describe("takeVisitorLoginSlot", () => {
  it("o contrato: 10 tentativas por minuto", () => {
    expect(VISITOR_LOGIN_MAX_ATTEMPTS).toBe(10);
    expect(VISITOR_LOGIN_WINDOW_MS).toBe(60_000);
  });

  it("as 10 primeiras passam e a 11ª não", async () => {
    const results = await attempts("203.0.113.7", 11, T0);

    expect(results.slice(0, 10).every(Boolean)).toBe(true);
    expect(results[10]).toBe(false);
  });

  it("tentativa recusada também conta, mas não estende a janela", async () => {
    await attempts("203.0.113.7", 14, T0);

    const [row] = await db.select().from(rateLimit);
    expect(row).toMatchObject({
      key: visitorRateLimitKey("203.0.113.7"),
      count: 14,
      lastRequest: T0,
    });
    // Passada a janela (contada do início, não da última tentativa), volta a valer.
    expect(
      await takeVisitorLoginSlot(
        db,
        "203.0.113.7",
        T0 + VISITOR_LOGIN_WINDOW_MS,
      ),
    ).toBe(true);
  });

  it("dentro da janela segue bloqueado; ao fim dela o contador volta a 1", async () => {
    await attempts("203.0.113.7", 11, T0);

    expect(
      await takeVisitorLoginSlot(
        db,
        "203.0.113.7",
        T0 + VISITOR_LOGIN_WINDOW_MS - 1,
      ),
    ).toBe(false);

    expect(
      await takeVisitorLoginSlot(
        db,
        "203.0.113.7",
        T0 + VISITOR_LOGIN_WINDOW_MS,
      ),
    ).toBe(true);
    const [row] = await db.select().from(rateLimit);
    expect(row).toMatchObject({
      count: 1,
      lastRequest: T0 + VISITOR_LOGIN_WINDOW_MS,
    });
  });

  it("a janela nova também aceita 10 e recusa a 11ª", async () => {
    await attempts("203.0.113.7", 11, T0);
    const later = T0 + VISITOR_LOGIN_WINDOW_MS + 5;

    const results = await attempts("203.0.113.7", 11, later);

    expect(results.slice(0, 10).every(Boolean)).toBe(true);
    expect(results[10]).toBe(false);
  });

  it("cada IP tem o seu balde: um estourado não bloqueia o outro", async () => {
    await attempts("203.0.113.7", 11, T0);

    expect(await takeVisitorLoginSlot(db, "203.0.113.8", T0)).toBe(true);
    const rows = await db.select().from(rateLimit);
    expect(rows.map((row) => row.key).sort()).toEqual([
      "demo-visitor|203.0.113.7",
      "demo-visitor|203.0.113.8",
    ]);
  });

  it("a chave não colide com a do Better Auth (`<ip>|<caminho>`)", async () => {
    await db.insert(rateLimit).values({
      id: "ba-1",
      key: "203.0.113.7|/sign-in/email",
      count: 30,
      lastRequest: T0,
    });

    expect(await takeVisitorLoginSlot(db, "203.0.113.7", T0)).toBe(true);
    const [better] = await db
      .select()
      .from(rateLimit)
      .where(eq(rateLimit.id, "ba-1"));
    expect(better).toMatchObject({ count: 30 });
  });

  it("uma linha por balde, nunca duplicada (o upsert é um comando só)", async () => {
    await attempts("203.0.113.7", 5, T0);
    await attempts("203.0.113.7", 5, T0 + 1);

    expect(await db.select().from(rateLimit)).toHaveLength(1);
  });
});
