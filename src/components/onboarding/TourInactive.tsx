"use client";

import { Undo2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ITEM_KIND_LABELS } from "@/features/admin/itemOptions";
import {
  SECTOR_COLOR_LABELS,
  type SectorColor,
} from "@/features/sectors/colors";

import { formatShiftMeta, formatUnit } from "./setupRules";
import { SectorDot } from "./setupUi";
import { type ReactivateTarget, useTour } from "./tourContext";

// Os registros desativados de uma etapa do tour da demonstração, com o "Reativar" (o par do "Desativar" que
// substitui o "Excluir"). Só aparece no tour (sem ele, `useTour()` é `null` e nada sai) e só quando há o que
// reativar. Cada tipo tem o seu invólucro fino, que escolhe os desativados do contexto; a lista é uma só.

type Entry = {
  id: string;
  name: string;
  /** O complemento do nome (o horário do turno, o tipo e a unidade do item, a cor do setor). */
  detail?: string;
  color?: SectorColor;
};

function InactiveList({
  kind,
  title,
  entries,
}: {
  kind: ReactivateTarget["kind"];
  title: string;
  entries: readonly Entry[];
}) {
  const tour = useTour();
  const [busyId, setBusyId] = useState<string | null>(null);
  if (!tour || entries.length === 0) return null;

  async function reactivate(id: string) {
    if (!tour || busyId !== null) return;
    setBusyId(id);
    try {
      await tour.reactivate({ kind, id });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      aria-label={title}
      data-slot="tour-inactive"
      className="flex flex-col gap-1 border-t border-border pt-4"
    >
      <h3 className="font-mono text-xs leading-normal font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {`${title} \u{00b7} ${entries.length}`}
      </h3>
      <ul className="flex flex-col">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="flex items-center gap-3 border-t border-border py-2.5 first:border-t-0"
          >
            {entry.color ? <SectorDot color={entry.color} /> : null}
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-heading text-[15px] leading-[1.3] font-semibold break-words text-muted-foreground">
                {entry.name}
              </span>
              {entry.detail ? (
                <span className="text-[13px] leading-normal text-muted-foreground">
                  {entry.detail}
                </span>
              ) : null}
            </div>
            <Button
              type="button"
              variant="accent"
              size="pill-sm"
              aria-label={`Reativar ${entry.name}`}
              disabled={busyId !== null}
              onClick={() => reactivate(entry.id)}
            >
              <Undo2 aria-hidden="true" strokeWidth={2.2} />
              Reativar
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InactiveSectors() {
  const tour = useTour();
  if (!tour) return null;
  return (
    <InactiveList
      kind="sector"
      title="Setores desativados"
      entries={tour.inactive.sectors.map((sector) => ({
        id: sector.id,
        name: sector.name,
        detail: SECTOR_COLOR_LABELS[sector.color],
        color: sector.color,
      }))}
    />
  );
}

export function InactiveShifts({ sectorId }: { sectorId: string }) {
  const tour = useTour();
  if (!tour) return null;
  return (
    <InactiveList
      kind="shift"
      title="Turnos desativados"
      entries={tour.inactive.shifts
        .filter((shift) => shift.sectorId === sectorId)
        .map((shift) => ({
          id: shift.id,
          name: shift.name,
          detail: formatShiftMeta(shift),
        }))}
    />
  );
}

export function InactiveItems({ sectorId }: { sectorId: string }) {
  const tour = useTour();
  if (!tour) return null;
  return (
    <InactiveList
      kind="item"
      title="Itens desativados"
      entries={tour.inactive.items
        .filter((item) => item.sectorId === sectorId)
        .map((item) => ({
          id: item.id,
          name: item.name,
          detail: `${ITEM_KIND_LABELS[item.kind]} \u{00b7} ${formatUnit(item.unit)}`,
        }))}
    />
  );
}

export function InactiveDestinations() {
  const tour = useTour();
  if (!tour) return null;
  return (
    <InactiveList
      kind="destination"
      title="Destinos desativados"
      entries={tour.inactive.destinations.map((destination) => ({
        id: destination.id,
        name: destination.name,
      }))}
    />
  );
}
