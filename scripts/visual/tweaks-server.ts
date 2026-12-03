// O processo local dos Tweaks (bun; spec do painel de estados): aplica um estado do app visual no banco visual a
// pedido do painel (src/components/visual/VisualTweaks.tsx) e devolve o caminho da tela. É um processo SEPARADO do
// app: o código de seed nunca entra no pacote do Next, e o painel é um cliente fino que só fala HTTP com este servidor.
//   bun run visual:tweaks      escuta só em 127.0.0.1:3203; deixe em segundo plano
// O banco é o PGlite da 54332 (bun run visual:db), conferido por assertVisualDbUrl ANTES de abrir qualquer conexão. O
// token (x-tweaks-token) vem do segredo do ambiente visual (tweaksToken.mjs), o mesmo que o env.sh dá ao app. Toda a
// lógica do contrato (Host, Origin, token, rota, corpo, fila, caminho) é de tweaksCore.mjs; aqui só o encaixe.
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";

import type { Pool } from "pg";

import { createDb, createPool } from "@/db/client";
import { defaultNow } from "./clockFile.mjs";
import {
  assertVisualDbUrl,
  FORBIDDEN_PORTS,
  parseCliArgs,
  VISUAL_DB_URL,
  VISUAL_TWEAKS_PORT,
} from "./config.mjs";
import { VISUAL_DB_FILES, visualDbDir, writeInsideSdd } from "./paths.mjs";
import { STATES, seedState } from "./seed/states/index";
import { REGISTRY } from "./tweaks.mjs";
import {
  createTweaksHandler,
  hostsFor,
  type TweaksRequest,
  type TweaksResponse,
} from "./tweaksCore.mjs";
import { readTweaksToken } from "./tweaksToken.mjs";

const USAGE = "uso: bun run visual:tweaks";
const LISTEN_HOST = "127.0.0.1";

export type TweaksDeps = {
  createPool: (connectionString: string) => Pool;
  createDb: typeof createDb;
  seedState: typeof seedState;
  now: () => Date;
  /** Grava o `state.json`, como o `visual:seed state`, para as outras ferramentas verem o estado de agora. */
  writeState: (file: unknown) => void;
};

const DEFAULT_DEPS: TweaksDeps = {
  createPool,
  createDb,
  seedState,
  now: () => defaultNow(),
  writeState: (file) =>
    writeInsideSdd(
      join(visualDbDir(), VISUAL_DB_FILES.state),
      `${JSON.stringify(file, null, 1)}\n`,
    ),
};

export type StartOptions = {
  /** Só os testes passam outra coisa que não a URL do banco visual (e ela é recusada). */
  dbUrl?: string;
  token?: string;
  /** 0 = uma porta livre (os testes); as proibidas (`FORBIDDEN_PORTS`) são recusadas. */
  port?: number;
  deps?: Partial<TweaksDeps>;
  log?: (message: string) => void;
};

export type RunningTweaks = {
  /** O endereço em que escuta de fato (sempre 127.0.0.1). */
  host: string;
  port: number;
  close: () => Promise<void>;
};

/**
 * Abre o banco visual. A guarda vem primeiro: URL que não é a do banco visual lança antes do `createPool`, e nenhuma
 * conexão é aberta.
 */
export function openTweaksDb(
  dbUrl: string,
  deps: Pick<TweaksDeps, "createPool" | "createDb"> = DEFAULT_DEPS,
) {
  const pool = deps.createPool(assertVisualDbUrl(dbUrl));
  return { pool, db: deps.createDb(pool), close: () => pool.end() };
}

/** O corpo da requisição sem destruir o fluxo ao parar de ler: o 413 ainda consegue responder. */
function bodyOf(req: IncomingMessage): AsyncIterable<Uint8Array> {
  return {
    [Symbol.asyncIterator]: () =>
      typeof req.iterator === "function"
        ? req.iterator({ destroyOnReturn: false })
        : req[Symbol.asyncIterator](),
  };
}

async function serve(
  handle: (request: TweaksRequest) => Promise<TweaksResponse>,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const response = await handle({
    method: req.method ?? "",
    url: req.url ?? "",
    headers: req.headers,
    body: bodyOf(req),
  });
  res.writeHead(response.status, response.headers);
  res.end(response.body);
}

/**
 * Sobe o servidor: escuta só em 127.0.0.1. Lança (e fecha o que abriu) em porta ocupada, segredo ausente, banco que
 * não é o visual e porta proibida.
 */
export async function startTweaksServer(
  options: StartOptions = {},
): Promise<RunningTweaks> {
  const port = options.port ?? VISUAL_TWEAKS_PORT;
  const log = options.log ?? (() => {});
  const deps: TweaksDeps = { ...DEFAULT_DEPS, ...options.deps };
  if (FORBIDDEN_PORTS.includes(port)) {
    throw new Error(`porta recusada: ${port} (é de outro processo)`);
  }
  const dbUrl = assertVisualDbUrl(options.dbUrl ?? VISUAL_DB_URL);
  const token = options.token ?? readTweaksToken();
  const database = openTweaksDb(dbUrl, deps);
  // Um cliente ocioso que perde a conexão (o banco reiniciou) emite 'error' no pool; sem ouvinte, o processo cai.
  database.pool.on?.("error", () =>
    log("aviso: o banco visual derrubou uma conexão"),
  );

  let handle: ((request: TweaksRequest) => Promise<TweaksResponse>) | undefined;
  const server: Server = createServer((req, res) => {
    if (!handle) {
      res.writeHead(503).end();
      return;
    }
    serve(handle, req, res).catch(() => {
      // O tratador já devolve toda falha como resposta; aqui só a escrita no socket pode falhar.
      res.destroy();
    });
  });

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, LISTEN_HOST, () => {
        server.off("error", reject);
        resolve();
      });
    });
  } catch (error) {
    await database.close().catch(() => undefined);
    const busy = (error as { code?: unknown } | null)?.code === "EADDRINUSE";
    throw busy
      ? new Error(
          `a porta ${port} já está ocupada (o visual:tweaks já está no ar?)`,
        )
      : error;
  }

  const { address, port: bound } = server.address() as AddressInfo;
  handle = createTweaksHandler({
    token,
    registry: REGISTRY,
    hasSeed: (seed) => Object.hasOwn(STATES, seed),
    hosts: hostsFor(bound),
    log,
    applyState: async (seed, sector) => {
      const file = await deps.seedState(database.db, seed, {
        sector,
        now: deps.now(),
      });
      try {
        deps.writeState(file);
      } catch {
        log("aviso: o state.json não foi gravado");
      }
      return file;
    },
  });

  return {
    host: address,
    port: bound,
    close: async () => {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections?.();
      });
      await database.close();
    },
  };
}

async function main(): Promise<void> {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  if (Object.keys(flags).length > 0 || positional.length > 0) {
    throw new Error(USAGE);
  }
  const running = await startTweaksServer({
    log: (message) => console.log(`visual:tweaks: ${message}`),
  });
  console.log(
    `tweaks prontos em http://${LISTEN_HOST}:${running.port} (o painel do app visual fala com ele; Ctrl+C para parar)`,
  );
  const shutdown = () => {
    running.close().finally(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

// `import.meta.main` é do Bun (no Node e no Vitest é `undefined`: importar este arquivo nos testes não sobe nada).
if ((import.meta as ImportMeta & { main?: boolean }).main) {
  main().catch((error: unknown) => {
    // Só a primeira linha: o erro do Drizzle traz o SQL e os parâmetros.
    const message =
      error instanceof Error ? error.message.split("\n")[0] : String(error);
    console.error(`visual:tweaks: ${message}`);
    process.exitCode = 1;
  });
}
