import type { PGlite } from "@electric-sql/pglite";
import { afterEach, describe, expect, it } from "vitest";

import {
  applyMigration,
  migratedTo,
  migrationFile,
  statementsOf,
} from "../../../test/migrations";
import { sqlErrorOf } from "../../../test/sqlError";

// Aplica 0000–0006 (o banco como está em produção antes do onboarding), insere setores "de antes" e
// aplica a 0007 por cima: é o que o db:migrate faz no Neon.
const BEFORE_ONBOARDING = [
  "0000",
  "0001",
  "0002",
  "0003",
  "0004",
  "0005",
  "0006",
] as const;

const SECTOR = "00000000-0000-4000-8000-0000000000bb";

// A coluna é `timestamp` sem fuso em UTC: o oráculo olha a janela de agora em UTC, não o relógio do JS.
const NOW_WINDOW = `setup_completed_at > (now() AT TIME ZONE 'UTC') - interval '5 minutes'
  AND setup_completed_at <= (now() AT TIME ZONE 'UTC') + interval '1 minute'`;

describe("migração 0007 (configuração da operação) sobre os dados da 0006", () => {
  let client: PGlite | undefined;

  afterEach(async () => {
    await client?.close();
    client = undefined;
  });

  async function dbBeforeOnboarding(inserts = ""): Promise<PGlite> {
    const created = await migratedTo(BEFORE_ONBOARDING);
    client = created;
    if (inserts !== "") await created.exec(inserts);
    return created;
  }

  async function settings(pg: PGlite) {
    const { rows } = await pg.query<{
      id: string;
      completed: boolean;
      recent: boolean;
      has_updated_at: boolean;
    }>(
      `SELECT id,
              setup_completed_at IS NOT NULL AS completed,
              coalesce(${NOW_WINDOW}, false) AS recent,
              updated_at IS NOT NULL AS has_updated_at
       FROM operation_settings`,
    );
    return rows;
  }

  it("o SQL editado segue a ordem: a tabela, depois a linha única", () => {
    const statements = statementsOf(migrationFile("0007"));

    expect(statements).toHaveLength(2);
    expect(statements[0]).toMatch(/^CREATE TABLE "operation_settings"/);
    expect(statements[0]).toContain('"operation_settings_singleton" CHECK');
    expect(statements[1]).toMatch(/^INSERT INTO "operation_settings"/);
    expect(statements[1]).toContain('EXISTS (SELECT 1 FROM "sector")');
    expect(statements[1]).toContain("AT TIME ZONE 'UTC'");
  });

  it("banco com setores: a linha única nasce com a configuração concluída agora (UTC)", async () => {
    const pg = await dbBeforeOnboarding(`
      INSERT INTO sector (id, name, color) VALUES ('${SECTOR}', 'ULD', 'lilac');
    `);

    await applyMigration(pg, migrationFile("0007"));

    expect(await settings(pg)).toEqual([
      {
        id: "operation",
        completed: true,
        recent: true,
        has_updated_at: true,
      },
    ]);
  });

  it("um setor inativo também conta: a operação já foi configurada à mão", async () => {
    const pg = await dbBeforeOnboarding(`
      INSERT INTO sector (id, name, color, active) VALUES ('${SECTOR}', 'ULD', 'lilac', false);
    `);

    await applyMigration(pg, migrationFile("0007"));

    expect(await settings(pg)).toMatchObject([{ completed: true }]);
  });

  it("vários setores: continua uma linha só", async () => {
    const pg = await dbBeforeOnboarding(`
      INSERT INTO sector (name, color) VALUES ('ULD', 'lilac'), ('Carga', 'peach'), ('Doca', 'sky');
    `);

    await applyMigration(pg, migrationFile("0007"));

    const rows = await settings(pg);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: "operation", completed: true });
  });

  it("banco sem setores (a produção nasce assim): a linha única existe e fica sem data", async () => {
    const pg = await dbBeforeOnboarding();

    await applyMigration(pg, migrationFile("0007"));

    expect(await settings(pg)).toEqual([
      {
        id: "operation",
        completed: false,
        recent: false,
        has_updated_at: true,
      },
    ]);
  });

  it("só gente e convites, sem nenhum setor, não contam como operação configurada", async () => {
    const pg = await dbBeforeOnboarding(`
      INSERT INTO "user" (id, name, email, role)
        VALUES ('u-admin', 'Admin Teste', 'admin@example.test', 'admin');
    `);

    await applyMigration(pg, migrationFile("0007"));

    expect(await settings(pg)).toMatchObject([{ completed: false }]);
  });

  describe("depois da migração", () => {
    async function migrated(inserts = ""): Promise<PGlite> {
      const pg = await dbBeforeOnboarding(inserts);
      await applyMigration(pg, migrationFile("0007"));
      return pg;
    }

    it("a tabela tem as três colunas, só a data é anulável, e o id nasce 'operation'", async () => {
      const pg = await migrated();

      const { rows } = await pg.query(
        `SELECT column_name, is_nullable, column_default FROM information_schema.columns
         WHERE table_name = 'operation_settings' ORDER BY column_name`,
      );
      expect(rows).toEqual([
        {
          column_name: "id",
          is_nullable: "NO",
          column_default: "'operation'::text",
        },
        {
          column_name: "setup_completed_at",
          is_nullable: "YES",
          column_default: null,
        },
        {
          column_name: "updated_at",
          is_nullable: "NO",
          column_default: "now()",
        },
      ]);
    });

    it("o singleton não aceita uma segunda linha: o mesmo id é 23505 e outro id é 23514", async () => {
      const pg = await migrated();

      expect(
        (
          await sqlErrorOf(
            pg.query(`INSERT INTO operation_settings DEFAULT VALUES`),
          )
        ).code,
      ).toBe("23505");
      expect(
        await sqlErrorOf(
          pg.query(`INSERT INTO operation_settings (id) VALUES ('outra')`),
        ),
      ).toEqual({ code: "23514", constraint: "operation_settings_singleton" });
      const { rows } = await pg.query(
        `SELECT count(*)::int AS n FROM operation_settings`,
      );
      expect(rows).toEqual([{ n: 1 }]);
    });

    it("não dá para renomear a única linha para outro id (o CHECK vale no UPDATE)", async () => {
      const pg = await migrated();

      expect(
        await sqlErrorOf(
          pg.query(`UPDATE operation_settings SET id = 'outra'`),
        ),
      ).toEqual({ code: "23514", constraint: "operation_settings_singleton" });
    });

    it("com a linha apagada (o resetDb dos testes), reinserir com o id padrão volta a funcionar", async () => {
      const pg = await migrated();
      await pg.exec(`DELETE FROM operation_settings`);

      await pg.exec(`INSERT INTO operation_settings DEFAULT VALUES`);

      expect(await settings(pg)).toMatchObject([
        { id: "operation", completed: false },
      ]);
    });

    it("gravar a data e voltar a ler dá o mesmo instante", async () => {
      const pg = await migrated();

      await pg.exec(
        `UPDATE operation_settings SET setup_completed_at = '2026-12-03 10:30:00'`,
      );

      const { rows } = await pg.query<{ at: string }>(
        `SELECT to_char(setup_completed_at, 'YYYY-MM-DD HH24:MI:SS') AS at FROM operation_settings`,
      );
      expect(rows).toEqual([{ at: "2026-12-03 10:30:00" }]);
    });
  });
});
