import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

// Altura, padding horizontal, peso, corpo, gap e tamanho do ícone ficam em cada `size` (não na base),
// para nenhum tamanho depender da ordem do `cn` nem somar duas alturas quando `badgeVariants` é usado
// sem twMerge. `text-xs`, `gap-1` e `[&>svg]:size-3!` eram da base: foram para `default` e `md` (o que
// eles desenham não muda), e o `lg` (26px do protótipo, PA-D13) tem os próprios.
const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-full border border-transparent py-0.5 whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-accent [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-accent hover:text-muted-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        warning: "bg-warning text-warning-foreground",
        info: "bg-info text-info-foreground",
        success: "bg-success text-success-foreground",
        neutral: "bg-accent text-foreground",
        // Sobre o cartão na cor do setor (o selo "Corrigida"): tinta fixa e fundo translúcido,
        // iguais nos dois temas; o par é medido em `themeContrast.test.ts` (on-pastel sobre
        // on-pastel-secondary nos pastéis).
        "on-pastel": "bg-on-pastel-secondary text-on-pastel",
      },
      size: {
        default: "h-5 gap-1 px-2 text-xs font-medium [&>svg]:size-3!",
        // Sem a borda transparente de 1px da base: o fundo pinta por baixo
        // dela e o selo ficava 2px mais largo que o do protótipo. A altura da
        // linha é a `normal` da fonte, como no protótipo (com a do `text-xs`,
        // o texto subia até 0,8px dentro da pílula). Quem passa outro
        // `text-*` no className repete o `leading-[normal]` depois dele.
        md: "h-6 gap-1 border-0 px-2.5 text-xs leading-[normal] font-semibold [&>svg]:size-3!",
        // Selos da linha do histórico (PA-D13): 26px, padding 0 11px, Geist 600 12,5px, gap 6 e
        // ícone de 13px (o `!` vence o tamanho que o lucide põe no svg). O `leading-[normal]` vem
        // depois do `text-[12.5px]` (o twMerge descarta o `leading` que vem antes de um `text-*`).
        lg: "h-[26px] gap-1.5 border-0 px-[11px] text-[12.5px] leading-[normal] font-semibold [&>svg]:size-[13px]!",
        // Selo "Era X" da correção (handoff #3, PD-E11): 22px, padding 0 9px, gap 5, Geist 11,5/600
        // e ícone de 11px. Sem a borda da base e com o `leading-[normal]` depois do `text-*`.
        sm: "h-[22px] gap-[5px] border-0 px-[9px] text-[11.5px] leading-[normal] font-semibold [&>svg]:size-[11px]!",
        // Selo "Corrigida" do cartão do setor: 28px, padding 0 12px, gap 6, Geist 13/600 e ícone de 14px.
        xl: "h-7 gap-1.5 border-0 px-3 text-[13px] leading-[normal] font-semibold [&>svg]:size-[14px]!",
        // Selo de status da página da Solicitação (handoff #5): 30px, padding 10px à esquerda e 13px à direita
        // (o ícone aproxima o lado esquerdo), gap 7, Geist 13,5/600 e ícone de 15px; sem a borda da base e com
        // o `leading-[normal]` depois do `text-*`. O padding vai em `pl`/`pr` (nenhum `px-*` na string).
        "2xl":
          "h-[30px] gap-[7px] border-0 pr-[13px] pl-[10px] text-[13.5px] leading-[normal] font-semibold [&>svg]:size-[15px]!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Badge({
  className,
  variant = "default",
  size = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant, size }), className),
      },
      props,
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

export { Badge, badgeVariants };
