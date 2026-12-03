import type { SetupRun } from "@/components/onboarding/useSetupRunner";
import type {
  SetupDestination,
  SetupInvite,
  SetupItem,
  SetupSector,
  SetupShift,
  SetupSnapshot,
} from "@/features/onboarding/snapshot";
import type { SectorColor } from "@/features/sectors/colors";

// O mundo dos testes das telas de Configuração: um snapshot montado a partir das listas (os números dos
// setores saem delas, como o SQL faz no servidor) e as pecinhas para montar as listas. Só nomes inventados.

/** O `run` das etapas sem toast nem refresh: só chama a ação e devolve o resultado (o runner tem teste próprio). */
export const directRun: SetupRun = (action) => action();

export function shiftOf(
  sectorId: string,
  overrides: Partial<SetupShift> = {},
): SetupShift {
  return {
    id: `${sectorId}-turno-1`,
    sectorId,
    name: "Turno 1",
    startsAt: "06:00",
    endsAt: "14:00",
    sortOrder: 1,
    ...overrides,
  };
}

export function itemOf(
  sectorId: string,
  overrides: Partial<SetupItem> = {},
): SetupItem {
  return {
    id: `${sectorId}-item-1`,
    sectorId,
    name: "Redes danificadas",
    unit: "unidade",
    kind: "control",
    sortOrder: 1,
    ...overrides,
  };
}

export function destinationOf(
  overrides: Partial<SetupDestination> = {},
): SetupDestination {
  return { id: "d1", name: "Almoxarifado", ...overrides };
}

export function inviteOf(overrides: Partial<SetupInvite> = {}): SetupInvite {
  return {
    id: "i1",
    inviteeLabel: "Ana Teste",
    role: "operator",
    sectorName: "Doca",
    sectorColor: "lilac",
    expiresAt: new Date("2026-12-05T12:00:00Z"),
    createdAt: new Date("2026-12-03T12:00:00Z"),
    ...overrides,
  };
}

type SectorSeed = { id: string; name: string; color?: SectorColor };

type SnapshotParts = {
  sectors?: SectorSeed[];
  shifts?: SetupShift[];
  items?: SetupItem[];
  destinations?: SetupDestination[];
  invites?: SetupInvite[];
  suggestedColor?: SectorColor;
};

/** O snapshot que a tela recebe do servidor; os números de cada setor vêm das listas. */
export function snapshotOf(parts: SnapshotParts = {}): SetupSnapshot {
  const shifts = parts.shifts ?? [];
  const items = parts.items ?? [];
  const destinations = parts.destinations ?? [];
  const invites = parts.invites ?? [];
  const sectors: SetupSector[] = (parts.sectors ?? []).map((seed) => ({
    id: seed.id,
    name: seed.name,
    color: seed.color ?? "lilac",
    shiftCount: shifts.filter((shift) => shift.sectorId === seed.id).length,
    itemCount: items.filter((entry) => entry.sectorId === seed.id).length,
  }));
  return {
    sectors,
    shifts,
    items,
    destinations,
    destinationCount: destinations.length,
    invites,
    inviteCount: invites.length,
    suggestedColor: parts.suggestedColor ?? "peach",
    truncated: {
      shifts: false,
      items: false,
      destinations: false,
      invites: false,
    },
  };
}

/** Um setor (Doca) com turnos e itens, e um destino: nada falta para salvar. */
export function readySnapshot(
  extra: Pick<SnapshotParts, "invites"> = {},
): SetupSnapshot {
  return snapshotOf({
    sectors: [{ id: "s1", name: "Doca" }],
    shifts: [
      shiftOf("s1"),
      shiftOf("s1", {
        id: "s1-turno-2",
        name: "Turno 2",
        startsAt: "14:00",
        endsAt: "22:00",
        sortOrder: 2,
      }),
    ],
    items: [itemOf("s1")],
    destinations: [destinationOf()],
    ...extra,
  });
}
