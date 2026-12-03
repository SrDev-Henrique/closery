import {
  ITEM_UNIT_LABELS,
  OTHER_UNIT,
  splitUnit,
} from "@/features/admin/itemOptions";
import {
  findOverlaps,
  formatDuration,
  type OverlapWarning,
  shiftSegments,
  suggestShiftName,
  suggestShiftTimes,
} from "@/features/admin/shiftRules";
import { MINUTES_PER_DAY, parseTimeOfDay } from "@/features/admin/timeOfDay";
import type { SetupSector, SetupShift } from "@/features/onboarding/snapshot";
import { joinNames } from "@/lib/plural";

// A lógica pura das telas de Configuração: a linha do dia, o aviso de sobreposição, a sugestão do próximo
// turno e de onde copiar. Sem React, sem relógio e sem banco: cada função recebe o que precisa.

type TimeRange = { startsAt: string; endsAt: string };
type NamedShift = TimeRange & { id: string; name: string };

/** O menor segmento que ainda leva o nome do turno dentro da barra: 2 h 30 (handoff, linha do dia). */
export const DAY_LINE_LABEL_MIN_MINUTES = 150;

/** A régua da linha do dia: de 6 em 6 horas. */
export const DAY_RULER = ["00h", "06h", "12h", "18h", "24h"] as const;

export type DayBar = {
  /** O turno a que a barra pertence (um turno que passa da meia-noite tem duas barras). */
  shiftId: string;
  /** Posição e largura em % do trilho de 24 h. */
  left: number;
  width: number;
  /** O nome, só no maior segmento do turno e só se ele tiver pelo menos 2 h 30; senão `null`. */
  label: string | null;
};

function isValidRange(range: TimeRange): boolean {
  return (
    parseTimeOfDay(range.startsAt) !== null &&
    parseTimeOfDay(range.endsAt) !== null
  );
}

/**
 * As barras da linha do dia (24 h): uma por segmento de cada turno. Um turno que passa da meia-noite vira
 * dois segmentos; o nome fica no maior deles, e só se ele tiver pelo menos 2 h 30. Turno com horário que
 * não lê (não existe no banco) é ignorado.
 */
export function dayLineBars(shifts: readonly NamedShift[]): DayBar[] {
  const bars: DayBar[] = [];
  for (const shift of shifts) {
    if (!isValidRange(shift)) continue;
    const segments = shiftSegments(shift);
    let largest = -1;
    let largestLength = 0;
    segments.forEach(([from, to], index) => {
      if (to - from > largestLength) {
        largest = index;
        largestLength = to - from;
      }
    });
    segments.forEach(([from, to], index) => {
      bars.push({
        shiftId: shift.id,
        left: (from / MINUTES_PER_DAY) * 100,
        width: ((to - from) / MINUTES_PER_DAY) * 100,
        label:
          index === largest && largestLength >= DAY_LINE_LABEL_MIN_MINUTES
            ? shift.name
            : null,
      });
    });
  }
  return bars;
}

/** "06:00–14:00 · 8 h": o horário e a duração, para a lista de turnos. */
export function formatShiftMeta(range: TimeRange): string {
  return `${range.startsAt}\u{2013}${range.endsAt} \u{00b7} ${formatDuration(range)}`;
}

/** Os turnos do setor que o horário (de um turno novo ou em edição) sobrepõe; vazio se o horário não lê. */
export function overlapsOf(
  candidate: TimeRange & { id?: string },
  siblings: readonly NamedShift[],
): OverlapWarning[] {
  if (!isValidRange(candidate)) return [];
  return findOverlaps(candidate, siblings);
}

/** O aviso do formulário, que não bloqueia: "Sobrepõe Turno 1 (06:00–14:00). Dá para salvar assim mesmo." */
export function overlapFormWarning(
  warnings: readonly OverlapWarning[],
): string | null {
  if (warnings.length === 0) return null;
  const parts = warnings.map(
    (warning) =>
      `${warning.name} (${warning.startsAt}\u{2013}${warning.endsAt})`,
  );
  return `Sobrepõe ${joinNames(parts)}. Dá para salvar assim mesmo.`;
}

/** O aviso da linha da lista: "Sobrepõe Turno 1 e Turno 2". */
export function overlapRowNote(
  warnings: readonly OverlapWarning[],
): string | null {
  if (warnings.length === 0) return null;
  return `Sobrepõe ${joinNames(warnings.map((warning) => warning.name))}`;
}

/**
 * O que o formulário de turno traz preenchido: "Turno N" (sem repetir nome), começando onde o último
 * turno termina (06:00 se não há nenhum) e com 8 h de duração.
 */
export function nextShiftDefaults(
  shifts: readonly { name: string; startsAt: string; endsAt: string }[],
): { name: string; startsAt: string; endsAt: string } {
  const times = suggestShiftTimes(shifts);
  return {
    name: suggestShiftName(shifts.map((shift) => shift.name)),
    ...times,
  };
}

export type CopyKind = "shifts" | "items";

/**
 * O setor de onde o vazio oferece copiar: o primeiro OUTRO setor que já tem registros do tipo. `null` se
 * nenhum tem (o vazio não mostra o botão).
 */
export function copySourceFor(
  sectors: readonly SetupSector[],
  targetId: string,
  kind: CopyKind,
): SetupSector | null {
  return (
    sectors.find(
      (sector) =>
        sector.id !== targetId &&
        (kind === "shifts" ? sector.shiftCount : sector.itemCount) > 0,
    ) ?? null
  );
}

/**
 * A aba de setor que Turnos e Itens abrem: a preferida (a que já estava) se ainda existe e `keep`; senão o
 * primeiro setor sem registros do tipo (é onde falta fazer algo); senão o primeiro. `null` sem setores.
 */
export function pickSectorTab(
  sectors: readonly SetupSector[],
  kind: CopyKind,
  preferredId?: string | null,
): string | null {
  if (preferredId && sectors.some((sector) => sector.id === preferredId)) {
    return preferredId;
  }
  const missing = sectors.find(
    (sector) =>
      (kind === "shifts" ? sector.shiftCount : sector.itemCount) === 0,
  );
  return (missing ?? sectors[0])?.id ?? null;
}

/** O primeiro setor sem registros do tipo (ao entrar na etapa), ou o primeiro setor. */
export function firstSectorToFill(
  sectors: readonly SetupSector[],
  kind: CopyKind,
): string | null {
  return pickSectorTab(sectors, kind, null);
}

/** Os turnos de um setor, na ordem da lista. */
export function shiftsOf(
  shifts: readonly SetupShift[],
  sectorId: string,
): SetupShift[] {
  return shifts.filter((shift) => shift.sectorId === sectorId);
}

/** A inicial do convite (o tile de 44px): a primeira letra do nome, em maiúscula; "?" se não há nome. */
export function inviteInitial(label: string | null): string {
  const first = [...(label ?? "").trim()][0];
  return first ? first.toLocaleUpperCase("pt-BR") : "?";
}

/** A unidade como a lista mostra: o rótulo do cadastro ("Rolo") ou, se a unidade é outra, o texto gravado. */
export function formatUnit(unit: string): string {
  const { choice } = splitUnit(unit);
  return choice === OTHER_UNIT ? unit : ITEM_UNIT_LABELS[choice];
}
