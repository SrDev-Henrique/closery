"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";

import {
  deliverHandoverAction,
  saveHandoverFieldAction,
} from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { dismissUndoToast, showUndoToast } from "@/components/ui/toast-undo";
import type { HandoverFormState } from "@/features/handovers/formState";
import { handoverProgress } from "@/features/handovers/handoverProgress";
import {
  applyChange,
  initialValues,
} from "@/features/handovers/handoverValues";
import {
  UNSAVED_DELIVER_MESSAGE,
  UNSAVED_SUMMARY_MESSAGE,
} from "@/features/handovers/messages";
import type {
  FieldChange,
  FormMode,
  ShiftChoice,
} from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";

import { AutosaveIndicator } from "./AutosaveIndicator";
import { HandoverFields } from "./HandoverFields";
import { HandoverHeader } from "./HandoverHeader";
import { useHandoverAutosave } from "./useHandoverAutosave";
import { useNoteDrafts } from "./useNoteDrafts";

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
  const noteDrafts = useNoteDrafts();
  // Só texto digitado conta para o aviso de saída: o editor recém-aberto e vazio não perde nada.
  const hasTypedNote = Object.values(noteDrafts.drafts).some(
    (text) => text.trim() !== "",
  );
  const autosave = useHandoverAutosave({
    ref: state.ref,
    save: saveHandoverFieldAction,
    initial: state.saved,
    hasLocalDraft: hasTypedNote,
  });
  const drafting = state.mode === "draft";

  // Os valores mais novos, lidos no mesmo evento em que mudam (confirmar uma observação decide se o
  // texto mudou olhando aqui, não o render anterior).
  const valuesRef = useRef(values);
  // O "Desfazer" do toast sobrevive à navegação: depois de sair da tela ele não regrava nada, e o toast
  // some junto com o formulário (um "Desfazer" de outra tela não fica inerte na tela).
  const mountedRef = useRef(true);
  const undoToastId = useRef<string | number | null>(null);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (undoToastId.current !== null) dismissUndoToast(undoToastId.current);
    };
  }, []);

  function apply(change: FieldChange) {
    valuesRef.current = applyChange(valuesRef.current, change);
    setValues(valuesRef.current);
  }

  function handleChange(change: FieldChange) {
    apply(change);
    autosave.change(change);
  }

  function handleCommit(change: FieldChange) {
    apply(change);
    autosave.commit(change);
  }

  // Grava a observação só se o texto mudou: confirmar sem mexer não gera salvamento.
  function commitNote(itemId: string, text: string) {
    if ((valuesRef.current.notes[itemId] ?? "") === text) return;
    handleCommit({ field: "note", itemId, value: text });
  }

  function handleNoteConfirm(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text === undefined) return;
    commitNote(itemId, text);
  }

  // Entregar, ver o resumo e trocar turno ou data nunca deixam texto digitado para trás (PD-E6).
  function confirmOpenNotes() {
    for (const { itemId, value } of noteDrafts.confirmAll()) {
      commitNote(itemId, value);
    }
  }

  function handleNoteDelete(itemId: string) {
    const previous = valuesRef.current.notes[itemId] ?? "";
    if (previous === "") return;
    handleCommit({ field: "note", itemId, value: "" });
    undoToastId.current = showUndoToast({
      message: "Observação excluída.",
      onUndo: () => {
        if (!mountedRef.current) return;
        handleCommit({ field: "note", itemId, value: previous });
      },
    });
  }

  // Devolve a mensagem de falha, ou null quando entregou (e já navegou).
  async function submit(): Promise<string | null> {
    confirmOpenNotes();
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
    confirmOpenNotes();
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

  const checklist = handoverProgress(
    { controls: state.controls, stock: state.stock },
    values,
  );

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
            beforeNavigate={() => {
              confirmOpenNotes();
              return autosave.flush();
            }}
            onPendingChange={setSwitching}
          />
        )}

        <HandoverFields
          controls={state.controls}
          stock={state.stock}
          values={values}
          onChange={handleChange}
          onCommit={handleCommit}
          noteDrafts={noteDrafts}
          onNoteConfirm={handleNoteConfirm}
          onNoteDelete={handleNoteDelete}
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
                key={entry.key}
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
