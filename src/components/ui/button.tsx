import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { PressButton } from "@/components/motion/PressButton";

// Pílula em todo o app (C-V2). O tamanho do texto fica em cada `size` (não na
// base): `buttonVariants` também é usado cru em <Link className={...}>, sem
// twMerge, e duas classes de font-size na mesma string dependeriam da ordem do CSS.
// Pelo mesmo motivo a cor da borda fica em cada variante: `border-transparent`
// em todas menos o `outline` (no CSS gerado ele vem depois do `border-input` e
// apagava a borda do outline num <Link> cru).
// Aperto (emenda do Motion, ui-rules §9): o elemento do Button é o PressButton,
// que encolhe pela mola do Motion e marca `data-press`. O aperto de CSS
// (`translate-y-px` aqui, `scale-[.97]` no `on-pastel`) leva `not-data-[press]`
// e só vale no `buttonVariants` cru num <Link>. A base lista as transições sem
// o `transform`, que é do Motion: o CSS correria atrás de cada quadro.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border bg-clip-padding whitespace-nowrap transition-[color,background-color,border-color,outline-color,box-shadow,opacity,translate,scale] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:not-data-[press]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        // Borda com o token dos campos (--input) nos dois temas: o --border da
        // paleta nova (9% de tinta) sumia no fundo da página no tema claro e o
        // botão parecia texto solto.
        // Hover e aberto em `accent`: o `--muted` tem o valor do `--card`, e o
        // hover sumia dentro de cartão, diálogo e Sheet (P83).
        outline:
          "border-input bg-background hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "border-transparent hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground dark:hover:bg-accent/50",
        // Os percentuais do fundo (repouso e hover, nos dois temas) entram no
        // guarda de contraste, que os lê desta string: `text-destructive`
        // sobre o fundo composto em `--background`, `--card` e no rodapé
        // (`accent/50` sobre `--popover`) passa 4,5:1.
        destructive:
          "border-transparent bg-destructive/10 text-destructive hover:bg-destructive/15 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/15 dark:hover:bg-destructive/18 dark:focus-visible:ring-destructive/40",
        // Ação perigosa suave (handoff #3, T9): o excluir da observação e o "Tentar de novo".
        // Fundo e tinta são tokens próprios (`--danger*`), medidos nos dois temas e no hover em
        // `themeContrast.test.ts`; nunca `bg-destructive/10`, que fica abaixo do AA.
        "danger-soft":
          "border-transparent bg-danger text-danger-foreground hover:bg-danger-hover",
        // Ação perigosa sólida (handoff #5, SF-E7): o "Cancelar solicitação" do diálogo e o "Apagar
        // comentário". Fundo `--danger-foreground`, tinta `--card` (7,00 no escuro, 6,91 no claro) e hover em
        // `brightness(1.08)` (7,30 e 6,14): o filtro age no botão inteiro, então o guarda de contraste
        // (`themeContrast.test.ts`) lê o fator desta classe e o aplica nos dois. Desabilitado a .45 (isento do
        // contraste: componente inativo). `--danger*` só em Solicitações (SC-D4); o admin segue no `destructive`.
        "danger-solid":
          "border-transparent bg-danger-foreground text-card hover:brightness-[1.08] disabled:opacity-45",
        // Ação neutra sobre o cartão ou o painel (o "Voltar" dos diálogos, o "Fechar" e o "Abrir página
        // completa" do preview, o "Ver comentários anteriores"): `--accent`, que se separa do `--card` (o
        // `surface` é o próprio `--card` e some sobre o painel). Hover em `brightness(1.08)`, medido no guarda.
        accent:
          "border-transparent bg-accent text-foreground hover:brightness-[1.08]",
        link: "border-transparent text-primary underline-offset-4 hover:underline",
        // Sobre o fundo da página (ex.: "Ver o dashboard"): card, hover accent.
        surface:
          "border-transparent bg-card text-card-foreground hover:bg-accent",
        // Foco nas duas variantes de card colorido: contorno sólido de 2px na
        // tinta `on-pastel` no lugar do anel `ring/50` (invisível no pastel).
        // O `outline-solid` é obrigatório: o `outline-none` da base grava
        // `--tw-outline-style: none` e o `outline-2` usa essa variável. O
        // `ring-0!` apaga o anel da base também no `buttonVariants` cru num
        // <Link> (sem twMerge, o `.ring-3` venceria pela ordem do CSS). Prova
        // pelo estilo calculado: `e2e/inicio.spec.ts`.
        // Primário dentro de card colorido: tinta fixa, afunda ao apertar.
        "on-pastel":
          "border-transparent bg-on-pastel text-on-pastel-ink focus-visible:ring-0! focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel active:not-data-[press]:scale-[.97] [transition-property:background-color,color,scale]",
        // Secundário dentro de card colorido: fundo translúcido sobre o pastel.
        "on-pastel-secondary":
          "border-transparent bg-on-pastel-secondary text-on-pastel hover:bg-on-pastel-secondary-hover focus-visible:ring-0! focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 text-sm font-medium max-md:h-11 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-9 gap-1 px-2 text-xs font-medium max-md:h-11 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1 px-2.5 text-[0.8rem] font-medium max-md:h-11 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 px-4 text-sm font-medium has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9 text-sm font-medium max-md:size-11",
        "icon-xs":
          "size-9 text-sm font-medium max-md:size-11 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 text-sm font-medium max-md:size-11",
        "icon-lg": "size-11 text-sm font-medium",
        // 48px, Satoshi 16px/700 (Início e shell). Já acima do alvo de toque.
        // `border-0`: a borda transparente de 1px da base, com o
        // `bg-clip-padding`, deixava o fundo visível com 46px de altura e 2px
        // a mais de largura (protótipo: sem borda). O `.border-0` vem depois do
        // `.border` no CSS, então vence também sem twMerge (Link com a string crua).
        pill: "h-12 gap-2.5 border-0 px-[22px] font-heading text-base font-bold [&_svg:not([class*='size-'])]:size-[18px]",
        // CTAs do fluxo de passagem (handoff #3): 52px ("Ver resumo", "Registrar
        // correção") e 56px ("Entregar turno", "Confirmar recebimento"), Satoshi
        // 16px/700, sem a borda da base — mesma razão do `pill`.
        "pill-md":
          "h-[52px] gap-2.5 border-0 px-[22px] font-heading text-base font-bold [&_svg:not([class*='size-'])]:size-[18px]",
        "pill-lg":
          "h-14 gap-2.5 border-0 px-[22px] font-heading text-base font-bold [&_svg:not([class*='size-'])]:size-[18px]",
        // Pílula de 44px da Solicitação completa (handoff #5): "Ver todas as solicitações", os botões do
        // cancelamento inline do preview. Satoshi 14/700, padding 18, gap 8; o ícone de 16px é o da base.
        // Já é alvo de toque (44px) em qualquer tela. `border-0`, como as outras pílulas. Quem tem ícone à
        // esquerda troca o padding por `pl-3` no `className`.
        "pill-sm":
          "h-11 gap-2 border-0 px-[18px] font-heading text-sm font-bold",
        // Botões do rodapé do Dialog global (handoff #5): 48px, Satoshi 15/700, padding 20, gap 8 entre os
        // botões. O 48 está acima do alvo de toque. Sem a borda da base, como as outras pílulas.
        "pill-dialog":
          "h-12 gap-2 border-0 px-5 font-heading text-[15px] font-bold",
        // Controle redondo de 44px (botão do menu, etc.), também sem a borda.
        "icon-pill":
          "size-11 border-0 text-sm font-medium [&_svg:not([class*='size-'])]:size-[18px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      render={<PressButton />}
      {...props}
    />
  );
}

export { Button, buttonVariants };
