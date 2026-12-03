import { Badge } from "@/components/ui/badge";

// O selo "INATIVO" do visual novo dos cadastros: contorno de 1px `--border`, 22px de altura, Geist Mono 10,5px
// em maiúsculas (por CSS: o texto continua "Inativo") e `muted-foreground` (6,02:1 no cartão). Sem fundo, então
// serve em qualquer superfície. O `leading-5` vem depois do `text-[10.5px]` (o twMerge o descartaria antes).
export function InactiveBadge() {
  return (
    <Badge
      variant="outline"
      className="h-[22px] px-2 font-mono text-[10.5px] leading-5 font-medium tracking-[0.06em] text-muted-foreground uppercase"
    >
      Inativo
    </Badge>
  );
}
