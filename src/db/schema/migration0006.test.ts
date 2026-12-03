import { createHash } from "node:crypto";

import type { PGlite } from "@electric-sql/pglite";
import { afterEach, describe, expect, it } from "vitest";

import { AVATAR_BG_PALETTE, comboFromStored } from "@/lib/avatarParts";

import {
  applyMigration,
  migratedTo,
  migrationFile,
  statementsOf,
} from "../../../test/migrations";
import { sqlErrorOf } from "../../../test/sqlError";

// Aplica 0000–0005 (o banco como está em produção antes do avatar), insere pessoas "de antes" e
// aplica a 0006 por cima: é o que o db:migrate faz no Neon.
const BEFORE_AVATAR = ["0000", "0001", "0002", "0003", "0004", "0005"] as const;

const PAGE = "00000000-0000-4000-8000-0000000000aa";

// Um oráculo escrito aqui, em JS, sem olhar a SQL da migração: o rosto sai dos bytes do md5 do id.
function faceOf(id: string): string {
  const h = createHash("md5").update(id).digest();
  const two = (n: number) => String(n).padStart(2, "0");
  const beard = h.readUInt8(5) % 2 === 0 ? 0 : 1 + (h.readUInt8(6) % 12);
  const glasses = h.readUInt8(7) % 2 === 0 ? 0 : 1 + (h.readUInt8(8) % 11);
  return [
    1 + (h.readUInt8(0) % 30),
    1 + (h.readUInt8(1) % 5),
    1 + (h.readUInt8(2) % 13),
    1 + (h.readUInt8(3) % 20),
    1 + (h.readUInt8(4) % 30),
    beard,
    glasses,
    1 + (h.readUInt8(9) % 25),
  ]
    .map(two)
    .join("-");
}

// O fundo: parte de uma base que só depende do rosto e soma a posição da pessoa entre as do mesmo rosto.
function backgroundOf(face: string, position: number): string {
  const base = createHash("md5").update(face).digest().readUInt8(0) % 16;
  return AVATAR_BG_PALETTE[(base + position) % 16] ?? "";
}

function userId(n: number): string {
  return `u-${String(n).padStart(4, "0")}`;
}

function insertUserSql(
  id: string,
  options: { createdAt?: string; deactivated?: boolean } = {},
): string {
  const createdAt = options.createdAt ?? "2026-01-01T00:00:00Z";
  return `INSERT INTO "user" (id, name, email, role, created_at, deactivated_at)
    VALUES ('${id}', 'Pessoa ${id}', '${id}@example.test', 'admin', '${createdAt}', ${options.deactivated ? "now()" : "NULL"});`;
}

// Acha, de forma determinística, dois ids diferentes cujo md5 dá o mesmo rosto (o oráculo acima).
function twoIdsWithTheSameFace(): {
  first: string;
  second: string;
  face: string;
} {
  const seen = new Map<string, string>();
  for (let i = 0; i < 2_000_000; i++) {
    const id = `colide-${i}`;
    const face = faceOf(id);
    const previous = seen.get(face);
    if (previous !== undefined) return { first: previous, second: id, face };
    seen.set(face, id);
  }
  throw new Error("nenhum par com o mesmo rosto encontrado");
}

describe(
  "migração 0006 (avatar e perfil concluído) sobre os dados da 0005",
  {
    timeout: 120_000,
  },
  () => {
    let client: PGlite | undefined;

    afterEach(async () => {
      await client?.close();
      client = undefined;
    });

    async function dbBeforeAvatar(inserts = ""): Promise<PGlite> {
      const created = await migratedTo(BEFORE_AVATAR);
      client = created;
      if (inserts !== "") await created.exec(inserts);
      return created;
    }

    async function avatars(
      pg: PGlite,
    ): Promise<{ id: string; face: string | null; bg: string | null }[]> {
      const { rows } = await pg.query<{
        id: string;
        face: string | null;
        bg: string | null;
      }>(
        `SELECT id, avatar_face AS face, avatar_bg AS bg FROM "user" ORDER BY created_at, id`,
      );
      return rows;
    }

    it("o SQL editado segue a ordem: colunas anuláveis, preenchimento, perfil concluído, índice único e CHECKs", () => {
      const statements = statementsOf(migrationFile("0006"));

      expect(statements).toHaveLength(9);
      expect(statements[0]).toBe(
        'ALTER TABLE "user" ADD COLUMN "avatar_face" text;',
      );
      expect(statements[1]).toBe(
        'ALTER TABLE "user" ADD COLUMN "avatar_bg" text;',
      );
      expect(statements[2]).toBe(
        'ALTER TABLE "user" ADD COLUMN "profile_completed_at" timestamp;',
      );
      expect(statements[3]).toMatch(/^WITH "faces" AS /);
      expect(statements[3]).toContain("md5(");
      expect(statements[3]).toContain("row_number() OVER");
      expect(statements[3]).toContain('ORDER BY "created_at", "id"');
      expect(statements[4]).toMatch(
        /^UPDATE "user" SET "profile_completed_at" = /,
      );
      expect(statements[5]).toMatch(
        /^CREATE UNIQUE INDEX "user_avatar_combo_unique" ON "user"/,
      );
      for (const constraint of [
        "user_avatar_both_or_none",
        "user_avatar_face_format",
        "user_avatar_bg_format",
      ]) {
        expect(
          statements.some((statement) =>
            statement.startsWith(
              `ALTER TABLE "user" ADD CONSTRAINT "${constraint}" CHECK`,
            ),
          ),
          constraint,
        ).toBe(true);
      }
    });

    it("a paleta da migração é a do catálogo (mesmos 16 fundos, na mesma ordem)", () => {
      const backfill = statementsOf(migrationFile("0006"))[3] ?? "";
      const inSql = [
        ...(backfill.match(/ARRAY\[([^\]]*)\]/)?.[1] ?? "").matchAll(
          /'([^']*)'/g,
        ),
      ].map((match) => match[1]);
      expect(inSql).toEqual([...AVATAR_BG_PALETTE]);
    });

    it("quem já existe ganha rosto e fundo do catálogo, todos únicos, e o perfil concluído", async () => {
      const count = 300;
      const inserts = Array.from({ length: count }, (_, i) =>
        insertUserSql(userId(i), {
          createdAt: `2026-01-${String((i % 28) + 1).padStart(2, "0")}T00:00:00Z`,
        }),
      ).join("\n");
      const pg = await dbBeforeAvatar(inserts);

      await applyMigration(pg, migrationFile("0006"));

      const rows = await avatars(pg);
      expect(rows).toHaveLength(count);
      for (const row of rows) {
        expect(row.face, row.id).not.toBeNull();
        expect(row.bg, row.id).not.toBeNull();
        // O rosto e o fundo valem para o catálogo (as partes no intervalo, o fundo na paleta).
        expect(
          comboFromStored(row.face ?? "", row.bg ?? ""),
          `${row.id}: ${row.face} / ${row.bg}`,
        ).not.toBeNull();
        expect(row.face).toBe(faceOf(row.id));
      }
      const combos = new Set(rows.map((row) => `${row.face}|${row.bg}`));
      expect(combos.size).toBe(count);

      const { rows: completed } = await pg.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM "user"
         WHERE profile_completed_at IS NOT NULL
           AND profile_completed_at > (now() AT TIME ZONE 'UTC') - interval '5 minutes'
           AND profile_completed_at <= (now() AT TIME ZONE 'UTC') + interval '1 minute'`,
      );
      expect(completed).toEqual([{ n: count }]);
    });

    it("duas pessoas com o mesmo rosto recebem fundos diferentes, na ordem de created_at", async () => {
      const { first, second, face } = twoIdsWithTheSameFace();
      const pg = await dbBeforeAvatar(`
        ${insertUserSql(second, { createdAt: "2026-02-02T00:00:00Z" })}
        ${insertUserSql(first, { createdAt: "2026-02-01T00:00:00Z" })}
      `);

      await applyMigration(pg, migrationFile("0006"));

      const byId = Object.fromEntries(
        (await avatars(pg)).map((row) => [row.id, row]),
      );
      expect(byId[first]?.face).toBe(face);
      expect(byId[second]?.face).toBe(face);
      // A mais antiga fica na posição 0, a outra na seguinte.
      expect(byId[first]?.bg).toBe(backgroundOf(face, 0));
      expect(byId[second]?.bg).toBe(backgroundOf(face, 1));
      expect(byId[first]?.bg).not.toBe(byId[second]?.bg);
    });

    it("com o mesmo created_at o desempate é pelo id (resultado estável)", async () => {
      const { first, second, face } = twoIdsWithTheSameFace();
      const [lower, higher] = [first, second].sort();
      const pg = await dbBeforeAvatar(`
        ${insertUserSql(higher ?? "", { createdAt: "2026-03-01T00:00:00Z" })}
        ${insertUserSql(lower ?? "", { createdAt: "2026-03-01T00:00:00Z" })}
      `);

      await applyMigration(pg, migrationFile("0006"));

      const byId = Object.fromEntries(
        (await avatars(pg)).map((row) => [row.id, row]),
      );
      expect(byId[lower ?? ""]?.bg).toBe(backgroundOf(face, 0));
      expect(byId[higher ?? ""]?.bg).toBe(backgroundOf(face, 1));
    });

    it("rosto igual para 16 pessoas dá os 16 fundos, todos diferentes; a 17ª derruba a migração", async () => {
      // Não há como fabricar 16 ids com o mesmo md5: o mesmo preenchimento roda com o md5 do id trocado
      // pelo de uma constante, o que põe todo mundo no mesmo rosto.
      const statements = statementsOf(migrationFile("0006"));
      const addColumns = statements.slice(0, 3);
      const backfill = statements[3] ?? "";
      const createIndex = statements[5] ?? "";
      const sameFace = backfill.replace(
        'md5("user"."id")',
        "md5('mesmo-rosto')",
      );
      expect(sameFace).not.toBe(backfill);

      const people = (count: number) =>
        Array.from({ length: count }, (_, i) =>
          insertUserSql(userId(i), {
            createdAt: `2026-04-${String(i + 1).padStart(2, "0")}T00:00:00Z`,
          }),
        ).join("\n");

      async function backfilled(count: number): Promise<PGlite> {
        const pg = await dbBeforeAvatar(people(count));
        for (const statement of addColumns) await pg.exec(statement);
        await pg.exec(sameFace);
        return pg;
      }

      const sixteen = await backfilled(16);
      const rows = await avatars(sixteen);
      expect(new Set(rows.map((row) => row.face)).size).toBe(1);
      expect(new Set(rows.map((row) => row.bg)).size).toBe(16);
      await sixteen.exec(createIndex);
      await sixteen.close();
      client = undefined;

      const seventeen = await backfilled(17);
      expect((await sqlErrorOf(seventeen.exec(createIndex))).code).toBe(
        "23505",
      );
    });

    it("pessoa desativada e operador com setor também ganham avatar e perfil concluído; nome, e-mail, papel e setor ficam como estavam", async () => {
      const pg = await dbBeforeAvatar(`
        INSERT INTO sector (id, name, color, created_at) VALUES ('${PAGE}', 'ULD', 'lilac', '2026-01-01T00:00:00Z');
        INSERT INTO "user" (id, name, email, role, sector_id, created_at)
          VALUES ('u-ana', 'Ana Teste', 'ana@example.test', 'operator', '${PAGE}', '2026-01-02T00:00:00Z');
        ${insertUserSql("u-diego", { createdAt: "2026-01-03T00:00:00Z", deactivated: true })}
      `);

      await applyMigration(pg, migrationFile("0006"));

      const { rows } = await pg.query(
        `SELECT id, name, email, role, sector_id, (deactivated_at IS NOT NULL) AS deactivated,
                (avatar_face IS NOT NULL AND avatar_bg IS NOT NULL) AS has_avatar,
                (profile_completed_at IS NOT NULL) AS completed
         FROM "user" ORDER BY id`,
      );
      expect(rows).toEqual([
        {
          id: "u-ana",
          name: "Ana Teste",
          email: "ana@example.test",
          role: "operator",
          sector_id: PAGE,
          deactivated: false,
          has_avatar: true,
          completed: true,
        },
        {
          id: "u-diego",
          name: "Pessoa u-diego",
          email: "u-diego@example.test",
          role: "admin",
          sector_id: null,
          deactivated: true,
          has_avatar: true,
          completed: true,
        },
      ]);
    });

    it("banco sem nenhuma pessoa migra sem erro", async () => {
      const pg = await dbBeforeAvatar();

      await applyMigration(pg, migrationFile("0006"));

      const { rows } = await pg.query(`SELECT count(*)::int AS n FROM "user"`);
      expect(rows).toEqual([{ n: 0 }]);
    });

    describe("depois da migração", () => {
      async function migrated(): Promise<PGlite> {
        const pg = await dbBeforeAvatar();
        await applyMigration(pg, migrationFile("0006"));
        return pg;
      }

      function insertWith(
        pg: PGlite,
        id: string,
        face: string | null,
        bg: string | null,
      ) {
        return pg.query(
          `INSERT INTO "user" (id, name, email, role, avatar_face, avatar_bg)
           VALUES ($1, 'Pessoa', $1 || '@example.test', 'admin', $2, $3)`,
          [id, face, bg],
        );
      }

      it("o usuário novo nasce sem avatar e com o perfil por completar", async () => {
        const pg = await migrated();
        await pg.exec(insertUserSql("u-novo"));

        const { rows } = await pg.query(
          `SELECT avatar_face, avatar_bg, profile_completed_at FROM "user"`,
        );
        expect(rows).toEqual([
          { avatar_face: null, avatar_bg: null, profile_completed_at: null },
        ]);
      });

      it("as colunas são anuláveis e sem valor padrão", async () => {
        const pg = await migrated();
        const { rows } = await pg.query(
          `SELECT column_name, is_nullable, column_default FROM information_schema.columns
           WHERE table_name = 'user'
             AND column_name IN ('avatar_face', 'avatar_bg', 'profile_completed_at')
           ORDER BY column_name`,
        );
        expect(rows).toEqual([
          {
            column_name: "avatar_bg",
            is_nullable: "YES",
            column_default: null,
          },
          {
            column_name: "avatar_face",
            is_nullable: "YES",
            column_default: null,
          },
          {
            column_name: "profile_completed_at",
            is_nullable: "YES",
            column_default: null,
          },
        ]);
      });

      it("nulos não conflitam: várias pessoas sem avatar convivem", async () => {
        const pg = await migrated();
        for (let i = 0; i < 5; i++) await insertWith(pg, userId(i), null, null);

        const { rows } = await pg.query(
          `SELECT count(*)::int AS n FROM "user"`,
        );
        expect(rows).toEqual([{ n: 5 }]);
      });

      it("o índice único recusa a mesma combinação (rosto + fundo) com 23505 e o nome do índice", async () => {
        const pg = await migrated();
        await insertWith(pg, "u-a", "11-03-08-02-20-00-00-06", "ffd5dc");

        expect(
          await sqlErrorOf(
            insertWith(pg, "u-b", "11-03-08-02-20-00-00-06", "ffd5dc"),
          ),
        ).toEqual({ code: "23505", constraint: "user_avatar_combo_unique" });
        const { rows } = await pg.query(
          `SELECT count(*)::int AS n FROM "user"`,
        );
        expect(rows).toEqual([{ n: 1 }]);
      });

      it("o mesmo rosto com outro fundo passa, e o mesmo fundo com outro rosto também", async () => {
        const pg = await migrated();
        await insertWith(pg, "u-a", "11-03-08-02-20-00-00-06", "ffd5dc");
        await insertWith(pg, "u-b", "11-03-08-02-20-00-00-06", "c0aede");
        await insertWith(pg, "u-c", "12-03-08-02-20-00-00-06", "ffd5dc");

        const { rows } = await pg.query(
          `SELECT count(*)::int AS n FROM "user"`,
        );
        expect(rows).toEqual([{ n: 3 }]);
      });

      it("trocar o avatar para a combinação de outra pessoa é recusado, e para uma livre passa", async () => {
        const pg = await migrated();
        await insertWith(pg, "u-a", "11-03-08-02-20-00-00-06", "ffd5dc");
        await insertWith(pg, "u-b", "11-03-08-02-20-00-00-06", "c0aede");

        expect(
          (
            await sqlErrorOf(
              pg.query(
                `UPDATE "user" SET avatar_bg = 'ffd5dc' WHERE id = 'u-b'`,
              ),
            )
          ).code,
        ).toBe("23505");
        await pg.query(
          `UPDATE "user" SET avatar_bg = 'b6e3f4' WHERE id = 'u-b'`,
        );
      });

      it("só rosto ou só fundo preenchido é recusado (23514, user_avatar_both_or_none)", async () => {
        const pg = await migrated();

        expect(
          await sqlErrorOf(
            insertWith(pg, "u-a", "11-03-08-02-20-00-00-06", null),
          ),
        ).toEqual({ code: "23514", constraint: "user_avatar_both_or_none" });
        expect(await sqlErrorOf(insertWith(pg, "u-b", null, "ffd5dc"))).toEqual(
          { code: "23514", constraint: "user_avatar_both_or_none" },
        );
        const { rows } = await pg.query(
          `SELECT count(*)::int AS n FROM "user"`,
        );
        expect(rows).toEqual([{ n: 0 }]);
      });

      it.each([
        ["curta", "11-03-08-02-20-00-00"],
        ["com grupo a mais", "11-03-08-02-20-00-00-06-01"],
        ["com letras", "aa-03-08-02-20-00-00-06"],
        ["sem hífen", "1103080220000006"],
        ["com sublinhado", "11_03_08_02_20_00_00_06"],
        ["com espaço no começo", " 11-03-08-02-20-00-00-06"],
        ["com quebra de linha no fim", "11-03-08-02-20-00-00-06\n"],
        ["com um dígito por grupo", "1-3-8-2-20-0-0-6"],
        ["vazia", ""],
      ])("a chave do rosto %s é recusada (user_avatar_face_format)", async (_name, face) => {
        const pg = await migrated();

        expect(await sqlErrorOf(insertWith(pg, "u-a", face, "ffd5dc"))).toEqual(
          {
            code: "23514",
            constraint: "user_avatar_face_format",
          },
        );
      });

      it.each([
        ["com #", "#b6e3f4"],
        ["em maiúsculas", "B6E3F4"],
        ["curto", "b6e3f"],
        ["longo", "b6e3f4a"],
        ["fora do hex", "gggggg"],
        ["vazio", ""],
      ])("o fundo %s é recusado (user_avatar_bg_format)", async (_name, bg) => {
        const pg = await migrated();

        expect(
          await sqlErrorOf(
            insertWith(pg, "u-a", "11-03-08-02-20-00-00-06", bg),
          ),
        ).toEqual({ code: "23514", constraint: "user_avatar_bg_format" });
      });

      it("os extremos do catálogo e cada fundo da paleta passam nos CHECKs", async () => {
        const pg = await migrated();
        let n = 0;
        for (const bg of AVATAR_BG_PALETTE) {
          await insertWith(pg, userId(n++), "01-01-01-01-01-00-00-01", bg);
        }
        await insertWith(pg, userId(n++), "30-05-13-20-30-12-11-25", "b6e3f4");

        const { rows } = await pg.query(
          `SELECT count(*)::int AS n FROM "user"`,
        );
        expect(rows).toEqual([{ n: 17 }]);
      });

      it("remover o avatar (os dois voltam a nulo) libera a combinação para outra pessoa", async () => {
        const pg = await migrated();
        await insertWith(pg, "u-a", "11-03-08-02-20-00-00-06", "ffd5dc");
        await pg.query(
          `UPDATE "user" SET avatar_face = NULL, avatar_bg = NULL WHERE id = 'u-a'`,
        );

        await insertWith(pg, "u-b", "11-03-08-02-20-00-00-06", "ffd5dc");
        const { rows } = await pg.query(
          `SELECT count(*)::int AS n FROM "user"`,
        );
        expect(rows).toEqual([{ n: 2 }]);
      });
    });
  },
);
