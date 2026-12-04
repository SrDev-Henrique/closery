"use client";

import { Pencil, Plus } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";

import {
  DIALOG_FIELD_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { SectorColorChoice } from "@/components/admin/sectors/SectorColorChoice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeName } from "@/features/admin/names";
import { createSectorAction } from "@/features/onboarding/actions";
import type { SetupSector } from "@/features/onboarding/snapshot";
import {
  SECTOR_COLOR_BG,
  SECTOR_COLOR_LABELS,
  type SectorColor,
  suggestSectorColor,
} from "@/features/sectors/colors";
import { pluralize } from "@/lib/plural";
import { cn } from "@/lib/utils";

import { LabeledInput } from "./setupFields";
import { RemoveRowButton, RowIconButton, SetupEmpty } from "./setupUi";
import { EMPTY_SECTORS, REQUIRED_MESSAGES } from "./stepCopy";
import { InactiveSectors } from "./TourInactive";
import type { SetupRun } from "./useSetupRunner";

type StepSectorsProps = {
  sectors: readonly SetupSector[];
  suggestedColor: SectorColor;
  run: SetupRun;
  onEdit: (sector: SetupSector) => void;
  onDelete: (sector: SetupSector) => void;
};

// Etapa 1: o formulário de setor novo (nome e cor; a cor sugerida é a menos usada) e a grade de cartões dos
// setores. Cada cartão traz o bloco na cor do setor, quantos turnos e itens ele já tem e as ações.
export function StepSectors({
  sectors,
  suggestedColor,
  run,
  onEdit,
  onDelete,
}: StepSectorsProps) {
  const uid = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState<SectorColor>(suggestedColor);
  // Remonta o grupo de cores para voltar à sugestão depois de adicionar (o grupo não é controlado).
  const [colorKey, setColorKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (normalizeName(name) === "") {
      setError(REQUIRED_MESSAGES.sector);
      nameRef.current?.focus();
      return;
    }
    setError(null);
    setSending(true);
    const result = await run(() => createSectorAction({ name, color }), {
      showError: false,
    });
    setSending(false);
    if (!result.ok) {
      setError(
        result.fieldErrors?.name ?? result.fieldErrors?.color ?? result.message,
      );
      nameRef.current?.focus();
      return;
    }
    setName("");
    setColor(suggestSectorColor([...sectors.map((s) => s.color), color]));
    setColorKey((key) => key + 1);
    nameRef.current?.focus();
  }

  const errorId = `${uid}-name-error`;

  return (
    <div className="flex flex-col gap-4">
      <Card variant="panel" className="gap-5">
        <form
          onSubmit={submit}
          noValidate
          aria-label="Novo setor"
          data-slot="setup-add-form"
          className="flex flex-col gap-5"
        >
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
            <LabeledInput
              label="Nome do setor"
              value={name}
              onChange={(next) => {
                setName(next);
                setError(null);
              }}
              placeholder="Ex.: Carga"
              inputRef={nameRef}
              error={error}
              errorId={errorId}
              showError={false}
              className={DIALOG_FIELD_CLASS}
            />
            <Button
              type="submit"
              size="pill-md"
              disabled={sending}
              className="max-md:w-full"
            >
              <Plus aria-hidden="true" strokeWidth={2.4} />
              Adicionar
            </Button>
          </div>
          {error && <DialogFieldError id={errorId}>{error}</DialogFieldError>}
          <SectorColorChoice
            key={colorKey}
            defaultValue={color}
            onValueChange={setColor}
          />
        </form>
      </Card>

      {sectors.length === 0 ? (
        <SetupEmpty>{EMPTY_SECTORS}</SetupEmpty>
      ) : (
        <ul
          aria-label="Setores cadastrados"
          className="grid grid-cols-1 gap-3.5 md:grid-cols-2 min-[1440px]:grid-cols-3"
        >
          {sectors.map((sector) => (
            <li key={sector.id} className="flex">
              <Card variant="panel" className="h-full w-full gap-3.5 p-2.5">
                <div
                  className={cn(
                    "flex min-h-28 flex-col justify-between gap-5 rounded-[22px] px-[18px] pt-4 pb-3.5 text-on-pastel",
                    SECTOR_COLOR_BG[sector.color],
                  )}
                >
                  <span className="self-start rounded-full bg-on-pastel-secondary px-2.5 py-[3px] font-mono text-[11px] leading-4 font-medium tracking-[0.06em] uppercase">
                    {SECTOR_COLOR_LABELS[sector.color]}
                  </span>
                  <h2 className="font-heading text-[28px] leading-[normal] font-black tracking-[-0.03em] break-words">
                    {sector.name}
                  </h2>
                </div>
                <div className="flex items-center justify-between gap-2 px-2.5 pb-1">
                  <p className="min-w-0 text-[13.5px] leading-normal text-muted-foreground">
                    {sector.shiftCount === 0 && sector.itemCount === 0
                      ? "Turnos e itens nas próximas etapas"
                      : `${pluralize(sector.shiftCount, "turno", "turnos")} \u{00b7} ${pluralize(sector.itemCount, "item", "itens")}`}
                  </p>
                  <div className="flex flex-none gap-2">
                    <RowIconButton
                      label={`Editar ${sector.name}`}
                      icon={Pencil}
                      onClick={() => onEdit(sector)}
                    />
                    <RemoveRowButton
                      name={sector.name}
                      onClick={() => onDelete(sector)}
                    />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <InactiveSectors />
    </div>
  );
}
