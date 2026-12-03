import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { ROLES } from "@/lib/roles";

import { sector } from "./sectors";

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text("image"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    role: text("role", { enum: ROLES }).default("operator").notNull(),
    sectorId: uuid("sector_id").references(() => sector.id, {
      onDelete: "restrict",
    }),
    deactivatedAt: timestamp("deactivated_at"),
    // Avatar montado pela pessoa: `avatarFace` é a chave canônica das oito partes do rosto
    // (`src/lib/avatarParts.ts`, ex.: `11-03-08-02-20-00-00-06`; `00` = sem barba/óculos) e
    // `avatarBg` é o fundo (hex sem `#`, um dos 16 da paleta). As duas nulas = sem avatar (a
    // equipe vê as iniciais). Rosto e fundo juntos são únicos na equipe (índice abaixo).
    avatarFace: text("avatar_face"),
    avatarBg: text("avatar_bg"),
    // Nulo = a pessoa ainda não passou pela tela "Configurar perfil" (primeiro acesso). Grava-se
    // uma vez e nunca volta a nulo.
    profileCompletedAt: timestamp("profile_completed_at"),
  },
  (table) => [
    index("user_sector_id_idx").on(table.sectorId),
    // Nulo não conflita: quem não tem avatar não disputa combinação com ninguém.
    uniqueIndex("user_avatar_combo_unique").on(
      table.avatarFace,
      table.avatarBg,
    ),
    check("user_role_valid", sql`${table.role} in ('admin', 'operator')`),
    check(
      "user_operator_needs_sector",
      sql`${table.role} = 'admin' or ${table.sectorId} is not null`,
    ),
    check(
      "user_avatar_both_or_none",
      sql`(${table.avatarFace} is null) = (${table.avatarBg} is null)`,
    ),
    check(
      "user_avatar_face_format",
      sql`${table.avatarFace} is null or ${table.avatarFace} ~ '^[0-9]{2}(-[0-9]{2}){7}$'`,
    ),
    check(
      "user_avatar_bg_format",
      sql`${table.avatarBg} is null or ${table.avatarBg} ~ '^[0-9a-f]{6}$'`,
    ),
  ],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const passkey = pgTable(
  "passkey",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: timestamp("created_at"),
    aaguid: text("aaguid"),
  },
  (table) => [
    index("passkey_userId_idx").on(table.userId),
    index("passkey_credentialID_idx").on(table.credentialID),
  ],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  passkeys: many(passkey),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const passkeyRelations = relations(passkey, ({ one }) => ({
  user: one(user, {
    fields: [passkey.userId],
    references: [user.id],
  }),
}));
