"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  deliverHandoverAction,
  saveHandoverFieldAction,
} from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { RailLayout } from "@/components/app-shell/RailLayout";
import { Button } from "@/components/ui/button";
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
import type { FieldChange, ShiftChoice } from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";

import { HandoverActionCard } from "./HandoverActionCard";
import { HandoverChecklist } from "./HandoverChecklist";
import { HandoverFields } from "./HandoverFields";
import { HandoverHeader } from "./HandoverHeader";
import { HandoverStickyBar } from "./HandoverStickyBar";
import { useHandoverAutosave } from "./useHandoverAutosave";
import { useNoteDrafts } from "./useNoteDrafts";

type HandoverFormCommon = {
  shifts: readonly ShiftChoice[];
  today: string;
  minDate: string;
  sectorParam: string | null;
  canManageCatalog: boolean;
  // Seção "Solicitações abertas" (só no rascunho): vai para o slot do HandoverFields.
  requestsSection?: ReactNode;
};

// O rascunho tem o cartão do setor e por isso exige a cor (sem padrão silencioso: PT-20); a edição da
// entregue (`/passagens/[id]?editar=1`) não tem cartão do setor e não a recebe.
export type HandoverFormProps =
  | (HandoverFormCommon & {
      state: HandoverFormState & { mode: "draft" };
      sectorColor: SectorColor;
    })
  | (HandoverFormCommon & {
      state: HandoverFormState & { mode: "edit" };
      sectorColor?: undefined;
    });

// Formulário da passagem com salvamento automático por campo. O chamador põe
// `key={`${shiftId}:${operationalDate}`}` para remontar ao trocar turno/data.
// Rail (a partir de 1080 de área útil) e barra fixa (abaixo) existem no DOM nas duas larguras; o CSS do
// `RailLayout` esconde um deles. Os dois botões chamam o MESMO `deliver()` / `openSummary()`.
export function HandoverForm({
  state,
  shifts,
  sectorColor,
  today,
  minDate,
  sectorParam,
  canManageCatalog,
  requestsSection,
}: HandoverFormProps) {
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
  const undoToastIds = useRef(new Set<string | number>());
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const id of undoToastIds.current) dismissUndoToast(id);
      undoToastIds.current.clear();
    };
  }, []);

  // Sair da tela por outro caminho (link do shell, voltar do navegador) não perde a observação aberta
  // (PD-E6). A limpeza do layout effect roda antes da do `useEffect` do autosave, que faz o `flush`: o
  // pendente sai junto. Sem `setState` aqui. Trocar turno ou data já confirmou antes (`beforeNavigate`),
  // então os rascunhos fechados não estão mais no ref e nada é salvo em dobro.
  const draftsRef = useRef(noteDrafts.drafts);
  draftsRef.current = noteDrafts.drafts;
  const commitRef = useRef(autosave.commit);
  commitRef.current = autosave.commit;
  useLayoutEffect(() => {
    return () => {
      for (const [itemId, text] of Object.entries(draftsRef.current)) {
        const value = text.trim();
        // Campo aberto e apagado não vira exclusão em silêncio: excluir é pela lixeira, com "Desfazer".
        if (value === "") continue;
        if ((valuesRef.current.notes[itemId] ?? "") === value) continue;
        commitRef.current({ field: "note", itemId, value });
      }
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
    const toastId = showUndoToast({
      message: "Observação excluída.",
      onUndo: () => {
        if (!mountedRef.current) return;
        handleCommit({ field: "note", itemId, value: previous });
      },
    });
    undoToastIds.current.add(toastId);
  }

  async function flushAll(): Promise<boolean> {
    confirmOpenNotes();
    return autosave.flush();
  }

  // Devolve a mensagem de falha, ou null quando entregou (e já navegou).
  async function submit(): Promise<string | null> {
    // Nada pendente fica para trás: entrega só depois de salvar tudo.
    if (!(await flushAll())) return UNSAVED_DELIVER_MESSAGE;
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
    if (!(await flushAll())) {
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

  const rows = handoverProgress(
    { controls: state.controls, stock: state.stock },
    values,
  );
  const busy = delivering || pending || switching;

  // O mesmo botão nas duas regiões: no rail é a pílula de 56 (ou 52) de largura inteira; na barra, a de
  // 48 com o texto de 15px.
  function actionButton(placement: "rail" | "bar"): ReactNode {
    const inBar = placement === "bar";
    if (drafting) {
      return (
        <Button
          type="button"
          size={inBar ? "pill" : "pill-lg"}
          className={
            inBar
              ? "shrink-0 gap-2 px-5 text-[15px] disabled:opacity-60"
              : "w-full text-[17px] disabled:opacity-60"
          }
          disabled={busy}
          onClick={deliver}
        >
          {delivering || pending ? "Entregando…" : "Entregar turno"}
          <ArrowRight
            aria-hidden="true"
            className={inBar ? "size-4" : undefined}
          />
        </Button>
      );
    }
    if (!state.handoverId) return null;
    return (
      <Button
        type="button"
        size={inBar ? "pill" : "pill-md"}
        className={inBar ? "shrink-0 px-5 text-[15px]" : "w-full"}
        disabled={delivering}
        onClick={openSummary}
      >
        Ver resumo
      </Button>
    );
  }

  return (
    <RailLayout
      railBelow="hide"
      rail={
        <>
          {drafting && <HandoverChecklist rows={rows} />}
          <HandoverActionCard
            status={autosave.status}
            lastSaved={autosave.lastSaved}
            onRetry={autosave.retry}
            error={error}
            hint={
              drafting
                ? "Você ainda pode corrigir até alguém confirmar o recebimento."
                : undefined
            }
          >
            {actionButton("rail")}
          </HandoverActionCard>
        </>
      }
      bar={
        <HandoverStickyBar
          status={autosave.status}
          lastSaved={autosave.lastSaved}
          onRetry={autosave.retry}
          error={error}
        >
          {actionButton("bar")}
        </HandoverStickyBar>
      }
    >
      {drafting && sectorColor && (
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
          beforeNavigate={flushAll}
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
        beforeItems={requestsSection}
      />
    </RailLayout>
  );
}
