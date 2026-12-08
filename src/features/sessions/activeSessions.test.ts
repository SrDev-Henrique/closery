import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { session } from "@/db/schema/auth";
import { DEMO_EMAIL_DOMAIN } from "@/features/demo/constants";

import { authzOf } from "../../../test/authz";
import { createTestDb, resetDb, type TestDb } from "../../../test/db";
import { insertSector, insertUser } from "../../../test/fixtures";
import { loadActiveSessions, MAX_LISTED_SESSIONS } from "./activeSessions";

// 24/11/2026, 12:00 em São Paulo (UTC-3).
const NOW = new Date("2026-11-24T15:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const CHROME_WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

let client: PGlite;
let db: TestDb;
let sectorId: string;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  sectorId = (await insertSector(db, "ULD")).id;
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function person(email?: string) {
  const created = await insertUser(db, {
    role: "operator",
    sectorId,
    ...(email ? { email } : {}),
  });
  return {
    id: created.id,
    authz: authzOf({
      role: "operator",
      userId: created.id,
      sectorId,
      ...(email ? { email } : {}),
    }),
  };
}

// Uma linha de `session` com o que a lista mostra; o token é um segredo reconhecível, para provar que não sai.
let sequence = 0;
async function addSession(
  userId: string,
  options: {
    id?: string;
    userAgent?: string | null;
    ipAddress?: string | null;
    updatedAt?: Date;
    expiresAt?: Date;
  } = {},
) {
  sequence += 1;
  const id = options.id ?? `sessao-${String(sequence).padStart(4, "0")}`;
  await db.insert(session).values({
    id,
    token: `TOKEN-SECRETO-${id}`,
    userId,
    userAgent: "userAgent" in options ? options.userAgent : CHROME_WINDOWS,
    ipAddress: "ipAddress" in options ? options.ipAddress : "203.0.113.7",
    updatedAt: options.updatedAt ?? new Date(NOW.getTime() - HOUR),
    expiresAt: options.expiresAt ?? new Date(NOW.getTime() + 7 * DAY),
  });
  return id;
}

describe("loadActiveSessions: de quem são e até quando valem", () => {
  it("lista só as da própria pessoa: a de outra pessoa nunca aparece", async () => {
    const ana = await person();
    const bruno = await person();
    const own = await addSession(ana.id);
    const theirs = await addSession(bruno.id);

    const result = await loadActiveSessions(db, ana.authz, own, NOW);

    expect(result.sessions.map((row) => row.id)).toEqual([own]);
    expect(JSON.stringify(result)).not.toContain(theirs);
  });

  it("a sessão vencida fica de fora, e a que vence neste instante também", async () => {
    const ana = await person();
    const current = await addSession(ana.id);
    await addSession(ana.id, { expiresAt: new Date(NOW.getTime() - 1) });
    await addSession(ana.id, { expiresAt: NOW });
    const valid = await addSession(ana.id, {
      expiresAt: new Date(NOW.getTime() + 1),
      updatedAt: new Date(NOW.getTime() - 2 * HOUR),
    });

    const result = await loadActiveSessions(db, ana.authz, current, NOW);

    expect(result.sessions.map((row) => row.id)).toEqual([current, valid]);
  });

  it("sem nenhuma sessão: lista vazia (a Conta nunca quebra)", async () => {
    const ana = await person();

    expect(await loadActiveSessions(db, ana.authz, null, NOW)).toEqual({
      sessions: [],
      canRevoke: true,
    });
  });
});

describe("loadActiveSessions: a atual e a ordem", () => {
  it("a atual vem primeiro, mesmo a mais antiga, e só ela tem current: true", async () => {
    const ana = await person();
    const recent = await addSession(ana.id, {
      updatedAt: new Date(NOW.getTime() - HOUR),
    });
    const middle = await addSession(ana.id, {
      updatedAt: new Date(NOW.getTime() - 2 * DAY),
    });
    const oldestCurrent = await addSession(ana.id, {
      updatedAt: new Date(NOW.getTime() - 5 * DAY),
    });

    const { sessions } = await loadActiveSessions(
      db,
      ana.authz,
      oldestCurrent,
      NOW,
    );

    expect(sessions.map((row) => [row.id, row.current])).toEqual([
      [oldestCurrent, true],
      [recent, false],
      [middle, false],
    ]);
    expect(sessions[0]?.lastAccess).toBe("Ativa agora");
  });

  it("as outras seguem do acesso mais recente para o mais antigo, e o id desempata", async () => {
    const ana = await person();
    const tie = new Date(NOW.getTime() - 3 * HOUR);
    const older = await addSession(ana.id, {
      id: "b-mais-antiga",
      updatedAt: new Date(NOW.getTime() - DAY),
    });
    const tieB = await addSession(ana.id, { id: "tie-b", updatedAt: tie });
    const tieA = await addSession(ana.id, { id: "tie-a", updatedAt: tie });
    const newest = await addSession(ana.id, {
      id: "z-mais-recente",
      updatedAt: new Date(NOW.getTime() - HOUR),
    });

    const { sessions } = await loadActiveSessions(db, ana.authz, null, NOW);

    expect(sessions.map((row) => row.id)).toEqual([newest, tieA, tieB, older]);
    expect(sessions.every((row) => !row.current)).toBe(true);
  });

  it("o id de uma sessão de OUTRA pessoa passado como atual não marca nada (e não entra na lista)", async () => {
    const ana = await person();
    const bruno = await person();
    const own = await addSession(ana.id);
    const theirs = await addSession(bruno.id);

    const { sessions } = await loadActiveSessions(db, ana.authz, theirs, NOW);

    expect(sessions.map((row) => [row.id, row.current])).toEqual([
      [own, false],
    ]);
  });

  it("o teto da lista: a atual entra mesmo estando além dele", async () => {
    const ana = await person();
    const current = await addSession(ana.id, {
      updatedAt: new Date(NOW.getTime() - 6 * DAY),
    });
    for (let index = 0; index < MAX_LISTED_SESSIONS + 4; index += 1) {
      await addSession(ana.id, {
        updatedAt: new Date(NOW.getTime() - index * 1000),
      });
    }

    const { sessions } = await loadActiveSessions(db, ana.authz, current, NOW);

    expect(sessions).toHaveLength(MAX_LISTED_SESSIONS);
    expect(sessions[0]).toMatchObject({ id: current, current: true });
  });
});

describe("loadActiveSessions: o que cada linha mostra", () => {
  it("aparelho e tipo vêm do navegador, o IP é o gravado, e o último acesso está no fuso de São Paulo", async () => {
    const ana = await person();
    const desktop = await addSession(ana.id, {
      userAgent: CHROME_WINDOWS,
      ipAddress: "203.0.113.7",
      updatedAt: new Date("2026-11-24T10:12:00.000Z"), // 07:12 em SP, hoje
    });
    const phone = await addSession(ana.id, {
      userAgent: SAFARI_IPHONE,
      ipAddress: "198.51.100.20",
      updatedAt: new Date("2026-11-24T01:40:00.000Z"), // 22:40 de ontem em SP
    });

    const { sessions } = await loadActiveSessions(db, ana.authz, null, NOW);

    expect(sessions).toEqual([
      {
        id: desktop,
        label: "Chrome no Windows",
        kind: "desktop",
        ip: "203.0.113.7",
        lastAccess: "Último acesso hoje às 07:12",
        current: false,
      },
      {
        id: phone,
        label: "Safari no iPhone",
        kind: "mobile",
        ip: "198.51.100.20",
        lastAccess: "Último acesso ontem às 22:40",
        current: false,
      },
    ]);
  });

  it("sem navegador e sem IP gravados (a conta do visitante não os guarda): 'Aparelho desconhecido' e ip nulo", async () => {
    const ana = await person();
    const id = await addSession(ana.id, { userAgent: null, ipAddress: null });

    const { sessions } = await loadActiveSessions(db, ana.authz, id, NOW);

    expect(sessions[0]).toMatchObject({
      label: "Aparelho desconhecido",
      kind: "desktop",
      ip: null,
    });
  });

  it("IP vazio ou só de espaços vira nulo, e o IP é devolvido sem os espaços das pontas", async () => {
    const ana = await person();
    const empty = await addSession(ana.id, {
      id: "ip-vazio",
      ipAddress: "",
      updatedAt: new Date(NOW.getTime() - 1 * HOUR),
    });
    const blank = await addSession(ana.id, {
      id: "ip-branco",
      ipAddress: "   ",
      updatedAt: new Date(NOW.getTime() - 2 * HOUR),
    });
    const padded = await addSession(ana.id, {
      id: "ip-com-espaco",
      ipAddress: " 203.0.113.9 ",
      updatedAt: new Date(NOW.getTime() - 3 * HOUR),
    });

    const { sessions } = await loadActiveSessions(db, ana.authz, null, NOW);

    expect(sessions.map((row) => [row.id, row.ip])).toEqual([
      [empty, null],
      [blank, null],
      [padded, "203.0.113.9"],
    ]);
  });

  it("o token NUNCA sai: nem no resultado serializado, nem como campo de uma linha", async () => {
    const ana = await person();
    const current = await addSession(ana.id);
    const other = await addSession(ana.id);

    const result = await loadActiveSessions(db, ana.authz, current, NOW);

    expect(JSON.stringify(result)).not.toContain("TOKEN-SECRETO");
    for (const row of result.sessions) {
      expect(Object.keys(row).sort()).toEqual([
        "current",
        "id",
        "ip",
        "kind",
        "label",
        "lastAccess",
      ]);
    }
    expect(result.sessions.map((row) => row.id).sort()).toEqual(
      [current, other].sort(),
    );
  });
});

describe("loadActiveSessions: canRevoke (a demonstração)", () => {
  it("sem a variável da demonstração, vale para todo mundo, até para e-mail do domínio reservado", async () => {
    const reserved = await person(`ana@${DEMO_EMAIL_DOMAIN}`);
    const common = await person("ana@example.test");

    expect(
      (await loadActiveSessions(db, reserved.authz, null, NOW)).canRevoke,
    ).toBe(true);
    expect(
      (await loadActiveSessions(db, common.authz, null, NOW)).canRevoke,
    ).toBe(true);
  });

  it("com a demonstração ligada, a conta do domínio reservado (os inventados e o visitante) não pode", async () => {
    vi.stubEnv("CLOSERY_DEMO", "1");
    const visitor = await person(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const invented = await person(
      `Bruno.Teste@${DEMO_EMAIL_DOMAIN.toUpperCase()}`,
    );

    expect(
      (await loadActiveSessions(db, visitor.authz, null, NOW)).canRevoke,
    ).toBe(false);
    expect(
      (await loadActiveSessions(db, invented.authz, null, NOW)).canRevoke,
    ).toBe(false);
  });

  it("com a demonstração ligada, a conta de fora do domínio reservado (quem se cadastrou) pode", async () => {
    vi.stubEnv("CLOSERY_DEMO", "1");
    const outsider = await person("visitante@example.test");
    const lookalike = await person(`visitante@${DEMO_EMAIL_DOMAIN}.evil.test`);

    expect(
      (await loadActiveSessions(db, outsider.authz, null, NOW)).canRevoke,
    ).toBe(true);
    expect(
      (await loadActiveSessions(db, lookalike.authz, null, NOW)).canRevoke,
    ).toBe(true);
  });

  it("a lista da conta protegida carrega normal (só os botões somem)", async () => {
    vi.stubEnv("CLOSERY_DEMO", "1");
    const visitor = await person(`visitante@${DEMO_EMAIL_DOMAIN}`);
    const id = await addSession(visitor.id);

    const result = await loadActiveSessions(db, visitor.authz, id, NOW);

    expect(result.sessions.map((row) => row.id)).toEqual([id]);
    expect(result.canRevoke).toBe(false);
  });
});
