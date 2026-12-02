import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { createTestDb, type TestDb } from "../../../../../../test/db";
import { insertUser } from "../../../../../../test/fixtures";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  requestHeaders: { current: new Headers() },
  database: { current: undefined as unknown },
  touched: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({
  headers: async () => mocks.requestHeaders.current,
}));
vi.mock("@/db", () => ({
  get db() {
    mocks.touched();
    return mocks.database.current;
  },
}));

import { avatarSvg } from "@/lib/avatar";
import { AVATAR_ART_SEEDS } from "@/lib/avatarUrl";
import * as routeModule from "./route";

const { GET } = routeModule;

const URL_BASE = "http://closery.local/api/avatar/v1";
const SESSION_USER = {
  id: "11111111111111111111111111111111",
  name: "Ana Teste",
  email: "ana@example.test",
  role: "admin",
  sectorId: null,
  deactivatedAt: null,
};

function call(seed: string) {
  return GET(new Request(`${URL_BASE}/${encodeURIComponent(seed)}`), {
    params: Promise.resolve({ seed }),
  } as unknown as Parameters<typeof GET>[1]);
}

describe("GET /api/avatar/v1/[seed]", () => {
  let client: PGlite;
  let db: TestDb;
  let carlaId: string;

  beforeAll(async () => {
    ({ client, db } = await createTestDb());
    mocks.database.current = db;
    ({ id: carlaId } = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Carla Teste",
    }));
  });
  afterAll(async () => {
    await client.close();
  });
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.touched.mockReset();
    mocks.requestHeaders.current = new Headers({
      cookie: "better-auth.session_token=valido",
    });
    mocks.getSession.mockResolvedValue({ user: SESSION_USER });
  });

  it("exporta só o GET", () => {
    expect(Object.keys(routeModule)).toEqual(["GET"]);
  });

  it("200 com sessão: o SVG do usuário, o tipo e o cache imutável privado", async () => {
    const response = await call(carlaId);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "image/svg+xml; charset=utf-8",
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=31536000, immutable",
    );
    const body = await response.text();
    expect(body.startsWith("<svg")).toBe(true);
    expect(body).toBe(avatarSvg(carlaId));
  });

  it("200 para a semente fixa de arte, sem consultar o banco", async () => {
    const response = await call("vazio-lilac");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(avatarSvg("vazio-lilac"));
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it.each([
    "vazio-lilac",
    "vazio-itens",
    "vazio-turnos",
  ])("200 para a arte %s, sem consultar o banco e com o cache imutável", async (seed) => {
    const response = await call(seed);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=31536000, immutable",
    );
    expect(await response.text()).toBe(avatarSvg(seed));
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("cada arte de vazio tem a sua figura (as três respostas são diferentes)", async () => {
    const bodies = await Promise.all(
      AVATAR_ART_SEEDS.map(async (seed) => (await call(seed)).text()),
    );
    expect(new Set(bodies).size).toBe(AVATAR_ART_SEEDS.length);
  });

  it.each([
    "vazio-outro",
    "Vazio-Itens",
    "vazio-itens-",
  ])("404 para %s: parecido com uma arte, mas fora da lista", async (seed) => {
    const response = await call(seed);
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("401 sem cookie: sem Location, sem cache e sem tocar o banco", async () => {
    mocks.requestHeaders.current = new Headers();
    mocks.getSession.mockResolvedValue(null);
    const response = await call(carlaId);
    expect(response.status).toBe(401);
    expect(response.headers.get("Location")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Content-Type") ?? "").not.toContain("svg");
    expect(await response.text()).toBe("");
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("401 com cookie inválido (o Better Auth não reconhece a sessão)", async () => {
    mocks.requestHeaders.current = new Headers({
      cookie: "better-auth.session_token=lixo.assinatura-errada",
    });
    mocks.getSession.mockResolvedValue(null);
    const response = await call(carlaId);
    expect(response.status).toBe(401);
    expect(response.headers.get("Location")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.getSession).toHaveBeenCalledTimes(1);
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("401 para usuário desativado (o toAuthz recusa) e antes de validar a semente", async () => {
    mocks.getSession.mockResolvedValue({
      user: { ...SESSION_USER, deactivatedAt: new Date() },
    });
    expect((await call(carlaId)).status).toBe(401);
    expect((await call("../etc")).status).toBe(401);
  });

  it.each([
    ["com espaço", "a b"],
    ["com acento", "ação"],
    ["com barra de volta", "a..b/c"],
    ["com ponto", "a.b"],
    ["com 65 caracteres", "x".repeat(65)],
  ])("400 para semente %s, sem tocar o banco", async (_name, seed) => {
    const response = await call(seed);
    expect(response.status).toBe(400);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("400 para semente vazia", async () => {
    expect((await call("")).status).toBe(400);
  });

  it("404 para semente válida que não é usuário nem arte (o cache de SVG não cresce)", async () => {
    const response = await call("ninguem-por-aqui");
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("aceita a semente com 64 caracteres (limite) e responde 404 se não existe", async () => {
    expect((await call("x".repeat(64))).status).toBe(404);
  });

  it("usuário desativado ainda tem avatar (aparece no histórico antigo)", async () => {
    const { id } = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Diego Teste",
      deactivatedAt: new Date(),
    });
    expect((await call(id)).status).toBe(200);
  });
});
