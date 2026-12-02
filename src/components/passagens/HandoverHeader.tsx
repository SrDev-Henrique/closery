"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { SWITCH_FAILED_MESSAGE } from "@/features/handovers/messages";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import type { ShiftChoice } from "@/features/handovers/types";
import { newHandoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";
import { useDebouncedCommit } from "@/hooks/useDebouncedCommit";
import { HandoverSectorCard } from "./HandoverSectorCard";
import { DarkField, ShiftSelect } from "./ShiftSelect";

// Trocar o turno ou a data remonta o formulário (a `key` do `NewHandover`): o
// gatilho velho some e o novo nasce. A marca "a troca veio do gatilho do turno"
// precisa atravessar essa remontagem para o foco voltar ao gatilho novo. Só um
// efeito a lê (nunca o render), então a hidratação não muda.
let focusShiftOnMount = false;

// Devolve o foco ao gatilho do turno, salvo se a pessoa já foi para outro
// campo enquanto a troca salvava.
function focusShiftTrigger(field: HTMLElement | null) {
  const trigger = field?.querySelector<HTMLElement>('[role="combobox"]');
  if (!field || !trigger) return;
  const active = document.activeElement;
  if (active && active !== document.body && !field.contains(active)) return;
  trigger.focus();
}

// Cabeçalho do formulário: setor (texto), turno e data. Trocar turno ou data
// abre o rascunho DAQUELE turno e dia (D-F3-2): salva o que está pendente e
// navega; a troca de turno mantém a data e a de data mantém o turno.
export function HandoverHeader({
  sectorId,
  sectorName,
  sectorColor,
  shifts,
  shiftId,
  operationalDate,
  today,
  minDate,
  sectorParam,
  beforeNavigate,
  onPendingChange,
}: {
  sectorId: string;
  sectorName: string;
  sectorColor: SectorColor;
  shifts: readonly ShiftChoice[];
  shiftId: string;
  operationalDate: string;
  today: string;
  minDate: string;
  sectorParam: string | null;
  beforeNavigate?: () => Promise<boolean>;
  // Avisa o formulário quando há troca de turno/data em andamento: até a nova
  // página abrir, nada pode ser salvo ou entregue no dia antigo.
  onPendingChange?: (pending: boolean) => void;
}) {
  const router = useRouter();
  const uid = useId();
  const [navigating, startNavigation] = useTransition();
  const [saving, setSaving] = useState(false);
  // O que a pessoa está digitando no campo de data. Vira navegação ao sair do
  // campo, com Enter ou após uma pausa (o seletor de data emite uma só mudança
  // e não tira o foco). Digitando "15", o navegador emite "2026-11-01" depois
  // do "1", que já é uma data válida: a pausa dá tempo de terminar.
  const [draftDate, setDraftDate] = useState<string | null>(null);

  const shiftField = useRef<HTMLDivElement>(null);
  // A troca em andamento saiu do gatilho do turno: ao terminar, o foco volta a ele (P121).
  const restoreShiftFocus = useRef(false);
  const wasBusy = useRef(false);

  async function go(
    next: { shiftId: string; operationalDate: string },
    fromShift = false,
  ) {
    if (fromShift) {
      restoreShiftFocus.current = true;
      focusShiftOnMount = true;
    }
    setSaving(true);
    const canLeave = beforeNavigate ? await beforeNavigate() : true;
    setSaving(false);
    if (!canLeave) {
      toast.error(SWITCH_FAILED_MESSAGE);
      return;
    }
    startNavigation(() => {
      router.push(
        newHandoverHref({ sectorId, ...next }, sectorParam ?? undefined),
      );
    });
  }

  const busy = saving || navigating;
  const pending = busy || draftDate !== null;

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  // Formulário novo depois de uma troca de turno: o gatilho novo recebe o foco.
  useEffect(() => {
    if (!focusShiftOnMount) return;
    focusShiftOnMount = false;
    focusShiftTrigger(shiftField.current);
  }, []);

  // O gatilho fica desabilitado enquanto salva e perde o foco: quando o
  // `busy` termina (a troca falhou ou a navegação acabou), ele volta.
  useEffect(() => {
    const ended = wasBusy.current && !busy;
    wasBusy.current = busy;
    if (!ended || !restoreShiftFocus.current) return;
    restoreShiftFocus.current = false;
    focusShiftOnMount = false;
    focusShiftTrigger(shiftField.current);
  }, [busy]);

  // A pausa sempre chama a versão mais recente (sem reiniciar a cada render).
  useDebouncedCommit(
    draftDate,
    commitDate,
    DATE_DEBOUNCE_MS,
    draftDate !== null,
  );

  function commitDate() {
    const value = draftDate;
    setDraftDate(null);
    if (value === null || busy) return;
    // Campo limpo ou fora da janela: ignora (o campo volta ao valor atual).
    if (!isIsoDate(value) || value < minDate || value > today) return;
    if (value !== operationalDate) void go({ shiftId, operationalDate: value });
  }

  return (
    <HandoverSectorCard
      color={sectorColor}
      sectorName={sectorName}
      className="md:py-7"
    >
      <div className="flex flex-wrap gap-2.5">
        <div ref={shiftField} className="min-w-0 flex-[1_1_240px]">
          <ShiftSelect
            value={shiftId}
            options={shifts.map((shift) => ({
              value: shift.id,
              name: shift.name,
              hours: `${shift.startsAt}–${shift.endsAt}`,
            }))}
            disabled={busy}
            onValueChange={(value) => {
              if (value !== shiftId) {
                void go({ shiftId: value, operationalDate }, true);
              }
            }}
          />
        </div>
        <DarkField
          id={`${uid}-date`}
          label="Data"
          value={draftDate ?? operationalDate}
          min={minDate}
          max={today}
          disabled={busy}
          onChange={setDraftDate}
          onBlur={commitDate}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitDate();
            }
          }}
        />
      </div>
    </HandoverSectorCard>
  );
}
