import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import { DEMO_RESET_PATH } from "@/features/demo/constants";
import { stripComments } from "../../../../../test/actionGuards";

const SECRET = "segredo-do-cron-9a8b7c6d5e4f";
const DB_SENTINEL = { sentinel: "banco" };

const mocks = vi.hoisted(() => ({
  resetDemoWorld: vi.fn(),
  touchedDb: vi.fn(),
  connection: vi.fn(),
}));

// `connection()` só existe dentro de uma requisição do Next.
vi.mock("next/server", () => ({
  connection: async () => {
    mocks.connection();
  },
}));
vi.mock("@/db", () => ({
  get db() {
    mocks.touchedDb();
    return DB_SENTINEL;
  },
}));
vi.mock("@/features/demo/world/reset", () => ({
  resetDemoWorld: mocks.resetDemoWorld,
}));

import { GET } from "./route";

let consoleError: MockInstance;

beforeEach(() => {
  mocks.resetDemoWorld.mockReset();
  mocks.resetDemoWorld.mockResolvedValue(undefined);
  mocks.touchedDb.mockReset();
  mocks.connection.mockReset();
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function call(authorization?: string | null): Promise<Response> {
  return GET(
    new Request(`http://localhost:3000${DEMO_RESET_PATH}`, {
      headers:
        authorization === undefined || authorization === null
          ? {}
          : { authorization },
    }),
  );
}

function demoOn(options: { secret?: string | undefined } = {}): void {
  vi.stubEnv("CLOSERY_DEMO", "1");
  vi.stubEnv("CRON_SECRET", "secret" in options ? options.secret : SECRET);
}

async function snapshot(response: Response) {
  return {
    status: response.status,
    body: await response.text(),
    headers: [...response.headers.entries()].sort(),
  };
}

describe("o caminho da rota", () => {
  it("é o da constante DEMO_RESET_PATH, e o arquivo mora nele", () => {
    expect(DEMO_RESET_PATH).toBe("/api/demo/reset");
    expect(() =>
      readFileSync(
        join(process.cwd(), "src", "app", "api", "demo", "reset", "route.ts"),
        "utf8",
      ),
    ).not.toThrow();
  });
});

describe("sem CLOSERY_DEMO=1 a rota não existe", () => {
  it.each([
    ["ausente", undefined],
    ["0", "0"],
    ["vazia", ""],
    ["true", "true"],
    [" 1", " 1"],
  ])("CLOSERY_DEMO %s: 404 de corpo vazio, mesmo com o segredo certo, sem reset e sem tocar no banco", async (_label, value) => {
    vi.stubEnv("CLOSERY_DEMO", value);
    vi.stubEnv("CRON_SECRET", SECRET);

    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
    expect(mocks.resetDemoWorld).not.toHaveBeenCalled();
    expect(mocks.touchedDb).not.toHaveBeenCalled();
  });

  it("a resposta é a mesma com o segredo certo, errado ou sem cabeçalho (nenhuma pista de que a rota existe)", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);

    const right = await snapshot(await call(`Bearer ${SECRET}`));
    const wrong = await snapshot(await call("Bearer errado"));
    const none = await snapshot(await call());

    expect(right.status).toBe(404);
    expect(wrong).toEqual(right);
    expect(none).toEqual(right);
  });

  it("nem o CRON_SECRET é lido: sem segredo configurado ainda é 404 (não 503)", async () => {
    vi.stubEnv("CRON_SECRET", undefined);

    expect((await call(`Bearer ${SECRET}`)).status).toBe(404);
  });

  it("a variável é lida a cada chamada: ligada responde, desligada na mesma instância volta a ser 404", async () => {
    demoOn();
    expect((await call(`Bearer ${SECRET}`)).status).toBe(200);

    vi.stubEnv("CLOSERY_DEMO", "0");

    expect((await call(`Bearer ${SECRET}`)).status).toBe(404);
    expect(mocks.resetDemoWorld).toHaveBeenCalledTimes(1);
  });
});

describe("com CLOSERY_DEMO=1 e sem segredo configurado a rota recusa sempre (503)", () => {
  it.each([
    ["ausente", undefined],
    ["vazio", ""],
    ["só espaços", "   "],
  ])("CRON_SECRET %s: 503 até para o cabeçalho que parece certo", async (_label, secret) => {
    demoOn({ secret });

    for (const authorization of ["Bearer ", "Bearer", "Bearer    ", null]) {
      const response = await call(authorization);
      expect(response.status).toBe(503);
      expect(await response.text()).toBe("");
    }
    expect(mocks.resetDemoWorld).not.toHaveBeenCalled();
    expect(mocks.touchedDb).not.toHaveBeenCalled();
  });
});

describe("com CLOSERY_DEMO=1 e segredo configurado: só o Bearer certo passa", () => {
  it.each([
    ["sem cabeçalho", null],
    ["cabeçalho vazio", ""],
    ["segredo errado", "Bearer segredo-errado"],
    ["o segredo sem o esquema Bearer", SECRET],
    ["esquema em minúsculas", `bearer ${SECRET}`],
    ["outro esquema", `Basic ${SECRET}`],
    ["segredo cortado", `Bearer ${SECRET.slice(0, -1)}`],
    ["segredo com sobra", `Bearer ${SECRET}x`],
    ["só o esquema", "Bearer "],
  ])("%s: 401 de corpo vazio, sem reset e sem tocar no banco", async (_label, authorization) => {
    demoOn();

    const response = await call(authorization);

    expect(response.status).toBe(401);
    expect(await response.text()).toBe("");
    expect(mocks.resetDemoWorld).not.toHaveBeenCalled();
    expect(mocks.touchedDb).not.toHaveBeenCalled();
  });

  it("o segredo certo roda o reset UMA vez, com o banco e a data de agora, e responde só { ok: true }", async () => {
    demoOn();
    const before = Date.now();

    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mocks.resetDemoWorld).toHaveBeenCalledTimes(1);
    const [db, now] = mocks.resetDemoWorld.mock.calls[0] ?? [];
    expect(db).toBe(DB_SENTINEL);
    expect(now).toBeInstanceOf(Date);
    expect((now as Date).getTime()).toBeGreaterThanOrEqual(before);
  });

  it("a resposta de sucesso não vaza nada do mundo, do banco nem do segredo, e não é cacheada", async () => {
    demoOn();
    mocks.resetDemoWorld.mockResolvedValue({ users: 12, secret: SECRET });

    const response = await call(`Bearer ${SECRET}`);

    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const text = await response.text();
    expect(text).toBe('{"ok":true}');
    expect(text).not.toContain(SECRET);
  });

  it("o segredo é lido a cada chamada (rotacionar vale na hora)", async () => {
    demoOn({ secret: "primeiro-segredo-123456" });
    expect((await call("Bearer primeiro-segredo-123456")).status).toBe(200);

    vi.stubEnv("CRON_SECRET", "segundo-segredo-654321");

    expect((await call("Bearer primeiro-segredo-123456")).status).toBe(401);
    expect((await call("Bearer segundo-segredo-654321")).status).toBe(200);
  });
});

describe("falha no reset", () => {
  it("erro interno: 500 de corpo vazio, sem texto do erro nem segredo, registrado só por logServerError", async () => {
    demoOn();
    mocks.resetDemoWorld.mockRejectedValue(
      Object.assign(new Error(`Failed query: delete from "user" ${SECRET}`), {
        code: "23503",
      }),
    );

    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(500);
    expect(await response.text()).toBe("");
    expect(consoleError).toHaveBeenCalledTimes(1);
    const line = String(consoleError.mock.calls[0]?.[0]);
    expect(JSON.parse(line)).toMatchObject({
      level: "error",
      context: "demo-reset",
      code: "23503",
    });
    expect(line).not.toContain(SECRET);
    expect(line).not.toContain("Failed query");
  });

  it("o reset que falha não impede a chamada seguinte", async () => {
    demoOn();
    mocks.resetDemoWorld.mockRejectedValueOnce(new Error("falhou"));

    expect((await call(`Bearer ${SECRET}`)).status).toBe(500);
    expect((await call(`Bearer ${SECRET}`)).status).toBe(200);
  });
});

describe("a rota é dinâmica, nunca pré-renderizada (Cache Components)", () => {
  it("connection() é chamado em toda requisição, também na que termina em 404", async () => {
    await call();
    demoOn();
    await call();
    await call(`Bearer ${SECRET}`);

    expect(mocks.connection).toHaveBeenCalledTimes(3);
  });

  const source = stripComments(
    readFileSync(
      join(process.cwd(), "src", "app", "api", "demo", "reset", "route.ts"),
      "utf8",
    ),
  );

  it("as duas primeiras instruções do GET são `await connection()` e a recusa 404 fora do modo demo", () => {
    const start = source.indexOf("export async function GET");
    const body = source.slice(
      source.indexOf("{", source.indexOf("):", start)) + 1,
    );
    expect(body.trimStart()).toMatch(
      /^await connection\(\);\s*if \(!isDemoMode\(\)\) return empty\(404\);/,
    );
  });

  it("só exporta o GET, sem diretiva de cache nem configuração de segmento que a tornaria estática", () => {
    expect(source.match(/^export\s/gm)).toHaveLength(1);
    expect(source).toMatch(/^export async function GET\b/m);
    expect(source).not.toMatch(/["']use cache/);
    expect(source).not.toMatch(
      /export\s+const\s+(dynamic|revalidate|runtime|fetchCache)\b/,
    );
  });

  it("a recusa do modo demo vem antes de qualquer leitura de ambiente, cabeçalho, banco ou reset", () => {
    const notDemo = source.indexOf("if (!isDemoMode())");
    expect(notDemo).toBeGreaterThan(-1);
    for (const later of [
      "process.env",
      "request.headers",
      "resetDemoWorld(",
      "db,",
    ]) {
      expect(source.indexOf(later), later).toBeGreaterThan(notDemo);
    }
  });
});
