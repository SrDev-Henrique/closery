"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";

import {
  DIALOG_HINT_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { SectorColorChoice } from "@/components/admin/sectors/SectorColorChoice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { splitUnit, type UnitChoice } from "@/features/admin/itemOptions";
import { normalizeName } from "@/features/admin/names";
import {
  updateDestinationAction,
  updateItemAction,
  updateSectorAction,
  updateShiftAction,
} from "@/features/onboarding/actions";
import type {
  SetupDestination,
  SetupItem,
  SetupSector,
  SetupShift,
} from "@/features/onboarding/snapshot";
import type { SectorColor } from "@/features/sectors/colors";
import type { ItemKind } from "@/lib/itemKinds";

import { KindField, LabeledInput, UnitField } from "./setupFields";
import { overlapFormWarning, overlapsOf, shiftsOf } from "./setupRules";
import { SectorDot } from "./setupUi";
import {
  itemNameTakenMessage,
  REQUIRED_MESSAGES,
  shiftNameTakenMessage,
} from "./stepCopy";
import type { SetupRun } from "./useSetupRunner";

// Os modais da Configuração: a confirmação (excluir, cancelar convite, concluir) e a edição de um registro.
// No desktop são o `Dialog` global (centralizado, 480px) e no celular ele já vira folha presa embaixo.

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** "danger" para excluir e cancelar; "primary" para concluir. */
  tone: "danger" | "primary";
  /**
   * Faz a ação. Devolve a mensagem de erro para mostrar no modal (que fica aberto) ou `null` quando deu certo
   * (o modal fecha). Uma exceção do Next (o redirect de "Concluir") sobe e não é engolida aqui.
   */
  onConfirm: () => Promise<string | null>;
  /**
   * Para onde o foco vai quando o modal termina de fechar: o elemento, ou `null` para o padrão (quem abriu o
   * modal). Quem exclui devolve o campo da etapa: o botão que abriu o modal some junto com a linha excluída, e
   * o foco cairia no `body`.
   */
  finalFocus?: () => HTMLElement | null;
};

/**
 * A confirmação de uma ação sem volta fácil: `alertdialog`, com "Voltar" e o botão da ação. Só fecha no
 * sucesso; se o servidor recusar, a mensagem aparece aqui dentro e a pessoa decide. Enquanto roda, não fecha.
 */
export function SetupConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  tone,
  onConfirm,
  finalFocus,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Quem abre é o pai (o `open` muda de fora): ao abrir de novo a mensagem da recusa anterior não volta. Só na
  // abertura, nunca no fechamento (durante a animação de saída o conteúdo continua o mesmo). É o "ajuste de
  // estado durante a renderização" da documentação do React: sem efeito e sem um quadro com o texto velho.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (pending) return;
    onOpenChange(next);
  }

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const message = await onConfirm();
      if (message === null) onOpenChange(false);
      else setError(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        finalFocus={finalFocus}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <FieldError>{error}</FieldError>
        <DialogFooter>
          <DialogClose
            disabled={pending}
            render={
              <Button type="button" variant="accent" size="pill-dialog" />
            }
          >
            Voltar
          </DialogClose>
          <Button
            type="button"
            variant={tone === "danger" ? "danger-solid" : "default"}
            size="pill-dialog"
            disabled={pending}
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** O registro que o modal edita (e que a exclusão remove), com o setor quando ele pertence a um. */
export type EntryTarget =
  | { kind: "sector"; sector: SetupSector }
  | { kind: "shift"; shift: SetupShift; sector: SetupSector }
  | { kind: "item"; item: SetupItem; sector: SetupSector }
  | { kind: "destination"; destination: SetupDestination };

const EDIT_TITLES: Record<EntryTarget["kind"], string> = {
  sector: "Editar setor",
  shift: "Editar turno",
  item: "Editar item",
  destination: "Editar destino",
};

type EditDialogProps = {
  open: boolean;
  /** O registro em edição; fica no modal durante a animação de saída, depois de `open` virar `false`. */
  target: EntryTarget | null;
  onClose: () => void;
  run: SetupRun;
  /** Todos os turnos (o aviso de sobreposição do turno em edição olha os irmãos dele). */
  shifts: readonly SetupShift[];
};

/** O modal de editar: os mesmos campos do formulário de adicionar; "Salvar alterações" fecha ao dar certo. */
export function EditDialog({
  open,
  target,
  onClose,
  run,
  shifts,
}: EditDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        {target && (
          <>
            <DialogHeader>
              <DialogTitle>{EDIT_TITLES[target.kind]}</DialogTitle>
              {(target.kind === "shift" || target.kind === "item") && (
                <DialogDescription className="flex items-center gap-2">
                  <SectorDot color={target.sector.color} />
                  {target.sector.name}
                </DialogDescription>
              )}
            </DialogHeader>
            {target.kind === "sector" && (
              <SectorEditForm
                key={target.sector.id}
                sector={target.sector}
                run={run}
                onDone={onClose}
              />
            )}
            {target.kind === "shift" && (
              <ShiftEditForm
                key={target.shift.id}
                shift={target.shift}
                sector={target.sector}
                siblings={shiftsOf(shifts, target.sector.id)}
                run={run}
                onDone={onClose}
              />
            )}
            {target.kind === "item" && (
              <ItemEditForm
                key={target.item.id}
                item={target.item}
                sector={target.sector}
                run={run}
                onDone={onClose}
              />
            )}
            {target.kind === "destination" && (
              <DestinationEditForm
                key={target.destination.id}
                destination={target.destination}
                run={run}
                onDone={onClose}
              />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const SAVED = "Alterações salvas.";

function SaveButton({ pending }: { pending: boolean }) {
  return (
    <Button type="submit" size="pill-lg" className="w-full" disabled={pending}>
      Salvar alterações
    </Button>
  );
}

function SectorEditForm({
  sector,
  run,
  onDone,
}: {
  sector: SetupSector;
  run: SetupRun;
  onDone: () => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(sector.name);
  const [color, setColor] = useState<SectorColor>(sector.color);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (normalizeName(name) === "") {
      setError(REQUIRED_MESSAGES.sector);
      nameRef.current?.focus();
      return;
    }
    setPending(true);
    const result = await run(
      () => updateSectorAction({ id: sector.id, name, color }),
      { showError: false, success: SAVED },
    );
    setPending(false);
    if (!result.ok) {
      setError(result.fieldErrors?.name ?? result.message);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-[22px]">
      <LabeledInput
        label="Nome do setor"
        value={name}
        onChange={(next) => {
          setName(next);
          setError(null);
        }}
        inputRef={nameRef}
        error={error}
      />
      <SectorColorChoice defaultValue={sector.color} onValueChange={setColor} />
      <SaveButton pending={pending} />
    </form>
  );
}

function ShiftEditForm({
  shift,
  sector,
  siblings,
  run,
  onDone,
}: {
  shift: SetupShift;
  sector: SetupSector;
  siblings: readonly SetupShift[];
  run: SetupRun;
  onDone: () => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(shift.name);
  const [startsAt, setStartsAt] = useState(shift.startsAt);
  const [endsAt, setEndsAt] = useState(shift.endsAt);
  const [errors, setErrors] = useState<{ name?: string; times?: string }>({});
  const [pending, setPending] = useState(false);

  const warning = overlapFormWarning(
    overlapsOf({ id: shift.id, startsAt, endsAt }, siblings),
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (normalizeName(name) === "") {
      setErrors({ name: REQUIRED_MESSAGES.shift });
      nameRef.current?.focus();
      return;
    }
    if (startsAt === "" || endsAt === "") {
      setErrors({ times: REQUIRED_MESSAGES.shiftTimes });
      return;
    }
    if (startsAt === endsAt) {
      setErrors({ times: REQUIRED_MESSAGES.shiftSameTime });
      return;
    }
    setPending(true);
    const result = await run(
      () => updateShiftAction({ id: shift.id, name, startsAt, endsAt }),
      { showError: false, success: SAVED },
    );
    setPending(false);
    if (!result.ok) {
      if (result.code === "NAME_TAKEN") {
        setErrors({ name: shiftNameTakenMessage(sector.name) });
      } else {
        setErrors({
          name: result.fieldErrors?.name,
          times:
            result.fieldErrors?.startsAt ??
            result.fieldErrors?.endsAt ??
            (result.fieldErrors?.name ? undefined : result.message),
        });
      }
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-[22px]">
      <LabeledInput
        label="Nome do turno"
        value={name}
        onChange={(next) => {
          setName(next);
          setErrors({});
        }}
        inputRef={nameRef}
        error={errors.name}
      />
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 items-start gap-3">
          <LabeledInput
            label="Início"
            type="time"
            mono
            value={startsAt}
            onChange={(next) => {
              setStartsAt(next);
              setErrors({});
            }}
            error={errors.times}
            showError={false}
          />
          <LabeledInput
            label="Fim"
            type="time"
            mono
            value={endsAt}
            onChange={(next) => {
              setEndsAt(next);
              setErrors({});
            }}
            error={errors.times}
            showError={false}
          />
        </div>
        {errors.times && <DialogFieldError>{errors.times}</DialogFieldError>}
        <p className={DIALOG_HINT_CLASS}>
          Fim menor que o início atravessa a meia-noite.
        </p>
        {warning && (
          <output className="text-[13.5px] leading-[1.45] text-warning-foreground">
            {warning}
          </output>
        )}
      </div>
      <SaveButton pending={pending} />
    </form>
  );
}

function ItemEditForm({
  item,
  sector,
  run,
  onDone,
}: {
  item: SetupItem;
  sector: SetupSector;
  run: SetupRun;
  onDone: () => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const initialUnit = splitUnit(item.unit);
  const [name, setName] = useState(item.name);
  const [kind, setKind] = useState<ItemKind>(item.kind);
  const [unit, setUnit] = useState<UnitChoice>(initialUnit.choice);
  const [other, setOther] = useState(initialUnit.other);
  const [errors, setErrors] = useState<{
    name?: string;
    unit?: string;
    other?: string;
  }>({});
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (normalizeName(name) === "") {
      setErrors({ name: REQUIRED_MESSAGES.item });
      nameRef.current?.focus();
      return;
    }
    setPending(true);
    const result = await run(
      () =>
        updateItemAction({
          id: item.id,
          name,
          unitChoice: unit,
          unitOther: other,
          kind,
        }),
      { showError: false, success: SAVED },
    );
    setPending(false);
    if (!result.ok) {
      const fields = result.fieldErrors ?? {};
      if (result.code === "NAME_TAKEN") {
        setErrors({ name: itemNameTakenMessage(sector.name) });
      } else if (fields.name || fields.unitChoice || fields.unitOther) {
        setErrors({
          name: fields.name,
          unit: fields.unitChoice,
          other: fields.unitOther,
        });
      } else {
        setErrors({ name: result.message });
      }
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-[22px]">
      <LabeledInput
        label="Nome do item"
        value={name}
        onChange={(next) => {
          setName(next);
          setErrors({});
        }}
        inputRef={nameRef}
        error={errors.name}
      />
      <UnitField
        value={unit}
        onChange={setUnit}
        other={other}
        onOtherChange={setOther}
        allowOther
        error={errors.unit}
        otherError={errors.other}
      />
      <KindField value={kind} onChange={setKind} />
      <SaveButton pending={pending} />
    </form>
  );
}

function DestinationEditForm({
  destination,
  run,
  onDone,
}: {
  destination: SetupDestination;
  run: SetupRun;
  onDone: () => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(destination.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (normalizeName(name) === "") {
      setError(REQUIRED_MESSAGES.destination);
      nameRef.current?.focus();
      return;
    }
    setPending(true);
    const result = await run(
      () => updateDestinationAction({ id: destination.id, name }),
      { showError: false, success: SAVED },
    );
    setPending(false);
    if (!result.ok) {
      setError(result.fieldErrors?.name ?? result.message);
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-[22px]">
      <LabeledInput
        label="Nome do destino"
        value={name}
        onChange={(next) => {
          setName(next);
          setError(null);
        }}
        inputRef={nameRef}
        error={error}
      />
      <SaveButton pending={pending} />
    </form>
  );
}
