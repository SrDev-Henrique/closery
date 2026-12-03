// CLI do seed visual (bun; spec §5.3). Banco: o PGlite da 54332 (bun run visual:db), conferido por
// assertVisualDbUrl antes de abrir a conexão. Grava em .git/sdd/visual-db/ e nunca imprime token.
//   bun run visual:seed base                                   -> world.json
//   bun run visual:seed state <tela>:<estado> [--setor=<nome>]  -> state.json
//   bun run visual:seed reopen-invites                         -> reabre os convites não usados
//   bun run visual:seed profiles                               -> perfil concluído e avatar único das 4 pessoas
//   bun run visual:seed avatars                                -> avatars.json (o avatar de cada pessoa do mundo base)
import { join } from "node:path";

import { isNull } from "drizzle-orm";

import { createDb, createPool } from "@/db/client";
import { invite } from "@/db/schema/invites";
import { defaultNow } from "../clockFile.mjs";
import { assertVisualDbUrl, parseCliArgs, VISUAL_DB_URL } from "../config.mjs";
import { VISUAL_DB_FILES, visualDbDir, writeInsideSdd } from "../paths.mjs";
import { VISUAL_PEOPLE } from "../vocabulary.mjs";
import { visualPersonAvatarUri } from "./avatarArt";
import { VISUAL_PERSON_KEYS } from "./profiles";
import { STATES, seedState } from "./states/index";
import {
  type PersonKey,
  restoreVisualProfiles,
  type SeedDb,
  seedBase,
  userIdByEmail,
} from "./world";

const USAGE =
  "uso: bun run visual:seed base | state <tela>:<estado> [--setor=<nome>] | reopen-invites | profiles | avatars";

function writeVisualJson(name: string, value: unknown): void {
  writeInsideSdd(
    join(visualDbDir(), name),
    `${JSON.stringify(value, null, 1)}\n`,
  );
}

async function runCommand(
  db: SeedDb,
  command: string | undefined,
  args: string[],
  setor: string | true | undefined,
  now: string | undefined,
): Promise<void> {
  if (setor !== undefined && command !== "state") throw new Error(USAGE);
  if (now !== undefined && command !== "state") throw new Error(USAGE);

  if (command === "base" && args.length === 0) {
    const world = await seedBase(db);
    writeVisualJson(VISUAL_DB_FILES.world, world);
    console.log(
      `mundo pronto: ${Object.keys(world.sectors).length} setores e ${Object.keys(world.invites).length} convites (em .git/sdd/visual-db/${VISUAL_DB_FILES.world})`,
    );
    return;
  }

  if (command === "state" && args.length === 1) {
    const [name] = args;
    if (!name || !Object.hasOwn(STATES, name)) {
      throw new Error(
        `estado desconhecido: ${String(name)} (estados: ${Object.keys(STATES).join(", ")})`,
      );
    }
    if (setor === true || setor === "") {
      throw new Error("--setor precisa do nome do setor");
    }
    const file = await seedState(db, name, {
      sector: setor === "" ? undefined : setor,
      now: now === undefined || now === "" ? defaultNow() : new Date(now),
    });
    writeVisualJson(VISUAL_DB_FILES.state, file);
    console.log(`estado ${name} pronto (setor ${file.sector})`);
    return;
  }

  if (command === "reopen-invites" && args.length === 0) {
    const rows = await db
      .update(invite)
      .set({ cancelledAt: null })
      .where(isNull(invite.usedAt))
      .returning({ id: invite.id });
    console.log(`convites reabertos: ${rows.length}`);
    return;
  }

  // O perfil concluído e o avatar único das quatro pessoas (o `visual:people` roda isto logo depois do cadastro): sem
  // eles o app visual levaria a Ana a /perfil/configurar. Idempotente, e o `resetVariable` de todo estado faz o mesmo.
  if (command === "profiles" && args.length === 0) {
    for (const key of VISUAL_PERSON_KEYS) {
      await userIdByEmail(db, VISUAL_PEOPLE[key].email);
    }
    await db.transaction((tx) => restoreVisualProfiles(tx));
    console.log(`perfis concluídos: ${VISUAL_PERSON_KEYS.join(", ")}`);
    return;
  }

  // O avatar do mundo base de cada pessoa, desenhado da combinação (a mesma que `profiles` e todo estado gravam):
  // não precisa do banco nem das pessoas cadastradas. Os estados `perfil:*` mexem nas combinações, e as cópias do
  // protótipo não os usam.
  if (command === "avatars" && args.length === 0) {
    const avatars = {} as Record<PersonKey, string>;
    for (const key of VISUAL_PERSON_KEYS) {
      avatars[key] = visualPersonAvatarUri(key);
    }
    writeVisualJson(VISUAL_DB_FILES.avatars, avatars);
    console.log(`avatares: ${Object.keys(avatars).join(", ")}`);
    return;
  }

  throw new Error(USAGE);
}

async function main(): Promise<void> {
  const { flags, positional } = parseCliArgs(process.argv.slice(2));
  const unknown = Object.keys(flags).filter(
    (name) => name !== "setor" && name !== "now",
  );
  if (unknown.length > 0) throw new Error(USAGE);
  const [command, ...args] = positional;
  const pool = createPool(assertVisualDbUrl(VISUAL_DB_URL));
  try {
    const nowValue = typeof flags.now === "string" ? flags.now : undefined;
    await runCommand(createDb(pool), command, args, flags.setor, nowValue);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  // Só a mensagem: o erro do Drizzle traz o SQL e os parâmetros.
  const message =
    error instanceof Error ? error.message.split("\n")[0] : String(error);
  console.error(`visual:seed: ${message}`);
  process.exitCode = 1;
});
