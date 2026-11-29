"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import {
  deliverHandoverAction,
  saveHandoverFieldAction,
} from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import type { HandoverFormState } from "@/features/handovers/formState";
import {
  UNSAVED_DELIVER_MESSAGE,
  UNSAVED_SUMMARY_MESSAGE,
} from "@/features/handovers/messages";
import type {
  FieldChange,
  FieldValues,
  FormMode,
  ShiftChoice,
} from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";

import { AutosaveIndicator } from "./AutosaveIndicator";
import { HandoverFields } from "./HandoverFields";
import { HandoverHeader } from "./HandoverHeader";
import { useHandoverAutosave } from "./useHandoverAutosave";

function initialValues(state: HandoverFormState): FieldValues {
  const lines = [...state.controls, ...state.stock];
  return {
    occurrencesText: state.occurrencesText,
    nextShiftText: state.nextShiftText,
    quantities: Object.fromEntries(
      lines.map((line) => [line.itemId, line.quantity]),
    ),
    notes: Object.fromEntries(lines.map((line) => [line.itemId, line.note])),
  };
}

function applyChange(values: FieldValues, change: FieldChange): FieldValues {
  switch (change.field) {
    case "occurrences":
      return { ...values, occurrencesText: change.value };
    case "nextShift":
      return { ...values, nextShiftText: change.value };
    case "quantity":
      return {
        ...values,
        quantities: { ...values.quantities, [change.itemId]: change.value },
      };
    case "note":
      return {
        ...values,
        notes: { ...values.notes, [change.itemId]: change.value },
      };
  }
}

// Formulário da passagem com salvamento automático por campo. O chamador põe
// `key={`${shiftId}:${operationalDate}`}` para remontar ao trocar turno/data.
export function HandoverForm({
  state,
  shifts,
  sectorColor = "lilac",
  today,
  minDate,
  sectorParam,
  canManageCatalog,
  requestsSection,
}: {
  state: HandoverFormState & { mode: FormMode };
  shifts: readonly ShiftChoice[];
  sectorColor?: SectorColor;
  today: string;
  minDate: string;
  sectorParam: string | null;
  canManageCatalog: boolean;
  // Seção "Solicitações abertas" (só no rascunho): vai para o slot do HandoverFields.
  requestsSection?: ReactNode;
}) {
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const [values, setValues] = useState(() => initialValues(state));
  const [delivering, setDelivering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const autosave = useHandoverAutosave({
    ref: state.ref,
    save: saveHandoverFieldAction,
    initial: state.saved,
  });
  const drafting = state.mode === "draft";

  function handleChange(change: FieldChange) {
    setValues((current) => applyChange(current, change));
    autosave.change(change);
  }

  function handleCommit(change: FieldChange) {
    setValues((current) => applyChange(current, change));
    autosave.commit(change);
  }

  // Devolve a mensagem de falha, ou null quando entregou (e já navegou).
  async function submit(): Promise<string | null> {
    // Nada pendente fica para trás: entrega só depois de salvar tudo.
    if (!(await autosave.flush())) return UNSAVED_DELIVER_MESSAGE;
    const result = await run(() => deliverHandoverAction(state.ref), {
      showError: false,
      success: "Turno entregue.",
    });
    if (!result.ok) return result.message;
    router.push(handoverHref(result.id));
    return null;
  }

  // No modo de edição o resumo só abre depois que o salvamento terminou: uma
  // navegação passa na frente de uma action pendente e mostraria o valor velho.
  async function openSummary() {
    const handoverId = state.handoverId;
    if (delivering || !handoverId) return;
    setError(null);
    setDelivering(true);
    if (!(await autosave.flush())) {
      setError(UNSAVED_SUMMARY_MESSAGE);
      setDelivering(false);
      return;
    }
    router.push(handoverHref(handoverId));
  }

  async function deliver() {
    if (delivering || pending || switching) return;
    setError(null);
    setDelivering(true);
    const failure = await submit();
    // Com sucesso o botão fica travado até a navegação: sem segunda entrega.
    if (failure !== null) {
      setError(failure);
      setDelivering(false);
    }
  }

  const filledCount = (lines: readonly { itemId: string }[]) =>
    lines.filter(
      (line) =>
        (values.quantities[line.itemId] ?? 0) !== 0 ||
        (values.notes[line.itemId] ?? "") !== "",
    ).length;
  const hasText = (text: string) => text.trim() !== "";
  const checklist = [
    {
      label: "Controles",
      value: `${filledCount(state.controls)} de ${state.controls.length}`,
      done: filledCount(state.controls) > 0,
    },
    {
      label: "Estoque",
      value: `${filledCount(state.stock)} de ${state.stock.length}`,
      done: filledCount(state.stock) > 0,
    },
    {
      label: "Ocorrências",
      value: hasText(values.occurrencesText) ? "Preenchido" : "Vazio",
      done: hasText(values.occurrencesText),
    },
    {
      label: "Próximo turno",
      value: hasText(values.nextShiftText) ? "Preenchido" : "Vazio",
      done: hasText(values.nextShiftText),
    },
  ];

  return (
    <div className="grid gap-6 @min-[1080px]/main:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-6">
        {drafting && (
          <HandoverHeader
            sectorId={state.ref.sectorId}
            sectorName={state.sectorName}
            sectorColor={sectorColor}
            shifts={shifts}
            shiftId={state.ref.shiftId}
            operationalDate={state.ref.operationalDate}
            today={today}
            minDate={minDate}
            sectorParam={sectorParam}
            beforeNavigate={autosave.flush}
            onPendingChange={setSwitching}
          />
        )}

        <HandoverFields
          controls={state.controls}
          stock={state.stock}
          values={values}
          onChange={handleChange}
          onCommit={handleCommit}
          disabled={switching}
          canManageCatalog={canManageCatalog}
          itemsHref={`/admin/itens?setor=${state.ref.sectorId}`}
          afterItems={requestsSection}
        />
      </div>

      <aside className="flex w-full flex-col gap-4 @min-[1080px]/main:sticky @min-[1080px]/main:top-5 @min-[1080px]/main:w-[340px] @min-[1080px]/main:self-start">
        <section className="flex flex-col gap-4 rounded-[28px] bg-card p-6">
          <h2 className="font-heading text-[20px] leading-none font-bold">
            Antes de entregar
          </h2>
          <ul className="flex flex-col">
            {checklist.map((entry) => (
              <li
                key={entry.label}
                className="flex items-center justify-between gap-3 border-t py-3.5 first:border-0 first:pt-0"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`size-[18px] rounded-full border-2 border-dashed border-muted-foreground ${entry.done ? "border-solid border-primary" : ""}`}
                  />
                  <span className="font-heading text-[15px] leading-none font-bold">
                    {entry.label}
                  </span>
                </span>
                <span className="font-mono text-[13px] text-muted-foreground">
                  {entry.value}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-4 rounded-[28px] bg-card p-6">
          <AutosaveIndicator
            status={autosave.status}
            lastSaved={autosave.lastSaved}
            onRetry={autosave.retry}
          />
          {error && <FieldError>{error}</FieldError>}
          {drafting ? (
            <div className="flex flex-col items-start gap-2">
              <Button
                type="button"
                size="pill-lg"
                className="text-[17px]"
                disabled={delivering || pending || switching}
                onClick={deliver}
              >
                {delivering || pending ? "Entregando…" : "Entregar turno"}
              </Button>
              <p className="text-[13px] text-muted-foreground">
                Você ainda pode corrigir até alguém confirmar o recebimento.
              </p>
            </div>
          ) : (
            state.handoverId && (
              <Button
                type="button"
                size="pill-md"
                disabled={delivering}
                onClick={openSummary}
              >
                Ver resumo
              </Button>
            )
          )}
        </section>
      </aside>
    </div>
  );
}
