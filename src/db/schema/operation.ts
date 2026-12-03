import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// A configuração da operação inteira, numa linha só (singleton: o id é sempre 'operation', e o CHECK
// impede uma segunda linha). `setupCompletedAt` nulo = o primeiro administrador ainda não concluiu a
// configuração inicial (`/configuracao`); grava-se uma vez e nunca volta a nulo. Linha ausente (um
// banco recém-migrado e vazio, ou os testes depois do `resetDb`) vale o mesmo que nulo: quem lê
// (`getSetupCompletedAt`) não depende de a linha existir.
//
// `timestamp` sem fuso, em UTC, como `user.profile_completed_at`: o Drizzle grava e lê pelo `toISOString`.
export const operationSettings = pgTable(
  "operation_settings",
  {
    id: text("id").primaryKey().default("operation"),
    setupCompletedAt: timestamp("setup_completed_at"),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    check("operation_settings_singleton", sql`${table.id} = 'operation'`),
  ],
);

export const OPERATION_SETTINGS_ID = "operation";
