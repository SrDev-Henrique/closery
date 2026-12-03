import type { PGlite } from "@electric-sql/pglite";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { user } from "@/db/schema/auth";
import { destination, item, shift } from "@/db/schema/catalog";
import {
  handover,
  handoverCorrection,
  handoverItem,
} from "@/db/schema/handovers";
import { invite } from "@/db/schema/invites";
import {
  request,
  requestComment,
  requestItem,
  requestStatusEvent,
} from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";
import { getPassagesData } from "@/features/dashboard/passages";
import { listHandoverHistory } from "@/features/handovers/history";
import {
  type HistoryFilters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
import { getHandoverSummary } from "@/features/handovers/summary";
import { STALE_AFTER_MS } from "@/features/requests/limits";
import { listOpenRequestsAtDelivery } from "@/features/requests/open";
import { daysInStatus, isStale } from "@/features/requests/stale";
import { STATES, seedState } from "../../scripts/visual/seed/states/index";
import {
  PROTO_DAYS,
  protoRows,
} from "../../scripts/visual/seed/states/passagens";
import {
  FEW_REQUESTS,
  PROTO_REQUESTS,
  type ProtoRequest,
  protoRequests,
} from "../../scripts/visual/seed/states/solicitacoes";
import {
  type PersonKey,
  saoPauloAt,
  saoPauloDate,
  seedBase,
  userIdByEmail,
  type WorldFile,
} from "../../scripts/visual/seed/world";
import {
  DETAIL_REQUESTS,
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  VISUAL_DESTINATIONS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_TEXTS,
} from "../../scripts/visual/vocabulary.mjs";
import { authzOf } from "../authz";
import { createTestDb, resetDb, type TestDb } from "../db";
import { insertUser } from "../fixtures";

// Guarda do seed visual (spec §5.4), no PGlite dos testes, com as quatro pessoas
// inseridas direto (o visual:people as cadastra pela API no ambiente de verdade).

// 12:00 de uma sexta em São Paulo: o turno sugerido é o Turno 1 de hoje (fim às 14:00).
const NOW = new Date("2026-11-27T15:00:00Z");

let client: PGlite;
let db: TestDb;
let world: WorldFile;

beforeAll(async () => {
  ({ client, db } = await createTestDb());
});

afterAll(async () => {
  await client.close();
});

beforeEach(async () => {
  await resetDb(client);
  world = await seedBase(db);
  for (const key of Object.keys(VISUAL_PEOPLE) as PersonKey[]) {
    const person = VISUAL_PEOPLE[key];
    await insertUser(db, {
      role: person.role,
      sectorId: person.role === "admin" ? null : (world.sectors.ULD ?? null),
      name: person.name,
      email: person.email,
    });
  }
});

function sectorOf(name: string): string {
  const id = world.sectors[name];
  if (!id) throw new Error(`teste: setor ${name} ausente no world`);
  return id;
}

async function openRequests(sectorId: string) {
  return db
    .select({
      description: request.description,
      statusChangedAt: request.statusChangedAt,
    })
    .from(request)
    .where(
      and(
        eq(request.sectorId, sectorId),
        inArray(request.status, ["requested", "in_transit"]),
      ),
    );
}

describe("seedBase", () => {
  it("cria 4 setores, 12 turnos, 9 itens, 5 destinos e 4 convites", async () => {
    expect(await db.$count(sector)).toBe(4);
    expect(await db.$count(shift)).toBe(12);
    expect(await db.$count(item)).toBe(9);
    expect(await db.$count(destination)).toBe(5);
    expect(await db.$count(invite)).toBe(4);
    expect(Object.keys(world.sectors).sort()).toEqual([
      "Carga",
      "Operações",
      "Rampa",
      "ULD",
    ]);
  });

  it("um convite por pessoa: a Ana admin sem setor, os operadores no ULD", async () => {
    expect(Object.keys(world.invites)).toEqual([
      "ana",
      "bruno",
      "carla",
      "diego",
    ]);
    for (const token of Object.values(world.invites)) {
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    }
    const rows = await db
      .select({ role: invite.role, sectorId: invite.sectorId })
      .from(invite);
    expect(rows.filter((r) => r.role === "admin")).toEqual([
      { role: "admin", sectorId: null },
    ]);
    expect(
      rows.filter((r) => r.role === "operator").map((r) => r.sectorId),
    ).toEqual([sectorOf("ULD"), sectorOf("ULD"), sectorOf("ULD")]);
  });

  it("rodar de novo lança e não duplica nada", async () => {
    await expect(seedBase(db)).rejects.toThrow("o banco visual já tem setores");
    expect(await db.$count(sector)).toBe(4);
    expect(await db.$count(invite)).toBe(4);
  });
});

describe("seedState", () => {
  it("STATES tem os estados de todas as telas (Início, Passagens, Dashboard, cadastros, Conta, Configurar perfil, Onboarding e o rico)", () => {
    expect(Object.keys(STATES).sort()).toEqual([
      "administracao:cheio",
      "administracao:vazio",
      "conta:cheio",
      "conta:vazio",
      "dashboard:dados-admin-claro",
      "dashboard:dados-admin-escuro",
      "dashboard:dados-colega-escuro",
      "dashboard:vazio-admin-escuro",
      "destinos:cheio",
      "destinos:vazio",
      "equipe:cheio",
      "equipe:vazio",
      "geral:rico",
      "inicio:admin",
      "inicio:confirmada",
      "inicio:continuar",
      "inicio:entregue",
      "inicio:primeiro",
      "inicio:sem-turnos",
      "itens:cheio",
      "itens:vazio",
      "onboarding:concluido",
      "onboarding:exemplo",
      "onboarding:pendencia",
      "onboarding:vazio",
      "passagem-de-turno:corrigir",
      "passagem-de-turno:corrigir-motivo",
      "passagem-de-turno:preenchendo",
      "passagem-de-turno:preenchendo-cheio",
      "passagem-de-turno:resumo-aguardando",
      "passagem-de-turno:resumo-confirmada",
      "passagem-de-turno:resumo-corrigida",
      "passagem-de-turno:resumo-inativo",
      "passagem-de-turno:resumo-nao-confirmada",
      "passagem-de-turno:resumo-voce-entregou",
      "passagem-de-turno:sem-itens",
      "passagem-de-turno:sem-turnos",
      "passagens:filtros-admin-escuro",
      "passagens:paginas-admin-escuro",
      "passagens:poucas-admin-claro",
      "passagens:poucas-admin-escuro",
      "passagens:poucas-operador-claro",
      "passagens:poucas-operador-escuro",
      "passagens:varias-admin-claro",
      "passagens:varias-admin-escuro",
      "passagens:varias-operador-claro",
      "passagens:varias-operador-escuro",
      "passagens:vazio-admin-claro",
      "passagens:vazio-admin-escuro",
      "passagens:vazio-operador-claro",
      "passagens:vazio-operador-escuro",
      "perfil:admin",
      "perfil:completo",
      "perfil:criando",
      "perfil:equipe-com-avatares",
      "perfil:sem-avatar",
      "setores:cheio",
      "setores:vazio",
      "solicitacao-detalhe:cancelada",
      "solicitacao-detalhe:entregue",
      "solicitacao-detalhe:inativo",
      "solicitacao-detalhe:parada",
      "solicitacao-detalhe:separacao",
      "solicitacoes:poucas",
      "solicitacoes:varias",
      "solicitacoes:vazio",
      "turnos:cheio",
      "turnos:vazio",
    ]);
  });

  it("inicio:admin: 7 abertas, 3 paradas e a pendente do Bruno de ontem", async () => {
    const file = await seedState(db, "inicio:admin", { now: NOW });
    const uld = sectorOf("ULD");
    const open = await openRequests(uld);
    expect(open).toHaveLength(7);
    const stale = open.filter(
      (r) => r.statusChangedAt.getTime() <= NOW.getTime() - STALE_AFTER_MS,
    );
    expect(stale.map((r) => r.description).sort()).toEqual(
      VISUAL_TEXTS.staleRequests.map((r) => r.description).sort(),
    );
    const handovers = await db
      .select({
        status: handover.status,
        deliveredBy: handover.deliveredBy,
        operationalDate: handover.operationalDate,
        nextShiftText: handover.nextShiftText,
      })
      .from(handover);
    expect(handovers).toEqual([
      {
        status: "delivered",
        deliveredBy: file.users.bruno,
        operationalDate: saoPauloDate(NOW, -1),
        nextShiftText: VISUAL_TEXTS.pendingNextShift,
      },
    ]);
    expect(file).toMatchObject({
      state: "inicio:admin",
      sector: "ULD",
      sectorId: uld,
      sectors: world.sectors,
      at: NOW.toISOString(),
    });
    expect(Object.keys(file.users)).toEqual(["ana", "bruno", "carla", "diego"]);
  });

  it("inicio:sem-turnos desliga só os turnos do ULD e mantém as 7 abertas", async () => {
    await seedState(db, "inicio:sem-turnos", { now: NOW });
    const rows = await db
      .select({ sectorId: shift.sectorId, active: shift.active })
      .from(shift);
    const uld = sectorOf("ULD");
    expect(rows.filter((r) => r.sectorId === uld).map((r) => r.active)).toEqual(
      [false, false, false],
    );
    expect(rows.filter((r) => r.sectorId !== uld).every((r) => r.active)).toBe(
      true,
    );
    expect(await db.$count(request)).toBe(7);
  });

  it("inicio:primeiro: só a Ana ativa, sem convite pendente, sem passagem nem solicitação", async () => {
    await seedState(db, "inicio:primeiro", { now: NOW });
    const active = await db
      .select({ email: user.email })
      .from(user)
      .where(isNull(user.deactivatedAt));
    expect(active).toEqual([{ email: VISUAL_PEOPLE.ana.email }]);
    const pending = await db.$count(
      invite,
      and(isNull(invite.usedAt), isNull(invite.cancelledAt)),
    );
    expect(pending).toBe(0);
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(request)).toBe(0);
  });

  it("inicio:continuar: rascunho do turno sugerido, salvo pela Carla às 07:58", async () => {
    const file = await seedState(db, "inicio:continuar", { now: NOW });
    const [row] = await db
      .select({
        status: handover.status,
        operationalDate: handover.operationalDate,
        updatedBy: handover.updatedBy,
        updatedAt: handover.updatedAt,
      })
      .from(handover);
    expect(row).toEqual({
      status: "draft",
      operationalDate: "2026-11-27",
      updatedBy: file.users.carla,
      updatedAt: saoPauloAt("07:58", NOW),
    });
  });

  it("inicio:confirmada com o setor Carga: entregue pela Ana às 13:52 e confirmada pelo Diego às 14:06", async () => {
    const file = await seedState(db, "inicio:confirmada", {
      sector: "Carga",
      now: NOW,
    });
    const carga = sectorOf("Carga");
    const [row] = await db
      .select({
        sectorId: handover.sectorId,
        status: handover.status,
        operationalDate: handover.operationalDate,
        deliveredBy: handover.deliveredBy,
        deliveredAt: handover.deliveredAt,
        confirmedBy: handover.confirmedBy,
        confirmedAt: handover.confirmedAt,
      })
      .from(handover);
    expect(row).toEqual({
      sectorId: carga,
      status: "confirmed",
      operationalDate: "2026-11-27",
      deliveredBy: file.users.ana,
      deliveredAt: saoPauloAt("13:52", NOW),
      confirmedBy: file.users.diego,
      confirmedAt: saoPauloAt("14:06", NOW),
    });
    expect(file).toMatchObject({ sector: "Carga", sectorId: carga });
    expect(await openRequests(carga)).toHaveLength(7);
    expect(await openRequests(sectorOf("ULD"))).toHaveLength(0);
  });

  it("geral:rico: 17 confirmadas em 6 dias, a pendente, a correção, o Stretch em rolo e todos os status", async () => {
    await seedState(db, "geral:rico", { now: NOW });
    expect(await db.$count(handover, eq(handover.status, "confirmed"))).toBe(
      17,
    );
    expect(await db.$count(handover, eq(handover.status, "delivered"))).toBe(1);
    const corrections = await db
      .select({
        oldValue: handoverCorrection.oldValue,
        newValue: handoverCorrection.newValue,
        reason: handoverCorrection.reason,
      })
      .from(handoverCorrection);
    expect(corrections).toEqual([
      {
        oldValue: VISUAL_TEXTS.history.correctionOld,
        newValue: VISUAL_TEXTS.history.occurrences,
        reason: VISUAL_TEXTS.history.correctionReason,
      },
    ]);
    const [stretch] = await db
      .select({ kind: item.kind, unit: item.unit })
      .from(item)
      .where(eq(item.name, "Stretch"));
    expect(stretch).toEqual({ kind: "stock", unit: "rolo" });
    expect(await db.$count(request)).toBe(12);
    const statuses = new Set(
      (await db.select({ status: request.status }).from(request)).map(
        (r) => r.status,
      ),
    );
    expect([...statuses].sort()).toEqual([
      "cancelled",
      "delivered",
      "in_transit",
      "requested",
    ]);
  });

  it("o estado seguinte desfaz o anterior (passagens somem, o Stretch volta a control)", async () => {
    await seedState(db, "geral:rico", { now: NOW });
    await seedState(db, "inicio:primeiro", { now: NOW });
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(handoverCorrection)).toBe(0);
    const [stretch] = await db
      .select({ kind: item.kind, unit: item.unit })
      .from(item)
      .where(eq(item.name, "Stretch"));
    expect(stretch).toEqual({ kind: "control", unit: "unidade" });
  });

  it("estado desconhecido lança sem apagar nada (inclusive nome herdado do Object)", async () => {
    await seedState(db, "inicio:admin", { now: NOW });
    await expect(
      seedState(db, "inicio:nao-existe", { now: NOW }),
    ).rejects.toThrow("estado desconhecido: inicio:nao-existe");
    await expect(seedState(db, "toString", { now: NOW })).rejects.toThrow(
      "estado desconhecido: toString",
    );
    await expect(seedState(db, "", { now: NOW })).rejects.toThrow(
      "estado desconhecido",
    );
    expect(await db.$count(request)).toBe(7);
  });

  it("setor desconhecido lança sem apagar nada", async () => {
    await seedState(db, "inicio:admin", { now: NOW });
    await expect(
      seedState(db, "inicio:entregue", { sector: "Nada", now: NOW }),
    ).rejects.toThrow("setor Nada não existe");
    expect(await db.$count(request)).toBe(7);
    expect(await db.$count(handover)).toBe(1);
  });

  it("pessoa sem cadastro lança antes de zerar", async () => {
    await seedState(db, "inicio:admin", { now: NOW });
    await db.delete(user).where(eq(user.email, VISUAL_PEOPLE.diego.email));
    await expect(
      seedState(db, "inicio:confirmada", { now: NOW }),
    ).rejects.toThrow(`usuário ${VISUAL_PEOPLE.diego.email} não existe`);
    expect(await db.$count(request)).toBe(7);
  });
});

describe("datas de São Paulo", () => {
  it("saoPauloAt dá o HH:MM de hoje em São Paulo", () => {
    expect(saoPauloAt("13:52", NOW).toISOString()).toBe(
      "2026-11-27T16:52:00.000Z",
    );
    expect(saoPauloAt("00:00", NOW).toISOString()).toBe(
      "2026-11-27T03:00:00.000Z",
    );
    expect(saoPauloAt("23:59", NOW).toISOString()).toBe(
      "2026-11-28T02:59:00.000Z",
    );
  });

  it("às 23:00 de São Paulo (02:00Z do dia seguinte), hoje ainda é o dia anterior", () => {
    expect(
      saoPauloAt("05:58", new Date("2026-11-28T02:00:00Z")).toISOString(),
    ).toBe("2026-11-27T08:58:00.000Z");
  });

  it("saoPauloAt recusa horário inválido", () => {
    for (const bad of ["24:00", "7:58", "", "07:60", "07:58:00"]) {
      expect(() => saoPauloAt(bad, NOW)).toThrow("horário inválido");
    }
  });

  it("saoPauloDate anda em dias de São Paulo, inclusive na virada do mês", () => {
    expect(saoPauloDate(NOW)).toBe("2026-11-27");
    expect(saoPauloDate(NOW, -1)).toBe("2026-11-26");
    expect(saoPauloDate(NOW, -27)).toBe("2026-10-31");
    expect(saoPauloDate(new Date("2026-12-01T02:00:00Z"))).toBe("2026-11-30");
  });
});

describe("item 12 do mapa — o seed não mente sobre o turno", () => {
  it("a pendente do Bruno grava o nome do turno que ela realmente ocupa", async () => {
    await seedState(db, "inicio:admin", { now: NOW });
    const [pending] = await db
      .select({
        shiftId: handover.shiftId,
        snapshot: handover.shiftNameSnapshot,
      })
      .from(handover)
      .where(eq(handover.nextShiftText, VISUAL_TEXTS.pendingNextShift));
    expect(pending).toBeDefined();
    const [turn] = await db
      .select({ name: shift.name })
      .from(shift)
      .where(eq(shift.id, pending?.shiftId ?? ""));
    expect(pending?.snapshot).toBe(turn?.name);
  });

  it("no estado rico a entrega acontece 5 min antes do fim do turno", async () => {
    await seedState(db, "geral:rico", { now: NOW });
    const rows = await db
      .select({
        deliveredAt: handover.deliveredAt,
        endsAt: shift.endsAt,
      })
      .from(handover)
      .innerJoin(shift, eq(shift.id, handover.shiftId))
      .where(eq(handover.status, "confirmed"));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const [hour = 0, minute = 0] = row.endsAt.split(":").map(Number);
      let endHour = hour;
      let endMinute = minute - 5;
      if (endMinute < 0) {
        endMinute += 60;
        endHour = (endHour + 23) % 24;
      }
      const expected = `${String(endHour).padStart(2, "0")}:${String(endMinute).padStart(2, "0")}`;
      expect(saoPauloAtTime(row.deliveredAt)).toBe(expected);
    }
  });
});

function saoPauloAtTime(value: Date | null): string {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Sao_Paulo",
  }).formatToParts(value);
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${hour === "24" ? "00" : hour}:${minute}`;
}

// O relógio visual: 27/11/2026 às 18:00 em São Paulo, o dia que o protótipo congela. O relógio corre depois do seed:
// até 17 h 59 min sem virar o dia, os dias no status e a parada não mudam.
const VISUAL_NOW = new Date("2026-11-27T21:00:00Z");
const DRIFT_MS = (17 * 60 + 59) * 60 * 1000;
const DETAIL_KEYS = ["separacao", "parada", "entregue", "cancelada"] as const;
// O que a página mostra, como no protótipo (os instantes do vocabulário passam pelo formatador do app).
const PROTO_STAMPS = {
  separacao: {
    timeline: ["25/11/2026 às 09:56", "25/11/2026 às 14:20"],
    comments: [
      "25/11/2026 às 10:02",
      "25/11/2026 às 14:18",
      "25/11/2026 às 16:40",
      "26/11/2026 às 07:15",
      "26/11/2026 às 09:30",
      "26/11/2026 às 10:05",
      "26/11/2026 às 11:48",
    ],
  },
  parada: { timeline: ["23/11/2026 às 08:10"], comments: [] },
  entregue: {
    timeline: [
      "19/11/2026 às 11:35",
      "21/11/2026 às 16:22",
      "23/11/2026 às 21:45",
    ],
    comments: ["19/11/2026 às 12:08"],
  },
  cancelada: {
    timeline: ["20/11/2026 às 07:40", "21/11/2026 às 10:12"],
    comments: [],
  },
} as const;

describe("solicitacao-detalhe — cada estado é a solicitação do vocabulário", () => {
  async function onlyRequest() {
    const rows = await db
      .select()
      .from(request)
      .orderBy(request.createdAt, request.id);
    expect(rows).toHaveLength(1);
    const [row] = rows;
    if (!row) throw new Error("teste: a solicitação não foi semeada");
    return row;
  }

  async function timelineOf(id: string) {
    return db
      .select({
        from: requestStatusEvent.fromStatus,
        to: requestStatusEvent.toStatus,
        by: user.name,
        at: requestStatusEvent.changedAt,
      })
      .from(requestStatusEvent)
      .innerJoin(user, eq(user.id, requestStatusEvent.changedBy))
      .where(eq(requestStatusEvent.requestId, id))
      .orderBy(requestStatusEvent.changedAt, requestStatusEvent.seq);
  }

  async function commentsOf(id: string) {
    return db
      .select({
        body: requestComment.body,
        author: user.name,
        at: requestComment.createdAt,
        eventId: requestComment.statusEventId,
        deletedAt: requestComment.deletedAt,
      })
      .from(requestComment)
      .innerJoin(user, eq(user.id, requestComment.authorId))
      .where(eq(requestComment.requestId, id))
      .orderBy(requestComment.createdAt, requestComment.id);
  }

  it.each(
    DETAIL_KEYS,
  )("%s: status, setor, destino, quem criou e texto são os do vocabulário, e o campo request aponta para ela", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    const file = await seedState(db, `solicitacao-detalhe:${key}`, {
      now: VISUAL_NOW,
    });
    const row = await onlyRequest();
    expect(file.request).toBe(row.id);
    expect(row.status).toBe(spec.status);
    expect(row.description).toBe(spec.description);
    expect(row.sectorId).toBe(sectorOf(spec.sector));
    expect(row.createdBy).toBe(
      await userIdByEmail(db, VISUAL_PEOPLE[spec.createdBy].email),
    );
    expect(row.createdAt.toISOString()).toBe(
      new Date(`${spec.createdAt.replace(" ", "T")}:00-03:00`).toISOString(),
    );
    if (spec.destination !== null) {
      const [dest] = await db
        .select({ name: destination.name })
        .from(destination)
        .where(eq(destination.id, row.destinationId ?? ""));
      expect(dest?.name).toBe(spec.destination);
      expect(row.destinationOther).toBeNull();
    } else {
      expect(row.destinationId).toBeNull();
      expect(row.destinationOther).toBe(spec.destinationOther);
    }
    // Nenhum status cru no texto que a pessoa lê.
    for (const raw of ["requested", "in_transit", "delivered", "cancelled"]) {
      expect(row.description).not.toContain(raw);
    }
  });

  it.each(
    DETAIL_KEYS,
  )("%s: os dias no status e a parada são os do protótipo, também com o relógio correndo até 17 h 59 min", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const open = spec.status === "requested" || spec.status === "in_transit";
    for (const now of [VISUAL_NOW, new Date(VISUAL_NOW.getTime() + DRIFT_MS)]) {
      expect(daysInStatus(row.statusChangedAt, now)).toBe(spec.daysInStatus);
      expect(isStale(row.status, row.statusChangedAt, now)).toBe(
        open && spec.daysInStatus >= 3,
      );
    }
    // 12:00 de São Paulo, nunca antes da criação.
    expect(saoPauloAt("12:00", row.statusChangedAt).getTime()).toBe(
      row.statusChangedAt.getTime(),
    );
    expect(row.statusChangedAt.getTime()).toBeGreaterThanOrEqual(
      row.createdAt.getTime(),
    );
  });

  it("parada: aberta há mais de 72 h no mesmo status, parada de verdade; separação: aberta e não parada", async () => {
    await seedState(db, "solicitacao-detalhe:parada", { now: VISUAL_NOW });
    const stale = await onlyRequest();
    expect(
      VISUAL_NOW.getTime() - stale.statusChangedAt.getTime(),
    ).toBeGreaterThan(STALE_AFTER_MS);
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    const fresh = await onlyRequest();
    expect(isStale(fresh.status, fresh.statusChangedAt, VISUAL_NOW)).toBe(
      false,
    );
  });

  it.each(
    DETAIL_KEYS,
  )("%s: a linha do tempo tem a criação, os eventos do vocabulário, quem moveu e as datas do protótipo", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const timeline = await timelineOf(row.id);
    const to = ["requested", ...spec.events.map((event) => event.to)];
    expect(timeline.map((entry) => entry.to)).toEqual(to);
    expect(timeline.map((entry) => entry.from)).toEqual([
      null,
      ...to.slice(0, -1),
    ]);
    expect(timeline.map((entry) => entry.by)).toEqual([
      VISUAL_PEOPLE[spec.createdBy].name,
      ...spec.events.map((event) => VISUAL_PEOPLE[event.by].name),
    ]);
    expect(timeline.map((entry) => formatDateAtTimeBR(entry.at))).toEqual([
      ...PROTO_STAMPS[key].timeline,
    ]);
  });

  it.each(
    DETAIL_KEYS,
  )("%s: os itens (nome, quantidade e unidade) na ordem do cadastro, que é a que o app lista", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const lines = await db
      .select({
        name: requestItem.itemNameSnapshot,
        unit: requestItem.itemUnitSnapshot,
        quantity: requestItem.quantity,
      })
      .from(requestItem)
      .innerJoin(item, eq(item.id, requestItem.itemId))
      .where(eq(requestItem.requestId, row.id))
      .orderBy(item.sortOrder, item.id);
    expect(lines).toEqual(
      spec.items.map((line) => ({
        name: line.name,
        unit: line.unit,
        quantity: line.quantity,
      })),
    );
  });

  it("o Stretch em rolo vale só para o item da solicitação: o cadastro volta a 'unidade' e o item segue de controle", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    const [stretch] = await db
      .select({ unit: item.unit, kind: item.kind })
      .from(item)
      .where(and(eq(item.sectorId, sectorOf("ULD")), eq(item.name, "Stretch")));
    expect(stretch).toEqual({ unit: "unidade", kind: "control" });
    const [line] = await db
      .select({ unit: requestItem.itemUnitSnapshot })
      .from(requestItem)
      .where(eq(requestItem.itemNameSnapshot, "Stretch"));
    expect(line?.unit).toBe("rolo");
  });

  it.each(
    DETAIL_KEYS,
  )("%s: os comentários comuns (autor, texto e hora) e, no cancelamento, o motivo ligado ao evento e nunca apagado", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const all = await commentsOf(row.id);
    const common = all.filter((comment) => comment.eventId === null);
    expect(common.map((comment) => [comment.author, comment.body])).toEqual(
      spec.comments.map((comment) => [
        VISUAL_PEOPLE[comment.by].name,
        comment.body,
      ]),
    );
    expect(common.map((comment) => formatDateAtTimeBR(comment.at))).toEqual([
      ...PROTO_STAMPS[key].comments,
    ]);
    const reasons = all.filter((comment) => comment.eventId !== null);
    expect(reasons.map((comment) => comment.body)).toEqual(
      spec.events.flatMap((event) =>
        event.reason === undefined ? [] : [event.reason],
      ),
    );
    for (const comment of all) expect(comment.deletedAt).toBeNull();
  });

  it("cancelada: o motivo é o segundo do vocabulário, escrito pela Ana na hora do cancelamento, e o setor é Carga", async () => {
    await seedState(db, "solicitacao-detalhe:cancelada", { now: VISUAL_NOW });
    const row = await onlyRequest();
    expect(row.sectorId).toBe(sectorOf("Carga"));
    const timeline = await timelineOf(row.id);
    const cancelled = timeline.at(-1);
    const [reason] = (await commentsOf(row.id)).filter(
      (comment) => comment.eventId !== null,
    );
    expect(reason?.body).toBe(REQUEST_REASONS[1]);
    expect(reason?.author).toBe(VISUAL_PEOPLE.ana.name);
    expect(reason?.at.getTime()).toBe(cancelled?.at.getTime());
    expect(await db.$count(requestItem)).toBe(0);
  });

  it.each([
    "separacao",
    "cancelada",
  ] as const)("%s: a origem é a passagem do turno e do dia do vocabulário, no setor da solicitação", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const [origin] = await db
      .select({
        date: handover.operationalDate,
        snapshot: handover.shiftNameSnapshot,
        sectorId: handover.sectorId,
        status: handover.status,
      })
      .from(handover)
      .where(eq(handover.id, row.originHandoverId ?? ""));
    expect(origin).toEqual({
      date: spec.origin?.date,
      snapshot: spec.origin?.shift,
      sectorId: sectorOf(spec.sector),
      status: "confirmed",
    });
  });

  it.each([
    "parada",
    "entregue",
  ] as const)("%s: sem origem (nenhuma passagem é criada)", async (key) => {
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    expect((await onlyRequest()).originHandoverId).toBeNull();
    expect(await db.$count(handover)).toBe(0);
  });

  it("inativo: é a de separação com só o setor ULD desligado, e o estado seguinte reativa o setor", async () => {
    const file = await seedState(db, "solicitacao-detalhe:inativo", {
      now: VISUAL_NOW,
    });
    const row = await onlyRequest();
    expect(file.request).toBe(row.id);
    expect(row.status).toBe("in_transit");
    expect(row.description).toBe(DETAIL_REQUESTS.separacao.description);
    const sectors = await db
      .select({ name: sector.name, active: sector.active })
      .from(sector);
    expect(sectors.filter((s) => !s.active).map((s) => s.name)).toEqual([
      "ULD",
    ]);
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    expect(await db.$count(sector, eq(sector.active, false))).toBe(0);
  });

  it("o --setor só muda o state.json: a solicitação continua no setor do vocabulário", async () => {
    const file = await seedState(db, "solicitacao-detalhe:separacao", {
      now: VISUAL_NOW,
      sector: "Operações",
    });
    expect(file.sector).toBe("Operações");
    expect((await onlyRequest()).sectorId).toBe(sectorOf("ULD"));
  });

  it("fora de ordem: o estado anterior não deixa itens, eventos, comentários nem passagem", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    await seedState(db, "solicitacao-detalhe:parada", { now: VISUAL_NOW });
    expect(await db.$count(request)).toBe(1);
    expect(await db.$count(requestItem)).toBe(1);
    expect(await db.$count(requestStatusEvent)).toBe(1);
    expect(await db.$count(requestComment)).toBe(0);
    expect(await db.$count(handover)).toBe(0);
    await seedState(db, "inicio:primeiro", { now: NOW });
    expect(await db.$count(request)).toBe(0);
    expect(await db.$count(requestItem)).toBe(0);
    expect(await db.$count(requestStatusEvent)).toBe(0);
    expect(await db.$count(requestComment)).toBe(0);
  });

  it("um relógio anterior a um instante do vocabulário lança e não apaga nada (a solicitação não nasce no futuro)", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    await expect(
      seedState(db, "solicitacao-detalhe:parada", {
        now: new Date("2026-11-20T12:00:00Z"),
      }),
    ).rejects.toThrow("anterior");
    expect((await onlyRequest()).description).toBe(
      DETAIL_REQUESTS.separacao.description,
    );
  });

  it("o nome antigo (solicitacao-completa) deixou de existir e lança sem apagar nada", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    await expect(
      seedState(db, "solicitacao-completa:separacao", { now: VISUAL_NOW }),
    ).rejects.toThrow("estado desconhecido: solicitacao-completa:separacao");
    expect(await db.$count(request)).toBe(1);
  });
});

describe("dashboard:vazio — não depende da ordem dos estados", () => {
  async function snapshot() {
    const shifts = await db
      .select({ id: shift.id, createdAt: shift.createdAt })
      .from(shift)
      .orderBy(shift.id);
    const items = await db
      .select({
        id: item.id,
        kind: item.kind,
        unit: item.unit,
        active: item.active,
      })
      .from(item)
      .orderBy(item.id);
    return {
      shifts: shifts.map((s) => `${s.id}@${s.createdAt.toISOString()}`),
      // Os itens que o "Com dados" cria ou converte em estoque não ficam para o vazio.
      items: items.map((i) => `${i.id}|${i.kind}|${i.unit}|${i.active}`),
      handovers: await db.$count(handover),
      handoverItems: await db.$count(handoverItem),
      requests: await db.$count(request),
    };
  }

  it("depois de dados ou de Passagens dá o mesmo que sozinho", async () => {
    await seedState(db, "dashboard:vazio-admin-escuro", { now: NOW });
    const alone = await snapshot();
    expect(alone.handovers).toBe(0);
    expect(alone.handoverItems).toBe(0);
    expect(alone.requests).toBe(0);
    expect(alone.items).toHaveLength(9);

    for (const before of [
      "dashboard:dados-admin-escuro",
      "dashboard:dados-colega-escuro",
      "passagens:varias-admin-escuro",
      "passagens:poucas-admin-claro",
      "passagens:vazio-admin-escuro",
    ]) {
      await seedState(db, before, { now: NOW });
      await seedState(db, "dashboard:vazio-admin-escuro", { now: NOW });
      expect(await snapshot(), `depois de ${before}`).toEqual(alone);
    }
  });

  it("o vazio cria os turnos do setor depois do instante do estado e zera a fonte do Dashboard", async () => {
    const sectorId = sectorOf("ULD");
    const period = {
      from: saoPauloDate(NOW, -6),
      to: saoPauloDate(NOW, 0),
    };
    const query = {
      sectorId,
      period,
      previous: { from: saoPauloDate(NOW, -13), to: saoPauloDate(NOW, -7) },
    };
    const admin = authzOf({ role: "admin" });
    // O mundo base: os turnos são antigos, então todo par da janela é uma passagem que faltou.
    const base = await getPassagesData(db, admin, query, NOW);
    expect(base.missing).toBeGreaterThan(0);

    await seedState(db, "dashboard:vazio-admin-escuro", { now: NOW });
    const shifts = await db
      .select({ createdAt: shift.createdAt, sectorId: shift.sectorId })
      .from(shift);
    const own = shifts.filter((s) => s.sectorId === sectorId);
    expect(own.length).toBeGreaterThan(0);
    for (const s of own)
      expect(s.createdAt.getTime()).toBeGreaterThan(NOW.getTime());
    // A contagem de "sem passagem" que o vazio promete: nenhuma (nem par esperado).
    const empty = await getPassagesData(db, admin, query, NOW);
    expect(empty).toEqual({
      expected: 0,
      delivered: 0,
      confirmed: 0,
      awaiting: 0,
      unconfirmed: 0,
      missing: 0,
      listed: 0,
    });
  });

  it("resetVariable devolve o createdAt dos turnos ao do mundo base", async () => {
    const before = await snapshot();
    await seedState(db, "dashboard:dados-admin-escuro", { now: NOW });
    await seedState(db, "inicio:primeiro", { now: NOW });
    expect((await snapshot()).shifts).toEqual(before.shifts);
  });
});

describe("resetVariable — itens e setores desligados por um estado voltam", () => {
  it("reativa todos os itens e todos os setores (sem-itens e resumo-inativo não vazam para o estado seguinte)", async () => {
    await db.update(item).set({ active: false });
    await db.update(sector).set({ active: false });
    expect(await db.$count(item, eq(item.active, true))).toBe(0);
    expect(await db.$count(sector, eq(sector.active, true))).toBe(0);

    await seedState(db, "inicio:primeiro", { now: NOW });

    expect(await db.$count(item, eq(item.active, false))).toBe(0);
    expect(await db.$count(sector, eq(sector.active, false))).toBe(0);
    expect(await db.$count(item)).toBe(9);
    expect(await db.$count(sector)).toBe(4);
  });

  it("reativa todos os destinos (o Box 7 inativo de um estado não vaza para o seguinte)", async () => {
    await db.update(destination).set({ active: false });
    expect(await db.$count(destination, eq(destination.active, true))).toBe(0);

    await seedState(db, "inicio:primeiro", { now: NOW });

    expect(await db.$count(destination, eq(destination.active, false))).toBe(0);
    expect(await db.$count(destination)).toBe(5);
  });
});

// Passagem de turno (handoff #3, spec §10.1). 18:05 de uma sexta em São Paulo: o relógio visual sai das 18:00 e o turno
// sugerido é o Turno 2. Às 18:00 em ponto o Turno 1 (que já terminou) empata a distância com o Turno 2 e vence; o seed
// roda minutos depois da subida do app visual, então o instante do teste fica fora do empate.
const D_NOW = new Date("2026-11-27T21:05:00Z");
const ADMIN = authzOf({ role: "admin" });
const idOf = (key: PersonKey) => userIdByEmail(db, VISUAL_PEOPLE[key].email);

async function itemsOf(handoverId: string) {
  return db
    .select({
      name: item.name,
      quantity: handoverItem.quantity,
      note: handoverItem.note,
    })
    .from(handoverItem)
    .innerJoin(item, eq(item.id, handoverItem.itemId))
    .where(eq(handoverItem.handoverId, handoverId))
    .orderBy(item.sortOrder);
}

async function handoverById(id: string | undefined) {
  if (id === undefined)
    throw new Error("teste: o estado não devolveu a passagem");
  const [row] = await db.select().from(handover).where(eq(handover.id, id));
  if (!row) throw new Error("teste: a passagem do estado não existe");
  return row;
}

async function summaryOf(id: string | undefined) {
  const row = await handoverById(id);
  const result = await getHandoverSummary(db, ADMIN, row.id);
  if (!result.ok) throw new Error(`teste: ${result.message}`);
  return result.summary;
}

describe("passagem-de-turno — Preenchendo (os estados da spec §10.1)", () => {
  it("preenchendo: o rascunho de hoje no Turno 2 (Rede 3, Stretch 12, Cinta 1), sem textos, salvo às 17:58 pela Ana", async () => {
    const file = await seedState(db, "passagem-de-turno:preenchendo", {
      now: D_NOW,
    });
    expect(file.handover).toBeUndefined();
    const rows = await db.select().from(handover);
    expect(rows).toHaveLength(1);
    const [draft] = rows;
    if (!draft) throw new Error("teste: sem rascunho");
    expect(draft).toMatchObject({
      status: "draft",
      operationalDate: "2026-11-27",
      occurrencesText: "",
      nextShiftText: "",
      updatedBy: await idOf("ana"),
    });
    expect(draft.updatedAt.toISOString()).toBe("2026-11-27T20:58:00.000Z");
    const [turn] = await db
      .select({ name: shift.name })
      .from(shift)
      .where(eq(shift.id, draft.shiftId));
    expect(turn?.name).toBe("Turno 2");
    expect(await itemsOf(draft.id)).toEqual([
      { name: "Rede de proteção", quantity: 3, note: null },
      { name: "Stretch", quantity: 12, note: null },
      { name: "Cinta azul", quantity: 1, note: null },
    ]);
    // O Stretch é estoque em rolo em todo estado (como no `geral:rico`).
    const [stretch] = await db
      .select({ kind: item.kind, unit: item.unit })
      .from(item)
      .where(eq(item.name, "Stretch"));
    expect(stretch).toEqual({ kind: "stock", unit: "rolo" });
  });

  it("preenchendo: as duas solicitações abertas (a 1ª solicitada desde 22/11 21:00, a 2ª em separação desde 23/11 21:00), as duas paradas", async () => {
    await seedState(db, "passagem-de-turno:preenchendo", { now: D_NOW });
    const rows = await db
      .select({
        status: request.status,
        description: request.description,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request)
      .orderBy(request.statusChangedAt);
    expect(rows.map((r) => [r.status, r.description])).toEqual([
      ["requested", VISUAL_TEXTS.staleRequests[0]?.description],
      ["in_transit", VISUAL_TEXTS.staleRequests[1]?.description],
    ]);
    expect(rows.map((r) => r.statusChangedAt.toISOString())).toEqual([
      "2026-11-23T00:00:00.000Z",
      "2026-11-24T00:00:00.000Z",
    ]);
    for (const row of rows) {
      expect(isStale(row.status, row.statusChangedAt, D_NOW)).toBe(true);
    }
  });

  it("preenchendo-cheio: o mesmo rascunho, com a observação na Rede e os dois textos", async () => {
    await seedState(db, "passagem-de-turno:preenchendo-cheio", {
      now: D_NOW,
    });
    const [draft] = await db.select().from(handover);
    if (!draft) throw new Error("teste: sem rascunho");
    expect(draft.occurrencesText).toBe(VISUAL_TEXTS.history.occurrences);
    expect(draft.nextShiftText).toBe(VISUAL_TEXTS.history.nextShift);
    expect(await itemsOf(draft.id)).toEqual([
      {
        name: "Rede de proteção",
        quantity: 3,
        note: VISUAL_TEXTS.history.note,
      },
      { name: "Stretch", quantity: 12, note: null },
      { name: "Cinta azul", quantity: 1, note: null },
    ]);
  });

  it("sem-itens: os três itens do ULD desligados (os dos outros setores não), com o rascunho salvo", async () => {
    await seedState(db, "passagem-de-turno:sem-itens", { now: D_NOW });
    const uld = sectorOf("ULD");
    expect(
      await db.$count(
        item,
        and(eq(item.sectorId, uld), eq(item.active, false)),
      ),
    ).toBe(3);
    expect(await db.$count(item, eq(item.active, true))).toBe(6);
    expect(await db.$count(handover, eq(handover.status, "draft"))).toBe(1);
  });

  it("sem-turnos: os três turnos do ULD desligados (os dos outros setores não) e nenhum rascunho", async () => {
    await seedState(db, "passagem-de-turno:sem-turnos", { now: D_NOW });
    const uld = sectorOf("ULD");
    expect(
      await db.$count(
        shift,
        and(eq(shift.sectorId, uld), eq(shift.active, false)),
      ),
    ).toBe(3);
    expect(await db.$count(shift, eq(shift.active, true))).toBe(9);
    expect(await db.$count(handover)).toBe(0);
  });

  it("funciona em outro setor (--setor=Carga, só dois itens) e o rascunho é desse setor", async () => {
    const file = await seedState(db, "passagem-de-turno:preenchendo", {
      sector: "Carga",
      now: D_NOW,
    });
    expect(file.sector).toBe("Carga");
    const [draft] = await db.select().from(handover);
    expect(draft?.sectorId).toBe(sectorOf("Carga"));
    expect(
      (await itemsOf(draft?.id ?? "")).map((line) => line.quantity),
    ).toEqual([3, 12]);
  });

  it("setor desconhecido lança antes de apagar qualquer coisa", async () => {
    await seedState(db, "passagem-de-turno:preenchendo", { now: D_NOW });
    await expect(
      seedState(db, "passagem-de-turno:sem-itens", {
        sector: "Nada",
        now: D_NOW,
      }),
    ).rejects.toThrow("setor Nada não existe");
    expect(await db.$count(handover)).toBe(1);
  });

  it("o estado seguinte herda turnos, itens e setores ativos (sem-turnos, sem-itens e resumo-inativo não vazam)", async () => {
    for (const name of ["sem-turnos", "sem-itens", "resumo-inativo"]) {
      await seedState(db, `passagem-de-turno:${name}`, { now: D_NOW });
      await seedState(db, "inicio:admin", { now: D_NOW });
      expect(await db.$count(shift, eq(shift.active, false)), name).toBe(0);
      expect(await db.$count(item, eq(item.active, false)), name).toBe(0);
      expect(await db.$count(sector, eq(sector.active, false)), name).toBe(0);
      expect(await db.$count(handoverItem), name).toBe(0);
    }
  });
});

describe("passagem-de-turno — Resumo e Corrigir (os estados da spec §10.1)", () => {
  const DETAIL_STATES = [
    "resumo-aguardando",
    "resumo-voce-entregou",
    "resumo-confirmada",
    "resumo-corrigida",
    "resumo-inativo",
    "resumo-nao-confirmada",
    "corrigir",
    "corrigir-motivo",
  ] as const;

  it.each(
    DETAIL_STATES,
  )("%s devolve o id da entrega de 26/11 do Turno 2 (Rede 20 com observação, Stretch 15, Cinta 0, entregue às 21:52)", async (name) => {
    const file = await seedState(db, `passagem-de-turno:${name}`, {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row).toMatchObject({
      operationalDate: "2026-11-26",
      shiftNameSnapshot: "Turno 2",
      occurrencesText: VISUAL_TEXTS.history.occurrences,
      nextShiftText: VISUAL_TEXTS.history.nextShift,
    });
    expect(row.deliveredAt?.toISOString()).toBe("2026-11-27T00:52:00.000Z");
    expect(await itemsOf(row.id)).toEqual([
      {
        name: "Rede de proteção",
        quantity: 20,
        note: VISUAL_TEXTS.history.note,
      },
      { name: "Stretch", quantity: 15, note: null },
      { name: "Cinta azul", quantity: 0, note: null },
    ]);
    // O snapshot da entrega leva o Stretch em rolo.
    const [stretch] = await db
      .select({
        kind: handoverItem.itemKindSnapshot,
        unit: handoverItem.itemUnitSnapshot,
      })
      .from(handoverItem)
      .innerJoin(item, eq(item.id, handoverItem.itemId))
      .where(
        and(eq(handoverItem.handoverId, row.id), eq(item.name, "Stretch")),
      );
    expect(stretch).toEqual({ kind: "stock", unit: "rolo" });
  });

  it("resumo-aguardando: entregue pelo Bruno, sem confirmação, situação 'awaiting', o admin pode confirmar", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-aguardando", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row).toMatchObject({
      status: "delivered",
      deliveredBy: await idOf("bruno"),
      confirmedBy: null,
    });
    const summary = await summaryOf(file.handover);
    expect(summary.situation).toBe("awaiting");
    expect(summary.corrected).toBe(false);
    expect(summary.capabilities.canConfirm).toBe(true);
  });

  it("resumo-voce-entregou: a mesma entrega, entregue pelo Diego (quem olha)", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-voce-entregou", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row.status).toBe("delivered");
    expect(row.deliveredBy).toBe(await idOf("diego"));
  });

  it("resumo-confirmada: confirmada pela Carla às 22:06 com a observação do recebimento, sem correção", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-confirmada", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row).toMatchObject({
      status: "confirmed",
      deliveredBy: await idOf("bruno"),
      confirmedBy: await idOf("carla"),
      confirmationNote: VISUAL_TEXTS.history.receiptNote,
    });
    expect(row.confirmedAt?.toISOString()).toBe("2026-11-27T01:06:00.000Z");
    expect(await db.$count(handoverCorrection)).toBe(0);
    const summary = await summaryOf(file.handover);
    expect(summary.situation).toBe("confirmed");
    expect(summary.corrected).toBe(false);
  });

  it("resumo-corrigida: a confirmada com as duas correções da Ana em 27/11 às 09:10, na ordem do protótipo", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-corrigida", {
      now: D_NOW,
    });
    const corrections = await db
      .select({
        field: handoverCorrection.field,
        oldValue: handoverCorrection.oldValue,
        newValue: handoverCorrection.newValue,
        reason: handoverCorrection.reason,
        correctedBy: handoverCorrection.correctedBy,
        correctedAt: handoverCorrection.correctedAt,
      })
      .from(handoverCorrection)
      .orderBy(handoverCorrection.correctedAt);
    expect(
      corrections.map((c) => [c.field, c.oldValue, c.newValue, c.reason]),
    ).toEqual([
      ["item_quantity", "18", "20", VISUAL_TEXTS.history.countReason],
      [
        "occurrences_text",
        VISUAL_TEXTS.history.correctionOld,
        VISUAL_TEXTS.history.occurrences,
        VISUAL_TEXTS.history.correctionReason,
      ],
    ]);
    const ana = await idOf("ana");
    for (const c of corrections) expect(c.correctedBy).toBe(ana);
    expect(corrections[0]?.correctedAt.toISOString()).toBe(
      "2026-11-27T12:10:00.000Z",
    );
    const summary = await summaryOf(file.handover);
    expect(summary.corrected).toBe(true);
    expect(summary.situation).toBe("confirmed");
  });

  it("resumo-inativo: só o ULD fica inativo, a entrega continua legível", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-inativo", {
      now: D_NOW,
    });
    expect(await db.$count(sector, eq(sector.active, false))).toBe(1);
    expect(
      await db.$count(
        sector,
        and(eq(sector.id, sectorOf("ULD")), eq(sector.active, false)),
      ),
    ).toBe(1);
    const summary = await summaryOf(file.handover);
    expect(summary.sectorActive).toBe(false);
    expect(summary.situation).toBe("awaiting");
  });

  it("resumo-nao-confirmada: a de 26/11 aguardando e uma mais nova do ULD (27/11, Turno 1), então 'unconfirmed'", async () => {
    const file = await seedState(
      db,
      "passagem-de-turno:resumo-nao-confirmada",
      { now: D_NOW },
    );
    const summary = await summaryOf(file.handover);
    expect(summary.situation).toBe("unconfirmed");
    expect(await db.$count(handover)).toBe(2);
    const [newer] = await db
      .select()
      .from(handover)
      .where(eq(handover.operationalDate, "2026-11-27"));
    expect(newer).toMatchObject({
      status: "delivered",
      shiftNameSnapshot: "Turno 1",
      deliveredBy: await idOf("carla"),
    });
    expect(newer?.deliveredAt?.toISOString()).toBe("2026-11-27T16:52:00.000Z");
    expect(file.handover).not.toBe(newer?.id);
  });

  it("corrigir: entregue e sem confirmação, o admin edita direto; corrigir-motivo: confirmada, o admin corrige com motivo", async () => {
    const edit = await seedState(db, "passagem-de-turno:corrigir", {
      now: D_NOW,
    });
    expect((await handoverById(edit.handover)).status).toBe("delivered");
    expect((await summaryOf(edit.handover)).capabilities.canEditDirectly).toBe(
      true,
    );
    const reason = await seedState(db, "passagem-de-turno:corrigir-motivo", {
      now: D_NOW,
    });
    expect((await handoverById(reason.handover)).status).toBe("confirmed");
    expect(await db.$count(handoverCorrection)).toBe(0);
    expect(
      (await summaryOf(reason.handover)).capabilities.canCorrectWithReason,
    ).toBe(true);
  });

  it("o retrato das abertas na entrega tem as duas solicitações; hoje a 1ª continua solicitada e a 2ª está entregue", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-aguardando", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    const snapshot = await listOpenRequestsAtDelivery(db, ADMIN, {
      sectorId: row.sectorId,
      deliveredAt: row.deliveredAt ?? D_NOW,
    });
    expect(snapshot.total).toBe(2);
    expect(snapshot.staleCount).toBe(2);
    expect(
      snapshot.rows.map((r) => [r.status, r.statusNow, r.daysInStatus]),
    ).toEqual([
      ["requested", "requested", 4],
      ["in_transit", "delivered", 3],
    ]);
    const [moved] = await db
      .select({ at: request.statusChangedAt })
      .from(request)
      .where(eq(request.status, "delivered"));
    expect(moved?.at.toISOString()).toBe("2026-11-27T11:00:00.000Z");
  });

  it("o estado seguinte desfaz o anterior (passagens, correções e solicitações somem)", async () => {
    await seedState(db, "passagem-de-turno:resumo-corrigida", { now: D_NOW });
    await seedState(db, "inicio:primeiro", { now: D_NOW });
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(handoverCorrection)).toBe(0);
    expect(await db.$count(request)).toBe(0);
  });
});

describe("passagens:varias — os 30 dias do protótipo", () => {
  const VISUAL_NOW = new Date("2026-11-27T21:00:00Z");
  const today = saoPauloDate(VISUAL_NOW, 0);
  const admin = authzOf({ role: "admin" });

  function filtersOf(search: Record<string, string>): HistoryFilters {
    return parseHistoryFilters(search, today);
  }

  async function allRows(
    filters: HistoryFilters,
    sectorId: string | null,
    actor = admin,
  ) {
    const first = await listHandoverHistory(
      db,
      actor,
      { filters, sectorId, page: 1 },
      VISUAL_NOW,
    );
    const rows = [...first.rows];
    for (let page = 2; page <= first.pageCount; page++) {
      const next = await listHandoverHistory(
        db,
        actor,
        { filters, sectorId, page },
        VISUAL_NOW,
      );
      rows.push(...next.rows);
    }
    return { first, rows };
  }

  function countBy<T>(rows: readonly T[], key: (row: T) => string) {
    const counts: Record<string, number> = {};
    for (const row of rows) counts[key(row)] = (counts[key(row)] ?? 0) + 1;
    return counts;
  }

  it("o gerador: 88 linhas por setor em 30 dias, 19 em 7, 79 no Intervalo e 352 nos quatro setores", () => {
    expect(PROTO_DAYS).toBe(30);
    expect(protoRows(30, [0])).toHaveLength(88);
    expect(protoRows(7, [0])).toHaveLength(19);
    expect(protoRows(27, [0])).toHaveLength(79);
    expect(protoRows(30, [0, 1, 2, 3])).toHaveLength(352);
    expect(protoRows(7, [0, 1, 2, 3])).toHaveLength(76);
    expect(protoRows(0, [0])).toEqual([]);
    expect(protoRows(30, [])).toEqual([]);
    // Determinístico: a mesma chamada, a mesma lista.
    expect(protoRows(30, [2])).toEqual(protoRows(30, [2]));
  });

  it("o gerador: nunca põe a mesma pessoa para entregar e confirmar, e hoje só tem o rascunho do turno 1", () => {
    const rows = protoRows(30, [0, 1, 2, 3]);
    for (const row of rows) {
      if (row.situation === "confirmed") {
        expect(
          row.confirmer,
          `dia ${row.day} turno ${row.shiftIndex}`,
        ).not.toBe(row.deliverer);
      }
    }
    const today0 = rows.filter((row) => row.day === 0);
    expect(today0).toHaveLength(4);
    for (const row of today0) {
      expect(row).toMatchObject({ shiftIndex: 0, draft: true });
    }
    // O turno 3 de ontem é sempre o que aguarda o recebimento.
    for (const row of rows.filter((r) => r.day === 1 && r.shiftIndex === 2)) {
      expect(row.situation).toBe("awaiting");
    }
  });

  it("ULD em 30 dias: 88 passagens em 5 páginas de 20, com as situações do protótipo", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const { first, rows } = await allRows(
      filtersOf({ periodo: "30" }),
      sectorOf("ULD"),
    );
    expect(first.total).toBe(88);
    expect(first.pageCount).toBe(5);
    expect(first.pageSize).toBe(20);
    expect(rows).toHaveLength(88);
    // Contagens do gerador (conferidas à parte): 1 rascunho de hoje + 5 sem passagem, 1 aguardando, 7 não
    // confirmadas e 74 confirmadas, 10 delas corrigidas.
    expect(countBy(rows, (row) => row.situation)).toEqual({
      missing: 6,
      awaiting: 1,
      unconfirmed: 7,
      confirmed: 74,
    });
    expect(rows.filter((row) => row.corrected)).toHaveLength(10);
    expect(rows.filter((row) => row.hasDraft)).toHaveLength(1);
  }, 60_000);

  it("ULD: as quatro primeiras linhas são as do protótipo (rascunho, aguardando, confirmada corrigida e confirmada)", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const { first } = await allRows(filtersOf({}), sectorOf("ULD"));
    const [draft, awaiting, corrected, plain] = first.rows;

    expect(draft).toMatchObject({
      shiftName: "Turno 1",
      situation: "missing",
      hasDraft: true,
      draftSavedByName: VISUAL_PEOPLE.carla.name,
    });
    expect(draft?.draftSavedAt?.toISOString()).toBe(
      saoPauloAt("07:58", VISUAL_NOW).toISOString(),
    );
    expect(awaiting).toMatchObject({
      shiftName: "Turno 3",
      situation: "awaiting",
      deliveredByName: VISUAL_PEOPLE.carla.name,
    });
    expect(awaiting?.deliveredAt?.toISOString()).toBe(
      saoPauloAt("05:50", VISUAL_NOW).toISOString(),
    );
    expect(corrected).toMatchObject({
      shiftName: "Turno 2",
      situation: "confirmed",
      corrected: true,
      deliveredByName: VISUAL_PEOPLE.bruno.name,
      confirmedByName: VISUAL_PEOPLE.ana.name,
    });
    expect(plain).toMatchObject({
      shiftName: "Turno 1",
      situation: "confirmed",
      corrected: false,
      deliveredByName: VISUAL_PEOPLE.diego.name,
      confirmedByName: VISUAL_PEOPLE.ana.name,
    });
    expect(plain?.deliveredAt?.toISOString()).toBe(
      saoPauloAt(
        "13:47",
        new Date(VISUAL_NOW.getTime() - 24 * 3_600_000),
      ).toISOString(),
    );
  }, 60_000);

  it("os períodos do protótipo: 7 dias dão 19 linhas e uma página, o Intervalo de 01/11 a 27/11 dá 79 em 4 páginas", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const week = await listHandoverHistory(
      db,
      admin,
      { filters: filtersOf({}), sectorId: sectorOf("ULD"), page: 1 },
      VISUAL_NOW,
    );
    expect(week.total).toBe(19);
    expect(week.pageCount).toBe(1);
    const range = await listHandoverHistory(
      db,
      admin,
      {
        filters: filtersOf({
          periodo: "intervalo",
          de: "2026-11-01",
          ate: "2026-11-27",
        }),
        sectorId: sectorOf("ULD"),
        page: 1,
      },
      VISUAL_NOW,
    );
    expect(range.total).toBe(79);
    expect(range.pageCount).toBe(4);
  }, 60_000);

  it("'Todos os setores': 76 linhas em 7 dias, a primeira página com os quatro setores e hoje em ordem alfabética", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const { first } = await allRows(filtersOf({}), null);
    expect(first.total).toBe(76);
    expect(first.pageCount).toBe(4);
    expect(first.rows.slice(0, 4).map((row) => row.sectorName)).toEqual([
      "Carga",
      "Operações",
      "Rampa",
      "ULD",
    ]);
    for (const row of first.rows.slice(0, 4)) {
      expect(row).toMatchObject({ shiftName: "Turno 1", hasDraft: true });
    }
    expect(new Set(first.rows.map((row) => row.sectorName)).size).toBe(4);
  }, 60_000);

  it("o operador só vê o setor dele (19 linhas em 7 dias), mesmo com os outros semeados", async () => {
    await seedState(db, "passagens:varias-operador-escuro", {
      now: VISUAL_NOW,
    });
    const operator = authzOf({ role: "operator", sectorId: sectorOf("ULD") });
    const { rows } = await allRows(filtersOf({}), sectorOf("Carga"), operator);
    expect(rows).toHaveLength(19);
    expect(new Set(rows.map((row) => row.sectorName))).toEqual(
      new Set(["ULD"]),
    );
  }, 60_000);

  it("filtro de item: só as passagens com linha do primeiro item do ULD (50 de 88; o app não lista 'Sem passagem' por item)", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const [net] = await db
      .select({ id: item.id })
      .from(item)
      .where(
        and(
          eq(item.sectorId, sectorOf("ULD")),
          eq(item.name, "Rede de proteção"),
        ),
      );
    const { first } = await allRows(
      filtersOf({ periodo: "30", item: net?.id ?? "" }),
      sectorOf("ULD"),
    );
    expect(first.total).toBe(50);
  }, 60_000);

  it("'poucas' e 'vazio' seguem como eram: 4 linhas (a de hoje e as 3 de ontem) e nenhuma", async () => {
    await seedState(db, "passagens:poucas-admin-escuro", { now: VISUAL_NOW });
    const few = await allRows(filtersOf({}), sectorOf("ULD"));
    expect(few.first.total).toBe(4);
    expect(countBy(few.rows, (row) => row.situation)).toEqual({
      missing: 1,
      confirmed: 2,
      awaiting: 1,
    });
    expect(few.rows.filter((row) => row.corrected)).toHaveLength(1);

    await seedState(db, "passagens:vazio-admin-escuro", { now: VISUAL_NOW });
    const empty = await listHandoverHistory(
      db,
      admin,
      { filters: filtersOf({}), sectorId: sectorOf("ULD"), page: 1 },
      VISUAL_NOW,
    );
    expect(empty.total).toBe(0);
  }, 60_000);

  it("o estado seguinte desfaz o 30 dias (nenhuma passagem, correção ou linha de item sobra)", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    expect(await db.$count(handover)).toBeGreaterThan(300);
    expect(await db.$count(handoverCorrection)).toBeGreaterThan(0);
    await seedState(db, "inicio:primeiro", { now: VISUAL_NOW });
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(handoverCorrection)).toBe(0);
    expect(await db.$count(handoverItem)).toBe(0);
  }, 60_000);
});

// Solicitações (handoff #4, refeita): o gerador do protótipo no mundo do seed. 18:00 de uma sexta em São Paulo
// (o relógio visual): o seed põe a mudança de status às 12:00 do dia `dis`, então os dias no status e a parada
// (mais de 72 h) dão o `dis` e o `dis >= 3` do protótipo, e o relógio pode correr horas sem mudar nenhum dos dois.
const SOL_NOW = new Date("2026-11-27T21:00:00Z");
const OPEN_STATUSES = ["requested", "in_transit"];

/** Uma assinatura por solicitação: setor, status, dias no status, dia da criação e parada. */
async function requestSignatures(now: Date): Promise<string[]> {
  const sectorIndex = new Map(
    VISUAL_SECTORS.map(
      (entry, index) => [sectorOf(entry.name), index] as const,
    ),
  );
  const rows = await db
    .select({
      sectorId: request.sectorId,
      status: request.status,
      createdAt: request.createdAt,
      statusChangedAt: request.statusChangedAt,
    })
    .from(request);
  return rows
    .map((row) =>
      [
        sectorIndex.get(row.sectorId),
        row.status,
        daysInStatus(row.statusChangedAt, now),
        saoPauloDate(row.createdAt),
        isStale(row.status, row.statusChangedAt, now),
      ].join("|"),
    )
    .sort();
}

function expectedSignatures(rows: readonly ProtoRequest[], now: Date) {
  return rows
    .map((row) =>
      [
        row.sectorIndex,
        row.status,
        row.daysInStatus,
        saoPauloDate(now, -row.daysSinceCreated),
        OPEN_STATUSES.includes(row.status) && row.daysInStatus >= 3,
      ].join("|"),
    )
    .sort();
}

async function destinationStates() {
  return db
    .select({ name: destination.name, active: destination.active })
    .from(destination)
    .orderBy(destination.name);
}

describe("solicitacoes — o gerador do protótipo no mundo do seed", () => {
  it("varias: as 76 do gerador, com dias no status, dia da criação e parada do protótipo, 19 por setor", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });

    expect(await requestSignatures(SOL_NOW)).toEqual(
      expectedSignatures(protoRequests(PROTO_REQUESTS), SOL_NOW),
    );
    expect(await db.$count(request)).toBe(76);
    for (const [status, total] of [
      ["requested", 20],
      ["in_transit", 16],
      ["delivered", 33],
      ["cancelled", 7],
    ] as const) {
      expect(await db.$count(request, eq(request.status, status)), status).toBe(
        total,
      );
    }
    for (const { name } of VISUAL_SECTORS) {
      expect(
        await db.$count(request, eq(request.sectorId, sectorOf(name))),
        name,
      ).toBe(19);
    }
  }, 60_000);

  it("nenhuma solicitação nasce no futuro e o status nunca muda antes da criação", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const rows = await db
      .select({
        createdAt: request.createdAt,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request);
    expect(rows).toHaveLength(76);
    for (const row of rows) {
      expect(row.statusChangedAt.getTime()).toBeGreaterThanOrEqual(
        row.createdAt.getTime(),
      );
      expect(row.statusChangedAt.getTime()).toBeLessThan(SOL_NOW.getTime());
    }
  }, 60_000);

  it("a primeira e a quarta do gerador gravam o dia, a hora, o item e o status do protótipo", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const carla = await userIdByEmail(db, VISUAL_PEOPLE.carla.email);
    const diego = await userIdByEmail(db, VISUAL_PEOPLE.diego.email);

    // Índice 0: ULD, entregue, criada há 25 dias às 08:20 e entregue há 23 dias, a Carla; a Cinta azul (3º item), 6.
    const first = await db
      .select({
        id: request.id,
        status: request.status,
        sectorId: request.sectorId,
        createdBy: request.createdBy,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request)
      .where(
        and(
          eq(request.description, REQUEST_DESCRIPTIONS[0] ?? ""),
          eq(request.createdAt, new Date("2026-11-02T08:20:00-03:00")),
        ),
      );
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({
      status: "delivered",
      sectorId: sectorOf("ULD"),
      createdBy: carla,
      statusChangedAt: new Date("2026-11-04T12:00:00-03:00"),
    });
    expect(
      await db
        .select({
          name: requestItem.itemNameSnapshot,
          quantity: requestItem.quantity,
        })
        .from(requestItem)
        .where(eq(requestItem.requestId, first[0]?.id ?? "")),
    ).toEqual([{ name: "Cinta azul", quantity: 6 }]);

    // Índice 3: Rampa, solicitada, criada ontem às 11:24 pelo Diego; a mudança de status é de hoje às 12:00.
    const fourth = await db
      .select({
        id: request.id,
        status: request.status,
        sectorId: request.sectorId,
        createdBy: request.createdBy,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request)
      .where(
        and(
          eq(request.description, REQUEST_DESCRIPTIONS[3] ?? ""),
          eq(request.createdAt, new Date("2026-11-26T11:24:00-03:00")),
        ),
      );
    expect(fourth).toHaveLength(1);
    expect(fourth[0]).toMatchObject({
      status: "requested",
      sectorId: sectorOf("Rampa"),
      createdBy: diego,
      statusChangedAt: new Date("2026-11-27T12:00:00-03:00"),
    });
  }, 60_000);

  it("a linha do tempo fecha com o status, e cada cancelada leva o motivo ligado ao evento", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const requests = await db
      .select({ id: request.id, status: request.status })
      .from(request);
    const events = await db
      .select({
        requestId: requestStatusEvent.requestId,
        from: requestStatusEvent.fromStatus,
        to: requestStatusEvent.toStatus,
      })
      .from(requestStatusEvent)
      .orderBy(requestStatusEvent.changedAt, requestStatusEvent.seq);
    const byRequest = new Map<string, typeof events>();
    for (const event of events) {
      byRequest.set(event.requestId, [
        ...(byRequest.get(event.requestId) ?? []),
        event,
      ]);
    }
    const lengths = {
      requested: 1,
      in_transit: 2,
      delivered: 3,
      cancelled: 2,
    } as const;
    for (const row of requests) {
      const chain = byRequest.get(row.id) ?? [];
      expect(chain, row.status).toHaveLength(lengths[row.status]);
      expect(chain[0]?.from).toBeNull();
      expect(chain[0]?.to).toBe("requested");
      expect(chain.at(-1)?.to).toBe(row.status);
      for (const [index, event] of chain.entries()) {
        if (index > 0) expect(event.from).toBe(chain[index - 1]?.to);
      }
    }

    const reasons = await db
      .select({
        body: requestComment.body,
        authorId: requestComment.authorId,
        statusEventId: requestComment.statusEventId,
        deletedAt: requestComment.deletedAt,
      })
      .from(requestComment)
      .where(sql`${requestComment.statusEventId} is not null`);
    expect(reasons).toHaveLength(7);
    for (const reason of reasons) {
      expect(REQUEST_REASONS).toContain(reason.body);
      expect(reason.deletedAt).toBeNull();
    }
  }, 60_000);

  it("itens do próprio setor com 1 a 30 unidades; comentários do gerador; destino da lista ou 'Outro'", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const lines = await db
      .select({
        requestSector: request.sectorId,
        itemSector: item.sectorId,
        quantity: requestItem.quantity,
      })
      .from(requestItem)
      .innerJoin(request, eq(request.id, requestItem.requestId))
      .innerJoin(item, eq(item.id, requestItem.itemId));
    expect(lines).toHaveLength(60);
    for (const line of lines) {
      expect(line.itemSector).toBe(line.requestSector);
      expect(line.quantity).toBeGreaterThanOrEqual(1);
      expect(line.quantity).toBeLessThanOrEqual(30);
    }

    const plain = await db
      .select({ body: requestComment.body })
      .from(requestComment)
      .where(isNull(requestComment.statusEventId));
    expect(plain).toHaveLength(42);
    for (const comment of plain) {
      expect(REQUEST_COMMENTS).toContain(comment.body);
    }

    const others = await db
      .select({ other: request.destinationOther })
      .from(request)
      .where(isNull(request.destinationId));
    expect(others).toHaveLength(11);
    for (const row of others) {
      expect(REQUEST_OTHER_DESTINATIONS).toContain(row.other);
    }
    expect(
      await db.$count(
        request,
        sql`${request.destinationId} is not null and ${request.destinationOther} is null`,
      ),
    ).toBe(65);
    for (const row of await db
      .selectDistinct({ description: request.description })
      .from(request)) {
      expect(REQUEST_DESCRIPTIONS).toContain(row.description);
    }
  }, 60_000);

  it("quem criou segue o gerador (15, 22, 20 e 19) e nenhuma tem passagem de origem", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    for (const [key, total] of [
      ["ana", 15],
      ["bruno", 22],
      ["carla", 20],
      ["diego", 19],
    ] as const) {
      const id = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
      expect(await db.$count(request, eq(request.createdBy, id)), key).toBe(
        total,
      );
    }
    expect(await db.$count(request, isNull(request.originHandoverId))).toBe(76);
  }, 60_000);

  it("o --setor só muda o state.json: as 76 continuam nos quatro setores", async () => {
    const file = await seedState(db, "solicitacoes:varias", {
      sector: "Carga",
      now: SOL_NOW,
    });
    expect(file).toMatchObject({
      sector: "Carga",
      sectorId: sectorOf("Carga"),
    });
    expect(await requestSignatures(SOL_NOW)).toEqual(
      expectedSignatures(protoRequests(PROTO_REQUESTS), SOL_NOW),
    );
  }, 60_000);

  it("poucas: as 16 primeiras do gerador (2 solicitadas, 4 em trânsito, 10 entregues)", async () => {
    await seedState(db, "solicitacoes:poucas", { now: SOL_NOW });
    expect(await requestSignatures(SOL_NOW)).toEqual(
      expectedSignatures(protoRequests(FEW_REQUESTS), SOL_NOW),
    );
    expect(await db.$count(request)).toBe(16);
    expect(await db.$count(request, eq(request.status, "requested"))).toBe(2);
    expect(await db.$count(request, eq(request.status, "in_transit"))).toBe(4);
    expect(await db.$count(request, eq(request.status, "delivered"))).toBe(10);
    expect(await db.$count(request, eq(request.status, "cancelled"))).toBe(0);
    expect(await db.$count(requestItem)).toBe(12);
    expect(await db.$count(requestComment)).toBe(15);
  }, 60_000);

  it("vazio: nenhuma solicitação, evento, item nem comentário, e todos os destinos ativos", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    await seedState(db, "solicitacoes:vazio", { now: SOL_NOW });
    expect(await db.$count(request)).toBe(0);
    expect(await db.$count(requestStatusEvent)).toBe(0);
    expect(await db.$count(requestItem)).toBe(0);
    expect(await db.$count(requestComment)).toBe(0);
    expect((await destinationStates()).every((row) => row.active)).toBe(true);
  }, 60_000);

  it("o Box 7 (o quinto destino) fica inativo depois de inserir, em varias e em poucas, e o estado seguinte o reativa", async () => {
    expect(VISUAL_DESTINATIONS[4]).toBe("Box 7");
    for (const state of ["solicitacoes:varias", "solicitacoes:poucas"]) {
      await seedState(db, state, { now: SOL_NOW });
      const rows = await destinationStates();
      expect(rows).toHaveLength(5);
      expect(rows.filter((row) => !row.active).map((row) => row.name)).toEqual([
        "Box 7",
      ]);
    }
    await seedState(db, "inicio:primeiro", { now: SOL_NOW });
    expect((await destinationStates()).every((row) => row.active)).toBe(true);
  }, 60_000);

  it("semear de novo troca tudo: nada do estado anterior sobra", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    expect(await db.$count(request)).toBe(76);
    expect(await db.$count(requestItem)).toBe(60);
  }, 60_000);
});
