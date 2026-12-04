import { DEMO_ENV_FLAG } from "./constants";

type RawEnv = Record<string, string | undefined>;

// O modo demo só liga com `CLOSERY_DEMO=1` exato. Lida a cada chamada (nunca no escopo do módulo), para o mesmo
// build servir produção e demo e para o teste trocar o ambiente. Em página, leia depois de `await connection()`
// (Cache Components congela o que é lido durante o prerender).
export function isDemoMode(env: RawEnv = process.env): boolean {
  return env[DEMO_ENV_FLAG] === "1";
}
