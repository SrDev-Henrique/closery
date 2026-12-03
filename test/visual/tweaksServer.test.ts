import { request as httpRequest, type OutgoingHttpHeaders } from "node:http";
import { createConnection } from "node:net";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  FORBIDDEN_PORTS,
  VISUAL_DB_URL,
} from "../../scripts/visual/config.mjs";
import {
  openTweaksDb,
  type RunningTweaks,
  startTweaksServer,
  type TweaksDeps,
} from "../../scripts/visual/tweaks-server";

// O encaixe do processo local (tweaks-server.ts): a guarda do banco antes de qualquer conexão, a porta, e o contrato
// por um socket de verdade (porta efêmera, só 127.0.0.1, com o seedState e o banco trocados por falsos).

const TOKEN = "0123456789abcdef0123456789abcdef";
const APP_ORIGIN = "http://localhost:3202";
const NOW = new Date("2026-11-27T21:00:00.000Z");

function fakes() {
  const pool = { end: vi.fn(async () => {}), on: vi.fn() };
  const database = { fake: "db" };
  const seedState = vi.fn(async (_db: unknown, name: string) => ({
    state: name,
    sectorId: "setor-1",
    handover: "passagem-1",
    request: "solicitacao-1",
  }));
  const writeState = vi.fn();
  const deps = {
    createPool: vi.fn(() => pool as unknown as Pool),
    createDb: vi.fn(() => database as never),
    seedState: seedState as unknown as TweaksDeps["seedState"],
    now: () => NOW,
    writeState,
  } satisfies TweaksDeps;
  return { pool, database, seedState, writeState, deps };
}

type Raw = { status: number; headers: Record<string, unknown>; text: string };

function raw(
  port: number,
  options: {
    method?: string;
    path: string;
    headers?: OutgoingHttpHeaders;
    body?: string;
  },
): Promise<Raw> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      {
        host: "127.0.0.1",
        port,
        method: options.method ?? "GET",
        path: options.path,
        headers: options.headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            text: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("error", reject);
    if (options.body !== undefined) req.write(options.body);
    req.end();
  });
}

const auth = { "x-tweaks-token": TOKEN };

describe("o arranque só abre o banco visual", () => {
  it.each([
    ["host remoto", "postgres://dono:segredo-de-teste@db.exemplo.com:5432/app"],
    [
      "o Neon",
      "postgres://dono:segredo-de-teste@ep-exemplo-123.sa-east-1.aws.neon.tech/neondb?sslmode=require",
    ],
    ["a porta 5432", "postgres://postgres:postgres@127.0.0.1:5432/postgres"],
    [
      "localhost em vez de 127.0.0.1",
      "postgres://postgres:postgres@localhost:54332/postgres",
    ],
    [
      "a porta do dono",
      "postgres://postgres:postgres@127.0.0.1:54331/postgres",
    ],
    ["a porta do E2E", "postgres://postgres:postgres@127.0.0.1:54329/postgres"],
    ["sem porta", "postgres://postgres:postgres@127.0.0.1/postgres"],
    ["outro protocolo", "mysql://root@127.0.0.1:54332/x"],
    [
      "uma query que troca o host e a porta",
      "postgres://postgres:postgres@127.0.0.1:54332/postgres?host=ep-exemplo.neon.tech&port=5432",
    ],
    ["uma URL que não é URL", "não é url"],
  ])("recusa %s sem criar o pool, sem escutar e sem mostrar a senha", async (_name, dbUrl) => {
    const { deps, seedState } = fakes();
    const attempt = startTweaksServer({
      dbUrl,
      token: TOKEN,
      port: 0,
      deps,
    });
    await expect(attempt).rejects.toThrow("banco visual recusado");
    await attempt.catch((error: Error) => {
      expect(error.message).not.toContain("segredo-de-teste");
    });
    expect(deps.createPool).not.toHaveBeenCalled();
    expect(deps.createDb).not.toHaveBeenCalled();
    expect(seedState).not.toHaveBeenCalled();
  });

  it("openTweaksDb confere a URL antes de criar o pool", () => {
    const { deps, pool, database } = fakes();
    expect(() =>
      openTweaksDb("postgres://dono:x@db.exemplo.com:5432/app", deps),
    ).toThrow("banco visual recusado");
    expect(deps.createPool).not.toHaveBeenCalled();
    const opened = openTweaksDb(VISUAL_DB_URL, deps);
    expect(deps.createPool).toHaveBeenCalledExactlyOnceWith(VISUAL_DB_URL);
    expect(opened.db).toBe(database);
    expect(opened.pool).toBe(pool);
  });

  it.each(
    FORBIDDEN_PORTS,
  )("recusa a porta %i (de outro processo) antes de tocar no banco", async (port) => {
    const { deps } = fakes();
    await expect(
      startTweaksServer({ token: TOKEN, port, deps }),
    ).rejects.toThrow("porta recusada");
    expect(deps.createPool).not.toHaveBeenCalled();
  });
});

describe("o servidor, pelo socket", () => {
  let running: RunningTweaks;
  const state = fakes();

  beforeAll(async () => {
    running = await startTweaksServer({
      token: TOKEN,
      port: 0,
      deps: state.deps,
    });
  });

  afterAll(async () => {
    await running.close();
  });

  it("escuta só em 127.0.0.1", () => {
    expect(running.host).toBe("127.0.0.1");
    expect(running.port).toBeGreaterThan(0);
    expect(FORBIDDEN_PORTS).not.toContain(running.port);
  });

  it("o manifesto responde com o token e é 401 sem ele", async () => {
    const ok = await raw(running.port, { path: "/manifest", headers: auth });
    expect(ok.status).toBe(200);
    const { groups } = JSON.parse(ok.text) as { groups: { id: string }[] };
    expect(groups.map((group) => group.id)).toContain("inicio");
    expect(groups.map((group) => group.id)).toContain("publicas");
    const denied = await raw(running.port, { path: "/manifest" });
    expect(denied.status).toBe(401);
  });

  it("recusa o Host de fora e a origem de fora, sem tocar no banco", async () => {
    const before = state.seedState.mock.calls.length;
    const host = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: { ...auth, Host: "evil.example" },
      body: '{"seed":"inicio:admin"}',
    });
    expect(host.status).toBe(403);
    const origin = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: { ...auth, Origin: "http://evil.example" },
      body: '{"seed":"inicio:admin"}',
    });
    expect(origin.status).toBe(403);
    expect(state.seedState.mock.calls).toHaveLength(before);
  });

  it("o preflight e a origem do app voltam com o CORS", async () => {
    const preflight = await raw(running.port, {
      method: "OPTIONS",
      path: "/apply",
      headers: {
        Origin: APP_ORIGIN,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "x-tweaks-token,content-type",
      },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers["access-control-allow-origin"]).toBe(APP_ORIGIN);
    const manifest = await raw(running.port, {
      path: "/manifest",
      headers: { ...auth, Origin: APP_ORIGIN },
    });
    expect(manifest.headers["access-control-allow-origin"]).toBe(APP_ORIGIN);
  });

  it("aplica um estado: seedState com o setor e o relógio visual, o state.json gravado, e o caminho resolvido", async () => {
    const result = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: { ...auth, "Content-Type": "application/json" },
      body: '{"seed":"passagem-de-turno:resumo-aguardando","sector":"Carga"}',
    });
    expect(result.status).toBe(200);
    expect(JSON.parse(result.text)).toEqual({
      ok: true,
      path: "/passagens/passagem-1",
    });
    expect(state.seedState).toHaveBeenLastCalledWith(
      state.database,
      "passagem-de-turno:resumo-aguardando",
      { sector: "Carga", now: NOW },
    );
    expect(state.writeState).toHaveBeenLastCalledWith(
      expect.objectContaining({ state: "passagem-de-turno:resumo-aguardando" }),
    );
  });

  it("um state.json que não grava não derruba o pedido", async () => {
    state.writeState.mockImplementationOnce(() => {
      throw new Error("disco cheio");
    });
    const result = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: auth,
      body: '{"seed":"inicio:admin"}',
    });
    expect(result.status).toBe(200);
  });

  it("um estado desconhecido é 400 e o seedState não roda", async () => {
    const before = state.seedState.mock.calls.length;
    const result = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: auth,
      body: '{"seed":"inicio:nao-existe"}',
    });
    expect(result.status).toBe(400);
    expect(JSON.parse(result.text)).toEqual({
      ok: false,
      error: "Estado desconhecido.",
    });
    expect(state.seedState.mock.calls).toHaveLength(before);
  });

  it("um corpo acima de 1 KB é recusado sem aplicar nada", async () => {
    const before = state.seedState.mock.calls.length;
    const body = `{"seed":"inicio:admin"${" ".repeat(2048)}}`;
    const result = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: auth,
      body,
    });
    expect(result.status).toBe(413);
    expect(state.seedState.mock.calls).toHaveLength(before);
  });

  it("dois pedidos seguidos entram em fila: o seedState nunca roda em paralelo", async () => {
    let running_ = 0;
    let max = 0;
    state.seedState.mockImplementation(async (_db, name) => {
      running_ += 1;
      max = Math.max(max, running_);
      await new Promise((resolve) => setTimeout(resolve, 30));
      running_ -= 1;
      return {
        state: name,
        sectorId: "setor-1",
        handover: "passagem-1",
        request: "solicitacao-1",
      };
    });
    const results = await Promise.all(
      ["inicio:admin", "inicio:primeiro", "dashboard:vazio-admin-escuro"].map(
        (seed) =>
          raw(running.port, {
            method: "POST",
            path: "/apply",
            headers: auth,
            body: JSON.stringify({ seed }),
          }),
      ),
    );
    expect(results.map((result) => result.status)).toEqual([200, 200, 200]);
    expect(max).toBe(1);
  });

  it("uma falha do banco chega como mensagem curta, sem SQL", async () => {
    state.seedState.mockRejectedValueOnce(
      new Error('Failed query: select "id" from "sector"\nparams: x'),
    );
    const result = await raw(running.port, {
      method: "POST",
      path: "/apply",
      headers: auth,
      body: '{"seed":"inicio:admin"}',
    });
    expect(result.status).toBe(500);
    expect(result.text).not.toMatch(/select|params|Failed query/i);
  });
});

describe("o ciclo de vida", () => {
  it("fecha a porta e o pool ao parar", async () => {
    const { deps, pool } = fakes();
    const running = await startTweaksServer({ token: TOKEN, port: 0, deps });
    await running.close();
    expect(pool.end).toHaveBeenCalledTimes(1);
    await expect(
      new Promise((resolve, reject) => {
        const socket = createConnection({
          host: "127.0.0.1",
          port: running.port,
        });
        socket.once("connect", () => {
          socket.destroy();
          resolve("aberta");
        });
        socket.once("error", reject);
      }),
    ).rejects.toThrow();
  });

  it("numa porta ocupada, diz qual e fecha o pool que abriu", async () => {
    const first = fakes();
    const running = await startTweaksServer({
      token: TOKEN,
      port: 0,
      deps: first.deps,
    });
    try {
      const second = fakes();
      await expect(
        startTweaksServer({
          token: TOKEN,
          port: running.port,
          deps: second.deps,
        }),
      ).rejects.toThrow(`a porta ${running.port} já está ocupada`);
      expect(second.pool.end).toHaveBeenCalledTimes(1);
    } finally {
      await running.close();
    }
  });
});
