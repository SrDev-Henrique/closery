import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { user } from "@/db/schema/auth";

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

import { avatarArtSvg, initialsSvg } from "@/lib/avatar";
import { type AvatarCombo, faceKey } from "@/lib/avatarParts";
import { avatarSvgFromCombo } from "@/lib/avatarRender";
import { AVATAR_ART_SEEDS } from "@/lib/avatarUrl";
import * as routeModule from "./route";

const { GET } = routeModule;

const URL_BASE = "http://closery.local/api/avatar/v2";
const SESSION_USER = {
  id: "11111111111111111111111111111111",
  name: "Ana Teste",
  email: "ana@example.test",
  role: "admin",
  sectorId: null,
  deactivatedAt: null,
};

// A política que acompanha todo SVG da rota: sem script, sem recurso externo, sem moldura.
const SVG_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'";

const COMBO: AvatarCombo = {
  hair: 11,
  eyes: 3,
  brows: 8,
  nose: 2,
  lips: 20,
  beard: 0,
  glasses: 0,
  body: 6,
  bg: "ffd5dc",
};

function call(seed: string, headers: Record<string, string> = {}) {
  return GET(
    new Request(`${URL_BASE}/${encodeURIComponent(seed)}`, { headers }),
    { params: Promise.resolve({ seed }) } as unknown as Parameters<
      typeof GET
    >[1],
  );
}

describe("GET /api/avatar/v2/[seed]", () => {
  let client: PGlite;
  let db: TestDb;
  let carlaId: string;
  let brunoId: string;

  beforeAll(async () => {
    ({ client, db } = await createTestDb());
    mocks.database.current = db;
    ({ id: carlaId } = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Carla Teste",
    }));
    ({ id: brunoId } = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Bruno Teste",
      avatarFace: faceKey(COMBO),
      avatarBg: COMBO.bg,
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

  describe("pessoa sem avatar montado", () => {
    it("200 com o SVG de iniciais do nome, o tipo e a revalidação (sem cache imutável)", async () => {
      const response = await call(carlaId);
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe(
        "image/svg+xml; charset=utf-8",
      );
      expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
      expect(response.headers.get("Content-Security-Policy")).toBe(SVG_CSP);
      expect(response.headers.get("ETag")).toMatch(/^"[0-9a-f]{32}"$/);
      const body = await response.text();
      expect(body).toBe(initialsSvg("Carla Teste"));
      expect(body).toContain(">CT</text>");
    });

    it("as iniciais acompanham o nome: trocar o nome troca o desenho e o ETag", async () => {
      const { id } = await insertUser(db, {
        role: "admin",
        sectorId: null,
        name: "Diego Teste",
      });
      const before = await call(id);
      await db.update(user).set({ name: "Elisa Souza" }).where(eq(user.id, id));
      const after = await call(id);

      expect(await before.text()).toContain(">DT</text>");
      expect(await after.text()).toContain(">ES</text>");
      expect(after.headers.get("ETag")).not.toBe(before.headers.get("ETag"));
    });

    it("nome com caractere de controle (inválido em XML) sai nas iniciais do resto do nome, sem quebrar o SVG", async () => {
      const { id } = await insertUser(db, {
        role: "admin",
        sectorId: null,
        name: "Hugo Teste",
      });
      const body = await (await call(id)).text();

      expect(body).toBe(initialsSvg("Hugo Teste"));
      expect(body).toContain(">HT</text>");
    });

    it("avatar guardado fora do catálogo cai nas iniciais em vez de quebrar a imagem", async () => {
      // O CHECK do banco só confere o formato: 99 passa nele, mas não existe no catálogo.
      const { id } = await insertUser(db, {
        role: "admin",
        sectorId: null,
        name: "Fora Catalogo",
        avatarFace: "99-99-99-99-99-99-99-99",
        avatarBg: "ffffff",
      });
      const response = await call(id);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(initialsSvg("Fora Catalogo"));
    });
  });

  describe("pessoa com avatar montado", () => {
    it("200 com o SVG das partes escolhidas", async () => {
      const response = await call(brunoId);
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe(
        "image/svg+xml; charset=utf-8",
      );
      expect(response.headers.get("Cache-Control")).toBe("private, no-cache");
      expect(response.headers.get("Content-Security-Policy")).toBe(SVG_CSP);
      const body = await response.text();
      expect(body).toBe(avatarSvgFromCombo(COMBO));
      expect(body).not.toContain("</text>");
    });

    it("editar o avatar muda o desenho e o ETag na próxima chamada", async () => {
      const { id } = await insertUser(db, {
        role: "admin",
        sectorId: null,
        name: "Fabio Teste",
        avatarFace: faceKey(COMBO),
        avatarBg: "b6e3f4",
      });
      const before = await call(id);
      await db.update(user).set({ avatarBg: "c0aede" }).where(eq(user.id, id));
      const after = await call(id);

      expect(after.status).toBe(200);
      expect(await after.text()).toBe(
        avatarSvgFromCombo({ ...COMBO, bg: "c0aede" }),
      );
      expect(after.headers.get("ETag")).not.toBe(before.headers.get("ETag"));
    });

    it("remover o avatar volta para as iniciais", async () => {
      const { id } = await insertUser(db, {
        role: "admin",
        sectorId: null,
        name: "Gabi Teste",
        avatarFace: faceKey({ ...COMBO, hair: 12 }),
        avatarBg: "b6e3f4",
      });
      await db
        .update(user)
        .set({ avatarFace: null, avatarBg: null })
        .where(eq(user.id, id));

      expect(await (await call(id)).text()).toBe(initialsSvg("Gabi Teste"));
    });
  });

  describe("ETag e 304", () => {
    it("304 sem corpo quando o If-None-Match é o ETag atual, e o ETag volta na resposta", async () => {
      const first = await call(brunoId);
      const etag = first.headers.get("ETag");
      expect(etag).not.toBeNull();

      const second = await call(brunoId, { "If-None-Match": etag ?? "" });
      expect(second.status).toBe(304);
      expect(second.headers.get("ETag")).toBe(etag);
      expect(second.headers.get("Cache-Control")).toBe("private, no-cache");
      expect(second.headers.get("Content-Security-Policy")).toBeNull();
      expect(await second.text()).toBe("");
    });

    it.each([
      ["etag fraco", (etag: string) => `W/${etag}`],
      [
        "lista com o etag no meio",
        (etag: string) => `"outro", ${etag}, "mais"`,
      ],
      ["curinga", () => "*"],
    ])("304 com %s", async (_name, header) => {
      const etag = (await call(brunoId)).headers.get("ETag") ?? "";
      const response = await call(brunoId, { "If-None-Match": header(etag) });
      expect(response.status).toBe(304);
    });

    it("200 com um ETag que não é o atual (o avatar mudou desde a última vez)", async () => {
      const response = await call(brunoId, { "If-None-Match": '"antigo"' });
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(avatarSvgFromCombo(COMBO));
    });

    it("o ?v= da URL (versão do avatar) é ignorado: mesma resposta, mesmo ETag, e o 304 vale", async () => {
      const plain = await call(brunoId);
      const withVersion = await GET(
        new Request(`${URL_BASE}/${brunoId}?v=qualquer-coisa-23`),
        { params: Promise.resolve({ seed: brunoId }) } as unknown as Parameters<
          typeof GET
        >[1],
      );
      expect(withVersion.status).toBe(200);
      expect(withVersion.headers.get("ETag")).toBe(plain.headers.get("ETag"));
      expect(await withVersion.text()).toBe(avatarSvgFromCombo(COMBO));

      const conditional = await GET(
        new Request(`${URL_BASE}/${brunoId}?v=outra`, {
          headers: { "If-None-Match": plain.headers.get("ETag") ?? "" },
        }),
        { params: Promise.resolve({ seed: brunoId }) } as unknown as Parameters<
          typeof GET
        >[1],
      );
      expect(conditional.status).toBe(304);
    });

    it("sem sessão o If-None-Match não vira 304: continua 401", async () => {
      const etag = (await call(brunoId)).headers.get("ETag") ?? "";
      mocks.getSession.mockResolvedValue(null);
      expect((await call(brunoId, { "If-None-Match": etag })).status).toBe(401);
    });
  });

  describe("arte fixa dos vazios", () => {
    it.each(
      AVATAR_ART_SEEDS,
    )("200 para a arte %s: imutável, sem consultar o banco", async (seed) => {
      const response = await call(seed);
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toBe(
        "image/svg+xml; charset=utf-8",
      );
      expect(response.headers.get("Cache-Control")).toBe(
        "private, max-age=31536000, immutable",
      );
      expect(response.headers.get("Content-Security-Policy")).toBe(SVG_CSP);
      expect(response.headers.get("ETag")).toBeNull();
      expect(await response.text()).toBe(avatarArtSvg(seed));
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
  });

  describe("sem permissão e entrada inválida", () => {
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

    it("quem ainda não completou o perfil também vê os avatares (a tela de primeiro acesso mostra a equipe)", async () => {
      mocks.getSession.mockResolvedValue({
        user: { ...SESSION_USER, profileCompletedAt: null },
      });
      expect((await call(brunoId)).status).toBe(200);
    });

    it.each([
      ["com espaço", "a b"],
      ["com acento", "ação"],
      ["com barra de volta", "a..b/c"],
      ["com dois pontos seguidos", "a..b"],
      ["começando com ponto", ".a"],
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

    it("aceita o ponto no meio, como nos ids das pessoas da demo (demo-nome.sobrenome), e responde 404 se não existe", async () => {
      expect((await call("demo-nome.sobrenome")).status).toBe(404);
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
});
