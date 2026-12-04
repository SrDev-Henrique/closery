"use client";

import { Copy, Pencil, Plus } from "lucide-react";
import { type FormEvent, type RefObject, useId, useRef, useState } from "react";

import { DialogFieldError } from "@/components/admin/dialogField";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeName } from "@/features/admin/names";
import {
  copyShiftsAction,
  createShiftAction,
} from "@/features/onboarding/actions";
import type { SetupSector, SetupShift } from "@/features/onboarding/snapshot";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";
import { pluralize } from "@/lib/plural";
import { cn } from "@/lib/utils";

import { LabeledInput } from "./setupFields";
import {
  copySourceFor,
  DAY_RULER,
  dayLineBars,
  formatShiftMeta,
  nextShiftDefaults,
  overlapFormWarning,
  overlapRowNote,
  overlapsOf,
  shiftsOf,
} from "./setupRules";
import {
  RemoveRowButton,
  RowIconButton,
  SectorTabs,
  SetupEmpty,
} from "./setupUi";
import {
  copiedMessage,
  REQUIRED_MESSAGES,
  shiftNameTakenMessage,
} from "./stepCopy";
import { InactiveShifts } from "./TourInactive";
import { useTour } from "./tourContext";
import type { SetupRun } from "./useSetupRunner";

type StepShiftsProps = {
  sectors: readonly SetupSector[];
  shifts: readonly SetupShift[];
  /** A lista veio cortada no teto: a tela diz quantos mostra de quantos há. */
  truncated: boolean;
  selectedId: string | null;
  onSelectSector: (sectorId: string) => void;
  run: SetupRun;
  onEdit: (shift: SetupShift, sector: SetupSector) => void;
  onDelete: (shift: SetupShift, sector: SetupSector) => void;
};

// Etapa 2: abas de setor e, no painel do setor escolhido, o formulário de turno novo, a linha do dia, a lista
// de turnos e, se o setor não tem nenhum, o vazio com a cópia dos turnos de outro setor.
export function StepShifts({
  sectors,
  shifts,
  truncated,
  selectedId,
  onSelectSector,
  run,
  onEdit,
  onDelete,
}: StepShiftsProps) {
  const sector = sectors.find((candidate) => candidate.id === selectedId);
  const total = sectors.reduce((sum, item) => sum + item.shiftCount, 0);

  if (!sector) return <SetupEmpty>Cadastre um setor para começar.</SetupEmpty>;

  return (
    <div className="flex flex-col gap-4">
      <SectorTabs
        sectors={sectors}
        selectedId={sector.id}
        onSelect={onSelectSector}
        countOf={(item) => item.shiftCount}
        countLabel={(count) => pluralize(count, "turno", "turnos")}
        label="Setores"
      >
        <ShiftsPanel
          key={sector.id}
          sector={sector}
          sectors={sectors}
          shifts={shiftsOf(shifts, sector.id)}
          run={run}
          onEdit={(shift) => onEdit(shift, sector)}
          onDelete={(shift) => onDelete(shift, sector)}
        />
      </SectorTabs>
      {truncated && (
        <p className="text-[13.5px] text-muted-foreground">
          Mostrando {shifts.length} de {total} turnos.
        </p>
      )}
    </div>
  );
}

function ShiftsPanel({
  sector,
  sectors,
  shifts,
  run,
  onEdit,
  onDelete,
}: {
  sector: SetupSector;
  sectors: readonly SetupSector[];
  shifts: readonly SetupShift[];
  run: SetupRun;
  onEdit: (shift: SetupShift) => void;
  onDelete: (shift: SetupShift) => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [copying, setCopying] = useState(false);
  // No tour da demonstração a cópia entre setores não existe (como excluir, só vale antes de concluir).
  const tour = useTour() !== null;
  const source = tour ? null : copySourceFor(sectors, sector.id, "shifts");

  async function copy() {
    if (!source || copying) return;
    setCopying(true);
    const result = await run(
      () =>
        copyShiftsAction({ fromSectorId: source.id, toSectorId: sector.id }),
      { success: (result) => copiedMessage(result.count, "turnos") },
    );
    setCopying(false);
    // O botão de copiar some quando os turnos chegam: o foco vai ao campo "Nome" do formulário, não ao body.
    if (result.ok) nameRef.current?.focus();
  }

  return (
    <Card variant="panel" className="gap-5">
      <ShiftAddForm
        sector={sector}
        shifts={shifts}
        run={run}
        nameRef={nameRef}
      />
      <DayLine shifts={shifts} color={sector.color} />
      {shifts.length === 0 ? (
        <SetupEmpty
          action={
            source ? (
              <Button
                type="button"
                variant="accent"
                size="pill-sm"
                disabled={copying}
                onClick={copy}
              >
                <Copy aria-hidden="true" strokeWidth={2.2} />
                {`Copiar os turnos de ${source.name}`}
              </Button>
            ) : undefined
          }
        >
          {`Nenhum turno em ${sector.name}.`}
        </SetupEmpty>
      ) : (
        <ul aria-label={`Turnos de ${sector.name}`} className="flex flex-col">
          {shifts.map((shift) => {
            const note = overlapRowNote(overlapsOf(shift, shifts));
            return (
              <li
                key={shift.id}
                className="flex items-center gap-3.5 border-t border-border py-3.5 first:border-t-0"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-[38px] w-1.5 flex-none rounded-full",
                    SECTOR_COLOR_BG[sector.color],
                  )}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="font-heading text-base leading-[1.3] font-semibold break-words">
                    {shift.name}
                  </p>
                  <p className="font-mono text-[13px] leading-normal text-muted-foreground tabular-nums">
                    {formatShiftMeta(shift)}
                  </p>
                  {note && (
                    <p className="text-[13px] leading-normal text-warning-foreground">
                      {note}
                    </p>
                  )}
                </div>
                <div className="flex flex-none gap-2">
                  <RowIconButton
                    label={`Editar ${shift.name}`}
                    icon={Pencil}
                    onClick={() => onEdit(shift)}
                  />
                  <RemoveRowButton
                    name={shift.name}
                    onClick={() => onDelete(shift)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <InactiveShifts sectorId={sector.id} />
    </Card>
  );
}

type ShiftDraft = { name: string; startsAt: string; endsAt: string };
type ShiftErrors = { name?: string; times?: string };

// O formulário nasce preenchido (o nome "Turno N", o início onde o último termina e 8 h de duração) e, depois
// de adicionar, volta a nascer assim já contando o turno novo (sem esperar os dados chegarem). O aviso de
// sobreposição não bloqueia: só diz.
function ShiftAddForm({
  sector,
  shifts,
  run,
  nameRef,
}: {
  sector: SetupSector;
  shifts: readonly SetupShift[];
  run: SetupRun;
  /** O campo "Nome": o painel o guarda para devolver o foco a ele depois de copiar os turnos. */
  nameRef: RefObject<HTMLInputElement | null>;
}) {
  const uid = useId();
  const [draft, setDraft] = useState<ShiftDraft | null>(null);
  const [errors, setErrors] = useState<ShiftErrors>({});
  const [sending, setSending] = useState(false);

  const values = draft ?? nextShiftDefaults(shifts);
  const warning = overlapFormWarning(overlapsOf(values, shifts));

  function change(patch: Partial<ShiftDraft>) {
    setDraft({ ...values, ...patch });
    setErrors({});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    if (normalizeName(values.name) === "") {
      setErrors({ name: REQUIRED_MESSAGES.shift });
      nameRef.current?.focus();
      return;
    }
    if (values.startsAt === "" || values.endsAt === "") {
      setErrors({ times: REQUIRED_MESSAGES.shiftTimes });
      return;
    }
    if (values.startsAt === values.endsAt) {
      setErrors({ times: REQUIRED_MESSAGES.shiftSameTime });
      return;
    }

    setErrors({});
    setSending(true);
    const result = await run(
      () => createShiftAction({ sectorId: sector.id, ...values }),
      { showError: false },
    );
    setSending(false);
    if (!result.ok) {
      const fields = result.fieldErrors ?? {};
      if (result.code === "NAME_TAKEN") {
        setErrors({ name: shiftNameTakenMessage(sector.name) });
        nameRef.current?.focus();
      } else if (fields.name) {
        setErrors({ name: fields.name });
        nameRef.current?.focus();
      } else {
        setErrors({
          times: fields.startsAt ?? fields.endsAt ?? result.message,
        });
      }
      return;
    }
    setDraft(
      nextShiftDefaults([
        ...shifts,
        {
          name: normalizeName(values.name),
          startsAt: values.startsAt,
          endsAt: values.endsAt,
        },
      ]),
    );
    nameRef.current?.focus();
  }

  const nameErrorId = `${uid}-name-error`;
  const timesErrorId = `${uid}-times-error`;
  const warningId = `${uid}-warning`;

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={`Novo turno em ${sector.name}`}
      data-slot="setup-add-form"
      className="flex flex-col gap-3"
    >
      <div className="grid grid-cols-2 items-end gap-3 @min-[700px]/setup:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <LabeledInput
          label="Nome do turno"
          value={values.name}
          onChange={(name) => change({ name })}
          inputRef={nameRef}
          error={errors.name}
          errorId={nameErrorId}
          showError={false}
          className="col-span-2 @min-[700px]/setup:col-span-1"
        />
        <LabeledInput
          label="Início"
          type="time"
          mono
          value={values.startsAt}
          onChange={(startsAt) => change({ startsAt })}
          error={errors.times}
          errorId={timesErrorId}
          showError={false}
        />
        <LabeledInput
          label="Fim"
          type="time"
          mono
          value={values.endsAt}
          onChange={(endsAt) => change({ endsAt })}
          error={errors.times}
          errorId={timesErrorId}
          showError={false}
        />
        <Button
          type="submit"
          size="pill-md"
          disabled={sending}
          className="col-span-2 @min-[700px]/setup:col-span-1"
        >
          <Plus aria-hidden="true" strokeWidth={2.4} />
          Adicionar
        </Button>
      </div>
      {errors.name && (
        <DialogFieldError id={nameErrorId}>{errors.name}</DialogFieldError>
      )}
      {errors.times && (
        <DialogFieldError id={timesErrorId}>{errors.times}</DialogFieldError>
      )}
      {warning && (
        <output
          id={warningId}
          className="text-[13.5px] leading-[1.45] text-warning-foreground"
        >
          {warning}
        </output>
      )}
    </form>
  );
}

// A linha do dia: o trilho de 00h a 24h com uma barra por turno (dois segmentos se passa da meia-noite) e a
// régua embaixo. É um desenho de apoio (`aria-hidden`): a lista logo abaixo tem os mesmos dados em texto.
function DayLine({
  shifts,
  color,
}: {
  shifts: readonly SetupShift[];
  color: SectorColor;
}) {
  if (shifts.length === 0) return null;
  const bars = dayLineBars(shifts);
  return (
    <div
      aria-hidden="true"
      data-slot="day-line"
      className="flex flex-col gap-1.5"
    >
      <div className="relative h-11 overflow-hidden rounded-[14px] bg-accent">
        {bars.map((bar, index) => (
          <span
            // Um turno pode ter dois segmentos: o índice completa a chave.
            key={`${bar.shiftId}-${index}`}
            data-slot="day-line-bar"
            style={{ left: `${bar.left}%`, width: `${bar.width}%` }}
            className={cn(
              "absolute inset-y-1 flex items-center overflow-hidden rounded-[10px] px-2.5 text-[12.5px] leading-none font-semibold whitespace-nowrap text-on-pastel ring-2 ring-accent",
              SECTOR_COLOR_BG[color],
            )}
          >
            {bar.label}
          </span>
        ))}
      </div>
      <div className="flex justify-between font-mono text-[11px] leading-none text-muted-foreground">
        {DAY_RULER.map((mark) => (
          <span key={mark}>{mark}</span>
        ))}
      </div>
    </div>
  );
}
