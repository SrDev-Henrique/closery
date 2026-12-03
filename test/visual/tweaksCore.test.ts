import { describe, expect, it, vi } from "vitest";

import { REGISTRY } from "../../scripts/visual/tweaks.mjs";
import {
  buildManifest,
  createSerialQueue,
  createTweaksHandler,
  describeApplyError,
  hostsFor,
  isTokenValid,
  MAX_BODY_BYTES,
  parseApplyBody,
  resolveTweakPath,
  TOKEN_HEADER,
  TWEAKS_HOSTS,
  TWEAKS_ORIGINS,
  TweaksError,
  type TweaksRequest,
} from "../../scripts/visual/tweaksCore.mjs";

// O contrato do processo local dos Tweaks (tweaksCore.mjs): quem pode pedir (Host, origem, token), o que pode pedir
// (rota, método, corpo, semente) e o que volta (o caminho resolvido, a fila, as mensagens curtas). Sem porta, sem banco.

const TOKEN = "0123456789abcdef0123456789abcdef";
const OTHER_TOKEN = "fedcba9876543210fedcba9876543210";
const APP_ORIGIN = "http://localhost:3202";
const FILE = {
  sectorId: "setor-1",
  handover: "passagem-1",
  request: "solicitacao-1",
};

type Applier = (
  seed: string,
  sector: string | undefined,
) => Promise<Record<string, unknown>>;

function chunksOf(
  ...parts: (string | Uint8Array)[]
): AsyncIterable<Uint8Array> {
  return {
    async *[Symbol.asyncIterator]() {
      for (const part of parts) {
        yield typeof part === "string" ? new TextEncoder().encode(part) : part;
      }
    },
  };
}

function setup(
  options: {
    applyState?: Applier;
    hasSeed?: (seed: string) => boolean;
    log?: (message: string) => void;
  } = {},
) {
  const applyState = vi.fn<Applier>(options.applyState ?? (async () => FILE));
  const handle = createTweaksHandler({
    token: TOKEN,
    registry: REGISTRY,
    hasSeed: options.hasSeed ?? (() => true),
    applyState,
    log: options.log,
  });
  return { handle, applyState };
}

function request(overrides: Partial<TweaksRequest> = {}): TweaksRequest {
  return {
    method: "GET",
    url: "/manifest",
    headers: { host: "127.0.0.1:3203", [TOKEN_HEADER]: TOKEN },
    body: null,
    ...overrides,
  };
}

function post(
  body: unknown,
  headers: TweaksRequest["headers"] = {},
): TweaksRequest {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return request({
    method: "POST",
    url: "/apply",
    headers: {
      host: "127.0.0.1:3203",
      [TOKEN_HEADER]: TOKEN,
      "content-type": "application/json",
      ...headers,
    },
    body: chunksOf(text),
  });
}

type Handle = ReturnType<typeof setup>["handle"];

async function call(handle: Handle, req: TweaksRequest) {
  const response = await handle(req);
  let json: { ok?: boolean; error?: string; path?: string } & Record<
    string,
    unknown
  > = {};
  if (response.body) json = JSON.parse(response.body);
  return { ...response, json };
}

describe("o token", () => {
  it("sem o cabeçalho, ou com um token errado (do mesmo tamanho, curto, longo ou repetido), é 401 e nada é aplicado", async () => {
    const { handle, applyState } = setup();
    const withoutToken = request({
      method: "POST",
      url: "/apply",
      headers: { host: "127.0.0.1:3203" },
      body: chunksOf('{"seed":"inicio:admin"}'),
    });
    expect((await call(handle, withoutToken)).status).toBe(401);
    for (const wrong of [
      OTHER_TOKEN,
      "",
      "curto",
      `${TOKEN}${TOKEN}`,
      TOKEN.toUpperCase(),
      [TOKEN, TOKEN],
    ]) {
      const result = await call(
        handle,
        post({ seed: "inicio:admin" }, { [TOKEN_HEADER]: wrong }),
      );
      expect(result.status).toBe(401);
      expect(result.json).toEqual({
        ok: false,
        error: "Token ausente ou inválido.",
      });
    }
    expect(applyState).not.toHaveBeenCalled();
  });

  it("com o token certo o manifesto responde", async () => {
    const { handle } = setup();
    expect((await call(handle, request())).status).toBe(200);
  });

  it("isTokenValid compara só o 32 hexadecimal; um token esperado que não é nunca bate", () => {
    expect(isTokenValid(TOKEN, TOKEN)).toBe(true);
    expect(isTokenValid(TOKEN, OTHER_TOKEN)).toBe(false);
    expect(isTokenValid(TOKEN, undefined)).toBe(false);
    expect(isTokenValid("", "")).toBe(false);
    expect(isTokenValid("abc", "abc")).toBe(false);
  });

  it("o processo não sobe com um token que não é de 32 hexadecimais", () => {
    for (const token of ["", "abc", "g".repeat(32), TOKEN.toUpperCase()]) {
      expect(() =>
        createTweaksHandler({
          token,
          registry: REGISTRY,
          hasSeed: () => true,
          applyState: async () => FILE,
        }),
      ).toThrow("token dos tweaks inválido");
    }
  });
});

describe("Host e origem", () => {
  it("o Host precisa ser 127.0.0.1:3203 ou localhost:3203 (a defesa do DNS rebinding)", async () => {
    const { handle, applyState } = setup();
    expect(TWEAKS_HOSTS).toEqual(["127.0.0.1:3203", "localhost:3203"]);
    for (const host of ["127.0.0.1:3203", "localhost:3203", "LOCALHOST:3203"]) {
      const result = await call(
        handle,
        request({ headers: { host, [TOKEN_HEADER]: TOKEN } }),
      );
      expect(result.status, host).toBe(200);
    }
    for (const host of [
      "evil.example:3203",
      "evil.example",
      "127.0.0.1:3000",
      "127.0.0.1",
      "localhost:3202",
      "127.0.0.1:3203.evil.example",
      "",
    ]) {
      const result = await call(
        handle,
        post({ seed: "inicio:admin" }, { host }),
      );
      expect(result.status, host).toBe(403);
    }
    const noHost = await call(
      handle,
      request({ headers: { [TOKEN_HEADER]: TOKEN } }),
    );
    expect(noHost.status).toBe(403);
    expect(applyState).not.toHaveBeenCalled();
  });

  it("a origem do app visual passa e volta no CORS; sem origem (curl) também passa, sem cabeçalho de CORS", async () => {
    const { handle } = setup();
    expect(TWEAKS_ORIGINS).toEqual([
      "http://localhost:3202",
      "http://127.0.0.1:3202",
    ]);
    for (const origin of TWEAKS_ORIGINS) {
      const result = await call(
        handle,
        request({
          headers: {
            host: "127.0.0.1:3203",
            [TOKEN_HEADER]: TOKEN,
            origin,
          },
        }),
      );
      expect(result.status).toBe(200);
      expect(result.headers["access-control-allow-origin"]).toBe(origin);
      expect(result.headers.vary).toBe("Origin");
    }
    const noOrigin = await call(handle, request());
    expect(noOrigin.status).toBe(200);
    expect(noOrigin.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("uma origem fora da lista é 403, sem CORS e sem aplicar nada", async () => {
    const { handle, applyState } = setup();
    for (const origin of [
      "http://evil.example",
      "http://localhost:3000",
      "http://localhost:3202.evil.example",
      "https://localhost:3202",
      "http://localhost:3203",
      "null",
      "",
    ]) {
      const result = await call(
        handle,
        post({ seed: "inicio:admin" }, { origin }),
      );
      expect(result.status, origin).toBe(403);
      expect(result.json).toEqual({
        ok: false,
        error: "Origem não permitida.",
      });
      expect(result.headers["access-control-allow-origin"]).toBeUndefined();
    }
    expect(applyState).not.toHaveBeenCalled();
  });

  it("o erro também leva o CORS da origem permitida (o painel precisa ler a mensagem)", async () => {
    const { handle } = setup();
    const result = await call(
      handle,
      post(
        { seed: "inicio:admin" },
        { origin: APP_ORIGIN, [TOKEN_HEADER]: OTHER_TOKEN },
      ),
    );
    expect(result.status).toBe(401);
    expect(result.headers["access-control-allow-origin"]).toBe(APP_ORIGIN);
  });

  it("o preflight (OPTIONS) responde sem token, só para a origem permitida e só nas rotas conhecidas", async () => {
    const { handle } = setup();
    const preflight = (url: string, origin?: string) =>
      call(
        handle,
        request({
          method: "OPTIONS",
          url,
          headers: {
            host: "127.0.0.1:3203",
            ...(origin ? { origin } : {}),
            "access-control-request-method": "POST",
            "access-control-request-headers": `${TOKEN_HEADER},content-type`,
          },
        }),
      );
    const ok = await preflight("/apply", APP_ORIGIN);
    expect(ok.status).toBe(204);
    expect(ok.body).toBe("");
    expect(ok.headers["access-control-allow-origin"]).toBe(APP_ORIGIN);
    expect(ok.headers["access-control-allow-methods"]).toContain("POST");
    expect(ok.headers["access-control-allow-headers"]).toContain(TOKEN_HEADER);
    expect((await preflight("/manifest", APP_ORIGIN)).status).toBe(204);
    expect((await preflight("/apply", "http://evil.example")).status).toBe(403);
    expect((await preflight("/outra", APP_ORIGIN)).status).toBe(404);
  });
});

describe("método e rota", () => {
  it("rota conhecida com o método errado é 405 e diz qual vale; rota desconhecida é 404", async () => {
    const { handle, applyState } = setup();
    const wrongMethod = await call(
      handle,
      request({ method: "POST", url: "/manifest" }),
    );
    expect(wrongMethod.status).toBe(405);
    expect(wrongMethod.headers.allow).toBe("GET");
    const getApply = await call(handle, request({ url: "/apply" }));
    expect(getApply.status).toBe(405);
    expect(getApply.headers.allow).toBe("POST");
    for (const method of ["DELETE", "PUT", "PATCH", "HEAD"]) {
      expect(
        (await call(handle, request({ method, url: "/apply" }))).status,
      ).toBe(405);
    }
    for (const url of [
      "/",
      "/outra",
      "/manifest/",
      "//manifest",
      "/manifest/../apply",
      "/APPLY",
      "http://127.0.0.1:3203/manifest",
      "",
    ]) {
      expect((await call(handle, request({ url }))).status, url).toBe(404);
    }
    expect(applyState).not.toHaveBeenCalled();
  });

  it("a rota é só o caminho: a query e o fragmento não contam", async () => {
    const { handle, applyState } = setup();
    expect((await call(handle, request({ url: "/manifest?x=1" }))).status).toBe(
      200,
    );
    const applied = post({ seed: "inicio:admin" });
    applied.url = "/apply?x=1#y";
    expect((await call(handle, applied)).status).toBe(200);
    expect(applyState).toHaveBeenCalledTimes(1);
  });

  it("sem o token nem a rota desconhecida responde: ninguém de fora descobre as rotas", async () => {
    const { handle } = setup();
    const result = await call(
      handle,
      request({ url: "/outra", headers: { host: "127.0.0.1:3203" } }),
    );
    expect(result.status).toBe(401);
  });
});

describe("GET /manifest", () => {
  it("devolve as pastas do registro, com o id do estado igual ao nome da semente e o caminho com os marcadores", async () => {
    const { handle } = setup();
    const { status, json, headers } = await call(handle, request());
    expect(status).toBe(200);
    expect(headers["content-type"]).toContain("application/json");
    expect(headers["cache-control"]).toBe("no-store");
    const groups = json.groups as {
      id: string;
      label: string;
      screens: {
        id: string;
        label: string;
        states: { id: string; label: string; seed: string; path: string }[];
      }[];
      links?: { label: string; path: string; note?: string }[];
    }[];
    expect(groups.map((group) => group.id)).toEqual(
      REGISTRY.map((group) => group.id),
    );
    const admin = groups
      .find((group) => group.id === "inicio")
      ?.screens[0]?.states.find((state) => state.seed === "inicio:admin");
    expect(admin).toEqual({
      id: "inicio:admin",
      seed: "inicio:admin",
      label: expect.any(String),
      path: "/?setor={setor}",
    });
    const publicas = groups.find((group) => group.id === "publicas");
    expect(publicas?.screens).toEqual([]);
    expect(publicas?.links?.map((link) => link.path)).toContain("/entrar");
    for (const link of publicas?.links ?? []) {
      expect(link.note).toBeTruthy();
    }
  });

  it("só oferece o que o servidor consegue aplicar: tela sem estado e pasta vazia somem", () => {
    const missing = new Set([
      "destinos:vazio",
      "destinos:cheio",
      "conta:cheio",
    ]);
    const manifest = buildManifest(REGISTRY, (seed) => !missing.has(seed));
    const seeds = manifest.groups.flatMap((group) =>
      group.screens.flatMap((screen) => screen.states.map((s) => s.seed)),
    );
    expect(seeds).not.toContain("destinos:vazio");
    expect(seeds).toContain("conta:vazio");
    expect(seeds).not.toContain("conta:cheio");
    const cadastros = manifest.groups.find((group) => group.id === "cadastros");
    expect(cadastros?.screens.map((screen) => screen.id)).not.toContain(
      "cadastro-destinos",
    );
    const none = buildManifest(REGISTRY, () => false);
    expect(none.groups.map((group) => group.id)).toEqual(["publicas"]);
  });
});

describe("POST /apply: o que é aplicado", () => {
  it("aplica a semente e devolve o caminho já resolvido", async () => {
    const { handle, applyState } = setup();
    const cases: [string, string][] = [
      ["inicio:admin", "/?setor=setor-1"],
      ["passagens:paginas-admin-escuro", "/passagens?setor=setor-1&periodo=30"],
      ["passagem-de-turno:resumo-aguardando", "/passagens/passagem-1"],
      ["passagem-de-turno:corrigir", "/passagens/passagem-1?editar=1"],
      ["solicitacao-detalhe:separacao", "/solicitacoes/solicitacao-1"],
      ["turnos:cheio", "/admin/turnos?setor=setor-1"],
      ["conta:vazio", "/conta"],
    ];
    for (const [seed, path] of cases) {
      const result = await call(handle, post({ seed }));
      expect(result.status, seed).toBe(200);
      expect(result.json, seed).toEqual({ ok: true, path });
    }
    expect(applyState).toHaveBeenCalledTimes(cases.length);
    expect(applyState).toHaveBeenNthCalledWith(1, "inicio:admin", undefined);
  });

  it("nenhum marcador sobra no caminho de nenhuma semente do registro", async () => {
    const { handle } = setup();
    for (const group of REGISTRY) {
      for (const screen of group.screens) {
        for (const state of screen.states) {
          const result = await call(handle, post({ seed: state.seed }));
          expect(result.status, state.seed).toBe(200);
          expect(result.json.path, state.seed).not.toMatch(/[{}]/);
          expect(result.json.path, state.seed).toMatch(/^\/[^/]/);
        }
      }
    }
  });

  it("repassa o setor escolhido; vazio e nulo valem o padrão; um setor fora do vocabulário é 400", async () => {
    const { handle, applyState } = setup();
    await call(handle, post({ seed: "inicio:admin", sector: "Carga" }));
    expect(applyState).toHaveBeenLastCalledWith("inicio:admin", "Carga");
    await call(handle, post({ seed: "inicio:admin", sector: "" }));
    expect(applyState).toHaveBeenLastCalledWith("inicio:admin", undefined);
    await call(handle, post({ seed: "inicio:admin", sector: null }));
    expect(applyState).toHaveBeenLastCalledWith("inicio:admin", undefined);
    applyState.mockClear();
    for (const sector of ["Inexistente", 3, ["ULD"], "uld", "ULD "]) {
      const result = await call(handle, post({ seed: "inicio:admin", sector }));
      expect(result.status, String(sector)).toBe(400);
    }
    expect(applyState).not.toHaveBeenCalled();
  });

  it("um estado conhecido do banco mas fora do registro, e um do registro que o banco não tem, são 400 sem tocar no banco", async () => {
    const { handle, applyState } = setup({
      hasSeed: (seed) => seed !== "conta:cheio",
    });
    const outsideRegistry = await call(
      handle,
      post({ seed: "dashboard:dados-colega-escuro" }),
    );
    expect(outsideRegistry.status).toBe(400);
    expect(outsideRegistry.json).toEqual({
      ok: false,
      error: "Estado desconhecido.",
    });
    const missingInStates = await call(handle, post({ seed: "conta:cheio" }));
    expect(missingInStates.status).toBe(400);
    expect(applyState).not.toHaveBeenCalled();
  });

  it("semente de outro formato (tipo errado, caminho, protótipo, SQL, comprida) é 400 e nada é aplicado", async () => {
    const { handle, applyState } = setup();
    for (const seed of [
      "",
      "inicio",
      "inicio:",
      ":admin",
      "inicio:nao-existe",
      "../etc/passwd",
      "__proto__:admin",
      "constructor",
      "toString:x",
      "inicio:admin; drop table user",
      "INICIO:ADMIN",
      `inicio:${"a".repeat(200)}`,
      42,
      null,
      ["inicio:admin"],
      { seed: "inicio:admin" },
    ]) {
      const result = await call(handle, post({ seed }));
      expect(result.status, JSON.stringify(seed)).toBe(400);
    }
    expect(applyState).not.toHaveBeenCalled();
  });

  it("corpo inválido (vazio, JSON quebrado, não objeto, campo a mais, UTF-8 quebrado) é 400 e nada é aplicado", async () => {
    const { handle, applyState } = setup();
    for (const body of [
      "",
      "{",
      "null",
      "[]",
      "42",
      '"inicio:admin"',
      "{}",
      '{"seed":"inicio:admin","extra":1}',
      '{"__proto__":{"seed":"inicio:admin"}}',
    ]) {
      expect((await call(handle, post(body))).status, body).toBe(400);
    }
    const brokenUtf8 = request({
      method: "POST",
      url: "/apply",
      headers: { host: "127.0.0.1:3203", [TOKEN_HEADER]: TOKEN },
      body: chunksOf(new Uint8Array([0x7b, 0xff, 0xfe, 0x7d])),
    });
    expect((await call(handle, brokenUtf8)).status).toBe(400);
    const noBody = request({ method: "POST", url: "/apply" });
    expect((await call(handle, noBody)).status).toBe(400);
    expect(applyState).not.toHaveBeenCalled();
  });
});

describe("POST /apply: o tamanho do corpo", () => {
  const padded = (size: number) => {
    const base = '{"seed":"inicio:admin"}';
    return `${base}${" ".repeat(size - base.length)}`;
  };

  it("o limite é 1 KB: 1024 bytes passam e 1025 são 413", async () => {
    expect(MAX_BODY_BYTES).toBe(1024);
    const { handle, applyState } = setup();
    expect((await call(handle, post(padded(1024)))).status).toBe(200);
    const big = await call(handle, post(padded(1025)));
    expect(big.status).toBe(413);
    expect(big.headers.connection).toBe("close");
    expect(applyState).toHaveBeenCalledTimes(1);
  });

  it("o Content-Length acima do limite é recusado sem ler o corpo", async () => {
    const { handle, applyState } = setup();
    const read = vi.fn();
    const req = post("{}", { "content-length": "5000" });
    req.body = {
      async *[Symbol.asyncIterator]() {
        read();
        yield new Uint8Array(1);
      },
    };
    const result = await call(handle, req);
    expect(result.status).toBe(413);
    expect(read).not.toHaveBeenCalled();
    expect(applyState).not.toHaveBeenCalled();
  });

  it("sem Content-Length (em pedaços) o corpo é cortado ao passar do limite, sem ler o resto", async () => {
    const { handle, applyState } = setup();
    let delivered = 0;
    const req = post("{}");
    req.body = {
      async *[Symbol.asyncIterator]() {
        for (let i = 0; i < 100; i++) {
          delivered += 1;
          yield new Uint8Array(512);
        }
      },
    };
    const result = await call(handle, req);
    expect(result.status).toBe(413);
    expect(delivered).toBeLessThanOrEqual(3);
    expect(applyState).not.toHaveBeenCalled();
  });

  it("um Content-Length que não é número é 400", async () => {
    const { handle } = setup();
    for (const value of ["abc", "-1", "1e3", "10, 20"]) {
      const result = await call(
        handle,
        post({ seed: "inicio:admin" }, { "content-length": value }),
      );
      expect(result.status, value).toBe(400);
    }
  });
});

describe("POST /apply: a fila", () => {
  it("dois pedidos seguidos nunca rodam o seedState em paralelo, e na ordem em que chegaram", async () => {
    const events: string[] = [];
    let running = 0;
    let maxRunning = 0;
    const releases: (() => void)[] = [];
    const { handle } = setup({
      applyState: async (seed) => {
        running += 1;
        maxRunning = Math.max(maxRunning, running);
        events.push(`início ${seed}`);
        await new Promise<void>((resolve) => releases.push(resolve));
        events.push(`fim ${seed}`);
        running -= 1;
        return { ...FILE, sectorId: `setor-de-${seed.replace(":", "-")}` };
      },
    });
    const first = call(handle, post({ seed: "inicio:admin" }));
    const second = call(handle, post({ seed: "inicio:primeiro" }));
    await vi.waitFor(() => expect(releases).toHaveLength(1));
    // O segundo já chegou, mas o primeiro ainda não terminou: o segundo espera.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(events).toEqual(["início inicio:admin"]);
    releases[0]?.();
    await vi.waitFor(() => expect(releases).toHaveLength(2));
    releases[1]?.();
    const [a, b] = await Promise.all([first, second]);
    expect(events).toEqual([
      "início inicio:admin",
      "fim inicio:admin",
      "início inicio:primeiro",
      "fim inicio:primeiro",
    ]);
    expect(maxRunning).toBe(1);
    expect(a.json.path).toBe("/?setor=setor-de-inicio-admin");
    expect(b.json.path).toBe("/?setor=setor-de-inicio-primeiro");
  });

  it("um pedido que falha não trava o seguinte", async () => {
    let calls = 0;
    const { handle } = setup({
      applyState: async () => {
        calls += 1;
        if (calls === 1) throw new Error("falhou");
        return FILE;
      },
      log: () => {},
    });
    const [a, b] = await Promise.all([
      call(handle, post({ seed: "inicio:admin" })),
      call(handle, post({ seed: "inicio:admin" })),
    ]);
    expect(a.status).toBe(500);
    expect(b.status).toBe(200);
  });

  it("um estado que trava estoura o prazo com 504, libera a fila e o pedido seguinte roda", async () => {
    const log = vi.fn();
    let calls = 0;
    const applyState = vi.fn<Applier>(async () => {
      calls += 1;
      // O primeiro nunca termina (o seedState travado); o segundo responde.
      if (calls === 1) return new Promise<never>(() => {});
      return FILE;
    });
    const handle = createTweaksHandler({
      token: TOKEN,
      registry: REGISTRY,
      hasSeed: () => true,
      applyState,
      applyTimeoutMs: 30,
      log,
    });
    const [stuck, next] = await Promise.all([
      call(handle, post({ seed: "inicio:admin" })),
      call(handle, post({ seed: "inicio:primeiro" })),
    ]);
    expect(stuck.status).toBe(504);
    expect(stuck.json).toEqual({
      ok: false,
      error: "Tempo esgotado ao aplicar o estado.",
    });
    expect(next.status).toBe(200);
    expect(next.json.path).toBe("/?setor=setor-1");
    expect(applyState).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Tempo esgotado"));
    // O processo segue de pé: um terceiro pedido também roda.
    expect((await call(handle, post({ seed: "inicio:admin" }))).status).toBe(
      200,
    );
  });

  it("o prazo vale para cada estado, não para a fila: dois estados lentos mas dentro do prazo passam", async () => {
    const handle = createTweaksHandler({
      token: TOKEN,
      registry: REGISTRY,
      hasSeed: () => true,
      applyState: async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
        return FILE;
      },
      applyTimeoutMs: 100,
    });
    const results = await Promise.all([
      call(handle, post({ seed: "inicio:admin" })),
      call(handle, post({ seed: "inicio:primeiro" })),
      call(handle, post({ seed: "inicio:continuar" })),
    ]);
    expect(results.map((result) => result.status)).toEqual([200, 200, 200]);
  });

  it("o prazo precisa ser um número de milissegundos maior que zero", () => {
    for (const applyTimeoutMs of [
      0,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(() =>
        createTweaksHandler({
          token: TOKEN,
          registry: REGISTRY,
          hasSeed: () => true,
          applyState: async () => FILE,
          applyTimeoutMs,
        }),
      ).toThrow("prazo do apply inválido");
    }
  });

  it("createSerialQueue devolve o resultado de cada tarefa e segue depois de uma que rejeita", async () => {
    const enqueue = createSerialQueue();
    const order: number[] = [];
    const results = await Promise.allSettled([
      enqueue(async () => {
        order.push(1);
        return "a";
      }),
      enqueue(async () => {
        order.push(2);
        throw new Error("x");
      }),
      enqueue(async () => {
        order.push(3);
        return "c";
      }),
    ]);
    expect(order).toEqual([1, 2, 3]);
    expect(results.map((result) => result.status)).toEqual([
      "fulfilled",
      "rejected",
      "fulfilled",
    ]);
  });
});

describe("as respostas de erro", () => {
  it("um erro do banco vira uma mensagem curta: nunca SQL, parâmetros nem caminho de disco", async () => {
    const log = vi.fn();
    const leaky = [
      'Failed query: insert into "request" ("id", "description") values ($1, $2)\nparams: segredo-de-teste,texto',
      "ENOENT: no such file or directory, open 'C:\\Users\\fulano\\repo\\.git\\sdd\\visual-db\\state.json'",
      "duplicate key value violates unique constraint /home/fulano/x",
    ];
    for (const message of leaky) {
      const { handle } = setup({
        applyState: async () => {
          throw new Error(message);
        },
        log,
      });
      const result = await call(handle, post({ seed: "inicio:admin" }));
      expect(result.status).toBe(500);
      const text = result.body;
      expect(text).not.toMatch(
        /insert|values|params|segredo|ENOENT|Users|\.git|home|constraint/i,
      );
      expect(result.json.ok).toBe(false);
      expect(result.json.error?.length).toBeLessThan(100);
    }
    // Só a primeira linha vai ao terminal do processo, nunca à resposta.
    expect(log).toHaveBeenCalledWith(expect.stringContaining("falhou"));
    expect(log).not.toHaveBeenCalledWith(
      expect.stringContaining("segredo-de-teste"),
    );
  });

  it("os erros conhecidos têm a mensagem e o status deles", () => {
    expect(
      describeApplyError(new Error("o dia visual virou: suba o app visual")),
    ).toEqual({
      status: 409,
      message:
        "O dia visual virou. Suba o app visual de novo (bun run visual:app).",
    });
    expect(
      describeApplyError(
        new Error(
          "usuário ana.teste@example.com não existe (cadastre com bun run visual:people)",
        ),
      ).status,
    ).toBe(409);
    expect(describeApplyError(new Error("setor ULD não existe")).status).toBe(
      409,
    );
    const refused = Object.assign(new Error("connect ECONNREFUSED"), {
      code: "ECONNREFUSED",
    });
    expect(describeApplyError(refused)).toEqual({
      status: 503,
      message: "O banco visual não responde. Rode bun run visual:db.",
    });
    expect(
      describeApplyError(new Error("Connection terminated unexpectedly"))
        .status,
    ).toBe(503);
    expect(describeApplyError("texto solto").status).toBe(500);
    expect(describeApplyError(undefined).status).toBe(500);
  });

  it("o erro do banco fora do ar chega ao painel como 503, e o do dia virado como 409", async () => {
    const down = setup({
      applyState: async () => {
        throw Object.assign(new Error("x"), { code: "ECONNREFUSED" });
      },
      log: () => {},
    });
    const result = await call(down.handle, post({ seed: "inicio:admin" }));
    expect(result.status).toBe(503);
    expect(result.json.error).toContain("visual:db");
  });

  it("um estado que não gera o dado do caminho avisa (já foi aplicado) em vez de devolver um caminho quebrado", async () => {
    const { handle } = setup({
      applyState: async () => ({ sectorId: "setor-1" }),
    });
    const result = await call(
      handle,
      post({ seed: "passagem-de-turno:resumo-aguardando" }),
    );
    expect(result.status).toBe(500);
    expect(result.json.error).toContain("{handover}");
    expect(result.json.path).toBeUndefined();
  });

  it("uma exceção inesperada do tratador vira 500 genérico, com o CORS", async () => {
    const { handle } = setup({ log: () => {} });
    const broken = request({
      headers: new Proxy(
        { host: "127.0.0.1:3203", [TOKEN_HEADER]: TOKEN },
        {
          get(target, key) {
            if (key === "origin") return APP_ORIGIN;
            if (key === TOKEN_HEADER) throw new Error("falha de teste");
            return Reflect.get(target, key);
          },
        },
      ),
    });
    const result = await call(handle, broken);
    expect(result.status).toBe(500);
    expect(result.json.error).toBe("Erro interno do processo de tweaks.");
    expect(result.headers["access-control-allow-origin"]).toBe(APP_ORIGIN);
  });
});

describe("resolveTweakPath e parseApplyBody", () => {
  it("troca {setor} pelo sectorId e {handover} e {request} pelos ids de mesmo nome, codificados", () => {
    expect(
      resolveTweakPath("/passagens/{handover}?setor={setor}", {
        sectorId: "s 1",
        handover: "h/2",
      }),
    ).toBe("/passagens/h%2F2?setor=s%201");
    expect(resolveTweakPath("/conta", {})).toBe("/conta");
  });

  it("marcador sem valor ou desconhecido lança, sem o id nem o arquivo na mensagem", () => {
    expect(() => resolveTweakPath("/x/{request}", { sectorId: "s" })).toThrow(
      TweaksError,
    );
    expect(() => resolveTweakPath("/x/{request}", { request: "" })).toThrow(
      "{request}",
    );
    expect(() => resolveTweakPath("/x/{outro}", { outro: "v" })).toThrow(
      "{outro}",
    );
    expect(() => resolveTweakPath("/x/{setor}", { sectorId: 3 })).toThrow(
      "{setor}",
    );
  });

  it("parseApplyBody devolve a semente e o setor, e recusa o resto com 400", () => {
    expect(parseApplyBody('{"seed":"inicio:admin"}', ["ULD"])).toEqual({
      seed: "inicio:admin",
      sector: undefined,
    });
    expect(
      parseApplyBody('{"seed":"inicio:admin","sector":"ULD"}', ["ULD"]),
    ).toEqual({ seed: "inicio:admin", sector: "ULD" });
    for (const bad of ["x", '{"seed":1}', '{"seed":"a:b","sector":"Z"}']) {
      try {
        parseApplyBody(bad, ["ULD"]);
        expect.unreachable(bad);
      } catch (error) {
        expect(error).toBeInstanceOf(TweaksError);
        expect((error as TweaksError).status).toBe(400);
      }
    }
  });

  it("hostsFor monta os dois Host de uma porta", () => {
    expect(hostsFor(4000)).toEqual(["127.0.0.1:4000", "localhost:4000"]);
  });
});
