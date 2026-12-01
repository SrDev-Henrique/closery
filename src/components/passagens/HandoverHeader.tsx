"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { SWITCH_FAILED_MESSAGE } from "@/features/handovers/messages";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import type { ShiftChoice } from "@/features/handovers/types";
import { newHandoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";
import { HandoverSectorCard } from "./HandoverSectorCard";
import { DarkField, ShiftSelect } from "./ShiftSelect";

const DATE_DEBOUNCE_MS = 700;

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

  async function go(next: { shiftId: string; operationalDate: string }) {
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

  // A pausa sempre chama a versão mais recente (sem reiniciar a cada render).
  const commitRef = useRef(commitDate);
  useEffect(() => {
    commitRef.current = commitDate;
  });
  useEffect(() => {
    if (draftDate === null) return;
    const timer = setTimeout(() => commitRef.current(), DATE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draftDate]);

  function commitDate() {
    const value = draftDate;
    setDraftDate(null);
    if (value === null || busy) return;
    // Campo limpo ou fora da janela: ignora (o campo volta ao valor atual).
    if (!isIsoDate(value) || value < minDate || value > today) return;
    if (value !== operationalDate) void go({ shiftId, operationalDate: value });
  }

  return (
    <HandoverSectorCard color={sectorColor} sectorName={sectorName}>
      <div className="flex flex-wrap gap-2.5">
        <ShiftSelect
          value={shiftId}
          options={shifts.map((shift) => ({
            value: shift.id,
            name: shift.name,
            hours: `${shift.startsAt}–${shift.endsAt}`,
          }))}
          disabled={busy}
          onValueChange={(value) => {
            if (value !== shiftId) void go({ shiftId: value, operationalDate });
          }}
        />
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
