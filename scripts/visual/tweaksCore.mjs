// A lógica do processo local dos Tweaks (tweaks-server.ts), pura e testável: nada aqui abre porta, banco ou arquivo.
// O servidor é só o encaixe: monta o `createTweaksHandler` com a semente de verdade e liga o `node:http` nele.
//
// O contrato (o painel do app visual é o cliente; ver tweaks.mjs para o REGISTRO):
//   GET  /manifest -> 200 { groups: [{ id, label, screens: [{ id, label, states: [{ id, label, seed, path }] }], links? }] }
//   POST /apply    -> corpo { seed, sector? } -> 200 { ok: true, path } (path já resolvido) | 4xx/5xx { ok: false, error }
//   OPTIONS        -> preflight do CORS, só para a origem do app visual
// Toda requisição leva `x-tweaks-token`. Ordem das conferências, da mais barata à que toca no banco: Host (403), Origin
// (403), método OPTIONS, token (401), rota (404) e método (405), tamanho do corpo (413), corpo e seed (400). O `seed`
// precisa estar no REGISTRO E no STATES: qualquer outro é recusado sem tocar no banco. Os estados são aplicados um por
// vez (fila, com prazo de 60 s por estado: 504 e a fila segue). As respostas são mensagens curtas: nunca SQL, parâmetros nem caminho de disco.
import { createHash, timingSafeEqual } from "node:crypto";

import { VISUAL_APP_PORT, VISUAL_TWEAKS_PORT } from "./config.mjs";
import { PATH_MARKERS } from "./tweaks.mjs";
import { VISUAL_SECTORS } from "./vocabulary.mjs";

export const TOKEN_HEADER = "x-tweaks-token";
/** O corpo do `POST /apply` cabe em 1 KB (`{"seed":"…","sector":"…"}`). */
export const MAX_BODY_BYTES = 1024;
const TOKEN_PATTERN = /^[0-9a-f]{32}$/;
const SEED_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SEED_LENGTH = 80;
/** O prazo de um `seedState`: passou dele, o pedido responde 504 e a fila segue (o `seedState` não se cancela). */
export const APPLY_TIMEOUT_MS = 60_000;
const TIMEOUT_MESSAGE = "Tempo esgotado ao aplicar o estado.";

/**
 * Os `Host` aceitos de um processo local na porta dada (a defesa contra o DNS rebinding).
 * @param {number} port
 * @returns {readonly string[]}
 */
export function hostsFor(port) {
  return Object.freeze([`127.0.0.1:${port}`, `localhost:${port}`]);
}

export const TWEAKS_HOSTS = hostsFor(VISUAL_TWEAKS_PORT);
/** As únicas origens de página que falam com o processo: o app visual (nunca outra). */
export const TWEAKS_ORIGINS = Object.freeze([
  `http://localhost:${VISUAL_APP_PORT}`,
  `http://127.0.0.1:${VISUAL_APP_PORT}`,
]);

/** Um erro que o servidor devolve como resposta: o status e a mensagem curta já são os da resposta. */
export class TweaksError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   * @param {Record<string, string>} [headers]
   */
  constructor(status, message, headers = {}) {
    super(message);
    this.name = "TweaksError";
    this.status = status;
    this.headers = headers;
  }
}

/**
 * Compara o token em tempo constante (o resumo sha256 iguala o tamanho antes do `timingSafeEqual`). Token esperado
 * que não é o de 32 hexadecimais nunca bate: um processo sem token real não atende ninguém.
 * @param {string} expected
 * @param {string | undefined} given
 * @returns {boolean}
 */
export function isTokenValid(expected, given) {
  if (typeof given !== "string" || !TOKEN_PATTERN.test(expected)) return false;
  const a = createHash("sha256").update(expected).digest();
  const b = createHash("sha256").update(given).digest();
  return timingSafeEqual(a, b);
}

/**
 * O valor de um cabeçalho como texto (o `node:http` entrega minúsculas; repetido, junta com vírgula).
 * @param {Record<string, string | string[] | undefined>} headers
 * @param {string} name
 * @returns {string | undefined}
 */
function header(headers, name) {
  const value = headers[name];
  return Array.isArray(value) ? value.join(", ") : value;
}

/**
 * Troca os marcadores do caminho pelos ids do que o `seedState` devolveu: `{setor}` pelo `sectorId`, `{handover}` e
 * `{request}` pelos de mesmo nome. Marcador desconhecido ou sem valor lança (o estado já foi aplicado).
 * @param {string} template
 * @param {Record<string, unknown>} file
 * @returns {string}
 */
export function resolveTweakPath(template, file) {
  return template.replace(/\{([a-z]+)\}/g, (_, key) => {
    const value = key === "setor" ? file.sectorId : file[key];
    if (!PATH_MARKERS.includes(key) || typeof value !== "string" || !value) {
      throw new TweaksError(
        500,
        `Estado aplicado, mas o caminho precisa de {${key}}, que ele não gerou.`,
      );
    }
    return encodeURIComponent(value);
  });
}

/**
 * O índice do REGISTRO por semente. Lança numa semente repetida (o `POST /apply` devolve o caminho de uma só).
 * @param {readonly import("./tweaks.mjs").TweakGroup[]} registry
 * @returns {Map<string, import("./tweaks.mjs").TweakState>}
 */
export function indexRegistry(registry) {
  /** @type {Map<string, import("./tweaks.mjs").TweakState>} */
  const index = new Map();
  for (const group of registry) {
    for (const screen of group.screens) {
      for (const state of screen.states) {
        if (index.has(state.seed)) {
          throw new Error(`semente repetida no registro: ${state.seed}`);
        }
        index.set(state.seed, state);
      }
    }
  }
  return index;
}

/**
 * O manifesto do `GET /manifest`: o REGISTRO só com o que o servidor consegue aplicar (`hasSeed`). Tela sem estado e
 * pasta sem tela nem link somem. O `id` do estado é o nome da semente.
 * @param {readonly import("./tweaks.mjs").TweakGroup[]} registry
 * @param {(seed: string) => boolean} hasSeed
 */
export function buildManifest(registry, hasSeed) {
  const groups = [];
  for (const group of registry) {
    const screens = [];
    for (const screen of group.screens) {
      const states = screen.states
        .filter((state) => hasSeed(state.seed))
        .map(({ seed, label, path }) => ({ id: seed, label, seed, path }));
      if (states.length > 0) {
        screens.push({ id: screen.id, label: screen.label, states });
      }
    }
    const links = (group.links ?? []).map((link) => ({ ...link }));
    if (screens.length === 0 && links.length === 0) continue;
    groups.push({
      id: group.id,
      label: group.label,
      screens,
      ...(links.length > 0 ? { links } : {}),
    });
  }
  return { groups };
}

/**
 * Lê e confere o corpo do `POST /apply`: um objeto só com `seed` (texto) e, se houver, `sector` (o nome de um setor
 * do vocabulário). Campo a mais, tipo errado e JSON quebrado são 400.
 * @param {string} text
 * @param {readonly string[]} sectors
 * @returns {{ seed: string, sector: string | undefined }}
 */
export function parseApplyBody(text, sectors) {
  /** @type {unknown} */
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new TweaksError(400, "Corpo inválido: JSON esperado.");
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TweaksError(400, "Corpo inválido: um objeto com seed esperado.");
  }
  const body = /** @type {Record<string, unknown>} */ (value);
  if (Object.keys(body).some((key) => key !== "seed" && key !== "sector")) {
    throw new TweaksError(400, "Corpo inválido: campo desconhecido.");
  }
  const { seed, sector } = body;
  if (typeof seed !== "string") {
    throw new TweaksError(400, "Corpo inválido: seed deve ser um texto.");
  }
  if (seed.length > MAX_SEED_LENGTH || !SEED_PATTERN.test(seed)) {
    throw new TweaksError(400, "Estado desconhecido.");
  }
  if (sector === undefined || sector === null || sector === "") {
    return { seed, sector: undefined };
  }
  if (typeof sector !== "string" || !sectors.includes(sector)) {
    throw new TweaksError(400, "Setor desconhecido.");
  }
  return { seed, sector };
}

/**
 * Lê o corpo até o limite: passou dele, lança 413 sem ler o resto. UTF-8 inválido é 400.
 * @param {AsyncIterable<Uint8Array | string> | null | undefined} body
 * @param {number} limit
 * @returns {Promise<string>}
 */
async function readBodyText(body, limit) {
  /** @type {Uint8Array[]} */
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of body ?? []) {
      const bytes = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      size += bytes.byteLength;
      if (size > limit) {
        throw new TweaksError(413, "Corpo grande demais.", {
          connection: "close",
        });
      }
      chunks.push(bytes);
    }
  } catch (error) {
    if (error instanceof TweaksError) throw error;
    throw new TweaksError(400, "Corpo inválido: leitura interrompida.");
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Buffer.concat(chunks),
    );
  } catch {
    throw new TweaksError(400, "Corpo inválido: UTF-8 esperado.");
  }
}

/**
 * A fila: cada tarefa começa depois que a anterior terminou (com sucesso ou não). Dois cliques seguidos nunca rodam o
 * `seedState` em paralelo.
 * @returns {<T>(job: () => Promise<T>) => Promise<T>}
 */
export function createSerialQueue() {
  /** @type {Promise<unknown>} */
  let tail = Promise.resolve();
  return (job) => {
    const result = tail.then(job);
    tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };
}

/**
 * O status e a mensagem curta de um erro do `seedState`: só o que se pode mostrar (nunca SQL, parâmetros nem caminho).
 * @param {unknown} error
 * @returns {{ status: number, message: string }}
 */
export function describeApplyError(error) {
  const line =
    error instanceof Error ? (error.message.split("\n")[0] ?? "") : "";
  if (line.startsWith("o dia visual virou")) {
    return {
      status: 409,
      message:
        "O dia visual virou. Suba o app visual de novo (bun run visual:app).",
    };
  }
  // Os erros do mundo base (world.ts): "setor X não existe", "usuário X não existe (cadastre com …)".
  if (/^(setor|usuário|destino) [^\n]{1,160}$/.test(line)) {
    return { status: 409, message: line };
  }
  const code = /** @type {{ code?: unknown, cause?: { code?: unknown } }} */ (
    error
  );
  if (
    ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT"].includes(
      String(code?.code ?? code?.cause?.code),
    ) ||
    line.includes("Connection terminated")
  ) {
    return {
      status: 503,
      message: "O banco visual não responde. Rode bun run visual:db.",
    };
  }
  return {
    status: 500,
    message:
      "Não foi possível aplicar o estado. Veja o terminal do visual:tweaks.",
  };
}

/**
 * Rejeita com 504 se a promessa não termina no prazo. O `seedState` em si não se cancela: ele segue no banco (a
 * transação dele termina ou cai sozinha), mas a fila não espera mais por ele.
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @returns {Promise<T>}
 */
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new TweaksError(504, TIMEOUT_MESSAGE)),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * A primeira linha de um erro, curta, para o terminal do processo local (nunca vai na resposta).
 * @param {unknown} error
 * @returns {string}
 */
function logLine(error) {
  const text = error instanceof Error ? error.message : String(error);
  return (text.split("\n")[0] ?? "").slice(0, 200);
}

/**
 * @typedef {object} TweaksRequest
 * @property {string} method
 * @property {string} url o alvo da requisição (`/apply?x=1`)
 * @property {Record<string, string | string[] | undefined>} headers nomes em minúsculas
 * @property {AsyncIterable<Uint8Array | string> | null} [body]
 *
 * @typedef {object} TweaksResponse
 * @property {number} status
 * @property {Record<string, string>} headers
 * @property {string} body
 */

/**
 * @param {number} status
 * @param {unknown} payload
 * @param {Record<string, string>} [headers]
 * @returns {TweaksResponse}
 */
function json(status, payload, headers = {}) {
  return {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
    body: JSON.stringify(payload),
  };
}

/** Os caminhos e o método de cada rota. */
const ROUTES = Object.freeze({
  "/manifest": "GET",
  "/apply": "POST",
});

/**
 * Monta o tratador de requisições. `applyState(seed, sector)` é o `seedState` de verdade (o servidor o liga ao banco
 * visual); os testes passam um falso.
 * @param {object} options
 * @param {string} options.token o token esperado (32 hexadecimais)
 * @param {readonly import("./tweaks.mjs").TweakGroup[]} options.registry
 * @param {(seed: string) => boolean} options.hasSeed a semente existe em STATES?
 * @param {(seed: string, sector: string | undefined) => Promise<Record<string, unknown>>} options.applyState
 * @param {readonly string[]} [options.hosts]
 * @param {readonly string[]} [options.origins]
 * @param {readonly string[]} [options.sectors] os nomes de setor aceitos em `sector`
 * @param {number} [options.maxBodyBytes]
 * @param {number} [options.applyTimeoutMs] o prazo de cada `applyState` (padrão 60 s)
 * @param {(message: string) => void} [options.log]
 * @returns {(request: TweaksRequest) => Promise<TweaksResponse>}
 */
export function createTweaksHandler({
  token,
  registry,
  hasSeed,
  applyState,
  hosts = TWEAKS_HOSTS,
  origins = TWEAKS_ORIGINS,
  sectors = VISUAL_SECTORS.map((sector) => sector.name),
  maxBodyBytes = MAX_BODY_BYTES,
  applyTimeoutMs = APPLY_TIMEOUT_MS,
  log = () => {},
}) {
  if (!TOKEN_PATTERN.test(token)) {
    throw new Error("token dos tweaks inválido (32 hexadecimais)");
  }
  if (!Number.isFinite(applyTimeoutMs) || applyTimeoutMs <= 0) {
    throw new Error("prazo do apply inválido (milissegundos > 0)");
  }
  const index = indexRegistry(registry);
  const enqueue = createSerialQueue();

  /** @param {TweaksRequest} request */
  async function apply(request) {
    const length = header(request.headers, "content-length");
    if (length !== undefined) {
      if (!/^\d+$/.test(length)) {
        throw new TweaksError(400, "Content-Length inválido.");
      }
      if (Number(length) > maxBodyBytes) {
        throw new TweaksError(413, "Corpo grande demais.", {
          connection: "close",
        });
      }
    }
    const text = await readBodyText(request.body, maxBodyBytes);
    const { seed, sector } = parseApplyBody(text, sectors);
    const state = index.get(seed);
    if (!state || !hasSeed(seed)) {
      throw new TweaksError(400, "Estado desconhecido.");
    }
    /** @type {Record<string, unknown>} */
    let file;
    try {
      file = await enqueue(() =>
        withTimeout(applyState(seed, sector), applyTimeoutMs),
      );
    } catch (error) {
      log(`falhou ${seed}: ${logLine(error)}`);
      if (error instanceof TweaksError) throw error;
      const { status, message } = describeApplyError(error);
      throw new TweaksError(status, message);
    }
    const path = resolveTweakPath(state.path, file);
    log(`aplicado ${seed}`);
    return json(200, { ok: true, path });
  }

  /**
   * @param {TweaksRequest} request
   * @param {string} pathname
   */
  async function dispatch(request, pathname) {
    const method = request.method.toUpperCase();
    const route = Object.hasOwn(ROUTES, pathname)
      ? ROUTES[/** @type {keyof typeof ROUTES} */ (pathname)]
      : undefined;
    if (method === "OPTIONS") {
      if (!route) throw new TweaksError(404, "Rota desconhecida.");
      return {
        status: 204,
        headers: {
          "cache-control": "no-store",
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": `${TOKEN_HEADER}, content-type`,
          "access-control-max-age": "600",
        },
        body: "",
      };
    }
    if (!isTokenValid(token, header(request.headers, TOKEN_HEADER))) {
      throw new TweaksError(401, "Token ausente ou inválido.");
    }
    if (!route) throw new TweaksError(404, "Rota desconhecida.");
    if (method !== route) {
      throw new TweaksError(405, "Método não permitido.", { allow: route });
    }
    return pathname === "/manifest"
      ? json(200, buildManifest(registry, hasSeed))
      : apply(request);
  }

  return async function handle(request) {
    const origin = header(request.headers, "origin");
    const allowed = origin !== undefined && origins.includes(origin);
    /** @type {Record<string, string>} */
    const cors = { vary: "Origin" };
    if (allowed) cors["access-control-allow-origin"] = origin;
    try {
      const host = header(request.headers, "host");
      if (host === undefined || !hosts.includes(host.toLowerCase())) {
        throw new TweaksError(403, "Host não permitido.");
      }
      if (origin !== undefined && !allowed) {
        throw new TweaksError(403, "Origem não permitida.");
      }
      const target = typeof request.url === "string" ? request.url : "";
      const pathname = target.startsWith("/")
        ? (target.split(/[?#]/, 1)[0] ?? "")
        : "";
      const response = await dispatch(request, pathname);
      return { ...response, headers: { ...response.headers, ...cors } };
    } catch (error) {
      if (error instanceof TweaksError) {
        return json(
          error.status,
          { ok: false, error: error.message },
          { ...error.headers, ...cors },
        );
      }
      log(`erro interno: ${logLine(error)}`);
      return json(
        500,
        { ok: false, error: "Erro interno do processo de tweaks." },
        cors,
      );
    }
  };
}
