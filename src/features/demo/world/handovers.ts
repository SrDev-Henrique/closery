import type { CorrectionField, HandoverStatus } from "@/db/schema/handovers";
import { addDays, todayInSaoPaulo } from "@/features/handovers/saoPaulo";

import {
  DEMO_SECTORS,
  type DemoCoverage,
  type DemoItem,
  type DemoSector,
} from "./catalog";
import { demoUuid } from "./ids";
import { DEMO_EMPLOYEES, type DemoPerson } from "./people";
import { demoRng, intBetween, pickFrom } from "./rng";
import {
  CONFIRMATION_NOTES,
  CORRECTION_ADDENDUMS,
  CORRECTION_REASONS,
  ITEM_NOTES,
  NEXT_SHIFT,
  OCCURRENCES,
} from "./texts";
import {
  DAY_MS,
  earlier,
  later,
  MINUTE_MS,
  plusHours,
  plusMinutes,
  saoPauloInstant,
} from "./time";

// O plano das passagens do mundo inventado: uma função PURA do relógio (`now`) que devolve as linhas que o seed grava.
// Sem banco e sem `Math.random`: o mesmo `now` dá sempre o mesmo plano, e o conteúdo de cada passagem (quantidades,
// textos, quem entregou) depende só da chave natural dela (setor + turno + dia), nunca de quando o mundo foi restaurado.
// As datas são todas relativas a `now`, nunca no futuro, e as pessoas aparecem pelo `slug` (o seed troca pelo id).

export type PlannedHandoverItem = {
  itemKey: string;
  quantity: number;
  note: string | null;
};

export type PlannedCorrection = {
  id: string;
  field: CorrectionField;
  itemKey: string | null;
  oldValue: string;
  newValue: string;
  reason: string;
  correctedBy: string;
  correctedAt: Date;
};

export type PlannedHandover = {
  id: string;
  sectorKey: string;
  shiftKey: string;
  operationalDate: string;
  status: HandoverStatus;
  occurrencesText: string;
  nextShiftText: string;
  deliveredBy: string | null;
  deliveredAt: Date | null;
  confirmedBy: string | null;
  confirmedAt: Date | null;
  confirmationNote: string | null;
  updatedBy: string;
  updatedAt: Date;
  createdAt: Date;
  /** Nome do turno congelado na entrega; nulo no rascunho. */
  shiftNameSnapshot: string | null;
  /** Início e fim do turno (instantes): a passagem de um turno que atravessa a meia-noite fica no dia em que ele começou. */
  shiftStartsAt: Date;
  shiftEndsAt: Date;
  items: PlannedHandoverItem[];
  corrections: PlannedCorrection[];
};

export type Slot = {
  shiftKey: string;
  shiftIndex: number;
  date: string;
  startsAt: Date;
  endsAt: Date;
};

// Um turno que acabou há menos de um minuto ainda não tem passagem: a entrega vem logo antes ou logo depois do fim.
const ENDED_MARGIN_MS = MINUTE_MS;

// Primeira correção na 5ª passagem do setor e uma a cada 6 depois: algumas, nunca a maioria (a regra de ouro da
// demo é "a maioria confirmada, sem corrigir").
const FIRST_CORRECTED_RANK = 4;
const CORRECTION_EVERY = 6;

// A cada 5 dias a confirmação sai de um administrador, não do colega do setor: mostra o papel dele sem virar regra.
const ADMIN_CONFIRMS_EVERY_DAYS = 5;

/** O turno `k` (0 = o mais recente já encerrado) entra no plano? Ver `DemoCoverage`. */
export function isCovered(coverage: DemoCoverage, k: number): boolean {
  if (k < 0 || k >= coverage.reach) return false;
  if (k < coverage.dense) return true;
  return (k - coverage.dense) % coverage.stride === 0;
}

/**
 * Os turnos do setor em dias de São Paulo a partir de hoje para trás: os já encerrados (do mais recente para o
 * mais antigo) e os que estão rodando agora. Turno que começa depois de `now` não entra.
 */
export function enumerateSlots(
  sector: DemoSector,
  now: Date,
): { ended: Slot[]; running: Slot[] } {
  const today = todayInSaoPaulo(now);
  const days = Math.ceil(sector.coverage.reach / sector.shifts.length) + 2;
  const ended: Slot[] = [];
  const running: Slot[] = [];
  for (let back = 0; back <= days; back++) {
    const date = addDays(today, -back);
    for (const [shiftIndex, shift] of sector.shifts.entries()) {
      const startsAt = saoPauloInstant(date, shift.startsAt);
      const endDate = shift.endsAt <= shift.startsAt ? addDays(date, 1) : date;
      const endsAt = saoPauloInstant(endDate, shift.endsAt);
      const slot = { shiftKey: shift.key, shiftIndex, date, startsAt, endsAt };
      if (endsAt.getTime() <= now.getTime() - ENDED_MARGIN_MS) {
        ended.push(slot);
      } else if (
        startsAt.getTime() <= now.getTime() &&
        now.getTime() < endsAt.getTime()
      ) {
        running.push(slot);
      }
    }
  }
  ended.sort(
    (a, b) =>
      b.endsAt.getTime() - a.endsAt.getTime() || b.shiftIndex - a.shiftIndex,
  );
  return { ended, running };
}

function epochDay(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

// O estoque oscila devagar em torno do meio da faixa (uma curva por item, defasada), com um ruído pequeno: o gráfico
// do dashboard mostra uma linha que parece contagem de verdade, não um sorteio solto a cada turno.
function stockQuantity(
  item: DemoItem,
  day: number,
  shiftIndex: number,
  rng: () => number,
): number {
  const [min, max] = item.range;
  const phase = demoRng(`fase|${item.key}`)() * Math.PI * 2;
  const mid = (min + max) / 2;
  const amplitude = ((max - min) / 2) * 0.75;
  const wave = Math.sin(day / 3 + phase + shiftIndex * 0.4);
  const noise = (rng() - 0.5) * 2;
  return Math.max(
    min,
    Math.min(max, Math.round(mid + amplitude * wave + noise)),
  );
}

// O controle soma no período: boa parte dos turnos fecha em zero e o resto em poucas unidades.
function controlQuantity(item: DemoItem, rng: () => number): number {
  const [, max] = item.range;
  if (rng() < 0.4) return 0;
  return intBetween(rng, 1, Math.max(1, max));
}

function buildItems(
  sector: DemoSector,
  slot: Slot,
  rng: () => number,
  only: number | null,
): PlannedHandoverItem[] {
  const day = epochDay(slot.date);
  const lines = sector.items.map((item) => {
    const quantity =
      item.kind === "stock"
        ? stockQuantity(item, day, slot.shiftIndex, rng)
        : controlQuantity(item, rng);
    const wantsNote = rng() < (item.kind === "control" ? 0.3 : 0.06);
    const note = quantity > 0 && wantsNote ? pickFrom(rng, ITEM_NOTES) : null;
    return { itemKey: item.key, quantity, note };
  });
  // O rascunho só tem as linhas que a pessoa já mexeu (as primeiras).
  return only === null ? lines : lines.slice(0, only);
}

function textFor(
  pool: Readonly<Record<string, readonly string[]>>,
  sector: DemoSector,
  slot: Slot,
  offset: number,
): string {
  const texts = pool[sector.key];
  if (!texts || texts.length === 0) {
    throw new Error(`demo: sem textos para o setor ${sector.key}`);
  }
  // Em ordem cronológica, turnos seguidos pegam textos diferentes (o conjunto é maior que os turnos de um dia).
  const index =
    (epochDay(slot.date) * sector.shifts.length + slot.shiftIndex + offset) %
    texts.length;
  return texts[index] ?? "";
}

function operatorsOf(sector: DemoSector): DemoPerson[] {
  return DEMO_EMPLOYEES.filter(
    (person) => person.role === "operator" && person.sectorKey === sector.key,
  );
}

function adminsOf(): DemoPerson[] {
  return DEMO_EMPLOYEES.filter((person) => person.role === "admin");
}

function idOf(sector: DemoSector, slot: Slot): string {
  return demoUuid("handover", sector.key, slot.shiftKey, slot.date);
}

function buildDraft(
  sector: DemoSector,
  slot: Slot,
  now: Date,
  running: boolean,
): PlannedHandover {
  const key = `${sector.key}|${slot.shiftKey}|${slot.date}`;
  const rng = demoRng(`rascunho|${key}`);
  const operators = operatorsOf(sector);
  const author = pickFrom(rng, operators);
  const createdAt = earlier(
    plusMinutes(slot.startsAt, 10 + intBetween(rng, 0, 20)),
    now,
  );
  // O rascunho em andamento foi salvo há poucos minutos; o esquecido, algumas horas depois do começo do turno.
  const updatedAt = running
    ? earlier(later(plusMinutes(slot.startsAt, 45), plusMinutes(now, -9)), now)
    : plusHours(slot.startsAt, 3);
  return {
    id: idOf(sector, slot),
    sectorKey: sector.key,
    shiftKey: slot.shiftKey,
    operationalDate: slot.date,
    status: "draft",
    occurrencesText: textFor(OCCURRENCES, sector, slot, 0),
    nextShiftText: running ? "" : textFor(NEXT_SHIFT, sector, slot, 2),
    deliveredBy: null,
    deliveredAt: null,
    confirmedBy: null,
    confirmedAt: null,
    confirmationNote: null,
    updatedBy: author.slug,
    updatedAt: later(updatedAt, createdAt),
    createdAt,
    shiftNameSnapshot: null,
    shiftStartsAt: slot.startsAt,
    shiftEndsAt: slot.endsAt,
    items: buildItems(sector, slot, demoRng(`itens|${key}`), 3),
    corrections: [],
  };
}

function buildDelivered(
  sector: DemoSector,
  slot: Slot,
  now: Date,
  status: "delivered" | "confirmed",
): PlannedHandover {
  // Duas sequências independentes: o que sai de `rng` (horários, quem confirma) depende do status, que muda com o
  // tempo (a entregue de hoje é a recebida de amanhã); as quantidades saem de outra, e por isso não mudam junto.
  const key = `${sector.key}|${slot.shiftKey}|${slot.date}`;
  const rng = demoRng(`passagem|${key}`);
  const operators = operatorsOf(sector);
  const day = epochDay(slot.date);
  const deliverer = operators[(day + slot.shiftIndex) % operators.length];
  if (!deliverer) throw new Error(`demo: setor ${sector.key} sem operador`);
  const deliveredAt = earlier(
    plusMinutes(slot.endsAt, -8 + intBetween(rng, 0, 14)),
    plusMinutes(now, -1),
  );
  const createdAt = plusMinutes(slot.startsAt, 10 + intBetween(rng, 0, 25));

  let confirmedBy: string | null = null;
  let confirmedAt: Date | null = null;
  let confirmationNote: string | null = null;
  if (status === "confirmed") {
    const byAdmin = day % ADMIN_CONFIRMS_EVERY_DAYS === 0;
    const colleague = operators.find(
      (person) => person.slug !== deliverer.slug,
    );
    const confirmer = byAdmin
      ? pickFrom(rng, adminsOf())
      : (colleague ?? pickFrom(rng, adminsOf()));
    confirmedBy = confirmer.slug;
    confirmedAt = earlier(
      later(plusMinutes(deliveredAt, 10 + intBetween(rng, 0, 45)), deliveredAt),
      plusMinutes(now, -1),
    );
    confirmationNote = rng() < 0.35 ? pickFrom(rng, CONFIRMATION_NOTES) : null;
  }

  return {
    id: idOf(sector, slot),
    sectorKey: sector.key,
    shiftKey: slot.shiftKey,
    operationalDate: slot.date,
    status,
    occurrencesText: textFor(OCCURRENCES, sector, slot, 0),
    nextShiftText: textFor(NEXT_SHIFT, sector, slot, 3),
    deliveredBy: deliverer.slug,
    deliveredAt,
    confirmedBy,
    confirmedAt,
    confirmationNote,
    updatedBy: deliverer.slug,
    updatedAt: deliveredAt,
    createdAt,
    shiftNameSnapshot: sector.shifts[slot.shiftIndex]?.name ?? null,
    shiftStartsAt: slot.startsAt,
    shiftEndsAt: slot.endsAt,
    items: buildItems(sector, slot, demoRng(`itens|${key}`), null),
    corrections: [],
  };
}

function differentNote(current: string | null, seed: number): string {
  const first = ITEM_NOTES[seed % ITEM_NOTES.length] ?? "";
  if (first !== current) return first;
  return ITEM_NOTES[(seed + 1) % ITEM_NOTES.length] ?? "";
}

// A quantidade antiga de uma correção: um pouco acima ou abaixo da final, nunca igual e nunca negativa.
function oldQuantityOf(finalQuantity: number): number {
  return finalQuantity > 1 ? finalQuantity - 1 : finalQuantity + 2;
}

/**
 * Aplica uma correção do administrador a uma passagem confirmada, do jeito que `correctHandover` a grava: o valor
 * vigente fica na passagem (`items`, textos), o antigo e o novo ficam nas linhas de correção, todas com o mesmo
 * motivo, o mesmo autor e o mesmo instante (um por campo alterado). A passagem passa a ter `updatedBy`/`updatedAt` da
 * correção. As seis variantes giram: quantidade, observação, ocorrências, recado, quantidade e observação do mesmo
 * item, e duas quantidades.
 */
function applyCorrection(
  planned: PlannedHandover,
  sector: DemoSector,
  ordinal: number,
  now: Date,
): void {
  const admins = adminsOf();
  const admin = admins[ordinal % admins.length];
  if (!admin || planned.confirmedAt === null) return;
  const variant = ordinal % CORRECTION_REASONS.length;
  const reason = CORRECTION_REASONS[variant] ?? "Correção do administrador";
  const correctedAt = earlier(
    later(
      plusHours(planned.confirmedAt, 3 + (ordinal % 5) * 4),
      plusMinutes(planned.confirmedAt, 1),
    ),
    plusMinutes(now, -5),
  );

  const controls = sector.items.filter((item) => item.kind === "control");
  const first = controls[ordinal % controls.length];
  const second = controls[(ordinal + 1) % controls.length];
  if (!first || !second) return;

  const line = (key: string) => {
    const found = planned.items.find((entry) => entry.itemKey === key);
    if (!found) throw new Error(`demo: item ${key} fora da passagem`);
    return found;
  };
  const corrections: PlannedCorrection[] = [];
  const push = (
    field: CorrectionField,
    itemKey: string | null,
    oldValue: string,
    newValue: string,
  ) => {
    corrections.push({
      id: demoUuid("correction", planned.id, String(corrections.length)),
      field,
      itemKey,
      oldValue,
      newValue,
      reason,
      correctedBy: admin.slug,
      correctedAt,
    });
  };
  const fixQuantity = (key: string) => {
    const target = line(key);
    target.quantity = Math.max(1, target.quantity);
    push(
      "item_quantity",
      key,
      String(oldQuantityOf(target.quantity)),
      String(target.quantity),
    );
  };
  const fixNote = (key: string) => {
    // Observação de um item sem nenhuma unidade contada não faz sentido: a quantidade é corrigida junto.
    if (line(key).quantity === 0) fixQuantity(key);
    const target = line(key);
    const before = target.note;
    target.note = differentNote(before, ordinal);
    push("item_note", key, before ?? "", target.note);
  };

  switch (variant) {
    case 0:
      fixQuantity(first.key);
      break;
    case 1:
      fixNote(first.key);
      break;
    case 2: {
      const before = planned.occurrencesText;
      const addendum =
        CORRECTION_ADDENDUMS[ordinal % CORRECTION_ADDENDUMS.length];
      planned.occurrencesText = `${before} ${addendum ?? ""}`.trim();
      push("occurrences_text", null, before, planned.occurrencesText);
      break;
    }
    case 3: {
      const before = planned.nextShiftText;
      const addendum =
        CORRECTION_ADDENDUMS[(ordinal + 1) % CORRECTION_ADDENDUMS.length];
      planned.nextShiftText = `${before} ${addendum ?? ""}`.trim();
      push("next_shift_text", null, before, planned.nextShiftText);
      break;
    }
    case 4:
      fixQuantity(first.key);
      fixNote(first.key);
      break;
    default:
      fixQuantity(first.key);
      if (second.key !== first.key) fixQuantity(second.key);
      break;
  }

  planned.corrections = corrections;
  planned.updatedBy = admin.slug;
  planned.updatedAt = correctedAt;
}

/**
 * Todas as passagens do mundo inventado para o instante `now`: as encerradas que a cobertura de cada setor escolhe
 * (a mais recente de cada setor entregue e à espera de confirmação, as outras recebidas, algumas depois corrigidas
 * pelo administrador), o rascunho do turno que está rodando e o rascunho esquecido de um setor. Ordem: setor, depois
 * do mais recente para o mais antigo.
 */
export function planHandovers(now: Date): PlannedHandover[] {
  const planned: PlannedHandover[] = [];
  let correctionOrdinal = 0;

  for (const sector of DEMO_SECTORS) {
    const { ended, running } = enumerateSlots(sector, now);
    const covered = ended.filter((_, k) => isCovered(sector.coverage, k));

    for (const [rank, slot] of covered.entries()) {
      if (rank === sector.drafts.staleAtRank) {
        planned.push(buildDraft(sector, slot, now, false));
        continue;
      }
      const status = rank === 0 ? "delivered" : "confirmed";
      const handover = buildDelivered(sector, slot, now, status);
      const corrected =
        status === "confirmed" &&
        rank >= FIRST_CORRECTED_RANK &&
        (rank - FIRST_CORRECTED_RANK) % CORRECTION_EVERY === 0;
      if (corrected) {
        applyCorrection(handover, sector, correctionOrdinal, now);
        correctionOrdinal += 1;
      }
      planned.push(handover);
    }

    if (sector.drafts.running) {
      for (const slot of running) {
        planned.push(buildDraft(sector, slot, now, true));
      }
    }
  }
  return planned;
}

/** O dia mais antigo com passagem: os turnos "nascem" nesse dia (o histórico só cobra passagem depois do cadastro do turno). */
export function earliestOperationalDate(
  handovers: readonly PlannedHandover[],
  now: Date,
): string {
  let earliest = todayInSaoPaulo(now);
  for (const handover of handovers) {
    if (handover.operationalDate < earliest) {
      earliest = handover.operationalDate;
    }
  }
  return earliest;
}
