"use client";

import { ROW_ACTION_CLASS } from "@/components/admin/rowActionStyle";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import type { AdminResult } from "@/features/admin/result";
import { cn } from "@/lib/utils";

// "Desativar" / "Reativar" de uma linha de cadastro. Nada se apaga (F2-2).
// `appearance="row"` é a ação de linha do visual novo (pílula de 40px, 44 no celular): "Desativar" em
// `accent` com a tinta `danger-foreground` (hover no fundo `danger`, sem o brilho do `accent`, que
// clareia também o texto) e "Reativar" primário. Sem ela, é o botão de antes.
export function ActiveToggleButton({
  entity,
  name,
  active,
  onToggle,
  appearance = "default",
  className,
}: {
  entity: "Setor" | "Turno" | "Item" | "Destino";
  name: string;
  active: boolean;
  onToggle: (nextActive: boolean) => Promise<AdminResult<object>>;
  appearance?: "default" | "row";
  // Soma-se às classes do botão (ex.: `flex-1` para repartir a largura num cartão).
  className?: string;
}) {
  const { pending, run } = useAdminAction();
  const label = active ? "Desativar" : "Reativar";
  const row = appearance === "row";

  return (
    <Button
      type="button"
      size={row ? "pill-sm" : "sm"}
      variant={active ? (row ? "accent" : "outline") : "default"}
      className={cn(
        row && ROW_ACTION_CLASS,
        row &&
          active &&
          "text-danger-foreground hover:bg-danger hover:brightness-100",
        className,
      )}
      aria-label={`${label} ${name}`}
      disabled={pending}
      onClick={() => {
        void run(() => onToggle(!active), {
          success: `${entity} ${active ? "desativado" : "reativado"}.`,
        });
      }}
    >
      {label}
    </Button>
  );
}
