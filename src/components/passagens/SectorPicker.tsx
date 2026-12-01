"use client";

import { unstable_rethrow } from "next/navigation";
import { useOptimistic } from "react";
import { toast } from "sonner";

import { chooseSectorAction } from "@/app/(app)/actions";
import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { INTERNAL_ERROR_MESSAGE } from "@/features/admin/result";
import type { SectorChoice } from "@/features/admin/sectors";
import { ALL_SECTORS } from "@/features/handovers/limits";
import type { SectorPickerPath } from "@/features/handovers/urls";

// "Todos os setores" não é um setor: não tem cor, então não tem bolinha.
type PickerOption = SegmentedOption & { color: SegmentedOption["color"] };

/**
 * Escolha de setor do admin: o seletor deslizante saiu daqui para `ui/segmented`, sem mudar o
 * comportamento. A Server Action, o optimistic, a transição e a query dos filtros continuam aqui.
 */
export function SectorPicker({
  sectors,
  selectedId,
  path,
  allowAll = false,
  query,
  layout = "equal",
}: {
  sectors: readonly SectorChoice[];
  selectedId: string | typeof ALL_SECTORS;
  path: SectorPickerPath;
  allowAll?: boolean;
  query?: string;
  layout?: "equal" | "fit";
}) {
  // Dentro de um TransitionScope (Passagens) a troca de setor escurece a mesma lista que os filtros; fora
  // dele (Início, Nova passagem...) é uma transição local, como antes.
  const [pending, startTransition] = useScopedTransition();
  // O thumb vai ao setor novo na hora; se a action falhar, a transição acaba e
  // o valor volta sozinho ao `selectedId` que o servidor mandou.
  const [shownId, setShownId] = useOptimistic<string>(selectedId);
  const options: readonly PickerOption[] = allowAll
    ? [
        ...sectors.map((sector) => ({
          id: sector.id,
          name: sector.name,
          label: sector.name,
          color: sector.color,
        })),
        // Visível "Todos" (o grupo já se chama "Setor"; "Todos os setores"
        // truncava). O aria-label mantém "Todos os setores" e contém o texto
        // visível (WCAG 2.5.3), então o leitor de tela não perde o contexto.
        {
          id: ALL_SECTORS,
          name: "Todos os setores",
          label: "Todos",
          color: null,
        },
      ]
    : sectors.map((sector) => ({
        id: sector.id,
        name: sector.name,
        label: sector.name,
        color: sector.color,
      }));

  function choose(sectorId: string) {
    if (sectorId === selectedId) return;
    startTransition(async () => {
      setShownId(sectorId);
      try {
        const result = await chooseSectorAction(
          query === undefined ? { sectorId, path } : { sectorId, path, query },
        );
        if (!result.ok) toast.error(result.message);
      } catch (error) {
        // O sucesso da action é um redirect, que chega aqui como exceção.
        unstable_rethrow(error);
        toast.error(INTERNAL_ERROR_MESSAGE);
      }
    });
  }

  return (
    <Segmented
      options={options}
      value={shownId}
      onValueChange={choose}
      label="Setor"
      layout={layout}
      // Só a troca de setor (o valor otimista difere do que o servidor mandou) desativa o grupo; um
      // filtro pendente no mesmo escopo não pode esmaecer o seletor.
      disabled={pending && shownId !== selectedId}
    />
  );
}
