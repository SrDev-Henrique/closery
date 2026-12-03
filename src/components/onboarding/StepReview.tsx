"use client";

import { MapPin, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ITEM_KIND_LABELS } from "@/features/admin/itemOptions";
import type {
  SetupSector,
  SetupSnapshot,
} from "@/features/onboarding/snapshot";
import {
  SETUP_STEP_LABELS,
  type SetupPending,
} from "@/features/onboarding/validation";
import {
  SECTOR_COLOR_BG,
  SECTOR_COLOR_LABELS,
} from "@/features/sectors/colors";
import { pluralize } from "@/lib/plural";
import { cn } from "@/lib/utils";

import type { EntryTarget } from "./SetupDialogs";
import {
  formatShiftMeta,
  formatUnit,
  overlapRowNote,
  overlapsOf,
  shiftsOf,
} from "./setupRules";
import { RowIconButton } from "./setupUi";
import { REVIEW_PENDING_TITLE } from "./stepCopy";

type StepReviewProps = {
  snapshot: SetupSnapshot;
  pendings: readonly SetupPending[];
  /** "Ir para {etapa}" de uma pendência. */
  onGoTo: (pending: SetupPending) => void;
  onEdit: (target: EntryTarget) => void;
  onDelete: (target: EntryTarget) => void;
};

// Etapa 5: o resumo em números, o bloco "Falta pouco para continuar" (com um botão por pendência), um cartão por
// setor (turnos e itens, editáveis e excluíveis ali mesmo) e o cartão dos destinos. As mudanças valem na hora:
// cada ação grava no servidor e a tela relê.
export function StepReview({
  snapshot,
  pendings,
  onGoTo,
  onEdit,
  onDelete,
}: StepReviewProps) {
  const { shifts, items, destinations } = snapshot;
  // O tipo do snapshot é uma interseção (a validação lê só os números); aqui interessa o setor completo.
  const sectors: readonly SetupSector[] = snapshot.sectors;
  const shiftTotal = sectors.reduce(
    (sum, sector) => sum + sector.shiftCount,
    0,
  );
  const itemTotal = sectors.reduce((sum, sector) => sum + sector.itemCount, 0);

  return (
    <div className="flex flex-col gap-4">
      <p
        data-slot="review-summary"
        className="font-mono text-[13px] leading-normal font-medium tracking-[0.06em] uppercase"
      >
        {[
          pluralize(sectors.length, "setor", "setores"),
          pluralize(shiftTotal, "turno", "turnos"),
          pluralize(itemTotal, "item", "itens"),
          pluralize(snapshot.destinationCount, "destino", "destinos"),
        ].join(" \u{00b7} ")}
      </p>

      {pendings.length > 0 && (
        <section
          role="alert"
          data-slot="review-pending"
          className="flex flex-col gap-3 rounded-3xl bg-danger p-5 text-danger-foreground"
        >
          <h2 className="font-heading text-xl font-black tracking-[-0.02em]">
            {REVIEW_PENDING_TITLE}
          </h2>
          <ul className="flex flex-col gap-2.5">
            {pendings.map((pending) => (
              <li
                key={pending.step}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
              >
                <span className="min-w-0 flex-1 text-[14.5px] leading-[1.4]">
                  {pending.message}
                </span>
                <Button
                  type="button"
                  variant="accent"
                  size="pill-sm"
                  className="h-8 bg-foreground/10 px-3.5 text-[13px] text-danger-foreground max-md:h-11"
                  onClick={() => onGoTo(pending)}
                >
                  {`Ir para ${SETUP_STEP_LABELS[pending.step]}`}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sectors.map((sector) => {
        const sectorShifts = shiftsOf(shifts, sector.id);
        const sectorItems = items.filter((item) => item.sectorId === sector.id);
        return (
          <Card
            key={sector.id}
            variant="panel"
            role="group"
            aria-label={`Setor ${sector.name}`}
            className="gap-4 p-2.5 pb-4"
          >
            <div
              className={cn(
                "flex items-center justify-between gap-3 rounded-[22px] px-[18px] py-3.5 text-on-pastel",
                SECTOR_COLOR_BG[sector.color],
              )}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="font-heading text-[26px] leading-[1.1] font-black tracking-[-0.03em] break-words">
                  {sector.name}
                </h2>
                <span className="self-start font-mono text-[11px] leading-4 font-medium tracking-[0.06em] uppercase">
                  {SECTOR_COLOR_LABELS[sector.color]}
                </span>
              </div>
              <div className="flex flex-none gap-2">
                <RowIconButton
                  label={`Editar ${sector.name}`}
                  icon={Pencil}
                  appearance="on-pastel"
                  onClick={() => onEdit({ kind: "sector", sector })}
                />
                <RowIconButton
                  label={`Excluir ${sector.name}`}
                  icon={Trash2}
                  tone="danger"
                  appearance="on-pastel"
                  onClick={() => onDelete({ kind: "sector", sector })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-4 px-3.5 md:grid-cols-2">
              <section aria-label={`Turnos de ${sector.name}`}>
                <ColumnHeading title="Turnos" count={sector.shiftCount} />
                {sectorShifts.length === 0 ? (
                  <p className="py-2 text-[14.5px] text-danger-foreground">
                    Nenhum turno cadastrado.
                  </p>
                ) : (
                  <ul className="flex flex-col">
                    {sectorShifts.map((shift) => {
                      const note = overlapRowNote(
                        overlapsOf(shift, sectorShifts),
                      );
                      return (
                        <li
                          key={shift.id}
                          className="flex items-center gap-2 border-t border-border py-2 first:border-t-0"
                        >
                          <div className="flex min-w-0 flex-1 flex-col">
                            <span className="font-heading text-[15px] leading-[1.3] font-semibold break-words">
                              {shift.name}
                            </span>
                            <span className="font-mono text-[12.5px] leading-normal text-muted-foreground tabular-nums">
                              {formatShiftMeta(shift)}
                            </span>
                            {note && (
                              <span className="text-[12.5px] leading-normal text-warning-foreground">
                                {note}
                              </span>
                            )}
                          </div>
                          <RowIconButton
                            label={`Editar ${shift.name}`}
                            icon={Pencil}
                            appearance="ghost"
                            onClick={() =>
                              onEdit({ kind: "shift", shift, sector })
                            }
                          />
                          <RowIconButton
                            label={`Excluir ${shift.name}`}
                            icon={Trash2}
                            tone="danger"
                            appearance="ghost"
                            onClick={() =>
                              onDelete({ kind: "shift", shift, sector })
                            }
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section aria-label={`Itens de ${sector.name}`}>
                <ColumnHeading title="Itens" count={sector.itemCount} />
                {sectorItems.length === 0 ? (
                  <p className="py-2 text-[14.5px] text-danger-foreground">
                    Nenhum item cadastrado.
                  </p>
                ) : (
                  <ul className="flex flex-col">
                    {sectorItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 border-t border-border py-2 first:border-t-0"
                      >
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="font-heading text-[15px] leading-[1.3] font-semibold break-words">
                            {item.name}
                          </span>
                          <span className="text-[12.5px] leading-normal text-muted-foreground">
                            {`${ITEM_KIND_LABELS[item.kind]} \u{00b7} ${formatUnit(item.unit)}`}
                          </span>
                        </div>
                        <RowIconButton
                          label={`Editar ${item.name}`}
                          icon={Pencil}
                          appearance="ghost"
                          onClick={() => onEdit({ kind: "item", item, sector })}
                        />
                        <RowIconButton
                          label={`Excluir ${item.name}`}
                          icon={Trash2}
                          tone="danger"
                          appearance="ghost"
                          onClick={() =>
                            onDelete({ kind: "item", item, sector })
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </Card>
        );
      })}

      <Card
        variant="panel"
        role="group"
        aria-label="Destinos"
        className="gap-3"
      >
        <ColumnHeading
          title="Destinos"
          count={snapshot.destinationCount}
          large
        />
        {destinations.length === 0 ? (
          <p className="text-[14.5px] text-danger-foreground">
            Nenhum destino cadastrado.
          </p>
        ) : (
          <ul
            aria-label="Destinos cadastrados"
            className="grid grid-cols-1 gap-x-6 md:grid-cols-2"
          >
            {destinations.map((destination) => (
              <li
                key={destination.id}
                className="flex items-center gap-2 border-t border-border py-2 first:border-t-0 md:[&:nth-child(2)]:border-t-0"
              >
                <MapPin
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 flex-none text-muted-foreground"
                />
                <span className="min-w-0 flex-1 font-heading text-[15px] leading-[1.3] font-semibold break-words">
                  {destination.name}
                </span>
                <RowIconButton
                  label={`Editar ${destination.name}`}
                  icon={Pencil}
                  appearance="ghost"
                  onClick={() => onEdit({ kind: "destination", destination })}
                />
                <RowIconButton
                  label={`Excluir ${destination.name}`}
                  icon={Trash2}
                  tone="danger"
                  appearance="ghost"
                  onClick={() => onDelete({ kind: "destination", destination })}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function ColumnHeading({
  title,
  count,
  large = false,
}: {
  title: string;
  count: number;
  large?: boolean;
}) {
  return (
    <h3
      className={cn(
        "flex items-center gap-2 pb-1 font-heading font-bold",
        large ? "text-xl font-black tracking-[-0.02em]" : "text-base",
      )}
    >
      {title}
      <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
        {count}
      </span>
    </h3>
  );
}
