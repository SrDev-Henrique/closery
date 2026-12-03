import { cn } from "cn";
import { Check, Lock } from "lucide-react";

/**
 * O estado do avatar em montagem: `available` (a combinação está livre), `taken` (o rosto com este fundo já
 * é de outra pessoa) ou `current` (é o avatar que a pessoa já tem; só o editor da Conta, que parte de um).
 */
export type AvatarStatus = "available" | "taken" | "current";

const STATUS: Record<
  AvatarStatus,
  { text: string; icon: "check" | "lock"; className: string }
> = {
  available: {
    text: "Combinação disponível",
    icon: "check",
    className: "bg-success text-success-foreground",
  },
  taken: {
    text: "Rosto em uso: troque o fundo",
    icon: "lock",
    className: "bg-danger text-danger-foreground",
  },
  // Neutro: sobre o fundo da página (o diálogo da Conta), o cartão se separa dele.
  current: {
    text: "Seu avatar atual",
    icon: "check",
    className: "bg-card text-muted-foreground",
  },
};

// A pílula de estado do avatar (30px), `role="status"` (o `<output>`): cor e texto, e o ícone que repete a
// leitura (check ou cadeado), nunca só a cor. É a do cartão "Avatar" do Configurar perfil e a da prévia do
// editor da Conta. `data-state` é o gancho de teste sem texto.
export function AvatarStatusChip({
  state,
  className,
}: {
  state: AvatarStatus;
  className?: string;
}) {
  const { text, icon, className: tone } = STATUS[state];
  const Icon = icon === "lock" ? Lock : Check;
  return (
    <output
      data-state={state}
      className={cn(
        "inline-flex h-[30px] items-center gap-[7px] rounded-full pr-[13px] pl-2.5 text-[13.5px] font-semibold whitespace-nowrap",
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={2.4} className="size-[15px]" />
      {text}
    </output>
  );
}
