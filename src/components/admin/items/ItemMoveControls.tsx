"use client";

import { moveItemAction } from "@/app/(app)/admin/itens/actions";
import { MoveButtons } from "@/components/admin/MoveButtons";
import { useAdminAction } from "@/components/admin/useAdminAction";
import type { ItemRow } from "@/features/admin/items";

// Os ↑ ↓ de uma linha de item: trocam o item com o vizinho da lista inteira do setor (`moveItem`), também no
// inativo, e não avisam no sucesso (a lista muda sozinha). Ficam na coluna ORDEM, separados das ações da direita.
export function ItemMoveControls({ item }: { item: ItemRow }) {
  const { pending, run } = useAdminAction();

  return (
    <MoveButtons
      label={item.name}
      canMoveUp={item.canMoveUp}
      canMoveDown={item.canMoveDown}
      pending={pending}
      onMove={(direction) =>
        run(() => moveItemAction({ id: item.id, direction }))
      }
    />
  );
}
