# UI Registry — Closery

> **Documento vivo + catálogo único de componentes.** Antes de criar **qualquer** componente,
> consulte este arquivo. Todo componente segue o `ui-tokens.md` (valores) e o `ui-rules.md`
> (construção).

---

## Regra anti-duplicação (a regra mais importante)

**Não crie componentes parecidos com os que já existem.**

1. **Existe algo igual ou parecido?** → Estenda o atual (nova `variant`, prop opcional,
   composição) e registre a mudança no "Histórico" do item.
2. **Não existe?** → Crie seguindo `ui-tokens.md` + `ui-rules.md` e documente aqui.

## Como documentar um componente (template)

```
### <Nome>
- **Status:** ✅ pronto | 🟡 a construir | ✏️ estendido
- **Local:** src/components/<...>.tsx
- **Propósito:** o que resolve.
- **Como funciona:** comportamento, variações, responsividade.
- **Usa:** primitivos/tokens que compõe.
- **Histórico:** mudanças relevantes (datadas).
```

---

## 1. Primitivos (shadcn `base-nova` / Base UI) — `src/components/ui`

Adicionados pelo CLI (`bunx shadcn add <nome>`), em kebab-case.

### Button
- **Status:** ✅ pronto (scaffold, 2026-11-20)
- **Local:** `src/components/ui/button.tsx`
- **Propósito:** toda ação clicável.
- **Como funciona:** `@base-ui/react/button` + `cva`. Pílula (`rounded-full`) em todas as variantes e
  tamanhos (C-V2, 2026-11-27). Variantes `default`, `outline`, `secondary`, `ghost`, `destructive`,
  `link`, mais `surface` (`bg-card`, hover `bg-accent`: botão sobre o fundo da página),
  `on-pastel` (`bg-on-pastel text-on-pastel-ink`, aperto pelo Motion; no `<Link>` cru, `active:not-data-[press]:scale-[.97]`: primário dentro de card
  colorido) e `on-pastel-secondary` (`bg-on-pastel-secondary`, hover `-hover`: secundário dentro de
  card colorido). Tamanhos `default`, `xs`, `sm`, `lg` (h-11), `icon`, `icon-xs`, `icon-sm`,
  `icon-lg`, `pill` (48px, `font-heading` 16px/700, `px-[22px]`, `gap-2.5`, ícone 18px), `pill-md` (52px), `pill-lg` (56px) e
  `icon-pill` (44px redondo); a escala fica com esses nomes (PF-E3: o roteiro pedia `pill-sm`/`pill-xl`, sem renomear); os quatro sem a borda transparente de 1px da base (`border-0`: com o `bg-clip-padding` ela deixava o fundo visível com 46/42px e 2px mais largo). As variantes `on-pastel` e `on-pastel-secondary` trocam o anel `ring/50` (invisível sobre os pastéis) por contorno sólido de 2px (`outline-offset-2`) na tinta `on-pastel`: `focus-visible:outline-solid` é obrigatório (o `outline-none` da base grava `--tw-outline-style: none`, e sem ele o `outline-2` não desenha nada) e `focus-visible:ring-0!` apaga o anel da base tanto no `buttonVariants` cru num `<Link>` quanto pelo `cn`. Prova pelo estilo calculado no Chromium em `e2e/inicio.spec.ts` (`expectPastelFocusRing`). Composição com `render`, não `asChild`. O tamanho do texto fica em
  cada `size` (não na base) para `buttonVariants` usado cru em `<Link>` não ter dois `font-size`.
  Padding do `pill` (protótipo): 22px nos primários `on-pastel`; 20px no `surface` ("Ver o
  dashboard"), no `default` ("Ver solicitações") e nos secundários `on-pastel-secondary`, sempre por
  `cn(buttonVariants({ variant, size: "pill" }), "px-5")` (o `cn` resolve o conflito com o
  `px-[22px]`; nunca concatene as duas classes sem ele).
- **Atenção:** todo tamanho tem h-9 / size-9 no desktop e `max-md:h-11` / `max-md:size-11` no
  celular (`lg`, `icon-lg` e `icon-pill` são 44px sempre; `pill` é 48px sempre). Teste: `button.test.ts`. Para navegação use
  `<Link className={buttonVariants()}>` (continua role link); `render={<Link />}` (com
  `nativeButton={false}`) vira role=button e só serve quando o papel de botão é o desejado.
- **Usa:** `PressButton` (Motion); tokens `primary`, `input`, `accent`, `card`, `ring`, `destructive`, `on-pastel*`.
- **Histórico:** 2026-11-20 — gerado pelo `shadcn init` (sem alteração). 2026-11-20 — P3: alvos de
  toque (h-9 desktop, 44px no celular). 2026-11-21 — Fase 2: `shadcn add dialog` sobrescreve o arquivo; restaurado com `git checkout` (F2-24). 2026-11-27 — Visual do Início (Task 4): `rounded-full` em tudo (sai o `rounded-lg` e os `rounded-[min(...)]`, e o `in-data-[slot=button-group]:rounded-lg`); variantes `surface`, `on-pastel`, `on-pastel-secondary`; tamanhos `pill` e `icon-pill`; `text-sm font-medium` saiu da base para cada `size`. 2026-11-27 — Task 16 (pixel): `pill` e `icon-pill` com `border-0` (o fundo visível era 46×(largura+2) e 42px; agora 48 e 44px, iguais ao protótipo). 2026-11-27 — Task 15 (legibilidade): `outline` com a borda `border-input` nos dois temas (era `border-border`, que no claro some no fundo da página: "Corrigir", "Sair" e afins pareciam texto solto). 2026-11-27 — Task 15 (legibilidade): `border-transparent` saiu da base para cada variante menos o `outline` (no CSS gerado `.border-transparent` vem depois de `.border-input` e, com `buttonVariants` cru num `<Link>`, apagava a borda do outline no tema claro). 2026-11-27 — Segunda rodada de correções (G1): `on-pastel` e `on-pastel-secondary` com `focus-visible:outline-solid` e `focus-visible:ring-0!` (a F1 só pedia `outline-2`, que com o `outline-none` da base resolvia para `outline-style: none`; pelo `cn`, "Agora não" e "Ver todas as passagens" ficavam sem indicador nenhum); E2E mede `outline-style: solid`, 2px, offset 2px, cor `rgb(28, 27, 25)` e nenhum anel. 2026-11-27 — Segunda rodada (G2): `destructive` com fundo `/10` → hover `/15` no claro e `/15` → hover `/20` no escuro (era `/10`→`/20` e `/20`→`/30`), junto com o `--destructive` `#b80000` / `#ff9393`: `text-destructive` passa 4,5:1 sobre o fundo do botão em repouso e no hover, sobre `background` e `card`; o `themeContrast.test.ts` lê os percentuais desta variante. 2026-11-27 — PR B (P83): `outline` e `ghost` com hover e `aria-expanded` em `bg-accent` (e `dark:hover:bg-accent/50` no `ghost`); eram `bg-muted`, igual ao card na paleta nova, e o hover sumia dentro de cartão, diálogo e Sheet. Guarda: `src/app/mutedBackground.test.ts`. 2026-11-27 — Emenda do Motion (M2): o elemento passa a ser o `PressButton` (`render`), que encolhe para 0,97 ao apertar (mola `press`) e não encolhe com movimento reduzido nem em gatilho de popup (`aria-haspopup`); a base troca `transition-all` por `transition-[color,background-color,border-color,outline-color,box-shadow,opacity,translate,scale]` (o CSS não pode transicionar o `transform` que o Motion anima), e o aperto de CSS (`translate-y-px` da base e o `scale-[.97]` do `on-pastel`) ganha `not-data-[press]`: só vale no `buttonVariants` cru num `<Link>`. 2026-11-27 — PR B (P83): hover escuro do `destructive` de `/20` para `/18` (`dark:hover:bg-destructive/18`); sobre o rodapé `accent/50` o `/20` media 4,38:1 (abaixo de 4,5:1) e o `/18` mede 4,56:1; o `themeContrast.test.ts` agora mede também o rodapé. O `/20` era do G2 do PR A, decidido pelo dono: a troca vai a ele como ciência (`architecture.md §10`, PR B, "Desvios registrados"). 2026-11-29 — Visual da passagem de turno (Task 1, D-10): tamanhos `pill-md` (52px) e `pill-lg` (56px), os CTA do resumo ("Ver resumo", "Registrar correção" e "Entregar turno", "Confirmar recebimento") — Satoshi 16/700, `px-[22px]`, `gap-2.5`, ícone 18px, `border-0`, mesma razão do `pill`. 2026-12-01 - Fechamento de Passagens (Task 25): a escala fica documentada com os nomes reais (pill 48, pill-md 52, pill-lg 56, icon-pill 44; PF-E3). 2026-12-01 — Passagem de turno refeita (Task 5): variante `danger-soft` (`border-transparent bg-danger text-danger-foreground`, hover `hover:bg-danger-hover`), para o excluir da observação e o Tentar de novo; nunca `bg-destructive/10`, que fica abaixo do AA no hover (T9). Os tokens `--danger`, `--danger-hover` e `--danger-foreground` nascem em `globals.css` (valores nos dois temas, ponte `--color-danger*`); o `themeContrast.test.ts` mede a tinta sobre o fundo em repouso e no hover, lendo as classes desta variante. 2026-12-02 — Solicitação completa refeita (Task 4, SF-E7): variantes `danger-solid` (`border-transparent bg-danger-foreground text-card hover:brightness-[1.08] disabled:opacity-45`, o "Cancelar solicitação" do diálogo e o "Apagar comentário"; 7,00 e 6,91 de contraste, 7,30 e 6,14 no hover) e `accent` (`bg-accent text-foreground hover:brightness-[1.08]`, o "Voltar" dos diálogos, o "Fechar" e o "Abrir página completa" do preview; o `surface` é o `--card` e some sobre o painel), e tamanhos `pill-sm` (44px, Satoshi 14/700, `px-[18px]`, gap 8, ícone de 16px da base) e `pill-dialog` (48px, Satoshi 15/700, `px-5`, gap 8), os dois com `border-0`; os de hoje não mudam. O `themeContrast.test.ts` lê as classes das duas variantes e o fator do filtro, e mede repouso e hover nos dois temas; o desabilitado a .45 é isento (componente inativo).

### Input
- **Status:** ✏️ estendido
- **Local:** `src/components/ui/input.tsx`
- **Propósito:** campo de texto de uma linha.
- **Como funciona:** `@base-ui/react/input`; `text-base` no celular (16px, sem zoom do iOS) e
  `md:text-sm`; estilo `aria-invalid` pronto. Altura `h-9 max-md:h-11`.
- **Usa:** tokens `input`, `ring`, `destructive`, `muted-foreground`.
- **Histórico:** 2026-11-20 — `shadcn add`; altura sobe de h-8 para `h-9 max-md:h-11` (P3). 2026-12-01 — Passagem de turno refeita (Task 6, PD-E12): props `variant` (default ou surface) e `tone` (accent, card ou on-pastel; só com surface, erro de tipo sem ele). O surface tem 44px e 16px em toda largura (sem `max-md:h-11` nem `md:text-sm`), raio 16, sem borda, fundo pelo tom (accent sobre cartão, card dentro de bloco accent ou danger, on-pastel no cartão amarelo) e foco por anel de 2px na tinta (`focus-visible:ring-2` com `ring-foreground` ou `ring-on-pastel`), sem outline-offset. As classes dos tons moram em `ui/surface-field.ts`, compartilhadas com o Textarea; `data-variant` e `data-tone` marcam o campo. O padrão não muda. 2026-12-02 — Solicitação completa refeita (C5, legibilidade): tom `on-danger` para o campo dentro do bloco `danger` (o mesmo `card` do card, mais `dark:border dark:border-danger-foreground/60`): no escuro `--card` e `--danger` têm a mesma luminância (1,01:1) e o campo sumia no bloco; a borda composta fica em 3,5:1 (guarda em `themeContrast.test.ts`). O `card` passa a valer só dentro de bloco `accent`.

### Label
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/label.tsx`
- **Propósito:** rótulo de campo (`<label>` simples).
- **Como funciona:** HTML puro; use `htmlFor` casando com o `id` do campo. Dentro de formulário,
  prefira `FieldLabel`.
- **Usa:** tokens de texto.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração.

### Field (FieldGroup, FieldLabel, FieldDescription, FieldError…)
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/field.tsx`
- **Propósito:** estrutura de formulário acessível: rótulo, campo, ajuda e erro.
- **Como funciona:** HTML puro; **não** liga `id`/`aria-*` sozinho — passe `htmlFor`/`id`,
  `aria-invalid` no `Input` e `aria-describedby` apontando para o `FieldError`. `Field
  data-invalid` pinta o rótulo de `destructive`. `FieldError` renderiza `role="alert"` e retorna
  `null` se vazio.
- **Usa:** `Label`, `Separator`; tokens `destructive`, `muted-foreground`, `accent`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-11-27 — PR B (P83): o hover do `FieldLabel` que envolve um campo em `bg-accent/50` (era `bg-muted/50`, igual ao card).

### InputGroup
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/input-group.tsx` (traz `textarea.tsx`)
- **Propósito:** campo com adornos (ícone, texto, botão) dentro da mesma borda.
- **Como funciona:** `InputGroup`, `InputGroupAddon`, `InputGroupButton`, `InputGroupText`,
  `InputGroupInput`, `InputGroupTextarea`. O `InputGroupButton` sobrescreve a altura do `Button`,
  mas o `max-md:` do P3 sobrevive: no celular o botão pode ficar mais alto que o campo.
- **Usa:** `Button`, `Input`, `Textarea`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração.

### Textarea
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/textarea.tsx`
- **Propósito:** campo de texto de várias linhas (veio como dependência do `InputGroup`).
- **Como funciona:** `<textarea>` estilizado igual ao `Input`.
- **Usa:** tokens `input`, `ring`, `destructive`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-12-01 — Passagem de turno refeita (Task 6, PD-E12): props `variant` (default ou surface) e `tone` (accent, card ou on-pastel), como no Input. O surface tem raio 20, padding 14/16, 16px com linha de 24 em toda largura, alça `resize-y` e a altura de `rows` (sem `field-sizing-content`, que a faria crescer com o texto); o mínimo de cada uso (120, 96 ou 84) vai no `className`. Foco por anel de 2px na tinta, sem outline-offset. O padrão (autocrescente, `min-h-16`, `md:text-sm`) não muda; teste novo em `textarea.test.tsx`. 2026-12-02 — Solicitação completa refeita (C5, legibilidade): tom `on-danger`, como no Input (o `card` com a borda `danger-foreground/60` só no escuro), para o motivo do cancelamento inline do preview.

### Card
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/card.tsx`
- **Propósito:** superfície que agrupa um bloco de conteúdo.
- **Como funciona:** `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`,
  `CardContent`, `CardFooter`; HTML puro. `Card` aceita `variant="default" | "feature" | "panel"` (escreve
  `data-variant`). `feature` = raio 32px, padding 32px (22px abaixo de 860px, via `--card-spacing`),
  `gap-0`, sem `ring`, sem borda e sem sombra; o fundo vem do `className` (`bg-highlight`, etc.).
  Num `feature` o conteúdo vai direto nos filhos: `CardHeader`/`CardContent` somariam o `px` deles.
- **Usa:** tokens `card`, `card-foreground`, `border`, `accent`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-11-27 — Visual do Início (Task 4): variante `feature`; o `default` não mudou. 2026-11-27 — PR B (P83): `CardFooter` com `bg-accent/50` (era `bg-muted/50`: o rodapé não se separava do corpo). 2026-12-02 — Solicitação completa refeita (Task 3, SF-E5): variante `panel` (`data-variant="panel"`: raio 30px, padding 26px e 20px abaixo de 860px pelo `--card-spacing`, gap 14px, fundo `card`, sem anel, borda nem sombra), para os cartões da página `/solicitacoes/[id]`; `default` e `feature` não mudam.

### Separator
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/separator.tsx`
- **Propósito:** linha divisória horizontal ou vertical.
- **Como funciona:** `@base-ui/react/separator`; prop `orientation`.
- **Usa:** token `border`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração.

### Sidebar
- **Status:** ✏️ estendido
- **Local:** `src/components/ui/sidebar.tsx` (traz `src/hooks/use-mobile.ts`)
- **Propósito:** navegação lateral do app; vira gaveta (`Sheet`) no celular.
- **Como funciona:** `SidebarProvider` > `Sidebar` > `SidebarHeader`/`SidebarContent`/
  `SidebarFooter`, com `SidebarInset` ao lado e `SidebarTrigger` (Ctrl/Cmd+B). `SidebarMenuButton`
  aceita `isActive` e `render={<Link />}`; `useSidebar().setOpenMobile(false)` fecha a gaveta
  após navegar. Breakpoint do celular: 860px (igual ao `md`, Task 1 do visual novo); largura 17,5rem (280px), sem borda no desktop; a gaveta do celular tem a sombra `data-[side=left]:shadow-drawer` (token, `20px 0 60px`), o scrim `bg-scrim` (token, preto a 45%, sem blur) e entra pelo Motion (`SheetContent motionKind="drawer"`: da borda, −105%, opaca, pela mola `panel`; sai em 0,18 s com fade; com movimento reduzido, só um fade curto). O primeiro render é sempre desktop: `useIsMobile` lê a mídia por `useSyncExternalStore` com o snapshot de servidor `false`, então a hidratação e o primeiro render concordam e a troca para o celular vem depois, sem mudar o contexto que um `Suspense` desidratado lê (P125). Exige `TooltipProvider` acima. Ler `cookies()` para
  `defaultOpen` exigiria `Suspense`; use `defaultOpen` fixo.
- **Usa:** `Button`, `Input`, `Separator`, `Sheet`, `Skeleton`, `Tooltip`; tokens `sidebar-*`.
- **Histórico:** 2026-11-20 — `shadcn add`; `SidebarMenuButton` default sobe de h-8 para
  `h-9 max-md:h-11` (P3); textos acessíveis em pt-BR ("Alternar menu", gaveta "Menu").
  2026-11-27 — visual novo (Task 9): `SIDEBAR_WIDTH` e `SIDEBAR_WIDTH_MOBILE` 17.5rem; some a borda lateral do desktop; o `SheetContent` da gaveta ganha largura pelo token (a `w-3/4` do Sheet perdia para a classe sem variante), `border-r-0`, sombra, curva e deslize de −105% sem fade; `overlayClassName` troca o scrim. O visual dos itens (pílula de 48px) vem por `className` no `AppSidebar`; o `default` de `SidebarMenuButton` não mudou. 2026-11-27 — Emenda do Motion (M2): a gaveta perde `duration-[350ms]`, a curva, o `motion-reduce` e os `data-starting-style`/`data-ending-style` e passa a `motionKind="drawer"`; a saída ganhou fade (o Base UI só espera a saída pela opacidade). Prova da saída: `e2e/motion.spec.ts`. 2026-12-01 — P125: o `isMobile` saiu do valor do contexto (o `useSidebar()` o lê pelo `useIsMobile`, agora com `useSyncExternalStore` e snapshot de servidor `false`) e o `toggleSidebar` lê a largura na hora do clique; o shell hidrata limpo abaixo de 860px. 2026-12-01 - Fechamento de Passagens (Task 25): a frase do primeiro render cita o snapshot de servidor do useSyncExternalStore (P125).

### Sheet
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/sheet.tsx`
- **Propósito:** painel que desliza da borda (gaveta de navegação no celular, painéis laterais).
- **Como funciona:** `@base-ui/react/dialog`; `side` = `top|right|bottom|left`; `SheetHeader`,
  `SheetTitle`, `SheetDescription`, `SheetFooter`, `SheetClose`. O botão de fechar usa
  `Button size="icon-sm"` (44px no celular). Véu e painel são `m.div` pelo `render` do Base UI (função com `state.open`): o painel chega de 40px (`motionKind="sheet"`, o padrão) ou da borda, −105%, opaco (`"drawer"`), pela mola `panel`, com fade de 0,15 s; sai em 0,18 s com fade (é pela opacidade que o Base UI espera antes de desmontar); o véu entra e sai em fade. Com movimento reduzido, só um fade de 0,1 s. Presets: `sheetMotion` e `overlayMotion` (`src/lib/motion.ts`).
- **Usa:** `Button`, `motion/react-m`, `sheetMotion`, `overlayMotion`, `usePrefersReducedMotion`; tokens `background`, `border`.
- **Histórico:** 2026-11-20 — `shadcn add`; o `sr-only` do botão de fechar passa a "Fechar". 2026-11-27 — visual novo (Task 9): `SheetContent` aceita `overlayClassName` (o padrão `bg-black/10` + blur continua para os outros Sheets); só a gaveta do menu usa. 2026-11-27 — Emenda do Motion (M2): entrada e saída pelo Motion; saem `transition duration-200 ease-in-out` e os `data-starting-style`/`data-ending-style` (do painel e do véu); prop nova `motionKind`.

### Tooltip
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/tooltip.tsx`
- **Propósito:** rótulo curto de controle só com ícone (regra do `AGENTS.md`).
- **Como funciona:** `@base-ui/react/tooltip`; `TooltipProvider` uma vez no layout raiz
  (sem ele o Base UI lança erro); `TooltipTrigger render={<Button … />}`. A entrada é do Motion (`m.div` pelo `render`, com o `state.side`): sai do gatilho (4px) crescendo de 0,96, em 0,2 s; com movimento reduzido, só um fade de 0,1 s; fecha na hora (preset `tooltipMotion`).
- **Usa:** `motion/react-m`, `tooltipMotion`, `usePrefersReducedMotion`; tokens `foreground`, `background`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-11-27 — Emenda do Motion (M2): a entrada passa ao Motion; saem as classes do tw-animate-css (`animate-in`, `fade-in-0`, `zoom-in-95`, `slide-in-from-*`, `animate-out`), e a saída (antes um fade de CSS) é imediata.

### Sonner (Toaster)
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/sonner.tsx`
- **Propósito:** toasts de confirmação ("Passkey criada.").
- **Como funciona:** um `<Toaster />` no layout raiz; dispare com `toast.success(...)` de
  `sonner`. Lê o tema via `useTheme` (`src/lib/useTheme.ts`).
- **Usa:** tokens `primary`, `primary-foreground`, `danger`, `danger-foreground`, `shadow-toast` (a pílula; ver o Histórico de 2026-12-01); `useTheme`.
- **Histórico:** 2026-11-20 — `shadcn add` (traz `sonner` e `next-themes`). 2026-11-27 — visual novo (Tarefa 3): agora existe `ThemeProvider` no layout raiz e o toast segue o tema do app (escuro padrão), não mais "system". 2026-11-27 — fix(tema): o tema vem do `useTheme` próprio (sem `next-themes`). 2026-12-01 — Passagem de turno refeita (Task 7, PD-E5): toast em pílula para o app inteiro: 48px de altura mínima, `--primary`/`--primary-foreground`, padding `0 20px 0 14px`, gap 10, Satoshi 700 15, `--shadow-toast`, centrado na janela embaixo (`position="bottom-center"`), a `var(--toast-offset, 24px)` da borda (a barra fixa grava 96px, `ToastOffsetMarker`), 2600ms sem ação; sucesso com o círculo de 24 e o check de 13; erro em `--danger`/`--danger-foreground` com `CircleAlert`; região `aria-label` "Notificações". Entrada, saída e arrasto continuam os do sonner (`prefers-reduced-motion` já desliga as transições no CSS dele). As telas do admin e das solicitações passam a ver o toast novo: a legibilidade mede as duas, e os pares de Passagens e do Início rodam de novo no passe de pixel. Desvio declarado: pelo CSS do sonner, não por Motion. 2026-12-02 — Solicitação refeita (Task 6): a lista declara `z-100!` (o sonner já trazia 999999999; agora é explícito e testado) para ficar acima do véu e do painel do Dialog global (`z-50`), que preso embaixo a 12px cobriria o toast a 24px do fundo.

### showUndoToast
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/ui/toast-undo.tsx` (`"use client"`)
- **Propósito:** o toast com "Desfazer" (hoje, "Observação excluída." da Passagem de turno; a F e a G reusam).
- **Como funciona:** `showUndoToast({ message, onUndo, undoLabel? = "Desfazer" })` devolve o id do toast. Mostra um `toast.success` de 7000ms (`UNDO_TOAST_DURATION`) com um botão nosso no `action` (underline, Satoshi 14/700, 36px e 44px abaixo de 860, foco por contorno interno). Clicar chama `onUndo` uma vez e fecha o toast. O sonner pausa o relógio no hover; no foco do botão o toast é reemitido com o mesmo `id` e `duration: Infinity` (nunca expira com o foco nele, WCAG 2.2.1) e no blur volta aos 7000. Um blur tardio (depois do clique, de `toast.dismiss` por fora ou do fim do tempo) não recria o toast (`settled` e `toast.getToasts()`).
- **Usa:** `toast` do `sonner`, `Toaster` (`ui/sonner.tsx`), tokens `primary-foreground`, `primary`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 7, T13/PD-E5). 2026-12-01: o clique em Desfazer fecha o toast mesmo se onUndo lançar (try/finally) 2026-12-01 — o botão Desfazer ganha -my-2 para o toast ficar com min-h-12 (48px) sem perder o alvo de toque (36px, 44px abaixo de 860); o PD-E4 e o PD-E5 estão no registro de decisões do architecture.md.

### Avatar
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/avatar.tsx`
- **Propósito:** foto ou iniciais de uma pessoa.
- **Como funciona:** `Avatar`, `AvatarImage`, `AvatarFallback`, `AvatarGroup`, `AvatarBadge`;
  `size` = `default|sm|lg`.
- **Usa:** `@base-ui/react/avatar`; tokens `accent`, `muted-foreground`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-11-27 — PR B (P83): fundo do `AvatarFallback` e do `AvatarGroupCount` em `bg-accent` (era `bg-muted`, igual ao card; primitivo sem uso hoje).

### DropdownMenu
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/dropdown-menu.tsx`
- **Propósito:** menu de ações de um botão.
- **Como funciona:** `@base-ui/react/menu`. `DropdownMenuLabel` precisa estar dentro de
  `DropdownMenuGroup`. `DropdownMenuItem` aceita `render={<Link />}` direto (não é nativo).
- **Usa:** tokens `popover`, `accent`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração.

### Skeleton
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/skeleton.tsx`
- **Propósito:** estado de carregamento (fallback de `Suspense`).
- **Como funciona:** `div` pulsante com `bg-accent` (o `muted` é igual ao card na paleta nova); dê o tamanho por `className`, e troque o fundo por `className` quando o esqueleto estiver sobre outro fundo (o Início usa `bg-card`).
- **Usa:** token `accent`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-11-27 — Task 15 (legibilidade): fundo `bg-accent` (era `bg-muted`, igual ao card na paleta nova: o esqueleto sumia dentro dos cards e do Sheet do detalhe); quem precisa de outro fundo troca pelo `className` (o Início usa `bg-card`). Teste novo.

### Alert
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/alert.tsx`
- **Propósito:** aviso em linha dentro da tela (erro de formulário, informação).
- **Como funciona:** `Alert`, `AlertTitle`, `AlertDescription`, `AlertAction`; variantes
  `default` e `destructive` apenas. Status `success`/`warning`/`info` pedem classes com os tokens
  novos, sempre com ícone + texto.
- **Usa:** tokens `card`, `destructive`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração.

### Badge
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/ui/badge.tsx`
- **Propósito:** etiqueta curta de estado ou papel.
- **Como funciona:** pílula (`rounded-full`, `whitespace-nowrap`). Variantes `default`, `secondary`,
  `destructive`, `outline`, `ghost`, `link`, mais `warning`, `info`, `success` (tokens de estado),
  `neutral` (`bg-accent text-foreground`). `size`: `default` (h-5, `font-medium`) e `md` (h-6, `px-2.5`,
  `font-semibold`, `border-0` e `leading-[normal]`: sem a borda de 1px da base e com a altura de linha da fonte, como no protótipo; quem passa outro `text-*` no `className` repete o `leading-[normal]` depois dele, porque o twMerge descarta o `leading` que vem antes de um `text-*`). `lg` (h-[26px], `px-[11px]`, `gap-1.5`, 12,5px/600, ícone de 13px, `border-0` e `leading-[normal]`). `text-xs`, `gap-1` e o ícone de 12px moram em `default` e `md`, não na base. Aceita `render`.
- **Usa:** tokens `primary`, `secondary`, `destructive`, `warning`, `info`, `success`, `accent`.
- **Histórico:** 2026-11-20 — `shadcn add`, sem alteração. 2026-11-27 — Visual do Início (Task 4): `rounded-full` (era `rounded-4xl`), `whitespace-nowrap` já existia; variantes e `size="md"` novos. 2026-11-27 — Task 16 (pixel): `md` com `border-0` (era 2px mais largo) e `leading-[normal]` (o texto ficava até 0,8px acima do centro do protótipo). 2026-11-27 — Pack de correção do Início (Task 18, spec §6.4.1): saem as variantes `pastel-pending` e `pastel-confirmed` e os tokens delas (o cartão de turno passou a usar blocos de largura inteira). 2026-11-27 — PR B (P83): `outline` (`[a]:hover:`) e `ghost` (hover e `dark:hover:`) em `bg-accent`, com a mesma opacidade (eram `bg-muted`, igual ao card). 2026-11-28 - Visual de Passagens (Task 3): `size="lg"` (h-7, 26px) para os selos da linha do histórico; `md` continua 24px. 2026-12-01 - Fechamento de Passagens (Task 6): `size="lg"` com 26px, padding 0 11px, 12,5px/600, gap 6 e ícone de 13px (era h-7, 28px); a base perde `text-xs`, `gap-1` e `[&>svg]:size-3!`, que passam a `default` e `md` sem mudar o que desenham. 2026-12-01 — Passagem de turno refeita (Task 5, PD-E11): `size` sm (22px, `px-[9px]`, `gap-[5px]`, 11,5px/600, ícone de 11px: o selo Era X) e xl (28px, `px-3`, `gap-1.5`, 13px/600, ícone de 14px: o selo Corrigida), os dois com `border-0` e `leading-[normal]` depois do `text-*`; a escala fica default 20 · sm 22 · md 24 · lg 26 · xl 28. Variante `on-pastel` (`bg-on-pastel-secondary text-on-pastel`, igual nos dois temas, sobre o cartão na cor do setor); o par é medido nos pastéis pelo `themeContrast.test.ts`. 2026-12-02 — Solicitação completa refeita (Task 3, SF-E6): `size="2xl"` (30px, `pl-[10px] pr-[13px]`, `gap-[7px]`, Geist 13,5/600, ícone de 15px, `border-0`, `leading-[normal]` depois do `text-*`) para o selo de status da página; a escala fica default 20 · sm 22 · md 24 · lg 26 · xl 28 · 2xl 30.

### Segmented

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/ui/segmented.tsx`
- **Propósito:** controle segmentado compartilhado, extraído do `SectorPicker` sem mudar comportamento.
- **Como funciona:** `RadioGroup`/`Radio` da Base UI com `aria-label`, trilho rolável com scrollbar
  escondida, thumb do Motion (`MOTION_SPRING.thumb`) e centralização da opção marcada por `scrollTo`.
  `layout="equal"` (padrão) divide o trilho em `100%/N`, como no Início; `layout="fit"` (Task 8; refeito em 2026-12-01) mede
  o segmento marcado com `getBoundingClientRect` contra o trilho (`data-slot="segmented-track"`) num `useLayoutEffect`, antes da pintura; a troca de valor anima por FLIP (`x` e `scaleX`, mola `thumb`, `originX: 0`, partindo do visual atual mesmo no meio do voo) e a primeira medida, o `document.fonts.ready`, o resize e o movimento reduzido pulam sem animar; antes da medida o thumb fica `opacity-0` e o rótulo marcado usa `foreground` (a tinta do thumb some no escuro); `data-layout` expõe o modo. `onValueChange` recebe só o id (a Base UI passa detalhes de evento que
  a wrapper descarta). `data-slot="sector-picker-thumb"` mantém os testes e o pixel do Início.
- **Usa:** tokens `seg`, `thumb`, `shadow-thumb`, `ring`, `foreground`, `thumb-foreground` e `sector-*`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 6): extração do `SectorPicker`, que passa a só
  determinar opções, valor otimista e Server Action. 2026-11-28 - Task 8: `layout="fit"` com thumb
  medido por `offsetLeft`/`offsetWidth`, remedido em `document.fonts.ready`, resize e troca; o Início
  continua `equal`. 2026-12-01 - Fechamento de Passagens (Task 8): o `fit` mede antes da pintura contra o trilho e anima por `transform` (PF-E1; PA-07, PA-08), sem `transition-[left,width]` nem `duration-[400ms]`/`cubic-bezier` em classe; a troca de cor do rótulo usa `MOTION_DURATION.base` (0,2 s) por `style` no lugar de `duration-[250ms]`, também no `equal`; o trilho ganha `data-slot="segmented-track"`. Guarda novo em `motionUsage.test.ts`. 2026-12-01 - Fechamento (Task 13): props aditivas size ('md' padrão: trilho 48 e alvo max-md:h-11; 'sm': trilho 44 e alvo -my-1 h-11), itemClassName (corpo, peso, padding; mesclado por último) e focusRing ('item' padrão: ring-inset; 'pill': anel só na pílula pelo after: do PR #16). A largura vem por className. O Início e o layout equal não mudam. 2026-12-01 - Solicitações refeita (Task 5): `mode="link"` (padrão `"radio"`, sem mudança): `nav` com `aria-label`, um `Link` por opção (`href` obrigatório, a opção sem href lança no render) com `aria-current="page"` só na atual e sem `radiogroup`; o thumb, o `fit` e o scroll leem o marcado por `[aria-current="page"]`; o clique simples cancela a navegação e chama `onValueChange(id)` só se o id mudou, com Ctrl, Meta, Shift, Alt ou botão do meio o `Link` segue sozinho, e `disabled` cancela todo clique (`aria-disabled`, `tabIndex` -1). `icon` por opção nos dois modos (16px, `strokeWidth` 2,2, `aria-hidden`, antes do rótulo, `gap` do item). O seletor de visão de Solicitações é `mode="link"` com `className="w-[390px]"` e `itemClassName="gap-2 text-[14px]"`. Passagens e Início não mudam. 2026-12-02 — Solicitações refeita (revisão final): nota, sem correção: em modo link, `disabled` cancela o clique simples mas não o botão do meio (`auxclick`), e o `aria-disabled` fica no `nav`; nenhuma tela usa `disabled` em modo link (P131). 2026-12-02 — Restyle do MVP de Itens (M4): sem mudança no componente; o "Tipo" do `ItemForm` o usa em `radio` com `icon` por opção (`Sigma`, `Package`) e `className="h-13 w-full bg-accent"` (trilho de 52 no `accent`: o `seg` é a cor do próprio painel do modal escuro e some) mais `itemClassName="max-md:my-0"` (o item de 44 já preenche o trilho por dentro: sem a margem negativa do `md`). 2026-12-03 — Restyle do MVP da Equipe (N1): o "Papel" dos modais da Equipe (`RoleSectorFields`) usa `mode="radio"` com `className="h-13 w-full bg-accent"` e `itemClassName="max-md:my-0"`, como o "Tipo" do item; sem mudança no componente.

### Toggle / ToggleGroup
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/ui/toggle.tsx`, `src/components/ui/toggle-group.tsx`
- **Propósito:** controle segmentado para um conjunto pequeno e fechado de respostas. Hoje **sem consumidor nas telas**: o papel (Equipe) e o tipo do item passaram ao `Segmented` em `mode="radio"`; o primitivo fica, coberto só pelo `touchTargets.test.tsx`, para uma tela futura que precise de seleção desmarcável.
- **Como funciona:** `@base-ui/react/toggle-group`; `ToggleGroup` (`variant`, `size`, `spacing`) + `ToggleGroupItem`; o item marcado tem `aria-pressed="true"`. No uso do projeto: `variant="outline"`, `size="lg"`. Clicar no item já marcado **desmarca** (lista vazia em `onValueChange`): quem precisa de "nunca vazio" usa o `Segmented` em `mode="radio"` (o `ChoiceGroup` saiu com a Equipe).
- **Atenção:** todo tamanho tem `h-9` / `min-w-9` no desktop e `max-md:h-11` / `max-md:min-w-11` no celular. Teste: `touchTargets.test.tsx`.
- **Usa:** tokens `primary` / `primary-foreground` (marcado), `accent` (hover), `input`, `ring`. Consumidores: nenhum fora do `touchTargets.test.tsx`.
- **Histórico:** 2026-11-21 — `shadcn add toggle-group` (traz `toggle`); alturas `h-8`/`h-7` viram `h-9 max-md:h-11` (P3). 2026-11-27 — Task 15 (legibilidade): marcado (`aria-pressed`) com `bg-primary text-primary-foreground` e hover `bg-accent` (eram `bg-muted`, igual ao card na paleta nova: no formulário a opção escolhida não se distinguia). 2026-12-03 — Restyle do MVP da Equipe (N1): o "Papel" do convite e da pessoa, o último uso, passa ao `Segmented`; o primitivo fica sem consumidor, sem mudança de código.

### NativeSelect
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/ui/native-select.tsx`
- **Propósito:** escolha de um conjunto conhecido com o seletor do próprio aparelho.
- **Como funciona:** `<select>` nativo num wrapper com ícone (`NativeSelect`, `NativeSelectOption`, `NativeSelectOptGroup`). `className` vai para o wrapper; as demais props (`id`, `value`, `onChange`, `aria-*`) vão para o `<select>`. Texto `text-base md:text-sm` (16px no celular, sem zoom do iOS); altura `h-9 max-md:h-11`. Props opcionais: `variant="surface"` (o campo de fundo cheio do modal dos cadastros, a mesma voz do `Input variant="surface"`: 44px e 16px em toda largura, raio 16, sem borda, fundo `accent`, foco em anel de 2px `foreground`, chevron a 16px da borda; o padrão `default` não muda) e `selectClassName` (soma-se às classes do `<select>`, que o `className` não alcança: a altura de 52 e o anel de erro de `DIALOG_INPUT_CLASS`).
- **Usa:** tokens `input`, `ring`, `destructive`.
- **Histórico:** 2026-11-21 — `shadcn add native-select`; altura `h-8` vira `h-9 max-md:h-11` e o texto ganha `text-base` (P3); removido o `data-[size=sm]:h-7` (venceria o `max-md:` por especificidade). 2026-12-02 — Restyle do MVP de Itens (M4): props aditivas `variant="surface"` e `selectClassName` para a "Unidade" do modal de item; o select padrão (Solicitações, Equipe) fica como era.

### Select

- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/ui/select.tsx`
- **Propósito:** escolha de um valor em popover nos filtros de `/passagens` (PA-D3/T6) e, vestido de campo pelo `SelectField picker="popup"`, a Unidade e o Setor da Configuração.
- **Como funciona:** wrapper de `@base-ui/react/select` (`Root`/`Trigger`/`Portal`/`Positioner`/
  `Popup`/`List`/`Item`/`ItemIndicator`), com semântica de listbox. `value` é controlado pela URL;
  `onValueChange` recebe **só** o valor (a wrapper descarta os detalhes de evento da Base UI).
  Gatilho pílula de 44px (`h-11`), `bg-card`, foco `focus-visible:outline-solid`; painel `bg-menu`
  com `--shadow-menu`, raio 22, padding 6; opções mínimas de 42px, raio 14, hover `bg-accent` e
  `Check` na selecionada. Gatilho com a largura do conteúdo (teto de 320, padding 0 14px 0 16px, gap 8) e chevron de 14px que gira 180° com o popup aberto (Motion, ramo reduzido troca na hora). `Positioner` `side="bottom" align="start" alignItemWithTrigger={false} sideOffset={8}`: o popup fica 52px abaixo do topo do gatilho e não o cobre. `popupMinWidth` é a largura mínima do conteúdo (220; 320 no Item) e o popup soma o padding (232 e 332). Opções de 42px com 1px entre elas, `Check` reservado em todas (`ItemIndicator keepMounted`, `opacity-0` nas não marcadas) e a marcada em 600. Entrada e saída do popup por `m` com `popupMotion` (escala e opacidade; a saída é pela opacidade). `PILL_EYEBROW_OPACITY` (0,7) é a opacidade do rótulo mono. O painel e a opção são partes exportadas: `SelectPopup` (`{ open, children, sideOffset = 8, width = 220 | "anchor", align = "start", className }`: portal, posicionador, popup e lista com `bg-menu`/`shadow-menu`, raio 22 e o `popupMotion`; `width` numérico é a do conteúdo e o painel soma 6+6, `"anchor"` usa a do gatilho) e `SelectItem` (`{ value, disabled, className, children }`: 42px, `Check` reservado, `className` vence a base; `children` é o que vem depois do `Check`). O `Select` é montado por elas; o campo de turno de Passagens as usa com o gatilho dele (Task 10).

  Props opcionais de campo de formulário (todas sem efeito quando ausentes, então os filtros de Passagens e o Item ficam como eram): `id` (o `htmlFor` do rótulo visível: clicar nele abre a lista), `disabled` (não abre, sai do foco, `data-disabled:opacity-60`), `ariaInvalid` e `ariaDescribedBy` (o erro e a descrição do campo no gatilho), `popupWidth="anchor"` (o popup com a largura do gatilho, em vez de `popupMinWidth`) e `itemClassName` (somada à de cada opção; o campo leva a opção a 44px no celular). O desenho do campo (52px, `accent`, raio 16) vem do `className` de quem monta.
- **Usa:** tokens `card`, `foreground`, `accent`, `menu`, `shadow-menu`, `ring`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 4): primitivo novo sobre Base UI `Select`. 2026-11-28 - Task 9: prop `eyebrow` para o rótulo mono dentro do gatilho, usada pelo `FilterPill`. 2026-12-01 - Fechamento de Passagens (Task 7): posição e larguras do handoff (52px abaixo do gatilho, 232/332), opção com Check reservado, chevron e popup com Motion; a prop `minWidth` vira `popupMinWidth` (do conteúdo do popup) e o gatilho deixa de ter largura mínima. 2026-12-01 — passagem de turno refeita (Task 4): `SelectPopup` e `SelectItem` saem de dentro do `Select` e passam a ser exportados, sem mudar o que o `Select` desenha nem a API dele (`select.test.tsx` verde sem mudança de asserção); os pares de Passagens rodam de novo no passe de pixel. 2026-12-03 — `fix/onboarding-selects`: props aditivas `id`, `disabled`, `ariaInvalid`, `ariaDescribedBy`, `popupWidth="anchor"` e `itemClassName` para servir de campo de formulário (Unidade e Setor da Configuração); sem elas o gatilho, o popup e as opções são os de antes (os testes de `select.test.tsx` seguem sem mudança de asserção). O gatilho ganhou `outline-none` e o estado `data-disabled` (inerte nos filtros, que não passam `disabled`).

### Dialog
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/ui/dialog.tsx`
- **Propósito:** diálogo modal (editar um registro, confirmar uma ação sem volta fácil).
- **Como funciona:** `@base-ui/react/dialog`; `Dialog`, `DialogTrigger`, `DialogContent` (a casca global, SF-E15: painel `bg-card` de raio 32, padding 24, gap 18, `shadow-dialog` e `ring-1 ring-foreground/10`; 480 centrado de 860 (`md:`) em diante e, abaixo, preso a 12px das bordas embaixo com `max-h-[calc(100dvh-24px)]`, `overflow-y-auto` e coluna `minmax(0,1fr)`; o véu é o `bg-scrim` sem desfoque, animado pelo `overlayMotion`, e o painel pelo `dialogMotion` (sobe 8px com fade; só fade com movimento reduzido), ambos por `m` com o ramo reduzido; o X é um `Button ghost icon-sm` com `aria-label` "Fechar" e tooltip "Fechar", 44px no celular, e o cabeçalho reserva o espaço dele; `showCloseButton={false}` o remove), `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter` (sem faixa: botões à direita, gap 8, quebram se não couberem; os botões são `pill-dialog` de 48; `showCloseButton` acrescenta um "Fechar" `accent` `pill-dialog`), `DialogClose`. Gatilho por `render`: `<DialogTrigger render={<Button … />}>`. Foco entra no diálogo e volta ao gatilho; `Esc` fecha. Funciona no jsdom sem polyfill. **`size="lg"`** (o editor de avatar da Conta; o padrão é `"default"`, e o painel leva `data-size`): sem padding nem gap, em coluna, `bg-background`, sem rolagem própria (o corpo rola), raio 34; de 860 em diante 960 de largura por 680 de altura (`min(960px, 100% - 48px)` por `min(680px, 100dvh - 48px)`), centrado; abaixo, a tela inteira (`inset-0`, `h-dvh`, sem raio). Só tamanho e forma: o véu, o movimento, o foco e o Esc são os da casca. **`DialogCloseButton`** é o X sozinho (`Button` `ghost` `icon-sm`, nome e tooltip "Fechar", ícone escondido), com as props do `Button` (`variant`, `size`, `disabled`, `className`): o `DialogContent` o põe no canto, e quem usa `showCloseButton={false}` o monta onde quiser (no cabeçalho do `lg`, em `surface` `icon-pill`).
- **Usa:** `Button`, `Tooltip`, `dialogMotion`, `overlayMotion`, `usePrefersReducedMotion`; tokens `card`, `scrim`, `shadow-dialog`, `muted-foreground`.
- **Histórico:** 2026-11-21 — `shadcn add dialog`; os dois "Close" viram "Fechar" (P12). O CLI sobrescreve `button.tsx` (pergunta mesmo com `--yes`): rode com `--overwrite` e depois `git checkout -- src/components/ui/button.tsx` (F2-24). 2026-11-27 — PR B (P83): `DialogFooter` com `bg-accent/50` (era `bg-muted/50`; o `popover` tem o valor do card e o rodapé não se separava). 2026-12-02 — Solicitação refeita (Task 6, SF-E15): a casca global para todo diálogo do app (raio 32, 480 centrado, preso embaixo no celular com altura máxima e rolagem, `shadow-dialog` e o anel de 1px), véu `bg-scrim` sem desfoque e movimento pelo Motion (`dialogMotion`, `overlayMotion`; saem as classes `animate-in`), título Satoshi 900 de 26 e descrição de 15, o X com `aria-label` e tooltip "Fechar" (fecha a P47) e o rodapé sem a faixa `bg-accent/50` (o teste da P83 vira "rodapé sem faixa" e o guarda de contraste do rodapé sai). As exportações e o `showCloseButton` seguem; os consumidores ajustam na Task 7. Os pares de Passagens, Passagem de turno, Início e Solicitações e a legibilidade do admin rodam de novo no passe de pixel. 2026-12-03 — Conta (avatar em diálogo): a variante `size="lg"` e o `DialogCloseButton` (o X do `DialogContent` sai para um componente exportado, com o mesmo desenho e as props do `Button`); sem mudança no `default`, que o `dialog.test.tsx` segue provando.

### Table (TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption…)
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/ui/table.tsx`
- **Propósito:** a primeira tabela do projeto: a visão Tabela das solicitações (dado que se compara em colunas).
- **Como funciona:** adicionado pelo CLI (`bunx shadcn@latest add table --yes`); o contêiner `data-slot="table-container"` tem `overflow-x-auto`, então a tabela rola na horizontal sozinha e a página nunca rola. Ajustes depois do CLI: sem `"use client"` (é server-safe) e formatação do Biome. Quem usa põe `text-right tabular-nums` nas colunas numéricas e `TableCaption className="sr-only"` com o nome da tabela.
- **Usa:** tokens `border`, `accent`, `foreground`.
- **Histórico:** 2026-11-24 — `shadcn add table` na Fase 4 (Tarefa 11). 2026-11-27 — PR B (P83): rodapé, hover e linha aberta (`has-aria-expanded`) em `bg-accent/50` e linha selecionada em `bg-accent` (eram `bg-muted`, igual ao card).

### Chart (ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent)
- **Status:** ✅ pronto (2026-11-25); sem consumidor nas telas desde 2026-12-03 (P147)
- **Local:** `src/components/ui/chart.tsx` (`"use client"`)
- **Propósito:** o primitivo de gráfico do shadcn sobre o recharts 3.8.0. Nenhuma tela o usa hoje (a evolução do estoque era a única, e virou barras em HTML e CSS em 2026-12-03); o arquivo, o teste e a dependência ficam até a P147 decidir removê-los.
- **Como funciona:** adicionado pelo CLI (`echo n | bunx shadcn@latest add chart --yes`: o `n` recusa sobrescrever o `card.tsx`). O `ChartContainer` injeta as cores do `ChartConfig` como `--color-<chave>` nos dois temas (aceita `var(--foreground)`) e quem usa dá altura explícita (`className="aspect-auto h-48 w-full"`); no jsdom ele renderiza sem `ResizeObserver` (usa `initialDimension`). Ajustes depois do CLI: `organizeImports` e formatação do Biome; `biome-ignore lint/security/noDangerouslySetInnerHtml` dentro da tag `<style>` do `ChartStyle` (CSS gerado só do `ChartConfig` do código, nunca de entrada de pessoa; a regra segue ligada no `biome.json`); no `ChartTooltipContent`, `formatInteger` (pt-BR) no lugar de `toLocaleString()` e `tabular-nums` no lugar de `font-mono`. Nunca `Fragment` dentro de um gráfico do recharts. O peer `react-is@19.3.0` é fixado junto com o `recharts` no `package.json`.
- **Usa:** `cn`, `formatInteger`, `recharts`.
- **Histórico:** 2026-11-25 — `shadcn add chart` na Fase 5 (Tarefa 10). 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): o `StockTrendChart` deixa de usar o primitivo (DB-D2); o `chart.tsx`, o `recharts` e o `react-is` seguem no repositório, sem consumidor nas telas (P147).

## 2. Componentes de aplicação — `src/components/<área>`

### MotionProvider
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/motion/MotionProvider.tsx` (`"use client"`)
- **Propósito:** a camada do Motion no app inteiro (`library-docs.md §23`).
- **Como funciona:** só contexto, sem elemento nem script: `LazyMotion features={domAnimation} strict` (o `motion` pronto lança: só `m`, de `motion/react-m`) e `MotionConfig reducedMotion="user"` com a transição padrão `MOTION_DEFAULT_TRANSITION`. Fica no `<body>` do `RootLayout`, por fora do `TooltipProvider` e do `Toaster` (os portais herdam o contexto). Nos testes, a `MotionTree` (`test/motion.tsx`) põe o mesmo provider com `reducedMotion="never"`, e o ramo reduzido de cada componente vem do `usePrefersReducedMotion` com o `matchMedia` do `stubReducedMotion`.
- **Usa:** `motion` 14.14.0 (`LazyMotion`, `domAnimation`, `MotionConfig`), `MOTION_DEFAULT_TRANSITION` (`src/lib/motion.ts`).
- **Histórico:** 2026-11-27 — criado na emenda do Motion (M1).

### PressButton
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/motion/PressButton.tsx` (`"use client"`)
- **Propósito:** o elemento de todo `Button` (pela prop `render` do Base UI): o aperto com escala.
- **Como funciona:** `m.button` com `whileTap={{ scale: PRESS_SCALE }}` (0,97) na mola `MOTION_SPRING.press` e `data-press="motion"`, que desliga o aperto de CSS do `buttonVariants` (o do `<Link>` cru). Não encolhe com movimento reduzido (`usePrefersReducedMotion`) nem quando abre um popup (`aria-haspopup`): o popup se posiciona contra o tamanho do gatilho, que responde só com a cor. Sem valor inicial (o HTML do servidor é um `<button>` sem estilo); o `button.tsx` continua sem `"use client"` (o `buttonVariants` serve Server Components) e passa `<PressButton />` como elemento.
- **Usa:** `motion/react-m`, `MOTION_SPRING`, `PRESS_SCALE`, `usePrefersReducedMotion`.
- **Histórico:** 2026-11-27 — criado na emenda do Motion (M2). 2026-12-01 - Fechamento de Passagens (Task 9): prop `pressScale` (padrão `PRESS_SCALE`; valor fora de (0, 1] cai no padrão e a prop nunca chega ao DOM); o botão de filtros do celular usa `PRESS_SCALE_ICON` (0,94), os chips e o rodapé da folha usam o 0,97.

### AppSidebar
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/app-shell/AppSidebar.tsx` (itens em `navItems.ts`)
- **Propósito:** navegação lateral do app autenticado: Início, Passagens, Solicitações (ícone `PackageOpen`), Dashboard (ícone `ChartColumn`), Conta e, só para admin, Administração.
- **Como funciona:** `"use client"`; recebe `isAdmin`, `userName`, `userEmail`, `avatarSrc` (data URI pronto do `AuthedSidebar`). Item ativo por
  `usePathname` (`/` só na raiz exata; os demais valem para a rota e subrotas) com `isActive` +
  `aria-current="page"`. Cada item é `SidebarMenuButton render={<Link />}`; ao navegar fecha a
  gaveta do celular (`setOpenMobile(false)`). Wordmark "Closery" (Satoshi 900, 28px) no topo; no celular o botão X ("Fechar menu", `Button surface icon-pill` com tooltip) fica ao lado dele. Dois grupos em `nav` (raio 28, `bg-card`): "Principal" (`mainNavItems`) e, só para admin, "Administração" (`adminNavItems`); itens de 48px em pílula, Satoshi 16/700, ativo em `bg-primary`, hover `bg-accent` em 150ms. Card do usuário (raio 24) com `UserAvatar` de 44px a −4°, nome e e-mail truncados e o chip ADMIN/COLEGA (Geist Mono 11px). O Início fica
  atrás de `<Suspense>` no layout (o `usePathname` suspende em rota dinâmica).
- **Usa:** `Sidebar*`, `UserAvatar`, `Button` (`surface`, `icon-pill`), `Tooltip`, `lucide-react`; tokens `sidebar-*`, `card`, `primary`, `accent`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-11-24 — Fase 4 (revisão final): o menu lista o item Solicitações (`/solicitacoes`, ícone `PackageOpen`) entre Passagens e Conta; o registro não o mencionava. 2026-11-25 — Fase 5 (Tarefa 12): o menu ganha o item Dashboard (`/dashboard`, ícone `ChartColumn`) entre Solicitações e Conta. 2026-11-27 — visual novo (Task 9): sidebar de 280px sem borda, dois grupos, card do usuário com avatar e chip de papel, X no drawer; `navItems.ts` separa `mainNavItems` e `adminNavItems` (`NAV_ITEMS` e `visibleNavItems` continuam). 2026-11-27 — Task 16 (pixel): nome e e-mail do card do usuário com `leading-[normal]` (eram 22,5 e 18,75px de linha; o nome ficava 1px acima do protótipo). 2026-12-01 — P125: o ramo do celular (`isMobile`) vem do `useSidebar()`, que lê o `useIsMobile` por `useSyncExternalStore`; sem erro de hidratação abaixo de 860px.

### AuthedSidebar
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/app-shell/AuthedSidebar.tsx`
- **Propósito:** liga a sessão ao menu.
- **Como funciona:** Server Component assíncrono; `requireUser({ allowIncompleteProfile: true })` e devolve `<AppSidebar />` com `avatarSrc = avatarUrl(userId, authz.avatarVersion)` (a URL da rota `/api/avatar/v2/<id>`, semente = id; o `?v=` troca o `src` quando a pessoa edita o avatar, para a imagem da sidebar não ficar velha).
  Sempre dentro de `<Suspense fallback={<SidebarSkeleton />}>` no layout `(app)`. O portão aceita o perfil por completar porque o `/bem-vindo` (a oferta de passkey de quem acabou de criar a conta) mostra o shell antes da tela de Configurar perfil; cada página decide por conta própria se redireciona.
- **Usa:** `AppSidebar`, `requireUser`, `avatarUrl`.
- **Histórico:** 2026-12-03 — Configurar perfil: o avatar passa de data URI (`avatarDataUri`, 12 a 38 KB em todo HTML) para a URL da rota `v2` (fecha a P126) e leva `avatarVersion`; o portão aceita o perfil por completar. 2026-11-20 — criado na Fase 1. 2026-11-20 — o `RequireUser` (portão no layout) foi tentado e removido na re-revisão: o Next não deixa o layout controlar a página; o portão é `requireUser`/`requireAdmin` em cada página, guardado por `appPagesAuth.test.ts`. 2026-11-27 — visual novo (Task 9): passa `avatarSrc` ao `AppSidebar`.

### SidebarSkeleton
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/app-shell/SidebarSkeleton.tsx`
- **Propósito:** reserva o espaço da barra lateral enquanto a sessão carrega.
- **Como funciona:** só no desktop (`hidden md:flex`), `aria-hidden`, largura `--sidebar-width`, sem borda. Três blocos: wordmark, grupo de navegação (264px, raio 28) e card do usuário (68px, raio 24) colado embaixo.
- **Usa:** `Skeleton`; token `sidebar`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-11-27 — visual novo (Task 9): forma nova, sem `border-r`.

### MenuToggle
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/app-shell/MenuToggle.tsx`
- **Propósito:** botão do cabeçalho que abre e fecha a barra lateral.
- **Como funciona:** `"use client"`; `Button variant="surface" size="icon-pill"` (44px, redondo) dentro de
  `TooltipTrigger render`, com `aria-label`, `sr-only` e tooltip "Alternar menu", chamando
  `useSidebar().toggleSidebar`. Os dois ícones (`PanelLeft` e `Menu`) estão sempre no HTML e o CSS
  escolhe: `PanelLeft` com `max-md:hidden`, `Menu` com `hidden max-md:block` (abaixo de 860px abre a
  gaveta). `aria-expanded` segue o que o botão abre: a gaveta (`openMobile`) no celular, a barra
  (`open`) no desktop. Testado com `fireEvent.pointerEnter/mouseEnter` e, no celular, com
  `window.innerWidth` 390.
- **Usa:** `Button`, `useSidebar`, `Tooltip*`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-11-27 — visual novo (Task 9): deixa de usar o
  `SidebarTrigger` (ghost, `icon-sm`) e vira o botão redondo de 44px com ícone por viewport.
  2026-11-27 — Revisão final (F11): `aria-expanded` (`isMobile ? openMobile : open`). 2026-11-27 —
  Segunda rodada (G5): teste do ramo do celular.

### AppHeader
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/app-shell/AppHeader.tsx`
- **Propósito:** cabeçalho do app autenticado: botão de menu à esquerda e switch de tema à direita.
- **Como funciona:** `"use client"` (não usa hooks; só compõe `MenuToggle` e `ThemeSwitch`). `<header>` de
  76px (`h-[76px]`), `justify-between`, **sem borda**. O wordmark "Closery" (Satoshi 900, 24px) usa
  `hidden max-md:inline`: só aparece abaixo de 860px, onde a sidebar fixa não está na tela. Vive dentro
  do div centrado (1240px, 40px/16px de padding) que fica dentro do `@container/main` do `(app)/layout.tsx`.
- **Usa:** `MenuToggle`, `ThemeSwitch`.
- **Histórico:** 2026-11-27 — criado no visual novo (Task 9); substitui o `<header>` com `border-b` do layout.

### ThemeSwitch
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/app-shell/ThemeSwitch.tsx`
- **Propósito:** switch estilo Apple que alterna entre o tema escuro e o claro (vai no cabeçalho).
- **Como funciona:** `"use client"`; `<button role="switch" aria-checked aria-label="Tema escuro">` em `TooltipTrigger render`, com
  tooltip "Mudar para o tema claro" / "Mudar para o tema escuro". Trilho 76x44 em `card`, knob de 36px em `primary` com `Moon` (escuro,
  à direita) ou `Sun` (claro, à esquerda); a posição e o ícone saem do CSS (`dark:`), que o script do `<head>` (`src/lib/theme.ts`) resolve antes da
  pintura (sem piscar), e o deslize é só da troca, pelo Motion: no clique o CSS já põe o knob no lado novo, ele volta para onde estava (FLIP pelo `offsetLeft`) e a mola `MOTION_SPRING.knob` (`useSpring`) o leva a 0; com movimento reduzido, troca na hora; na carga e na hidratação nada desliza. O `aria-checked` e o texto
  do tooltip vêm do `useTheme` (`useSyncExternalStore`, snapshot do servidor "escuro", igual ao HTML). Testado
  com `renderToString` (hidratação), teclado e tooltip com `fireEvent` como o `MenuToggle`.
- **Usa:** `useTheme` (`src/lib/useTheme.ts`), `Tooltip*`, `useSpring` e `m.span` (Motion), `MOTION_SPRING.knob`, `usePrefersReducedMotion`; tokens `card`, `primary`, `primary-foreground`, `ring`.
- **Histórico:** 2026-11-27 — criado no visual novo (Tarefa 3). 2026-11-27 — fix(tema): saiu do `next-themes` para o módulo de tema próprio; o `ThemeProvider` foi removido (o script do `next-themes` duplicava conteúdo). 2026-11-27 — Emenda do Motion (M2): o knob vira `m.span` (`data-slot="theme-switch-knob"`) e perde `transition-[left] duration-300 ease-[…] motion-reduce:transition-none`; o deslize da troca é FLIP com `useSpring`. 2026-12-03 — Telas de acesso refeitas (restyle do MVP): também no `PublicHeader` (Entrar, Redefinir senha e Convite), fora do shell; o componente não muda.

### Greeting
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/app-shell/Greeting.tsx`
- **Propósito:** o topo do hero do Início: eyebrow com a data por extenso (São Paulo, caixa alta) e o título "Olá, {primeiro nome}".
- **Como funciona:** Server Component assíncrono (`requireUser`); usa `greetingTitle` de
  `src/lib/names.ts`. Dentro de `<Suspense>` na página.
- **Usa:** `requireUser`, `greetingTitle`, `formatEyebrowDateBR`.
- **Histórico:** 2026-11-20 — criado na Fase 1 (substitui o texto provisório do scaffold). 2026-11-21 — Fase 3: o segundo parágrafo passa a "Em breve: solicitações e dashboard." (a passagem deixou de ser "em breve"); a página `/` ganha os cartões de `HomeHandovers`. 2026-11-24 — Fase 4 (Tarefa 13): o segundo parágrafo passa a "Em breve: dashboard." (as solicitações chegaram) e o esqueleto de `/` ganha o terceiro cartão. 2026-11-25 — Fase 5 (Tarefa 12): o segundo parágrafo vira o link "Ver o dashboard" (`/dashboard`); o "Em breve" saiu. 2026-11-26 — Fase 6 (Tarefa 7, P12): o link ganha `max-md:inline-flex max-md:min-h-11 max-md:items-center` (alvo de toque de 44 px no celular; o desktop não muda). 2026-11-27 — visual novo do Início (Tarefa 11): eyebrow mono 13px com a data e `h1` Satoshi 900 de 72px (60px com área útil abaixo de 900px, 44px no celular); o link "Ver o dashboard" saiu daqui e virou o botão `surface` da linha do hero no `HomeHandovers`; topo do hero `pt-7` (`max-md:pt-3`), gap de 14px entre eyebrow e título.

### PageHero
- **Status:** ✅ pronto (2026-11-29)
- **Local:** `src/components/app-shell/PageHero.tsx` (sem `"use client"`: só desenha)
- **Propósito:** topo das telas do fluxo de passagem de turno (preenchimento, resumo, corrigir e corrigir com motivo), extraído do padrão já medido do histórico e do Início; compartilhado com os handoffs seguintes.
- **Como funciona:** Server Component com props `{ title, subtitle?, eyebrow?, context?, backHref?, backLabel?, action?, className?, children? }` (`action` à direita do `h1`, centrado na linha dele, com a descrição embaixo em largura inteira; `className` mesclado na `<section>`). `pt-6`/`max-md:pt-3` (24px/12px do handoff; o `pt-7` do Início é de outro handoff), `gap-3.5` (14px do protótipo). `h1` Satoshi 900 com a fórmula do `Greeting`: 72px, 60px com área útil abaixo de 900 (`md:@max-[899px]/main`) e 44px abaixo de 860 (`max-md`), `break-words`, `leading-[0.95]`, `tracking-[-0.04em]`. Subtítulo 17px/1,5 em `muted-foreground`; contexto Geist Mono 13px/500 com `tracking-[0.04em]`. O voltar é um `<Link>` (papel de link preservado) `bg-surface` de 36px sempre (`h-9 max-md:h-9`), Satoshi 14/700, `pl-2.5 pr-3.5`, `gap-1.5`, `border-0`, com `ChevronLeft` de 16px via `[&_svg:not([class*='size-'])]:size-4` — o `size="default"` do `Button` sobe para 44px no celular, por isso o `max-md:h-9`. Rótulo padrão "Voltar".
- **Usa:** `Button`/`buttonVariants` (`surface`), `ChevronLeft`, `next/link`, `cn`, tokens `surface`, `card`, `muted-foreground`.
- **Histórico:** 2026-11-29 — criado no visual de passagem de turno (Task 2), sem tocar no `Greeting` nem no cabeçalho do histórico (que já têm pares próprios no Início e em Passagens). 2026-12-01 - Fechamento de Passagens (Task 10, PA-05): o `h1` passa à fórmula do `Greeting` (corrige o título de Passagem de turno, Resumo e Solicitações: 44 abaixo de 900 e 60 de 900 a 1039 viram 60 e 72); prop `action` (linha `data-slot="page-hero-heading-row"` com o `h1` e a ação, `items-center`, `h1` com `min-w-0`) e prop `className` (o `pt-6 max-md:pt-3` segue o padrão). Os pares do passe de pixel das telas D e E rodam de novo (só o `h1`). 2026-12-01 — Passagem de turno refeita (Task 18): prop `back?: ReactNode` substitui o link de voltar (`backHref` e `backLabel` são ignorados) para a tela que protege a saída (a Corrigir com motivo); a classe do voltar sai como `PAGE_HERO_BACK_CLASS`, a mesma de antes. 2026-12-02 — Dashboard refeito (restyle do MVP): o `/dashboard` passa a usá-lo, com `action` (o `ExportCsvLink`), `subtitle` (o período escrito) e `children` (o `SectorPicker` do admin e o `DashboardPeriodPicker`), e `className` `gap-6 pt-7 pb-11 max-md:pb-8` (o `pt-7` vence o `pt-6` do hero e o `max-md:pt-3` é o dele); sem mudança no componente. 2026-12-03 — Hub da Administração (N2): `/admin` o usa sem voltar nem ação, só `title` e `subtitle`, com `className` `pt-7 pb-11 max-md:pb-8`; sem mudança no componente.

### UserAvatar
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/app-shell/UserAvatar.tsx` (sem `"use client"`, sem `server-only`: só desenha)
- **Propósito:** avatar decorativo da pessoa (sidebar, "Passagem para confirmar", turno, solicitações vazias, convite).
- **Como funciona:** props `{ src, size: 26 | 30 | 34 | 36 | 40 | 44 | 52 | 64 | 84, tilt?, frame?: "default" | "on-pastel", className?, children? }`. `children` (raro) entra na moldura depois da imagem: o selo de lápis do "Seu perfil" da Conta, que gira junto com ela; quem os passa dá `relative` à moldura por `className`. `src` é a URL de `avatarUrl(userId, versão?)` (`/api/avatar/v2/<id>`, `src/lib/avatarUrl.ts`, semente = id do usuário; semente vazia lança erro): a rota desenha a combinação que a pessoa montou, ou as iniciais se ela não montou (PA-D3; o `avatarDataUri` e o `v1` saíram). O `?v=` (`Authz.avatarVersion`) só troca o `src` de quem já está na tela quando o avatar muda. A prévia do editor de avatar passa um data URI de SVG desenhado no navegador (`avatarDataUriFromCombo`). Moldura de tamanho cheio com padding e raios do protótipo (26 → 2px e 9px; 30 → 2px e 10px; 34 → 2,5px e 11px; 36 → 2,5px e 12px; 40 → 3px e 14px; 44 → 3px e 15px; 52 → 3px e 17px; 84 → 4px e 26px), imagem com o raio que acompanha a moldura (7, 9, 10, 11, 12, 14 e 22px); `bg-frame` (padrão) ou `bg-on-pastel` sobre os cards coloridos; `tilt` em graus via `style.transform` (geometria, não cor). `<img alt="" draggable={false}>` com `width`/`height`: o nome da pessoa sempre aparece ao lado, então a imagem não entra na árvore de acessibilidade. `biome-ignore noImgElement` com motivo (SVG em data URI não passa pelo `next/image`).
- **Usa:** tokens `frame`, `on-pastel`; `avatarUrl` (quem chama).
- **Histórico:** 2026-11-27 — criado no visual novo do Início (Task 8). 2026-11-27 — Pack de correção (Task 18): também na linha de entrega do `MyShiftCard` (36 px, +3° quem entregou, −4° quem confirmou), pelo `AvatarStack`. 2026-11-29 — Visual da passagem de turno (Task 1): tamanho 40 px (moldura `rounded-[14px]` com `p-[3px]`, imagem `rounded-[11px]`, 34 px de lado) para a timeline de entrega; raios lidos do protótipo renderizado, não da spec. 2026-12-01 — Passagem de turno refeita (Task 6): tamanho 64px (moldura `rounded-[21px]` com `p-[3px]`, imagem `rounded-[18px]` de 58px de lado) para o vazio sem itens; valores lidos do protótipo renderizado. 2026-12-01 - Solicitações refeita (Task 4): tamanho 26 (moldura `rounded-[9px]` com `p-[2px]`, imagem `rounded-[7px]` de 22px) para o "Criada por" do cartão do Quadro e a coluna Quem criou da Tabela; valores do protótipo renderizado (README: padding 2, raio 9). Os outros tamanhos não mudam. 2026-12-02 — Solicitação completa refeita (Task 3, SF-E9): tamanho 30 (moldura `rounded-[10px]` com `p-[2px]`, imagem `rounded-[8px]` de 26px de lado) para o "Criada por" do preview; valores do protótipo renderizado. 2026-12-03 — Restyle do MVP da Equipe (N1): 44px com a inclinação de `avatarTilt(id)` na linha de pessoa (`PersonListRow`); a inativa vai em cinza a 50%. 2026-12-03 — Hub da Administração (N2): 40px com a inclinação de `avatarTilt(id)` na pilha do cartão Equipe (pelo `AvatarStack`, `HubTeamAside`); sem mudança no componente. 2026-12-03 — Configurar perfil: o `src` de toda pessoa é a URL da rota `v2` (o data URI de `avatarDataUri` saiu do app); sem mudança no componente. 2026-12-03 — Conta (avatar em diálogo): a prop `children`, para o selo de lápis do `ProfileCard`.

### AvatarStack
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/app-shell/AvatarStack.tsx` (sem `"use client"`, sem `server-only`: só desenha)
- **Propósito:** avatares sobrepostos de mais de uma pessoa numa linha de texto (hoje, quem entregou e quem confirmou, no `MyShiftCard`).
- **Como funciona:** props `{ avatars: { id, src, tilt? }[], size: UserAvatarSize, frame?: "default" | "on-pastel", className? }`. Invólucro `flex flex-none items-center` (`data-slot="avatar-stack"`) com um `UserAvatar` por item, na ordem recebida: o primeiro com `relative z-1` (fica por cima, como o `z-index: 1` do protótipo) e cada um depois dele com `-ml-2` (8 px por baixo do anterior). `id` é a chave React (estável e única na pilha: o papel ou o id da pessoa). Lista vazia não desenha nada. Decorativo: as imagens têm `alt=""` e o nome das pessoas está no texto ao lado.
- **Usa:** `UserAvatar`.
- **Histórico:** 2026-11-27 — criado no pack de correção do Início (Task 18). 2026-12-03 — Hub da Administração (restyle do MVP, N2): prop opcional `overlap` (`8` ou `10`, padrão `8`) para a pilha de 40px do cartão Equipe (`-ml-2.5`); o padrão não muda.

### InviteTeamCard
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/app-shell/InviteTeamCard.tsx` (server-safe)
- **Propósito:** cartão "Convide sua equipe" do primeiro acesso do admin: o último passo é gerar os convites.
- **Como funciona:** `Card variant="feature"` rosa (`bg-invite`, tinta `text-on-pastel`), grid `minmax(0,1fr) minmax(0,1.2fr)` só a partir de 1040 px de área útil (container query). Coluna 1: quatro tiles de 52 px (o `UserAvatar` do admin a −5° e três tracejados, o primeiro com `Plus`; decorativos, `aria-hidden`), eyebrow "Último passo", `<h2>` "Convide sua equipe" (26 px; 22 px no celular), o texto (máx. 440 px), o link `on-pastel` "Gerar convites" (`/admin/equipe`) e o botão `on-pastel-secondary` "Agora não" (20px de padding; o `<form>` mora no filho client `DismissInviteCardForm` (`src/components/app-shell/DismissInviteCardForm.tsx`), cuja ação chama a `dismissInviteCardAction` da Task 10 num `try`: ela devolve `void`, grava o cookie `closery-convite-dispensado` e atualiza a tela; a falha de rede vira o toast genérico (`INTERNAL_ERROR_MESSAGE`) e o cartão fica; o redirect e o notFound do `requireAdmin` seguem adiante pelo `unstable_rethrow`; nada de `"use server"` inline no componente, que o `actionsGuards.test.ts` recusaria). Coluna 2: bloco `bg-on-pastel-soft` "Cadastros" com 5 linhas de no mínimo 44 px (Setores, Turnos, Itens, Destinos com "{n} ativo(s)"; Equipe "{n} pessoa(s) ativa(s)", via `pluralize`). O indicador de 24 px vem preenchido com `Check` quando o cadastro tem ao menos um ativo (`data-done`) e tracejado vazio quando não (a Equipe nunca vem marcada); o texto "Feito"/"Falta fazer" é só para leitor de tela.
- **Usa:** `Card`, `Button`, `buttonVariants`, `UserAvatar`, `pluralize`, `DismissInviteCardForm` (`sonner`, `INTERNAL_ERROR_MESSAGE`), tokens `invite`, `on-pastel*`, `on-invite-*`.
- **Histórico:** 2026-11-27 — criado no visual novo do Início (Task 14). 2026-11-27 — Task 16 (pixel): linhas de Cadastros com `box-content` (os 44px mínimos são do conteúdo e a divisória soma 1px por fora, como no protótipo; com o `border-box` do reset cada linha tinha 1px a menos e o cartão, 4px). 2026-11-27 — prova do PR B (C1, falha de rede): com a requisição da ação abortada, o `<form action>` de Server Component deixava o erro subir até o `error.tsx` de (app) e o Início virava "Algo deu errado"; o `<form>` passou ao filho client `DismissInviteCardForm`, que pega a falha (toast genérico, o cartão fica e dá para tentar de novo). O pixel em repouso é o mesmo (o `<form>` com o `<button type="submit">`), e o cartão segue server-safe, mas o "Agora não" passou a pedir JS: a ação de função do cliente não tem forma em HTML, e o clique antes da hidratação não faz nada (a mesma troca do `SectorPicker`; antes, a Server Action funcionava sem JS).

### AppError e AppNotFound
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/app/(app)/error.tsx` (`"use client"`) e `src/app/(app)/not-found.tsx` (arquivos de convenção do Next, não componentes de `src/components`)
- **Propósito:** o erro e o 404 de uma página de `(app)` aparecem dentro do shell: a barra lateral continua na tela (P19).
- **Como funciona:** os mesmos textos da raiz, no `ErrorState placement="app"` (um `<div>`, nunca um `<main>`) (o `SidebarInset` já é o `<main>`): `Algo deu errado` com o `ErrorRetryButton` `Tentar de novo` (`retry()`; o erro vai para `logServerError(error, "error-boundary")`, que escreve só o resumo, e a mensagem nunca aparece) e `Página não encontrada` com o link `Voltar ao início` (`ErrorHomeLink`: `authButtonClass("primary")`, `House`, `href="/"`). O `notFound()` de uma página de `(app)` (inclusive o `requireAdmin` do operador) renderiza aqui. O 404 da raiz já aparecia dentro do shell, mas com o `<main>` dele dentro do `<main>` do `SidebarInset`; agora há um `<main>` só. O erro é o que trocava o shell de verdade: o `error.tsx` da raiz envolve o layout de `(app)` e o de `(app)` envolve só a página. URL sem rota continua no `not-found` da raiz, com status 404. O `error.tsx` de `(app)` também envolve o slot `@detalhe` (o `not-found` só envolve `children`): um erro dentro do Sheet do detalhe rápido mostra o fallback no lugar do slot, fora do Sheet; aceito nesta fase. Visual (restyle do MVP, 2026-12-03): coluna de 560px centralizada acima do centro, com o código decorativo "Ops" ou "404" (200px, 120px no celular), o `h1` de 64px (40px no celular) e a ação de 54px (100% de largura no celular). A raiz (`src/app/error.tsx` e `src/app/not-found.tsx`) usa o `PublicHeader` e o `ErrorState placement="public"` (que é o `<main>`); só `(app)` fica sem `<main>`. A mensagem do erro e o `logServerError(error, "error-boundary")` não mudaram.
- **Usa:** `ErrorState`, `ErrorHomeLink`, `ErrorRetryButton`, `PublicHeader` (só os da raiz), `logServerError`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 3, P19). 2026-11-26 — Fase 6 (Tarefa 2): o `useEffect` deste arquivo e o do `error.tsx` da raiz chamam `logServerError(error, "error-boundary")` no lugar de `console.error(error)`; a tela não muda. 2026-11-26 — Fase 6 (Tarefa 6): a captura no Sentry mora dentro do `logServerError`; este arquivo não muda. 2026-11-26 — revisão final da Fase 6: o `Usa:` passa a citar `logServerError` (o componente já o usava). 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): as cinco páginas de erro passam pelo `ErrorState`; `(app)/error.tsx` e `(app)/not-found.tsx` com `placement="app"`, os da raiz com o `PublicHeader` e `placement="public"`. O `Button` e o `buttonVariants` saem pelo `ErrorRetryButton` e pelo `ErrorHomeLink`; o texto e o log não mudam.

### GlobalError
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/app/global-error.tsx` (`"use client"`; arquivo de convenção do Next, não componente de `src/components`)
- **Propósito:** o último limite de erro: aparece quando o próprio layout raiz quebra (a barra lateral, o tema e o CSS do layout não existem mais).
- **Como funciona:** substitui o layout raiz, então traz o próprio `<html lang="pt-BR" className="h-full antialiased">` (sem altura no `html`, o `min-h-full` do `body` virava 0 e o bloco não centralizava) e `<body className="flex min-h-full flex-col">` e importa `./globals.css`. O `<title>Algo deu errado</title>` é o do React 19 (limite de erro não aceita `metadata`). O cabeçalho é SÓ A MARCA "Closery" (um span igual ao do `PublicHeader`, 76px, copiado: o `PublicHeader` traz o `ThemeSwitch`); o corpo é o `ErrorState placement="public"` (o `<main>`, com o código "Ops" e o título `Algo deu errado`) e o `ErrorRetryButton` `Tentar de novo` (`retry()`, o nome da prop no Next 16.4). Não há `ThemeSwitch`: sem o layout raiz faltam o script do tema no `<head>` (o `<html>` abre sem `dark`, e o switch começaria no claro mesmo para quem escolheu o escuro) e os providers (`TooltipProvider`, `MotionProvider`); a tela segue sem Satoshi e Geist e no tema claro (P95). O `useEffect` chama `logServerError(error, "global-error")` (a linha de log e o Sentry; erro com `digest` não vai de novo ao Sentry); a mensagem do erro nunca aparece. Testado no jsdom: o React 19 renderiza `<html>`/`<body>` nos singletons do `document`, e o único `console.error` aceito é o aviso `In HTML, %s cannot be a child of <%s>`. `bun scripts/rc-check.mjs src/app/global-error.tsx` confere que o React Compiler o compila.
- **Usa:** `ErrorState`, `ErrorRetryButton`, `logServerError`.
- **Histórico:** 2026-11-26 — criado na Fase 6 (Tarefa 6). 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): o `<main>` com o `Button` vira o `ErrorState placement="public"` com o `ErrorRetryButton`, sob um cabeçalho que é só a marca (sem `ThemeSwitch`); o `<html>` ganha `h-full antialiased`. O `<title>` e o `logServerError(error, "global-error")` não mudam.

### ErrorState
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/app-shell/ErrorState.tsx` (server-safe; exporta também `ErrorHomeLink`, abaixo)
- **Propósito:** a tela dos cinco arquivos de erro do Next (`error.tsx`, `global-error.tsx` e `not-found.tsx` da raiz; `error.tsx` e `not-found.tsx` de `(app)`).
- **Como funciona:** props `{ code, title, action, placement? }`. Coluna de no máximo 560px, centralizada, com gap 26: o código decorativo (`code`: "Ops" ou "404"; `<span aria-hidden>`, Satoshi 900, 200px e 120px no celular, `-0.06em`, `text-accent` (um tom acima do fundo), `-mb-2`, `select-none`), o `h1` (`title`: 64px e 40px no celular, `leading-[0.95]`, `-0.04em`, `text-balance`) e a `action` (54px, primária; no celular `*:w-full` a faz ocupar a largura toda). A mensagem do erro NUNCA entra aqui: quem chama passa só o título e a ação. `placement` diz onde a tela mora e troca o casco: `"app"` (padrão) é um `<div>` sem landmark (o `SidebarInset` já é o `<main>`), `flex-1`, `pt-6 pb-18` (o container de `(app)/layout.tsx` já soma o padding lateral e 48px embaixo; no total 24px em cima e 120px embaixo, 16 e 96 no celular), com o celular no `max-md` (860); `"public"` é o `<main>` da página, com `px-10 pt-6 pb-30` (16/16/96 no celular) e o celular no VIEWPORT abaixo de 760px (`max-[760px]`, o mesmo corte do `PublicHeader`), e vem sempre depois do cabeçalho (o `PublicHeader` ou, no `global-error`, só a marca). O landmark fica junto do casco: quem usa `public` não precisa lembrar do `<main>`.
- **Usa:** `authButtonClass` (no `ErrorHomeLink`), `cn`, `House`; token `accent`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP); substitui o `<main>` com título e botão que cada um dos cinco arquivos montava. `app-shell` passa a importar de `components/auth` (`authButtonClass` aqui e o `AuthButton` no `ErrorRetryButton`; P145).

### ErrorHomeLink
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/app-shell/ErrorState.tsx`
- **Propósito:** o "Voltar ao início" do 404.
- **Como funciona:** sem props. `<Link href="/" className={authButtonClass("primary")}>` com o `House` (decorativo) e o texto; 54px, `px-7`. É um `<Link>` cru, não um `Button render={<Link />}`: o `Button` do Base UI põe `role="button"` no `<a>`, e navegação continua sendo link (o teste prova que o 404 não tem botão). Vai como `action` do `ErrorState` nas duas `not-found.tsx`.
- **Usa:** `authButtonClass`, `House`, `next/link`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP); substitui o `buttonVariants` do 404.

### ErrorRetryButton
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/app-shell/ErrorRetryButton.tsx` (`"use client"`)
- **Propósito:** o "Tentar de novo" das telas de erro de runtime (`error.tsx` e `global-error.tsx`, os dois de `(app)` e da raiz).
- **Como funciona:** props `{ retry: () => void }`. É o `AuthButton` (54px, `RefreshCw` de 18px decorativo, `className="mt-0"`) com `pending` vindo de `useTransition`: o clique chama `startTransition(() => retry())`, e o `retry` do Next roda numa transição própria (`router.refresh`), então o pendente dura até a nova montagem acabar; se falhar de novo, o erro volta e o spinner some. Pendente: o ícone vira o `Loader2` girando (parado com `motion-reduce`), `aria-disabled`, cursor `progress` e o clique ignorado (não chama `retry()` duas vezes) sem tirar o foco. Sem timer. O texto não muda ("Tentar de novo").
- **Usa:** `AuthButton`, `RefreshCw`, `useTransition`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP); substitui o `Button` `Tentar de novo` dos três lugares que o tinham. O teste do estado pendente clica por `act` assíncrono (o `userEvent` usa `act` síncrono e a tela suspende de propósito).


### AdminOverview
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/app-shell/AdminOverview.tsx`
- **Propósito:** o hub de `/admin` (hero e um cartão por cadastro) e portão de acesso.
- **Como funciona:** Server Component assíncrono que só orquestra; `requireAdmin()` (operador cai em
  `notFound()`), depois, em paralelo, `getAdminOverviewCounts(db, new Date())` (um SELECT com subconsultas,
  compartilhado com o Início: não cresce) e `getAdminHubExtras(db)` (`src/features/admin/hub.ts`: as cores dos
  setores ativos e os ids das primeiras 6 pessoas ativas, por nome). Mostra o `PageHero` sem voltar (título
  "Administração", "Cadastros que a passagem de turno usa.", `pt-7 pb-11`) e a `<ul aria-label="Cadastros">`
  (`HUB_GRID_CLASS`: 1 coluna no celular, 2 a partir de 860, 3 com a área útil de 1060 ou mais) com cinco
  `AdminHubCard`: Equipe (2 colunas, com `HubTeamAside`: avatares e selo de convites), Setores (com
  `HubSectorDots`), Turnos, Itens e Destinos; nome acessível "{Título}: {N} {unidade}" (singular e plural certos).
  Primeiro acesso (nenhum setor ATIVO, `sectors === 0`): Setores invertido com o selo "Comece aqui" e Turnos e
  Itens com "Precisa de um setor". O título fica dentro do `<Suspense>` para o operador não ver "Administração"
  antes do 404, e a página não exporta `metadata` (o `<title>` revelaria a rota; T12); enquanto carrega,
  `page.tsx` mostra o `AdminHubSkeleton`. Sem "Atividade recente" (D1 da spec do lote: vira a P137).
- **Usa:** `requireAdmin`, `getAdminOverviewCounts`, `getAdminHubExtras`, `PageHero`, `AdminHubCard`, `HubTeamAside`,
  `HubSectorDots`, `hubGrid`, `pluralize`.
- **Histórico:** 2026-11-20 — criado na Fase 1 (placeholder). 2026-11-21 — Fase 2: cartões dos cinco cadastros e contagens. 2026-11-27 — PR B (P83): hover do cartão em `group-hover:bg-accent`, opaco (era `bg-muted/50`, igual ao card; com `accent/50` sobre a página escura o resultado seria o próprio `--card` e o hover sumiria de novo). 2026-12-03 — Hub da Administração refeito (restyle do MVP, N2): hero `PageHero` e cartões `AdminHubCard` em `src/components/admin/hub/` (o `Card` em link, os textos de contagem e a grade de `sm`/`lg` saem); lê também `getAdminHubExtras` em paralelo; primeiro acesso com o cartão Setores invertido; sem a "Atividade recente". O `getAdminOverviewCounts` não mudou (o Início o usa).

### SessionKeepAlive
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/app-shell/SessionKeepAlive.tsx`
- **Propósito:** única renovação da sessão de quem usa o app: o servidor lê sem renovar
  (`disableRefresh`) e esta chamada HTTP regrava banco e cookie juntos, passado o `updateAge`.
- **Como funciona:** `"use client"`; `useEffect` chama `authClient.getSession()` uma vez ao montar;
  erros em silêncio; renderiza `null`. Montado em `src/app/(app)/layout.tsx`, fora de `<Suspense>`.
- **Usa:** `authClient`.
- **Histórico:** 2026-11-20 — criado na revisão final da Fase 1.

### VisualTweaks
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/visual/VisualTweaks.tsx` (`"use client"`)
- **Propósito:** o painel de Tweaks do app visual: escolher a tela e o estado dela e levar o app aos dados daquele estado, sem rodar o `visual:seed state` à mão. É ferramenta de desenvolvimento, não parte do produto: existe só no app visual (`bun run visual:app`), só para a Ana, e nunca em produção nem no dev com o Neon (o portão é o `VisualTweaksGate`).
- **Como funciona:** props `{ url, token }` (o endereço do processo local `bun run visual:tweaks` e o token). Botão `fixed` "Tweaks" (`Button` `default` `pill-sm`, ícone `SlidersHorizontal` e a palavra visível, por isso sem tooltip; canto inferior direito, `bottom-[var(--toast-offset,16px)]` para subir com a barra fixa, `z-40`) que abre um `Popover` do Base UI usado direto (o projeto não tem `ui/popover`): não modal, `side="top" align="end"`, `z-50`, `m.div` com `popupMotion(reduce)` como o `SelectPopup`; painel de 360px (`max-w-[calc(100vw-16px)]`), `bg-menu` com `shadow-menu`, raio 22, `max-h-[min(640px,var(--available-height))]` e rolagem própria. Dentro: título e descrição, o seletor de tema (`Segmented` `size="sm"`, Claro e Escuro, pelo `useTheme`), o alerta de erro e as pastas. O manifesto é buscado a cada abertura (`GET /manifest` com `x-tweaks-token`, `cache: "no-store"`, `credentials: "omit"` e `AbortController`), e só o painel aberto monta o conteúdo (nenhum id gerado no cliente em página já hidratada). As pastas são `<details>` (uma aberta por vez, lembrada ao reabrir; o chevron troca por `group-open:`), cada tela é um `fieldset` com `legend` mono e os estados são `Button` `surface` `pill-sm` de 44px; a pasta com `links` (Públicas) lista `<a target="_blank" rel="noopener">` com a nota e um `icon-pill` de copiar (tooltip "Copiar endereço", `aria-label` "Copiar endereço de <link>", `navigator.clipboard` e toast). Aplicar é `POST /apply` com `{ seed }`: enquanto roda, o botão diz "Aplicando…" com `aria-busy` e os outros ficam `aria-disabled` (um `ref` segura o clique repetido no mesmo instante); no `ok` fecha o painel e vai ao `path` devolvido (`router.push`; no mesmo endereço, `router.refresh()`, senão escolher outro estado da tela aberta não releria os dados). Erro vira `role="alert"`: a mensagem curta do servidor (cortada em 160 caracteres) ou, com o processo local fora do ar, "O processo de tweaks não responde. Rode `bun run visual:tweaks`.", e nada navega. A resposta é lida como dado: entrada malformada some e só caminho que começa com `/` (nunca `//` nem `/\`) navega. Os dois pedidos ficam fora do componente (`requestManifest` e `requestApply`, que nunca lançam). O botão e o painel levam `data-visual-tweaks="trigger"` e `"panel"`: o `capture.mjs` e o `audit.mjs` os escondem. Movimento só pelo `popupMotion` e pelo ramo reduzido (`usePrefersReducedMotion`).
- **Usa:** `Popover` do Base UI, `Button`, `Segmented`, `Tooltip`, `popupMotion` (`src/lib/motion.ts`), `usePrefersReducedMotion`, `useTheme`, `sonner`, `lucide-react`; tokens `menu`, `shadow-menu`, `accent`, `card`, `danger`, `danger-foreground`.
- **Histórico:** 2026-12-03 — criado no PR dos Tweaks (`feat/visual-tweaks`). Só estados da Ana, sem troca de pessoa, convite válido nem a página "Algo deu errado" (P151). Testes de comportamento em `VisualTweaks.test.tsx` (jsdom, `fetch` e `useRouter` mockados). O contrato com o processo local está em `library-docs.md §22`.

### VisualTweaksGate
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/visual/VisualTweaksGate.tsx` (Server Component assíncrono) e `src/lib/visualTweaks.ts` (`server-only`, a decisão pura)
- **Propósito:** o portão do painel: decide se o `VisualTweaks` existe. Em produção e no dev com o Neon não renderiza nada.
- **Como funciona:** `visualTweaksEnvConfig(env)` confere o ambiente: `VISUAL_TWEAKS === "1"`, `VERCEL` indefinida (qualquer valor, até vazio, desliga), `VISUAL_TWEAKS_URL` exatamente `http://127.0.0.1:3203`, `VISUAL_TWEAKS_TOKEN` com 32 hexadecimais minúsculos, e a `DATABASE_URL` e a conexão que o app usa (`resolveDatabaseUrls(env).runtime`, onde a `_POOLED` vence) em `127.0.0.1:54332`. A URL do banco é lida por `new URL` e nunca é devolvida nem impressa (tem a senha). `visualTweaksConfig(env, email)` soma a sessão: só `ana.teste@example.com` (sem diferença de caixa nem espaços). Devolve `{ url, token }` ou `null`, e qualquer dúvida é `null` (fail-closed). O `Gate` chama o ambiente ANTES de `getAuthz()`: com o ambiente desligado devolve `null` sem tocar em `headers()`, então a página não vira dinâmica por causa dele; só com o ambiente ligado lê a sessão e passa ao `VisualTweaks` apenas `url` e `token`. Montado em `src/app/(app)/layout.tsx` como último filho do `SidebarProvider` (fora do `@container/main`), dentro de `<Suspense fallback={null}>`. As variáveis são lidas a cada render do servidor (nada de `NEXT_PUBLIC_*`): o build do app visual usa o mesmo `scripts/visual/env.sh` do `next start`.
- **Usa:** `getAuthz` (`src/lib/auth/session.ts`), `resolveDatabaseUrls` (`src/db/databaseUrl.ts`), `VisualTweaks`.
- **Histórico:** 2026-12-03 — criado no PR dos Tweaks. No `src/app/(app)/layout.test.tsx` o `Gate` é mockado (componente assíncrono não renderiza no jsdom, como o `AuthedSidebar`) e três testes novos conferem o ponto de montagem; a matriz do ambiente está em `src/lib/visualTweaks.test.ts` e a do `Gate` em `VisualTweaksGate.test.tsx`.

### PublicHeader
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/app-shell/PublicHeader.tsx` (server-safe: o `ThemeSwitch` é o único filho client)
- **Propósito:** cabeçalho das telas públicas fora do shell (sem sidebar): Entrar, Redefinir senha e Convite, a Privacidade e as páginas de erro fora do app (`error.tsx` e `not-found.tsx` da raiz).
- **Como funciona:** props `{ className?; action? }`. `<header>` (landmark `banner`) de 76px (`h-[76px]`), sem borda, `px-10` e `max-[760px]:px-4`: o celular aqui é o VIEWPORT abaixo de 760px (corte do handoff do acesso, não o `md` de 860 do shell). A marca "Closery" (span Satoshi 900, 26px, `tracking-[-0.03em]`) à esquerda e o `ThemeSwitch` à direita (o mesmo do `AppHeader`: não depende do `SidebarProvider`, só do `TooltipProvider` do RootLayout). É o cabeçalho do layout `(auth)` (`src/app/(auth)/layout.tsx`): `<div class="flex min-h-svh flex-col bg-background">` com o `PublicHeader` e UM `<main>` (`mx-auto flex w-full max-w-[1120px] flex-1 flex-col`) que recebe a página. A página e os componentes de `components/auth` nunca trazem `<main>` próprio; quem quer centralizar na vertical usa `my-auto` dentro dele (o que `AuthColumns` e `AuthSingleColumn` fazem). Teste do layout: um `main` e o `banner` fora dele. `action?: ReactNode` é um controle extra do lado direito, ANTES do `ThemeSwitch` e a 8px dele (o lado direito passou a ser um `div flex gap-2`; sem `action` o cabeçalho é o de sempre): a Privacidade põe ali o `BackLink variant="pill"`. A Privacidade e as páginas de erro da raiz usam o cabeçalho FORA do layout `(auth)`: cada uma monta o próprio casco, o `PublicHeader` e UM `<main>` (na página de erro, o `<main>` é o do `ErrorState placement="public"`). O `global-error.tsx` não o usa: só a marca, copiada (span de 76px), sem `ThemeSwitch`.
- **Usa:** `ThemeSwitch`, `cn`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); o layout `(auth)` troca o `<main>` de `max-w-md` com o texto "Closery" pelo casco com cabeçalho e container de 1120px. 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): prop `action`; o cabeçalho passa a servir também à Privacidade (com o "Voltar" em pílula) e ao `error.tsx` e `not-found.tsx` da raiz. O `global-error` fica só com a marca.

### AuthHero
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthHero.tsx` (server-safe)
- **Propósito:** a coluna de texto das telas de acesso: o `h1` e a frase de apoio.
- **Como funciona:** props `{ title: string; lead?: ReactNode; className?; titleClassName?; leadClassName? }`. Coluna `flex-col gap-[18px] min-w-0`. O `h1` é Satoshi 900, `leading-[0.95]`, `tracking-[-0.04em]`, `text-balance`: 44px no celular, 64px a partir de 760px de viewport e 84px a partir de 960px (`min-[760px]`/`min-[960px]`: estas telas ficam fora do shell, os cortes são da janela). A frase (só com `lead`) é Geist 16px (19px a partir de 760), `leading-[1.45]`, `max-w-[440px]`, `muted-foreground`; aceita `ReactNode` (a do convite leva o chip do setor). `titleClassName` e `leadClassName` sobrescrevem pelo twMerge (o `text-*` vem antes do `leading-*`): o convite indisponível usa `titleClassName="min-[960px]:text-[64px]"` e frase `max-w-none text-[17px] text-foreground`; o convite válido, `leadClassName="max-w-[460px] text-[17px] leading-[1.6] text-foreground min-[760px]:text-xl"`. É o único `h1` da página: o `hydration.spec.ts` espera `h1: 1` nas três telas.
- **Usa:** `cn`, `font-heading`; token `muted-foreground`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); o título deixa de ser o `CardTitle` com `role="heading"`.

### AuthCard
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthCard.tsx` (server-safe; exporta também `AuthSeparator`, `AuthCardFooter` e `AuthNote`, abaixo)
- **Propósito:** o cartão dos formulários de acesso (Entrar, Redefinir senha e Convite).
- **Como funciona:** props `{ label: string; className?; ...resto da <section> }`. `<section aria-label={label}>` (região nomeada: "Entrar", "Redefinir senha", "Criar conta", "Lendo o convite") em `bg-card`, `rounded-[34px]`, `p-[30px]` (`px-5 py-[22px]` abaixo de 760px de viewport), coluna de gap 22, `min-w-0`. O `rounded-[34px]` arbitrário vive SÓ aqui (não há passo igual na escala `rounded-*`). O resto das props passa adiante: o esqueleto de cada tela é um `AuthCard aria-busy="true"` com as formas do cartão pronto. O de "Redefinir senha" não se chama "Senha nova" de propósito: o rótulo do campo já é esse e o `getByLabel` do Playwright (por substring) casaria os dois.
- **Usa:** `cn`; tokens `card`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); substitui o `Card` com `CardHeader`/`CardContent`/`CardFooter` das três telas.

### AuthSeparator
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthCard.tsx`
- **Propósito:** o "OU" entre o formulário e os jeitos alternativos de entrar.
- **Como funciona:** props `{ className? }`. Duas linhas de 1px em `border` com o texto no meio (Geist Mono 500 12px, tracking .06em, `muted-foreground`). A primeira linha é um `<hr aria-label="ou">` (`role="separator"`; o Biome recusa `div role=separator`) e o "OU" visível e a segunda linha são `aria-hidden`: o leitor de tela anuncia UM separador. Quem o desenha é o `SocialButtons`.
- **Usa:** tokens `border`, `muted-foreground`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); substitui o `FieldSeparator` do `SocialButtons`.

### AuthCardFooter
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthCard.tsx`
- **Propósito:** o rodapé do `AuthCard`: avisos e o link de privacidade.
- **Como funciona:** props `{ className?; children }`. Filete de 1px em `border` em cima, `pt-[18px]` e coluna de gap 10; recebe `AuthNote`s e links. O convite, que só tem o `PrivacyLink`, passa `className="pt-2.5"`.
- **Usa:** `cn`; tokens `border`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); substitui o `CardFooter`.

### AuthNote
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthCard.tsx`
- **Propósito:** o aviso do rodapé do cartão ("Esqueceu a senha? Peça ao administrador um link para criar outra.", "Ao trocar a senha, todos os acessos abertos são encerrados.").
- **Como funciona:** props `{ className?; children }`. `<p>` de 14.5px/1.5 em `muted-foreground`, com o `Lock` de 16px (traço 2.2, decorativo: `aria-hidden`) à esquerda, alinhados pelo topo.
- **Usa:** `Lock` (lucide), tokens `muted-foreground`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP).

### AuthColumns
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthColumns.tsx` (server-safe; exporta também `AuthSingleColumn`, abaixo)
- **Propósito:** a composição das telas de acesso com formulário: o texto (`AuthHero`) e o cartão (`AuthCard`).
- **Como funciona:** props `{ children; className? }`; os filhos são o `AuthHero` e o `AuthCard`, nessa ordem (a ordem do DOM é a de leitura e de foco nas duas disposições). Grid de uma coluna `minmax(0,520px)`, gap 32 (24 no celular), alinhado ao topo, padding `24px 40px 48px` (`8px 16px 32px` abaixo de 760px de viewport); a partir de 960px, duas colunas `minmax(0,1fr) minmax(0,460px)`, gap 64, `items-center`, padding `0 40px 64px` e `my-auto` (centraliza na vertical dentro do `<main>` do layout `(auth)`). O padding fica aqui, dentro do máximo de 1120px do `<main>`. Os cortes são do viewport (`min-[960px]`, `max-[760px]`): o Tailwind gera `max-[N]` como `width < N`, então `max-[760px]` fecha com o `min-[760px]` e o `max-[759px]` do handoff deixaria 759px sem lado.
- **Usa:** `cn`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP).

### AuthSingleColumn
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthColumns.tsx`
- **Propósito:** a coluna única dos estados sem cartão de formulário: convite indisponível, "Link incompleto" e "Senha alterada".
- **Como funciona:** props `{ children; className? }`. `mx-auto flex w-full max-w-[560px] flex-col gap-7` com os mesmos paddings do `AuthColumns`; alinhada ao topo abaixo de 760px e centralizada na vertical (`my-auto`) a partir dele. `className="max-w-[720px] gap-[22px]"` dá a de 720 do "Link incompleto" e do "Senha alterada" (o twMerge troca o `max-w` e o `gap`).
- **Usa:** `cn`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP).

### AuthField
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthFields.tsx` (`"use client"`; exporta também `PasswordField`, `AuthFieldError`, `AuthErrorBlock` e `AuthButton`, abaixo)
- **Propósito:** o campo de texto das telas de acesso: rótulo, input, apoio e erro.
- **Como funciona:** props `{ label: ReactNode; error?; errorId?; hint?; adornment?; className?; inputClassName?; id?; ...props do <input> }`. Coluna de gap 8: `<label htmlFor>` (14px/600), o `Input variant="surface"` de 52px (sem borda, raio 16, `bg-accent`, 16px; o foco é um anel INSET de 2px em `foreground`; o erro, um anel inset de 2px em `danger-foreground` que o foco troca por `foreground`), o `hint` (13.5px, `muted-foreground`) e o `AuthFieldError` (só com `error`). O `id` vem de `useId` se faltar. Com `error`, o input leva `aria-invalid="true"` e `aria-describedby` = `errorId` (padrão `${id}-error`) + o hint + o `aria-describedby` que a tela passar (somados sem repetir id: `mergeIds`). Para um erro em BLOCO (Entrar) a tela passa só `aria-describedby="signin-error"`, sem `error`. `className` vai no contêiner, `inputClassName` no `<input>`; `ref`, `type`, `name`, `autoComplete`, `required`, `value`, `onChange`, `minLength` e `maxLength` passam ao input.
- **Usa:** `Input` (`variant="surface"`), `AuthFieldError`, `cn`; tokens `accent`, `foreground`, `danger-foreground`, `muted-foreground`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); substitui `Field`/`FieldLabel`/`Input` e o `FieldError` das três telas.

### PasswordField
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthFields.tsx`
- **Propósito:** o campo de senha com o olho de mostrar e esconder.
- **Como funciona:** props de `AuthField` sem `type` e `adornment`, mais `visible?` e `onVisibleChange?`. `AuthField` com `type` `password`/`text`, `pr-14`, `autoCapitalize="none"` e `spellCheck={false}`; o olho é um botão de 44x44 absoluto (`top-1 right-1`, `type="button"`, `Eye`/`EyeOff` de 18px) com `aria-label` "Mostrar senha"/"Esconder senha" (o que o clique FAZ), `aria-pressed` (senha visível) e tooltip com o mesmo texto; não envia o formulário. Sem `visible` guarda o próprio estado (começa escondida). Um olho só para senha e confirmação: `PasswordField visible={v} onVisibleChange={setV}` mais um `AuthField type={v ? "text" : "password"}`. Precisa de `TooltipProvider` acima (o RootLayout tem; em teste, envolva). O `aria-label` do olho CONTÉM "senha": no Playwright, `getByLabel("Senha")` casa o input e o olho (substring, sem diferenciar caixa); os specs usam `getByLabel("Senha", { exact: true })`.
- **Usa:** `AuthField`, `Tooltip*`, `Eye`, `EyeOff`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); as telas de hoje não tinham o olho.

### AuthFieldError
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthFields.tsx`
- **Propósito:** o erro de UM campo, logo abaixo do input.
- **Como funciona:** props `{ id?; className?; children }`. `<p role="alert">` de 14px em `danger-foreground`, com `CircleAlert` de 16px (traço 2.4, decorativo). Quem o desenha é o `AuthField` (prop `error`); fora dele serve a quem monta o próprio campo.
- **Usa:** `CircleAlert`; token `danger-foreground`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); substitui o `FieldError`.

### AuthErrorBlock
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthFields.tsx`
- **Propósito:** o erro que não é de um campo (credencial inválida, link vencido, muitas tentativas, falha de rede), entre o último campo e o botão.
- **Como funciona:** props `{ id?; className?; children }`. `<p role="alert">` em `bg-danger text-danger-foreground`, `rounded-2xl`, `px-4 py-3.5`, 14.5px, `CircleAlert` de 17px. O campo que a tela quer ligar a ele o aponta em `aria-describedby` (id fixo: `signin-error` em Entrar, `signup-error` no convite) sem `aria-invalid`: o erro não é do campo.
- **Usa:** `CircleAlert`; tokens `danger`, `danger-foreground`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP).

### AuthButton
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/AuthFields.tsx` (o botão) e `src/components/auth/authButton.ts` (`authButtonClass`, SEM `"use client"`: serve ao `<Link>` estilizado como botão em Server Component)
- **Propósito:** o botão do cartão de acesso: enviar, passkey, provedores, e o link-botão das telas sem formulário.
- **Como funciona:** `AuthButton`: props `{ tone?: "primary" | "alt"; icon?; pending?; blocked?; ...props do Button }`. `primary` (padrão) é o enviar de 54px com `mt-1` (`className="mt-0"` o tira); `alt` é o jeito alternativo de 52px em `accent`. `pending` = ESTA ação em curso (o `Loader2` de 18px gira em 0,8s, `motion-reduce:animate-none`, no lugar do `icon`; quem chama troca o texto: "Entrando…", "Trocando…", "Criando conta…"); `blocked` = OUTRA ação em curso (`opacity-50`). Os dois: `aria-disabled="true"` (nunca `disabled`: o foco fica no botão), cursor `progress` e o clique IGNORADO (`onClick` não roda; num `type="submit"` o `preventDefault` impede o envio). `authButtonClass(tone: "primary" | "surface" | "alt", className?) => string`: pílula Satoshi 700 sem a borda da base, ícone de 18px (traço 2.2) e gap 10; `primary` 54px/16px (`hover:brightness-[1.06]`), `surface` 54px/16px em `card` com hover `accent` ("Ir para a entrada"), `alt` 52px/15px em `accent` (`hover:brightness-[1.08]`). Outra altura entra pelo `className` (o twMerge troca o `h-*`): "Entrar" do convite indisponível `h-[50px]`, o link `Entrar` do convite `h-12`.
- **Usa:** `Button` (`default`/`accent`, `pill-md`), `buttonVariants`, `Loader2`, `cn`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); substitui o `Button size="lg"` e o `disabled` nativo das três telas (o botão em curso deixa de sair do foco).

### InviteSentence
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/InviteSentence.tsx` (server-safe)
- **Propósito:** a frase do convite ("Ana te convidou para o setor [Carga] como Operador.") com o setor num chip.
- **Como funciona:** props `{ details: Pick<InviteDetails, "role" | "sectorName" | "sectorColor" | "inviterName"> }`. Parte a frase com `inviteSentenceParts` (`src/features/invites/inviteSentence.ts`: antes, setor, depois; sem setor, a frase inteira vai em `before` e o componente devolve só o texto) e põe o nome do setor num chip de 30px (`bg-card`, `rounded-full`, Satoshi 700, `align-middle`) com a bolinha de 10px na cor do setor (`SECTOR_COLOR_BG[sectorColor]`: a cor é do setor, nunca da ordem; sem cor, sem bolinha, decorativa). O leitor de tela ouve a frase corrida. Vai como `lead` do `AuthHero` do convite. A cor vem de `findInviteByToken`, que passou a devolver `sectorColor` (um campo no select e no tipo `InviteDetails`, sem migração); `inviteSentence` segue devolvendo a mesma string de antes.
- **Usa:** `inviteSentenceParts`, `SECTOR_COLOR_BG`, `cn`; token `card`.
- **Histórico:** 2026-12-03 — criado nas telas de acesso refeitas (restyle do MVP); a frase deixa de ser o `CardDescription` de texto puro.

### SocialButtons
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/auth/SocialButtons.tsx`
- **Propósito:** o bloco "OU" dos jeitos alternativos de entrar: os botões "Continuar com Google/Facebook" (só dos provedores habilitados no env) e, antes deles, os `children` (a passkey de Entrar).
- **Como funciona:** `"use client"`; props `providers`, `onSelect`, `disabled` (há uma ação em curso, de qualquer jeito de entrar), `pendingProvider?` (o provedor cujo redirecionamento está em curso) e `children?` (outros jeitos que vêm ANTES dos provedores, no mesmo grupo). Coluna de gap 22 com o `AuthSeparator` e, embaixo, um grupo de gap 8 com os `children` e os provedores, na ordem recebida. Cada provedor é um `AuthButton tone="alt"` (52px, `accent`) com o logo colorido de 18px (`ProviderLogo`: SVG decorativo com `data-provider`, para o teste ver que o spinner tomou o lugar dele). Os paths e as cores oficiais do Google e do Facebook (`GOOGLE_LOGO`, `FACEBOOK_LOGO`) moram em `providerLogos.ts`: as cores são da MARCA de terceiros, sem tema, e num `.ts` o guarda `rawColors` (que só varre `.tsx`) não as vê (P141). Em curso, o provedor clicado troca o logo pelo spinner e os outros ficam `opacity-50`; todos com `aria-disabled` (o foco fica) e o clique ignorado. Sem provedores e sem `children`, não renderiza nada (o separador some junto).
- **Usa:** `AuthButton` (`alt`), `AuthSeparator`, `providerLogos.ts`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-12-03 — Telas de acesso refeitas (restyle do MVP): o `Button outline lg` vira o `AuthButton tone="alt"` com o logo do provedor (a versão anterior não tinha logo), o `FieldSeparator` vira o `AuthSeparator`, o `disabled` nativo passa a `aria-disabled` e entram `pendingProvider` e `children`; `providerLogos.ts` é novo.

### InviteUnavailable
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/auth/InviteUnavailable.tsx`
- **Propósito:** convite expirado, usado, cancelado ou inexistente.
- **Como funciona:** Server Component; `reason` (`expired`, `used`, `cancelled` ou `not_found`) numa `AuthSingleColumn` (560px): o tile de 64px (`rounded-3xl`, que na escala do projeto são 22px, `bg-card`, inclinado −4°, decorativo) com o ícone do motivo (`Clock`, `CheckCheck`, `X` ou `Search`; o motivo também está escrito), o `AuthHero` (título de `inviteMessages.ts`, 64px a partir de 960px em vez de 84; a frase de 17px/20px em `foreground` traz o texto do motivo seguido, em `muted-foreground`, de "Peça um novo convite a quem te convidou.") e o `Card variant="panel"` "Já tem conta?" com o link `Entrar` (para `/entrar`, `authButtonClass("primary")` de 50px com `LogIn` de 17px, 100% de largura no celular); sem formulário. O cartão não leva `role="region"` (o Biome recusa em `div`; o `Card panel` serve ao raio de 30).
- **Usa:** `AuthSingleColumn`, `AuthHero`, `authButtonClass`, `Card` (`panel`), `next/link`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-12-03 — Telas de acesso refeitas (restyle do MVP): saem o `Card*` de `max-w-md` e o link `outline lg`; entram a coluna única, o tile inclinado com o ícone do motivo, o `AuthHero` com o `h1` real e o cartão "Já tem conta?". O tile é o mesmo do `ResetPasswordForm` e está duplicado (P141).

### InviteSignup
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/auth/InviteSignup.tsx`
- **Propósito:** cadastro por convite (nome, e-mail, senha e social).
- **Como funciona:** `"use client"`; devolve um fragmento (o formulário e o bloco "OU" dos provedores, como irmãos): quem dá o espaço de 22px e o rodapé é o `AuthCard label="Criar conta"` da página (`/convite/[token]`). Estado controlado; `armInvite` antes de `signUp.email`/`signIn.social` (`requestSignUp: true`); erros do cadastro por `authFormError(errorCodeOf(erro))` (429 vira `RATE_LIMITED`), os de estado do convite vêm do `message` do `armInvite`. Campos: `AuthField` Nome e E-mail, `PasswordField` Senha (com o olho; a dica "Pelo menos 8 caracteres." some quando há erro de senha) e o `AuthButton` "Criar conta" ("Criando conta…" com spinner). `pending` é `"email" | provedor | null`: o botão clicado gira, os outros ficam apagados, todos `aria-disabled` (o foco fica) e o clique é ignorado (trava duplo clique). O erro de campo (`field` de `authFormError`) aparece sob o campo, com `aria-invalid` e `aria-describedby`; o resto vai em `AuthErrorBlock`; id fixo `signup-error` (um erro por vez). Com `USER_ALREADY_EXISTS*` mostra o link `Entrar` (para `/entrar`, 48px, `authButtonClass("alt")` com `LogIn`) logo abaixo do campo do e-mail. Os provedores são o `SocialButtons` (com `pendingProvider`).
- **Usa:** `AuthField`, `PasswordField`, `AuthErrorBlock`, `AuthButton`, `authButtonClass`, `SocialButtons`, `armInvite`, `authClient`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-11-26 — Fase 6 (Tarefa 8): o componente não muda; a página do convite válido (`/convite/[token]`) ganha um `CardFooter` com o `PrivacyLink`. 2026-12-03 — Telas de acesso refeitas (restyle do MVP): `Field*`, `Input`, `Button` e `buttonVariants` saem pelas peças `Auth*`, e o componente passa a devolver fragmento (o `Card` foi para a página, que agora é `AuthColumns` com o `AuthHero` "Você foi convidado", a frase em `InviteSentence`, o `AuthCard` e o `AuthCardFooter` com o `PrivacyLink`). Sem o avatar de quem convidou (a rota de avatar exige sessão) e a `PasskeyOffer` segue em `/bem-vindo` (P140). Nenhuma regra de cadastro mudou.

### SignInPanel
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/auth/SignInPanel.tsx`
- **Propósito:** tela de entrada (e-mail e senha, passkey, social).
- **Como funciona:** `"use client"`; devolve o `AuthCard label="Entrar"` (a página `/entrar` põe ao lado, fora do `Suspense`, o `AuthHero` "Entrar no Closery" com a frase "O acesso é só por convite."). Formulário de gap 18: `AuthField` do e-mail (`username webauthn`: o autofill de passkey vive nele, por isso o formulário vem primeiro), `PasswordField` da senha (com o olho), o `AuthErrorBlock` do erro e o `AuthButton` "Entrar" ("Entrando…" com spinner). Depois, o `SocialButtons` com a passkey ("Entrar com passkey", `AuthButton tone="alt"`) como `children`, antes dos provedores, e o `AuthCardFooter` com o `AuthNote` "Esqueceu a senha? Peça ao administrador um link para criar outra." (nunca "Esqueci a senha": não há e-mail, o link vem do admin) e o `PrivacyLink` (14.5px, `min-h-11` em qualquer largura). `pending` é o MÉTODO em curso (`"email" | "passkey" | provedor | null`, um por vez): o botão clicado gira, os outros ficam `opacity-50`, todos `aria-disabled` (o foco fica) e o clique é ignorado. Erro: só `INVALID_EMAIL` aparece sob o campo (`aria-invalid` e anel de erro); o resto vai em bloco entre a senha e o botão (`id="signin-error"`); nos dois casos o e-mail aponta a mensagem em `aria-describedby`. Autofill condicional de passkey no mount (silencioso, não trava botões); social com `requestSignUp: false`; erro inicial de `?error=`; erros por `authFormError(errorCodeOf(erro))`/`passkeyErrorCode`.
- **Usa:** `AuthCard`, `AuthCardFooter`, `AuthNote`, `AuthField`, `PasswordField`, `AuthErrorBlock`, `AuthButton`, `SocialButtons`, `PrivacyLink`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-11-26 — Fase 6 (Tarefa 5): aviso de senha esquecida no rodapé. 2026-11-26 — Fase 6 (Tarefa 8): o rodapé termina com o `PrivacyLink` (`Privacidade e seus dados`), depois de `O acesso é só por convite.` e de `Esqueceu a senha? Peça ao administrador um link para criar outra.`. 2026-11-26 — revisão final da Fase 6: o `Usa:` passa a citar o `PrivacyLink`. 2026-12-03 — Telas de acesso refeitas (restyle do MVP): o `Card` com o `CardTitle` vira o `AuthCard`, e o título e a frase "O acesso é só por convite." vão para o `AuthHero` da página (saem do rodapé, que fica com o aviso da senha esquecida e o `PrivacyLink`); `pending` deixa de ser booleano e vira o método em curso; o `disabled` nativo passa a `aria-disabled`. Nenhuma regra de autenticação mudou. 2026-12-03 — Modo demo (DM-C): prop opcional `demo: { onVisitor, onCreateAccount, focusEmail? }` (tipo `DemoSignIn`). Sem ela o componente é idêntico ao de antes. Com ela: o `DemoNote` no topo ("demonstração pública"), o `AuthButton tone="alt"` "Entrar como visitante" ("Entrando…" enquanto roda) como primeiro filho do `SocialButtons`, antes da passkey, a nota da senha esquecida trocada por `DEMO_FORGOT_NOTE` e o `DemoSwitchPrompt` "Ainda não tem conta? Criar conta" no rodapé. `pending` ganha o método `"visitor"`: enquanto ele roda, e-mail, passkey e social ficam travados como em qualquer método; a falha mostra o `message` da action no bloco de erro de sempre e o sucesso faz `router.push(destino)` e `router.refresh()`. Quem monta a prop é o `DemoAuthPanel`.

### ResetPasswordForm
- **Status:** ✅ pronto (2026-11-26)
- **Local:** `src/components/auth/ResetPasswordForm.tsx` (página estática `src/app/(auth)/redefinir-senha/page.tsx`)
- **Propósito:** a pessoa criar a senha nova com o link que o administrador mandou.
- **Como funciona:** `"use client"`; `takeTokenFromLocation(location, history)` lê o token do **fragmento** (`#token=`, 16 a 256 caracteres `A-Za-z0-9_-`) e apaga o fragmento da barra com `history.replaceState`; o fragmento nunca chega ao servidor (fora do log e do `Referer`). Quatro fases. **Lendo** e **formulário** são `AuthColumns` com o `AuthHero` ("Criar uma senha nova", "Use pelo menos 8 caracteres.") e o `AuthCard label="Redefinir senha"` (não "Senha nova": o rótulo do campo já é esse e o `getByLabel` por substring casaria os dois), com `aria-busy` só em "lendo" e o `AuthCardFooter` com o `AuthNote` "Ao trocar a senha, todos os acessos abertos são encerrados." nas duas. **Sem token** ("Link incompleto") e **feito** ("Senha alterada"; não entra sozinho, as sessões foram revogadas) são `AuthSingleColumn` de 720px com o tile de 64px (`rounded-[22px]`, inclinado −4°, decorativo: `warning` com `Unlink` ou `success` com `Check`), o `AuthHero` e o link-botão (`authButtonClass`: `surface` "Ir para a entrada", `primary` "Entrar"; 100% de largura no celular). "Lendo o link" é um esqueleto de quatro formas em `accent` que pulsa (1,4s; parado com movimento reduzido). Formulário: `PasswordField` "Senha nova" (com o olho; `autoComplete="new-password"`, 8 a 128; a regra dos 8 caracteres entra como `hint`: a bolinha `accent` vira `success` com `Check` e o texto passa de "N de 8 caracteres" a "8 caracteres ou mais"; o campo a recebe em `aria-describedby`) e o `AuthButton` "Trocar a senha" ("Trocando…" com spinner, `aria-disabled`, clique ignorado). Chama `authClient.resetPassword({ newPassword, token })` e `authFormError(errorCodeOf(error))` decide onde o erro aparece: o de senha (`PASSWORD_TOO_SHORT`/`PASSWORD_TOO_LONG`) fica sob o campo, com `aria-invalid`, e some ao editar a senha; o resto (`INVALID_TOKEN`, `RATE_LIMITED`, exceção de rede) vai em `AuthErrorBlock` entre o campo e o botão, e o campo só o aponta em `aria-describedby`. Em StrictMode o segundo efeito não acha o fragmento e não zera o token. Sem "Confirmar senha nova" e sem checagem de tamanho no cliente além do `minLength` nativo (P139).
- **Usa:** `AuthColumns`, `AuthSingleColumn`, `AuthHero`, `AuthCard`, `AuthCardFooter`, `AuthNote`, `PasswordField`, `AuthErrorBlock`, `AuthButton`, `authButtonClass`, `authClient`, `authFormError`, `errorCodeOf`.
- **Histórico:** 2026-11-26 — criado na Fase 6 (Tarefa 5). 2026-11-26 — revisão final da Fase 6: a lista de `Usa:` passa a citar `errorCodeOf` (o componente já o usava). 2026-12-03 — Telas de acesso refeitas (restyle do MVP): o `Card*` de `max-w-md` e o `Input` saem pelas peças `Auth*` e o `PasswordField` (com o olho e a regra dos 8 caracteres); o erro de tamanho passa a ficar sob o campo e o resto em bloco; `page.tsx` não mudou. O "Confirmar senha nova" do handoff e o código `PASSWORD_MISMATCH` não entraram (P139); o tile de status está duplicado com o do `InviteUnavailable` (P141).

### PasskeyOffer
- **Status:** ✅ pronto (2026-11-20)
- **Local:** `src/components/auth/PasskeyOffer.tsx`
- **Propósito:** oferta de passkey em `/bem-vindo`.
- **Como funciona:** `"use client"`; "Criar passkey" (toast "Passkey criada." e vai para `/`);
  "Agora não" é `<Link className={buttonVariants()}>` (role link), `ghost` com hover local no
  escuro: `dark:hover:bg-input/50` no lugar do `dark:hover:bg-accent/50` do `ghost` (o `cn` troca
  um pelo outro), porque o rodapé já é `accent/50` (1,26:1 sobre o rodapé no escuro; no claro o
  `hover:bg-accent` do `ghost`, 1,11:1); erros por `passkeyErrorCode(…, "register")` +
  `authFormError`.
- **Usa:** `Card*`, `Button`, `buttonVariants`, `FieldError`, `sonner`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-11-26 — Fase 6 (Tarefa 8): a descrição diz que a passkey é a forma mais rápida de entrar e que a recuperação é pelo administrador (`A passkey é a forma mais rápida de entrar: você usa a digital, o rosto ou o PIN do aparelho, sem digitar senha. Se esquecer a senha, peça ao administrador um link para criar outra.`); botões e comportamento iguais. 2026-11-28 — P109 (revisão final do PR B, B-2): o hover do "Agora não" quase não se via no escuro (`accent/50` do `ghost` sobre o rodapé `accent/50`, 1,04:1; o `accent` opaco sugerido daria 1,09:1); hover local `dark:hover:bg-input/50`, o mesmo do `outline` no escuro (1,26:1). Medido no `themeContrast.test.ts`, que renderiza o componente e lê as classes do cartão, do rodapé e do link (hover ≥ 1,1:1 e texto ≥ 4,5:1 nos dois temas; casos negativos do `ghost` puro e do `accent` opaco), e afirmado no `PasskeyOffer.test.tsx`. 2026-12-03 — Modo demo (DM-C): prop opcional `demo` (padrão `false`) troca só a descrição por `DEMO_PASSKEY_NOTE` (a recuperação por link do administrador não vale na demonstração); botões, erros e destino não mudam. Quem passa é o `/bem-vindo`, que lê o modo depois de `connection()`.

### PrivacyLink
- **Status:** ✅ pronto (2026-11-26)
- **Local:** `src/components/privacy/PrivacyLink.tsx`
- **Propósito:** o link `Privacidade e seus dados` para a página pública `/privacidade`.
- **Como funciona:** Server Component (sem estado); `<Link href="/privacidade">` com `className` opcional (`cn`). Fica sozinho numa linha, então usa o padrão do link solto (`max-md:inline-flex max-md:min-h-11 max-md:items-center`, ui-rules §1.4). Aparece em três lugares: o rodapé do `SignInPanel` (`/entrar`), o `AuthCardFooter` do convite válido (`/convite/[token]`) e `/conta` (no `SessionCard`, depois de "Sair", com `className="inline-flex min-h-11 w-full items-center justify-center text-[14.5px]"`: linha própria, centrada, de 44px em qualquer largura). Não aparece no convite inválido nem dentro do shell (`/privacidade` é pública e tem o próprio controle `Voltar`, o `BackLink`).
- **Usa:** `next/link`, `cn`.
- **Histórico:** 2026-11-26 — criado na Fase 6 (Tarefa 8). 2026-11-26 — revisão final da Fase 6: o `Usa:` do `SignInPanel` passa a citá-lo; o controle de volta da página é o `BackLink`. 2026-12-03 — Telas de acesso refeitas (restyle do MVP): na Entrar e no convite o `className` é `inline-flex min-h-11 items-center text-[14.5px]` (44px de altura em qualquer largura e 14.5px; o twMerge troca o `text-sm`), dentro do `AuthCardFooter`. 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): o componente não muda; o `SessionCard` da Conta o passa a pôr com o `className` acima (o twMerge troca o `text-sm` e o `w-fit`).

### BackLink
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/privacy/BackLink.tsx`
- **Propósito:** o controle `Voltar` da página pública `/privacidade` (no cabeçalho, em pílula, e no fim do artigo, em link sublinhado); leva a pessoa para onde ela estava (o convite, `/entrar`, `/conta`), sem perder o convite aberto.
- **Como funciona:** `"use client"`; um `<Link href="/entrar">` sempre presente (funciona sem JavaScript e é o destino de quem abriu a página direto, sem histórico). No clique simples, se `window.history.length > 1`, cancela o link e chama `router.back()`; clique com Ctrl/Cmd/Shift/Alt ou outro botão segue o link (abrir em outra aba), como no `next/link`. Duas formas pela prop `variant?: "pill" | "text"` (padrão `text`), com a mesma lógica de histórico. `pill` é o botão do cabeçalho: `buttonVariants({ variant: "surface", size: "pill-sm" })` (44px, `bg-card`) com `pl-3.5 text-[15px]` e o `ArrowLeft` de 17px (traço 2.2, decorativo: `aria-hidden`); entra no `PublicHeader` pela prop `action`. `text` é o link sublinhado de 15px do fim do artigo, sozinho numa linha: `inline-flex min-h-11 min-w-11 w-fit self-start` em QUALQUER largura (antes o alvo de 44px era só `max-md`; ui-rules §1.4; o texto é curto, então também tem largura mínima), sem ícone. Só tokens, claro e escuro. A página continua estática (`○ /privacidade`).
- **Usa:** `next/link`, `useRouter` (`next/navigation`).
- **Histórico:** 2026-11-26 — criado na revisão final da Fase 6; substitui o link `Voltar para a entrada`, que levava quem veio do convite para `/entrar` (que não cria conta). 2026-11-26 — re-revisão da Fase 6: o clique com modificador não é mais interceptado. 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): a prop `variant` (`pill` no cabeçalho e `text`, o de antes, no fim da página: agora há DOIS "Voltar" em `/privacidade`, o do `banner` e o do artigo) e o alvo de 44px do `text` em qualquer largura. O E2E de `e2e/publico.spec.ts` acha o do cabeçalho por `getByRole("banner")`.

### PrivacyIndex
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/privacy/PrivacyIndex.tsx` (`"use client"`)
- **Propósito:** o índice "Nesta página" da Privacidade: um link por seção.
- **Como funciona:** props `{ items: readonly { id, title }[] }`. `<nav aria-label="Nesta página">` em `bg-card`, `rounded-[28px]` (arbitrário: P145), `p-2`, gap 2px; só aparece a partir de 1000px de viewport (`hidden … min-[1000px]:flex`: abaixo disso a página é uma coluna e o índice sai da árvore de acessibilidade por `display: none`, não por JS). Cada link é uma âncora de verdade (`<a href="#privacidade-<id>">`, `privacySectionId`): 44px de altura, `rounded-full`, `px-4`, 15px/500, hover `bg-accent`, foco com `ring-3 ring-ring/50`, e o número ("01"…) em Geist Mono 12px, decorativo (`aria-hidden`): o nome do link é só o título. É ilha de cliente só por causa do clique: o clique simples faz `preventDefault` e `scrollIntoView` suave até a seção (`auto` com `prefers-reduced-motion`; a folga de 24px é o `scroll-mt-6` da seção), sem mexer no endereço. Com a âncora pura cada clique empilhava uma entrada no histórico e o "Voltar" (`BackLink`, `router.back()`) passaria a desfazer rolagens em vez de levar a pessoa de volta ao convite. Clique com modificador, botão diferente do esquerdo ou seção ausente seguem o href.
- **Usa:** `privacySectionId` (`privacyAnchors.ts`); tokens `card`, `accent`, `muted-foreground`, `ring`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP).

### PrivacySectionBlock
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/privacy/PrivacySectionBlock.tsx` (server-safe)
- **Propósito:** uma seção do artigo da Privacidade, com o número, o título, os parágrafos e a lista.
- **Como funciona:** props `{ section: PrivacySection; number: string; last?: boolean }`. `<section id="privacidade-<id>" aria-labelledby="privacidade-<id>-titulo">` em coluna de gap 14px, `scroll-mt-6` (a folga do índice). As seções se separam por um filete de cima (`border-t border-border`) com `pt-7` (`pt-9` a partir de 760px de viewport); a ÚLTIMA ("Seus direitos e contato", `last`) vai num cartão `bg-card` de `rounded-[34px]` (o mesmo raio arbitrário do `AuthCard`: P145), `px-5 py-6` (`px-8 py-[30px]` a partir de 760), sem o filete. O `h2` é Satoshi 900 de 24px (28px a partir de 760), `-0.03em`, com o número em Geist Mono 13px, decorativo (`aria-hidden`): o nome da região e do título é só o título da seção. Parágrafos em `<p>`; a lista `<ul>` tem gap 10px e o ponto de 6px (`bg-foreground`, decorativo). Nas listas "Quem vê" e "Onde ficam" (`quem-ve` e `onde`) o item é "Rótulo: texto" e o rótulo sai em negrito (600), cortado no primeiro ": "; as outras listas têm frases soltas (o "Como você entra: …" da primeira não é rótulo). O texto vem de `privacyContent.ts` sem mudança: aqui só se escolhe o desenho (o `textContent` de cada item é o de antes).
- **Usa:** `privacySectionId`, `privacyTitleId`, `cn`; tokens `card`, `border`, `muted-foreground`, `foreground`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP); substitui as seções em `<h2>`, `<p>` e `<ul>` soltos de `privacidade/page.tsx`. O `h2` perdeu o `id` antigo `privacidade-<id>`, que passou à `<section>` (nada o usava).

### privacyAnchors
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/privacy/privacyAnchors.ts`
- **Propósito:** os `id` das seções da Privacidade, num arquivo só para a página (servidor) e o índice (cliente) não divergirem.
- **Como funciona:** `privacySectionId(id)` devolve `privacidade-<id>` (o `id` da `<section>` e o destino do índice) e `privacyTitleId(id)` devolve `privacidade-<id>-titulo` (o `id` do `h2`, ligado por `aria-labelledby`).
- **Usa:** nada.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP).


### PasskeyManager
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/auth/PasskeyManager.tsx`
- **Propósito:** lista, cria e remove passkeys em `/conta`.
- **Como funciona:** `"use client"`; `authClient.useListPasskeys()` (atualiza sozinho pelo sinal
  do plugin); estados carregando/vazio/erro com "Tentar de novo"; remover = botão de ícone com
  `aria-label` + Tooltip "Remover passkey"; ações travadas enquanto pendentes; toasts. Visual da Conta: `<section aria-labelledby="passkeys-title">` com `Card variant="panel"`; `h2` "Passkeys" (Satoshi 900, 24px) e, na mesma linha, o `Button accent pill-sm` (44px) "Criar passkey" com `Plus`. Cada passkey é uma linha `rounded-[22px] bg-accent` com o círculo de 40px em `bg-card` e o `KeyRound` (decorativos), o nome (15px/600, truncado, "Passkey" se faltar) e "Criada em dd/mm/aaaa" em Geist Mono 12.5px (`formatPasskeyDate`: `dateStyle: "short"`, fuso de São Paulo; era "15 de mar. de 2026"); o remover é `ghost` `icon-pill` (44px) com `Trash2` e tooltip, e o hover pinta de `danger`. Vazio ("Nenhuma passkey ainda."), erro com "Tentar de novo" (`accent pill-sm`), esqueleto (`data-testid="passkeys-loading"`, `aria-busy`, `rounded-[22px]`), toasts e a lógica não mudaram. É o terceiro cartão da Conta, em largura inteira, abaixo do `ProfileCard` e do `SessionCard`; o `ActiveSessions` vem logo depois.
- **Usa:** `Card` (`panel`), `Button` (`accent` `pill-sm`, `ghost` `icon-pill`), `Tooltip*`, `Skeleton`, `AuthFieldError`, `formatPasskeyDate`, `sonner`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): o cartão, as linhas, os botões e a data em `dd/mm/aaaa` (`passkeyDate.ts`); o `FieldError` vira o `AuthFieldError`. Nenhuma regra de passkey mudou.

### SignOutButton
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/auth/SignOutButton.tsx`
- **Propósito:** botão "Sair".
- **Como funciona:** `"use client"`; `authClient.signOut()` → `/entrar` + `router.refresh()`; erro
  mostra o fallback no `AuthFieldError`. Visual da Conta: `Button danger-soft pill` (48px) em 100% de largura, com o `LogOut` de 17px (traço 2.2, decorativo) e o texto em Satoshi 700/15px; `disabled` enquanto sai (a lógica é a de antes). Vive no `SessionCard`.
- **Usa:** `Button` (`danger-soft`, `pill`), `AuthFieldError`, `authFormError`, `LogOut`.
- **Histórico:** 2026-11-20 — criado na Fase 1. 2026-12-03 — Privacidade, erro e Conta refeitos (restyle do MVP): de botão padrão a `danger-soft` `pill` com ícone e 100% de largura; o `FieldError` vira o `AuthFieldError`.

### ProfileCard
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/account/ProfileCard.tsx` (`"use client"`)
- **Propósito:** o "Seu perfil" da Conta: o avatar da pessoa, o papel, o nome e o e-mail, e os dois controles que abrem o editor de avatar num diálogo (`AvatarEditorDialog`). É o único lugar da Conta que muda o perfil: o nome só se escolhe no primeiro acesso.
- **Como funciona:** props `{ name, email, role: Role, avatarSrc, avatar: AvatarCombo | null, taken: StoredAvatar[] }`. `<section aria-labelledby="profile-title">` com um `h2 sr-only` "Seu perfil" (o nome da pessoa é um `<p>`, não um título: o E2E acha `heading "Conta"` por substring) e um `Card variant="panel"` com `rounded-[34px]` por `className` (nem `panel` nem `feature` têm 34; mesmo caminho do `AuthCard`), `overflow-visible` (a sombra do avatar não pode ser cortada), em linha com gap 36 e padding 32/40/32/32 (no celular, coluna centralizada, gap 22 e padding 30/22/24). O avatar é o `UserAvatar size={84}` (o maior que ele tem) ampliado por `className` para 188px (160 no celular), `rounded-[40px]`, `p-1.5`, imagem `[&>img]:rounded-[34px]` (é SVG, acompanha o raio), inclinação de −4° e `shadow-toast` (o token mais próximo da sombra do protótipo; cor crua não entra em `.tsx`: P144). **Os controles:** o próprio avatar é um botão (`aria-label` "Editar avatar", ou "Criar avatar" sem avatar, com `aria-haspopup="dialog"`, `aria-expanded` e o tooltip com o mesmo nome) com o selo de lápis de 44px (`bg-primary`, anel de 4px `ring-card`, `rotate-4`, passado como `children` do `UserAvatar`); no hover ele desentorta e cresce 1,03 pelas propriedades CSS `rotate` e `scale` (somam à inclinação de −4° do `transform`) e, com movimento reduzido, fica parado; o foco visível é o anel do grupo `group/avatar`. O botão de texto (`Button` `pill`, 46px) é "Editar avatar" (`accent`, `Pencil`) ou, sem avatar, "Criar avatar" (primário, `Plus`). Os dois abrem o mesmo diálogo e o foco volta ao que foi apertado (`opener` ref + `finalFocus`). `avatar` e `taken` (as combinações das outras pessoas) vêm de `loadProfileFormData` na página; salvar no diálogo revalida o grupo (app) e o cartão e a sidebar trocam a imagem sem recarregar (o `?v=` da URL muda). O chip do papel é mono (Geist Mono 11.5px, 26px de altura, `bg-accent`): ADMIN para `admin` e COLEGA para `operator`, como na sidebar. O nome é Satoshi 900 de 44px (36 no celular), `[overflow-wrap:anywhere]`; o e-mail, 16px em `muted-foreground`. `avatarSrc` vem pronto de quem chama (`avatarUrl(userId, authz.avatarVersion)` na página: a URL da rota `v2`, com o `?v=` que troca a imagem quando a pessoa salva o avatar novo).
- **Usa:** `UserAvatar` (com `children`), `AvatarEditorDialog`, `Button` (`pill`, `accent`), `Card` (`panel`), `Tooltip`, `Role`; tokens `accent`, `primary`, `card`, `muted-foreground`, `shadow-toast`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP); a página `(app)/conta/page.tsx` passa a ser o `PageHero title="Conta"` (fora do `<Suspense>`: o título estático aparece na primeira resposta) e a grade `ProfileCard` + `SessionCard` (`@min-[900px]/main:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]`, uma coluna abaixo) com o `PasskeyManager` embaixo, em largura inteira. Saíram o editor de avatar e as sessões ativas, por decisão do dono (P144). 2026-12-03 — Configurar perfil: a página da Conta ganhou o `ProfileSetup` em `mode="edit"` (nome e avatar). 2026-12-03 — Conta (avatar em diálogo, "igual no handoff"): o cartão "Editar perfil" e o `mode="edit"` saem; o `ProfileCard` vira client, o avatar vira botão com o selo de lápis e ganha o botão "Editar avatar" / "Criar avatar", que abrem o `AvatarEditorDialog`; a página passa `avatar` e `taken` e mostra o `NoAvatarNotice` entre o topo e as passkeys quando a pessoa não tem avatar. O nome não se edita mais depois do primeiro acesso.

### SessionCard
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/account/SessionCard.tsx` (server-safe; o `SignOutButton` é o único pedaço de cliente)
- **Propósito:** o "Sessão" da Conta: com quem a pessoa entrou, o "Sair" e o link de privacidade.
- **Como funciona:** props `{ email }`. `<section aria-labelledby="session-title">` com um `Card variant="panel"` de `rounded-[34px]`: o `h2` "Sessão" (Satoshi 900, 24px, `-0.02em`), "Você entrou como {email}." (15px, `muted-foreground`, `[overflow-wrap:anywhere]`), um espaçador flexível (`aria-hidden`, `flex-1`) que mantém o "Sair" embaixo quando o cartão ao lado é mais alto, o `SignOutButton` e o `PrivacyLink` (linha própria de 44px em qualquer largura, 14.5px, centrada, por `className`). Sem o bloco do aparelho atual (P144); as sessões ativas vivem no `ActiveSessions`, logo abaixo das passkeys.
- **Usa:** `Card` (`panel`), `SignOutButton`, `PrivacyLink`; token `muted-foreground`.
- **Histórico:** 2026-12-03 — criado em Privacidade, erro e Conta refeitos (restyle do MVP); o "Sessão" de antes era o texto e o botão soltos da página.

### ActiveSessions
- **Status:** ✅ pronto (2026-12-08)
- **Local:** `src/components/account/ActiveSessions.tsx` (`"use client"`)
- **Propósito:** o "Sessões ativas" da Conta: os aparelhos em que a conta da pessoa está aberta, com o "Encerrar" de cada um e o "Encerrar as outras sessões".
- **Como funciona:** props `{ sessions: ActiveSessionRow[]; canRevoke: boolean }` (os tipos de `features/sessions/types.ts`; a página os lê de `loadActiveSessions(db, authz, sessionId, now)` e os espalha: `<ActiveSessions {...activeSessions} />`). O `lastAccess` já vem formatado do servidor: o cartão só o exibe. `<section aria-labelledby="active-sessions-title">` com `Card variant="panel"` (raio 30, padding 26 e 20 no celular, gap 14): o `h2` "Sessões ativas" (Satoshi 900, 24px) e, à direita na mesma linha de base, o contador `pluralize(n, "sessão", "sessões")` (Geist Mono 13px, `muted-foreground`); o texto auxiliar "Os aparelhos em que sua conta está aberta. Encerre o que você não reconhece." (14,5px, `muted-foreground`); e o `<ul>` de linhas iguais às das passkeys (`rounded-[22px] bg-accent`, `py-3 pr-2.5 pl-3.5`, gap 14): o círculo de 40px em `bg-card` com o `Laptop` ou o `Smartphone` de 18px (pelo `kind`; decorativos), o nome do aparelho (15px/600, `truncate`) com, na sessão atual, o `Badge success sm` "Este aparelho" (Geist Mono 11px/500), e o meta em Geist Mono 12px "{lastAccess} · IP {ip}" (sem IP: "IP não registrado"; `[overflow-wrap:anywhere]` para o IPv6). **O "Encerrar":** `Button ghost pill-sm` de 40px (44 no celular), `muted-foreground`, hover em `bg-danger` / `text-danger-foreground` (como o remover da passkey; `aria-expanded` com o mesmo par), `aria-label` "Encerrar sessão de {label}"; só nas linhas NÃO atuais e só com `canRevoke`. Tem texto visível, então não leva tooltip. Abre o `ConfirmDialog` ("Encerrar esta sessão?" / "{label} sai da sua conta e vai precisar entrar de novo." / "Encerrar sessão", `danger-solid`); o `onConfirm` chama `revokeSessionAction({ sessionId })` e, em `ok`, `toast.success(SESSION_REVOKED_TOAST)`; a falha fica dentro do diálogo e não há toast. **O "Encerrar as outras sessões":** `Button danger-soft pill` de 46px com `LogOut` de 16px, `w-fit` no desktop e 100% abaixo de `md`; só com `canRevoke` e pelo menos uma sessão não atual. Confirmação "Encerrar as outras sessões?" / "Os outros aparelhos saem da sua conta e vão precisar entrar de novo. Este continua conectado." / "Encerrar sessões" (`danger-solid`); chama `revokeOtherSessionsAction()` e, em `ok`, `toast.success(othersRevokedToast(count))`. **Sem o botão:** com `canRevoke` falso (a conta compartilhada da demonstração) entra a nota `PROTECTED_SESSIONS_MESSAGE` no lugar dos botões e a lista continua; com `canRevoke` e só a sessão atual, "Só este aparelho está conectado." (14px, `muted-foreground`). As actions revalidam o grupo (app): depois de `ok` a página renderiza de novo com a lista nova, e o componente não chama `router.refresh()`. Sem animação nova.
- **Usa:** `Card` (`panel`), `Badge` (`success`, `sm`), `Button` (`ghost` `pill-sm`, `danger-soft` `pill`), `ConfirmDialog`, `pluralize`, `sonner`, `revokeSessionAction` e `revokeOtherSessionsAction` (`app/(app)/conta/actions.ts`), os textos de `features/sessions/messages.ts`; tokens `accent`, `card`, `success`, `danger`, `muted-foreground`.
- **Histórico:** 2026-12-08 — criado (P144, as sessões ativas da Conta, antes fora do restyle). O quarto cartão da Conta, em largura inteira, depois do `PasskeyManager`; o esqueleto do `AccountFallback` ganhou o bloco dele (raio 30).


### Cadastros do admin — `src/components/admin/*` (Fase 2)

Estes são a base das telas `/admin/setores`, `/turnos`, `/itens`, `/destinos` e `/equipe`. "Server-safe" = sem `"use client"`. Antes de criar outro componente de lista ou formulário de cadastro, estenda estes.

### EmptyState
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/admin/EmptyState.tsx` (server-safe)
- **Propósito:** lista vazia que explica o que é e oferece o próximo passo (ui-rules §3).
- **Como funciona:** caixa tracejada com `<h2>`, descrição e, opcional, `action` como `<Link className={buttonVariants({ variant: "outline" })}>` (role link).
- **Usa:** `buttonVariants`, `next/link`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-11-28 — Visual de Passagens (Task 12): `visual="card"`. 2026-12-01 — Fechamento do visual de Passagens (Task 4): a variante `card` e o `avatarSrc` saem; o cartão grande de Passagens é o `EmptyCard` (`app-shell/`). A caixa tracejada voltou à forma de antes, sem mudar o que desenha. 2026-12-03 — Restyle do MVP da Equipe (N1): a Equipe passa ao `CadastroEmpty`; o `EmptyState` segue no Dashboard e no Início.

### InactiveBadge
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/InactiveBadge.tsx` (server-safe)
- **Propósito:** selo "Inativo" (nada se apaga; só desativa).
- **Como funciona:** `<Badge variant="outline">Inativo</Badge>` com contorno `--border`, Geist Mono 10,5px em maiúsculas por CSS e `muted-foreground`; sempre texto, nunca só cor.
- **Usa:** `Badge` (variante `outline`), tokens `border` e `muted-foreground`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-11-27 — Task 15 (legibilidade): variante `neutral` (era `secondary`, igual ao card na paleta nova: a pílula sumia na linha). 2026-12-02 — Restyle do MVP de Destinos (M1): o selo vira `Badge variant="outline"` com contorno de 1px `--border`, 22px de altura, Geist Mono 10,5px em maiúsculas por CSS (o texto segue "Inativo") e `muted-foreground` (6,02:1 no cartão); sem fundo. Vale para todas as telas que o usam (a `neutral` com `accent` saiu).

### Pagination
- **Status:** ✏️ estendido (2026-12-01)
- **Local:** `src/components/admin/Pagination.tsx` (server-safe)
- **Propósito:** paginação das listas (toda lista é paginada).
- **Como funciona:** `<nav aria-label={label}>` (`label` opcional, padrão "Paginação"; a Equipe usa "Paginação dos convites pendentes" e "Paginação das pessoas" para as duas listas terem nomes distintos) com "Anterior", "Página {n} de {m}" (`tabular-nums`) e "Próxima"; `param` (padrão `pagina`; `convites` na Equipe) e `params` preservam os demais parâmetros da URL via `buildPageHref`; página 1 remove o parâmetro. Na borda o lado sem destino é um `<Button type="button" variant="outline" disabled>` (botão desativado, nem link nem texto solto). Com `pageCount <= 1` renderiza `null`. A variante numerada continua Server Component, mas os números e as setas são a ilha cliente `PaginationControls` (escopo otimista, rolagem ao topo, tooltip no celular); a compacta não a usa.
- **Usa:** `PaginationControls` (só na numerada), `Button`, `buttonVariants`, `buildPageHref`, `next/link`, `pageWindow` de `features/admin/pagination` (só na variante numerada).
- **Histórico:** 2026-11-21 - criado na Fase 2. 2026-11-24 - Fase 4 (Tarefa 3, P29): prop `label` e desativado como `<Button disabled>`. 2026-11-28 - Visual de Passagens (Task 5): `variant="numbered"` opt-in, "Mostrando a–b de N", botões numerados com `aria-current` e `aria-label`, reticências e "{p} de {n}" no celular; a compacta segue intacta. 2026-12-01 - Fechamento de Passagens (Task 1): `pageWindow` mora em `features/admin/pagination.ts`; o desenho não muda. 2026-12-01 - Fechamento do visual de Passagens (Task 19): a numerada passa a usar a ilha PaginationControls (números 40x40 com 2px entre eles, setas de 44 só ícone com tooltip abaixo de 860, desabilitada aria-disabled focável a .35, 'Mostrando a-b de N' também no celular, 'p de n' em foreground, rolagem da janela ao topo e escopo otimista); a compacta segue Server Component e intacta. 2026-12-01 - Fechamento de Passagens (Task 25): a numerada usa a ilha cliente PaginationControls; Status com a data de hoje. 2026-12-02 — Solicitações refeita (passe de pixel): a Tabela com linha de 84, selos com padding de 8 e paginação a 24.

### PaginationControls
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/admin/PaginationControls.tsx` (client)
- **Propósito:** a ilha cliente da paginação numerada: os números e as setas Anterior/Próxima.
- **Como funciona:** `PaginationPageLink` (40×40 mínimo, Satoshi 700 14px `tabular-nums`, a atual em `primary` com `aria-current="page"`) e `PaginationArrow` (40px no desktop; 44×44 só ícone abaixo de 860, com o texto `sr-only`). O clique primário sem modificador faz `preventDefault`, `startTransition` do `useScopedTransition` (a lista fica a .6 até a resposta), `router.push(href, { scroll: false })` e `window.scrollTo({ top: 0 })` suave, ou na hora com `prefers-reduced-motion` (lido dentro do handler); Ctrl, Cmd, Shift, Alt e botão do meio seguem o navegador. Seta sem destino é `<button aria-disabled="true">`, focável, sem `disabled`, a opacidade .35 (`opacity-35`). Tooltip com o nome da ação só abaixo de 860 (`open` controlado, mídia lida no handler), também na desabilitada.
- **Usa:** `Link`, `useRouter`, `useScopedTransition`, `Tooltip`, `cn`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 19): componente novo.

### SectorSwitcher
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/SectorSwitcher.tsx` (server-safe)
- **Propósito:** as abas de setor das telas por setor (Turnos e Itens), escolhidas pela URL (`?setor=<id>`).
- **Como funciona:** `<nav aria-label="Setor">` com um link por setor ativo (`href` `{pathname}?setor={id}`, `aria-current="page"` no escolhido). Linha rolável na horizontal (`ul` `relative`, `overflow-x-auto`, barra escondida, sem rolagem da página; no celular vai de ponta a ponta da tela, com os 16px de padding devolvidos por dentro): cada aba é uma pílula de 44px (`buttonVariants` `pill-sm`, gap 9, `pl-3.5 pr-4`, Satoshi 15/700) com a bolinha de 10px na cor do setor (`SECTOR_COLOR_BG`, `aria-hidden`) e o nome. A ativa é `default` (`bg-primary text-primary-foreground`, sem escurecer no hover); as outras, `surface` (`bg-card`, hover `accent`). Sem contador. O nome acessível do link é só o nome do setor. Navegação real (link): funciona sem JS e preserva o histórico. Não rola a aba ativa para a vista ao montar (fica para depois do MVP).
- **Usa:** `buttonVariants`, `next/link`, tipo `SectorChoice`, `SECTOR_COLOR_BG`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-12-02 — Restyle do MVP de Turnos (M3): restilizado no lugar (Itens herda): pílulas de 44px com a bolinha do setor, ativa `primary`, as outras `card`, linha rolável; mesmo `<nav>`, mesmos `href`s, `aria-current` e nome acessível (o `e2e/prefetch.spec.ts` e o `chooseSector` dependem disso). Sem prop nova: `SectorChoice` já traz a cor.

### MoveButtons
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/MoveButtons.tsx` (client)
- **Propósito:** ordem de turnos e itens por botões ↑ ↓ (D-F2-3), sem arrastar.
- **Como funciona:** dois botões `icon` (círculos de 36px, 44 abaixo de 860) em `variant="accent"` com `ChevronUp`/`ChevronDown`, `aria-label` "Subir {nome}"/"Descer {nome}" e tooltip "Subir"/"Descer"; desabilitados na borda (`canMoveUp`/`canMoveDown`) e enquanto `pending`. A API e o comportamento não mudam.
- **Usa:** `Button`, `Tooltip*`, `SortDirection`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-12-02 — Restyle do MVP de Turnos (M3): restilizado no lugar (Itens herda): `outline` vira `accent`, que se separa do cartão da lista. 2026-12-02 — Restyle do MVP de Itens (M4): sem mudança; em Itens vem pelo `ItemMoveControls`, na coluna ORDEM, longe das ações.

### SelectField
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/SelectField.tsx` (client)
- **Propósito:** escolha de um conjunto maior (setor, unidade) com o seletor do aparelho; com `picker="popup"`, com o `Select` do app (a lista em popover dos filtros de Passagens).
- **Como funciona:** `Field` + `FieldLabel htmlFor` + `NativeSelect` + `FieldDescription` + `FieldError` (`role="alert"`); `aria-invalid` e `aria-describedby` ligados (descrição e erro). `id` opcional (senão `useId`). `layout="dialog"` (opcional; o padrão é `default`) é o campo do modal dos cadastros no visual novo, como o `NameForm layout="dialog"`: `NativeSelect variant="surface"` de 52px (`DIALOG_INPUT_CLASS`), rótulo Geist 14/600 que não fica vermelho com o campo e o erro com ícone (`DialogFieldError`); a "Unidade" de `ItemForm` e o "Setor" do convite e da edição de pessoa (`RoleSectorFields`) o usam. `picker` (`"native"` por padrão, `"popup"`) escolhe o controle: com `"popup"` o gatilho é o do `Select` do app vestido de campo (mesmo desenho do `Input variant="surface"`: raio 16, sem borda, fundo `accent`, 16px na fonte do corpo, anel de foco de 2px `foreground`; 52px com `layout="dialog"`, `DIALOG_INPUT_CLASS` leva o anel do erro), com `id` (clicar no rótulo abre a lista), `aria-invalid`/`aria-describedby` do erro e da descrição, `disabled` que não abre, popup com a largura do gatilho e opções de 44px no celular. Rótulo, descrição, erro e o contrato (`value`, `onValueChange`, `options`) são os mesmos nos dois. A Configuração (Unidade e Setor do convite) usa `"popup"`; os modais da Administração (Equipe, Itens) e Solicitações seguem no nativo (P170).
- **Usa:** `Field*`, `NativeSelect`, `Select`, `dialogField`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-12-02 — Restyle do MVP de Itens (M4): prop opcional `layout="dialog"` (52px, fundo `accent`, erro com ícone) para o modal de item; sem ela o campo é o de antes (Solicitações e Equipe não mudam). 2026-12-03 — Restyle do MVP da Equipe (N1): o "Setor" dos modais da Equipe passa a usar `layout="dialog"`; Solicitações segue no campo de antes. 2026-12-03 — `fix/onboarding-selects`: prop opcional `picker="popup"` (o `Select` do app no lugar do `<select>` nativo) para a Unidade e o Setor da Configuração, que estavam fora do padrão do app; sem ela o campo é o de antes (Equipe, Itens e Solicitações não mudam).

### ConfirmDialog
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/admin/ConfirmDialog.tsx` (client)
- **Propósito:** confirmar ação sem volta fácil (desativar pessoa, cancelar convite).
- **Como funciona:** `trigger` é o elemento do gatilho (via `render`); botões `confirmLabel` (`destructive` opcional; ou `confirmVariant`, `destructive` ou `danger-solid`, que vence o `destructive`; com `danger-solid` o Voltar fica `accent`; os dois botões em `pill-dialog`, 48) e `cancelLabel` (padrão "Voltar"). Só fecha no **sucesso**: se `onConfirm` devolver falha ou lançar, mostra a mensagem (`FieldError`) dentro do diálogo e continua aberto; trava os botões e o `Esc` enquanto roda; reabrir limpa o erro. Sem botão X (os dois botões bastam).
- **Usa:** `Dialog*`, `Button`, `FieldError`, `AdminResult`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-12-02 — Solicitação completa refeita (Task 7, SF-E15, SF-E7): prop `confirmVariant` (`destructive` ou `danger-solid`) para o Apagar comentário; os dois botões do rodapé em `pill-dialog`; o admin mantém o `destructive` e o `outline`.

### NameForm
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/NameForm.tsx` (client)
- **Propósito:** criar ou renomear setor e destino (um único campo de nome).
- **Como funciona:** controlado; rótulo "Nome do setor"/"Nome do destino"; valida no cliente com `validateName` (as mesmas mensagens do servidor); `onSubmit(nomeNormalizado)`. **Limpa só no sucesso** (criar: volta a vazio; editar: mantém o nome salvo) e chama `onDone`. Se o servidor recusar mostra `fieldErrors.name` (ou a mensagem geral) em `FieldError` ligado ao campo e **preserva o que foi digitado**; o erro some ao digitar; botão travado enquanto envia.
- **Usa:** `Field*`, `Input`, `Button`, `useAdminAction`, `validateName`.
- **Histórico:** 2026-11-21 — criado na Fase 2. Exceção documentada a "nunca em branco" (F2-9): o nome é a identidade do registro. 2026-11-27 — `children` opcional, renderizado entre o campo e o botão (a escolha de cor do setor); destinos não usam. 2026-12-02 — Restyle do MVP de Destinos (M1): props opcionais `layout="dialog"` (campo `Input surface` de 52px com anel `danger-foreground` no erro, erro com ícone `CircleAlert`, rótulo 14/600, botão `pill-lg` de largura inteira), `placeholder` e `hint` (ajuda ligada ao campo por `aria-describedby`, depois do erro). Sem elas, o formulário de antes (Setores segue inline). 2026-12-02 — Restyle do MVP de Setores (M2): o formulário de Setores (criar e editar) passa a usar `layout="dialog"` dentro do `CadastroDialog`, com a escolha de cor em `children`; o layout `inline` fica só para quem ainda não migrou. 2026-12-02 — Restyle do MVP de Turnos (M3): o campo, o rótulo, a ajuda e o erro com ícone do `layout="dialog"` passam a vir de `dialogField.tsx` (o `ShiftForm` usa as mesmas peças); o desenho não muda.

### ActiveToggleButton
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/ActiveToggleButton.tsx` (client)
- **Propósito:** "Desativar"/"Reativar" de uma linha de cadastro.
- **Como funciona:** ativo = botão `outline` "Desativar"; inativo = `default` "Reativar"; `aria-label` "{ação} {nome}"; chama `onToggle(!active)`; toast `{Setor|Turno|Item|Destino} desativado.`/`reativado.` no sucesso, toast de erro com a mensagem do servidor na falha; travado enquanto roda.
- **Usa:** `Button`, `useAdminAction`.
- **Histórico:** 2026-11-21 — criado na Fase 2. 2026-12-02 — Restyle do MVP de Destinos (M1): prop opcional `appearance="row"` (a ação de linha do visual novo: `pill-sm` com `ROW_ACTION_CLASS`, 40px e 44 no celular; "Desativar" em `accent` com tinta `danger-foreground` e hover no fundo `danger`, "Reativar" primário). Sem ela, o botão de antes. O clique continua agindo direto, sem confirmação. 2026-12-02 — Restyle do MVP de Setores (M2): prop opcional `className`, somada às classes do botão (o cartão do setor a usa com `flex-1` para repartir a largura com o "Editar").

### useAdminAction
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/admin/useAdminAction.ts` (client)
- **Propósito:** chamar uma Server Action de cadastro com `pending`, toasts e erro tratado.
- **Como funciona:** `run(action, { success?, showError? })` devolve sempre um `AdminResult` (nunca lança): exceção vira `fail("INTERNAL", INTERNAL_ERROR_MESSAGE)`. `success` dispara `toast.success`; erro vira `toast.error(message)` a menos que `showError: false` (formulários mostram o erro inline).
- **Usa:** `sonner`, `AdminResult`.
- **Histórico:** 2026-11-21 — criado na Fase 2.

### CadastroDialog
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/CadastroDialog.tsx` (client)
- **Propósito:** o modal de criar e editar dos cadastros do admin (restyle do MVP, lote `cadastros`): o `Dialog` global controlado por quem o chama, no lugar do `EditDialog` e do formulário inline da página.
- **Como funciona:** props `{ open, onOpenChange, title, description?, finalFocus?, locked?, children }`. `DialogContent` com `DialogHeader` (título em Satoshi 900 26px e, se vier, a descrição) e o conteúdo; o X do primitivo fica, com tooltip "Fechar". O conteúdo desmonta ao fechar: fechar sem salvar descarta o digitado e cada abertura começa do valor salvo. `finalFocus` (a ref do botão que abriu) devolve o foco ao fechar: sem `DialogTrigger`, o primitivo não conhece o gatilho. O "Editar" da linha o usa direto (estado e ref próprios); o "Novo …" vem pelo `CadastroCreateDialog`. O `EditDialog` saiu com a Equipe, a última tela migrada. `locked` (opcional) é para o modal que mostra algo que não volta (o link do convite e o da nova senha, que aparecem uma vez só): clicar fora (`disablePointerDismissal`) e Esc (o motivo `escape-key` do `onOpenChange` é ignorado) deixam de fechá-lo, e só o X e os botões do conteúdo fecham.
- **Usa:** `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Destinos (M1). 2026-12-03 — Restyle do MVP da Equipe (N1): prop opcional `locked`.

### CadastroCreateDialog
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/CadastroCreateDialog.tsx` (client)
- **Propósito:** o gatilho do "Novo …" de um cadastro e o modal de criar, num lugar só.
- **Como funciona:** props `{ title, description?, trigger?: "hero" | "hero-mobile" | "empty", label?, icon?, locked?, onOpenChange?, children: (close) => ReactNode }` (`description` é a linha sob o título do modal; o tipo `CadastroTrigger` é exportado). `hero` (padrão) é o botão primário do cabeçalho (`pill-md`, 52px, `Plus` de 18px, `pl-[18px]` e gap 8, rótulo = `title`), para o slot `action` do `PageHero`, só acima de 860px (`max-md:hidden`); `hero-mobile` é o mesmo botão em `w-full` e `md:hidden`, para os `children` do `PageHero` (embaixo da descrição no celular, como no protótipo); como um esconde o outro por `display: none`, só um fica na árvore de acessibilidade por largura (no jsdom os dois aparecem); `empty` é o do cartão de vazio (`pill-dialog`, 48px, sem ícone, Satoshi 15/700) com `label` ("Criar o primeiro destino"). Cada gatilho leva o próprio `CadastroDialog` (só um abre por vez; o foco volta ao botão); `children(close)` recebe a função que fecha o modal quando o formulário salva. Um Server Component não consegue passar essa função: cada cadastro tem um cliente fino em cima (`DestinationCreateDialog`). Opcionais para o modal que muda de fase (o convite da Equipe): `icon` (padrão `Plus`) troca o ícone do botão do cabeçalho (`UserPlus`); `locked` repassa ao `CadastroDialog` (clicar fora e Esc não fecham); `onOpenChange` avisa cada abertura e fechamento, por qualquer caminho, para quem guarda o que o modal mostra (o convite gerado) voltar ao começo a cada abertura.
- **Usa:** `CadastroDialog`, `Button`, `Plus`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Destinos (M1). 2026-12-02 — Correções da revisão do PR 1 (F1): trigger `hero-mobile` (o título de Destinos quebrava no meio da palavra a 375px, porque o botão dividia a linha com ele), `hero` só da área útil acima de 860px e prop opcional `description` (o setor de "Novo turno" e "Novo item"). 2026-12-03 — Restyle do MVP da Equipe (N1): props opcionais `icon`, `locked` e `onOpenChange`; o padrão de hoje fica intacto.

### CadastroEmpty
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/CadastroEmpty.tsx` (server-safe)
- **Propósito:** o vazio das listas de cadastro no visual novo (o `EmptyState` de antes serve ao Dashboard e ao Início e não mudou).
- **Como funciona:** props `{ title, description, action? }`: `Card variant="panel"` (raio 30) com `h2` em Satoshi 900 22px (`tracking-[-0.02em]`), texto de 15px/1,5 em `muted-foreground` (`text-pretty`) e o `action` (o botão que abre o modal de criar) embaixo, `items-start`, gap 16.
- **Usa:** `Card` (`panel`).
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Destinos (M1). 2026-12-03 — Restyle do MVP da Equipe (N1): o vazio dos convites pendentes, sem `action`.

### CadastroSkeleton
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/CadastroSkeleton.tsx` (server-safe; exporta `CadastroHeroSkeleton` e `CadastroListSkeleton`)
- **Propósito:** o esqueleto das telas de cadastro, com a mesma grade da tela real (o `AdminListSkeleton` de antes saiu com a Equipe, a última tela migrada).
- **Como funciona:** `CadastroHeroSkeleton` espelha o `PageHero` com ação: `pt-6` (12 no celular), gap 14, voltar de 36, `h1` de 68 (57 com a área útil abaixo de 900, 42 no celular), botão de 52 à direita (no celular, na largura toda embaixo da descrição, que ocupa duas linhas), com 44 de respiro embaixo (32 no celular). `CadastroListSkeleton({ rows = 4 })` é o `Card panel` (`py-1.5`) com `<ul aria-busy="true" aria-label="Carregando">` de linhas de 76 (tile de 44, nome, duas ações; no celular as ações descem para baixo do nome). As duas são separadas para Turnos e Itens porem as abas de setor entre elas. `CadastroHeroSkeleton({ className? })` aceita o respiro de baixo da tela real (Turnos e Itens, com as abas logo abaixo, usam `pb-6 max-md:pb-5`); `SectorTabsSkeleton()` é a linha de quatro pílulas de 44 das abas (`aria-hidden`, mesma linha rolável).
- **Usa:** `Card` (`panel`), `Skeleton`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Destinos (M1). 2026-12-02 — Restyle do MVP de Turnos (M3): prop opcional `className` no `CadastroHeroSkeleton` e `SectorTabsSkeleton` novo, para as abas entrarem no meio. 2026-12-02 — Correções da revisão do PR 1 (F1): no celular o botão do `CadastroHeroSkeleton` sai da linha do `h1` e desce para a largura toda embaixo da descrição, como o `hero-mobile` da tela real. 2026-12-03 — Restyle do MVP da Equipe (N1): o `CadastroHeroSkeleton` abre o `TeamSkeleton`.

### rowActionStyle
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/rowActionStyle.ts` (`ROW_ACTION_CLASS`)
- **Propósito:** o tamanho das ações de linha dos cadastros (Editar, Desativar, Reativar) sem criar `size` novo no `Button`.
- **Como funciona:** `ROW_ACTION_CLASS = "h-10 px-4 max-md:h-11"`: soma-se ao `size="pill-sm"` (Satoshi 14/700, `border-0`); o `h-10` e o `px-4` trocam a altura e o padding dele (40px e 16), e o `max-md:h-11` devolve o alvo de toque de 44 abaixo de 860. "Editar" é `variant="accent"`; "Desativar" e "Reativar" são o `ActiveToggleButton appearance="row"`. `ROW_ACTION_DANGER_CLASS` (`text-danger-foreground hover:bg-danger hover:brightness-100`) é a tinta do botão que desativa ou cancela sobre o `variant="accent"`, igual à do "Desativar" do `ActiveToggleButton appearance="row"`: os botões que abrem uma confirmação (Desativar pessoa, Cancelar convite) a usam.
- **Usa:** `Button` (`pill-sm`).
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Destinos (M1). 2026-12-03 — Restyle do MVP da Equipe (N1): `ROW_ACTION_DANGER_CLASS`.

### DestinationCreateDialog
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/destinations/DestinationCreateDialog.tsx` (client)
- **Propósito:** o "Novo destino" do cabeçalho e o "Criar o primeiro destino" do vazio: o mesmo modal.
- **Como funciona:** `trigger?: CadastroTrigger` (`"hero"`, `"hero-mobile"` ou `"empty"`); `CadastroCreateDialog` com título "Novo destino" e o `DestinationCreateForm` dentro, que fecha o modal ao criar. Cliente próprio porque o `children(close)` é uma função e não atravessa a fronteira a partir do `DestinationsAdmin`.
- **Usa:** `CadastroCreateDialog`, `DestinationCreateForm`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Destinos (M1). 2026-12-02 — Correções da revisão do PR 1 (F1): aceita o `hero-mobile` do `CadastroCreateDialog`.

### SectorsAdmin
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorsAdmin.tsx`
- **Propósito:** conteúdo de `/admin/setores` (Server Component async).
- **Como funciona:** `await requireAdmin()` primeiro (operador cai no `notFound()`), lê `?pagina=` e `listSectors` (contagens de pessoas ativas e convites pendentes por subconsulta no SQL) em paralelo com `suggestColorForNewSector`, e monta `PageHero` (voltar "Administração", "Novo setor" na ação) + a grade `<ul aria-label="Setores ativos">` de `SectorCard` (`SECTOR_GRID_CLASS`) + a seção "Inativos" (`h2` com contador e `SectorInactiveRow`) + `Pagination`. A consulta já traz os ativos primeiro; a separação é na hora de desenhar. Na página 1 sem nenhum ativo, aparece o `CadastroEmpty` (com o botão que abre o mesmo modal), e os inativos, se houver, ficam embaixo. A página (`page.tsx`) embrulha em `<Suspense>` com o hero e a grade de esqueletos, sem `metadata`.
- **Usa:** `PageHero`, `SectorCreateDialog`, `SectorCard`, `SectorInactiveRow`, `CadastroEmpty`, `Pagination`, `SECTOR_GRID_CLASS`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 6). 2026-11-27 — lê também `suggestColorForNewSector` (em paralelo com `listSectors`, depois do portão) e passa `suggestedColor` ao `SectorCreateForm` (visual novo, Task 6). 2026-12-02 — Restyle do MVP de Setores (M2): `PageHero` com o "Novo setor" na ação, grade de `SectorCard` (3 colunas com a área útil de 1100px ou mais, 2 abaixo, 1 no celular), seção "Inativos" separada na hora de desenhar, vazio no `CadastroEmpty`; o cartão "Novo setor" inline e a lista de `AdminListRow` saem. Consulta, actions e `Pagination` intactas. 2026-12-02 — Correções da revisão do PR 1 (F1): o gatilho do cabeçalho também vai nos `children` do `PageHero` como `trigger="hero-mobile"` (largura toda embaixo da descrição no celular, como no protótipo); o da `action` some no celular (`max-md:hidden`), então o título não divide mais a linha com o botão.

### SectorCreateForm
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorCreateForm.tsx`
- **Propósito:** criar setor ("Criar setor").
- **Como funciona:** `"use client"`; `NameForm` (entity "setor", nome começa vazio por ser a identidade do registro) + `SectorColorChoice` com a cor sugerida pelo servidor (`suggestedColor`, de `suggestColorForNewSector`) marcada → `createSectorAction({ name, color })`; toast "Setor criado."; erro de nome repetido inline (com o aviso "Ele está inativo: reative-o na lista." quando for o caso). A cor é derivada a cada renderização: a escolha da pessoa (`chosen`) ou, se ela não tocou, a sugestão **atual** do servidor; uma sugestão nova (tela revalidada) só muda a marcada enquanto a pessoa não escolheu. Depois de criar, `onDone` limpa a escolha e soma o `resets` (a `key` `{sugestão}-{resets}` remonta o grupo): a marcada volta à sugestão atual, chegue a tela revalidada antes ou depois do fim do envio (o `onDone` é o da renderização em que o envio começou, então nunca copia a sugestão). Se o servidor recusar, nome e cor escolhidos ficam. É o corpo do modal "Novo setor" (`layout="dialog"`); `onDone` opcional também fecha o modal.
- **Usa:** `NameForm`, `SectorColorChoice`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 6). 2026-11-27 — ganha a escolha de cor e a prop `suggestedColor` (visual novo, Task 6). 2026-11-27 — Revisão final (F6): a cor escolhida não volta à sugestão quando a página revalida (`touched`); o `onDone` volta a acompanhar a sugestão. 2026-11-27 — Segunda rodada (G9): a cor passa a ser derivada (`chosen ?? suggestedColor`), sem cópia da sugestão em estado; com a tela revalidada chegando antes do `onDone`, a sugestão velha voltava e nunca mais sincronizava. 2026-12-02 — Restyle do MVP de Setores (M2): vira o corpo do modal "Novo setor" (`NameForm layout="dialog"`), com `onDone` opcional que fecha o modal; quem o abre é o `SectorCreateDialog`. A regra da cor sugerida não mudou.

### SectorRowActions
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorRowActions.tsx`
- **Propósito:** ações da linha de um setor: "Editar" e "Desativar"/"Reativar".
- **Como funciona:** `"use client"`; props `{ sector, fill? }`. Botão "Editar" (`accent`, `ROW_ACTION_CLASS`, `aria-label` com o nome) abre o `CadastroDialog` "Editar setor" com `NameForm layout="dialog"` ("Salvar alterações", toast "Alterações salvas.", fecha ao salvar) e a `SectorColorChoice` já na cor atual do setor, e `ActiveToggleButton appearance="row"` → `setSectorActiveAction`, que age direto. `fill` reparte a largura entre os dois botões (`flex-1`, o cartão do setor ativo); sem ele, cada um tem a largura do texto (a linha do inativo). O formulário de edição (`SectorEditForm`, interno) monta quando o diálogo abre, então fechar sem salvar descarta a cor trocada. `renameSectorAction({ id, name, color })`. Desativar setor com pessoas ativas ou convites pendentes volta `SECTOR_IN_USE` e a mensagem com as contagens aparece em toast.
- **Usa:** `CadastroDialog`, `NameForm`, `SectorColorChoice`, `ActiveToggleButton`, `ROW_ACTION_CLASS`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 6). 2026-11-27 — a edição ganha a escolha de cor (visual novo, Task 6). 2026-12-02 — Restyle do MVP de Setores (M2): o `EditDialog` sai e entra o `CadastroDialog` com o botão "Editar" próprio; prop opcional `fill`; desativar continua imediato e o erro `SECTOR_IN_USE` continua em toast.

### SectorColorChoice
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorColorChoice.tsx` (client)
- **Propósito:** escolher a cor do setor entre as cinco da paleta (Lilás, Pêssego, Azul, Verde, Rosa), na criação e na edição do setor.
- **Como funciona:** `<fieldset>` com `<legend>` "Cor" + `RadioGroup`/`Radio.Root` do Base UI (`@base-ui/react/radio-group`, `@base-ui/react/radio`; `role="radiogroup"` nomeado pela legenda, `role="radio"` por opção). Cada opção é uma pílula (`group/color`, `h-11`, `bg-accent`, sem borda, hover `brightness-[1.08]`) com a amostra de 18px (`size-[18px] rounded-full`, borda `border-foreground/20`, classe `SECTOR_COLOR_BG[cor]`, `aria-hidden`) **e o nome escrito**: a cor nunca é a única pista (`ui-rules.md §2.1`). A marcada ganha `data-checked` e vira pílula `primary` (`bg-primary text-primary-foreground`, sem brilho no hover), como o `Toggle`; a amostra dela troca a borda para `primary-foreground` (`group-data-checked/color:`), que contrasta com a pílula nos dois temas (15,26:1 claro, 14,99:1 escuro; no escuro a pílula é creme e a borda `foreground/20` sumia, com a amostra pastel a 1,46–1,92:1). O par é medido no `themeContrast.test.ts` (≥3:1). Props: `defaultValue: SectorColor` (sempre há uma marcada), `onValueChange?(cor)`, `name` (padrão `"color"`), `legend` (padrão "Cor"), `disabled`. Clicar na marcada não a desmarca. Não é controlado: quem usa guarda a escolha em `onValueChange` e remonta pela `key` para voltar ao padrão (o `SectorCreateForm` faz isso depois de criar). Por que não o antigo `ChoiceGroup`: ele é um `ToggleGroup` com rótulo `string`, sem lugar para a amostra, e botões `aria-pressed` não são um `radiogroup`.
- **Usa:** `FieldSet`, `FieldLegend`, `RadioGroup`, `Radio`, `SECTOR_COLORS`, `SECTOR_COLOR_LABELS`, `SECTOR_COLOR_BG`, tokens `bg-sector-*`.
- **Histórico:** 2026-11-27 — criado no visual novo (Task 6). 2026-11-27 — Revisão final (F7): a marcada passa de `border-foreground bg-muted` (muted = card na paleta nova; só a borda de 1px separava) para pílula `primary`; hover `accent`. 2026-11-27 — Segunda rodada (G3): a amostra da marcada ganha borda `primary-foreground` (`group/color` na pílula). 2026-12-02 — Restyle do MVP de Setores (M2): pílula de 44px em qualquer tela, fundo `accent` no lugar da borda `input`, amostra de 18px; a marcada continua `primary`. 2026-12-02 — Correções da revisão do PR 1 (F1): a legenda "Cor" usa `DIALOG_LABEL_CLASS` (Geist 14/600), como os outros rótulos do modal (era o `font-medium` do `FieldLegend`).

### SectorCard
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorCard.tsx` (server-safe; as ações são o cliente `SectorRowActions`)
- **Propósito:** o cartão de um setor ATIVO na grade de `/admin/setores`.
- **Como funciona:** `<li>` com `Card variant="panel"` de padding pequeno (`p-2.5 pb-5`, gap 18). O bloco da cor (raio 22, padding `18 18 16`, altura mínima 132, `justify-between`, `bg-sector-*` por `SECTOR_COLOR_BG`, tinta `text-on-pastel`) leva o chip com o nome da cor (`SECTOR_COLOR_LABELS`, Geist Mono 11/500, `.06em`, maiúsculo por CSS, fundo `on-pastel-secondary`) e o nome do setor em `h2` (Satoshi 32/900, `break-words`). Abaixo, duas linhas de 14,5px (`px-2.5`, ícone de 16): `Users` + "N pessoa(s) ativa(s)" ou "Nenhuma pessoa", `Mail` + "N convite(s) pendente(s)" ou "Nenhum convite pendente" (o zero em `muted-foreground`). No fim, `SectorRowActions fill` (Editar e Desativar, metade da largura cada).
- **Usa:** `Card` (`panel`), `SectorRowActions`, `pluralize`, `SECTOR_COLOR_BG`, `SECTOR_COLOR_LABELS`, `Users`, `Mail`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Setores (M2).

### SectorInactiveRow
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorInactiveRow.tsx` (server-safe)
- **Propósito:** a linha de um setor INATIVO na seção "Inativos" de `/admin/setores`.
- **Como funciona:** `<li>` solto (raio 24, `bg-card`, padding `14 14 14 18`) com a amostra da cor esmaecida (36px, `opacity-50`, `aria-hidden`), o nome em `muted-foreground` com o `InactiveBadge`, a nota "Turnos e itens dele ficam guardados e voltam ao reativar." (13,5px) e `SectorRowActions` (Editar e Reativar, sem Desativar). No celular os botões descem para baixo do nome.
- **Usa:** `InactiveBadge`, `SectorRowActions`, `SECTOR_COLOR_BG`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Setores (M2).

### SectorCreateDialog
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorCreateDialog.tsx` (client)
- **Propósito:** o "Novo setor" do cabeçalho e o "Criar o primeiro setor" do vazio: o mesmo modal.
- **Como funciona:** props `{ suggestedColor, trigger?: CadastroTrigger }` (`"hero"`, `"hero-mobile"` ou `"empty"`); `CadastroCreateDialog` com título "Novo setor" e o `SectorCreateForm` dentro (cor sugerida já marcada), que fecha o modal ao criar. Cliente próprio porque o `children(close)` é uma função e não atravessa a fronteira a partir do `SectorsAdmin`. Fechar sem criar descarta o digitado e a cor trocada: a próxima abertura volta à sugestão.
- **Usa:** `CadastroCreateDialog`, `SectorCreateForm`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Setores (M2). 2026-12-02 — Correções da revisão do PR 1 (F1): aceita o `hero-mobile` do `CadastroCreateDialog`.

### SectorGridSkeleton
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/sectors/SectorGridSkeleton.tsx` (server-safe) e `sectorGrid.ts` (`SECTOR_GRID_CLASS`)
- **Propósito:** o esqueleto da grade de setores, com a mesma grade e o mesmo cartão da tela real.
- **Como funciona:** `SectorGridSkeleton({ count = 3 })` é `<ul aria-busy="true" aria-label="Carregando">` com a `SECTOR_GRID_CLASS` (`grid-cols-1 gap-4 md:grid-cols-2 @min-[1100px]/main:grid-cols-3`: 1 coluna no celular, 2 a partir de 860 e 3 quando a área útil do `@container/main` tem 1100px ou mais) e, por cartão, o `Card panel` de padding pequeno com o bloco de 132, duas linhas e as duas ações. A página o põe depois do `CadastroHeroSkeleton`.
- **Usa:** `Card` (`panel`), `Skeleton`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Setores (M2).

### DestinationsAdmin
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/destinations/DestinationsAdmin.tsx`
- **Propósito:** conteúdo de `/admin/destinos` (Server Component async).
- **Como funciona:** `requireAdmin()` → `listDestinations` → `PageHero` (com o `DestinationCreateDialog` na ação) + `Card panel` com uma linha por destino (`DestinationRowActions`) + `Pagination`; vazio vira `CadastroEmpty` com o botão que abre o mesmo modal.
- **Usa:** `PageHero`, `DestinationCreateDialog`, `DestinationRowActions`, `InactiveBadge`, `CadastroEmpty`, `Pagination`, `Card` (`panel`).
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 6). 2026-12-02 — Restyle do MVP de Destinos (M1): `PageHero` (voltar "Administração", botão "Novo destino" na ação), lista num `Card panel` com tile `MapPin` de 44, nome, selo e nota nos inativos (mesma lista, ativos antes) e as ações; vazio no `CadastroEmpty`; o cartão "Novo destino" inline sai (o formulário abre no `CadastroDialog`). A `Pagination` fica. 2026-12-02 — Correções da revisão do PR 1 (F1): o gatilho do cabeçalho também vai nos `children` do `PageHero` como `trigger="hero-mobile"` (largura toda embaixo da descrição no celular, como no protótipo); o da `action` some no celular (`max-md:hidden`), então o título não divide mais a linha com o botão.

### DestinationCreateForm
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/destinations/DestinationCreateForm.tsx`
- **Propósito:** criar destino ("Criar destino").
- **Como funciona:** `"use client"`; `NameForm` (entity "destino", `layout="dialog"`) → `createDestinationAction`; toast "Destino criado."; `onDone` opcional fecha o modal.
- **Usa:** `NameForm` e `DESTINATION_FORM_PROPS` (`destinationForm.ts`: as props comuns do formulário de criar e de editar destino).
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 6). 2026-12-02 — Restyle do MVP de Destinos (M1): vira o corpo do modal "Novo destino" (`NameForm layout="dialog"`, exemplo "Ex.: Almoxarifado" e ajuda "Vale para todos os setores."), com `onDone` opcional que fecha o modal; quem o abre é o `DestinationCreateDialog`.

### DestinationRowActions
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/destinations/DestinationRowActions.tsx`
- **Propósito:** ações da linha de um destino: "Editar" e "Desativar"/"Reativar".
- **Como funciona:** `"use client"`; botão "Editar" abre o `CadastroDialog` "Editar destino" com `NameForm` (nome salvo; fechar sem salvar descarta) e `ActiveToggleButton` → `setDestinationActiveAction` (idempotente).
- **Usa:** `CadastroDialog`, `NameForm`, `ActiveToggleButton`, `ROW_ACTION_CLASS`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 6). 2026-12-02 — Restyle do MVP de Destinos (M1): "Editar" (`accent`, `ROW_ACTION_CLASS`, `aria-label` com o nome) abre o `CadastroDialog` "Editar destino" com o `NameForm` do modal (o `EditDialog` sai daqui); "Desativar"/"Reativar" é o `ActiveToggleButton appearance="row"`, que age direto.

### ShiftsAdmin
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/shifts/ShiftsAdmin.tsx`
- **Propósito:** conteúdo da página `/admin/turnos`: cadastro e lista de turnos por setor.
- **Como funciona:** Server Component async; chama `requireAdmin()`, lê `?setor=` e `?pagina=` e monta `PageHero` (voltar "Administração", descrição, "Novo turno" na ação, que cria no setor escolhido com os padrões de `getShiftFormDefaults`; `pb-6` porque as abas vêm logo depois) + `SectorSwitcher` (as abas de setor) + um `Card panel` com `<ul aria-label="Turnos de {setor}">` de `ShiftListRow` (ativos e inativos na mesma lista, na ordem de sempre) + `Pagination` (`?setor=` preservado). Setor sem turnos: `CadastroEmpty` "Nenhum turno em {setor}." com o "Criar o primeiro turno" que abre o mesmo modal. Sem setor ativo: hero sem ação e `CadastroEmpty` "Nenhum setor ativo." com o link "Ir para Setores" (`buttonVariants` `pill-dialog`). A página (`page.tsx`) embrulha em `<Suspense>` com o hero, as abas e a lista de esqueletos, sem `metadata`.
- **Usa:** `PageHero`, `SectorSwitcher`, `ShiftCreateDialog`, `ShiftListRow`, `CadastroEmpty`, `Pagination`, `Card` (`panel`).
- **Histórico:** 2026-11-21 — criado (Fase 2). 2026-12-02 — Restyle do MVP de Turnos (M3): `PageHero` com o "Novo turno" na ação, abas de setor restilizadas, lista num `Card panel` de `ShiftListRow`, vazios no `CadastroEmpty`; o cartão "Novo turno" inline, o `AdminPageHeader`, o `AdminListRow` e o `EmptyState` saem desta tela. Consultas, actions e regras intactas. 2026-12-02 — Correções da revisão do PR 1 (F1): o gatilho do cabeçalho também vai nos `children` do `PageHero` como `trigger="hero-mobile"` (largura toda embaixo da descrição no celular, como no protótipo); o da `action` some no celular (`max-md:hidden`), então o título não divide mais a linha com o botão. O modal "Novo turno" mostra o nome do setor sob o título.

### ShiftForm
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/shifts/ShiftForm.tsx`
- **Propósito:** criar e editar turno (mesmo formulário), dentro do modal.
- **Como funciona:** client, controlado; `initial.id` presente = edição (`updateShiftAction`), ausente = criação (`createShiftAction`). Valida com o mesmo schema Zod do servidor antes de enviar; erros por campo (`fieldErrors`) e erro geral ficam inline e o digitado nunca se perde. Corpo do modal (`CadastroDialog`): "Nome do turno" (campo de 52 `Input surface`), "Início" e "Fim" lado a lado (`type="time"`, `step={60}`, Geist Mono 16, 52px), a dica "Fim menor que o início atravessa a meia-noite." (ligada ao Fim por `aria-describedby`) e, ao vivo, "Atravessa a meia-noite." (`<output>` com `Moon`); o erro de cada campo e o geral usam o `DialogFieldError` (ícone `CircleAlert`, `danger-foreground`); botão `pill-lg` de largura inteira ("Criar turno" / "Salvar alterações"). Depois do sucesso: toast ("Turno criado." / "Alterações salvas.") e um `toast.warning` por sobreposição (máximo 3). A prévia ao vivo com a barra do dia fica para depois do MVP.
- **Usa:** `Field`, `Input`, `Button`, `dialogField`, `useAdminAction`, `sonner`.
- **Histórico:** 2026-11-21 — criado (Fase 2). 2026-12-02 — Restyle do MVP de Turnos (M3): vira o corpo do modal (campos de 52, horários em Geist Mono, erros com ícone, botão `pill-lg`); mesmos campos, mesma validação, mesmas mensagens e mesmos toasts.

### ShiftRowActions
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/shifts/ShiftRowActions.tsx`
- **Propósito:** ações de uma linha de turno.
- **Como funciona:** client; `MoveButtons` (↑ ↓ pela posição absoluta no setor, também no inativo; sem toast no sucesso), "Editar" (`accent`, `ROW_ACTION_CLASS`, `aria-label` com o nome) que abre o `CadastroDialog` "Editar turno" com o `ShiftForm` (fechar sem salvar descarta o digitado; o foco volta ao botão) e `ActiveToggleButton appearance="row"` (Desativar imediato; reativar mostra os avisos de sobreposição em toast).
- **Usa:** `MoveButtons`, `CadastroDialog`, `ActiveToggleButton`, `ROW_ACTION_CLASS`, `ShiftForm`.
- **Histórico:** 2026-11-21 — criado (Fase 2). 2026-12-02 — Restyle do MVP de Turnos (M3): o `EditDialog` sai e entra o `CadastroDialog` com o botão "Editar" próprio; ações no visual novo.

### ShiftListRow
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/shifts/ShiftListRow.tsx` (server-safe; as ações são o cliente `ShiftRowActions`)
- **Propósito:** a linha de um turno (ativo ou inativo) na lista de `/admin/turnos`.
- **Como funciona:** `<li>` com `border-t` (a primeira sem), `py-4`. Em cima: o nome (Satoshi 16/700, `break-words`) e, embaixo, o horário `{início}–{fim}` (Geist Mono 13/500, `tabular-nums`) com a duração de `formatDuration` ("8 h", "8 h 30 min") em `muted-foreground`; à direita `ShiftRowActions` (no celular descem para baixo do nome, `flex-wrap`). Embaixo, os avisos como chips numa `<ul aria-label="Avisos de {nome}">` (some sem aviso): um por sobreposição (`bg-warning text-warning-foreground`, `TriangleAlert`, `formatOverlapWarning`) e "Atravessa a meia-noite" (`bg-accent`, `Moon`). Inativo: nome e horário em `muted-foreground` com o `InactiveBadge`; ações Editar e Reativar (e ↑ ↓, como sempre).
- **Usa:** `InactiveBadge`, `ShiftRowActions`, `formatDuration`, `formatOverlapWarning`, `TriangleAlert`, `Moon`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Turnos (M3).

### ShiftCreateDialog
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/shifts/ShiftCreateDialog.tsx` (client)
- **Propósito:** o "Novo turno" do cabeçalho e o "Criar o primeiro turno" do vazio: o mesmo modal.
- **Como funciona:** props `{ sectorId, sectorName, defaults, trigger?: CadastroTrigger }` (`"hero"`, `"hero-mobile"` ou `"empty"`); `CadastroCreateDialog` com título "Novo turno", o nome do setor (`sectorName`) de descrição do modal e o `ShiftForm` dentro (nome e horários de `getShiftFormDefaults`), que fecha o modal ao criar. O conteúdo desmonta ao fechar: cada abertura pega os padrões que a página revalidada trouxe, e fechar sem criar descarta o digitado. Cliente próprio porque o `children(close)` é uma função e não atravessa a fronteira a partir do `ShiftsAdmin`.
- **Usa:** `CadastroCreateDialog`, `ShiftForm`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Turnos (M3). 2026-12-02 — Correções da revisão do PR 1 (F1): `sectorName` na descrição do modal (o título sozinho não dizia em que setor o turno entra) e o `hero-mobile`.

### ShiftListSkeleton
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/shifts/ShiftListSkeleton.tsx` (server-safe)
- **Propósito:** o esqueleto da lista de turnos, com a mesma grade do cartão real.
- **Como funciona:** `ShiftListSkeleton({ rows = 4 })` é o `Card panel` (`py-1.5`) com `<ul aria-busy="true" aria-label="Carregando">` de linhas `py-4`: nome e horário à esquerda; à direita dois círculos (↑ ↓) e as duas ações (no celular descem para baixo do nome). A página o põe depois do `CadastroHeroSkeleton` e do `SectorTabsSkeleton`.
- **Usa:** `Card` (`panel`), `Skeleton`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Turnos (M3).

### dialogField
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/dialogField.tsx` (server-safe)
- **Propósito:** as peças dos campos do modal dos cadastros no visual novo, para o `NameForm`, o `ShiftForm`, o `ItemForm` e o `SelectField layout="dialog"` não repetirem a classe.
- **Como funciona:** constantes `DIALOG_FIELD_CLASS` (o `Field` não pinta o rótulo de vermelho quando inválido), `DIALOG_LABEL_CLASS` (Geist 14/600), `DIALOG_INPUT_CLASS` (52px e anel de 2px em `danger-foreground` no `aria-invalid`; soma-se ao `Input variant="surface"`), `DIALOG_HINT_CLASS` (ajuda de 13,5px em `muted-foreground`) e `DialogFieldError` (o `FieldError` `role="alert"` com `CircleAlert` de 15px e `danger-foreground`).
- **Usa:** `FieldError`, `CircleAlert`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Turnos (M3), extraído do `NameForm layout="dialog"` sem mudar o desenho. 2026-12-02 — Restyle do MVP de Itens (M4): também no `ItemForm` e no `SelectField layout="dialog"` (o `DIALOG_INPUT_CLASS` vai no `selectClassName` do `NativeSelect surface`). 2026-12-03 — Restyle do MVP da Equipe (N1): também no `InviteForm`, no `PersonForm` e no `RoleSectorFields`.

### ItemsAdmin
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/items/ItemsAdmin.tsx`
- **Propósito:** conteúdo da página `/admin/itens`: a tabela de itens por setor, na ordem da passagem de turno.
- **Como funciona:** Server Component async; chama `requireAdmin()`, lê `?setor=` e `?pagina=` e monta `PageHero` (voltar "Administração", descrição, "Novo item" na ação, que cria no setor escolhido; `pb-6` porque as abas vêm logo depois) + `SectorSwitcher` (as abas de setor) + a nota da ordem (`ArrowUpDown` e "A ordem da lista é a ordem da passagem de turno.", `muted-foreground`) + um `Card panel` (`gap-0`, `py-2`) com o cabeçalho ORDEM, ITEM, UNIDADE, TIPO, AÇÕES (Geist Mono 11, maiúsculo, `aria-hidden`, só com a área útil de 960px ou mais) e uma `<ol aria-label="Itens de {setor}" start={deslocamento + 1}>` de `ItemListRow` (ativos e inativos na mesma lista, na ordem de sempre) + `Pagination` (`?setor=` preservado). A posição de cada linha é `(página − 1) × tamanho da página + índice + 1`: conta a lista inteira do setor. Setor sem itens: `CadastroEmpty` "Nenhum item em {setor}." com o "Criar o primeiro item" que abre o mesmo modal (e sem a nota da ordem). Sem setor ativo: hero sem ação e `CadastroEmpty` "Nenhum setor ativo." com o link "Ir para Setores" (`buttonVariants` `pill-dialog`). A página (`page.tsx`) embrulha em `<Suspense>` com o hero, as abas e o `ItemListSkeleton`, sem `metadata`.
- **Usa:** `PageHero`, `SectorSwitcher`, `ItemCreateDialog`, `ItemListRow`, `itemGrid`, `CadastroEmpty`, `Pagination`, `Card` (`panel`).
- **Histórico:** 2026-11-21 — criado (Fase 2). 2026-12-02 — Restyle do MVP de Itens (M4): `PageHero` com o "Novo item" na ação, abas de setor restilizadas, a nota da ordem, a tabela num `Card panel` de `ItemListRow` com posição, vazios no `CadastroEmpty`; o cartão "Novo item" inline, o `AdminPageHeader`, o `AdminListRow` e o `EmptyState` saem desta tela. Consultas, actions e regras intactas (`moveItem` troca com o vizinho da lista inteira; inativos na mesma lista). 2026-12-02 — Correções da revisão do PR 1 (F1): o gatilho do cabeçalho também vai nos `children` do `PageHero` como `trigger="hero-mobile"` (largura toda embaixo da descrição no celular, como no protótipo); o da `action` some no celular (`max-md:hidden`), então o título não divide mais a linha com o botão. O modal "Novo item" mostra o nome do setor sob o título.

### ItemForm
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/items/ItemForm.tsx`
- **Propósito:** criar e editar item (mesmo formulário), dentro do modal.
- **Como funciona:** client, controlado; `initial.id` presente = edição. Corpo do modal (`CadastroDialog`): "Nome do item" (campo de 52 `Input surface`); "Unidade" (`SelectField layout="dialog"`: unidade, rolo, par, pacote, caixa, saco, metro, kg e "Outro…") e, com "Outro…", "Outra unidade" (`Input surface`, texto livre de até 20 caracteres) ao lado dela no modal de 480 e embaixo no celular; "Tipo" num `FieldSet` (legenda Geist 14/600) com o `Segmented` de trilho de 52 (`h-13 w-full bg-accent`, `itemClassName="max-md:my-0"`: Controle com `Sigma` e Estoque com `Package`, nunca vazio) e a ajuda do tipo escolhido (`ITEM_KIND_HELP`, `DIALOG_HINT_CLASS`, ligada ao grupo por `aria-describedby`); botão `pill-lg` de largura inteira ("Criar item" / "Salvar alterações"). Valida com o mesmo schema Zod do servidor; o erro de cada campo e o geral usam o `DialogFieldError`, e o digitado nunca se perde. Mais de 20 caracteres em "Outra unidade" mostram o erro de tamanho do schema (o campo não corta o texto em silêncio).
- **Usa:** `Field`, `FieldSet`, `Input`, `Button`, `Segmented`, `SelectField`, `dialogField`, `useAdminAction`, `sonner`.
- **Histórico:** 2026-11-21 — criado (Fase 2). 2026-12-02 — Restyle do MVP de Itens (M4): vira o corpo do modal (campos de 52, "Tipo" no `Segmented` no lugar do `ChoiceGroup`, a unidade com `layout="dialog"`, erros com ícone, botão `pill-lg`); mesmos campos, mesma validação, mesmas mensagens e mesmos toasts. O "Tipo" deixa de ser `aria-pressed` e vira `radio`.

### ItemRowActions
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/admin/items/ItemRowActions.tsx`
- **Propósito:** as ações da direita de uma linha de item (os ↑ ↓ são o `ItemMoveControls`).
- **Como funciona:** client; "Editar" (`accent`, `ROW_ACTION_CLASS`, `aria-label` com o nome) que abre o `CadastroDialog` "Editar item" com o `ItemForm` (a unidade vem de `splitUnit`: fora da lista abre em "Outro…" com o texto; fechar sem salvar descarta o digitado; o foco volta ao botão) e `ActiveToggleButton appearance="row"` (Desativar imediato; Reativar no inativo).
- **Usa:** `CadastroDialog`, `ActiveToggleButton`, `ROW_ACTION_CLASS`, `ItemForm`.
- **Histórico:** 2026-11-21 — criado (Fase 2). 2026-12-02 — Restyle do MVP de Itens (M4): o `EditDialog` sai e entra o `CadastroDialog` com o botão "Editar" próprio; os ↑ ↓ saem daqui para o `ItemMoveControls` (a coluna ORDEM fica longe das ações na grade).

### ItemListRow
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/items/ItemListRow.tsx` (server-safe; os ↑ ↓ e as ações são clientes)
- **Propósito:** a linha de um item (ativo ou inativo) na tabela de `/admin/itens`.
- **Como funciona:** props `{ item, position }`; `position` é a posição na lista inteira do setor (a página soma o deslocamento). `<li>` com `border-t` (a primeira sem), `py-[18px]` (12 com a área útil de 960px ou mais), em grade (`itemGrid`): com 960px ou mais, cinco colunas `ord name unit kind act` (a posição "01" em Geist Mono 12 `tabular-nums` `aria-hidden`, com `ItemMoveControls`; o nome em Satoshi 16/700 que quebra linha; a unidade em 14,5 `muted-foreground`; o tipo; as ações à direita); abaixo disso `"name kind" "unit unit" "ord act"`. O tipo é um `Badge lg`: Controle em `info` com `Sigma`, Estoque em `success` com `Package`. Inativo: nome e unidade em `muted-foreground`, o chip do tipo em contorno (`outline`, sem cor), `InactiveBadge`; as ações são Editar e Reativar e os ↑ ↓ ficam. A unidade da lista aparece pelo rótulo ("Rolo") e a de "Outro" pelo texto gravado. No celular estreito o grupo ↑ ↓ quebra para baixo da posição em vez de sobrepor as ações.
- **Usa:** `InactiveBadge`, `Badge`, `ItemMoveControls`, `ItemRowActions`, `itemGrid`, `Sigma`, `Package`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Itens (M4).

### ItemMoveControls
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/items/ItemMoveControls.tsx` (client)
- **Propósito:** os ↑ ↓ de uma linha de item, na coluna ORDEM.
- **Como funciona:** `MoveButtons` ligado ao `moveItemAction({ id, direction })` com `useAdminAction` (sem toast no sucesso; erro em toast), desabilitado na borda da lista inteira (`canMoveUp`/`canMoveDown`) e enquanto troca; também no item inativo.
- **Usa:** `MoveButtons`, `useAdminAction`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Itens (M4), extraído do `ItemRowActions` (a posição e os ↑ ↓ ficam numa coluna, as ações em outra).

### ItemCreateDialog
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/items/ItemCreateDialog.tsx` (client)
- **Propósito:** o "Novo item" do cabeçalho e o "Criar o primeiro item" do vazio: o mesmo modal.
- **Como funciona:** props `{ sectorId, sectorName, trigger?: CadastroTrigger }` (`"hero"`, `"hero-mobile"` ou `"empty"`); `CadastroCreateDialog` com título "Novo item", o nome do setor (`sectorName`) de descrição do modal e o `ItemForm` dentro com `ITEM_FORM_DEFAULTS` (nome vazio, unidade "Unidade", tipo Controle), que fecha o modal ao criar; o item novo entra no fim da ordem. O conteúdo desmonta ao fechar: cada abertura volta aos padrões e fechar sem criar descarta o digitado. Cliente próprio porque o `children(close)` é uma função e não atravessa a fronteira a partir do `ItemsAdmin`.
- **Usa:** `CadastroCreateDialog`, `ItemForm`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Itens (M4). 2026-12-02 — Correções da revisão do PR 1 (F1): `sectorName` na descrição do modal (o título sozinho não dizia em que setor o item entra) e o `hero-mobile`.

### ItemListSkeleton
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/items/ItemListSkeleton.tsx` (server-safe)
- **Propósito:** o esqueleto da tabela de itens, com a mesma grade da lista real.
- **Como funciona:** `ItemListSkeleton({ rows = 5 })`: a nota da ordem (ícone e uma barra) e o `Card panel` com o cabeçalho de cinco rótulos (só com a área útil de 960px ou mais) e a `<ol aria-busy="true" aria-label="Carregando">` de linhas na mesma grade (`itemGrid`): barras do nome e da unidade, o chip do tipo, a posição com os dois círculos ↑ ↓ e as duas ações. A página o põe depois do `CadastroHeroSkeleton` e do `SectorTabsSkeleton`.
- **Usa:** `Card` (`panel`), `Skeleton`, `itemGrid`.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Itens (M4).

### itemGrid
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/admin/items/itemGrid.ts` (`ITEM_COLUMNS_CLASS`, `ITEM_ROW_GRID_CLASS`, `ITEM_CELL`)
- **Propósito:** a grade da tabela de itens num lugar só, para a linha, o cabeçalho e o esqueleto não divergirem.
- **Como funciona:** com a área útil (`@container/main`) de 960px ou mais, cinco colunas `112px minmax(0,1fr) 138px 100px 196px` com gap de 18 (`ord name unit kind act`; só a do nome cresce); abaixo, duas colunas `minmax(0,1fr) auto` (gap 12 e 10) com `"name kind" "unit unit" "ord act"`, a da direita do tamanho das ações. `ITEM_CELL` traz a posição de cada célula nos dois modos (`col-start`/`row-start`).
- **Usa:** container query `@container/main` do layout do app.
- **Histórico:** 2026-12-02 — criado no restyle do MVP de Itens (M4).

### TeamAdmin
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/team/TeamAdmin.tsx` (+ `roleOptions.ts`: `ROLE_LABELS`, `ROLE_OPTIONS`; `teamGrid.ts`)
- **Propósito:** conteúdo de `/admin/equipe`: convidar, acompanhar convites pendentes e gerir as pessoas do sistema.
- **Como funciona:** Server Component async; chama `requireAdmin()` e lê `listPeople` (`?pagina=`), `listPendingInvites` (`?convites=`) e `listActiveSectors`. Monta o `PageHero` (voltar "Administração"; "Convidar pessoa" na `action` e, no celular, nos `children` como `hero-mobile`) e duas seções com `h2` em Satoshi 32 e o contador do total (não o da página): "Convites pendentes" (só válidos: grade `INVITE_GRID_CLASS` de `InviteCard`, 2 colunas com a área útil de 1000px ou mais e 1 abaixo; vazio no `CadastroEmpty`, sem botão) e "Pessoas" (`Card panel` com o cabeçalho `aria-hidden` PESSOA, PAPEL E SETOR, AÇÕES, só com a área útil de 1000px ou mais, e a `<ul>` de `PersonListRow`; nunca vazia, porque o próprio administrador está nela). A própria conta mostra o selo "Você", a nota de ajuda e **só** o `PasswordResetLinkButton` ("Nova senha": é a única ação que vale para si mesmo e dá ao admin sem e-mail um caminho de recuperação); pessoa inativa esmaecida com "Reativar"; setor inativo aparece como "(inativo)"; duas `Pagination` independentes (cada uma preserva o parâmetro da outra, `<nav>` com nomes distintos). O formulário de convite saiu da página e virou o modal do `InviteDialog`.
- **Usa:** `PageHero`, `InviteDialog`, `InviteCard`, `PersonListRow`, `CadastroEmpty`, `Card` (`panel`), `Pagination`, `INVITE_GRID_CLASS`, `PEOPLE_COLUMNS_CLASS`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 9, só Pessoas); Tarefa 10 acrescenta convites. 2026-11-26 — Fase 6 (Tarefa 5): a linha da própria conta ganha o botão "Nova senha" (antes ficava sem botões). 2026-12-03 — Restyle do MVP da Equipe (N1): `PageHero`, cartões de convite e tabela de pessoas no lugar do `AdminPageHeader`, do `AdminListRow` e do cartão inline "Convidar pessoa" (todos saíram). Consultas (só ganham `sectorColor`), actions e as duas `Pagination` intactas.

### PersonForm
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/team/PersonForm.tsx`
- **Propósito:** editar o papel e o setor de uma pessoa num só passo (modal "Editar pessoa").
- **Como funciona:** `"use client"`; formulário controlado, o corpo do `CadastroDialog` "Editar pessoa": `RoleSectorFields` (Papel no `Segmented`, Operador | Administrador; Setor no `SelectField layout="dialog"` só para Operador; para Administrador, a nota "Administradores veem todos os setores.") e o botão "Salvar alterações" (`pill-lg`, largura inteira); nunca em branco (setor atual ou o primeiro ativo); valida com o mesmo `updatePersonSchema` do servidor; erro de campo no campo, o resto no pé do formulário (com ícone); trava o botão enquanto salva.
- **Usa:** `RoleSectorFields`, `dialogField`, `useAdminAction`, `Button`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 9). 2026-12-03 — Restyle do MVP da Equipe (N1): vira o corpo do modal (campos de 52, botão `pill-lg`); o "Papel" deixa de ser `aria-pressed` e vira `radio`; mesmos campos, validação, mensagens e toasts.

### PersonRowActions
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/team/PersonRowActions.tsx`
- **Propósito:** ações de uma linha de pessoa: editar, gerar link de nova senha, desativar (com confirmação) e reativar.
- **Como funciona:** `"use client"`; "Editar" (`accent`, `ROW_ACTION_CLASS`) abre o `CadastroDialog` "Editar pessoa" (descrição "{nome} · {e-mail}") com o `PersonForm`; fechar sem salvar descarta o digitado e o foco volta ao botão; "Desativar" (`accent` com `ROW_ACTION_DANGER_CLASS`) abre o `ConfirmDialog` (texto: perde o acesso agora, sessões encerradas, histórico continua) e mostra a recusa do servidor dentro do diálogo; "Reativar" (primário) age direto e leva o erro para o toast. `aria-label` com o nome da pessoa em todos os botões. A pessoa **ativa** ganha o `PasswordResetLinkButton` entre "Editar" e "Desativar" (a inativa não: o domínio recusaria).
- **Usa:** `CadastroDialog`, `ConfirmDialog`, `PersonForm`, `PasswordResetLinkButton`, `ROW_ACTION_CLASS`, `ROW_ACTION_DANGER_CLASS`, `useAdminAction`, `Button`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 9). 2026-11-26 — Fase 6 (Tarefa 5): botão "Nova senha". 2026-12-03 — Restyle do MVP da Equipe (N1): o `EditDialog` sai e entra o `CadastroDialog` com o botão "Editar" próprio; os botões ganham o visual das ações de linha.

### PasswordResetLinkButton
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/team/PasswordResetLinkButton.tsx`
- **Propósito:** o admin gerar o link de nova senha de uma pessoa (sem e-mail, D-F6-2) e mandá-lo como o convite, por cópia ou WhatsApp.
- **Como funciona:** `"use client"`; botão "Nova senha" (`accent`, `ROW_ACTION_CLASS`, `aria-label` `Gerar link de nova senha para {nome}`, desabilitado enquanto a action roda). Um clique chama `createPasswordResetLinkAction({ userId })` por `useAdminAction` (o erro vira toast, nenhum diálogo abre). No sucesso abre o `CadastroDialog` "Link de nova senha" (descrição = o nome) com o `LinkShareBlock` (campo `Link para copiar`, a nota "Válido até {data às hora}, uma vez só…", "Copiar link" e "Compartilhar"). O modal é `locked`: clicar fora e Esc não o fecham (o link aparece uma vez só); só o X. Fechar descarta o link e gerar outro derruba o anterior.
- **Usa:** `useAdminAction`, `CadastroDialog`, `LinkShareBlock`, `ROW_ACTION_CLASS`, `Button`, `formatDateAtTimeBR`.
- **Histórico:** 2026-11-26 — criado na Fase 6 (Tarefa 5). 2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): Copiar link e Compartilhar em `pill-dialog` (48), variantes de hoje; o corpo do diálogo com `min-w-0` para o link comprido não gerar rolagem horizontal. 2026-12-03 — Restyle do MVP da Equipe (N1): o `Dialog` solto vira o `CadastroDialog` `locked`, com o `LinkShareBlock`; a validade passa a "dd/mm/aaaa às HH:MM" (`formatDateAtTimeBR`).

### InviteForm
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/team/InviteForm.tsx`
- **Propósito:** o corpo do modal "Convidar pessoa", nas duas fases (o formulário e o link gerado), em `/admin/equipe`.
- **Como funciona:** `"use client"`; props `{ sectors, created, onCreated, onReset, onPendingChange? }` (o `created` é do `InviteDialog`, porque o título do modal muda com a fase). Fase 1: formulário controlado e nunca em branco (papel Operador, setor = primeiro ativo, "Nome de referência (opcional)" com o placeholder "Ex.: Eva, turno da noite" e a ajuda "Só para você reconhecer o convite na lista."); `RoleSectorFields`; valida com `createInviteSchema`; erro de campo no campo, o resto no pé; sem setor ativo e papel Operador mostra o aviso e o link "Ir para Setores" no lugar do botão; "Gerar convite" (`pill-lg`, largura inteira). Fase 2 (com `created`): o resumo "Operador · Carga · Eva" (chip com a bolinha do setor), o `LinkShareBlock` (campo "Link do convite", validade, "Copiar link", "Compartilhar") e "Gerar outro convite", que limpa só o nome (mantém papel e setor) e devolve o foco ao campo do nome; ao gerar, o foco vai ao "Copiar link". O estado do formulário sobrevive à fase do link.
- **Usa:** `RoleSectorFields`, `LinkShareBlock`, `dialogField`, `Field*`, `Input`, `useAdminAction`, `buttonVariants`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 10). 2026-11-24 — Fase 4 (Tarefa 3, P29): título em `h2` e foco devolvido ao campo depois de "Gerar outro convite". 2026-12-03 — Restyle do MVP da Equipe (N1): sai do cartão inline da página e vira o corpo do modal do `InviteDialog`, que guarda o `created`; o link passa a vir do `LinkShareBlock` (o `InviteLinkCard` saiu) e o foco vai ao "Copiar link" (antes, ao título "Convite gerado"). O "Papel" deixa de ser `aria-pressed` e vira `radio`. 2026-12-03 — Acabamento da revisão do PR 2 (F2): prop opcional `onPendingChange(pending)` (avisa o envio em andamento e `false` ao desmontar), para o `InviteDialog` travar o modal enquanto espera o servidor.

### useShareLink
- **Status:** ✅ pronto (2026-11-26)
- **Local:** `src/components/admin/team/useShareLink.ts`
- **Propósito:** copiar e compartilhar um link que aparece uma vez só (convite e, a partir da Tarefa 5 da Fase 6, nova senha), sem repetir a lógica em cada cartão.
- **Como funciona:** `"use client"`; `useShareLink({ url, shareTitle, shareText })` devolve `{ canShare, copy, share }`. `canShare` é falso no servidor e antes de montar e só vira `true` num `useEffect` quando `navigator.share` existe (o HTML do servidor não diverge do cliente). `copy` usa `navigator.clipboard.writeText` e avisa por toast (`Link copiado.`; falha ou contexto sem clipboard = `Não foi possível copiar. Selecione o link e copie.`). `share` chama `navigator.share({ title, text, url })`; `AbortError` (fechar a folha) é silencioso e qualquer outra falha cai em `copy`.
- **Usa:** `sonner`.
- **Histórico:** 2026-11-26 — extraído do `InviteLinkCard` na Fase 6 (Tarefa 5, commit de refatoração). 2026-12-03 — Restyle do MVP da Equipe (N1): quem o usa agora é o `LinkShareBlock` (convite e nova senha); a API não mudou. 2026-12-03 — PR B (Onboarding): `copy()` passa a devolver `Promise<boolean>` (`true` se copiou), para a etapa Convites da Configuração (`StepInvites`) mostrar "Link copiado"; quem não usa o retorno segue igual (o toast é o mesmo).

### PendingInviteActions
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/admin/team/PendingInviteActions.tsx`
- **Propósito:** cancelar um convite pendente na lista da Equipe.
- **Como funciona:** `"use client"`; botão "Cancelar convite" (`accent` com `ROW_ACTION_DANGER_CLASS`, `ROW_ACTION_CLASS`, `aria-label` `Cancelar convite {nome ou "sem nome"}`) abre `ConfirmDialog` ("O link deixa de funcionar. Não dá para desfazer."); sucesso = toast "Convite cancelado." e diálogo fechado; recusa (convite que já não está pendente) aparece no diálogo, que fica aberto.
- **Usa:** `ConfirmDialog`, `useAdminAction`, `Button`, `ROW_ACTION_CLASS`, `ROW_ACTION_DANGER_CLASS`.
- **Histórico:** 2026-11-21 — criado na Fase 2 (Tarefa 10). 2026-12-03 — Restyle do MVP da Equipe (N1): o botão ganha o visual das ações de linha; a confirmação e os textos não mudam.

### InviteDialog
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/InviteDialog.tsx` (client)
- **Propósito:** o "Convidar pessoa" do cabeçalho da Equipe e o modal de duas fases dele (o formulário e o link gerado).
- **Como funciona:** `trigger?: CadastroTrigger` (`"hero"` na `action` do `PageHero`, `"hero-mobile"` nos `children`). `CadastroCreateDialog` com o botão `UserPlus` "Convidar pessoa" e o título que muda com a fase ("Convidar pessoa", depois "Convite gerado"); guarda o `created` e o passa ao `InviteForm`; volta ao formulário a cada abertura (e não ao fechar, para a saída do modal não piscar o formulário). Com o link na tela, e também enquanto o "Gerar convite" espera o servidor (`pending`, avisado pelo `InviteForm`), o modal é `locked`: clicar fora e Esc não o fecham, porque o link aparece uma vez só (desvio consciente do protótipo, que fecha); só o X e o "Gerar outro convite". Cliente próprio porque o `children(close)` do modal é uma função e não atravessa a fronteira a partir do `TeamAdmin`.
- **Usa:** `CadastroCreateDialog`, `InviteForm`, `UserPlus`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1), no lugar do cartão "Convidar pessoa" inline. 2026-12-03 — Acabamento da revisão do PR 2 (F2): o modal também fica `locked` enquanto o envio está pendente (o convite já pode existir no servidor, e fechar perderia o link); se o servidor recusar, volta a fechar por clique fora e Esc.

### LinkShareBlock
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/LinkShareBlock.tsx` (client)
- **Propósito:** mostrar um link que aparece uma vez só (o do convite e o da nova senha) para copiar ou compartilhar, dentro de um modal.
- **Como funciona:** props `{ url, fieldLabel, note, shareTitle, shareText, autoFocusCopy?, children? }`. O campo somente leitura (bloco `accent` de 60px, raio 18, Geist Mono, seleciona tudo ao focar; `aria-label` = `fieldLabel`: "Link do convite" ou "Link para copiar") com o botão de ícone de 44px "Copiar o link" (tooltip "Copiar"; o nome difere do "Copiar link" do texto para este continuar único na tela); a nota; "Copiar link" (primário, `pill-md`) e "Compartilhar" (`accent`, só com `navigator.share`, detectado depois de montar pelo `useShareLink`); `children` entram depois ("Gerar outro convite"). `autoFocusCopy` leva o foco ao "Copiar link" ao montar (o convite troca o formulário, que tinha o foco, por este bloco).
- **Usa:** `useShareLink`, `Input`, `Button`, `Tooltip*`, `Copy`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1), unificando o `InviteLinkCard` e o corpo do diálogo do link de nova senha (os dois saíram); copiar, compartilhar e os avisos de falha são os de antes.

### RoleSectorFields
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/RoleSectorFields.tsx` (client)
- **Propósito:** o "Papel" e o "Setor" dos dois modais da Equipe (convidar e editar pessoa), com os mesmos controles.
- **Como funciona:** props `{ role, onRoleChange, sectors, sectorId, onSectorChange, sectorError?, disabled?, noSectorSlot? }`. O Papel no `Segmented` (`mode="radio"`, `className="h-13 w-full bg-accent"`, como o "Tipo" do item; Operador primeiro; nunca fica sem marcado); o Setor no `SelectField layout="dialog"` só para Operador; para Administrador, a nota "Administradores veem todos os setores." (bloco `accent` com `Info`). `noSectorSlot` aparece no lugar do Setor quando o papel é Operador e não há setor ativo (o convite explica e leva a Setores); sem ele o select aparece vazio e o formulário recusa ao enviar (a edição). `sectorId` já chega resolvido por quem chama.
- **Usa:** `Segmented`, `SelectField`, `dialogField`, `Info`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1), no lugar do `ChoiceGroup` e do `SelectField` que o `InviteForm` e o `PersonForm` repetiam. 2026-12-03 — `fix/onboarding-selects`: prop opcional `sectorPicker` (`"native"` por padrão, `"popup"`), repassada ao `SelectField` do Setor; a Configuração (`StepInvites`) passa `"popup"` e o `InviteForm` e o `PersonForm` da Equipe não passam nada, então não mudam.

### InviteCard
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/InviteCard.tsx` (server-safe)
- **Propósito:** o cartão de um convite pendente na Equipe.
- **Como funciona:** `<li>` (`bg-card`, raio 26, padding `18 18 18 20`, `flex-wrap`): ícone redondo de 44 em `info`/`info-foreground` com `Mail`; o nome de referência (16/600) ou "Sem nome de referência" em `muted-foreground`; o chip do papel (24px, `accent`, Geist Mono 11: "Operador · {setor}" com a bolinha da cor do setor, ou "Administrador"); "Válido até {dd/mm/aaaa às HH:MM} · Convidado por {nome}" (13,5px; "Convidado pelo sistema" sem convidante); e o `PendingInviteActions`, que no celular desce para baixo do texto. Vem numa `<ul>` com `INVITE_GRID_CLASS`.
- **Usa:** `PendingInviteActions`, `formatDateAtTimeBR`, `SECTOR_COLOR_BG`, `Mail`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1), no lugar do `AdminListRow` dos convites.

### PersonListRow
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/PersonListRow.tsx` (server-safe)
- **Propósito:** a linha de uma pessoa na tabela da Equipe.
- **Como funciona:** props `{ person, isSelf, sectors }`; `<li>` em grade (`PEOPLE_COLUMNS_CLASS`): PESSOA (`UserAvatar` de 44 com a inclinação de `avatarTilt(id)`, nome 16/600, e-mail 13,5 com reticências, selos "Você" em `primary` e `InactiveBadge`), PAPEL E SETOR (chip do papel de 26, Geist Mono 11,5; o setor com a bolinha de 9px na cor dele, com "(inativo)" se o setor foi desativado, ou "Todos os setores" para o administrador) e AÇÕES (`PersonRowActions`; a própria conta mostra só o `PasswordResetLinkButton` e a nota "Peça a outro administrador para mudar a sua conta."). Com a área útil de 1000px ou mais são três colunas (ações em 300px fixos, à direita); abaixo, a linha empilha e o papel e as ações ficam recuados 58 (`PERSON_INDENT_CLASS`). Inativa: avatar em cinza a 50%; nome, papel e setor em `muted-foreground`, sem opacidade (o contraste fica).
- **Usa:** `UserAvatar`, `InactiveBadge`, `Badge`, `PersonRowActions`, `PasswordResetLinkButton`, `avatarTilt`, `avatarUrl`, `SECTOR_COLOR_BG`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1), no lugar do `AdminListRow` das pessoas.

### TeamSkeleton
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/TeamSkeleton.tsx` (server-safe)
- **Propósito:** o esqueleto de `/admin/equipe`, com a grade da tela real.
- **Como funciona:** `CadastroHeroSkeleton`, dois títulos de seção com o contador, a grade de dois cartões de convite (`INVITE_GRID_CLASS`) e o `Card panel` com quatro linhas de pessoa na mesma `PEOPLE_COLUMNS_CLASS`; as duas listas são `aria-busy` com nomes próprios ("Carregando convites", "Carregando pessoas"). Sem título nem botão: o `h1` só vem depois do portão.
- **Usa:** `CadastroHeroSkeleton`, `Card`, `Skeleton`, `teamGrid`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1), no lugar do `AdminListSkeleton` da página.

### teamGrid
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/team/teamGrid.ts` (`INVITE_GRID_CLASS`, `PEOPLE_COLUMNS_CLASS`, `PERSON_INDENT_CLASS`)
- **Propósito:** as grades da Equipe num lugar só, para a linha, o cabeçalho e o esqueleto não divergirem.
- **Como funciona:** com a área útil (`@container/main`) de 1000px ou mais, os convites ficam em 2 colunas (gap 12) e a tabela de pessoas em `minmax(0,1.5fr) minmax(0,1fr) 300px` (gap 20; a coluna das ações é fixa para o papel e o setor alinharem de uma linha para a outra); abaixo, 1 coluna de convites e a linha de pessoa empilhada, com o papel e as ações recuados 58 (o avatar de 44 mais o gap de 14).
- **Usa:** container query `@container/main`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP da Equipe (N1).

### AdminHubCard
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/hub/AdminHubCard.tsx` (server-safe)
- **Propósito:** o cartão de um cadastro no hub de `/admin` (`AdminOverview`): o cartão inteiro é o link para a tela.
- **Como funciona:** props `{ href, title, description, icon, count, unit, nameSuffix?, tag?, inverted?, wide?, children? }`; renderiza um `<li>` (a grade é a `<ul aria-label="Cadastros">` de quem usa) com o `Link` como o próprio cartão (o mesmo desenho do `StatLink`: `bg-card`, hover `bg-accent` opaco de 150ms, `motion-reduce:transition-none`; foco por anel com `outline-solid`). Raio 30, padding 24, coluna com gap 28, `min-height` 230 (sem mínimo no celular). Nome acessível `{title}: {count} {unit}` (com `, {nameSuffix}` quando há: "Equipe: 6 pessoas ativas, 2 convites pendentes"); a descrição e o selo de estado vão em `aria-describedby`, porque o `aria-label` esconde o conteúdo de dentro. Topo: o ícone de 20 num círculo de 48 em `accent` e, à direita, a seta `ArrowUpRight` a 55% ou, com `tag`, o selo de estado (28px, Geist Mono 11,5, `.04em`, caixa alta só visual, `accent`/`muted-foreground`). Base (`mt-auto`, `flex-wrap`): o número em Satoshi 900 52 com `tabular-nums` e a unidade a 70% (15px), o `h2` do título (Satoshi 900 24) e a descrição (14,5 a 72%); o `children` fica à direita e desce para baixo do texto no celular. `inverted` (o "Comece aqui" do primeiro acesso): fundo `primary`, texto `primary-foreground`, ícone sobre `primary-foreground/15`, selo `background`/`foreground` e nenhum hover. `wide` = `HUB_WIDE_CLASS` (2 colunas).
- **Usa:** `next/link`, `lucide-react`, `hubGrid`, tokens `card`, `accent`, `primary`, `background`, `muted-foreground`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP do hub da Administração (N2), no lugar do `Card` em link da `AdminOverview`. O hover opaco em `accent` (P83) continua; o guarda `themeContrast.test.ts` agora lê as classes deste `<a>` renderizado (antes lia o código da `AdminOverview`).

### AdminHubAsides
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/hub/AdminHubAsides.tsx` (server-safe; exporta `HubTeamAside` e `HubSectorDots`)
- **Propósito:** o lado direito da base de dois cartões do hub de `/admin`, como `children` do `AdminHubCard`.
- **Como funciona:** `HubTeamAside({ personIds, pendingInvites })` (Equipe): a pilha de até 6 avatares (`HUB_TEAM_AVATARS`) de 40 por `AvatarStack` com `overlap={10}`, cada um com `avatarUrl(id)` e a inclinação de `avatarTilt(id)` (a mesma da linha de pessoa da Equipe) e, abaixo, o selo `Badge` `info` `xl` de 30px com `Mail` e "N convite(s) pendente(s)", que só existe com N > 0; alinhado à direita, sem nada se não há pessoas nem convites. `HubSectorDots({ colors })` (Setores): uma bolinha de 14 por setor ativo (`SECTOR_COLOR_BG`, gap 6), com anel de 2 na cor do cartão (`ring-card`, que vira `ring-accent` no hover do grupo `hub`); decorativo (`aria-hidden`), nada sem setores. As duas são decorativas: o que dizem já está no nome acessível do cartão.
- **Usa:** `AvatarStack`, `Badge`, `avatarUrl`, `avatarTilt`, `pluralize`, `SECTOR_COLOR_BG`, `HUB_TEAM_AVATARS` (`features/admin/hubLimits.ts`, sem `server-only`; a consulta `hub.ts` o importa de lá).
- **Histórico:** 2026-12-03 — criado no restyle do MVP do hub da Administração (N2).

### AdminHubSkeleton
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/hub/AdminHubSkeleton.tsx` (server-safe)
- **Propósito:** o esqueleto de `/admin`, com a grade da tela real.
- **Como funciona:** o hero sem voltar (`pt-7`, `pb-11`; 12 e 32 no celular; `h1` de 68, 57 com a área útil abaixo de 900 e 42 no celular) e a `<ul aria-busy aria-label="Carregando cadastros">` com os cinco cartões na `HUB_GRID_CLASS` (o da Equipe com `HUB_WIDE_CLASS`): círculo de 48, número, título e descrição. Sem título nem link: o `h1` só vem depois do portão.
- **Usa:** `Skeleton`, `hubGrid`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP do hub da Administração (N2), no lugar do `PageSkeleton` da página.

### hubGrid
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/admin/hub/hubGrid.ts` (`HUB_GRID_CLASS`, `HUB_WIDE_CLASS`)
- **Propósito:** a grade do hub de `/admin` num lugar só, para o cartão e o esqueleto não divergirem.
- **Como funciona:** 1 coluna no celular (abaixo de 860), 2 de 860 até a área útil (`@container/main`, que inclui o padding) de 1059px e 3 com 1060px ou mais, gap 16; `HUB_WIDE_CLASS` (`md:col-span-2`) faz a Equipe ocupar 2 colunas (a linha toda na grade de 2).
- **Usa:** container query `@container/main`.
- **Histórico:** 2026-12-03 — criado no restyle do MVP do hub da Administração (N2).

### Passagem de turno — `src/components/passagens/*` (Fase 3)

Componentes da passagem. Regras comuns: só tokens de cor, tema claro e escuro, situação sempre com
ícone e texto, alvo de toque ≥ 44px no celular. Quem escolhe o setor é o admin (`SectorPicker`);
o operador usa o próprio setor e nunca vê o seletor.

### SectorPicker
- **Status:** ✏️ estendido (2026-11-27)
- **Local:** `src/components/passagens/SectorPicker.tsx`
- **Propósito:** o admin escolher o setor no Início, na Nova passagem, no Histórico, em Solicitações e no Dashboard (D-F3-3, C-V8: um seletor só).
- **Como funciona:** `"use client"`; seletor deslizante (segmented control). `RadioGroup` e `Radio.Root` do Base UI: `role="radiogroup"` com `aria-label="Setor"` e um `role="radio"` (`aria-checked`, `aria-label` = nome) por setor ativo; com `allowAll`, o último é "Todos os setores" (`todos`, sem bolinha; texto visível "Todos", `aria-label` "Todos os setores"). As setas do teclado trocam de setor (radio nativo), Tab entra no marcado. Trilho `h-12 p-1 rounded-full bg-seg`, largura `min(100%, max(30rem, N*6.5rem + 0.5rem))` (480px com 4 opções; cresce com mais; rola em `overflow-x-auto` só quando nem o espaço da tela comporta); até 4 opções os segmentos dividem o trilho (`flex-1 min-w-0`; no celular cabem nos 100%, como no protótipo), com mais de 4 cada segmento tem `min-w-[6.5rem]` e o trilho rola; padding de 6px (`px-1.5`, o do botão do protótipo), altura de linha `normal`; bolinha de 8px na cor do setor (`SECTOR_COLOR_BG[color]`), nome em Satoshi 15px (`truncate`; 700 no marcado com `text-thumb-foreground`, 500 nos outros). O thumb (`bg-thumb`, `shadow-thumb`: a sombra única do app, token da Task 1) fica em `left: calc(i * 100% / N)` por variáveis CSS (`--i`, `--n`), o repouso igual no servidor, na hidratação e no pixel; o deslize é do Motion (FLIP: na troca o thumb volta para onde estava, x = a diferença de índice vezes a largura dele, e a mola `MOTION_SPRING.thumb` o leva a 0, com um pouco de sobra como a curva do protótipo); com movimento reduzido vai direto. Clicar chama `chooseSectorAction({ sectorId, path })` dentro de `useTransition`, que grava o cookie `closery_setor` e faz `redirect` para `{path}?setor={id}`; com a prop `query` (o query canônico dos filtros da tela, sem o setor) o payload é `{ sectorId, path, query }` e o servidor o reinterpreta pelo parse da tela (P45); o redirect chega como exceção e segue adiante (`unstable_rethrow`). `useOptimistic` leva o thumb ao setor novo na hora e o devolve se a action falhar. Falha da action ou exceção de rede = `toast.error`. Durante o `pending` o grupo fica `disabled` (`aria-disabled`, sem clique) e os segmentos em `opacity-60`. Clicar no setor já selecionado não faz nada. Selecionado fora da lista: nenhum marcado e thumb oculto. Alvo de toque: o segmento tem 40px acima de 860px e `max-md:h-11` (44px, centrado sobre o padding do trilho) abaixo, para o guarda `e2e/touch-targets.spec.ts`. Com mais de 4 opções e o trilho transbordando, um efeito centraliza a opção marcada rolando **só o `radiogroup`** (`group.scrollTo({ left, behavior })`, `left` com piso 0; `auto` com `prefers-reduced-motion`, senão `smooth`), ao montar e a cada troca; a janela nunca rola e sem a API (`scrollTo` ausente) nada acontece. O rótulo (que trunca) tem `title` com o nome inteiro. O `SectorSwitcher` (links) das telas Turnos e Itens continua separado.
- **Usa:** `RadioGroup`, `Radio` (`@base-ui/react`), `useSpring` e `m.span` (Motion), `MOTION_SPRING.thumb`, `usePrefersReducedMotion`, `SECTOR_COLOR_BG`, tokens `seg`, `thumb`, `thumb-foreground`, `shadow-thumb`, `ring`, `chooseSectorAction`, `sonner`. Recebe `SectorChoice` (agora com `color`).
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 7). 2026-11-25 — Fase 5 (Tarefa 3, P45): prop opcional `query`; sem ela o payload continua exatamente `{ sectorId, path }`. 2026-11-27 — visual novo (Task 7): vira o seletor deslizante em todas as telas (era `fieldset` com um `Button` por setor e `aria-pressed`); semântica `radiogroup`/`radio`; a bolinha usa a `color` que `listActiveSectors` passou a levar na Task 5; sem mudança na lógica nem na assinatura. 2026-11-27 — Task 16 (pixel): a largura mínima de 6.5rem só com mais de 4 opções (com 4, no celular de 390px o trilho rolava e cortava "Carga"); padding do segmento 12 → 6px e `leading-[normal]` (rótulo 0,8px acima do protótipo). 2026-11-27 — "Todos" no seletor: com `allowAll` o texto visível da última opção é "Todos" (com 5 opções cada segmento tem 104px e "Todos os setores" truncava), e o `aria-label` segue "Todos os setores" (contém o texto visível, WCAG 2.5.3). Com o trilho rolando (mais de 4 opções) um `useEffect` rola só o `radiogroup` (`scrollTo({ left })`, centralizando o radio marcado, só quando `scrollWidth > clientWidth`; `behavior: "auto"` com `prefers-reduced-motion`, senão `smooth`) ao montar e a cada troca; antes usava `scrollIntoView`, que também rolava a janela na vertical. O nome truncado tem `title` com o nome inteiro; o contêiner interno ganhou `shrink-0` para o primeiro segmento começar inteiro em `scrollLeft` 0. 2026-11-27 — Revisão final (F2, F11): o `scrollIntoView` (que também rolava a janela e não existe no jsdom) virou o `scrollTo` só no grupo, com guarda de API e de transbordo; `title` no rótulo, inclusive "Todos" → "Todos os setores". 2026-11-27 — Segunda rodada (G4): testes da rolagem com espiões na janela, o `left` calculado afirmado e o caso de menos movimento separado da chamada do Base UI. 2026-11-27 — Emenda do Motion (M2): o thumb vira `m.span` e perde `transition-[left] duration-[400ms] ease-[cubic-bezier(.3,1.25,.4,1)] motion-reduce:transition-none`; o `--i` e a posição de repouso não mudam; o stub de `matchMedia` do teste ganhou os ouvintes. 2026-12-01 — fechamento do visual de Passagens (Task 14): a transição vem do useScopedTransition (a do TransitionScope quando há um, a local fora dele); o grupo só fica desativado e esmaecido pela troca de setor dele (pending com o valor otimista diferente do servidor), nunca por um filtro pendente no mesmo escopo; sem escopo (Início, Nova passagem) nada muda. 2026-12-01 — Solicitações refeita (Task 12): a tela de Solicitações passa `layout="fit"` (como Passagens); a peça não muda.

### HandoverStatusBadge
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HandoverStatusBadge.tsx`
- **Propósito:** mostrar a situação da passagem (aguardando, confirmada, não confirmada, sem passagem) e o selo "Corrigida".
- **Como funciona:** Server-safe. `Badge` com ícone e texto: `awaiting` (`Clock`, `bg-info`), `confirmed` (`CircleCheck`, `bg-success`; com `confirmedByName` diz "Confirmada por {nome}"), `unconfirmed` (`TriangleAlert`, `bg-warning`), `missing` (`CircleSlash`, `bg-accent`). `corrected` acrescenta `Badge variant="outline"` com `PencilLine` e "Corrigida". Textos vêm de `situationLabel` e `CORRECTED_LABEL`.
- **Usa:** `Badge`, tokens `info`, `success`, `warning`, `accent`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 7). 2026-11-25 — Fase 5 (Tarefa 11): exporta `SITUATION_STYLE` (ícone e classe de cada situação), que o anel do dashboard reusa para o ícone das fatias; nada mais muda. 2026-11-27 — Task 15 (legibilidade): "Sem passagem" com `bg-accent` (era `bg-muted`, igual ao card na paleta nova: a pílula sumia na linha do histórico); teste novo recusa fundo igual ao do card. 2026-11-28 - Visual de Passagens (Task 7): `size="lg"` (26px) no selo de situação e no "Corrigida", que também ganha fundo `accent` (PA-D14).

### PendingHandoverCard
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/PendingHandoverCard.tsx`
- **Propósito:** cartão do topo do Início "Passagem para confirmar".
- **Como funciona:** Server-safe, só desenha (recebe `avatarSrc` pronto). `Card feature` amarelo (`--highlight`, tinta `--on-pastel`), em grid de uma coluna que vira duas (`minmax(0,1fr) minmax(0,1.2fr)`) só com área útil de 1040px ou mais. Coluna da esquerda: título "Passagem para confirmar", `{turno} · {dd/mm/aaaa}`, o avatar de quem entregou com "Entregue às {HH:mm} por {nome}" e o botão `on-pastel` "Ver passagem" (`/passagens/{id}`) no fim. Coluna da direita: o bloco "Fica para o próximo turno" (trecho do texto ou "Nada registrado para o próximo turno."). Não confirma aqui: a confirmação é no resumo.
- **Usa:** `Card` (`feature`), `buttonVariants` (`on-pastel`, `pill`), `UserAvatar`, `formatDateBR`, `formatTimeBR`, `handoverHref`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 7). 2026-11-27 — visual novo (Tarefa 11): prop nova `avatarSrc` (data URI de quem entregou, gerado por quem chama: o cartão só desenha); `Card feature` em `--highlight` com tinta `--on-pastel`, grid `minmax(0,1fr) minmax(0,1.2fr)` só com área útil ≥ 1040px, avatar de 36px (inclinado 3°) de quem entregou, bloco `--on-pastel-soft` "Fica para o próximo turno" e botão `on-pastel` "Ver passagem" com `ArrowRight` no fim da coluna; sem mudança de regra. 2026-11-27 — Task 16 (pixel): "{turno} · {data}" e "Entregue às…" com `leading-[normal]` (a linha de 27,1px empurrava o botão e o fim do cartão 1px para baixo).

### SectorPill
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/passagens/SectorPill.tsx`
- **Propósito:** o setor do operador no hero do Início, só para leitura (o admin troca pelo `SectorPicker`).
- **Como funciona:** Server-safe. Pílula de 48px em `bg-card`: bolinha de 10px na cor do setor (`SECTOR_COLOR_BG`, `aria-hidden`), "Setor" em mono 12px `text-muted-foreground` e o nome em Satoshi 700/16px com reticências. Não é botão nem link.
- **Usa:** `SECTOR_COLOR_BG`.
- **Histórico:** 2026-11-27 — criado no visual novo do Início (Tarefa 11).

### ShiftSelect / DarkField
- **Status:** ✅ pronto (2026-11-29)
- **Local:** `src/components/passagens/ShiftSelect.tsx` (cliente: Base UI `Select`)
- **Propósito:** os dois campos escuros do preenchimento/correção — turno (popover) e data nativa.
- **Como funciona:** `ShiftSelect` usa o `Select` do Base UI (semântica de lista com valor) com as partes do `ui/select` (`SelectPopup` e `SelectItem`: painel `--menu`, `popupMotion` e `Check` reservado, os mesmos dos filtros); só o gatilho é dele. Gatilho `min-h-16` (64px), `rounded-[24px]`, `border-0`, `bg-on-pastel` / `text-on-pastel-ink`, eyebrow mono 11px/500 `tracking-[0.06em]` uppercase a 65%, nome Satoshi 900 20px e horário mono 14px a 75%, `ChevronDown` 16px. Popover `bg-menu`, `shadow-menu`, raio 22, padding 6, opções `min-h-[46px]`, raio 14, `Check` 16px traço 2.6, nome Satoshi 700 15px e horário mono 13px. `DarkField` tem o mesmo desenho com `<label>` e `<input type="date">` transparente (Satoshi 900 20px), `min`/`max` e `disabled` por prop. Foco por contorno sólido de 2px na tinta `on-pastel` (o anel some sobre o fundo escuro). Hotfix: o gatilho aceita `disabled` (padrão `false`, repassado ao `Root`; o `HandoverHeader` o liga com `busy`) e ganha `focus-visible:outline-offset-2`; o `DarkField` declara `scheme-dark` (ícone nativo do calendário claro sobre o fundo escuro) e `focus-within:outline-2 outline-solid outline-offset-2` na tinta `on-pastel`; a opção realçada usa `data-highlighted:bg-accent`.
- **Usa:** `@base-ui/react/select`, `SelectPopup`, `SelectItem`, `chevronMotion`, `usePrefersReducedMotion`, `m`, `cn`, `lucide-react`, tokens `on-pastel`, `on-pastel-ink`, `menu`, `accent`, `muted-foreground`, `shadow-menu`.
- **Histórico:** 2026-11-29 — criados na Task 4 do visual de passagem de turno (D-2), com os valores lidos do protótipo renderizado; nenhuma mudança de comportamento no `HandoverHeader` (a integração é a Task 8). 2026-11-30 — hotfix das regressões (PT-01, PT-05, PT-06): `surface2` (token que não existe no app) vira `accent` e o realce da opção volta a aparecer; `disabled` trava o turno enquanto salva; foco visível e `scheme-dark` no `DarkField`. 2026-11-30 — revisão final do hotfix: o gatilho desabilitado ganha `data-disabled:opacity-60` e `data-disabled:cursor-not-allowed`, e o `DarkField` com o campo desabilitado, `has-disabled:opacity-60`. 2026-12-01 — passagem de turno refeita (Task 10): o `ShiftSelect` usa `SelectPopup`/`SelectItem` do `ui/select` (popup `width="anchor"` a 8px do gatilho de 64, ou seja a 72 do topo do campo; opção `min-h-[46px]` com nome Satoshi 700 15 truncável e horário mono 13 em `muted-foreground`) e o chevron gira pelo `chevronMotion` (`data-slot="select-chevron"`); o gatilho passa a `pr-[18px]` (protótipo `10 18 10 20`). O `DarkField` ganha `flex-[0_1_220px]` e o input perde o `h-11` (`p-0 leading-[normal]`): o campo mede 64 pelo `min-h-16` e não estica a linha do turno; a API não muda.

### HandoverStatusBlock
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverStatusBlock.tsx` (server-safe)
- **Propósito:** o bloco de status da passagem em largura inteira ("Aguardando recebimento", "Confirmada"), dentro de um cartão na cor do setor. Extraído do `MyShiftCard` para o resumo da passagem reaproveitar.
- **Como funciona:** `<p>` `self-stretch` com raio 22, padding 18/22, Satoshi 700/16 (`leading-[normal]`) e ícone de 18px `aria-hidden` (traço 2.2). `tone` escolhe o fundo e a tinta no `STATUS_TONE`: `pending` (`bg-on-pastel/10`, `text-on-pastel`, `Clock`) e `confirmed` (`bg-on-pastel-success-soft`, `text-on-pastel-success`, `CircleCheck`). O `STATUS_TONE` é exportado: o `themeContrast.test.ts` lê o alfa e os tokens daqui (uma fonte só). `className` de quem usa vence a base (`cn`). O tom `unconfirmed` ("Não confirmada") entra na Task 15 desta branch.
- **Usa:** `cn`, `lucide-react`, tokens `on-pastel`, `on-pastel-success`, `on-pastel-success-soft`.
- **Histórico:** 2026-12-01 — extraído do `MyShiftCard` (passagem de turno refeita, Task 2), sem mudar o desenho nem o texto; o Início segue com os mesmos testes. 2026-12-01 — visual refeito de Passagem de turno (Task 15): o tom `unconfirmed` (`TriangleAlert`, `bg-on-pastel-warning-soft` e `text-on-pastel-warning`, fixos nos dois temas, PD-E9), com o par medido nos cinco pastéis no `themeContrast.test.ts`.

### HandoverSectorCard
- **Status:** ✅ pronto (2026-11-29)
- **Local:** `src/components/passagens/HandoverSectorCard.tsx`
- **Propósito:** cartão do setor nos quatro estados do fluxo de passagem (preenchimento, resumo, corrigir e corrigir com motivo); distinto do `MyShiftCard` do Início.
- **Como funciona:** `Card variant="feature"` na cor do setor (`SECTOR_COLOR_BG[color]`, nunca ciclada) com `relative isolate` e `SectorColorFade` (a troca de cor só no cliente, sem piscar na hidratação; movimento reduzido troca na hora). `gap-5` (20px do protótipo) entre o cabeçalho e o conteúdo. Cabeçalho: eyebrow "Setor" em Geist Mono 12px/500, `tracking-[0.06em]`, caixa alta, `text-on-pastel-muted` (#33302a) e nome em Satoshi 900 40px (`leading-none`, `tracking-[-0.03em]`) ou 32px no celular; `badges` opcionais à direita (usados no resumo). Tinta `text-on-pastel` em todas as cores de setor. Props `{ color, sectorName, eyebrow?, badges?, children?, className? }`.
- **Usa:** `Card`, `SectorColorFade`, `SECTOR_COLOR_BG`, tokens `on-pastel`, `on-pastel-muted`, `sector-*`.
- **Histórico:** 2026-11-29 — criado no visual de passagem de turno (Task 3), com os valores lidos do protótipo renderizado (raio 32, gap 20, eyebrow e nome 40/32).

### MyShiftCard
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/MyShiftCard.tsx`
- **Propósito:** cartão "Passagem do meu turno" do Início, nos cinco estados.
- **Como funciona:** Server-safe. `Card variant="feature"` na cor do setor (`SECTOR_COLOR_BG[sectorColor]`; a troca de cor é o `SectorColorFade`: a cor de antes some em 0,4 s, também quando o cartão remonta, e troca na hora com movimento reduzido) e tinta `text-on-pastel`. Topo: `<h2>` "Passagem do meu turno" e o chip do setor (`sectorName`, Geist Mono 12 px, reticências se longo). Corpo: nome do turno (Satoshi 700, 20 px), horário `{início}–{fim}` (Satoshi 900, `tabular-nums`, 64 px; 52 px em 2 colunas com área útil < 1240 px e 44 px no celular, por container query de `@container/main`) e a data em mono. `start`/`continue`: `ShiftProgressBar` e "Turno sugerido pelo horário de agora.". `start` → "Começar passagem"; `continue` → pílula `bg-on-pastel-soft` com `UserAvatar` de 34 px (`avatarSrc`, de quem salvou) e "Rascunho salvo às … por …" + "Continuar passagem"; `delivered` → bloco de largura inteira "Aguardando recebimento" (`<p>` `self-stretch`, raio 22 px, padding 18/22 px, Satoshi 700/16 px, `Clock` de 18 px `aria-hidden`, `bg-on-pastel/10` e `text-on-pastel`) e, 12 px abaixo, a linha de entrega (`flex items-center gap-2.5`: `AvatarStack` de 36 px com quem entregou a +3°, de `deliveredAvatarSrc`, e "Entregue às … Aguardando recebimento." em 15 px/1,5, numa string só, um nó de texto como no protótipo) + "Ver passagem"; `confirmed` → o mesmo bloco em verde, "Confirmada" com `CircleCheck` (`bg-on-pastel-success-soft` e `text-on-pastel-success`), e a linha com a pilha (quem entregou a +3°, por cima; quem confirmou a −4°, de `confirmedAvatarSrc`, 8 px sobreposto) e "Entregue por … Confirmada por …" + "Ver passagem"; sem avatar, a frase aparece sozinha; `no-shifts` → "Nenhum turno neste setor." (Satoshi 900, 32 px) e, só para o admin, "Ir para Turnos". Rodapé (`mt-auto`): o primário (`on-pastel`, `pill`, 22px de padding, com `ArrowRight`) e o secundário "Ver todas as passagens" (`on-pastel-secondary`, `pill` com `px-5` pelo `cn`: 20px, como no protótipo), em todos os estados. Admin leva `&setor=` no link de começar.
- **Usa:** `Card`, `buttonVariants`, `UserAvatar`, `AvatarStack`, `ShiftProgressBar`, `SectorColorFade`, `SECTOR_COLOR_BG`, `newHandoverHref`, `handoverHref`; tokens `on-pastel`, `on-pastel-success`, `on-pastel-success-soft`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 7). 2026-11-27 — visual novo do Início (Task 12): cor do setor, chip, horário grande, barra do turno, avatar do rascunho, selos pastel e rodapé com secundário; props novas `sectorName`, `sectorColor` e `avatarSrc`; o `no-shifts` passou a ter o link "Ver todas as passagens". 2026-11-27 — Task 16 (pixel): título, nome do turno, data, "Turno sugerido…", texto do rascunho e do sem-turnos com `leading-[normal]` (a barra descia 4px); selos de estado com `leading-[normal]` depois do `text-[13px]` (o twMerge do Badge descarta o `leading` que vem antes). 2026-11-27 — Pack de correção do Início (Task 18, spec §6.4.1): `delivered` e `confirmed` trocam o selo pastel por um bloco de largura inteira (neutro `on-pastel/10` e verde `on-pastel-success*`) e ganham avatar na linha de entrega (pilha de dois no `confirmed`); props novas `deliveredAvatarSrc` e `confirmedAvatarSrc`. 2026-11-27 — Pixel do pack de correção: a frase da linha de entrega (`delivered` e `confirmed`) vai montada numa string só; partida em vários nós de texto (com os comentários do SSR entre eles), o Chromium posicionava alguns glifos diferente do protótipo (cartão de 0,004–0,019% para 0,000–0,002%). 2026-11-27 — Segunda rodada (G10): `STATUS_TONE` exportado para o `themeContrast.test.ts` ler o alfa do bloco "Aguardando recebimento" e os tokens do "Confirmada" do próprio componente (uma fonte só); testes do traço 2.2 dos ícones dos blocos, da pilha só com quem confirmou e do avatar com "outra pessoa". 2026-11-27 — Emenda do Motion (M2): o `Shell` troca `transition-colors duration-[450ms] motion-reduce:transition-none` por `relative isolate` e a camada `SectorColorFade` (o crossfade de antes não rodava porque a troca de setor remonta o cartão, P87). 2026-12-01 — o bloco de status e o `STATUS_TONE` saem para o `HandoverStatusBlock` (passagem de turno refeita, Task 2); o cartão importa o componente e o desenho não muda.

### SectorColorFade
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/passagens/SectorColorFade.tsx` (`"use client"`)
- **Propósito:** a troca de cor do `MyShiftCard` quando o admin muda de setor.
- **Como funciona:** o cartão já pinta a cor nova pela classe (servidor); esta camada (`absolute inset-0 -z-10`, `aria-hidden`, dentro do cartão `relative isolate`, por baixo do conteúdo) mostra a cor de antes e some em `COLOR_FADE` (0,4 s, só opacidade), e sai do DOM ao terminar. Decide num efeito de layout (antes da pintura). A troca de setor remonta o cartão: a cor do último cartão fica numa memória do módulo por até `REMOUNT_WINDOW_MS` (2 s), escrita na limpeza do efeito de layout (que roda antes dos efeitos do cartão novo); só o cliente toca nela, e `resetSectorColorMemory()` a zera nos testes. No primeiro render não existe (nada no HTML do servidor nem na hidratação); com movimento reduzido, a cor troca na hora.
- **Usa:** `motion/react-m`, `SECTOR_COLOR_BG`, `COLOR_FADE`, `usePrefersReducedMotion`.
- **Histórico:** 2026-11-27 — criado na emenda do Motion (M2): substitui o `transition-colors duration-[450ms]` do cartão.

### ShiftProgressBar
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/passagens/ShiftProgressBar.tsx` (server-safe)
- **Propósito:** barra de quanto do turno já passou, nos estados `start` e `continue` do `MyShiftCard`.
- **Como funciona:** recebe o `ShiftProgress` já calculado no servidor (`shiftProgress`). Trilho de 10 px (`bg-on-pastel-track`) com o preenchimento `bg-on-pastel` na largura `pct` (presa entre 0 e 100; `NaN` vira 0); abaixo, em Geist Mono 12 px com `tabular-nums`: início · "agora HH:MM" · fim. O trilho é uma `progressbar` (`aria-label` "Progresso do turno", `aria-valuenow` arredondado e `aria-valuetext`).
- **Usa:** tokens `on-pastel`, `on-pastel-track`, `on-pastel-muted`; tipo `ShiftProgress`.
- **Histórico:** 2026-11-27 — criado no visual novo do Início (Task 12).

### HomeCards
- **Status:** ✅ pronto (2026-11-27)
- **Local:** `src/components/passagens/HomeCards.tsx` (server-safe)
- **Propósito:** os cartões do Início depois do hero, numa peça só (o `HomeHandovers` lê os dados; este desenha).
- **Como funciona:** coluna com gap 16: `InviteTeamCard` (se `inviteCounts` não for nulo), `PendingHandoverCard` (se houver) e uma linha em grid com `MyShiftCard` e `RequestsHomeCard`. A linha é `grid-cols-[minmax(0,1fr)]` e vira `minmax(0,1.3fr) minmax(0,1fr)` com `@min-[1040px]/main:` (área útil do `@container/main`, não a janela). Monta no servidor a URL dos avatares (`avatarUrl`, rota `/api/avatar/v2/<id>`): quem entregou a passagem pendente (`pending.deliveredById`), quem salvou o rascunho (`saved.byId`), quem entregou e quem confirmou a passagem do meu turno (`mine.deliveredById`, `mine.confirmedById`; id vazio ou nulo não vira avatar) e quem está logado (`actorId`: convite e solicitações vazias). Admin leva `?setor=` nos links.
- **Usa:** `InviteTeamCard`, `PendingHandoverCard`, `MyShiftCard`, `RequestsHomeCard`, `avatarUrl`, `requestsHref`.
- **Histórico:** 2026-11-27 — criado no visual novo do Início (Task 14). 2026-11-27 — Pack de correção (Task 18): avatares de quem entregou e de quem confirmou para o `MyShiftCard` (`deliveredAvatarSrc`, `confirmedAvatarSrc`).

### HomeHandovers
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HomeHandovers.tsx`
- **Propósito:** os cartões de passagem do Início.
- **Como funciona:** Server Component assíncrono, dentro de `<Suspense>` (lê sessão, `searchParams` e o cookie). Operador: setor próprio. Admin: `resolveScreenSector` (URL → cookie → primeiro ativo) e `SectorPicker` (sem `allowAll`: no Início não há "Todos"); sem setor ativo, estado vazio com link para Setores. Setor inativo do operador: "Seu setor está inativo.". Ordem (no `HomeCards`): `InviteTeamCard` (admin sozinho, sem convites e sem o cookie de dispensa), `PendingHandoverCard` (se houver) e, lado a lado, `MyShiftCard` e `RequestsHomeCard` (Fase 4: `getHomeRequests` com o mesmo `now` do `getHomeHandovers`; o link "Ver solicitações" leva `?setor=` para o admin). Setor inativo e admin sem setor ativo: só o estado vazio, sem o cartão.
- **Usa:** `requireUser`, `resolveScreenSector`, `getHomeHandovers`, `getHomeRequests`, `getAdminOverviewCounts` e `readInviteCardDismissed` (só admin), `shouldShowInviteCard`, `HomeCards` (que monta os cartões e os avatares: `RequestsHomeCard`, `requestsHref` e `avatarUrl` são dele), `SectorPicker`, `SectorPill`, `EmptyState`, `buttonVariants` e o ícone `ChartColumn` ("Ver o dashboard").
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 7). 2026-11-24 — Fase 4 (Tarefa 13): cartão de solicitações depois de "Passagem do meu turno". 2026-11-25 — Fase 5 (Tarefa 1, P48): a resolução do setor vem de `resolveScreenSector` (sem mudar o comportamento). 2026-11-27 — visual novo (Tarefa 11): devolve a linha do hero (`data-slot="home-hero-row"`: o seletor do admin ou o `SectorPill` do operador, e o botão "Ver o dashboard") e, depois, os cartões em `data-slot="home-cards"` (`gap-4`, ponto de extensão do convite e do grid). Os ramos de erro (setor inativo, sem setor ativo) também levam a linha, só com o botão do dashboard. Espaçamento do hero: `pt-8 pb-10` (`max-md:pt-6 max-md:pb-7`). 2026-11-27 — visual novo do Início (Task 12): passa `sectorName`, `sectorColor` e o avatar do rascunho ao `MyShiftCard`. 2026-11-27 — visual novo do Início (Task 14): lê `getAdminOverviewCounts` (só admin) e o cookie de dispensa, calcula o primeiro acesso com `shouldShowInviteCard` e entrega o JSX dos cartões ao `HomeCards`; o cartão "Convide sua equipe" abre a lista. 2026-11-27 — Task 16 (pixel): o `ml-auto` do "Ver o dashboard" só vale sem o seletor/pílula (ramos de erro, à direita); com eles, o `justify-between` o põe à direita no desktop e, quando a linha quebra no celular, ele fica à esquerda, como no protótipo (screenshot 13). 2026-11-27 — Segunda rodada (G6): "Usa" em dia com os imports (o `RequestsHomeCard`, o `requestsHref` e o `avatarDataUri` passaram ao `HomeCards` na Task 14).

### QuantityCounter
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/QuantityCounter.tsx`
- **Propósito:** contagem inteira de `min` (padrão 0) a 99.999 com −/+ e digitação (ui-rules §2.2: número nunca em branco).
- **Como funciona:** `"use client"`, controlado (`value`, `onChange`, `onCommit`). `<fieldset>` com legenda do item (só para leitor de tela); os três controles ficam dentro de uma pílula `h-12`/`max-md:h-[52px]`, `rounded-full`, `bg-accent`, `p-1`. Botão − (`aria-label` `Diminuir {item}`, tooltip "Diminuir", trava em `min`, padrão 0) e + (`Aumentar {item}`, tooltip "Aumentar", trava no teto) são redondos de `size-10`/`max-md:size-11` (40px visual no desktop, 44px de alvo no celular), ícones de 16px com traço 2.6. Campo `w-14`, sem borda/fundo, `font-heading text-base md:text-[20px]` (16px no celular, 20px no desktop) `tabular-nums text-center`, `inputMode="numeric"`, `maxLength={5}`, `aria-label` `Quantidade de {item}`, seleciona tudo ao focar. Só dígitos; zeros à esquerda somem. O campo pode ficar vazio só no buffer enquanto se digita: ao sair vira `min` e chama `onChange(min)`/`onCommit(min)`. −/+ chamam `onChange` e `onCommit`. A unidade fica ao lado em `min-w-[52px]`, 14px, `muted-foreground`, salvo com `showUnit={false}` (quem monta mostra a unidade em outro lugar). Prop `tone` (`"accent"`, o padrão, ou `"card"`): o fundo da pílula; `card` quando o contador está dentro de um bloco `accent`.
- **Usa:** `Button` (`icon`), `Input`, `Tooltip`, `sanitizeQuantityInput`, `parseQuantity`, `stepQuantity`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8); 2026-11-24 — prop `min` (padrão 0, comportamento anterior intacto): − desativa em `value <= min`, digitar abaixo do mínimo fica só no campo e sair com vazio ou abaixo dele salva o mínimo; `stepQuantity(value, delta, min = 0)`. A solicitação usa `min={1}` (Fase 4, Tarefa 10). 2026-11-29 — visual de passagem de turno (Task 7): pílula de 48px em `surface2`, botões 40/44px e valor Satoshi 900/20; contrato de autosave intacto; 444 testes de passagens verdes. 2026-11-30 — hotfix das regressões (PT-01, PT-03): pílula `bg-accent` (o `bg-surface2` não gerava CSS) e valor de 16px no celular e 20px no desktop. 2026-12-01 — Passagem de turno refeita (Task 11, PD-E16): a pílula fica de 48px em todas as larguras (sai o `max-md:h-[52px]`); os botões ficam de 40px (sai o `max-md:size-11`) e, abaixo de 860px, ganham a área de 44px por um `::after` de 2px por lado (`max-md:after:-inset-0.5`; o E2E de alvos soma a folga). Os botões passam a ser `PressButton` direto, com o aperto em `PRESS_SCALE_COUNTER` (0,9); o valor 0 fica em `muted-foreground` e o campo ganha `dark:bg-transparent` (o `dark:bg-input/30` do `Input` base vencia o `bg-transparent`). A Solicitação (`RequestForm`) usa o mesmo contador e herda o desenho. A API é a mesma. Unidade do contador com altura de linha normal (passe de pixel). 2026-12-01: Foco por contorno sólido de 2px nos botões de passo; Enter no campo grava e não envia o form. 2026-12-23 — Modal "Nova solicitação" no desenho novo: props opcionais `tone` e `showUnit` (a linha de item usa `card` e sem unidade ao lado); a Passagem de turno não passa nenhuma e não muda.

### useHandoverAutosave
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/useHandoverAutosave.ts`
- **Propósito:** salvamento automático por campo da passagem (F3-3).
- **Como funciona:** `"use client"`. `change(campo)` agenda o envio com debounce de 800 ms por campo; `commit(campo)` envia já (onBlur, −/+). **Fila serial**: uma requisição em voo por vez, e o valor mais novo de cada campo vence (chave `occurrences`, `nextShift`, `quantity:{item}`, `note:{item}`). Falha (`ok: false` ou exceção) vira `status: error`, mantém o digitado e **para a fila** até `retry()`; o evento `online` também reenvia. `flush()` envia tudo e devolve `true` só se nada ficou sem salvar (o botão "Entregar turno" e a troca de turno/data dependem disso). `beforeunload` só enquanto houver algo não salvo; ao desmontar, envia o pendente sem esperar. Nunca lança. Não revalida a tela: a action de salvar não chama `revalidatePath`.
- **Usa:** `saveHandoverFieldAction` (injetada), `AUTOSAVE_DEBOUNCE_MS`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8). 2026-12-01 — Passagem de turno refeita (Task 11, PD-E6): opção `hasLocalDraft` (texto digitado e ainda local, como a observação aberta) soma-se ao `hasUnsaved` só no aviso de `beforeunload`; o status e o `hasUnsaved` continuam sendo os da fila.

### AutosaveIndicator
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/AutosaveIndicator.tsx`
- **Propósito:** dizer, em texto, o estado do salvamento automático.
- **Como funciona:** `"use client"`. `<output aria-live="polite">` (papel `status`) com "Salvando…", "Salvo às {HH:mm}", "Último salvamento às {HH:mm} por {nome}" (estado inicial vindo do servidor), "Nada salvo ainda." ou, no erro, "Não salvo." + a mensagem + botão "Tentar de novo" (`outline`, `sm`). Cada estado leva um ícone decorativo (`aria-hidden`) ao lado do texto.
- **Usa:** `Button`, `formatTimeBR`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8); 2026-11-21 — ícones por estado (revisão final). 2026-11-29 — visual de passagem de turno (Task 8): região 14px com gap 8 e botão de erro em pílula de 40px (44px no celular) em `--destructive`; texto e `aria-live` intactos. 2026-12-01 — Passagem de turno refeita (Task 13): variante `compact` (13.5px, uma linha com ellipsis; o erro vira o botão "Não salvo · Tentar de novo"; a mensagem real fica `sr-only`) e o "Tentar de novo" do `full` passa a `Button danger-soft` de 40px (44 no celular), fora do `<output>`; no erro a região inteira fica em `--destructive`. Passe de pixel: o texto do cartão de ação com altura de linha normal.

### ItemLineField
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/ItemLineField.tsx`
- **Propósito:** uma linha de item da passagem: nome, contador e observação opcional.
- **Como funciona:** `"use client"`; renderiza um `<li>` (a lista é do `HandoverFields`). Nome em `font-medium`, `QuantityCounter` e o botão discreto "Adicionar observação" (32px, fundo transparente, tinta `muted-foreground`, `-ml-2`) que revela o campo `Observação de {item}` (`maxLength` 200, 44px, raio 16, `bg-accent`, 16px (`text-base md:text-base`)); a observação já vem aberta quando existe. Ao editar aparecem também "Cancelar observação" e "Salvar observação" (pílulas redondas de 44px); Enter salva, Esc cancela. O contrato do autosave não mudou: digitar chama `onNoteChange`, sair do campo e os botões chamam `onNoteCommit`. Hotfix: a referência da observação é o texto confirmado (o valor de `note` ao abrir, trocado no ✓ ou no Enter). X e Esc voltam o campo a ela (`onNoteChange` e `onNoteCommit` com a referência; fecha se ela é vazia); ✓ e Enter confirmam o texto do campo (fecha se vazio); o ✓ fica desabilitado só com campo e referência vazios; sair do campo continua gravando.
- **Usa:** `QuantityCounter`, `Button`, `Input`, `lucide-react`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8). 2026-11-29 — visual de passagem de turno (Task 7): botão de abrir discreto e campo/cancelar/salvar com as medidas do protótipo, sem alterar o autosave; 443 testes de passagens verdes. 2026-11-30 — hotfix das regressões (PT-01, PT-02, PT-03): `bg-accent`, 16px e a referência da observação (X/Esc descartam a edição de verdade e o ✓ habilita ao digitar). 2026-11-30 — revisão final do hotfix: `dark:bg-accent` no campo da observação, porque o `dark:bg-input/30` do `Input` base vencia o `bg-accent` no tema escuro. 2026-12-01 — Passagem de turno refeita (Task 11, PD-E6, PD-E18): a descrição de "Como funciona" acima é a anterior. Vale: a linha é `border-t py-4` (o `HandoverFields` perdeu o `divide-y`), nome em Satoshi 700 16 com quebra de linha, `QuantityCounter` e a observação em três estados, que agora é o `ItemNoteField` (estado 1 "Adicionar observação", 2 editando, 3 salva com excluir). As props `onNoteChange`/`onNoteCommit` saem: entram `noteDraft`, `onNoteOpen`, `onNoteDraftChange`, `onNoteCancel`, `onNoteConfirm` e `onNoteDelete`, mais `changedFrom` (só no tipo; a Task 18 o lê). Sem `"use client"` (não tem mais estado). 2026-12-01 — Passagem de turno refeita (Task 18): `changedFrom` desenha o selo "Era X" (`Badge info sm` com `PencilLine` 11) logo depois do nome, no mesmo `flex-wrap` (gap 10) e antes do contador; "Era outra obs." quando só a observação mudou. Só a Corrigir com motivo o passa.

### ItemNoteField
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/ItemNoteField.tsx`
- **Propósito:** a observação de um item em três estados (README "Estado"), sem estado próprio: o texto em edição é o `draft` do pai (`useNoteDrafts`) e quem grava é o pai.
- **Como funciona:** `"use client"`. (1) sem observação: o botão "Adicionar observação" (32px, 44px no celular, transparente, `-ml-2`, `Plus` 14, Geist 13.5/500 em `muted-foreground`, hover `accent`); (2) editando (`draft !== undefined`): `Input surface` de 44 (`maxLength` 200, 16px, foco automático, cursor no fim), X (`surface` em `accent`) e ✓ (primário; desabilitado a .4 quando o campo é vazio e não há observação anterior), cada um com tooltip ("Cancelar (Esc)", "Salvar (Enter)"); Esc e X descartam, Enter e ✓ confirmam, sair do grupo (campo, X, ✓) confirma com texto e cancela com o campo vazio; (3) salva: bloco clicável `accent` de raio 16 (mínimo 44, `PencilLine` 15, texto 15, cursor de texto) e o excluir (`Button danger-soft` `icon-pill`, `Trash2` 17, tooltip "Excluir observação"). X, ✓ e excluir seguram o foco com `onPointerDown` e `onMouseDown` (`preventDefault`), para o blur do clique não confirmar antes do X. Ao fechar por ação da pessoa o foco volta ao gatilho que abriu. Rótulos (PD-E18): "Adicionar observação em {item}", "Observação de {item}", "Editar observação de {item}", "Cancelar observação de {item}", "Salvar observação de {item}", "Excluir observação de {item}"; o grupo do editor é "Editando observação de {item}".
- **Usa:** `Button`, `Input surface`, `Tooltip`, `lucide-react`, `ITEM_NOTE_MAX_LENGTH`.
- **Histórico:** 2026-12-01 — criado na Task 11 da Passagem de turno refeita (PD-E6, PD-E18).

### useNoteDrafts
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/useNoteDrafts.ts`
- **Propósito:** o texto das observações enquanto se edita (rascunho local, fora dos valores do formulário e do autosave).
- **Como funciona:** `"use client"`. `drafts` (itemId → texto, só os abertos), `isOpen`, `open(itemId, inicial)`, `change`, `cancel`, `confirm(itemId)` (fecha e devolve o texto com `trim`, ou `undefined` se não estava aberto: o blur que sobra depois do Enter nunca grava duas vezes), `confirmAll()` (entregar, ver o resumo, trocar turno ou data, registrar a correção) e `hasOpen`. A fonte de verdade é uma ref: `confirm` e `confirmAll` enxergam o último `change` do mesmo evento. As funções têm identidade estável.
- **Usa:** `react`.
- **Histórico:** 2026-12-01 — criado na Task 11 da Passagem de turno refeita (PD-E6).

### HandoverFields
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HandoverFields.tsx`
- **Propósito:** o corpo do formulário da passagem, sem estado próprio (reaproveitado pela correção com motivo).
- **Como funciona:** `"use client"`. Seções Controles e Estoque (ajudas: soma no período / contagem de agora), só as que têm itens; sem nenhum item, `EmptyState` correspondente (admin: link para a administração de itens). Depois vêm as duas seções de texto (a de ocorrências e a destacada do próximo turno), com `Textarea` `text-base`, `maxLength` 2.000 e contador "{n} de 2.000 caracteres" só a partir de 90%; a segunda com destaque e ícone. Valores e eventos (`onChange`, `onCommit`) vêm do pai. Prop opcional `afterItems` (nó): renderizada depois de Controles/Estoque (ou do estado vazio de itens) e antes das seções de texto; sem ela nada muda. Visual do handoff de passagem: toda seção é um card `rounded-[32px]`, `p-8`/`max-md:p-5.5`, `gap-2.5` (10px); títulos Satoshi 700 20px; o destaque usa `bg-highlight` com tinta `text-on-pastel` e título Satoshi 900 26px (22px no celular), no lugar do antigo `border-warning-foreground/40 bg-warning/30`. Hotfix: no cartão amarelo (`emphasized`) a ajuda usa `text-on-highlight-muted` e a textarea usa `border-0 bg-on-pastel-soft` com foco `outline-2 outline-solid outline-on-pastel`.
- **Usa:** `ItemLineField`, `EmptyState`, `Field*`, `Textarea`, `cn`, tokens `card`, `highlight`, `on-pastel`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8). 2026-11-24 — Fase 4 (Tarefa 13): slot `afterItems` para a seção de solicitações abertas. 2026-11-29 — visual de passagem de turno (Task 5): seções em cards com os raios/paddings/tipografia do protótipo; destaque passa a `bg-highlight`/`text-on-pastel`; 21 testes verdes. 2026-11-30 — hotfix das regressões (PT-04): ajuda do cartão amarelo legível (par `on-highlight-muted` sobre `highlight`, já medido no `themeContrast.test.ts`) e textarea com fundo e foco próprios. 2026-11-30 — revisão final do hotfix: a textarea do cartão amarelo com `dark:bg-on-pastel-soft` (o `dark:bg-input/30` da `Textarea` base vencia no escuro) e `focus-visible:ring-0`, para o foco ser só o contorno de 2px `on-pastel`. 2026-12-01 — Passagem de turno refeita (Task 11): recebe `noteDrafts` (`useNoteDrafts`), `onNoteConfirm(itemId)` e `onNoteDelete(itemId)` do formulário; digitar numa observação não chama mais `onChange`/`onCommit`, só a confirmação sai (o pai grava). 2026-12-01 — Passagem de turno refeita (Task 12, PD-E7): o cartão do item fica com `28px 32px 12px` (22/22/8 no celular) e `gap-1`, com o cabeçalho "título + N de M com valor" (mono 12, `sectionCountLabel(filledCount(...))`: quantidade > 0 ou observação com texto depois do `trim`); as linhas são as do `ItemLineField` (`border-t py-4`). Os cartões de texto têm `28px 32px` e o `Textarea variant="surface"` (4 linhas, mínimo 120; `tone="on-pastel"` no amarelo, que agora tem o alerta de 20 e o contador na tinta do amarelo); os overrides locais de fundo e foco saíram. A coluna tem `gap-4` (era `gap-8`). Sem itens, o vazio é um `EmptyCard` de cartão com avatar de 64 (arte `vazio-itens`) e, para o admin, o link "Ir para Itens" com seta, no lugar do `EmptyState` tracejado. 2026-12-01 — Passagem de turno refeita (Task 18): prop `originals?: FieldValues | null` (só a Corrigir com motivo): cada linha de item recebe `changedFrom(originals, values, itemId)` para o selo "Era X". Sem `originals` nenhum selo. 2026-12-01 — passe de pixel (topo): o slot passa a se chamar beforeItems e vem antes de Controles e Estoque (README §1.3). Título das seções Controles e Estoque com altura de linha normal, como no protótipo (passe de pixel). Passe de pixel: o título de Ocorrências com altura de linha normal e a ajuda dos cartões de texto sem a margem negativa, com 6px antes do campo.

### HandoverHeader
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HandoverHeader.tsx`
- **Propósito:** setor, turno e data do formulário (D-F3-2).
- **Como funciona:** `"use client"`. Setor em texto (`FieldTitle`, nunca `<label>` sem controle); `SelectField` "Turno" (`{nome} ({início}–{fim})`) e `<input type="date">` "Data" (`min` = hoje − 31 dias, `max` = hoje; valor vazio ou fora da janela é ignorado). Trocar turno ou data chama `beforeNavigate` (o `flush` do salvamento) e só então `router.push` para `/passagens/nova?turno=&data=` (+ `&setor=` do admin); a troca de turno mantém a data e vice-versa. A data só vale ao sair do campo, com Enter ou depois de 700 ms sem digitar (digitar "15" pelo teclado não salta para o dia 01). Prop `onPendingChange(pending)` avisa o formulário enquanto uma troca está em andamento. Se não deu para salvar, toast "Não foi possível salvar. Tente de novo antes de trocar de turno." e não navega. Campos desabilitados enquanto salva ou navega.
- **Usa:** `SelectField`, `Field*`, `Input`, `newHandoverHref`, `sonner`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8). 2026-11-22 — revisão final: data por blur/Enter/pausa de 700 ms e `onPendingChange`. 2026-11-24 — Fase 4 (Tarefa 3, P29): "Setor" com `FieldTitle` no lugar do `FieldLabel` órfão. 2026-11-29 — visual de passagem de turno (Task 8): setor/turno/data passam a morar dentro do `HandoverSectorCard` da cor do setor, com `ShiftSelect` (popover Base UI) e `DarkField` no lugar dos campos antigos; prop `sectorColor` nova, navegação/debounce/permissões intactos (40 testes de header/form verdes). 2026-12-01 — passagem de turno refeita (Task 10): o turno vai num invólucro `min-w-0 flex-[1_1_240px]` e a data é `flex-[0_1_220px]` (lado a lado; a 390 o turno ocupa a linha e a data desce); ao terminar o `busy` (a troca falhou ou a navegação acabou), o foco volta ao gatilho do turno se a troca saiu dele (a marca atravessa a remontagem do formulário por uma variável do módulo, lida só em efeito) e nunca se a pessoa já foi para outro campo; a troca de data não mexe no foco. A API não muda. 2026-12-01 — passe de pixel (topo): cartão do setor com padding 28/32 a partir de md (22 no celular).

### HandoverForm
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HandoverForm.tsx`
- **Propósito:** formulário da passagem com salvamento automático e "Entregar turno".
- **Como funciona:** `"use client"`; o chamador põe `key={turno:data}` para remontar ao trocar. Estado controlado dos valores (nunca em branco: `0` e textos vazios), `useHandoverAutosave`, `HandoverHeader` (modo `draft`), `HandoverFields` e `AutosaveIndicator`. **Entregar turno** faz `flush()` antes; se algo ficou sem salvar, mostra "Há alterações sem salvar. Toque em “Tentar de novo” e entregue de novo." e não entrega; com sucesso, toast "Turno entregue." e navega para o resumo (o botão fica travado até a navegação); `ALREADY_DELIVERED` e outras falhas aparecem no próprio formulário, sem perder o digitado. Sem diálogo de confirmação. Enquanto uma troca de turno ou data está em andamento, os campos e "Entregar turno" ficam travados e `deliver()` recusa. No modo `edit` (passagem entregue) não há cabeçalho nem botão, só o botão "Ver resumo" (espera o `flush()` e então navega; se o salvamento falhar, fica na tela e mostra "Há alterações sem salvar. Toque em “Tentar de novo” antes de ver o resumo."). Prop opcional `requestsSection` (nó) repassada ao slot `afterItems` do `HandoverFields`: só o rascunho a recebe (a edição da entregue e a correção com motivo não mostram solicitações).
- **Usa:** `useHandoverAutosave`, `useAdminAction`, `saveHandoverFieldAction`, `deliverHandoverAction`, `HandoverHeader`, `HandoverFields`, `AutosaveIndicator`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8). 2026-11-22 — revisão final: trava durante a troca de turno/data; "Ver resumo" com mensagem própria. 2026-11-24 — Fase 4 (Tarefa 13): prop `requestsSection`. 2026-11-29 — visual de passagem de turno (Task 13): "Entregar turno" em `pill-lg` 56px/Satoshi 17, "Ver resumo" em `pill-md` 52px, ajuda 13px; esqueletos de `/passagens/nova` e `/passagens/[id]` com h1 72/44 e cards de raio 32. 26 testes verdes. 2026-11-29 — Task 15: grade `grid-cols-[minmax(0,1fr)_340px]` em `@min-[1080px]/main` com rail direito sticky contendo checklist "Antes de entregar" (4 entradas com marcador e contagem) e card de autosave/entrega; no celular o rail vem abaixo. 27 testes verdes. 2026-12-01 — Passagem de turno refeita (Task 11, PD-E6): dono do `useNoteDrafts`; `confirmOpenNotes()` confirma toda observação aberta antes de entregar, de abrir o resumo e de trocar turno ou data; confirmar grava só se o texto mudou (`commitNote`); excluir grava vazio e mostra "Observação excluída." com "Desfazer" (`showUndoToast`; o "Desfazer" não faz nada depois que o formulário saiu da tela, e o toast fecha com `dismissUndoToast` ao desmontar); o rascunho com texto entra no aviso de saída. 2026-12-01 — Passagem de turno refeita (Task 13): usa o `RailLayout` (rail com `HandoverChecklist` + `HandoverActionCard`; barra com `HandoverStickyBar`); no modo `edit` o rail é só o cartão com "Ver resumo" e sem checklist. O mesmo `deliver()` e o mesmo `openSummary()` nos dois botões; `flushAll()` (confirma as observações abertas e faz o `flush`) vale também para o `beforeNavigate` do cabeçalho. O tipo das props separa o rascunho (`sectorColor` obrigatório, sem padrão) da edição (sem `sectorColor`). Os testes escopam por região (`region("rail")` / `region("bar")`, `test/handoverRegions.ts`). 2026-12-01: a observação aberta com texto vai ao autosave ao desmontar (sair da tela por link ou voltar não perde o texto) 2026-12-01 — passe de pixel (topo): requestsSection vai ao slot beforeItems do HandoverFields. 2026-12-01: Os Desfazer abertos (todos os ids) fecham ao desmontar; sair com o campo da observação apagado não exclui

### HandoverChecklist
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverChecklist.tsx`
- **Propósito:** o cartão "Antes de entregar" do rail do rascunho: um guia, nada é obrigatório.
- **Como funciona:** `<section>` nomeada pelo título (Satoshi 700 18), raio 28, padding 24, gap 18. Uma linha por `ProgressRow` (`handoverProgress`): mínimo de 44px (`box-content`, com a borda de 1px entre as linhas), indicador de 22px (`primary` com o `Check` quando a linha está feita pela PD-E7; `DashedTile` redondo quando não), rótulo Geist 500 15 e valor mono 12 em `muted-foreground`. O indicador é decorativo (`aria-hidden`): o estado está no texto do valor. `data-done` marca a linha para o teste. Sem movimento próprio (a troca é instantânea; o spec §4.5 não lista este cartão).
- **Usa:** `DashedTile`, `lucide-react`, tokens `card`, `primary`, `border`, `muted-foreground`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 13).

### HandoverActionCard
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverActionCard.tsx`
- **Propósito:** o cartão de ação do rail: autosave, erro do envio, botão e ajuda.
- **Como funciona:** raio 28, padding 24, gap 14. `AutosaveIndicator` completo, o erro do envio (`FieldError`, `role="alert"`), os botões recebidos como `children` e a ajuda de 13px (`hint`, opcional). No rascunho leva "Entregar turno" (`pill-lg`, largura inteira) e a ajuda; na edição, "Ver resumo" (`pill-md`), sem ajuda. Não tem estado nem `"use client"`, mas importa o `AutosaveIndicator`, que é client: quem a usa já está dentro de uma árvore client (o `HandoverForm`), então não é server-safe.
- **Usa:** `AutosaveIndicator`, `FieldError`, tokens `card`, `muted-foreground`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 13). 2026-12-01 — documento corrigido: a nota server-safe saiu, porque o cartão importa o AutosaveIndicator, que é client.

### HandoverStickyBar
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverStickyBar.tsx`
- **Propósito:** a pílula da barra fixa, abaixo de 1080 de área útil: "Entregar turno" sempre à mão.
- **Como funciona:** pílula `--menu` (`rounded-full`, padding `8px 8px 8px 18px`, `--shadow-bar`, gap 12): à esquerda o `AutosaveIndicator variant="compact"` (uma linha com ellipsis; no erro vira o botão "Não salvo · Tentar de novo"), à direita os botões. `status` nulo = sem autosave (só os botões, à direita). O `sticky`, o `bottom`, o `z-index` e o esconder a partir de 1080 são do `RailLayout` (região `data-slot="bar"`). `error` opcional: alerta acima da pílula, porque no celular o rail (onde fica o erro do envio) está escondido. Sem animação de entrada (existe desde a carga; PD-E3).
- **Usa:** `AutosaveIndicator`, `lucide-react`, tokens `menu`, `shadow-bar`, `foreground`, `destructive`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 13).

### NewHandover
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/NewHandover.tsx`
- **Propósito:** a página `/passagens/nova`.
- **Como funciona:** Server Component assíncrono, dentro de `<Suspense>`. `requireUser()`; operador usa o próprio setor, admin escolhe (`resolveScreenSector` + `SectorPicker`). Turno e data vêm de `resolveHandoverTarget` (URL válida ou sugestão pelo horário). **GET nunca escreve**: o rascunho nasce no primeiro salvamento. Combinação já entregue ou confirmada redireciona para o resumo. Estados vazios, todos em `EmptyCard`: sem setor ativo e setor inativo (`tone="card"`), sem turnos (`tone="sector"`; admin: link "Ir para Turnos"). O formulário do rascunho monta a grade do `RailLayout` (pelo `HandoverForm`). No rascunho (`mode: "draft"`) lê as abertas de agora (`listOpenRequests`) e as escolhas do formulário (`getRequestFormChoices`) e passa ao `HandoverForm` a seção `OpenRequestsNowSection` com o `NewRequestDialog` (`originRef` = a tripla setor + turno + dia da tela, `sectors={null}`, `triggerVariant="ghost"` com `triggerClassName`, a pílula de 44px em `bg-accent`); o rascunho só nasce se a pessoa criar a solicitação (escrita iniciada por ela, nunca pelo GET).
- **Usa:** `getHandoverFormState`, `listActiveShifts`, `resolveHandoverTarget`, `resolveScreenSector`, `HandoverForm`, `SectorPicker`, `PageHero`, `EmptyCard`. Também: `listOpenRequests`, `getRequestFormChoices`, `OpenRequestsNowSection`, `NewRequestDialog`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 8). 2026-11-24 — Fase 4 (Tarefa 13): seção "Solicitações abertas" no formulário do rascunho. 2026-11-25 — Fase 5 (Tarefa 1, P48): a resolução do setor vem de `resolveScreenSector` (sem mudar o comportamento). 2026-12-01 — Passagem de turno refeita (Task 14): `SectorPicker layout="fit"` (PD-E13); os vazios saem do `EmptyState` e viram `EmptyCard`: sem turnos em `tone="sector"` na cor do setor com a arte `vazio-turnos` (84px, "Ir para Turnos" só para o admin, botão `on-pastel`), setor inativo e nenhum setor ativo em `tone="card"` com a arte `vazio-lilac`; o gatilho da solicitação é o `ghost` com `triggerClassName` (pílula de 44 em `bg-accent`). Só chega rascunho ao formulário (`state.mode !== "draft"` é 404), que casa com o tipo de `HandoverForm`. 2026-12-01 — passe de pixel (topo): o seletor de setor mora dentro do PageHero (gap 28 e pb 32; 20 e 24 no celular) e a coluna não tem mais gap entre hero e cartão do setor. Passe de pixel dos vazios: no vazio sem turnos o seletor de setor fica dentro do PageHero (gap 28/pb 32, mobile 20/24) e a ação ganha a seta ArrowRight decorativa; pares sem-turnos de ~3% para 0,00%. 2026-12-01 — documento corrigido: o gatilho da nova solicitação é o ghost com triggerClassName (não o outline), os vazios usam EmptyCard (não EmptyState) e o formulário monta o RailLayout pelo HandoverForm.

### SummaryItemList
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/SummaryItemList.tsx`
- **Propósito:** lista de itens de uma seção do resumo da passagem (Controles ou Estoque).
- **Como funciona:** server-safe; `<section aria-labelledby>` em card `rounded-[32px]`, `bg-card`, padding 28/32 superior e 12/8 inferior (`max-md:` 22/8), `gap-3` (12px do título à lista, como o protótipo); `<h2>` Satoshi 700 20px com altura de linha `normal`. Cada `<li>` tem borda no topo e padding 14px vertical; nome Satoshi 700 16px/1,3; observação 13.5px em `muted-foreground`; valor Satoshi 900 24px `tabular-nums` (milhar em pt-BR) e unidade 14px em `muted-foreground`, separados por 6px. Sem itens não escreve nada (nem o título).
- **Usa:** tokens `card`, `border`, `muted-foreground`; `formatQuantity`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 9). 2026-11-29 — visual de passagem de turno (Task 9): card de 32px e tipografia do protótipo; 7 testes próprios e 447 de passagens verdes. 2026-12-01 — visual refeito de Passagem de turno (Task 15): título com `leading-[normal]` e `gap-3`, valor com `leading-[normal]` (medidas do protótipo: título 27px, valor 30px).

### CorrectionsTimeline
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/CorrectionsTimeline.tsx`
- **Propósito:** mostrar as correções de uma passagem confirmada (D13) como linha do tempo.
- **Como funciona:** server-safe; `<ol>` com uma entrada por campo corrigido: `TimelineStep` com o avatar de 36px de quem corrigiu (`avatarSrc`, rota `/api/avatar/v2/<id>`, inclinado −3°; sem `avatarSrc`, a moldura neutra `bg-frame` com bloco `bg-accent`) e a divisória vertical do `TimelineStep`; rótulo Satoshi 700/16, o valor antigo riscado (`<del>`, `muted-foreground`), `ArrowRight` e o novo em peso 600 (`<ins>`), em 15px com as quebras de linha preservadas (`(vazio)` para texto vazio), `Motivo: …` em 14px e `{nome} · {dd/mm/aaaa, HH:mm}` em Geist Mono 12px; ordem recebida (a consulta já ordena por data); sem correções não escreve nada.
- **Usa:** tokens `border`, `frame`, `accent`, `muted-foreground`; `formatDateTimeBR`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 9). 2026-11-29 — visual de passagem de turno (Task 12): linha do tempo com marcadores de 36px e tipografia do protótipo; 6 testes verdes. 2026-11-30 — hotfix das regressões (PT-01): bloco do marcador em `bg-accent`. 2026-12-01 — visual refeito de Passagem de turno (Task 16): vira lista sobre o `TimelineStep`, com avatar por correção (`TimelineCorrection = SummaryCorrection & { avatarSrc?: string | null }`) e o antigo riscado; o `HandoverDetail` o põe num cartão de raio 32 e monta o `avatarSrc` com `avatarUrl(correctedById)`. Bloco do item sem o pt-0.5 duplicado, nome e valor com altura normal e 20px entre itens (era 16).

### ConfirmReceiptForm
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/ConfirmReceiptForm.tsx`
- **Propósito:** confirmar o recebimento de uma passagem entregue, com observação opcional.
- **Como funciona:** `"use client"`; formulário controlado: `Textarea` "Observação do recebimento (opcional)" (500 caracteres) e botão "Confirmar recebimento" (pendente: "Confirmando…", desabilitado, um envio só); valida com `confirmHandoverSchema` antes de chamar `confirmHandoverAction`; sucesso = toast "Recebimento confirmado." (a action revalida a página, que passa a mostrar a passagem confirmada); recusa aparece inline (no campo, se for da observação; senão abaixo dele) sem toast, e o que foi digitado fica. A textarea é `Textarea variant="surface"` (16px em todas as larguras, `rows={3}`, mínimo de 84, raio 18); o formulário abre com a divisória `border-t` (18px de respiro) e o botão leva o ícone `Check`.
- **Usa:** `useAdminAction`, `Button`, `Field*`, `Textarea`, `sonner`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 9). 2026-11-29 — visual de passagem de turno (Task 10): botão `pill-lg` (56px, Satoshi 17px) e textarea de 84px mínima, raio 18, `bg-surface2` e 15px/1,5; rótulo 14px/600; validação, action e mensagens intactas; 9 testes verdes. 2026-11-30 — hotfix das regressões (PT-01, PT-03): a textarea passa a `bg-accent` e 16px; o `bg-surface2` e os 15px da Task 10 saem. 2026-11-30 — revisão final do hotfix: `dark:bg-accent` na observação do recebimento (o `dark:bg-input/30` da `Textarea` base vencia no escuro). 2026-12-01 — visual refeito de Passagem de turno (Task 16): `Textarea variant="surface"` no lugar das classes do hotfix (`bg-accent`, `dark:bg-accent`, `md:text-base`), divisória de cima e `Check` no botão; lógica, validação e mensagens iguais. Rótulo com altura de linha normal, 10px entre rótulo e campo e campo de 92px de altura (linha de 22,5px, fonte segue 16px).

### HandoverDetail
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HandoverDetail.tsx`
- **Propósito:** resumo de `/passagens/[id]` na ordem do briefing (F3-10).
- **Como funciona:** server (async); `requireUser()` primeiro; id que não é uuid, passagem inexistente ou de outro setor = `notFound()`; rascunho redireciona para `/passagens/nova` do mesmo turno e dia (com `setor`). Layout: `PageHero` (voltar "Passagens", título e subtítulo `{setor} · {turno} · {data}`) e a grade do `RailLayout` (`railBelow="stack"`), com o rail "Entrega" (`DeliveryRail`: quem entregou, quem recebeu, observação, `ConfirmReceiptForm` para quem pode confirmar ou o aviso para quem entregou, e as ações "Corrigir", "Corrigir com motivo" e "Ver todas as passagens") abaixo de 1080 de área útil descendo para o fim. Coluna, em ordem: `HandoverSummaryCard` (setor, selo "Corrigida", horário atual do turno, data e `HandoverStatusBlock`) → `ReadOnlySectorNotice` (só com o setor inativo) → "Fica para o próximo turno" (cartão `bg-highlight` com o texto num bloco `bg-on-pastel-soft`) → "Solicitações abertas" (`OpenRequestsAtDeliverySection`: as abertas no instante da entrega, com o status daquele instante e "Agora: …"; só no resumo, nunca em `?editar=1`) → Controles → Estoque (só itens com valor ≠ 0 ou observação; os demais em `ZeroedItems`, o acordeão "Demais itens") → "Ocorrências do turno" → "Correções" (`CorrectionsTimeline`, só com correções). "Corrigir" aparece com a passagem entregue (quem entregou e admin) e "Corrigir com motivo" com a confirmada (admin). Setor inativo (`summary.sectorActive` falso): o aviso entra logo depois do cartão do setor e não há ação de escrita (sem `ConfirmReceiptForm`, sem a frase "Você entregou este turno…", sem "Corrigir" nem "Corrigir com motivo"); `?editar=1` cai no resumo.
- **Usa:** `getHandoverSummary`, `getHandoverFormStateById`, `SummaryItemList`, `CorrectionsTimeline`, `ConfirmReceiptForm`, `HandoverForm`, `CorrectionForm`, `HandoverSummaryCard`, `ZeroedItems`, `RailLayout`, `buttonVariants`. Também: `listOpenRequestsAtDelivery`, `OpenRequestsAtDeliverySection`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 9). 2026-11-21 — Fase 3 (Tarefa 11): `?editar=1` troca o resumo pelo formulário quando a pessoa pode editar (título "Corrigir passagem"): `HandoverForm` em modo `edit` para a entregue (quem entregou e admin, salvamento automático) e `CorrectionForm` para a confirmada (só admin); quem não pode cai no resumo. 2026-11-24 — Fase 4 (Tarefa 3, P37): setor inativo é só leitura, com `ReadOnlySectorNotice`. 2026-11-24 — Fase 4 (Tarefa 13): seção "Solicitações abertas" (as abertas na entrega) logo depois da seção destacada do próximo turno. 2026-11-25 — Fase 5 (Tarefa 1, P48): "em {data} às {hora}" vem de `formatDateAtTimeBR` (a cópia local `dateAndTime` saiu; o texto é o mesmo). 2026-11-29 — visual de passagem de turno (Task 9, parcial): título/subtítulo via `PageHero` (com voltar "Passagens") e seção destacada do próximo turno em card `bg-highlight`/`text-on-pastel` de raio 32 com título Satoshi 900 26/22px; 41 testes verdes. 2026-11-30 — hotfix das regressões (PA-02, TR-06): o marcador tracejado da linha do tempo usa `border-muted-foreground/60` (o `border-muted/50` sumia, pois `--muted` é igual ao `--card`); blocos em `bg-accent`. 2026-12-01 — visual refeito de Passagem de turno (Task 15): o resumo vira a grade do `RailLayout` (`railBelow="stack"`: o rail desce para o fim abaixo de 1080 de área útil); cartão do setor (`HandoverSummaryCard`) no topo, `ReadOnlySectorNotice` em cartão logo abaixo, ocorrências em cartão, os itens zerados em `ZeroedItems`; o rail de entrega é o de hoje, movido (a Task 16 o refaz). Esqueleto da rota na mesma grade (`HandoverDetailSkeleton`). 2026-12-01 — visual refeito de Passagem de turno (Task 16): o rail "Entrega" é o `DeliveryRail` (`DeliveryTimeline` com os avatares da rota, o `ConfirmReceiptForm` ou o aviso em bloco `info`, e as ações em pílulas de 44 `accent` + "Ver todas as passagens" em texto); as "Correções" ganham cartão de raio 32 e o avatar de quem corrigiu. O `HandoverStatusBadge` sai do resumo (o histórico e o dashboard o seguem usando). 2026-12-01 — Passagem de turno refeita (Task 17): o `EditShell` usa o `PageHero` (voltar "Resumo" para o resumo da passagem, subtítulo e a linha de contexto mono, h1 72/60/44) em vez do `h1 text-2xl`; o `?editar=1` decide o modo só pelo `getHandoverFormStateById` (uma leitura da passagem), sem o `getHandoverSummary` antes; só quem cai no resumo (sem permissão, setor inativo) paga a leitura do resumo; rascunho com `?editar=1` redireciona sem montar o resumo. 2026-12-01 — Passagem de turno refeita (Task 18): a correção com motivo sai do `EditShell` (que fica só para a edição direta): o `CorrectionForm` recebe `hero` (subtítulo e contexto) e monta o próprio hero, com o voltar "Resumo" protegido pelo diálogo de descarte. 2026-12-01: o EditShell do Corrigir usa 24px entre o hero e o conteúdo no celular. 2026-12-01 — documento corrigido: o Como funciona descreve a ordem real (hero, rail Entrega, coluna do cartão do setor às Correções) e o aviso de setor inativo logo depois do cartão do setor.

### ReadOnlySectorNotice
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/passagens/ReadOnlySectorNotice.tsx` (server-safe)
- **Propósito:** avisar que o setor está inativo e que a tela é só leitura (P37); a Fase 4 o reutiliza no detalhe da solicitação.
- **Como funciona:** cartão `role="alert"` (`bg-card`, raio 24, contorno `inset 0 0 0 1px --border`, padding 18/20) com um tile de 36 em `bg-accent` (raio 12) e o ícone `Lock` (decorativo), título "Setor inativo: só leitura." e descrição "Peça a um administrador para reativá-lo.". Sem props: quem usa decide quando mostrar (`!summary.sectorActive`) e esconde as ações de escrita.
- **Usa:** `Alert`, `AlertTitle`, `AlertDescription`, ícone `Lock` (lucide), tokens `card`, `accent`, `border`, `muted-foreground`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 3, P37). 2026-12-01 — visual refeito de Passagem de turno (Task 15): sai o `Alert`, entra o cartão do handoff #3; mesma API (sem props) e mesmos textos. A Solicitação (`RequestDetail`) herda o desenho: a F confere o par dela.

### HandoverHistory
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HandoverHistory.tsx` (server, async)
- **Propósito:** conteúdo de `/passagens`: o histórico de passagens, do dia mais recente ao mais antigo.
- **Como funciona:** chama `requireUser()`, interpreta os filtros da URL (`parseHistoryFilters`, dia de hoje em São Paulo) e lê `listHandoverHistory` (50 por página, `?pagina=` clampada). Operador usa o próprio setor e nunca vê o seletor; admin vê o `SectorPicker` com "Todos os setores" (que não grava cookie) e o setor vem de `?setor=`, do cookie ou do primeiro ativo. Ordem na tela: título, seletor (admin), `HistoryFilters`, "Período: dd/mm/aaaa a dd/mm/aaaa", lista de `HistoryRowItem` (ou o estado vazio "Nenhuma passagem neste período.") e `Pagination` com os filtros e o setor preservados. Setor inativo (operador) ou nenhum setor ativo (admin) mostram `EmptyState`. Fase 5: as escolhas de Turno e Item vêm de `listHistoryShifts` e `listHistoryItems` (o turno ou o item inativo que a URL escolheu entra no fim como "(inativo)"); `?item=` fora das escolhas (inexistente, de outro setor, ou em "Todos os setores") vira "todos" antes da consulta; `?turno=` fora dos turnos do setor (de outro setor, inexistente ou em "Todos os setores") é ignorado do mesmo jeito, e a tela nunca mostra o id.
- **Usa:** `HistoryFilters`, `HistoryRowItem`, `SectorPicker`, `EmptyState`, `Pagination`, `listHandoverHistory`, `listHistoryShifts`, `listHistoryItems`, `resolveScreenSector`, `paginationParams`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 10). 2026-11-25 — Fase 5 (Tarefa 1, P48): o setor vem de `resolveScreenSector` e os parâmetros da `Pagination` de `paginationParams` (`src/lib/searchParams.ts`); sem mudança de comportamento. 2026-11-25 — Fase 5 (Tarefa 3, P45): o `SectorPicker` recebe `query={hrefQuery(buildHistoryHref(filters))}`: trocar de setor mantém o período e a situação e solta o turno e a página. 2026-11-25 — Fase 5 (Tarefa 6): filtro de item e turno/item inativos no formulário. 2026-11-28 — Visual de Passagens (Task 12): hero 44/60/72px com container query, seletor `fit`, filtros desktop e folha no celular, resumo com contagem, lista em `HistoryDayGroup`, vazio em card e paginação numerada; 20 linhas por página. 2026-11-30 — hotfix das regressões (PA-23): `?turno=` de outro setor vira "todos os turnos", como o `?item=`. 2026-12-01 - Fechamento do visual de Passagens (Task 11): o avatar da linha e o do vazio apontam para a rota `/api/avatar/v1/<semente>` (`avatarUrl`), não mais para o data URI no HTML; `<img>` com `alt=""`, mesmo tamanho e mesma moldura. 2026-12-01 — fechamento do visual de Passagens (Task 14): o conteúdo vai dentro do HistoryScope; a lista e a paginação, dentro do HistoryPendingArea (a .6 enquanto o servidor responde); o Limpar filtros do vazio é o ClearFiltersButton pill. 2026-12-01 — fechamento do visual de Passagens (Task 15): o Header local sai e entra o PageHero (h1 72/60/44 pela fórmula do Greeting, pt-7, botão de filtros no celular como action do hero); o COLOR_ORDER sai e o seletor usa a ordem de listActiveSectors, a alfabética das outras telas (PF-D1); coluna sem gap com a margem de cada bloco (descrição → seletor 28/20, → barra 32, → resumo 24, → lista 16, lista → paginação 32 pelo mt-8 da Pagination, resumo pela linha de base); os três vazios usam o mesmo invólucro (Shell) e o EmptyCard; data-slot nos blocos medidos pelo E2E; PAGE_SIZE do histórico é o OPERATION_PAGE_SIZE. 2026-12-01 — fechamento do visual de Passagens (Task 16): o esqueleto de page.tsx repete a grade da tela (coluna sem gap, hero pt-7/gap-3.5, círculo do botão de filtros só no celular, barra de 4 pílulas de 44px só de 860 para cima, resumo, dois grupos com cartão de raio 28 e 3 linhas de 72px separadas por borda) e não desenha o seletor de setor (PF-E6: o fallback não sabe o papel; o admin o vê entrar). 2026-12-01 — passe de pixel (rodada 1): os textos da linha, do dia e do resumo usam `leading-[normal]` (o protótipo não declara line-height; o corpo do app dava +2px por texto). 2026-12-01 — passe de pixel (rodada 2): o "Período: …" do resumo é `font-medium` (500, como o protótipo).

### useDebouncedCommit
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/hooks/useDebouncedCommit.ts` (hook cliente)
- **Propósito:** a pausa antes de uma data digitada virar navegação, tirada do `HandoverHeader` para ser a mesma no campo de datas do histórico (`DateRangeField`, Task 12).
- **Como funciona:** `useDebouncedCommit(key, commit, delayMs, enabled = true)` agenda `commit` `delayMs` depois da última mudança de `key` (`DATE_DEBOUNCE_MS` = 700, em `features/handovers/limits.ts`) e devolve `{ flush, cancel }`. Cada `key` nova reinicia a contagem; `enabled` falso, o desmontar e o `cancel` descartam o que estava agendado; `flush` cancela e chama o `commit` agora (sair do campo, Enter). O `commit` mora numa ref atualizada a cada render: a pausa chama sempre a versão mais nova sem reiniciar. `flush` e `cancel` são estáveis entre renders.
- **Usa:** `useEffect`, `useRef`, `useCallback`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 5): extraído do `HandoverHeader` sem mudar o comportamento; o corte do intervalo (`clampHistoryRange`) saiu do `parseRange` na mesma tarefa.

### useRangeDraft
- **Status:** 🗑 removido (2026-12-01)
- **Local:** `src/components/passagens/useRangeDraft.ts` (hook cliente)
- **Propósito:** guardar o rascunho das datas do Intervalo (De/Até) sem desacordo com a URL.
- **Como funciona:** `useRangeDraft({ period, from, to })` devolve `{ from, to, setFrom, setTo }`. A URL manda: quando período, início ou fim vindos dela mudam (Limpar filtros, correção do servidor, outro setor), o rascunho acompanha. Usa o padrão do React de ajustar o estado durante o render (chave `period|from|to`), sem `useEffect` e sem remontar o campo, então quem digita não perde o foco. Uma data parcial, que não navega, fica só no rascunho.
- **Usa:** `useState`; tipo `HistoryFilters`.
- **Histórico:** 2026-11-30 — hotfix das regressões (PA-03): criado; antes cada componente guardava `useState(filters.from)`, que não seguia a URL. 2026-12-01 - Fechamento (Task 12): removido; o rascunho e a leitura da URL agora são do DateRangeField.

### DateRangeField
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/DateRangeField.tsx` (cliente) e `isCompleteIsoDate`
- **Propósito:** o Intervalo de datas dos filtros: `De` e `Até`, com as regras de navegação dentro da peça.
- **Como funciona:** `DateRangeField({ from, to, today, skin, onRange, maxDays?, labels? })`. `maxDays` (padrão `HISTORY_MAX_DAYS`, 93; `null` = sem teto) é a janela do blur e do Enter; `labels` (padrão `{ from: "De", to: "Até" }`) troca os rótulos dos dois campos (Solicitações: `maxDays={null}` e "Entregue de/Entregue até"). `skin="pill"` (desktop): duas pílulas de 44px em `bg-card`, `px-4`, rótulo mono 11px maiúsculo `muted-foreground` ao lado do `<input type="date">` sem borda (Satoshi 700 14px, 129px), gap 10. `skin="card"` (folha): grade de 2 colunas, gap 8, cartões `accent` de raio 18, padding `10px 14px`, rótulo acima (gap 4), input de 16px (o iOS não dá zoom). Anel de foco de 2px em `ring` no rótulo (`focus-within`). `max` = `today` (vem do servidor); sem `min`. Rascunho local que volta a ler a URL quando `from`/`to` mudam (ajuste de estado no render). Data completa = `YYYY-MM-DD` válida com ano >= 1000. A pausa (`useDebouncedCommit`, `DATE_DEBOUNCE_MS`) só navega com as duas completas, em ordem e até hoje; blur e Enter ordenam, cortam o futuro em hoje e a janela de `maxDays` (93 dias por padrão; Solicitações passa `null`, sem teto) (`clampHistoryRange`), mostram o resultado no campo e navegam (intervalo todo no futuro vira hoje a hoje). Nunca navega duas vezes o mesmo intervalo.
- **Usa:** `useDebouncedCommit`, `DATE_DEBOUNCE_MS`, `clampHistoryRange`, `isIsoDate`; tokens `card`, `accent`, `muted-foreground`, `ring`. No escuro o ícone do calendário usa a regra `.dark input[type="date"]::-webkit-calendar-picker-indicator` do `globals.css`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 12): componente novo; absorve o `useRangeDraft` (hotfix PA-03) e a grade de datas do `PeriodSegmented`. As cópias do Dashboard e de Solicitações migram na G e na E. 2026-12-01 — Solicitações refeita (Task 3): props `maxDays` (corte do intervalo; `null` sem teto) e `labels` (rótulos dos campos), com os padrões de Passagens; o corte é o 4º parâmetro de `clampHistoryRange`. Passagens não passa nada e não muda.

### HistoryFilters
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HistoryFilters.tsx`
- **Propósito:** filtros do histórico (período, turno, situação e item) que vivem na URL.
- **Como funciona:** `"use client"`; formulário controlado que nunca começa em branco (os valores vêm da URL já interpretada: 7 dias, todos os turnos, todas as situações). `SelectField` "Período" (Últimos 7 dias, Últimos 30 dias, Intervalo), "Turno" (só quando há turnos do setor: some em "Todos os setores"), "Situação" e, no Intervalo, `De` e `Até` (`type="date"`, já preenchidos com o período atual). "Aplicar filtros" navega com `router.push(buildHistoryHref(…))` (volta à página 1 e preserva o setor do admin); "Limpar filtros" é um `<Link>` para `/passagens` (preserva só `?setor=`). Fase 5: "Situação" ganha Entregues (logo depois de Todas) e Esperadas (logo depois de Entregues); "Item" (só com itens, logo depois de "Turno"; prop opcional `items`, `Todos os itens` por padrão); o turno e o item inativos que a URL escolheu aparecem selecionados como "{nome} (inativo)" e "{nome} ({unidade}) (inativo)" (prop `shifts` com `active?`), nunca como "Todos os …".
- **Usa:** `PeriodSegmented`, `DateRangeField`, `HistoryScope`, `FilterPill`, `activeFilterCount`, `buildHistoryHref`, `router.replace`.
- **Histórico:** 2026-11-21 - criado na Fase 3 (Tarefa 10). 2026-11-25 - Fase 5 (Tarefa 6): situações Entregues e Esperadas, Item e o inativo escolhido (D-F5-3, C-1, C-4). 2026-11-28 - Visual de Passagens (Task 9): sai o `<form>` e o "Aplicar filtros"; cada escolha aplica na hora com `router.replace` (URL como única fonte, sem estado de valor), `useTransition` com aviso `aria-live`, pílulas com `Select`, segmented de período e "Limpar filtros" só quando há filtro. Aviso para o próximo handoff: a data parcial é estado local e só navega com as duas pontas válidas. 2026-11-30 — hotfix das regressões (PA-03): o rascunho De/Até vem do `useRangeDraft`, que acompanha a URL (Limpar filtros, correção do servidor, outro setor) sem remontar o campo. 2026-12-01 - Fechamento (Task 12): o Intervalo é uma segunda linha (12px abaixo) com o DateRangeField pill; Turno, Item e Situação não descem; prop today do servidor; sai o useRangeDraft. 2026-12-01 — fechamento do visual de Passagens (Task 14): lê o HistoryScope (filtros otimistas e apply); perde as props filters e sectorParam, o useTransition, o router e o aviso aria-live (agora no HistoryPendingArea); Limpar filtros é o ClearFiltersButton (botão com replace, antes um Link que fazia push). 2026-12-01 - Fechamento de Passagens (Task 25): o Usa troca useRangeDraft por DateRangeField e HistoryScope.

### PeriodSegmented

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/passagens/PeriodSegmented.tsx`
- **Propósito:** período do histórico (7 dias, 30 dias, intervalo) na barra desktop ou no sheet.
- **Como funciona:** `Segmented` (layout `equal`, `size="sm"`, `focusRing="pill"`) com 3 opções; o thumb é o do `Segmented`. `variant="bar"` tem 330×44 e rótulos longos; `variant="sheet"` ocupa 100% e usa rótulos curtos. Não tem campos de data: o Intervalo é do `DateRangeField`, abaixo, e o chamador decide quando navegar. O texto das opções vem centralizado do `Segmented` (`layout="equal" size="sm" focusRing="pill"`), sem o `inline-flex` do hotfix.
- **Usa:** tokens `seg`, `thumb`, `shadow-thumb`, `accent`, `ring`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 9): componente novo. 2026-11-30 — hotfix das regressões (PA-01, PA-09, PT-03): opções centralizadas, anel de foco nas datas e 16px. 2026-12-01 - Histórico (ambiente de medição): no sheet cada opção tem `-my-1 h-11` de área de toque (44px) e o anel de foco vai na pílula visível (`after:inset-y-1`), não no alvo. 2026-12-01 - Fechamento (Task 12): perde from, to e onRange; as datas são do DateRangeField. 2026-12-01 - Fechamento (Task 13): vira o Segmented layout equal size sm focusRing pill (barra 330 em seg com rótulos de 14px; folha 100% em accent com rótulos curtos de 13px, alvo de 44 e anel na pílula); o thumb desliza com a mola do Início (sai o left calc e o --i próprios). 2026-12-01 - Pixel rodada 1 (correção): na barra as opções ficam sem padding lateral (`px-0`) para "Últimos 30 dias" caber no terço de 107px sem reticências, como no protótipo. 2026-12-01 — passe de pixel (rodada 2): `itemClassName` com `leading-[normal]` depois do `text-*` (o twMerge descartava o leading do Segmented e o rótulo saía 1px abaixo). 2026-12-01 - Fechamento de Passagens (Task 25): o Como funciona perde os campos De/Até e o inline-flex do hotfix.

### FilterPill

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/passagens/FilterPill.tsx`
- **Propósito:** pílula-dropdown dos filtros do histórico, reutilizável por Solicitações e Dashboard.
- **Como funciona:** `Select` com `eyebrow` mono e valor em Satoshi 700; inativa em `--card`, ativa (valor diferente do primeiro) em `--primary`/`primary-foreground`. `popupMinWidth` vem do protótipo (220; 320 no Item).
- **Usa:** `Select`, tokens `card`, `primary`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 9): componente novo. 2026-12-01 - Task 7: minWidth vira popupMinWidth (220, 320 no Item); o gatilho tem a largura do valor.

### HistoryRowItem
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/HistoryRowItem.tsx` (server-safe)
- **Propósito:** uma linha do histórico: o dia, o turno, quem entregou e a situação.
- **Como funciona:** reaproveita `AdminListRow`. Título `dd/mm/aaaa · {turno}` (data com `tabular-nums`); subtítulo com o setor (só quando `showSector`) e "Entregue por {nome} às {HH:mm}" (ausente em "sem passagem"); `HandoverStatusBadge` com o selo "Corrigida" quando há correção. Link da linha: "Abrir" (`aria-label` "Abrir passagem de {turno} em {data}") para a passagem; em "sem passagem" o link é "Entregar turno" ou, se há rascunho, "Continuar passagem", para o turno e o dia daquela linha (o setor da linha vai em `?setor=` só para o admin). Com `minDate` (hoje − 31 dias) a linha "sem passagem" mais antiga que isso não mostra ação, porque o link cairia no turno sugerido de hoje.
- **Usa:** `UserAvatar`, `DashedTile`, `avatarUrl`, `avatarTilt`, `SectorChip`, `HandoverStatusBadge`, `handoverHref`, `newHandoverHref`.
- **Histórico:** 2026-11-21 - criado na Fase 3 (Tarefa 10); 2026-11-21 - prop `minDate` (revisão final). 2026-11-28 - Visual de Passagens (Task 7): sai de `AdminListRow` para `<li>` próprio, com avatar 44px (tile tracejado sem pessoa), turno + horário, chip de setor em "Todos", detalhe de entrega/rascunho, selos de 26px e ação "Abrir"/"Entregar turno"/"Continuar passagem" com 44px no celular; `aria-label`s e `minDate` inalterados. 2026-12-01 - Fechamento do visual de Passagens (Task 4): o quadro tracejado sem pessoa passou a ser o DashedTile de app-shell e o SectorChip tambem vem de la; o desenho nao mudou. 2026-12-01 - Fechamento do visual de Passagens (Task 11): o avatar da linha e o do vazio apontam para a rota `/api/avatar/v1/<semente>` (`avatarUrl`), não mais para o data URI no HTML; `<img>` com `alt=""`, mesmo tamanho e mesma moldura. 2026-12-01 - Fechamento do visual de Passagens (Task 18): tile tracejado (DashedTile) inclinado como o avatar, gap 8 na linha 1 e 3px entre as linhas, nome do turno com min-w-0 break-words, horário em 500, ação 'Abrir' com gap 6 e padding 0 14 0 16 e brilho 1,12 só nele, 'Entregar turno'/'Continuar passagem' com gap 8 sem filtro, ícones de 15px. 2026-12-01 — passe de pixel (rodada 1): os textos da linha, do dia e do resumo usam `leading-[normal]` (o protótipo não declara line-height; o corpo do app dava +2px por texto). 2026-12-02 — Solicitação completa refeita (Task 2): `avatarTilt` agora vem de `src/lib/avatarTilt.ts` (movida sem mudar o corpo); só o import mudou.

### HistoryFiltersMobile

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/passagens/HistoryFiltersMobile.tsx`
- **Propósito:** manter o estado de abertura da folha de filtros só no cliente.
- **Como funciona:** `"use client"`; recebe filtros, escolhas, total e setor já serializados do servidor, guarda `open` com `useState` e liga `FiltersButton` a `HistoryFiltersSheet`.
- **Usa:** `FiltersButton`, `HistoryFiltersSheet`, `activeFilterCount`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 12): componente novo. 2026-12-01 — fechamento do visual de Passagens (Task 14): o contador do botão conta o filtro otimista do HistoryScope; perde as props filters e sectorParam.

### HistoryDayGroup

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/passagens/HistoryDayGroup.tsx` (server-safe)
- **Propósito:** um dia do histórico de Passagens.
- **Como funciona:** cabeçalho com rótulo ("Hoje", "Ontem" ou "{dia}, {d} {mês}") em Satoshi 22/900 e a data em Geist Mono 13, e um `<ul>` em `--card` com raio 28 e padding 6 contendo as `HistoryRowItem` daquele dia. A borda entre linhas é da primeira para a segunda (`first:border-t-0`).
- **Usa:** `HistoryRowItem`, tipo `HistoryDayGroup` de `historyPresentation.ts`, tokens `card` e `border`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 7): componente novo. 2026-12-01 - Fechamento do visual de Passagens (Task 18): data do grupo em peso 500. 2026-12-01 — passe de pixel (rodada 1): os textos da linha, do dia e do resumo usam `leading-[normal]` (o protótipo não declara line-height; o corpo do app dava +2px por texto).

### EmptyCard

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/EmptyCard.tsx` (server-safe, sem `"use client"`)
- **Propósito:** vazio em cartão grande com avatar genérico, o das telas de Passagens (`HandoverHistory`: nenhum setor ativo, setor inativo, sem passagens no período). O vazio das listas de cadastro continua sendo o `EmptyState`.
- **Como funciona:** props `{ title, description?, avatarSrc, avatarSize? (padrão 84; aceita 64), copy? (default ou relaxed), action?, tone? (card padrão ou sector), color? (SectorColor, obrigatória com sector e recusada no card, por tipo) }`. Cartão `bg-card` de raio 32, padding 32 (22 no celular), `gap-4`; `UserAvatar` inclinado −5°; `<h2>` Satoshi 900 28px/1,1 com `tracking-[-0.02em]`; descrição 15px `muted-foreground` com `leading-[normal]`. `action` é um nó: quem chama passa o `<Link>` com `EMPTY_CARD_ACTION_CLASS` (botão primário de 48px, raio cheio, Satoshi 16/700, foco por contorno sólido mais anel). `avatarSrc` é gerado por quem chama (servidor).
- **Usa:** `UserAvatar`, tokens `card`, `primary`, `primary-foreground`, `muted-foreground`, `ring`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 4): extraído do `EmptyState visual="card"`, sem mudar nenhum valor. 2026-12-01 — passe de pixel (rodada 2): título e descrição a 6px (`gap-1.5`; era `gap-1`, 4px). 2026-12-01 — Passagem de turno refeita (Task 6, PF-E2): `tone` sector pinta o cartão na cor do setor (`bg-sector-*`, texto `text-on-pastel` e `text-on-pastel-muted`, moldura do avatar `on-pastel`, padding 28/32, título 32/1,05) e a ação usa `EMPTY_CARD_ACTION_ON_PASTEL_CLASS` (tinta fixa, contorno de 2px no foco); `avatarSize` 64 desenha o compacto do vazio sem itens (gap 14, padding 28/32, título 26, texto de 1,5 com 520px no máximo). `data-slot` e `data-tone` marcam o cartão. O card de hoje (84, título 28, padding 32) não muda. 2026-12-01 — Passagem de turno refeita (Task 12): a lista de itens do formulário da passagem usa o `EmptyCard` de cartão com `avatarSize={64}` e a semente de arte `vazio-itens` (`HandoverFields`). 2026-12-01 — Solicitações refeita (Task 18): prop `copy` ("default" padrão, "relaxed"): o vazio de Solicitações usa a coluna de texto com 560 no máximo e a descrição em leading 1,5 com `text-pretty` (o protótipo mede 22,5px, não `normal`); só vale no cartão de avatar 84, o `tone` sector e o avatar de 64 a ignoram; o padrão de Passagens não muda.

### DashedTile

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/DashedTile.tsx` (server-safe)
- **Propósito:** o quadro tracejado no lugar do avatar quando não há pessoa (turno que ninguém entregou).
- **Como funciona:** props `{ size, tilt?, radius? (número em px ou full; o padrão é o 15 de hoje), className?, children? }`. `<span aria-hidden="true">` com `rounded-[15px]`, `border-2 border-dashed border-muted-foreground/60`, `flex-none`; largura e altura por `size` e giro por `tilt` (graus) no `style`, porque são geometria, não token. `tilt` 0 ou ausente não escreve `transform`.
- **Usa:** token `muted-foreground`, `cn`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 4): extraído do `HistoryRowItem` (44px, sem inclinação; a Task 18 passa o `tilt`). 2026-12-01 — Passagem de turno refeita (Task 6): prop `radius` (número vai no `style`, full vira `rounded-full`; negativo, NaN ou infinito caem no 15 de hoje). O tile de 40 da linha do tempo usa 14 e o indicador de 22px do checklist usa full, com `border-muted-foreground` no `className` quando a borda precisa de cheio.

### RailLayout

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/RailLayout.tsx` (server-safe, sem `"use client"`; importa o `ToastOffsetMarker`)
- **Propósito:** a grade coluna principal + rail das telas de Passagem de turno (Preenchendo, Resumo, Corrigir e Corrigir com motivo); a E, a F e a G reusam.
- **Como funciona:** props `{ children, rail?, bar?, railBelow? = "hide" | "stack", className? }`. Tudo por container query do `@container/main` (a área útil, que inclui o padding de 40), nada de largura em JS (hidratação, PD-E3): a partir de 1080 a grade é `minmax(0,1fr) 340px` com gap 20 e o rail fica `sticky top-5 self-start`; abaixo, uma coluna: o rail some (`hide`, `@max-[1079px]/main:hidden`) ou desce para o fim (`stack`) e a barra aparece. Regiões `data-slot="main"` (coluna, `gap-4`), `"rail"` (`<aside>`, `gap-4`) e `"bar"`. A barra é filha em fluxo, depois da grade, `sticky` (`bottom-3`, `md:bottom-5`), `mt-5`, `z-20`, escondida a partir de 1080, e leva o `ToastOffsetMarker` sozinha. Rail e barra existem no DOM nas duas larguras (o `display: none` tira o escondido da árvore de acessibilidade): no jsdom os dois aparecem e os testes escopam por `within(data-slot)`. `rail` e `bar` falsos não criam região. `position: sticky` exige que nenhum ancestral tenha `overflow` diferente de `visible`: `stickyAncestors.test.ts` guarda o layout do app.
- **Usa:** `ToastOffsetMarker`, `cn`.
- **Histórico:** 2026-12-01 - criado na Passagem de turno refeita (Task 8, PD-E3).

### ToastOffsetMarker

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/ToastOffsetMarker.tsx` (`"use client"`)
- **Propósito:** ligar a barra fixa ao toast global: com a barra visível, o toast sobe de 24px para 96px (PD-E4).
- **Como funciona:** renderiza `<span hidden data-slot="toast-offset-marker">`, igual no servidor e no primeiro render do cliente. Depois da hidratação (`useEffect`), um `ResizeObserver` observa o pai (a região `bar`) e grava `--toast-offset: 96px` (`TOAST_OFFSET_WITH_BAR`) no `<html>` enquanto a caixa tem largura e altura; com `display: none` a caixa é 0×0 e a variável é apagada. Ao desmontar (a troca de rota que entrega o turno) apaga também. Sem `ResizeObserver` (jsdom) não faz nada. Só lê a própria caixa, nunca decide layout. O `Toaster` lê `var(--toast-offset, 24px)`. Limite conhecido: o cleanup apaga a variável global, então assume uma barra por tela; duas barras montadas juntas se apagariam entre si. Quem usar em E, F e G mantém uma barra por tela ou troca por contagem de marcas.
- **Usa:** nada além do DOM; `TOAST_OFFSET_VAR`, `TOAST_OFFSET_WITH_BAR`.
- **Histórico:** 2026-12-01 - criado na Passagem de turno refeita (Task 8, PD-E4). 2026-12-01 - nota de limite registrada: uma barra por tela.

### TimelineStep

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/TimelineStep.tsx` (server-safe)
- **Propósito:** um passo de linha do tempo: o rail "Entrega" do resumo e as correções (a F reusa no `RequestTimeline`).
- **Como funciona:** props `{ marker, children, last?, spacing?, className? }`; é um `<li>` (quem usa envolve em `<ol>`). Coluna do marcador (`flex-none`, avatar ou `DashedTile`) com a linha vertical de 2px em `bg-border` (`mt-1 -mb-1 flex-1`, `aria-hidden`, `data-slot="timeline-line"`): começa 4px abaixo do marcador e termina 4px abaixo do conteúdo; o último passo (`last`) não tem linha nem `pb-4`. Conteúdo `min-w-0 flex-1 pt-0.5`. Padrão `gap-3.5` (14, correções) e `pb-4` (16); a entrega passa `className="gap-3 pb-[18px]"` (o `cn` troca, não soma). `spacing` (padrão `"default"`, o de cima, sem mudança) tem duas peles da Solicitação (SF-E25): `"request"` (a página, círculo de 30) com o `<li>` sem padding, o texto `pt-1 pb-5` (4/0/20; o último passo mantém os 20) e a linha `my-1 min-h-3.5` (4px de margem nos dois lados, mínimo 14); `"request-sheet"` (o preview, círculo de 28) com o texto `pt-[3px] pb-[18px]` (3/0/18) e a linha `my-1 min-h-3` (mínimo 12). O gap marcador-texto é 14 nos três. Mapa de classes inteiras; o `className` de quem usa ainda troca o gap.
- **Usa:** `cn`, token `border`.
- **Histórico:** 2026-12-01 - criado na Passagem de turno refeita (Task 8). 2026-12-02 - Solicitação refeita (Task 5): prop `spacing` (`"request"` e `"request-sheet"`, opt-in; o padrão e as chamadas da Entrega e das Correções não mudam, com teste); os pares de Passagens (a tela dona) rodam de novo no passe de pixel.

### SectorChip

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/app-shell/SectorChip.tsx` (server-safe)
- **Propósito:** identificador curto do setor na linha do histórico, só na visão "Todos os setores".
- **Como funciona:** pílula de 22px em `--accent` com bolinha de 7px na cor fixa do setor (`SECTOR_COLOR_BG`) e nome em Geist Mono 11.
- **Usa:** `SECTOR_COLOR_BG`, token `accent`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 7): componente novo. 2026-12-01 - Fechamento do visual de Passagens (Task 4): movido de `passagens/` para `app-shell/` (peça compartilhada), sem mudar nada do que desenha. 2026-12-01 - Fechamento do visual de Passagens (Task 18): padding 0 9px, texto foreground e nome longo com reticências (max-w-full, truncate).

### HistoryFiltersSheet

- **Status:** ✅ pronto (2026-11-28)
- **Local:** `src/components/passagens/HistoryFiltersSheet.tsx`
- **Propósito:** filtros do histórico no celular (abaixo de 860px), em folha presa embaixo.
- **Como funciona:** `Sheet` do Base UI (`side="bottom"`, `motionKind="drawer"`), `max-height: 86%`, raio `32px 32px 0 0`, `--shadow-sheet`, scrim `--color-scrim`; alça, topo com "Filtros" e fechar com área de toque de 44px (`size-11`, `-my-0.5 -mr-0.5`) e círculo de 40px alinhado à borda, corpo rolável com `PeriodSegmented variant="sheet"`, chips de Turno/Situação (`RadioGroup`) e lista de Item com `Check`. Rodapé com "Limpar" (esmaecido sem filtro) e "Ver N passagens" (`pluralize`). `router.replace` a cada escolha; foco preso e Esc do Base UI.
- **Usa:** `FilterSheet`, `ChipGroup`, `CheckList`, `PeriodSegmented`, `DateRangeField`, `HistoryScope`, `historyOptions`, `pluralize`, tokens `card`, `accent`, `primary`, `scrim`, `shadow-sheet`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 10): componente novo. 2026-11-30 — hotfix das regressões (PA-03): mesmo rascunho De/Até do `useRangeDraft`, que segue a URL. 2026-12-01 - Histórico (ambiente de medição): fechar com área de 44px e círculo de 40px alinhado à borda (`-mr-0.5`). 2026-12-01 - Fechamento de Passagens (Task 3): vira só a composição (casco `FilterSheet`, chips `ChipGroup`, lista `CheckList` e opções de `historyOptions`); DOM e classes iguais. 2026-12-01 - Fechamento (Task 12): no Intervalo, DateRangeField skin card logo abaixo do Período; prop today. 2026-12-01 — fechamento do visual de Passagens (Task 14): lê o HistoryScope (a escolha aparece na hora, Ver N segue o total do servidor); perde as props filters e sectorParam, o useTransition e o router. 2026-12-01 — passe de pixel (rodada 2): o rótulo de cada seção tem `leading-none` (12px, como o protótipo; herdava 17px) e o Período e as datas ficam a 10px (`gap-2.5`). 2026-12-01 - Fechamento de Passagens (Task 25): o Usa troca useRangeDraft por DateRangeField e HistoryScope. 2026-12-01 - Solicitações refeita (Task 13): o título de seção passa a vir do `SheetSection` compartilhado (mesmo markup).

### SheetSection

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/SheetSection.tsx`
- **Propósito:** o título de seção de um sheet de filtros (Passagens e Solicitações).
- **Como funciona:** `<section>` em coluna com gap de 10; eyebrow mono 12, `leading-none`, 500, caixa alta pela CSS,
  `tracking-[0.06em]`, `--muted-foreground`; depois o controle (`children`).
- **Usa:** tokens `muted-foreground`.
- **Histórico:** 2026-12-01 - Solicitações refeita (Task 13): extraído do `HistoryFiltersSheet`, sem mudar um valor visual.

### FiltersButton

- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/filters/FiltersButton.tsx`
- **Propósito:** abrir a folha de filtros no celular, com contagem de filtros ativos.
- **Como funciona:** círculo de 48px em `--card`, `SlidersHorizontal` 20px, active `scale(.94)`; badge de 20px no canto com anel de 3px na cor do fundo e `aria-label` "Filtros"/"Filtros (N ativos)"; tooltip no ícone.
- **Usa:** `Tooltip`, tokens `card`, `primary`, `background`.
- **Histórico:** 2026-11-28 - Visual de Passagens (Task 10): componente novo. 2026-12-01 - Fechamento de Passagens (Task 3): movido para `src/components/filters/`; mesma API e mesmo visual. 2026-12-01 - Fechamento de Passagens (Task 9): vira `PressButton` com `pressScale={PRESS_SCALE_ICON}` (0,94, sem `aria-haspopup`; sem encolher com movimento reduzido), e o `aria-label` e o tooltip passam por `pluralize` ("Filtros (1 ativo)", "Filtros (3 ativos)"). 2026-12-01 — Solicitações refeita (Task 6): ganha variant="pill" (pílula de 44 do desktop: ícone de 16 e o texto "Filtros", padding 0 16 0 14, gap 8; com filtros bg-primary e o contador de 20 dentro, em cores invertidas; aperta a 0,97, sem tooltip); o círculo de 48 é o padrão e não muda. 2026-12-02 — Solicitações refeita (passe de pixel): o ícone do círculo do celular com traço 2,2, como no protótipo.

### SwitchRow

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/SwitchRow.tsx`
- **Propósito:** uma opção de liga/desliga em linha, nas folhas de filtro (hoje, "Só as paradas" de Solicitações).
- **Como funciona:** `"use client"`; `Switch.Root` do Base UI como `<button>` (`nativeButton`): `role="switch"`, `aria-checked` controlado, nome pelo rótulo (`aria-labelledby`) e descrição opcional (`aria-describedby`). Linha de 52 (`min-h-13`) em `accent`, raio 20, padding `0 14 0 16`, ícone opcional de 17 na tinta de aviso (`warning-foreground`), rótulo Satoshi 700 15; trilho 46×28 (`seg`; ligado, `warning-foreground`) e botão de 22 (`muted-foreground`; ligado, `card`) com `shadow-thumb`. O botão é um `m.span` com `initial={false}`: x = 0 ou 18 pela mola `MOTION_SPRING.knob` (`knobTransition`); movimento reduzido, na hora; na carga e na hidratação nada desliza. Desabilitado: .45, sem clique nem foco. O trilho desligado (1,07:1 sobre a linha no claro) não carrega o estado sozinho: o botão desligado (4,8:1 sobre a linha) e o `aria-checked` carregam, como no protótipo.
- **Usa:** `Switch` (Base UI), `m` (Motion), `knobTransition`, `usePrefersReducedMotion`, tokens `accent`, `seg`, `warning-foreground`, `muted-foreground`, `card`, `ring`, `shadow-thumb`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 6): componente novo (PF-E2, SE-E5).

### FilterSheet

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/FilterSheet.tsx`
- **Propósito:** o casco da folha de filtros do celular, para qualquer tela com filtros (hoje, Passagens).
- **Como funciona:** `"use client"`; `Sheet` do Base UI preso embaixo (`motionKind="drawer"`, `max-height: 86%`, raio `32px 32px 0 0`, `--shadow-sheet`, scrim `--color-scrim`), alça, título (`title`), fechar com área de 44px (`size-11`) e círculo de 40px (`aria-label` "Fechar {título em minúsculas}"), corpo que rola (`children`: as seções) e rodapé fixo com `clearLabel` (esmaecido com `clearDisabled`) e `confirmLabel` (só fecha; os filtros se aplicam a cada escolha). Não sabe de histórico nem de URL.
- **Usa:** `Sheet`, `SheetContent`, tokens `card`, `accent`, `primary`, `scrim`, `shadow-sheet`.
- **Histórico:** 2026-12-01 - Fechamento de Passagens (Task 3): extraído do casco de `HistoryFiltersSheet`, sem mudar um valor visual. 2026-12-01 - Fechamento de Passagens (Task 9): "Limpar" e "Ver N" do rodapé viram `PressButton` (0,97). 2026-12-01 — fechamento do visual de Passagens (Task 14): sai a prop liveRegion e a região aria-live da folha; o aviso mora no HistoryPendingArea. 2026-12-01 - Fechamento do visual de Passagens (Task 17): rodapé em 15px, 'Limpar' aria-disabled (focável, não navega, .45) e tooltip 'Fechar filtros' no fechar. 2026-12-01 — passe de pixel (rodada 2): o véu usa `supports-backdrop-filter:backdrop-blur-none` (o `backdrop-blur-none` sem variante perdia para o `supports-backdrop-filter:backdrop-blur-xs` do Sheet e a página atrás saía desfocada) e o painel ganha `data-[side=bottom]:border-t-0` (o `border-0` perdia para o `data-[side=bottom]:border-t` e o painel descia 1px). 2026-12-01 — Solicitações refeita (Task 6): ganha width="wide" (ancorado embaixo e com o mesmo sheetMotion; de md em diante centrado na janela com 640 de largura e max-height calc(100% - 48px); abaixo de 860, largura total e 88%) e confirmLabel como ReactNode (o "Ver N" com um rótulo por largura); o padrão não muda e Passagens segue igual.

### ChipGroup

- **Status:** ✏️ estendido (2026-12-23)
- **Local:** `src/components/filters/ChipGroup.tsx`
- **Propósito:** escolha única em chips (Turno e Situação na folha de filtros; o Setor na nova solicitação).
- **Como funciona:** `"use client"`; `RadioGroup` do Base UI com `aria-label={label}`; cada opção é um `Radio.Root` pílula de 44px (`h-11 min-w-11`, `px-4`, Satoshi 14/700), `bg-primary text-primary-foreground` no marcado e `bg-accent text-foreground` nos outros; foco por contorno com anel `ring`. Opcionais: `color` na opção (`FilterOption`, um `SectorColor`) desenha a bolinha de 9px do setor antes do rótulo (`aria-hidden`, fora do nome acessível; o chip passa a `gap-2 pr-[18px] pl-3.5` e cresce em altura, com o nome quebrando dentro dele); `disabled` no grupo trava a troca (`opacity-55`, sem ponteiro); `invalid` e `describedBy` são o erro do campo num formulário (`aria-invalid` e `aria-describedby` no grupo, anel de 2px `danger-foreground` nos chips).
- **Usa:** `Radio`, `RadioGroup`, `FilterOption`, `SECTOR_COLOR_BG`, tokens `primary`, `accent`.
- **Histórico:** 2026-12-01 - Fechamento de Passagens (Task 3): extraído de `HistoryFiltersSheet`. 2026-12-01 - Fechamento de Passagens (Task 9): o chip (`Radio.Root` com `nativeButton`) renderiza o `PressButton` e aperta a 0,97; altura de 44px e classes iguais. 2026-12-01 - Solicitações refeita (Task 5): prop `size` (`"md"` padrão, o de hoje: `h-11 min-w-11`; `"sm"`: `h-10 min-w-10` em md+ e 44 visuais abaixo de 860, `max-md:h-11 max-md:min-w-11`, T7) para os chips do sheet de Solicitações (40 no protótipo). Passagens não passa nada e não muda. 2026-12-02 — Solicitações refeita (passe de pixel): o `sm` com entrelinha normal no rótulo, o texto no lugar do protótipo de Solicitações. 2026-12-23 — Modal "Nova solicitação" no desenho novo: `color` por opção, `disabled`, `invalid` e `describedBy`, aditivos; os filtros não passam nenhum deles e não mudam.

### CheckList

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/CheckList.tsx`
- **Propósito:** escolha única em lista com visto (Item) dentro da folha de filtros; o `ItemList` de antes.
- **Como funciona:** `"use client"`; `RadioGroup` com `aria-label={label}` num bloco `bg-accent` de raio 22 e padding 4; cada linha é um `Radio.Root` de no mínimo 46px, raio 18, com `Check` de 16px (`opacity-100` na marcada e `opacity-0` nas outras, para o texto não pular) e a marcada em semibold.
- **Usa:** `Radio`, `RadioGroup`, `Check`, `FilterOption`, token `accent`.
- **Histórico:** 2026-12-01 - Fechamento de Passagens (Task 3): extraído de `HistoryFiltersSheet` (o `ItemList`), ganhando a prop `label`. 2026-12-01 - Fechamento do visual de Passagens (Task 17): linhas coladas (sem gap), 46px, raio 18, padding 8/14/8/12, gap 10, Geist 14,5px/1,35, Check reservado, nome longo quebra. 2026-12-02 — Solicitações refeita (passe de pixel): `size` `lg` (15px, 500, marcada em 700) para o sheet de Solicitações; o `md` segue em 14,5, o de Passagens.

### CorrectionForm
- **Status:** ✅ pronto (2026-11-21)
- **Local:** `src/components/passagens/CorrectionForm.tsx`
- **Propósito:** o admin corrige uma passagem já confirmada, com motivo e rastro (D13).
- **Como funciona:** `"use client"`; props `{ state, hero: { subtitle, context } }`. Monta o próprio hero (`PageHero` com `back`, o voltar "Resumo") e o corpo sobre o `RailLayout` (`railBelow="hide"`). Coluna principal: o `HandoverFields` com estado local (sem salvamento automático: nada é gravado até o envio) e `originals`, que desenha o selo "Era X" no que mudou, e o cartão do motivo (`Textarea variant="surface"`, obrigatório, 500 caracteres). Rail (a partir de 1080): o `CorrectionChangesCard` ("N campos alterados", comparação com a normalização do servidor) e o cartão de ação com "Registrar correção" (`pill-md`; pendente: "Registrando…") e "Cancelar". Abaixo de 1080 o rail some e a barra fixa (`HandoverStickyBar` sem status) tem "Cancelar" e "Registrar" (`aria-label="Registrar correção"`). Observações: o `useNoteDrafts` guarda os rascunhos abertos, que entram ao registrar; excluir só muda o estado local e mostra o "Desfazer" (fecha ao desmontar). Saída protegida (PD-E14): o voltar "Resumo", o "Cancelar" do rail e o da barra passam pelo mesmo `guardExit`; havendo valor alterado, motivo com texto (só espaços não conta) ou observação aberta digitada, abrem o diálogo "Descartar a correção?" ("Continuar corrigindo" e "Descartar correção", `router.push(backHref)`); sem nada a perder, navegam direto; clique com modificador passa e, com o envio pendente, o link fica `aria-disabled`. O `beforeunload` cobre recarregar e fechar a aba; os links do shell e o voltar do navegador não são interceptados (P128). "Registrar" valida com `correctHandoverSchema` e manda o estado completo desejado; o servidor calcula o diff. Sucesso = toast "Correção registrada." e volta ao resumo (selo "Corrigida"); recusa (motivo, `NO_CHANGES`, `FORBIDDEN`) aparece inline, sem toast, e nada do que foi digitado se perde; o erro do motivo tem contorno de 2px em `--destructive`, `role="alert"` e foco no campo.
- **Usa:** `HandoverFields`, `RailLayout`, `HandoverStickyBar`, `CorrectionChangesCard`, `useNoteDrafts`, `handoverChanges`, `showUndoToast`, `useAdminAction`, `Button`, `Field*`, `Textarea`, `Dialog`, `useRouter`.
- **Histórico:** 2026-11-21 — criado na Fase 3 (Tarefa 11). 2026-11-29 — visual de passagem de turno (Task 12): motivo em card de 32px com textarea de 84px/raio 18/`surface2`, "Registrar correção" com `pill-md` (52px) e "Cancelar" em pílula de 48px com `surface2`; validação, action e rastro intactos; 13 testes verdes. 2026-11-30 — hotfix das regressões (PT-01, PT-03, PT-D1): `bg-accent`, 16px e confirmação ao cancelar com alteração. 2026-11-30 — revisão final do hotfix: `dark:bg-accent` no motivo; o "Cancelar" deixa passar clique com modificador (nova aba) e, com o envio pendente, fica `aria-disabled` com opacidade .6 e sem clique; o "Descartar correção" fica desabilitado durante o envio. 2026-12-01 — Passagem de turno refeita (Task 11, PD-E6): dono do `useNoteDrafts`; as observações abertas são confirmadas ao registrar e entram no `dirty` do "Cancelar" quando têm texto; excluir muda só o estado local e mostra o "Desfazer". 2026-12-01 — Passagem de turno refeita (Task 18): reescrito sobre o `RailLayout` (`railBelow="hide"`): o rail tem o `CorrectionChangesCard` ("N campos alterados", sem checklist) e o cartão de ação ("Registrar correção" `pill-md`, "Cancelar" `pill` 48 `bg-accent`), a barra (abaixo de 1080) tem "Cancelar" e "Registrar" (o botão da barra leva `aria-label="Registrar correção"`) sobre o `HandoverStickyBar` sem status; monta o próprio hero (`PageHero` com `back`): o voltar "Resumo", o "Cancelar" do rail e o da barra passam pelo mesmo diálogo "Descartar a correção?" (PD-E14); `beforeunload` com alteração, motivo ou observação aberta e digitada; as observações abertas entram ao registrar (PT-D1); erro do motivo (PD-E17): contorno `inset-ring` de 2px em `--destructive` no cartão (`data-invalid`), mensagem com `role="alert"` e foco no campo pelos dois caminhos (cliente e servidor), e digitar o motivo tira o erro; o motivo é `Textarea variant="surface"` (3 linhas, mínimo 96). Prop nova `hero: { subtitle, context }`. 2026-12-01: cartão do motivo com padding 28/32, título sem o vermelho do erro, ajuda e erro com altura de linha normal, texto dos botões do rail e da barra em 15px, espaço de 24px do hero ao conteúdo no celular. 2026-12-01: Os Desfazer abertos fecham ao desmontar o formulário; Enter no contador não envia o form 2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): o diálogo Descartar a correção? com os dois botões em `pill-dialog` (48), variantes de hoje (outline e destrutiva); nada mais muda.

### CorrectionChangesCard
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/CorrectionChangesCard.tsx`
- **Propósito:** o cartão "N campos alterados" do rail da Corrigir com motivo: mostra o que o servidor vai registrar, antes de o admin registrar.
- **Como funciona:** props `{ rows: readonly HandoverChangeRow[] }` (as linhas vêm de `handoverChanges`, `features/handovers/handoverChanges.ts`). Cartão de raio 28, `bg-card`, padding 24, gap 12; título Satoshi 700 18 (`changesTitle`: "Nenhuma alteração ainda", "1 campo alterado", "N campos alterados"); sem linhas, a ajuda 14 em `muted-foreground` ("Altere os valores ao lado. O servidor registra só o que mudou."); com linhas, uma por campo: o nome à esquerda com reticências (`min-w-0 truncate`) e, à direita, Geist Mono 12 com `tabular-nums` ("18 → 20", "observação" ou "texto"). A comparação usa a mesma normalização do servidor (PD-E8). Sem estado e sem `"use client"`.
- **Usa:** `HandoverChangeRow`, `changesTitle`, tokens `card`, `muted-foreground`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 18).

### Solicitações — `src/components/solicitacoes/*` (Fase 4)

Selos, formulário de criação, quadro, lista, tabela e detalhe das solicitações. Status sempre com texto (a cor pertence ao status e nunca é ciclada) e com ícone em todas as telas, menos nas linhas do cartão de Solicitações do Início e nas duas seções "Solicitações abertas" da passagem (a do formulário e a do resumo), onde os selos de status e de parada saem só com texto, como no protótipo (D-V5, decisão do dono de 2026-11-27, estendida às seções da passagem no passe de pixel de 2026-12-01, PD-E19; `showIcon`/`badgeIcons`). Ação que muda status usa a cor do status de destino.

### statusStyle
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/statusStyle.ts` (server-safe)
- **Propósito:** o ícone e as classes de cor de cada status de solicitação, num lugar só.
- **Como funciona:** `REQUEST_STATUS_STYLE[status]` devolve `{ icon, badgeClass, buttonClass }`. Solicitada `CircleDot` + `bg-accent text-foreground` (neutro); Em separação / Trânsito `Truck` + `bg-info text-info-foreground`; Entregue `CircleCheck` + `bg-success text-success-foreground`; Cancelada `CircleX` + `bg-accent text-muted-foreground` (`bg-muted` some no tema novo, onde `--muted` = `--card`). `buttonClass` = `badgeClass` + `border-transparent hover:bg-{token}/80`: é a cor do botão "Mover para {status}" (o de cancelar usa `variant="destructive"`). Classes sempre inteiras no texto, para o Tailwind enxergá-las.
- **Usa:** tokens `accent`, `info`, `success`; ícones do lucide.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 10). 2026-11-27 — visual novo do Início (Task 13): Solicitada passa a neutra, Em separação / Trânsito a azul (`info`) e Cancelada a `bg-accent`; a parada continua em `warning`, só no `StaleBadge`. Vale para o botão "Mover para …", a Timeline e os grupos da Lista. 2026-12-01 — Solicitações refeita (Task 9, SE-E20): o hover do `buttonClass` vira `hover:brightness-[1.08]` (Lista, Quadro e preview); o `hover:bg-<token>` repete o fundo do repouso para vencer o `hover:bg-primary/80` do `Button` padrão. 2026-12-01 — E (Task 15): `dropClass` por status (o fundo na cor do status e o contorno de 2px na tinta, só sob `data-drop=over`).

### RequestStatusBadge
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestStatusBadge.tsx` (server-safe)
- **Propósito:** selo do status da solicitação (cartão, linha, tabela, detalhe, passagem).
- **Como funciona:** `<Badge variant="secondary" size="md" className="…">` (pílula de 24 px, `whitespace-nowrap`, vindo do `Badge`) com o ícone (`aria-hidden`) e o rótulo do `REQUEST_STATUS_STYLE`. Nunca só cor: o texto vem sempre. `showIcon={false}` (padrão `true`) tira o ícone; só as linhas do cartão do Início usam (D-V5, decisão do dono de 2026-11-27, como no protótipo).
- **Usa:** `Badge`, `statusStyle`, `REQUEST_STATUS_LABEL`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 10). 2026-11-27 — visual novo (Task 13): pílula `size="md"`; as cores de Solicitada, Em separação / Trânsito e Cancelada mudam (ver `statusStyle`). 2026-11-27 — Task 16 (D-V5, decisão do dono de 2026-11-27): prop `showIcon` (padrão `true`); `false` só nas linhas do `RequestsHomeCard`. 2026-12-01 — Solicitações refeita (Task 9, SE-E22): prop `size` (`md` 24, o padrão; `lg` 26 para Quadro, Lista e Tabela). O Início e a passagem não passam nada e seguem em 24. 2026-12-02 — Solicitações refeita (passe de pixel): a Tabela com linha de 84, selos com padding de 8 e paginação a 24. 2026-12-02 — Solicitação completa refeita (Task 9, SF-E6): `size` ganha `xl` (28, o selo do preview, que acerta o padding por className) e `2xl` (30, o cabeçalho da página). O padrão segue `md`; o Início, a passagem, o Quadro, a Lista e a Tabela não mudam.

### StaleBadge
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/StaleBadge.tsx` (server-safe)
- **Propósito:** selo "Parada há N dias" das solicitações abertas há mais de 72 h no mesmo status.
- **Como funciona:** `<Badge variant="warning" size="md">` com `ClockAlert` (`aria-hidden`; `showIcon={false}` o tira, só nas linhas do cartão do Início) e `staleLabel(days)` (`Parada há 1 dia`, `Parada há 5 dias`). Quem decide se a solicitação está parada é o SQL (`stale`); o selo só mostra.
- **Usa:** `Badge`, `staleLabel`, token `warning`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 10). 2026-11-27 — visual novo (Task 13): usa a variante `warning` e `size="md"` do `Badge` (mesma cor de antes, agora em pílula). 2026-11-27 — Task 16 (D-V5, decisão do dono de 2026-11-27): prop `showIcon` (padrão `true`); `false` só nas linhas do `RequestsHomeCard`. 2026-12-01 — Solicitações refeita (Task 9, SE-E22): prop `size` (`md` 24, o padrão; `lg` 26 para Quadro, Lista e Tabela). O Início e a passagem seguem em 24. 2026-12-02 — Solicitações refeita (passe de pixel): aceita className; no cartão do Quadro o selo usa pl-[9px] (protótipo 0 11 0 9) e o botão Mover para sem borda (border-0), como no protótipo. 2026-12-02 — Solicitações refeita (passe de pixel): a Tabela com linha de 84, selos com padding de 8 e paginação a 24. 2026-12-02 — Solicitação completa refeita (Task 9, SF-E6): `size` ganha `xl` (28, o preview) e `2xl` (30, a página). O padrão segue `md`.

### RequestForm
- **Status:** ✏️ estendido (2026-12-23)
- **Local:** `src/components/solicitacoes/RequestForm.tsx`
- **Propósito:** formulário de nova solicitação, o MESMO na tela de solicitações e na passagem.
- **Como funciona:** `"use client"`, controlado, nunca começa em branco; grupos a 22px. **Setor** (só com `sectors` não nulo, o admin em "Todos os setores"): `ChipGroup` com a cor de cada setor; trocar limpa os itens, fecha a lista de escolha e mantém o destino. **Destino:** `SelectField layout="dialog" picker="popup"`, os destinos ativos e `Outro` por último, já no destino mais usado do setor, se ele estiver entre as opções (senão, no primeiro ativo; sem destinos ativos, em `Outro`); `Outro` revela `Qual destino?` (`Input surface`, 80, placeholder "Ex.: Doca 3"). **Descrição:** `Textarea surface` (500, obrigatória), a ajuda "Obrigatória. O que precisa e para quando." e o contador `{n}/500` (`codePointLength`). **Itens** "(opcional)": a lista de `RequestItemLine` num bloco `accent` e o `RequestItemPicker` (escolher acrescenta a linha com quantidade 1 e fecha a lista); sem itens de estoque, "Nenhum item de estoque neste setor.". **Rodapé:** só `Criar solicitação` (`pill-lg`, largura total; pendente `Criando…`), `sticky -bottom-6` dentro do painel rolável, com os campos em `scroll-mb-28`; o navegador não rola ao focar um campo que já aparece em parte, então o formulário rola o grupo (rótulo, campo e mensagem) no foco visível e no foco do primeiro erro (`revealField`). Não há "Voltar". Valida com `createRequestSchema` antes da action; `useAdminAction` com `showError: false` e toast "Solicitação criada.". Erro (do schema ou do servidor) vai para o campo (`DialogFieldError`), o foco vai ao primeiro campo com erro na ordem da tela e o erro some quando aquele campo é editado; erro sem campo (ex.: passagem confirmada), ou em `sectorId` sem o campo Setor na tela, aparece no rodapé. No envio os campos ficam desabilitados e o bloco a `opacity-55`; `onPendingChange` avisa o diálogo. O `ref` (`RequestFormHandle`) expõe `dismissPicker()`: fecha a lista, devolve o foco a "Adicionar item" e diz se havia lista aberta. Depois de escolher ou remover, o foco volta a "Adicionar item" (desabilitado, vai à quantidade da linha que entrou); abrir a lista ou acrescentar rola o painel até o fim.
- **Usa:** `ChipGroup`, `SelectField`, `RequestItemLine`, `RequestItemPicker`, `DialogFieldError` e as classes de `admin/dialogField`, `Field`, `FieldLabel`, `Input`, `Textarea`, `Button`, `useAdminAction`, `createRequestAction`, `createRequestSchema`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 10). 2026-11-24 — revisão final: cada linha de item tem uma chave do cliente (fora do payload), então trocar o item mantém foco e quantidade; a `Descrição` ganha `text-base md:text-base`; o destino padrão só vale se estiver entre as opções (senão, o primeiro ativo). 2026-12-23 — Modal "Nova solicitação" no desenho novo (fecha a SF-D1): chips de setor, popup no Destino, "Adicionar item" com lista de escolha (sai o select por linha), rodapé fixo, foco no primeiro erro, erro que some ao editar; saem o "Voltar", a prop `onCancel` e o texto "Opcional. Itens de estoque do setor.".

### RequestItemLine
- **Status:** ✅ pronto (2026-12-23)
- **Local:** `src/components/solicitacoes/RequestItemLine.tsx`
- **Propósito:** uma linha da lista de itens da nova solicitação.
- **Como funciona:** `<li>` (a lista é do `RequestForm`): nome (15px, peso 600) com a unidade embaixo, `QuantityCounter` (`tone="card"`, `showUnit={false}`, `min={1}`) e o remover (`icon-pill`, `Trash2`, `aria-label` "Remover {item}", tooltip "Remover item", hover em `danger`). O nome tem 110px de base: quando não cabe ao lado, o contador e a lixeira descem juntos para a segunda linha, à direita. Sem select: para trocar o item, remove-se a linha e escolhe-se outro.
- **Usa:** `QuantityCounter`, `Button`, `Tooltip`.
- **Histórico:** 2026-12-23 — criado no modal "Nova solicitação" no desenho novo.

### RequestItemPicker
- **Status:** ✅ pronto (2026-12-23)
- **Local:** `src/components/solicitacoes/RequestItemPicker.tsx`
- **Propósito:** o botão "Adicionar item" e a lista dos itens de estoque que ainda não entraram.
- **Como funciona:** controlado por quem monta (`open`, `full`, `options`, `onToggle`, `onChoose`). Botão `accent` `pill-sm` com `aria-expanded` e `aria-controls`, desabilitado com `full` (sem item livre ou no teto de `REQUEST_ITEMS_MAX`) ou `disabled`. A lista fica no fluxo do formulário (não é popover, sem animação): bloco `accent` de raio 22, até 238px com rolagem própria, cada opção um `<button>` de 46px com o nome e a unidade. O Esc é tratado fora (`RequestForm` e `NewRequestDialog`).
- **Usa:** `Button`, `StockItemChoice`.
- **Histórico:** 2026-12-23 — criado no modal "Nova solicitação" no desenho novo.

### NewRequestDialog
- **Status:** ✏️ estendido (2026-12-23)
- **Local:** `src/components/solicitacoes/NewRequestDialog.tsx`
- **Propósito:** gatilho "Nova solicitação" + diálogo com o `RequestForm`.
- **Como funciona:** `"use client"`. Gatilho `Button` (`Plus` + "Nova solicitação"; `triggerVariant` `default`, `outline` ou `ghost` (a passagem usa `ghost` com `triggerClassName`); ou `trigger="hero"`, o do cabeçalho de Solicitações). O conteúdo desmonta ao fechar, então cada abertura começa com o estado novo. `DialogContent` com o X do Dialog global (tooltip "Fechar"), sem classe própria de largura nem de altura: a casca dá os 480, o `max-h-[calc(100dvh-24px)]` e a rolagem. No cabeçalho, entre o título e a descrição, a linha do setor (bolinha na cor e nome) quando `sector` não é nulo; é nulo quando o formulário tem o campo Setor. Fecha pelo X, pelo Esc ou pelo clique fora, menos durante o envio (`onPendingChange`; o `onOpenChange` cancela o evento). Com a lista de itens aberta, o Esc (`details.reason === "escape-key"`) fecha só a lista. Sucesso fecha (o toast vem do formulário); erro mantém o diálogo aberto.
- **Usa:** `Dialog`, `Button`, `Tooltip`, `RequestForm`, `SECTOR_COLOR_BG`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 10). 2026-12-01 — Passagem de turno refeita (Task 14): `triggerVariant` aceita `ghost` e a prop `triggerClassName` entra no gatilho (twMerge: vence o tamanho padrão). A passagem desenha a pílula de 44px em `bg-accent` por aí, sem variante nova no `Button`. 2026-12-01 — Solicitações refeita (Task 12, SE-E10): prop `trigger` ("button", o padrão e o de hoje; "hero", o do cabeçalho de Solicitações). O hero é um botão só (nome acessível "Nova solicitação"): pílula de 48 com `Plus` de 18 e o texto (`gap-2`, `pl-[18px]`) e, abaixo de 860, círculo de 48 só com o ícone de 20 (`max-md:size-12`, texto em `max-md:sr-only`), com tooltip que só aparece no celular (`md:hidden`). Sem `DialogTrigger` (Tooltip e diálogo não aninham gatilhos): o diálogo é controlado, o botão leva `aria-haspopup="dialog"` e `aria-expanded`, e o `finalFocus` do `DialogContent` devolve o foco a ele. `triggerVariant` e `triggerClassName` valem só para o "button"; a passagem (`NewHandover`) não muda. 2026-12-02 — Solicitações refeita (passe de pixel): o + do gatilho do topo com traço 2,4, como no protótipo. 2026-12-02 — Solicitação completa refeita (Task 7, SF-D1, SF-E19): só a casca do Dialog global; sai o `max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg` do conteúdo. O formulário e o foco devolvido ao gatilho ficam como estão. 2026-12-23 — Modal "Nova solicitação" no desenho novo: entram o X (sai o `showCloseButton={false}` e o "Voltar"), a prop `sector` (passada por `RequestsScreen`, com a cor de `resolveScreenSector`, e por `NewHandover`), a trava durante o envio e o Esc que fecha a lista antes do diálogo.

### RequestsScreen
- **Status:** ✏️ estendido (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestsScreen.tsx`
- **Propósito:** a tela `/solicitacoes`: cabeçalho, filtros, seletor de visão e a visão escolhida (Quadro, Lista ou Tabela).
- **Como funciona:** server component async (dentro do `<Suspense>` da página). Lê a sessão, os filtros da URL (`parseRequestFilters`) e o setor (admin: `SectorPicker` com "Todos os setores"; operador: o próprio, nunca o seletor). `?criador=` e `?destino=` (uuid) fora das escolhas viram "todos" antes da consulta. Sem `visao` renderiza o Quadro (`hidden md:block`) e a Lista (`md:hidden`) com os mesmos dados e dois `RequestViewSwitcher` (um por largura, para o `aria-current` dizer a verdade). O subtítulo vem do servidor (`boardSummary`/`tableSummary`). Desde a E (2026-12-01), a tela inteira vai dentro do `RequestsScope` (filtro otimista e a lista a .6 até a resposta): o `PageHero` com "Nova solicitação" (`NewRequestDialog trigger="hero"`) e, no celular, o `RequestFiltersMobileButton`; o seletor de setor (`layout="fit"`); a `RequestFiltersBar` (busca sempre visível, pílula "Filtros", pílulas ativas e "Limpar filtros"); o seletor de visão com a nota (`viewNote`); o corpo dentro do `RequestsPendingArea`; e o `RequestFiltersSheet` no fim ("Ver N" com os totais do servidor, um por largura sem `visao`). A Tabela traz 20 por página (`OPERATION_PAGE_SIZE`); as linhas trazem `createdById` e `sectorColor`. O `?destino=` vale por existência (`listFilterDestinations(db, selectedDestinationId)` inclui o destino da URL além do teto de 200, P56) e o `?item=` também. Com Status = Cancelada fora da Tabela o subtítulo é o `cancelledSummary`. Vazio com filtros e sem filtros em `EmptyCard` (o com filtros tem "Limpar filtros" pelo escopo); operador de setor inativo e admin sem setor ativo têm estado vazio próprio. Fase 5: `?item=` vale se existe nas solicitações do escopo (`listFilterItems`, mesmo além do teto de escolhas) e senão vira "todos" antes da consulta; a janela de 30 dias do Quadro e da Lista some também com filtro de entrega (`closedWindowApplies`); o intervalo de entrega abre com a última semana, nunca em branco.
- **Usa:** `RequestFiltersBar`, `RequestFiltersSheet`, `RequestFiltersMobileButton`, `RequestViewSwitcher`, `RequestBoard`, `RequestList`, `RequestTable`, `NewRequestDialog`, `SectorPicker`, `EmptyCard`, `resolveScreenSector`, `paginationParams`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-11-25 — Fase 5 (Tarefa 1, P48): o setor vem de `resolveScreenSector` e os parâmetros da `Pagination` de `paginationParams`; sem mudança de comportamento. 2026-11-25 — Fase 5 (Tarefa 3, P45): o `SectorPicker` recebe `query={hrefQuery(buildRequestsHref(filters))}` (os filtros já validados, depois das escolhas de criador e destino): trocar de setor mantém a visão, o destino, o período e a busca e solta o criador e a paginação. 2026-11-25 — Fase 5 (Tarefa 5): filtros de status, parada, entrega e item. Correção: com `?status=cancelada` o Quadro (sem coluna de canceladas) cede o lugar à Lista, em qualquer largura. 2026-11-29 — visual de Solicitações (branch E): cabeçalho via `PageHero` (h1 44/60/72, descrição 17px), sem botão de voltar (o protótipo não tem); pares desktop de 4,0–5,0% para 3,6–4,1%. 2026-12-01 — Solicitações refeita (Task 7): as escolhas de destino recebem o destino da URL (listFilterDestinations(db, selectedDestinationId)): um destino além do teto de 200 continua aplicado e entra no fim das opções (P56); a Tabela passa a 20 por página (OPERATION_PAGE_SIZE); as linhas ganham createdById e sectorColor e os itens do filtro, o sectorName (o desenho vem nas tarefas do Quadro, da Lista e da Tabela). 2026-12-01 — Solicitações refeita (Task 10): a tela inteira vai dentro do RequestsScope e as visões dentro do RequestsPendingArea (a .6 enquanto o servidor responde); os estados sem setor ativo e com setor inativo ficam fora. O formulário de hoje continua até a Task 13. 2026-12-01 — Solicitações refeita (Task 12): o `RequestsScope` envolve o cabeçalho inteiro; "Nova solicitação" é a `action` do `PageHero` (`NewRequestDialog trigger="hero"`), sem `div` por fora; o seletor de setor é `layout="fit"`; a coluna sai do `gap-6` para as distâncias do protótipo (hero `pt-7`; seletor `mt-7`/`max-md:mt-5`; busca `mt-8`/`max-md:mt-6`; visão `mt-4`; corpo `mt-5`); o corpo fica no `RequestsPendingArea`; cada seletor de visão leva a nota (`viewNote`); com Status = Cancelada fora da Tabela o subtítulo é `cancelledSummary` ("N canceladas nos últimos 30 dias", sem a janela com período ou entrega escolhidos). 2026-12-01 — Solicitações refeita (Task 13): sai o `RequestFiltersForm` (e o `key` e o `formFilters`); entram a `RequestFiltersBar` (busca, pílula "Filtros", pílulas ativas e "Limpar filtros"), o `RequestFiltersSheet` (no fim do `Shell`, com as escolhas `RequestFilterChoices` e o `seeTotal` dos totais do servidor: Tabela `table.total`, Quadro a soma das três colunas, Lista dos quatro grupos, os dois sem `visao`) e o `RequestFiltersMobileButton` na ação do hero, ao lado de "Nova solicitação". Em "Todos os setores" as escolhas levam `allSectors`. 2026-12-01 — Solicitações refeita (Task 18): os quatro vazios (sem setor ativo, setor inativo, sem filtros e com filtros) saem do `EmptyState` e usam o `EmptyCard` com a arte `vazio-lilac` e `copy="relaxed"`; com filtros a ação é o `ClearRequestFiltersButton` pill do escopo (botão, `router.replace`, mantém visão e setor; antes era um link); o esqueleto de `page.tsx` repete a grade nova (título, "Nova solicitação" e os dois círculos do celular, busca, pílula Filtros, seletor de visão e três colunas de raio 30), sem o seletor de setor (PF-E6). 2026-12-02 — Solicitações refeita (fechamento): a ordem dos cartões nas colunas abertas segue a do app, a parada há mais tempo no status primeiro (SD-D2, decisão do dono); com a sidebar recolhida o Quadro mede 1240 centrado (spec §6.1).

### RequestViewSwitcher
- **Status:** ✏️ estendido (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestViewSwitcher.tsx`
- **Propósito:** trocar entre Quadro, Lista e Tabela sem perder os filtros.
- **Como funciona:** `"use client"`. Invólucro `data-slot="request-view-switcher"` (leva o `className`: a tela usa `md:hidden` / `hidden md:flex` sem `visao`) com o `Segmented mode="link"` (`<nav aria-label="Visão">`, um `<Link>` por visão com `SquareKanban`, `List`, `Table2`, `aria-current="page"`, sem `radiogroup`), 390×48 no desktop e `max-md:w-full`, Satoshi 14 com gap 8, e a nota mono 13 à direita (`note`, `max-md:hidden`; `viewNote` decide o texto). O clique simples chama `showView` do `RequestsScope` (`router.push` com a escolha otimista: o `aria-current` muda antes do servidor); com modificador o link segue sozinho. A visão marcada é a do filtro otimista; sem `visao` vale o `current` da instância; Status = Cancelada fora da Tabela marca a Lista.
- **Usa:** `Segmented` (modo link), `useRequestsScope`, `viewNote`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — Solicitações refeita (Task 12, SE-E4): vira o `Segmented` em modo link, com a nota da visão e a escolha otimista pelo escopo; a assinatura ganha `note`. Os links, o `aria-current` e os dois seletores sem `visao` seguem.

### RequestFiltersSheet
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestFiltersSheet.tsx`
- **Propósito:** os filtros de Solicitações num sheet só, em todas as larguras, aplicados na hora (substitui o formulário "Aplicar filtros").
- **Como funciona:** `"use client"`. Compõe o casco `FilterSheet width="wide"` (640 centrado no desktop, largura total e 88% no celular; título "Filtros", `aria-label` "Filtros das solicitações"; aberto por `sheetOpen` do `RequestsScope`, então a pílula do desktop e o botão do celular abrem o mesmo sheet). Seções com eyebrow mono 12 (gap 10): Status (`ChipGroup size="sm"` com os sete status e o `SwitchRow` "Só as paradas"), Período e Entregue em (`Segmented` de 4 partes, rótulos curtos "Todo/Qualquer", "7 dias", "30 dias", "Intervalo", e, no Intervalo, `DateRangeField skin="card" maxDays={null}` com os rótulos De/Até e Entregue de/Entregue até; "Intervalo" aplica na hora a última semana, `addDays(today, -6)` a hoje), Destino (`CheckList`: "Todos os destinos", os destinos, "(inativo)", "Outro"), Quem criou (`ChipGroup size="sm"`) e Item (`CheckList`, só com itens; "Nome (unidade)" e " · {setor}" no nome repetido de "Todos os setores"). As opções vêm de `filterOptions.ts`. Cada escolha chama `apply` do escopo (`router.replace`, volta à primeira página); "Limpar" (`clear`, aria-disabled sem filtro; a busca não conta, SO-D2) e "Ver N solicitações" (`SeeTotal`: um número, ou `{ board, list }` sem `visao`, com os dois rótulos por CSS, `max-md:hidden` e `md:hidden`; "Nenhuma solicitação", "Ver 1 solicitação"); o total é sempre o do servidor.
- **Usa:** `FilterSheet`, `ChipGroup`, `CheckList`, `SwitchRow`, `Segmented`, `DateRangeField`, `useRequestsScope`, `filterOptions`, `activeRequestFilterCount`, `pluralize`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 13, SE-E2, SE-E3, SE-E5, SE-E7, SE-E23): componente novo; o conteúdo do `RequestFiltersForm` vira o sheet.

### RequestFiltersBar
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestFiltersBar.tsx` (`RequestFiltersBar` e `RequestFiltersMobileButton`)
- **Propósito:** a linha de busca e filtros de Solicitações e o botão de filtros do celular.
- **Como funciona:** `"use client"`. `RequestFiltersBar`: grupo "Busca e filtros" (`fieldset` sem borda, `flex-wrap`, gap 10) com `RequestSearch` sempre visível e, só no desktop (`contents max-md:hidden`), a pílula `FiltersButton variant="pill"` (contador de `activeRequestFilterCount`, sem a busca), as pílulas `ActiveFilterChips` (uma por filtro ativo, removível) e `ClearRequestFiltersButton variant="text"` (com filtro ou busca). `RequestFiltersMobileButton`: o `FiltersButton` círculo num invólucro `md:hidden`, para a `action` do `PageHero` ao lado de "Nova solicitação". Os dois abrem o sheet por `setSheetOpen` do escopo; o contador usa o filtro otimista.
- **Usa:** `FiltersButton`, `RequestSearch`, `ActiveFilterChips`, `ClearRequestFiltersButton`, `useRequestsScope`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 13, SE-E8, SE-E9): componente novo.

### RequestFiltersForm
- **Status:** 🗑 removido (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestFiltersForm.tsx`
- **Propósito:** busca, destino, período, quem criou, status, paradas, entrega e item, na URL.
- **Como funciona:** `"use client"`, controlado, valores iniciais da URL (nunca em branco); `key` = a URL dos filtros. "Aplicar filtros" monta a URL (`buildRequestsHref(resetPaging(...))`, mantém visão e setor); "Limpar filtros" é um `<Link>`. Escolhas, não texto: destinos (inativo marcado "(inativo)" e "Outro"), pessoas, períodos; "De"/"Até" só em "Intervalo". Busca `type="search"`, `text-base`, 80 caracteres. Fase 5: quatro controles novos, para os números do dashboard abrirem a lista exata — "Status" (Todos os status, Abertas, Não canceladas e cada status), "Paradas" (Todas, Só as paradas), "Entregue em" (Qualquer data, Últimos 7 dias, Últimos 30 dias, Intervalo; "Entregue de" e "Entregue até" só em Intervalo) e "Item" (só quando há itens: prop opcional `items`). Nenhum começa em branco. Hotfix: os filtros ficam sempre visíveis (Busca no topo e os controles num grid de 1, 2 e 4 colunas); sai o botão "Filtros" e o colapso.
- **Usa:** `SelectField`, `Input`, `Field`, `Button`, `buttonVariants`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-11-25 — Fase 5 (Tarefa 5): Status, Paradas, Entregue em e Item (D-F5-3). 2026-11-30 — hotfix das regressões (R-04): sem o colapso, o filtro aplicado nunca fica escondido. 2026-12-01 — Solicitações refeita (Task 13): removido; o formulário com "Aplicar filtros" (`router.push`, `key` da URL) dá lugar à barra (`RequestFiltersBar`), ao sheet (`RequestFiltersSheet`) e ao escopo otimista (`RequestsScope`, `router.replace`). Os casos de teste migraram para `RequestFiltersSheet.test.tsx`, `RequestFiltersBar.test.tsx` e `RequestSearch.test.tsx`.

### RequestsScope
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestsScope.tsx` (`"use client"`)
- **Propósito:** o retorno imediato dos filtros de Solicitações (SE-E2): a escolha aparece na hora e as visões ficam a .6 até o servidor responder. É o `HistoryScope` de Passagens para a tela de Solicitações.
- **Como funciona:** `RequestsScope({ filters, extras, children })` envolve a tela inteira (o cabeçalho, o seletor de setor, a busca, o seletor de visão e as visões) dentro de um `TransitionScope` e guarda `useOptimistic(filters, (_, next) => next)`. `useRequestsScope()` devolve `{ filters, apply, clear, showView, isPending, sheetOpen, setSheetOpen }`: `filters` é o otimista (a URL vence quando o servidor devolve outro valor); `apply(patch)` calcula `resetPaging({ ...otimista, ...patch })` (dois toques seguidos somam; volta à página 1 e aos limites de 20) e, numa **única** `startTransition`, faz `setOptimistic` e `router.replace(buildRequestsHref(next, extras), { scroll: false })`; `clear()` é o padrão com a visão otimista preservada (e o setor, por `extras`); `showView(view)` põe a visão na hora e faz `router.push(viewHrefs(...)[view])`, o mesmo href do link do seletor. `sheetOpen` é estado do escopo (um sheet só, aberto pelo botão do celular ou pela pílula do desktop; navegar não o fecha). `RequestsPendingArea` é um `m.div` (`data-slot="requests-pending-area"`, `data-pending` quando pendente) com `initial={false}` e `opacity` 1 ↔ `PENDING_OPACITY` (.6) pelo `pendingTransition` (movimento reduzido: troca na hora); o aviso `aria-live` "Atualizando solicitações" mora ao lado, sempre montado. `ClearRequestFiltersButton` é o "Limpar filtros" como botão com `clear`: `text` (44px, `X` de 14px, `muted-foreground`, hover `foreground`) na barra e `pill` (48px primário, `EMPTY_CARD_ACTION_CLASS`) no vazio. As partes de servidor entram como `children`. "Ver N" e os subtítulos seguem o total do servidor.
- **Usa:** `TransitionScope`, `useOptimistic`, `buildRequestsHref`, `viewHrefs`, `resetPaging`, `m` do Motion, `PENDING_OPACITY`, `pendingTransition`, `usePrefersReducedMotion`, `PressButton`, `EMPTY_CARD_ACTION_CLASS`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 10). 2026-12-01 — Solicitações refeita (Task 13): a barra, o sheet e o botão do celular passam a usar o escopo (`sheetOpen`, `apply`, `clear`) e o formulário antigo sai. 2026-12-01 — Solicitações refeita (Task 18): o vazio com filtros usa o `ClearRequestFiltersButton variant="pill"` (antes era um link). 2026-12-02 — Solicitações refeita (passe de pixel): o X de "Limpar filtros" com traço 2,4, como no protótipo.

### ClearRequestFiltersButton
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestsScope.tsx` (`"use client"`, exportado junto do `RequestsScope`)
- **Propósito:** o "Limpar filtros" de Solicitações como botão do escopo, não como link.
- **Como funciona:** `ClearRequestFiltersButton({ variant })` chama o `clear` do `useRequestsScope()`: o padrão na hora (otimista) e `router.replace`, com a visão e o setor preservados (a busca também limpa). `variant="text"` é o da barra (`PressButton` de 44, `X` de 14 com traço 2,4, Satoshi 700 14, `muted-foreground` e hover `foreground`); `variant="pill"` é o do vazio com filtros (48 primário, `EMPTY_CARD_ACTION_CLASS`). Foco por contorno de 2px em `--ring`.
- **Usa:** `useRequestsScope`, `PressButton`, `EMPTY_CARD_ACTION_CLASS`, tokens `muted-foreground`, `foreground`, `ring`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 10), como parte do `RequestsScope`. 2026-12-01 — Solicitações refeita (Task 18): o vazio com filtros passa a usar a variante `pill` (antes era um link). 2026-12-02 — Solicitações refeita (passe de pixel): o X com traço 2,4, como no protótipo. 2026-12-02 — Solicitações refeita (fechamento): entrada própria no catálogo.

### RequestSearch
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestSearch.tsx` (`"use client"`)
- **Propósito:** a busca sempre visível de Solicitações (README §2, SE-E8): descrição ou destino, aplicada enquanto a pessoa digita, sem botão.
- **Como funciona:** pílula `bg-card` de 300×44 no desktop e 100%×48 abaixo de 860, padding `0 16`, `Search` de 17 em `muted-foreground`, `<input type="search" aria-label="Busca">` sem borda (15px; 16px no celular, para o iOS não dar zoom), `maxLength` 80 (`SEARCH_MAX_LENGTH`), placeholder "Descrição ou destino"; a cruz nativa do WebKit fica escondida. Lê e escreve pelo `useRequestsScope`: o texto é local e, depois de `SEARCH_DEBOUNCE_MS` (300) sem digitar, `apply({ search: normalizeSearch(texto) })` (`router.replace`, sem rolar, de volta à página 1; o `useDebouncedCommit` só liga com o texto normalizado diferente do filtro do escopo). Enter envia na hora. Com texto, o X de limpar (círculo `accent` de 28, ícone de 12; no celular o botão é de 44 e o círculo fica no mesmo lugar) tem tooltip "Limpar busca", limpa na hora, cancela a pausa e devolve o foco ao campo. A URL manda: uma busca que muda por fora (Limpar filtros, a pílula) esvazia ou troca o campo, exceto quando o texto já normaliza para esse valor ("rede " não perde o espaço). Foco: anel na pílula (`has-[input:focus]`). A busca não conta no contador de filtros (SO-D2) mas faz aparecer "Limpar filtros". Sem movimento próprio além do aperto do X (`PressButton`, `PRESS_SCALE_ICON`).
- **Usa:** `useRequestsScope`, `useDebouncedCommit`, `normalizeSearch`, `SEARCH_DEBOUNCE_MS`, `SEARCH_MAX_LENGTH`, `PressButton`, `Tooltip`, tokens `card`, `accent`, `muted-foreground`, `ring`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 11). 2026-12-02 — C2 do E2E: o rótulo e o campo ganham self-stretch e ocupam a altura da pílula, para o alvo de toque ter 44 (48 no celular); nenhum valor visual muda. 2026-12-02 — Solicitações refeita (passe de pixel): o input com leading-normal (texto alinhado ao protótipo no celular) e os ícones com o traço do protótipo (lupa 2,2; X 2,6). A `RequestFiltersBar` (Task 13) o monta.

### ActiveFilterChips
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/ActiveFilterChips.tsx` (`"use client"`)
- **Propósito:** as pílulas dos filtros ativos do desktop (README §2, SE-E9), cada uma removível sozinha.
- **Como funciona:** uma `PressButton` por item de `activeRequestFilters(filters, choices)` (puro, na ordem dele): 44 de altura, `max-w-[300px]`, padding `0 12 0 16`, gap 8, `bg-card` com hover `accent`, rótulo em Geist Mono 11 maiúsculo `muted-foreground`, valor em Satoshi 700 14 com reticências e um `X` decorativo de 13. `aria-label` "Remover filtro {rótulo}: {valor}". Clicar chama `apply(chip.reset)` do `RequestsScope`: o filtro some na hora (otimista), a URL perde só ele (`router.replace`), e a visão, o setor e a busca ficam, na página 1. Sem filtro ativo devolve `null`; com filtros devolve os botões soltos (a barra é a linha `flex-wrap` e esconde as pílulas abaixo de 860). A busca nunca vira pílula. Sem animação de entrada (nada anima na carga). Foco por contorno (`focus-visible:outline-solid` + anel).
- **Usa:** `useRequestsScope`, `activeRequestFilters`, `RequestFilterChoices`, `PressButton`, tokens `card`, `accent`, `muted-foreground`, `ring`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 11); a `RequestFiltersBar` (Task 13) o monta. 2026-12-02 — Solicitações refeita (passe de pixel): o X do chip com traço 2,6, como no protótipo.

### useRequestMove
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/useRequestMove.ts`
- **Propósito:** mover a solicitação no Quadro e na Lista com o cartão mudando de coluna antes da resposta.
- **Como funciona:** `useRequestMove(groups)` devolve `{ groups, move(request, to, options?) }`. `useOptimistic(toGroupView(groups), applyMove)`; `move` roda o `setOptimistic` DENTRO de `startTransition(async …)`, antes do primeiro `await`, e chama `moveRequestAction({ id, from, to })`. `ok` → `showUndoToast` com "Desfazer" (que move de volta ao status anterior; o movimento do desfazer, `options.undo`, e o de uma solicitação fora do Quadro mostram `toast.success`); falha → `toast.error` com a prévia da descrição, e `router.refresh()` quando `isStaleScreenCode(code)` (`STATUS_CONFLICT`, `NO_CHANGES`, `NOT_FOUND`); exceção → `unstable_rethrow` e `INTERNAL`. O estado otimista volta sozinho ao fim da transição.
- **Usa:** `moveRequestAction`, `applyMove`, `toGroupView`, `sonner`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — E (Task 15, SO-D15): o toast de sucesso passa a ter "Desfazer". 2026-12-02 — Solicitações refeita (revisão final): o toast do Desfazer aberto é fechado na desmontagem do hook (o id do último showUndoToast vai a dismissUndoToast); um Desfazer anterior ainda aberto sobrevive (P131).

### useBoardDrag
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/useBoardDrag.ts`
- **Propósito:** o arrasto do Quadro entre colunas (nativo, só com ponteiro fino): um atalho, nunca o único caminho (o "Mover para…" fica).
- **Como funciona:** `"use client"`; `useBoardDrag(onDrop)` devolve `{ draggingId, overStatus, cardProps(request), columnProps(status), isValidTarget(status) }`. `cardProps` vai no `<li>` do cartão (`draggable`, `onDragStart`, `onDragEnd`; o ponteiro grosso cancela o arrasto, lido só no `dragstart`); `columnProps` vai na `<section>` (`onDragEnter/Over/Leave/Drop` e `data-drop="valid" | "over"`). Coluna válida = `moveTargets(status do cartão)`; soltar na própria coluna não faz nada; o realce entra num `setTimeout(0)`; o `drop` limpa o estado (o cartão some da origem). `onDrop` é o `move` do `useRequestMove`. Ver `library-docs.md §25`.
- **Usa:** `moveTargets`.
- **Histórico:** 2026-12-01 — criado na E (Task 15, SE-E12). 2026-12-02 — Solicitações refeita (revisão final): o drop só aceita o arrasto com o tipo e o id que o dragstart gravou (a ref velha de um dragend perdido não move a solicitação antiga).

### RequestBoard
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestBoard.tsx`
- **Propósito:** o Quadro: três colunas (Solicitada, Em separação / Trânsito, Entregue).
- **Como funciona:** `"use client"`. Um trilho de CSS puro (`data-slot="request-board"`: `grid-flow-col`, `snap-x snap-mandatory`, sem barra): colunas de 340, `minmax(0,1fr)` com área útil de 1020 ou mais (`@min-[1020px]/main`) e 86% no celular; gap 14 (10 no celular); a sangria até a borda e o crescimento até 1480 vêm de `--pad` e `100cqw` por margem negativa local. As três colunas ficam sempre lado a lado e montadas; nada de `matchMedia` e nenhum botão "Coluna". Entregue mostra "Últimos 30 dias" só sem período.
- **Usa:** `useRequestMove`, `RequestColumn`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — E (Task 14, SE-E11): trilho com snap no lugar dos botões "Coluna" e do empilhamento entre `md` e `lg`. 2026-12-01 — E (Task 15): liga o `useBoardDrag` (as colunas válidas realçam e aceitam o drop; soltar chama o `move`). 2026-12-02 — Solicitações refeita (legibilidade, `65d433c`): o trilho ganha relative (bloco de contenção dos filhos absolutos, como o sr-only do total); a página deixa de rolar na horizontal no Quadro, só o trilho rola; nenhum valor visual mudou.

### RequestColumn
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestColumn.tsx`
- **Propósito:** uma coluna do Quadro: cabeçalho com ícone do status, contagem do servidor, cartões e "Carregar mais".
- **Como funciona:** é só a `className` da coluna (`bg-column`, raio 30, `p-2.5`, `gap-2.5`, `snap-start`) e um `RequestCard` (que já é o `<li>`) por linha, sobre `RequestGroupSection variant="column"`; o cabeçalho, a contagem, o vazio, a nota e o "Carregar mais" são dela.
- **Usa:** `RequestGroupSection`, `RequestCard`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-11-25 — Fase 5 (Tarefa 1, P48): o miolo (cabeçalho, contagem, nota, vazio, `LoadMoreButton`) sai para `RequestGroupSection`; mesmo HTML e mesmos testes. 2026-12-01 — Solicitações refeita (Task 2): passa `variant="column"` à seção; nada visual muda. 2026-12-01 — E (Task 14): coluna `--column` de raio 30 sem borda; sai a exceção `bg-muted/30` do guarda `mutedBackground`. 2026-12-01 — E (Task 15): prop `drag?` (`BoardDrag`): a `<section>` vira alvo (`data-drop`, `dropClass` do status) e cada cartão (fora os em voo) ganha o arrasto. 2026-12-02 — Solicitações refeita (revisão final): a transição do realce do arrasto ganha motion-reduce:transition-none.

### RequestCard
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestCard.tsx`
- **Propósito:** o cartão da solicitação;
- **Como funciona:** a descrição (2 linhas) é um `<Link href={requestHref(id)} scroll={false}>` esticado pelo cartão (`after:absolute after:inset-0`): abre o detalhe rápido no Sheet. O ↗ é um `<a href>` comum (página completa), com `aria-label` "Abrir página completa de {prévia}" e tooltip. Mostra "Para {destino}", setor (admin em Todos os setores), itens, comentários (ícone + número, "{n} comentários" só para leitor de tela), "Criada por {nome} em {data}", o selo de parada e o botão do próximo passo (`MoveStatusButton`, acima do link esticado).
- **Usa:** `MoveStatusButton`, `StaleBadge`, `Tooltip`, `buttonVariants`, `UserAvatar`, `SectorChip`, `m` (Motion).
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — E (Task 14, SE-E11): vira `<li>` (casco) + `<m.article>` (raio 22, `bg-card`, `shadow-card`, hover com contorno de 2px); avatar de 26 pela rota (`avatarUrl(createdById)`, `avatarTilt(id)`), chip do setor só com `showSector`, "Criada por **nome** em data", selo `lg`, botão de 40; em voo a .55 e `scale(.98)` (`CARD_PENDING`; reduzido: só a opacidade, na hora); os dois links com `draggable={false}`. 2026-12-01 — Solicitações refeita (Task 16): `RequestHeadline` e `RequestMeta` saem (a linha da Lista tem o desenho próprio). 2026-12-01 — E (Task 15): props `dragProps` (no `<li>`, com `pointer-fine:cursor-grab` também no link esticado) e `dragging` (cartão a .4, `CARD_DRAG_OPACITY`). 2026-12-02 — Solicitações refeita (passe de pixel): botão 'Mover para' sem a borda de 1px do Button (border-0), largura igual ao protótipo; selo de parada com pl-[9px]. 2026-12-02 — Solicitações refeita (revisão final): a transição da sombra ganha motion-reduce:transition-none. 2026-12-02 — Solicitação completa refeita (Task 2): `avatarTilt` agora vem de `src/lib/avatarTilt.ts` (movida sem mudar o corpo); só o import mudou.

### MoveStatusButton
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/MoveStatusButton.tsx`
- **Propósito:** a ação "Mover para {status}" na cor do status de destino (regra: o rótulo nomeia o resultado).
- **Como funciona:** `"use client"`; ícone e `buttonClass` de `REQUEST_STATUS_STYLE[to]`; `size` `default` ou `sm` (os do cartão e da Lista) e, no detalhe, `page` (bloco de 52 de altura mínima, largura toda, padding 0 18 0 16, Satoshi 15, rótulo que quebra e `ArrowRight` de 16 a .7 à direita) ou `sheet` (44, padding 0 18 0 14, Satoshi 14, sem seta); `className` extra.
- **Usa:** `Button`, `REQUEST_STATUS_STYLE`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — E (Task 14): o rótulo vai num `<span class="min-w-0 truncate">` (reticências quando falta espaço no cartão). 2026-12-02 — Solicitação completa refeita (Task 9, SF-E8): `size` ganha `page` e `sheet`, opt-in (o cartão e a Lista seguem em `default` e `sm`); a pele vem de um mapa de classes inteiras e o `className` do chamador entra por último. Passe de pixel do corpo da Solicitação: o botão da página sem padding vertical (min-h 52), para o rótulo que quebra em duas linhas não crescer a 58.

### LoadMoreButton
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/LoadMoreButton.tsx`
- **Propósito:** "Carregar mais" de uma coluna ou grupo, com "{mostradas} de {total}".
- **Como funciona:** `"use client"`; `useScopedTransition` (a transição do `RequestsScope`; fora dele, uma local) + `router.replace(href, { scroll: false })`: o limite cresce pela URL (`?mais_<status>=`). `disabled` com qualquer transição do escopo pendente; só o botão clicado diz "Carregando…" (um `useOptimistic(false)` ligado à transição do clique). Contador em `<p aria-live="polite">`.
- **Usa:** `Button`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — Solicitações refeita (Task 10): usa a transição do RequestsScope (a coluna fica a .6 junto com a tela); continua botão com router.replace (P50 item 2 recusado: um Link não participaria da transição). 2026-12-01 — E (Task 14): prop `variant` `"list"` (a de hoje, padrão) ou `"column"` (botão de 44 em `bg-card` sem borda, contador mono de 12). 2026-12-01 — Solicitações refeita (Task 16): a pele `list` põe o botão e o contador na mesma linha, à esquerda.

### RequestList
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestList.tsx`
- **Propósito:** a Lista agrupada por status (os quatro, com Cancelada): a visão padrão no celular.
- **Como funciona:** `"use client"`; mesmo `useRequestMove` do Quadro; uma `RequestGroupSection` por status (cada grupo com `variant="list"`, `className="flex flex-col gap-3"` e uma `RequestListRow` por linha; 28 de folga entre os grupos); nota "Últimos 30 dias" em Entregue e Cancelada só sem período.
- **Usa:** `RequestGroupSection`, `RequestListRow`, `useRequestMove`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-11-25 — Fase 5 (Tarefa 1, P48): o `ListGroup` local passa a usar `RequestGroupSection`; mesmo HTML e mesmos testes. 2026-12-01 — Solicitações refeita (Task 2): o `ListGroup` passa `variant="list"` à seção; nada visual muda. 2026-12-01 — Solicitações refeita (Task 16): grupos com 28 de folga e o grupo em cartão (RequestListGroup).

### RequestListRow
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestListRow.tsx`
- **Propósito:** a linha da Lista: avatar de quem criou, descrição, meta e o próximo passo; no celular é onde se avança (arrastar só existe no Quadro).
- **Como funciona:** `"use client"`; `m.li` `relative` com `data-slot="request-list-row"`; avatar `UserAvatar` 44 (`avatarUrl(createdById)`, inclinação `avatarTilt(id)`); descrição Satoshi 700/16,5 em link esticado (`after:absolute after:inset-0`, `draggable={false}`, corte de 2 linhas) e o ↗ (32; 44 no celular) com tooltip; meta 13,5 (Para {destino} em 500, `SectorChip` só com `showSector`, itens, comentários, "Criada por {nome} em {data}" sem destaque no nome); `StaleBadge size="lg"`; `MoveStatusButton` de 42 (44 no celular). Pendente: a linha vai a .55 pelo `pendingTransition` (Motion, `initial={false}`; com movimento reduzido troca na hora).
- **Usa:** `UserAvatar`, `SectorChip`, `StaleBadge`, `MoveStatusButton`, `Tooltip`, `buttonVariants`, `avatarUrl`, `avatarTilt`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — Solicitações refeita (Task 16): reescrita no desenho do handoff #4 (avatar, meta nova, selos `lg`, mover de 42, pendente pelo Motion); ganhou `RequestListRow.test.tsx`. 2026-12-02 — Solicitações refeita (passe de pixel): botão "Mover para" sem borda (largura igual à do protótipo) e selo de parada em linha flex com 9px à esquerda (altura da linha igual). 2026-12-02 — Solicitações refeita (revisão final): o comentário órfão do .55 foi fundido no comentário do componente; nada mudou no comportamento. 2026-12-02 — Solicitação completa refeita (Task 2): `avatarTilt` agora vem de `src/lib/avatarTilt.ts` (movida sem mudar o corpo); só o import mudou.

### RequestListGroup
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestListGroup.tsx` (client-safe: sem `"use client"` próprio)
- **Propósito:** o ramo `variant="list"` do `RequestGroupSection`: o grupo de um status na Lista.
- **Como funciona:** `<section data-variant="list" aria-labelledby>`; cabeçalho `gap-3 px-1` com `StatusCircle size={30} neutral="card"`, `<h2>` Satoshi 900/22 (`-0.02em`), total mono 13 com " solicitações" só para leitor de tela e a nota mono 12 à direita; as linhas num `<ul>` `bg-card` de raio 28 com padding 6; grupo vazio num `<p>` tracejado (raio 24, borda de 1,5); `LoadMoreButton variant="list"` (botão e contador na mesma linha, à esquerda). O `headingId` vem do `useId` do `RequestGroupSection`.
- **Usa:** `StatusCircle`, `LoadMoreButton`, `REQUEST_STATUS_LABEL`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 16).

### RequestTable
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestTable.tsx`
- **Propósito:** a Tabela: lista plana paginada (20 por página, numerada), sem a janela de 30 dias.
- **Como funciona:** server-safe; uma grade de `div` com os papéis de tabela (`role="table"` com o nome "Solicitações" e `data-slot="request-table"`, `rowgroup`, `row`, `columnheader`, `cell`) num contêiner `bg-card` de raio 28; o `role="table"` rola na horizontal (largura mínima 980, 1080 com Setor); cabeçalho mono 11 maiúsculo; linhas de 84 (`min-h-21`, a do protótipo), raio 18, hover `--accent`, separador `inset 0 1px 0` na cor da borda; colunas Descrição (link esticado pela linha, `draggable={false}`, 44px no celular) · Setor (admin em Todos os setores, com a bolinha de 7 `SECTOR_COLOR_BG`) · Destino · Itens · Quem criou (`UserAvatar` 26 pela rota de avatares) · Criada em · Status (`RequestStatusBadge size="lg"` mais o de parada) · Dias no status; as numéricas à direita com `tabular-nums`. `Pagination variant="numbered"` com `total` e `OPERATION_PAGE_SIZE`, que preserva os filtros.
- **Usa:** `Pagination`, `UserAvatar`, `RequestStatusBadge`, `StaleBadge`, `SECTOR_COLOR_BG`, `avatarUrl`, `avatarTilt`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-11-24 — revisão final: o corte de 2 linhas da descrição (`line-clamp-2`) fica num `span` dentro do Link `inline-flex`. 2026-12-01 — Solicitações refeita (Task 17): vira grade de `div` com papéis de tabela (o `Table` do shadcn sai daqui; o primitivo segue nos cadastros do admin), 20 por página e paginação numerada, avatar 26, bolinha do setor e selos `lg`. 2026-12-02 — Solicitações refeita (passe de pixel): a Tabela com linha de 84, selos com padding de 8 e paginação a 24. 2026-12-02 — Solicitação completa refeita (Task 2): `avatarTilt` agora vem de `src/lib/avatarTilt.ts` (movida sem mudar o corpo); só o import mudou.

### RequestDetail
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestDetail.tsx`
- **Propósito:** o detalhe da solicitação: a página completa `/solicitacoes/[id]` e o conteúdo do Sheet do detalhe rápido.
- **Como funciona:** server component async, `variant="page" | "sheet"`; busca o detalhe uma vez (`getRequestDetail`) e escolhe a pele. Id malformado, inexistente ou de outro setor: na página `notFound()`; no preview o estado "Solicitação não encontrada." fica dentro do painel (`SheetTitle` e `SheetDescription`), porque um `notFound()` no slot derrubaria a tela. `sheet`: devolve o `RequestSheetDetail` (corpo próprio do preview, sem dividir ramos com a página). `page`: `<h1>` "Solicitação para {destino}" pelo `RequestPageHeader` (o voltar, a linha de status, o `h1` e a descrição, o aviso `ReadOnlySectorNotice` em setor inativo) e, abaixo, o `RequestDetailBody` com as cinco fatias: "Mudar status" (`RequestStatusActions layout="page"`, só com `canMove`), `RequestData`, `RequestItems`, "Linha do tempo" (`RequestTimeline layout="page"`) e `RequestComments`; "Ver comentários anteriores" é sempre `<a href>` com a âncora `#comentarios` e some no teto de 500. Cada filho recebe `layout` (a pele vem da prop, nunca de CSS por contêiner).
- **Usa:** `getRequestDetail`, `RequestPageHeader`, `RequestDetailBody` (`PanelSection`), `RequestData`, `RequestItems`, `RequestStatusActions`, `RequestTimeline`, `RequestComments`, `RequestSheetDetail`, `requestHref`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-11-25 — Fase 5 (Tarefa 1, P48): "Criada por {nome} em {data} às {hora}" vem de `formatDateAtTimeBR` (a cópia local `dateAndTime` saiu; o texto é o mesmo). 2026-11-26 — Fase 6 (Tarefa 7, P12): "Ver todas as solicitações" ganha `max-md:inline-flex max-md:min-h-11 max-md:items-center` (era 159x20 no celular). 2026-12-02 — Solicitação completa refeita (Task 10, SF-E2): a página monta o `RequestPageHeader`; a linha "Status" da `<dl>` e o aviso de setor inativo saem do corpo da página (o selo e o aviso subiram para o cabeçalho). O preview segue como antes até a Task 17; o corpo vira a constante `content`, que a Task 11 troca pelo `RequestDetailBody`. 2026-12-02 — F (Task 11): a página monta o RequestPageHeader e o RequestDetailBody (duas colunas, cartões panel); Dados, Itens e a linha do tempo da lateral vêm de RequestData, RequestItems e PanelSection; o Sheet usa RequestData e RequestItems com layout sheet (o status do Sheet fica provisório até a Task 17). 2026-12-02 — Solicitação completa e preview refeitos (Task 17): o ramo `sheet` devolve o `RequestSheetDetail`; a página não muda. 2026-12-02 — F, documentos: o preview sai para o `RequestSheetDetail` (Task 17) e a página passa a só montar cabeçalho e corpo; a entrada descreve o código de hoje.

### RequestPageHeader
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestPageHeader.tsx` (servidor, sem `"use client"`)
- **Propósito:** o cabeçalho da página `/solicitacoes/[id]` (handoff #5 §1): o voltar, a linha de status, o `h1` e a descrição. Local de propósito (SF-E2): o `PageHero` não tem o espaço entre o voltar e o `h1` nem o voltar de 44 com `ArrowLeft`.
- **Como funciona:** `{ backHref, status, stale, daysInStatus, title, description, readOnly }`. `<header data-slot="request-page-header">` com padding `20 0 36` (`8 0 24` no celular) e gap 18: (1) "Ver todas as solicitações", pílula de 44 (`buttonVariants` `surface` + `pill-sm`, padding `0 18 0 12`, `ArrowLeft` 16 `aria-hidden`); (2) o bloco de `max-w-[880px]` e gap 14, com a linha de status (`flex-wrap`, gap 6: `RequestStatusBadge size="2xl"`, `StaleBadge size="2xl"` só com `stale` e `statusAgeLabel(daysInStatus)` em Geist Mono 13 `--muted-foreground` com `ml-1`), o `h1` (Satoshi 900, 60 com a área útil de 900 ou mais, 48 abaixo, 36 abaixo de 860 de viewport: `@container/main` e `max-md:`, nunca largura lida em JS; line-height 1, `-0.035em`, `text-balance`, `break-words`) e a descrição (18, 16,5 no celular, line-height 1,55, `pre-wrap`, `break-words`, `text-pretty`); (3) com `readOnly`, o `ReadOnlySectorNotice` da D dentro de um `div` de `max-w-[880px]` (SF-D2: a peça compartilhada com a passagem não muda).
- **Usa:** `buttonVariants`, `RequestStatusBadge`, `StaleBadge`, `ReadOnlySectorNotice`, `statusAgeLabel`.
- **Histórico:** 2026-12-02 — criado na Solicitação completa refeita (Task 10, SF-E2, SF-E3, SF-D2). 2026-12-02 — E2E (Task 20): o corte do `h1` de 48 é `@max-[900px]` (a área útil de 899 já mede 48).

### RequestDetailBody
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestDetailBody.tsx`
- **Propósito:** o corpo da página da solicitação: a grade de duas colunas e a ordem do celular (SF-E4).
- **Como funciona:** servidor, sem estado. Recebe cinco fatias (`actions` nulo sem permissão de mover, `data`, `items`, `timeline`, `comments`) e as põe em cartões `Card variant="panel"`. Com 940 de área útil (`@min-[940px]/main:`, o `@container/main` do layout do app; nenhuma largura lida em JS) vira `minmax(0,1fr) 380` com gap 16, `items-start`: a principal (Itens, Comentários) e a lateral sticky (`top-6`, `max-height: calc(100dvh - 48px)`, rolagem interna: Mudar status, Dados, Linha do tempo). Abaixo, uma coluna com gap 12 (16 de 860 em diante): os dois wrappers são `display: contents` e o `order` 1 a 5 de cada cartão põe a ordem Mudar status, Dados, Itens, Linha do tempo, Comentários; no DOM e no foco a principal vem primeiro (SC-D11). Exporta também `PanelSection`: a região com nome pelo `h2` (24 `main` ou 22 `side`, Satoshi 900 `-0.02em`), com um `aside` opcional à direita pela linha de base.
- **Usa:** `Card` (`panel`).
- **Histórico:** 2026-12-02 — criado na F (Task 11). 2026-12-02 — E2E (Task 20): o cartão da lateral leva `shrink-0`, para a lateral rolar por dentro em vez de encolher os cartões (`overflow-hidden` do Card zerava o `min-height`).

### RequestData
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestData.tsx`
- **Propósito:** os Dados da solicitação (setor, destino, quem criou, origem) nas duas peles.
- **Como funciona:** servidor. `layout="page"`: região "Dados" (`h2` `sr-only`) com um `dl` em coluna (gap 16): `dt` Geist Mono 11 maiúsculo, `dd` 15,5; Setor só com `showSector` (o admin), com a bolinha de 9 na cor do setor (`SECTOR_COLOR_BG[sectorColor]`); Criada por com o `UserAvatar` 40 a −3° (`avatarUrl(createdById)`), o nome (Satoshi 700) e a data (Geist Mono 12,5) em nós separados; Origem em bloco `accent` raio 18 com `Clipboard` (alvo de 44 no celular). `layout="sheet"`: um `dl` em bloco `accent` raio 24, grade `auto minmax(0,1fr)`, bolinha de 8, `UserAvatar` 30 com `avatarTilt(detail.id)` e "{nome} em {data}" num nó só, Origem como link sublinhado. O status não está aqui (vive no cabeçalho da página e na barra do preview).
- **Usa:** `UserAvatar`, `avatarUrl`, `avatarTilt`, `SECTOR_COLOR_BG`, `destinationLabel`, `formatDateAtTimeBR`, `handoverHref`.
- **Histórico:** 2026-12-02 — criado na F (Task 11). 2026-12-02 — Task 13b (T7): o link de Origem do preview ganha `max-md:inline-flex max-md:min-h-11 max-md:items-center` (área de 44 no celular).

### RequestItems
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestItems.tsx`
- **Propósito:** os itens da solicitação nas duas peles.
- **Como funciona:** servidor. `layout="page"`: `PanelSection` com `h2` 24 e "N itens" (`itemCountLabel`, Geist Mono 13) à direita; lista `accent` raio 22 com linhas de margem 18 e padding 14 (separador `border` a partir da 2ª); nome 15,5, quantidade Satoshi 900 20 `tabular-nums` e unidade Geist Mono 12 num `span` só (o texto "12 rolo" é um nó acessível). `layout="sheet"`: `h3` Satoshi 700 19 e linhas de margem 16 e padding 12 com "{qtd} {unidade}" Satoshi 700. Vazio: "Nenhum item." nas duas.
- **Usa:** `PanelSection`, `formatQuantity`, `itemCountLabel`.
- **Histórico:** 2026-12-02 — criado na F (Task 11). Passe de pixel do corpo da Solicitação: sem itens a contagem 'N itens' não aparece (só 'Nenhum item.'), como o protótipo.

### RequestSheet
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestSheet.tsx`
- **Propósito:** o Sheet do detalhe rápido (rota interceptada `@detalhe/(.)solicitacoes/[id]`).
- **Como funciona:** `"use client"`. `open` é constante: o slot só existe enquanto a URL é a do detalhe, e estado local não reabriria sob a Activity. Fechar (Escape, fundo ou o botão com texto "Fechar") chama `router.back()` uma vez só: a trava `closing` (um `ref` liberado no efeito de montagem) impede dois `back()` antes de a navegação terminar. O X só com ícone do primitivo fica desligado (`showCloseButton={false}`): o botão "Fechar" tem texto. Casca do preview (README #4 §8, SF-E16): um `SheetContent` só, com o `side` escolhido por `useIsMobile()` (a posição é de CSS por `data-[side=...]`). Desktop (`right`): painel solto, top/right/bottom de 12, `w-[min(540px,calc(100%-24px))]`, raio 32, `bg-card`, a sombra do `--shadow-preview` (`[box-shadow:var(--shadow-preview)]`, que vence o `shadow-lg` do Sheet) e `ring-1 ring-foreground/10`. Celular (`bottom`): preso embaixo, topo a 5%, raio 32 só em cima e a alça (40×5). Véu `bg-scrim` sem blur. A barra fixa (padding `14 20 12`) tem o lugar dos selos (`data-slot="request-sheet-status"`, preenchido por `RequestSheetStatus`, um portal; fora do painel o filho desenha no lugar) e o "Fechar" (`Button variant="accent" size="pill-sm"`, 40, 44 abaixo de 860); o corpo (`data-slot="request-sheet-body"`, padding `4 20 28`, gap 28) rola e leva `key` por `id` (`useParams`): trocar de solicitação volta ao topo e zera o estado dos filhos, e o `router.refresh()` do mover mantém a rolagem e o rascunho. Só a entrada anima (`sheetMotion`, SO-D9; a direção segue o `side`). O contexto e o portal moram em `RequestSheetStatus.tsx` (o `RequestSheet` reexporta), para a página completa não puxar o `Sheet` do cliente.
- **Usa:** `Sheet`, `SheetContent`, `SheetClose`, `Button`, `Skeleton`, `useIsMobile`, `StatusSlotContext` (de `RequestSheetStatus`).
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-11-24 — revisão final: o teste da trava usa `Activity` com a mesma instância; Escape num diálogo de dentro do Sheet (cancelar, apagar comentário) fecha só o diálogo, coberto pelo E2E (b), sem mudança no código. O fallback de carregamento do slot `@detalhe/(.)solicitacoes/[id]` ganha `SheetTitle` `sr-only` "Carregando solicitação". 2026-11-27 — Task 15 (legibilidade): `data-[side=right]:w-full` no `SheetContent` (o `w-3/4` do Sheet vencia o `w-full`; em 390px o painel tinha 290px e "Mover para Em separação / Trânsito" ficava cortado na borda). 2026-11-27 — Revisão final (F8): `data-[side=right]:sm:max-w-xl` no `SheetContent` (o detalhe ficava em 384px no desktop). 2026-12-02 — Solicitação completa e preview refeitos (Task 17): painel solto no desktop e bottom sheet no celular, barra fixa com o lugar dos selos e o "Fechar" accent, corpo por id (SF-E16, SF-E17); `RequestSheetStatus` e `RequestSheetStatusSkeleton` exportados. 2026-12-02 — Solicitação completa e preview refeitos (Task 18, P54): o erro do detalhe interceptado vive em src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.tsx e monta o próprio RequestSheet (barra, Fechar e a trava de um router.back()), com "Não foi possível abrir a solicitação." e "Tentar de novo" (retry). 2026-12-02 — E2E (Task 20): `useParams` do corpo vai para um filho dentro de Suspense (o build travava no prerender da rota interceptada); a sombra volta a ser a classe `shadow-preview`, que soma o anel de 1px. 2026-12-02 — F, E2E (Task 20, 498f535): o `useParams` que dá a `key` do corpo (abrir outra solicitação volta ao topo; o mesmo id mantém rolagem e rascunho) mora no `KeyedSheetBody`, dentro de um `Suspense` cujo fallback é o mesmo corpo sem a `key` (`SheetBody`): lido fora de um `Suspense`, derrubava o prerender da rota e o build de produção. Sem teste de unidade próprio (pendência P136).

### RequestSheetDetail
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestSheetDetail.tsx`
- **Propósito:** o corpo do preview da solicitação (o `RequestDetail variant="sheet"`).
- **Como funciona:** componente de servidor que devolve um fragmento (o corpo do `RequestSheet` dá o gap de 28). Os selos (`RequestStatusBadge` e `StaleBadge size="xl"`, com `pl-[9px] pr-3`) vão à barra pelo `RequestSheetStatus`. Depois: cabeçalho (gap 12) com o `SheetTitle` Satoshi 900 30 (`leading-[1.05]`, `-0.03em`, `break-words`), a descrição 16 (`pre-wrap`) e "Abrir página completa" (`<a>` accent de 40, 44 abaixo de 860); o aviso `ReadOnlySectorNotice` em setor inativo; `RequestData` e `RequestItems` (`layout="sheet"`); "Mudar status" (`h3` Satoshi 700 19, com `canMove`) com `RequestStatusActions layout="sheet"`; "Linha do tempo" (`h3`, gap 14) com `RequestTimeline layout="sheet"`; `RequestComments layout="sheet"`. "Ver comentários anteriores" é `<a>` para a página completa na âncora `#comentarios`.
- **Usa:** `RequestSheetStatus`, `RequestData`, `RequestItems`, `RequestStatusActions`, `RequestTimeline`, `RequestComments`, `RequestStatusBadge`, `StaleBadge`, `ReadOnlySectorNotice`, `buttonVariants`, `requestHref`.
- **Histórico:** 2026-12-02 — criado na Solicitação completa e preview refeitos (Task 17).

### RequestSheetStatus
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestSheetStatus.tsx`
- **Propósito:** levar os selos do preview (o status e a parada) do corpo do detalhe para a barra fixa do `RequestSheet`, ao lado do "Fechar" (SF-E17).
- **Como funciona:** `"use client"`; exporta `StatusSlotContext` (o elemento da barra), `RequestSheetStatus` e `RequestSheetStatusSkeleton`. Quem conhece o status é o detalhe (o status vem do servidor e muda com `router.refresh()`), e a barra é do painel: o filho manda os selos por `createPortal` para o elemento que a barra guarda. Três casos pelo contexto: `undefined` (fora de um `RequestSheet`: a página e os testes de peça) desenha os filhos no lugar; `null` (dentro, mas a barra ainda não montou) não desenha nada, para os selos nunca aparecerem no corpo e saltarem depois; com o elemento, portal. `RequestSheetStatusSkeleton` põe dois `Skeleton` de 28 (`w-28` e `w-24`, `rounded-full`) no mesmo lugar do selo de verdade.
- **Usa:** `Skeleton`, `createPortal`.
- **Histórico:** 2026-12-02 — criado na Solicitação completa e preview refeitos (Task 17, SF-E17, SF-E23).

### RequestDetailSkeleton
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestDetailSkeleton.tsx`
- **Propósito:** esqueleto do detalhe (`aria-busy`) enquanto a página completa ou o Sheet leem o banco.
- **Como funciona:** server-safe, só blocos (sem texto); prop `layout` (`"page"` por padrão, ou `"sheet"`). `page`: o link de 44, o selo de 30 com o texto de dias, o `h1` em duas linhas (36, 48 e 60 como o real: `@min-[900px]/main`) e a descrição, e a grade do próprio `RequestDetailBody` com dois cartões `panel` à esquerda (Itens e Comentários) e três à direita (Mudar status, Dados e Linha do tempo). `sheet`: uma coluna só (nunca duas) com os blocos do corpo; os dois selos de esqueleto (`RequestSheetStatusSkeleton`) vão por portal para a barra do `RequestSheet`, ao lado do "Fechar" real. O fallback do `@detalhe` passa `layout="sheet"`.
- **Usa:** `Skeleton`, `RequestDetailBody`, `RequestSheetStatusSkeleton`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-02 — Solicitação completa refeita (Task 16): prop `layout` com as duas peles (SF-E23). 2026-12-02 — Solicitação completa e preview refeitos (Task 17): o ramo `sheet` desenha os selos na barra do painel (`RequestSheetStatusSkeleton`).

### RequestStatusActions
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestStatusActions.tsx`
- **Propósito:** "Mudar status" no detalhe: um botão por status alvo (na cor do destino) e "Cancelar solicitação".
- **Como funciona:** `"use client"`; `moveTargets(status)` (Cancelada reabre para qualquer um); todos os botões, o gatilho de "Cancelar solicitação" inclusive (`disabled={pending}` repassado ao `CancelRequestDialog`), ficam desativados enquanto um movimento está em voo. Sucesso: toast "“{prévia}” movida para {status}."; falha: toast de erro nomeando a solicitação e `router.refresh()` em `STATUS_CONFLICT`, `NO_CHANGES` e `NOT_FOUND`.
- **Usa:** `MoveStatusButton`, `CancelRequestDialog`, `useAdminAction`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-11-24 — revisão final: "Cancelar solicitação" também fica desativado durante um movimento. 2026-12-02 — Solicitação completa refeita (Task 13): prop obrigatória `layout` (`page` | `sheet`, o `RequestDetail` passa o `variant`). Página: botões empilhados (gap 8) com `MoveStatusButton size="page"` e o 'Cancelar solicitação' no mesmo formato de 52 (abre o `CancelRequestDialog`, 6 a mais em cima); depois de mover com sucesso volta ao topo (`window.scrollTo`, `auto` com movimento reduzido). Preview: `MoveStatusButton size="sheet"` (largura toda abaixo de 860) e o cancelamento inline: os botões dão lugar ao `CancelReasonForm layout="inline"` (montado e escondido enquanto fechado); o primeiro Esc (ouvinte de captura no `document`, ignora o que nasce em outro diálogo) fecha só o bloco, mantém o texto e devolve o foco ao botão. 2026-12-02 — Task 13b: guarda o pendente do formulário inline (`onPendingChange`); com o envio em voo o Esc não fecha o bloco (nem sobe ao painel) e o Voltar fica desativado.

### CancelRequestDialog
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/CancelRequestDialog.tsx`
- **Propósito:** cancelar a solicitação com motivo obrigatório (≤ 500 caracteres).
- **Como funciona:** `"use client"`; `Dialog` com o título "Cancelar solicitação" e a descrição "O motivo fica na linha do tempo e nos comentários.", e dentro o `CancelReasonForm layout="dialog"` (a pele da página; o campo, a validação com `cancelRequestSchema` e os caminhos de falha vivem lá). O diálogo guarda só o gatilho (`data-cancel-trigger`, `disabled` repassado), o estado aberto, o bloqueio de fechar com um envio em voo (`onPendingChange`: Esc e véu não fecham) e a chave do formulário, que nasce do zero a cada abertura (o motivo não volta). "Voltar" fecha; `onDone` fecha no sucesso (toast "Solicitação cancelada.") e em `STATUS_CONFLICT`/`NO_CHANGES`/`NOT_FOUND` (toast + `router.refresh()`, o botão de cancelar some depois do refresh); qualquer outra falha fica no pé do formulário, com o diálogo aberto.
- **Usa:** `Dialog`, `CancelReasonForm`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-11-24 — revisão final: prop `disabled` (padrão `false`) no gatilho, usada pelo `RequestStatusActions` durante um movimento. 2026-12-02 — Solicitação completa refeita (Task 1): o formulário (campo, erros, pendente, tela velha, botões) sai para o `CancelReasonForm`, sem mudar desenho nem comportamento; o diálogo fica com o gatilho, a casca e o bloqueio de fechar durante o envio (`onPendingChange`); o formulário nasce do zero a cada abertura. 2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): os botões do rodapé do formulário em `pill-dialog` (48), variantes de hoje; a pele nova do formulário e do gatilho vem na Task 12 e na Task 13. 2026-12-02 — F (Task 12): monta o CancelReasonForm layout dialog e guarda o fechamento durante o envio pelo onPendingChange; o desenho do formulário vive no CancelReasonForm. 2026-12-02 — Solicitação completa refeita (Task 13): o gatilho vira `danger-soft` `pill-md` com o `CircleX` decorativo e aceita `triggerClassName` (a página passa o formato de 52 e a margem de 6).

### CancelReasonForm
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/CancelReasonForm.tsx`
- **Propósito:** o formulário do motivo de cancelamento (≤ 500 pontos de código), sem saber onde mora: dentro do `CancelRequestDialog` (a página) ou num bloco do próprio preview (o `RequestStatusActions`).
- **Como funciona:** `"use client"`; props `{ requestId, from, layout?: "dialog" | "inline" (padrão `dialog`), onDone, onCancel, onPendingChange? }`. `Textarea variant="surface"` "Motivo do cancelamento" (`maxLength` 500, contador por pontos de código); valida com `cancelRequestSchema` antes da action (o erro do schema ou do servidor substitui o "Obrigatório." no mesmo lugar e põe o contorno de erro no campo; sem chamar o servidor); "Voltar" chama `onCancel`. `dialog` (a página): rótulo mono maiúsculo, textarea `tone="accent"` de 96, linha "Obrigatório." e "{n}/500", botões `accent` e `danger-solid` em `pill-dialog`. `inline` (o preview): bloco `--danger` de raio 24, textarea `tone="on-danger"` de 84 com placeholder, sem "Obrigatório." nem contador, botões `pill-sm`. `onDone` só no sucesso (toast "Solicitação cancelada.") e em `STATUS_CONFLICT`/`NO_CHANGES`/`NOT_FOUND` (toast + `router.refresh()`); `fieldErrors.reason` fica no campo e qualquer outra falha no pé do formulário, com o texto mantido. `onPendingChange` avisa o dono do envio em voo. O formulário não move o foco: no `dialog` ele vai para onde o Dialog do Base UI o põe; no `inline` quem o leva ao campo é o `RequestStatusActions` (e o devolve ao gatilho ao fechar).
- **Usa:** `Textarea`, `Field*`, `DialogFooter`, `Button`, `useAdminAction`, `cancelRequestSchema`, `isStaleScreenCode`.
- **Histórico:** 2026-12-02 — Solicitação completa refeita (Task 1): extraído do `CancelRequestDialog` (refactor, mesmo desenho e mesmo comportamento). 2026-12-02 — F (Task 12): layout dialog (padrão, a página) e inline (o preview, bloco danger de raio 24 sem Obrigatório. nem contador, com foco no campo ao abrir); o contador é por pontos de código; o erro do schema ou do servidor ocupa o lugar do Obrigatório. e põe o contorno de erro no campo; prop opcional onPendingChange para o hospedeiro não fechar durante o envio. Rótulo do bloco inline em text-danger-foreground. 2026-12-02 — C5 (legibilidade): o textarea da pele `inline` passa ao tom `on-danger`: no escuro ganha a borda `danger-foreground/60` (3,5:1 medido no navegador; era 1:1, o campo sumia no bloco `danger`). A pele `dialog` não muda. 2026-12-02 — F, documentos: o Histórico da Task 12 dizia "com foco no campo ao abrir", e o formulário não move o foco (o `RequestStatusActions` o leva ao campo na pele `inline`; na `dialog` é o Dialog); a entrada descreve o código de hoje.

### RequestTimeline
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestTimeline.tsx`
- **Propósito:** a linha do tempo dos status (mais antigo primeiro): "Criada por X", "X moveu para Y", "X cancelou" com "Motivo: …", "X reabriu como Y".
- **Como funciona:** server-safe; prop `layout` (`"page"` | `"sheet"`, obrigatória, o `RequestDetail` passa a pele). `<ol>` de `TimelineStep` com `spacing` (`request` na página, `request-sheet` no preview) e `last` na última (sem linha, mas com o respiro); marcador `StatusCircle` do status de destino (nunca só cor) de 30 (página) ou 28 (preview) em `neutral="accent"`; a frase de `timelineSentence` (15/600 na página, 14,5 no preview), a data em Geist Mono 12 dentro de `<time>` ("dd/mm/aaaa às HH:MM", `formatDateAtTimeBR`, São Paulo) e o motivo do cancelamento num bloco `--accent` de raio 14 na página e em texto simples no preview; `Motivo: {texto}` continua num nó só (o E2E procura essa frase).
- **Usa:** `TimelineStep` (`spacing`), `StatusCircle`, `timelineSentence`, `formatDateAtTimeBR`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-01 — Solicitações refeita (Task 1): o círculo do ícone é o `StatusCircle` (com `mt-0.5 shrink-0`); mesmo HTML. 2026-12-02 — Solicitação completa refeita (Task 14): prop obrigatória `layout` (`page` | `sheet`, o `RequestDetail` passa o `variant`); cada entrada é um `TimelineStep` com `spacing` (`request` ou `request-sheet`) e `last` na última (sem linha, com o respiro), o círculo de 30 (página) ou 28 (preview) em `neutral="accent"`, a frase 15/600 (14,5 no preview), a data em Geist Mono 12 e o motivo num bloco `--accent` de raio 14 na página e em texto simples no preview; `Motivo: {texto}` continua num nó só. 2026-12-02 — passe de pixel: a página mostra data e hora como 'dd/mm/aaaa às HH:MM' (formatDateAtTimeBR; o preview mantém a vírgula). Preview mostra a data com às, igual à página.

### RequestComments
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestComments.tsx`
- **Propósito:** os comentários da solicitação (mais antigo primeiro, os últimos 50).
- **Como funciona:** server-safe; prop `layout` (`"page"` ou `"sheet"`, obrigatória; substitui o `headingLevel`): título "Comentários (n)" `h2` Satoshi 900 24 na página (a seção leva `id="comentarios"`, o alvo da âncora de "Ver comentários anteriores") e `h3` Satoshi 700 19 no preview; cada comentário é um bloco `bg-accent` (raio 24 e padding `16 18` na página; 22 e `14 16` no preview) com o `UserAvatar` do autor (44 na página, 36 no preview; `avatarUrl(authorId)` e `avatarTilt(comment.id)`), o nome, a hora, o `DeleteCommentButton` onde `canDelete`, o rótulo "Motivo do cancelamento" (pílula `bg-card` de 22 na página, só o texto mono no preview, nunca com "Apagar") e o corpo `pre-wrap` com `break-words`; "Ver comentários anteriores" é um `<a href>` (`buttonVariants` `accent` `pill-sm`, 40 e 44 no celular) acima da lista; `CommentComposer` só com `canComment`; vazio em uma linha.
- **Usa:** `CommentComposer`, `DeleteCommentButton`, `UserAvatar`, `buttonVariants`, `avatarUrl`, `avatarTilt`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-02 — Solicitação completa refeita (Task 15): prop `layout` no lugar do `headingLevel`; avatar, blocos, eyebrow e link de anteriores em pílula nas duas peles; `id="comentarios"` só na página. 2026-12-02 — E2E (Task 20): na página, `ScrollToHash` leva a tela à âncora `#comentarios` depois do streaming. 2026-12-02 — passe de pixel: a página mostra data e hora como 'dd/mm/aaaa às HH:MM' (formatDateAtTimeBR; o preview mantém a vírgula). Preview: data com às como na página e Nenhum comentário ainda com leading-[normal] e 12px de margem antes do compositor (o protótipo tem uma lista vazia no lugar).

### ScrollToHash
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/ScrollToHash.tsx`
- **Propósito:** levar a tela até a âncora da URL quando o alvo chega por streaming.
- **Como funciona:** `"use client"`; prop `id`; não desenha nada. Na montagem, se `location.hash` é `#{id}`, chama `scrollIntoView({ block: "start" })` no elemento. Só a página da solicitação o usa (`#comentarios`).
- **Usa:** nada.
- **Histórico:** 2026-12-02 — criado no E2E da Solicitação completa (Task 20).

### CommentComposer
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/CommentComposer.tsx`
- **Propósito:** escrever um comentário.
- **Como funciona:** `"use client"`; prop `layout` (`"page"` ou `"sheet"`, obrigatória). `Textarea variant="surface"` "Novo comentário" (16px, 2.000 caracteres, placeholder "Escreva para a equipe do setor") + "Comentar" desabilitado com `body.trim() === ""` (pendente "Comentando…"); valida com `addCommentSchema` antes da action; limpa só no sucesso (toast "Comentário adicionado."); o erro (do schema, do servidor ou da rede) fica no campo, em `danger-foreground`, e o texto digitado nunca se perde. Página: bloco com o contorno `inset 0 0 0 1.5px --border`, raio 24, padding 16, textarea `tone="accent"` de 96, rodapé com o contador "{n}/2000" (pontos de código, `aria-describedby`, sem `aria-live`) e "Comentar" de 46. Preview: bloco `bg-accent`, padding 14, textarea `tone="card"` de 84, sem contador e "Comentar" de 44 abaixo (`self-start`).
- **Usa:** `useAdminAction`, `Textarea`, `Field*`, `Button`, `codePointLength`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-02 — Solicitação completa refeita (Task 15): prop `layout`; as duas peles; contador por pontos de código só na página; "Comentar" desabilitado sem texto (SC-D7). O foco volta ao campo depois do envio, com sucesso ou com erro.

### DeleteCommentButton
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/DeleteCommentButton.tsx`
- **Propósito:** apagar o próprio comentário, com confirmação.
- **Como funciona:** `"use client"`; prop `layout` (`"page"` ou `"sheet"`, obrigatória): botão `ghost` `xs` "Apagar" com `aria-label` "Apagar comentário de {data}", 32 (padding `0 12`, hover em bloco `--danger`) na página e 28 (padding `0 10`, só a tinta muda no hover) no preview, 44 abaixo de 860; `ConfirmDialog confirmVariant="danger-solid"` ("Apagar comentário?" / "Ele some da solicitação para todos."); sucesso: toast "Comentário apagado."; falha: a mensagem fica no diálogo.
- **Usa:** `ConfirmDialog`, `deleteCommentAction`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-02 — Solicitação completa refeita (Task 15): prop `layout`; o diálogo confirma com o `danger-solid`. 2026-12-02 — passe de pixel: a página mostra data e hora como 'dd/mm/aaaa às HH:MM' (formatDateAtTimeBR; o preview mantém a vírgula); o Apagar da página sem a borda transparente (71px, como o protótipo). O rótulo do Apagar usa a data com o mesmo 'às' do texto visível.

### OpenRequestItem
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/OpenRequestItem.tsx` (server-safe)
- **Propósito:** uma solicitação aberta nas seções da passagem e no cartão do Início.
- **Como funciona:** `<li class="border-t">` com uma linha (`data-slot="open-request-row"`, raio 18, margem lateral −10 px, `hover:bg-accent` em 150 ms) inteira clicável: o `<Link href={requestHref(id)} scroll={false}>` com a prévia (`requestPreview`, Geist 600/15 px) é esticado por `after:inset-0` (o nome acessível continua sendo a prévia; o foco desenha o anel no `::after`). Abaixo, "Para {destino}" (13 px), `RequestStatusBadge`, `StaleBadge` e, com `statusNow` diferente, "Agora: {status}". Fecha com o `ChevronRight` de 18 px. A divisória é o `border-t` da `<li>` (as seções não usam mais `divide-y`).
- **Usa:** `RequestStatusBadge`, `StaleBadge`, `requestPreview`, `requestHref`, `REQUEST_STATUS_LABEL`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 13). 2026-11-27 — visual novo do Início (Task 13): linha inteira clicável com chevron; vale também para as seções da passagem. 2026-11-27 — Task 16 (pixel): "Para {destino}" com `leading-[normal]` (a linha de 18,6px deixava cada linha 1,6px mais alta que a do protótipo). 2026-11-27 — Task 16 (D-V5, decisão do dono de 2026-11-27): prop `badgeIcons` (padrão `true`); `false` tira o ícone dos selos de status e de parada (o chevron fica). Usam `false` o `RequestsHomeCard` e, desde o passe de pixel de 2026-12-01, `OpenRequestsNowSection` e `OpenRequestsAtDeliverySection` (como o protótipo); o padrão `true` segue nos demais usos. Agora: com leading-[normal] (a linha do selo do resumo ficava 3px mais alta no celular).

### OpenRequestsNowSection
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/OpenRequestsNowSection.tsx` (server-safe)
- **Propósito:** seção "Solicitações abertas" do formulário do rascunho: as abertas de agora do setor.
- **Como funciona:** `<section>` com `<h2>` "Solicitações abertas" e a ajuda "Do setor, agora. As paradas há mais tempo aparecem primeiro."; lista de `OpenRequestItem` (até 20, a mais antiga no status primeiro) ou "Nenhuma solicitação aberta."; com mais do que o listado, "Mostrando {n} de {total}."; no pé o nó `newRequest` (o `NewRequestDialog` do rascunho, que leva a tripla da passagem como `originRef`; `null` não mostra botão) e o link "Ver todas as solicitações" (`allHref`).
- **Usa:** `OpenRequestItem`, `buttonVariants`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 13). 2026-12-01 — Passagem de turno refeita (Task 14): a seção vira o cartão da spec §6.2 (raio 32, `bg-card`, padding `28 32` e 22 no celular, gap 14); título Satoshi 700 20 e descrição de 14px em `muted-foreground`; o pé com o `newRequest` e o link "Ver todas as solicitações" de 44px em `muted-foreground` (sem fundo, a tinta no hover). As linhas (`OpenRequestItem`), o vazio e o "Mostrando N de M." não mudam. 2026-12-01 — passe de pixel (topo): selos de status e parada sem ícone, como no cartão do Início.

### OpenRequestsAtDeliverySection
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/OpenRequestsAtDeliverySection.tsx` (server-safe)
- **Propósito:** seção "Solicitações abertas" do resumo da passagem: como estavam NA ENTREGA (D-F4-2).
- **Como funciona:** `<section>` com `<h2>` "Solicitações abertas" e "Como estavam na entrega, em {dd/mm/aaaa} às {HH:mm}." (hora de São Paulo); cada `OpenRequestItem` mostra o status e o selo de parada **daquele instante** e "Agora: {status}" quando o status mudou depois; vazio "Nenhuma solicitação aberta na entrega."; "Mostrando {n} de {total}." acima de 20; link "Ver todas as solicitações". Só leitura (sem botão de criar).
- **Usa:** `OpenRequestItem`, `formatDateBR`, `formatTimeBR`, `saoPauloParts`, `buttonVariants`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 13). 2026-12-01 — visual refeito de Passagem de turno (Task 15): a seção vira o cartão do handoff #3 (raio 32, padding 28/32, título Satoshi 700 20, "Ver todas as solicitações" em texto de 44px); lógica, textos e `OpenRequestItem` iguais. Selos das solicitações sem ícone, como o protótipo (badgeIcons=false).

### RequestsHomeCard
- **Status:** ✅ pronto (2026-11-24)
- **Local:** `src/components/solicitacoes/RequestsHomeCard.tsx` (server-safe)
- **Propósito:** cartão "Solicitações" do Início, depois de "Passagem do meu turno".
- **Como funciona:** `Card variant="feature"` com `<h2>` "Solicitações" (Satoshi 700/18 px). Com abertas: o contador `{openCount}` (Satoshi 900, `tabular-nums`, 76 px; 60 px em 2 colunas com área útil < 1240 px; 52 px no celular), ao lado "aberta"/"abertas" e o `Badge warning` com `TriangleAlert` "{n} paradas" (some sem paradas); com paradas, o `<h3>` "Paradas há mais tempo" (mono, caixa alta) e até 5 `OpenRequestItem`. Vazio: `UserAvatar` de 84 px (`avatarSrc`, quem está logado) e "Nenhuma solicitação aberta."; com `firstAccess`, a linha "Os pedidos da equipe aparecem aqui assim que alguém registrar o primeiro.". Rodapé: link `default` `pill` "Ver solicitações" com `ArrowRight` e 20px de padding (`cn(..., "px-5")`, como no protótipo) (`allHref`; o admin leva `?setor=`).
- **Usa:** `Card`, `Badge`, `UserAvatar`, `OpenRequestItem`, `staleCountLabel`, `buttonVariants`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 13). 2026-11-27 — visual novo do Início (Task 13): contador grande + selo de paradas no lugar da linha "{n abertas} · {m paradas}"; props novas `avatarSrc` e `firstAccess`. 2026-11-27 — Task 16 (pixel): título "Solicitações" com `leading-[normal]` (a linha de 28px empurrava o contador e a lista 4px para baixo); selo "{n} paradas" com `leading-[normal]` depois do `text-[12.5px]`. 2026-11-27 — Task 16 (D-V5, decisão do dono de 2026-11-27): as linhas das paradas usam `OpenRequestItem badgeIcons={false}` (selos só com texto, como no protótipo); o selo "{n} paradas" do contador mantém o `TriangleAlert`.

### RequestGroupSection
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/solicitacoes/RequestGroupSection.tsx` (client-safe: sem `"use client"` próprio, usado dentro de componentes de cliente)
- **Propósito:** a seção de um status que o Quadro (`RequestColumn`) e a Lista (`RequestList`) compartilham (P48).
- **Como funciona:** `<section aria-labelledby data-variant="column" | "list">` (o id vem de `useId()`: sem `visao` o Quadro e a Lista estão os dois no DOM) com `className` dada pelo chamador; `<header>` com o `StatusCircle` (o ícone do status, decorativo), `<h2>` com o rótulo e, ao lado dele (fora do `<h2>`), o total do servidor (`tabular-nums`, com " solicitações" só para leitor de tela); nota opcional (`text-xs`); vazio "Nenhuma solicitação."; `<ul>` com o que `renderRow(row)` devolve (o chamador devolve o `<li>` já com `key`); `LoadMoreButton` só com `moreHref`.
- **Usa:** `StatusCircle`, `RequestListGroup` (a variante `list`), `LoadMoreButton`, `REQUEST_STATUS_LABEL`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 1, P48), extraído de `RequestColumn` e do `ListGroup` de `RequestList`. 2026-12-01 — Solicitações refeita (Task 1): o círculo do status do cabeçalho sai para o `StatusCircle`; mesmo HTML e mesmos testes. 2026-12-01 — Solicitações refeita (Task 2): prop `variant: "column" | "list"` (obrigatória), gravada em `data-variant` na `<section>`; o HTML e as classes não mudam (as Tasks 14 e 16 restilizam cada variante). 2026-12-01 — E (Task 14): a pele da `column` (`PRESENTATION`: cabeçalho de 28 com `StatusCircle` `neutral="card"`, total em pílula `bg-card` de 26, nota mono, vazio tracejado); a pele `list` não mudou (Task 16). 2026-12-01 — E (Task 15): prop `sectionProps` (eventos de arrasto e `data-drop`) espalhada na `<section>`. 2026-12-01 — Solicitações refeita (Task 16): `variant="list"` devolve o `RequestListGroup` e a pele `list` do registro `PRESENTATION` sai; a coluna não muda.

### StatusCircle
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/StatusCircle.tsx` (server-safe, sem `"use client"`)
- **Propósito:** o círculo do status com o ícone do status, uma peça só para o cabeçalho do grupo (`RequestGroupSection`) e a linha do tempo (`RequestTimeline`); o Quadro, a Lista e o preview (E, F e G) a reusam.
- **Como funciona:** `StatusCircle({ status, size?, neutral?, className? })`: `<span>` `flex items-center justify-center rounded-full` com a `badgeClass` do status (`REQUEST_STATUS_STYLE`) e o ícone do status, decorativo (`aria-hidden`; o nome do status vem do texto ao lado, nunca só da cor). `size` 24 (o padrão: `size-6`, ícone `size-3.5`; a linha do tempo), 28 (a coluna do Quadro) e 30 (o grupo da Lista), os dois com ícone de 15 e `shrink-0`. `neutral` `accent` (o padrão) ou `card`: com `card`, o círculo da Solicitada fica em `bg-card text-foreground`, porque `--accent` some sobre `--column` e sobre a página (T10); a linha do tempo, que já está sobre `card`, fica em `accent`. `className` é para o chamador posicionar (a linha do tempo passa `mt-0.5 shrink-0`).
- **Usa:** `REQUEST_STATUS_STYLE`, `cn`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 1): extraído do `RequestGroupSection` e do `RequestTimeline` sem mudar o desenho (24, `bg-accent` no neutro). 2026-12-01 — Solicitações refeita (Task 9): props `size` (24, 28, 30; padrão 24) e `neutral` (`accent` padrão, `card` troca o fundo da Solicitada por `bg-card`, T10). 28 é o da coluna do Quadro e 30 o do grupo da Lista, ícone de 15 e `shrink-0`; o 24 com `accent` é o desenho de antes (linha do tempo).

### Dashboard — `src/components/dashboard/*` e `src/components/kokonutui/*` (Fase 5)

Gráficos e blocos do dashboard. Os componentes de gráfico são Client Components que recebem só números e strings já agregados no servidor (nunca somam, nunca buscam). A cor pertence à entidade (turno, situação) e nunca cicla: classes literais em `chartColors.ts`, medidas por `chartPalette.test.ts`. Número com `tabular-nums`; animação com `motion-reduce:`; tema claro e escuro.

### MetricCard
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/kokonutui/metric-card.tsx` (`"use client"`; KokonutUI `metric-card` 2.0.0 adaptado)
- **Propósito:** o cartão de um item de controle: total do período, média por turno, variação contra o período anterior, detalhamento por turno e a linha diária (atual e anterior).
- **Como funciona:** props `label`, `unit`, `context` (setor, admin em "Todos os setores"), `periodDays`, `total`, `average`, `handoverCount`, `delta`, `segments` (um por turno, todos com `href`; cada um traz `swatchClass`, `strokeClass` e `fillClass`, as classes literais do slot do turno), `series` (2N dias; cada ponto traz o `total` do dia e as `parts` por turno), `href`. O número grande e a legenda `{n} passagens` são `Link` para a lista que o total conta; `handoverCount` 0 mostra "Sem passagens no período", sem gráfico. A variação é neutra (ícone `ArrowUp`/`ArrowDown`/`Minus` e texto de `deltaText`, sem verde nem vermelho). A escala vai de 0 ao maior valor desenhado, rotulada com a unidade. O `slider` lê um dia por vez (setas, Home, End, Escape; `aria-valuetext` `dd/mm/aaaa: n unidade`) e o botão "Voltar ao período" volta à leitura do período. Com 2 ou mais segmentos aparece "Por turno": barra de participação, uma linha por turno (cor fixa, total como `Link`, `sharePercent`) e o botão "Mostrar só {turno}" / "Mostrar todos os turnos" (`aria-pressed`); em foco o número e a variação são do turno (`segment.total` e `previousTotal` vindos do SQL), a linha e a área usam a cor do turno e **nenhuma classe de swatch muda**. Nada é somado no cliente. O casco é um `Card variant="panel"` (raio 30, `--card-spacing` 22 nos dois tamanhos e `gap-0`; a prop `className` vai nele e o dashboard passa `h-full`): o cabeçalho tem o nome do item (14,5px, mais o turno em foco) e, em "Todos os setores", o setor num chip mono à direita (sem a bolinha de cor: a cor do setor não chega ao cartão); o número é Satoshi 900 de 46px, a meta fica em 13,5px, a escala e o rodapé em mono 11,5px e, em "Por turno", o título em Satoshi 700 de 15px, a barra de 8px e as linhas de 40px. O gráfico e o rodapé seguem o desenho do handoff (§3): a caixa de 400x120 põe o maior valor (rotulado com a unidade, em `-top-1.5`) na linha 14 e o 0 na linha 106 (`bottom-1.5`); a linha do topo é tracejada 2/5, o período anterior tracejado 3/5 a `.55` e 1,5px e o atual com 2,25px; a área sob a linha é `.08` da cor do turno em foco (`fillClass`; sem foco, `foreground`) e a linha aparece inteira ao ler um dia (não há mais parte "acesa"); o ponto de repouso (9px) e o do dia lido (10px) têm a cor do turno em foco e o do dia anterior é vazado, com borda de 1,5px; o rodapé tem as datas nas pontas e, numa linha abaixo, a legenda "Período atual / Período anterior" (traço de 14x2,5px e tracejado de 1,5px). Sem período anterior a variação sai sem ícone (o `deltaText` já abre com "—"); em "Por turno" a bolinha é de 9px, a barra tem vão mínimo de 4px e as linhas fora de foco ficam a `.55`.
- **Adaptações do original:** só tokens (casco no `Card variant="panel"`, `stroke-foreground`, `stroke-muted-foreground/50` tracejado…); pt-BR e unidade; export nomeado; período por prop e sem pílulas, sem dados de demonstração, sem Shift/intervalo; escala a partir de 0 (saiu o `mínimo × 0,85`); vazio; sem `useId` nem `clipPath` (o cartão não gera id no cliente: a parte "acesa" da linha saiu em 2026-12-03); `motion-reduce` no `RollingNumber`, nas barras e no morph em JS; alvos `max-md:min-h-11`; resumo `sr-only` e `<output>` anunciando só a troca de foco.
- **Usa:** `Link`, `computeDelta`/`deltaText`/`deltaAriaLabel`, `sharePercent`, `formatInteger`/`formatDecimal`, `formatDateBR`, `pluralize`, `cn`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 10); `bun scripts/rc-check.mjs` com `compiled: 4` e nenhum `CompileError`. 2026-11-27 — Task 15 (legibilidade): turno em foco e hovers com `bg-accent` (eram `bg-muted`, igual ao card na paleta nova). 2026-12-02 — Dashboard refeito (restyle do MVP): só o casco e a tipografia (cartão `panel` no lugar do `div` com borda, chip de setor, números em Satoshi); sem mudança de dados, de interação nem do gráfico. 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): o gráfico e o rodapé no desenho do handoff §3 (escala nas linhas 14 e 106 da caixa de 120, tracejados 2/5 e 3/5, área a `.08` na cor do turno em foco, pontos na cor do turno, legenda numa linha abaixo das datas); `MetricSegment` ganha `fillClass` (de `segmentFill`); saem a parte acesa da linha (`clipPath`), o `useId` e o `currentDimRef`; variação sem período anterior sem ícone; `bun scripts/rc-check.mjs` com `compiled: 5`. Dados, links, teclado e foco por turno não mudaram; o chip de setor ainda sem a bolinha de cor (P149).

### SituationDonut
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/dashboard/SituationDonut.tsx` (`"use client"`) e `src/components/dashboard/ringSpans.ts` (puro, sem React; exporta `ringSpans` e o tipo `RingSpan`)
- **Propósito:** o donut de parte-do-todo das Passagens (4 situações: confirmadas, aguardando recebimento, não confirmadas, sem passagem), só de leitura.
- **Como funciona:** props `title`, `legendLabel`, `total` (do SQL; o donut não soma as fatias), `totalHref` (o total do cabeçalho, e o `0` do vazio, são um `Link` com nome `{n} passagens: ver a lista`, no singular `{n} passagem: ver a lista`), `slices` (`key`, `label`, `value`, `href`, `strokeClass`, `dotClass`, `textClass?`, `icon?`), `emptyText`, `className`. **Sem giro, sem ponteiro, sem seleção inicial e sem `slider`** (DB-D3): os arcos são `aria-hidden` e o que o teclado e o leitor de tela alcançam é a legenda, uma `<ul aria-label={legendLabel}>` com um `Link` de 44px por situação (todas, inclusive as zeradas): bolinha de 9px, ícone, rótulo, valor em Satoshi 700 e porcentagem em mono de 12px. Foco ou passagem do mouse numa linha, ou passagem do mouse num arco, ativa a fatia (o mouse vence o foco; ao tirar o mouse volta para a linha que ainda tem o foco, e sem nenhum dos dois é o repouso): o arco ativo engrossa (28 contra 20) e os outros vão a `opacity-35` (transição de CSS com `motion-reduce:transition-none`), a linha ativa ganha `bg-accent` e as outras vão a `muted-foreground`, e o centro (`<output>`) troca. O centro em repouso mostra o total, "Passagens" e "no período"; com uma situação ativa mostra o valor dela, o rótulo na cor da situação (`textClass`, até 112px de largura) e `{p}% do total`. A situação zerada ativa a linha e o centro (0 e 0%) e não tem arco para engrossar nem apagar. A geometria é a do handoff: 200px (`size-50`, viewBox 200 = 1 unidade por px), raio 80, traço 20, vão de 2,6° e no mínimo 3° por situação com valor (`ringSpans`: situação zerada não desenha e a soma dos arcos é 360° menos os vãos). `total` 0 (ou nenhuma situação com valor) mostra `emptyText` no lugar do anel e mantém a legenda. O casco é um `Card variant="panel"` (`--card-spacing` 22 nos dois tamanhos; a prop `className` vai nele e o dashboard passa `h-full`): título em Satoshi 700 de 17px, total em mono de 13px, o anel ao lado da legenda, que quebra para baixo por `flex-wrap` quando falta largura.
- **Adaptações do original:** a geometria dos arcos e o `ringSpans` vêm do `SpendingRing` do KokonutUI (@dorianbaffier, MIT), que ele substitui; só tokens; pt-BR, sem moeda; export nomeado; `legendLabel` e links; vazio e fatia minúscula (sem arco invertido); linha da legenda com raio de 16px (a escala do projeto não tem esse passo); `biome-ignore noStaticElementInteractions` no `<path onMouseEnter>` (o arco é decorativo e a legenda é o equivalente acessível). Sem `useId` nem ids. **React Compiler:** compila (`bun scripts/rc-check.mjs`, sem desistência); `ringSpans` segue sem `let` reatribuído.
- **Usa:** `Card` (`variant="panel"`), `Link`, `ringSpans`, `sharePercent`, `formatInteger`, `cn`.
- **Histórico:** 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): criado no desenho do handoff e **substitui o `SpendingRing` do KokonutUI, removido em 2026-12-03** (`spending-ring.tsx` e o teste dele saíram; o `ringSpans` foi para `ringSpans.ts`). Saem o giro por arraste, o `slider` e a seleção inicial; entram o centro em repouso "Passagens / no período" e o singular no total.

### chartColors
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/chartColors.ts` (server-safe e client-safe)
- **Propósito:** a única fonte das classes de cor dos gráficos, lida pelo guarda de paleta.
- **Como funciona:** `SHIFT_SWATCHES`/`SHIFT_STROKES` (turno nos slots 1 a 4 = `chart-1..4`), `OTHERS_SWATCH`/`OTHERS_STROKE` (turno do 5º em diante = `foreground`, sem número agregado "Outros turnos"), `segmentSwatch(slot)`/`segmentStroke(slot)`, `SHIFT_FILLS`/`OTHERS_FILL`/`segmentFill(slot)` (a área do `MetricCard` sob a linha do turno em foco: `fill-chart-1..4`, e `fill-foreground` do 5º turno em diante), `SITUATION_CHART` (o `-foreground` do selo de cada situação e `muted-foreground` para "sem passagem"), `SINGLE_SERIES_COLOR` (`var(--foreground)`) e `SINGLE_BAR_CLASS`. Classes literais (o Tailwind só gera o que aparece escrito inteiro). Nunca `chart-5` ou acima.
- **Usa:** os tokens de `globals.css`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 10). 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): acrescenta `SHIFT_FILLS`, `OTHERS_FILL` e `segmentFill` (o Tailwind só gera classe literal e o cartão só recebia `stroke-*` e `bg-*` do turno); nada mudou nos outros exports. O guarda de paleta acha o `MetricCard` e o `SituationDonut` pelo nome.

### usePrefersReducedMotion
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/lib/usePrefersReducedMotion.ts` (`"use client"`)
- **Propósito:** saber se a pessoa pediu menos movimento: escolhe o ramo reduzido de cada componente com Motion (`library-docs.md §23`).
- **Como funciona:** `useSyncExternalStore` sobre `matchMedia("(prefers-reduced-motion: reduce)")`; acompanha a mudança sem recarregar; o snapshot do servidor é `false`.
- **Usa:** `matchMedia`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 10). 2026-11-27 — Emenda do Motion (M1, refactor): sai de `src/components/dashboard/` para `src/lib/`, sem mudança de comportamento (passa a servir também os componentes com Motion). 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): o `StockTrendChart` deixa de usá-lo (sem Recharts, a animação que ele desligava não existe mais); os demais consumidores com Motion não mudaram.

### StockTrendChart
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/StockTrendChart.tsx` (`"use client"`)
- **Propósito:** o estoque de um item: a última contagem (o número grande, link da passagem dela) e a evolução no período, uma barra por dia, com a média das contagens.
- **Como funciona:** props `label`, `unit`, `points` (um por dia; dia sem contagem = `quantity: null`), `average` (a média exata das contagens do período, do SQL; `null` quando nenhum dia foi contado), `last` (`StockChartLast`: quantidade, unidade, data, turno e o `href` da passagem, montado no servidor; `null` = nunca contado) e `beforePeriod` (a última contagem é anterior ao período). É dono do número grande, da legenda e do gráfico, porque ler um dia troca os três. **HTML e CSS puros** (flex; sem biblioteca de gráfico, sem SVG e sem `useId`: o servidor manda o gráfico pronto e a hidratação não gera id nenhum, DB-D2): `h-33` (132px), uma barra por dia com vão de 8px (3px acima de 14 dias) e raio `8 8 3 3` (`4 4 2 2` no denso). Em repouso as barras são `bg-bar` (token novo) e a do último dia contado, o dia do número grande, é `bg-foreground`; o dia sem contagem é um traço de 3px em `bg-border`, nunca uma barra. A média é uma linha tracejada (`border-muted-foreground/70`) com a pílula "Média N" (`bg-accent`, mono de 11px, `formatInteger(Math.round(average))`); sem `average` não há linha nem pílula. Sem eixo Y nem grade; o rodapé traz a primeira e a última data (dd/mm). O gráfico é um `role="slider"`, como o `MetricCard`: o mouse lê ao passar, o toque enquanto o dedo está na tela e o teclado pelas setas, Home, End e Esc (blur e saída do ponteiro encerram); o dia lido fica em `bg-foreground`, o número vira o do dia (texto, sem link) ou "—" e a legenda vira `dd/mm/aaaa[ · sem contagem]`; `aria-valuetext` `dd/mm/aaaa: {n} {unidade}` ou `dd/mm/aaaa: sem contagem`. Uma `<table className="sr-only">` (legenda `{label} por dia`, colunas `Dia` e `Contagem ({unidade})`, `sem contagem`) e um `<p className="sr-only">` com a média trazem o valor exato. Sem nenhum dia contado mostra "Sem contagem no período." no lugar do gráfico (e "Sem contagem" no lugar do número, se nunca foi contado). Sem transição de altura (o `motionUsage.test.ts` proíbe `height` em CSS): só `transition-colors` de 150ms com `motion-reduce:transition-none`.
- **Usa:** `Link`, `formatDateBR`, `formatInteger`, `cn`; tokens `bar`, `foreground`, `border`, `accent`, `muted-foreground`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 10). 2026-12-02 — Dashboard refeito (restyle do MVP): só os rótulos dos eixos em Geist Mono de 11,5px (`font-mono text-[11.5px]` no `ChartContainer`); a linha segue a do Recharts. 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2) (DB-D2, DB-D5): deixa de ser a linha do Recharts e vira barras em HTML e CSS com a linha tracejada e a pílula "Média N" (a média sai do SQL: `StockItemMetric.average`); passa a ser dono do número grande e da legenda (a última contagem vinha do `DashboardStock`) e ganha as props `average`, `last` e `beforePeriod`; fica `role="slider"` (mouse, toque e teclado); sai o `usePrefersReducedMotion` e entra o token `--bar`. Mantém o nome do arquivo e a tabela `sr-only`. O `--bar` fica a 1,52:1 (claro) e 1,64:1 (escuro) sobre `card`, abaixo dos 3:1 de objeto gráfico (P148); `e2e/hydration.spec.ts` fica com `CLIENT_ONLY_IDS` vazio (a exceção da P119 saiu).

### StatLink
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/StatLink.tsx` (server-safe)
- **Propósito:** um número do dashboard que é sempre um link para a lista que conta exatamente aquilo (D-F5-3).
- **Como funciona:** props `label`, `value`, `href`, `icon` (ícone do lucide, decorativo), `caption` opcional, `tone` (`neutral` padrão, `info`, `warning`, `success` e `muted`) e `size` (`default` ou `compact`); os tipos `StatTone` e `StatSize` são exportados. O `<Link>` é um tile `rounded-4xl` (26px) `bg-card` com hover `bg-accent`, `h-full` para preencher a célula do grid, e um círculo com o ícone: o `tone` traz o par do selo da situação (`bg-info`, `bg-warning` e `bg-success`, cada um com o `-foreground`), `neutral` é o ícone em tinta cheia sobre `bg-accent` e `muted` o ícone apagado (nesses dois o círculo vira `bg-card` no hover e no foco, porque o tile fica `accent` e o círculo sumiria). `default` (Passagens): `min-h-33` (132px), padding 18, círculo de 34 com ícone de 16 no topo e, embaixo, o número em Satoshi 900 de 40px (34px no celular), o rótulo em 14/600 e a legenda em 12,5px. `compact` (Solicitações): `min-h-24` (96px), círculo de 44 com ícone de 19 ao lado do texto e o número de 34px. O número é `tabular-nums` (`formatInteger`). O nome acessível é número + rótulo + legenda ("19 Esperadas turnos já encerrados"); zero é escrito, nunca vazio. Ícone e texto, nunca só cor.
- **Usa:** `Link`, tokens `card`, `accent`, `ring`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-11-27 — PR B (P83): hover em `bg-accent` (era `bg-muted`, igual ao card). 2026-12-02 — Dashboard refeito (restyle do MVP): tile de raio 26 com as props `tone` e `size` (`compact`); saem o `min-h-11` e o `text-3xl` (os dois tamanhos já passam de 44px de altura); o nome acessível não muda.

### BarList
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/BarList.tsx` (server-safe)
- **Propósito:** linhas com o valor escrito ao lado e, opcionalmente, uma barra proporcional: o tempo até a entrega por destino (com barras) e a quantidade pedida por item (só números, porque as unidades diferem).
- **Como funciona:** O raiz é um `Card variant="panel"` (raio 30, `--card-spacing` 22 e 20 abaixo de 860px, `gap-1`) com o título (o `label`, um `h3` em Satoshi 700 de 19px, que também nomeia a lista), a `description` opcional em 13,5px e as linhas; `BarListRow` ganhou `unit?` (só a lista numerada usa: o `valueText` fica só com o número e a unidade vai ao lado, em mono). Com `bars`: `<ul aria-label>` com um `<Link>` por linha (`min-h-11`, raio 16, `bg-card` em repouso e `hover:bg-accent`): nome (15/600, + contexto, o setor, em "Todos os setores"), `valueText` em Satoshi 700 com `tabular-nums` e `detail` de 12,5px ao lado, e a barra de 8px embaixo. Sem `bars`: `<ol aria-label>` numerada, uma linha de `min-h-14` com o rank "01" em mono (lido pelo leitor de tela; a ordem é a recebida), nome + detalhe, a quantidade em Satoshi 900 de 20px e a unidade em mono, `border-t` entre as linhas e sem barra nem trilho. Com `bars`, a barra tem `width = barPercent(value, max)%` (`max` = maior valor mostrado; valor maior que zero nunca some, piso de 2%) e a cor `SINGLE_BAR_CLASS` (`bg-foreground`); a barra é decorativa, o número escrito é a escala. O trilho é `bg-accent` sobre a linha `bg-card`; no hover a linha vira `bg-accent` e o trilho troca para `bg-card` (`group/bar-row` na linha, `group-hover/bar-row:bg-card` no trilho, grupo com nome para um `group` de fora não trocar o trilho sozinho): as duas cores trocam de lugar e a razão do repouso se mantém, 1,23:1 no claro e 1,18:1 no escuro (`STATE_MIN` = 1,1:1 no `themeContrast.test.ts`, que lê as classes renderizadas). Sem linhas mostra o título, a descrição e `emptyText` dentro do cartão, sem lista; `moreText` ("Mostrando 8 de 11 destinos.") fica abaixo da lista.
- **Usa:** `Card` (`variant="panel"`), `Link`, `barPercent`, `chartColors`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-11-27 — Task 15 (legibilidade): trilho da barra com `bg-accent` (o `bg-muted` é igual ao card na paleta nova e o trilho sumia). 2026-11-27 — PR B (P83): hover da linha em `bg-accent` (era `bg-muted`). 2026-11-28 — P109 (revisão final do PR B, B-1): o trilho sumia no hover da linha (os dois `bg-accent` opacos, 1:1 nos dois temas); agora troca para `bg-card` no hover, com `transition-colors` junto da linha (`motion-reduce:transition-none`). Medido no `themeContrast.test.ts` (linha, trilho em repouso e trilho no hover ≥ 1,1:1; a barra sobre o trilho ≥ 3:1; caso negativo sem a troca) e afirmado no `BarList.test.tsx`. 2026-12-02 — Dashboard refeito (restyle do MVP): vira um cartão `panel` com o título (`label`, `h3`) e a `description?` dentro (saem os `h3` e a descrição que ficavam fora, em `DashboardRequests`); linha em `rounded-2xl` com o `bg-card` explícito em repouso (o que o guarda da P109 mede); sem `bars` a lista passa a numerada (`ol`, rank, nome, quantidade e unidade) e `BarListRow` ganha `unit?`. `themeContrast.test.ts` (BarList) segue verde.

### SectionTitle
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/dashboard/SectionTitle.tsx` (server-safe: só desenha)
- **Propósito:** o título de cada bloco do dashboard (Passagens, Controles, Estoque e Solicitações), com a descrição que o bloco já tinha, no mesmo desenho nos blocos e nos esqueletos.
- **Como funciona:** props `{ id?, title, description?, className? }`. Um `<div data-slot="section-title">` em coluna (`gap-1.5`) com o `<h2>` (leva o `id`, que o `<section aria-labelledby>` do bloco aponta) em Satoshi 900 de 32px (26px abaixo de 860px), `leading-[1.1]` e `tracking-[-0.03em]`, e, só quando vem, a descrição num `<p>` de 15px em `muted-foreground`. Não escolhe o espaço em volta: o bloco dá o `gap` (18px, `gap-4.5`).
- **Usa:** `cn`, `font-heading`, token `muted-foreground`.
- **Histórico:** 2026-12-02 — Dashboard refeito (restyle do MVP): criado (handoff #6) no lugar do `h2 text-lg font-semibold` (e da descrição em `text-sm`) que cada bloco escrevia à mão; os quatro blocos e o `DashboardBlockSkeleton` o usam. O fallback do `DashboardBlockBoundary` (bloco que quebrou) ainda mostra o `h2` antigo (P138).

### DashboardBlockSkeleton
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardBlockSkeleton.tsx` (server-safe; exporta também `DashboardSkeleton`)
- **Propósito:** o que aparece enquanto um bloco (ou a página inteira) carrega: carregando é esqueleto, nunca zero.
- **Como funciona:** `DashboardBlockSkeleton({ title, shape? })` é uma `<section aria-busy="true" aria-label={title}>` com o `SectionTitle` do bloco já visível e a forma de `shape`: `stats` (o padrão: três tiles `h-33` de raio 26, dois no celular, para Passagens e Solicitações) ou `cards` (dois cartões `h-96` de raio 30, um só abaixo de 900px de área útil, para Controles e Estoque); nenhum dígito. `DashboardSkeleton()` é o fallback da página: o cabeçalho na forma do `PageHero` (o `h1`, a pílula de exportar, que é um círculo no celular, a linha do período e o segmentado de 48px; o seletor de setor, só do admin, não entra porque o fallback não sabe o papel) e os quatro blocos num `div` de `gap-14`.
- **Usa:** `SectionTitle`, `Skeleton`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-12-02 — Dashboard refeito (restyle do MVP): prop `shape` (`stats` | `cards`) e o cabeçalho do `DashboardSkeleton` na forma do `PageHero`; os títulos dos blocos vêm do `SectionTitle`.

### DashboardBlockBoundary
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardBlockBoundary.tsx` (`"use client"`)
- **Propósito:** um bloco que quebra não derruba os outros.
- **Como funciona:** `DashboardBlockBoundary = catchError(DashboardBlockError)` (`next/error`). O fallback mostra o `<h2>` do bloco, "Não foi possível carregar este bloco." num `Alert` e o botão "Tentar de novo" (`retry()`, que busca o bloco de novo sem perder o estado de fora). O `catchError` só limpa o erro quando muda o **pathname**; como `?periodo=` e `?setor=` não mudam o pathname, quem usa passa uma `key` (título + href do período e do setor) **no limite**, para trocar o período remontar o limite e a `<Suspense>` dele. Roda no jsdom (só lê contextos que valem `null` fora do App Router).
- **Usa:** `catchError`, `Alert`, `Button`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11).

### DashboardPassages
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardPassages.tsx` (Server Component assíncrono)
- **Propósito:** o bloco Passagens: esperadas, entregues, confirmadas, aguardando recebimento, não confirmadas e sem passagem, e o donut das 4 situações.
- **Como funciona:** `getPassagesData` (uma consulta sobre a mesma fonte da lista de `/passagens`) com o escopo e o `now` por prop. Abre com o `SectionTitle`. Seis `StatLink` (tile com o `tone` do selo da situação: `success`, `info`, `warning` e `muted`; `neutral` em Esperadas e Entregues) numa `<ul aria-label="Números das passagens">` de três colunas (duas no celular; cada um leva a `/passagens?…&situacao=<esperadas|entregues|confirmada|aguardando|nao-confirmada|sem-passagem>` com o período e o `setor` do admin) e o `SituationDonut` (ao lado dos tiles, na proporção 1,35 : 1, a partir de 1020px de área útil, `@min-[1020px]/main`; embaixo antes disso) com as quatro fatias na ordem fixa da entidade (cores `SITUATION_CHART`, `textClass` (a classe `text-*` literal da situação, para o rótulo do centro), ícone do selo `SITUATION_STYLE`, total = `listed` do SQL, link para `passagesListHref(período, "all")`). Sem turno encerrado nem passagem no período mostra o `EmptyState` "Nenhum turno encerrado no período.".
- **Usa:** `SectionTitle`, `StatLink`, `SituationDonut`, `SITUATION_STYLE`, `SITUATION_CHART`, `EmptyState`, `passagesListHref`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-12-02 — Dashboard refeito (restyle do MVP): `SectionTitle`, tiles com `tone` por situação e o anel ao lado deles; dados, links e o estado vazio não mudaram. 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): o `SpendingRing` dá lugar ao `SituationDonut` (sem giro, centro em repouso "Passagens / no período"); a tabela `SITUATIONS` ganha `textClass`. Dados, links e o estado vazio não mudaram.

### DashboardControls
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardControls.tsx` (Server Component assíncrono)
- **Propósito:** o bloco Controles: um `MetricCard` por item de controle.
- **Como funciona:** `getControlsData` (agregado no SQL). Abre com o `SectionTitle` (título e a descrição) e uma lista de duas colunas a partir de 900px de área útil (`@min-[900px]/main`; uma só antes disso). Um cartão por item (`key` = item + período), com o total, a média por turno, `computeDelta(total, previousTotal)`, um segmento por turno (cor `segmentSwatch`/`segmentStroke`/`segmentFill` pelo slot; todos com link, inclusive o turno inativo) e a série de 2N dias. Links (C-1): total e legenda `{n} passagens` = `/passagens?…&situacao=entregues&item=<id>`, cada segmento + `turno=<id>`; em "Todos os setores" o `setor` é o do item, nunca `todos`. Sem item mostra o `EmptyState` (o admin ganha "Ir para Itens"); acima de 30 mostra "Mostrando 30 de {total} itens.".
- **Usa:** `SectionTitle`, `MetricCard`, `chartColors`, `passagesListHref`, `computeDelta`, `EmptyState`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-12-02 — Dashboard refeito (restyle do MVP): `SectionTitle` e a grade pelo container (`@min-[900px]/main`, era `lg:`); o `MetricCard` recebe `h-full`. 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): cada segmento passa também o `fillClass` (`segmentFill(slot)`, a área sob a linha do turno em foco) ao `MetricCard`, que está no desenho do handoff §3; dados e links não mudaram.

### DashboardStock
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardStock.tsx` (Server Component assíncrono)
- **Propósito:** o bloco Estoque: a última contagem de cada item e a evolução no período.
- **Como funciona:** `getStockData`. Abre com o `SectionTitle` e uma lista de duas colunas a partir de 900px de área útil (`@min-[900px]/main`). Um `Card variant="panel"` por item (`--card-spacing` 22): o servidor só escreve o nome (17px/700) e, à direita, a unidade em mono de 12px (com o setor em "Todos os setores"); o resto é do `StockTrendChart` (`average` do SQL, `last` com o `href` montado por `lastCountHref`, `beforePeriod` e `points`): a última contagem como link para a passagem (`/passagens/<id>`, o número em Satoshi 900 de 46px e a unidade em 16px na mesma linha; o nome acessível segue "{n} {unidade}") com "Contado em {dd/mm/aaaa}, {turno}" (+ " · antes do período") ou "Sem contagem", e a evolução em barras com a "Média N"; ler um dia troca o número e a legenda, e "Sem contagem no período." é dele quando nenhum dia tem contagem (o bloco não repete o texto). Sem item mostra o `EmptyState`; acima de 30 mostra "Mostrando 30 de {total} itens.".
- **Usa:** `SectionTitle`, `Card`, `StockTrendChart`, `lastCountHref`, `EmptyState`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-11-26 — Fase 6 (Tarefa 7, P12): o link da última contagem ganha `max-md:inline-flex max-md:min-h-11 max-md:items-center` (era 80x32 no celular). 2026-12-02 — Dashboard refeito (restyle do MVP): `SectionTitle` e cartão `panel`; o link da última contagem passa a ser sempre `flex` com a linha de base (saem o `max-md:inline-flex` e o `max-md:items-center` da P12) e mantém `max-md:min-h-11`; o gráfico segue o `StockTrendChart`. 2026-12-03 — Cards e gráficos do Dashboard refeitos (restyle do MVP, rodada 2): o bloco deixa de desenhar o número, o link e a legenda da última contagem e entrega tudo ao `StockTrendChart` (props `average`, `last`, `beforePeriod`); saem os imports de `Link` e `formatDateBR`. Dados e links não mudaram.

### DashboardRequests
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardRequests.tsx` (Server Component assíncrono)
- **Propósito:** o bloco Solicitações: abertas e paradas agora, entregues no período, tempo até a entrega por destino e quantidade pedida por item.
- **Como funciona:** `getRequestsData`. Abre com o `SectionTitle`. Três `StatLink` `compact` (links da Tabela de `/solicitacoes`; `tone` `info`, `warning` e `success`, um por situação; uma coluna e, a partir de 860px, três da mesma altura), o `BarList` com barras do tempo médio por destino (top 8, "Outro" é um destino, link `destino=`) e o `BarList` sem barras da quantidade pedida (lista numerada: o número em `valueText` e a unidade em `unit`, mais `em {n} solicitações` · link `status=nao-canceladas&item=`). Os dois `BarList` (cartões `panel` com o título e a descrição dentro) ficam lado a lado a partir de 900px de área útil e um sobre o outro antes disso. **Sem anel** (desvio registrado da spec §8, C-2): itens têm unidades diferentes e somar ou fatiar rolos com peças mentiria.
- **Usa:** `SectionTitle`, `StatLink`, `BarList`, `formatDuration`, `links` do dashboard.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 11). 2026-12-02 — Dashboard refeito (restyle do MVP): `SectionTitle`, `StatLink` `compact` com `tone` e dois `BarList` em cartões lado a lado; os `h3` e a descrição saem do bloco para dentro do `BarList`; a quantidade pedida passa a `valueText` (número) e `unit`; dados e links não mudaram.

### DashboardScreen
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardScreen.tsx` (Server Component assíncrono, dentro do `<Suspense>` da página)
- **Propósito:** a tela `/dashboard`: título, período, exportar, setor, seletor de período e os quatro blocos.
- **Como funciona:** `requireUser()` na primeira instrução, depois `await searchParams`, `now = new Date()` e `resolveDashboardScope` (a mesma resolução do CSV). Admin sem setor ativo e operador de setor inativo têm o estado vazio próprio, sob o mesmo `PageHero` (sem subtítulo nem ação e com o mesmo topo, para a tela não pular ao trocar de estado). Com escopo: o `PageHero` (`title` "Dashboard", `className` `gap-6 pt-7 pb-11 max-md:pb-8`) com o `subtitle` do rótulo do período (`formatPeriodLabel`, ex. "últimos 7 dias · 14–20 nov"), a `action` `ExportCsvLink` com os mesmos período e setor da tela e, como `children`, o `SectorPicker` (só admin, `layout="fit"`: `path="/dashboard"`, `allowAll`, `query` com o período, para trocar de setor manter o período), o `DashboardPeriodPicker` e, depois do hero, num `div` de `gap-14`, os quatro blocos na ordem Passagens, Controles, Estoque, Solicitações. Cada bloco fica num `DashboardBlockBoundary` com `key` = título + `buildDashboardHref(período, setor)` e, dentro dele, a `<Suspense>` com o `DashboardBlockSkeleton` (`shape="cards"` em Controles e Estoque): um bloco quebrado não derruba os outros e trocar o período ou o setor remonta limite e `<Suspense>`. O operador nunca recebe o `?setor=` de outro setor.
- **Usa:** `PageHero`, `resolveDashboardScope`, `SectorPicker`, `DashboardPeriodPicker`, `ExportCsvLink`, `DashboardBlockBoundary`, `DashboardBlockSkeleton`, os quatro blocos, `EmptyState`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 12). 2026-12-02 — Dashboard refeito (restyle do MVP): o cabeçalho local (`Header`) sai e entra o `PageHero` (período escrito no subtítulo, exportar em `action`, setor e período em `children`); os blocos num `div` de `gap-14`; `blockKey` e as `key` dos limites e do período não mudaram. Sem pares de pixel (trilha de restyle do MVP): ver a P138.

### DashboardPeriodPicker
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/DashboardPeriodPicker.tsx` (`"use client"`)
- **Propósito:** trocar o período do dashboard: últimos 7 dias, últimos 30 dias ou um intervalo de até 93 dias.
- **Como funciona:** `<nav aria-label="Período">` com o segmentado: um trilho `bg-seg` de 48px (360px de largura, 100% no celular) com dois `<Link>` (o do período ativo leva o thumb `bg-thumb`, sem deslizar, e `aria-current="page"`; no celular o texto visível é o curto, "7 dias" e "30 dias", e o nome acessível continua o completo pelo `aria-label`) e o botão "Intervalo" (com o thumb quando o período é um intervalo), um disclosure (`aria-expanded`, `aria-controls` do formulário, sem `aria-pressed`). O formulário "Intervalo do período" começa com as datas atuais (nunca em branco; aberto de início quando o período ativo é um intervalo) e dois `<input type="date">` com `max` em hoje, cada um numa pílula de 48px em `bg-card` (rótulo mono "DE" e "ATÉ", campo em Satoshi 700 de 15px e 136px de largura) dentro de um `Field`, com o `FieldError` embaixo; o campo inválido ganha o anel `destructive` e o `aria-describedby` do erro. No celular as duas pílulas e o botão empilham em coluna. "Aplicar intervalo" (`Button size="pill"` primário) valida com `validateRangeInput` **antes** de navegar: o erro aparece no campo (`FieldError`, `aria-invalid`) e nada navega; ok → `router.push(buildDashboardHref(...))` levando o `setor` do admin. Nunca volta em silêncio para outro período (o servidor continua corrigindo o que chegar, por defesa).
- **Usa:** `Button`, `Field`, `FieldError`, `validateRangeInput`, `buildDashboardHref`, `dashboardPresetHref`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 12); `bun scripts/rc-check.mjs` com `compiled: 1` e nenhum `CompileError`. 2026-12-02 — Dashboard refeito (restyle do MVP): segmentado em trilho `bg-seg` e pílulas de data em `bg-card`; não usa o `Segmented` compartilhado (não aceita um botão sem `href` e anima o thumb) nem o `DateRangeField` (navega sozinho e corta o intervalo em silêncio); `validateRangeInput` e o fluxo não mudam.

### ExportCsvLink
- **Status:** ✅ pronto (2026-11-25)
- **Local:** `src/components/dashboard/ExportCsvLink.tsx` (server-safe)
- **Propósito:** baixar as passagens do período em CSV.
- **Como funciona:** um `<a href download>` comum com `buttonVariants({ variant: "surface", size: "pill" })` (pílula de 48px, Satoshi 15/700), ícone `Download` decorativo e o texto "Exportar CSV" (o rótulo nomeia o resultado). Abaixo de 860px vira um círculo de 48px só com o ícone (`max-md:size-12 max-md:gap-0 max-md:p-0`, texto `max-md:sr-only`): o `aria-label` mantém o nome acessível único e um `Tooltip` (conteúdo `md:hidden`, só do círculo) repete o rótulo, por isso a tela precisa do `TooltipProvider` acima. Nunca `next/link`: o link não navega nem faz prefetch, baixa o arquivo do Route Handler `GET /api/dashboard/export`.
- **Usa:** `buttonVariants`, `Tooltip`, `lucide-react`.
- **Histórico:** 2026-11-25 — criado na Fase 5 (Tarefa 12). 2026-12-02 — Dashboard refeito (restyle do MVP): `surface` `pill` no lugar do `outline`; só o ícone, em círculo com tooltip, abaixo de 860px (o mesmo padrão do `NewRequestDialog`); vai na prop `action` do `PageHero`.

## 3. Componentes de domínio — `src/features/<domínio>/components`

*(nenhum ainda)*

### TransitionScope
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/TransitionScope.tsx` (`"use client"`)
- **Propósito:** uma transição compartilhada por tudo o que, numa tela, faz a mesma lista esperar o servidor (filtro, troca de setor, troca de página), sem acoplar o `SectorPicker` e a `Pagination` a Passagens.
- **Como funciona:** `TransitionScope` guarda um `useTransition` e o põe num contexto; `useScopedTransition()` devolve `[isPending, startTransition]` do escopo mais próximo e, fora de qualquer escopo, uma transição local (o hook sempre chama `useTransition`). Só contexto: nenhum elemento e nenhum script, então pode ficar acima de um `Suspense`. O `startTransition` devolvido é estável.
- **Usa:** `useTransition`, `createContext`.
- **Histórico:** 2026-12-01 — criado no fechamento do visual de Passagens (Task 14). Consumidores: `HistoryScope`, `SectorPicker`; a `Pagination` numerada entra na Task 19.

### HistoryScope
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HistoryScope.tsx` (`"use client"`)
- **Propósito:** o retorno imediato dos filtros de Passagens (PA-04): a escolha aparece na hora e a lista e a paginação ficam a .6 até o servidor responder. Pesa mais para quem filtra no celular.
- **Como funciona:** `HistoryScope({ filters, extras, children })` envolve o conteúdo inteiro da tela depois da sessão, dentro de um `TransitionScope`, e guarda `useOptimistic(filters, (_, next) => next)`. `useHistoryScope()` devolve `{ filters, apply, clear, isPending }`: `filters` é o otimista (a URL vence quando o servidor devolve outro valor); `apply(patch)` calcula `next = { ...otimista, ...patch }` (dois toques seguidos somam) e, dentro de **uma** `startTransition`, faz `setOptimistic(next)` e `router.replace(buildHistoryHref(next, extras))` (volta à página 1, preserva o setor); `clear()` é `apply` com 7 dias, sem turno, item nem situação. `HistoryPendingArea` é um `m.div` (`data-slot="history-pending-area"`, `data-pending` quando pendente) com `initial={false}` e `opacity` 1 ↔ `PENDING_OPACITY` (.6) pelo `pendingTransition`; com movimento reduzido a troca é na hora; o aviso `aria-live` "Atualizando histórico" mora ao lado e fica sempre montado. `ClearFiltersButton` é o "Limpar filtros" como botão: `text` (44px, `X` de 14px, `muted-foreground`, hover `foreground`, `PressButton`) na barra e `pill` no vazio (um `PressButton` com `EMPTY_CARD_ACTION_CLASS`, não o `Button size="pill"`). As partes de servidor entram como `children`. "Ver N", o resumo e o contador não escurecem e usam o total do servidor.
- **Usa:** `TransitionScope`, `useOptimistic`, `buildHistoryHref`, `m` do Motion, `PENDING_OPACITY`, `pendingTransition`, `usePrefersReducedMotion`, `PressButton`.
- **Histórico:** 2026-12-01 — criado no fechamento do visual de Passagens (Task 14). 2026-12-01 - Fechamento de Passagens (Task 25): o pill do vazio é PressButton com EMPTY_CARD_ACTION_CLASS, não Button size=pill.

### HandoverSummaryCard
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverSummaryCard.tsx` (server-safe)
- **Propósito:** o cartão do setor do resumo `/passagens/[id]`.
- **Como funciona:** `HandoverSectorCard` na cor do setor (`summary.sectorColor`) com o selo `Badge variant="on-pastel" size="xl"` "Corrigida" (`PencilLine`) à direita do nome quando há correções; embaixo, o turno (Satoshi 700 20), o horário do turno de hoje em Satoshi 900 56 (44 no celular, `tabular-nums`, "HH:mm–HH:mm") e a data (mono 14 em `on-pastel-muted`); depois o `HandoverStatusBlock` da situação (Aguardando, "Confirmada por {nome}", Não confirmada). Sem situação, não escreve o bloco. Sem movimento próprio (a troca de cor é do `SectorColorFade`, spec §4.5).
- **Usa:** `HandoverSectorCard`, `HandoverStatusBlock`, `Badge`, `situationLabel`, `formatDateBR`, tokens `on-pastel*`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 15). Resumo: padding vertical 28px a partir de md, como o protótipo (era 32).

### ZeroedItems
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/ZeroedItems.tsx` (`"use client"`)
- **Propósito:** o acordeão "Demais itens: 0 (N)" do resumo, com os itens zerados e sem observação.
- **Como funciona:** `<details>` nativo (cartão `bg-card`, raio 24) com o rótulo (`summary` de 56px de altura mínima, Satoshi 700 16) e o chevron decorativo, que gira 180° pelo `chevronMotion` (`m.span`, `initial={false}`: nada anima na carga; movimento reduzido troca na hora). O estado `open` vem do evento `toggle`. A lista (`muted-foreground`, nomes que quebram linha) fica no DOM recolhida. Com `count` 0 não escreve nada.
- **Usa:** `chevronMotion`, `usePrefersReducedMotion`, `motion/react-m`, `ChevronDown`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 15); substitui o `<details>` solto do `HandoverDetail`. Itens do acordeão aberto com leading-[normal], como o protótipo. 2026-12-01: Foco do resumo por contorno sólido de 2px por dentro do cartão, sem ring

### HandoverDetailSkeleton
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverDetailSkeleton.tsx` (server-safe)
- **Propósito:** o esqueleto de `/passagens/[id]` enquanto o resumo carrega (o `fallback` do `Suspense` da rota).
- **Como funciona:** a mesma grade do `RailLayout` (`railBelow="stack"`): o hero (voltar, título, subtítulo), a coluna principal com quatro `Skeleton` de raio 32 (cartão do setor 329, próximo turno 182, solicitações 200, itens 150, alturas do protótipo a 1440) e o rail com um de raio 28. Sem texto e sem seletor de setor.
- **Usa:** `RailLayout`, `Skeleton`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 15); antes o esqueleto era uma pilha de blocos dentro do `page.tsx`.

### DeliveryTimeline
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/DeliveryTimeline.tsx` (server-safe)
- **Propósito:** os dois passos do rail "Entrega" do resumo: quem entregou e o recebimento.
- **Como funciona:** `<ol>` de dois `TimelineStep`, cada um com o rótulo mono 11 em caixa alta ("Entregue", "Recebimento") e o texto em 15px (`break-words`): "Entregue por {nome} em {dd/mm/aaaa} às {HH:mm}." (avatar de 40 inclinado −4°) e "Recebido por {nome} em … às …." (avatar de 40 a +3°) com a observação do recebimento num bloco `bg-accent` de raio 16 ("Observação do recebimento: …"). Sem recebimento: `DashedTile` de 40 (raio 14) com `Clock` e "Aguardando recebimento." em `muted-foreground`; a observação só aparece com recebimento. `TimelinePerson = { name, avatarSrc }`: sem `avatarSrc` (id nulo) o marcador é um tile neutro `bg-accent`, nunca um avatar vazio; sem pessoa no recebimento, "Recebido por —". Hora de São Paulo (`formatDateAtTimeBR`). Sem movimento próprio (spec §4.5).
- **Usa:** `TimelineStep`, `UserAvatar` (40), `DashedTile`, `formatDateAtTimeBR`, tokens `accent`, `muted-foreground`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 16); substitui a lista feita à mão dentro do `HandoverDetail`. Texto do passo sem o pt-0.5 duplicado (o TimelineStep já dá 2px): o rail ficou 4px mais curto.

### Configurar perfil e avatar por partes — `src/components/profile/*`, `src/lib/avatar*.ts` e o grupo `(foco)` (PR A, 2026-12-03)

O primeiro acesso (`/perfil/configurar`) é o formulário `ProfileSetup` (nome e avatar). Depois dele só o avatar muda, na Conta, num diálogo (`AvatarEditorDialog`, aberto pelo `ProfileCard`): o editor do Configurar perfil e o diálogo compartilham o seletor (`AvatarPicker`), a pílula de estado (`AvatarStatusChip`), o tile da prévia (`AvatarTile`) e o foco da troca entre sem avatar e com avatar (`useAvatarSwapFocus`), extraídos do `AvatarEditor` sem mudar o desenho dele. O avatar não é mais sorteado pelo id: a pessoa o monta de partes, e a combinação (rosto + fundo) é única (`architecture.md §10`, PA-D1 a PA-D7).

### avatarParts
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/lib/avatarParts.ts` (puro: sem `server-only`, sem DiceBear; o servidor, o editor e o seed visual o importam)
- **Propósito:** o catálogo e as regras do avatar montado: o que a pessoa pode escolher e quando duas combinações são a mesma.
- **Como funciona:** `AVATAR_PARTS` são as oito partes do rosto (`hair`, `eyes`, `brows`, `nose`, `lips`, `beard`, `glasses`, `body`; barba e óculos aceitam `0` = nenhum) com o rótulo em português e a quantidade de variantes; `AVATAR_BG_PALETTE` são os 16 fundos (hex minúsculo, sem `#`). `AvatarCombo` é o rosto mais o fundo. `faceKey(rosto)` gera a chave canônica `11-03-08-02-20-00-00-06` (dois dígitos por parte, `00` = nenhuma): é o que o banco guarda em `avatar_face`, junto de `avatar_bg`, sob o índice único. `parseFaceKey`, `comboFromStored(face, bg)` (devolve `null` para valor fora do catálogo, sem lançar) e `isValidCombo` leem; `isTaken(combo, outras)` diz se a combinação é de outra pessoa; `blockedBackgrounds(rosto, outras)` lista os fundos que o rosto atual não pode usar; `randomCombo(rng, outras)` sorteia uma combinação livre e `startingCombo(rng, outras)` devolve a sugerida do "Criar avatar" (cabelo 11, olhos 3, sobrancelhas 8, nariz 2, boca 20, sem barba nem óculos, roupa 6, fundo `ffd5dc`) ou, se ela for de alguém, uma sorteada. O gerador é injetado (`rng`), então o teste e o seed visual usam um semeado.
- **Usa:** nada de terceiros.
- **Histórico:** 2026-12-03 — criado no PR A (Configurar perfil); o catálogo usa 30 das 63 variantes de cabelo do `notionists` (P157).

### avatarRender
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/lib/avatarRender.ts` (sem `server-only`: roda no servidor e no navegador)
- **Propósito:** desenhar uma combinação como SVG, com o mesmo código na rota do avatar e no editor.
- **Como funciona:** `avatarSvgFromCombo(combo)` monta o `Avatar` do DiceBear `notionists` com todas as partes escolhidas e as probabilidades fixas (sem sorteio; semente constante só para estabilizar os ids do SVG; gesto e ícone da roupa desligados; barba e óculos só com probabilidade 100 e a variante escolhida). Cache de até 600 SVGs, o mais antigo sai primeiro. `avatarDataUriFromCombo(combo)` é o mesmo SVG em data URI, para o `<img>` do editor. **No client só entra por `import("@/lib/avatarRender")`** (`useAvatarRenderer`): o JSON do estilo é grande e vai num pedaço à parte, nunca no pacote inicial.
- **Usa:** `@dicebear/core`, `@dicebear/styles/notionists.json`, `avatarParts`.
- **Histórico:** 2026-12-03 — criado no PR A. A arte fixa dos vazios e o SVG de iniciais ficam em `src/lib/avatar.ts` (`server-only`).

### FocusLayout (grupo `(foco)`)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/app/(foco)/layout.tsx` (servidor, sem sessão)
- **Propósito:** o casco das telas de foco, fora do shell: sem sidebar, para a pessoa que ainda não concluiu o primeiro acesso não ter para onde fugir. Hoje só a Configurar perfil.
- **Como funciona:** `div` `flex h-svh flex-col bg-background` com o `PublicHeader` (a marca e o tema) de altura fixa e UM `<main>` `min-h-0 flex-1 overflow-y-auto`: o rodapé fixo da tela é `sticky bottom-0` dentro dele e a prévia `sticky top-0`, por isso nenhum ancestral entre o `<main>` e a tela pode ter `overflow`. Sem sessão aqui: cada página chama `requireUser` (o `appPagesAuth.test.ts` varre `(foco)` como varre `(app)`). Fica fora do slot `@detalhe` (o espelho de §14 vale só para `(app)`). Monta o `VisualTweaksGate` depois do `<main>`, dentro de `<Suspense fallback={null}>`, como o layout de `(app)`: o painel de Tweaks do app visual aparece também nesta tela (P159), e fora do ambiente visual o portão devolve `null` sem ler a sessão. `layout.test.tsx` prova o portão fora do `<main>` e a página saindo mesmo com o portão suspenso.
- **Usa:** `PublicHeader`, `VisualTweaksGate`.
- **Histórico:** 2026-12-03 — criado no PR A. A página `perfil/configurar/page.tsx` leva o eyebrow "PRIMEIRO ACESSO", o `h1` "Olá, {nome}." (Satoshi 900, a fórmula do `PageHero`) e o lead estáticos, e o formulário dentro de `<Suspense>`; quem já concluiu o perfil vai ao Início (`redirect("/")`), e a página usa `requireUser({ allowIncompleteProfile: true })` (sem a opção o portão a redirecionaria para si mesma, em laço).

### ProfileSetup
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/ProfileSetup.tsx` (`"use client"`)
- **Propósito:** o formulário do primeiro acesso: nome e avatar. É a única casca (a Conta edita só o avatar, no `AvatarEditorDialog`).
- **Como funciona:** props `{ data: ProfileFormData }` (os dados vêm de `loadProfileFormData`, server-only). O rascunho (nome e `AvatarCombo | null`) mora aqui e alimenta a prévia e o editor. Cartão "Seus dados": `AuthField` do nome (máximo de `PROFILE_NAME_MAX_LENGTH`, erro por campo), e-mail e papel só de leitura (`ReadOnlyField`; papel "Operador · {setor}" ou "Administrador") e a nota que diz por que não mudam e a quem pedir (a do primeiro administrador diz isso). Grade de 340px (a `ProfilePreview`) e a coluna dos dois cartões a partir de 980px, uma coluna abaixo; rodapé `sticky bottom-0` com a nota ("Dá para mudar o avatar depois, em Conta." ou "Sem avatar, a equipe vê suas iniciais. Dá para criar depois, em Conta.": só o avatar se edita depois, o nome não) e o botão "Entrar no Closery". Salvar chama `saveProfileAction({ name, avatar })` dentro de `startTransition`; no primeiro acesso a action termina em `redirect("/")`, por isso o `catch` devolve o erro ao Next (`unstable_rethrow`). Se a action devolve `ok` (o perfil já tinha sido concluído em outra aba, então não houve redirect), a tela vai ao Início com `router.replace("/")`. Erro do nome vai no campo; `AVATAR_TAKEN` e `AVATAR_RACE` põem a combinação recusada (`refusedCombo`) na lista de "em uso" da sessão e a mensagem no rodapé; combinação já em uso é conferida antes de enviar (`isTaken`).
- **Usa:** `AvatarEditor`, `ProfilePreview`, `useAvatarRenderer`, `refusedCombo`, `AuthField`, `AuthButton`, `AuthFieldError`, `Card` (`panel`), `saveProfileAction`, `profileNameSchema`.
- **Histórico:** 2026-12-03 — criado no PR A. O esqueleto da página é o `ProfileSetupSkeleton` (a mesma grade e o rodapé, para a página não pular quando a sessão e a lista de combinações chegam). Ganchos de teste sem texto: `data-slot="profile-note"` (a nota do rodapé), `profile-lock-note` e `readonly-field` com `data-field="email" | "role"`. 2026-12-03 — Conta (avatar em diálogo): o `mode="edit"` (o cartão "Editar perfil" da Conta, "Salvar alterações" e o toast) sai, com os testes dele; a nota do rodapé deixa de prometer "mudar tudo isso" (só o avatar muda depois) e a recusa do servidor passa pelo `refusedCombo`, o mesmo do diálogo da Conta.

### AvatarEditor
- **Status:** ✏️ estendido (2026-12-03)
- **Local:** `src/components/profile/AvatarEditor.tsx` (`"use client"`)
- **Propósito:** o cartão "Avatar" do Configurar perfil: montar o avatar escolhendo uma parte de cada vez, sem deixar a pessoa repetir a combinação de outra.
- **Como funciona:** controlado: props `{ draft: AvatarCombo | null, onChange, taken: StoredAvatar[], teamHasAvatars, renderer }`; aqui ficam só o cabeçalho e o convite, e o resto são as peças compartilhadas. Sem avatar (`draft === null`): o selo "OPCIONAL" e o bloco de borda tracejada com o texto e o botão "Criar avatar" (`startingCombo`). Com rascunho: o `AvatarStatusChip` ("Combinação disponível" ou "Rosto em uso: troque o fundo"), os botões "Aleatório" (`randomCombo`) e "Remover" e o `AvatarPicker` (as abas e a grade). **Foco:** "Criar avatar" troca o convite pelas abas e "Remover" faz o caminho inverso, e o botão apertado desmonta; o `useAvatarSwapFocus` leva o foco à aba "Cabelo" depois de criar e ao botão "Criar avatar" depois de remover, sem animar.
- **Usa:** `Card` (`panel`), `Button` (`accent`, `ghost`, `pill-sm`), `AvatarPicker`, `AvatarStatusChip`, `useAvatarSwapFocus`, `useAvatarRenderer`, `avatarParts`; tokens `accent`.
- **Histórico:** 2026-12-03 — criado no PR A. Teclado: Tab entra no grupo e cada grupo é uma parada só (tabindex itinerante); a navegação mora em `roving.ts` (sem DOM, com teste). Ganchos de teste sem texto: `data-slot="avatar-editor"`, `avatar-empty-hint`, `avatar-hint` e `avatar-tile-taken` (o selo de "em uso" do tile), `data-state="available" | "taken"` no selo `role="status"` e `data-attention` na aba Fundo quando a combinação do rascunho está em uso. 2026-12-03 — Conta (avatar em diálogo): o seletor, a pílula de estado e o foco da troca saem para o `AvatarPicker`, o `AvatarStatusChip` e o `useAvatarSwapFocus`, que o diálogo da Conta também usa; o desenho e o comportamento do editor não mudam (os testes dele passam como estavam).

### AvatarPicker
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/AvatarPicker.tsx` (`"use client"`)
- **Propósito:** o seletor do avatar, comum ao cartão "Avatar" do Configurar perfil e ao diálogo da Conta: as abas das partes e a grade de opções de cada uma.
- **Como funciona:** controlado: props `{ draft: AvatarCombo (nunca vazio), onChange, taken, renderer, layout?: "card" | "dialog", autoFocusTab? }`; só a aba aberta e a navegação por teclado moram nele. `role="tablist"` com as oito partes e "Fundo" (setas, Home e End; no celular rolam na horizontal; a do Fundo ganha a bolinha `danger-foreground` e o texto oculto ", precisa de atenção" quando o rascunho está em uso, com `data-attention`), `role="tabpanel"` e a grade `role="radiogroup"` com um `role="radio"` por tile (o avatar inteiro com aquela variante no lugar da atual; barba e óculos têm "Sem"; selecionado: anel `foreground` e o check; a cor de fundo cuja combinação é de outra pessoa fica bloqueada: cadeado, o selo "EM USO", `aria-disabled`, e o foco por seta a pula, `rovingTarget`). Tabindex itinerante: só a aba aberta e a opção marcada entram na ordem de Tab. A dica da aba vem de `avatarHint`. Enquanto o DiceBear não chega os tiles do rosto são `Skeleton`; se o pedaço não baixa, `role="alert"` pede para recarregar. `layout` só muda a casca: `card` (tiles `bg-background`, sobre o cartão) ou `dialog` (tiles `bg-card`, sobre o fundo da página; grade `minmax(92px, 1fr)`, `minmax(82px, 1fr)` no celular; no desktop a grade rola sozinha e no celular as abas ficam `sticky`). `autoFocusTab` leva o foco à primeira aba ao montar (o botão "Criar avatar" que trouxe o seletor para a tela saiu dela).
- **Usa:** `Skeleton`, `avatarOptions`, `rovingTarget`, `avatarParts`, `lucide-react` (`Check`, `Lock`, `CircleAlert`); tokens `primary`, `card`, `background`, `accent`, `danger-foreground`, `ring`.
- **Histórico:** 2026-12-03 — extraído do `AvatarEditor` na Conta (avatar em diálogo), sem mudar o desenho do cartão (`layout="card"` é o de antes). Ganchos de teste sem texto: `data-slot="avatar-picker"` com `data-layout`, `avatar-hint` e `avatar-tile-taken`.

### AvatarTile
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/AvatarTile.tsx` (sem estado)
- **Propósito:** o tile do avatar de uma prévia, no Configurar perfil (`ProfilePreview`) e no diálogo da Conta.
- **Como funciona:** props `{ src: string | null, loading, initials, alt?, className?, innerClassName?, initialsClassName? }`. Moldura `bg-frame` inclinada −4° (geometria, por `style`) com `shadow-toast`; dentro, a imagem do avatar (`alt` "Seu avatar" por padrão), o `Skeleton` escondido do leitor de tela enquanto o desenho carrega (`loading`) ou as iniciais da pessoa quando não há avatar. A moldura (tamanho, raio, padding), o raio de dentro e o tamanho das iniciais vêm de quem usa. Não reusa o `UserAvatar`: este só desenha a imagem da rota e o tile também mostra as iniciais e tem a moldura ampliada.
- **Usa:** `Skeleton`; tokens `frame`, `accent`, `shadow-toast`.
- **Histórico:** 2026-12-03 — extraído do `ProfilePreview` na Conta (avatar em diálogo), sem mudar o desenho dele. Gancho de teste: `data-slot="avatar-tile"`.

### AvatarStatusChip
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/AvatarStatusChip.tsx` (sem estado)
- **Propósito:** a pílula de estado do avatar em montagem: o cartão do Configurar perfil e a prévia do diálogo da Conta.
- **Como funciona:** props `{ state: "available" | "taken" | "current", className? }`. `<output>` (`role="status"`) de 30px com `data-state`, o ícone (check ou `Lock`) e o texto, nunca só a cor: "Combinação disponível" (`bg-success`), "Rosto em uso: troque o fundo" (`bg-danger`) e, só no diálogo (que parte de um avatar salvo), "Seu avatar atual" (`bg-card`, `text-muted-foreground`: neutro, para se separar do fundo da página).
- **Usa:** `lucide-react` (`Check`, `Lock`); tokens `success`, `danger`, `card`, `muted-foreground`.
- **Histórico:** 2026-12-03 — extraído do `AvatarEditor` na Conta (avatar em diálogo); o handoff da Conta também prevê "Avatar em uso: troque o fundo" (variante de texto, não implementada: P172).

### useAvatarSwapFocus
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/useAvatarSwapFocus.ts` (`"use client"`)
- **Propósito:** para onde o foco vai quando o editor troca "sem avatar" por "com avatar" e de volta.
- **Como funciona:** `useAvatarSwapFocus(empty)` devolve `{ createRef, focusTabOnMount, created(), removed() }`. Criar troca o convite pelo seletor e Remover faz o caminho inverso, e o botão apertado desmonta (o foco cairia no `<body>`; num diálogo, fora dele). `created()` liga `focusTabOnMount` (o `AvatarPicker` o lê ao montar como `autoFocusTab`: só vale para o seletor que nasce depois de um Criar, nunca para o que já abriu com avatar); `removed()` deixa marcado que o foco vai ao botão "Criar avatar" (`createRef`) assim que o convite volta à tela. Escolher uma opção não passa por aqui.
- **Usa:** `react` (`useRef`, `useState`, `useEffect`).
- **Histórico:** 2026-12-03 — extraído do `AvatarEditor` na Conta (avatar em diálogo).

### AvatarEditorDialog
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/account/AvatarEditorDialog.tsx` e `AvatarEditorContent.tsx` (`"use client"`)
- **Propósito:** editar (ou criar, ou remover) o avatar da própria pessoa na Conta, num diálogo, como no handoff da Conta.
- **Como funciona:** `AvatarEditorDialog` (props `{ open, onOpenChange, finalFocus, name, saved: AvatarCombo | null, taken }`) é o `Dialog` global na variante `size="lg"` (960 por 680 no desktop, tela cheia no celular), controlado por quem o abre (o `ProfileCard`), com `showCloseButton={false}` (o X mora no cabeçalho do conteúdo). Guarda o que sobrevive a uma abertura: a lista do que o servidor recusou nesta sessão (reabrir não oferece de novo a cor que acabou de ser tomada) e o salvamento em curso, que trava o fechar (Esc, X, Cancelar e clique fora; sem isso o Esc no meio perderia a resposta). O foco entra na aba aberta do seletor (`initialFocus`: o X vem primeiro na ordem e abriria o tooltip logo na entrada) e volta ao botão que abriu (`finalFocus`). `AvatarEditorContent` desmonta ao fechar: o rascunho nasce do avatar salvo (ou de uma sugestão, `startingCombo`, sem avatar), e Cancelar, Esc, o X e o clique fora o descartam. Cabeçalho com o título ("Editar avatar" ou "Criar avatar", Satoshi 900 de 30, 26 no celular) e o `DialogCloseButton` (`surface`, `icon-pill`). Corpo: no desktop `300px` de prévia e o seletor à direita (`border-l`); no celular a prévia vira uma linha (avatar de 112px) e a página rola. A prévia é o `AvatarTile` (220px, 170 se a janela tem menos de 760 de altura), o `AvatarStatusChip` ("Seu avatar atual" quando é o salvo, "Combinação disponível", "Rosto em uso: troque o fundo"; sem avatar, o selo "Sem avatar"), "Aleatório", "Desfazer" (só com o rascunho diferente do salvo) e "Remover" (só quem tem avatar salvo: extensão do handoff, que não o desenha; o botão vira o convite "Criar avatar" dentro do diálogo) e a nota. O seletor é o `AvatarPicker` em `layout="dialog"`. Rodapé: o erro de salvar à esquerda (`AuthFieldError`, `role="alert"`) e "Cancelar" e "Salvar avatar" à direita; "Salvar avatar" fica `aria-disabled` (opacidade .4) se o rascunho é igual ao salvo ou a combinação é de outra pessoa, e vira "Salvando…" enquanto grava. Salvar chama `saveAvatarAction({ avatar })` dentro de `startTransition` (o `catch` devolve o redirect do portão ao Next, `unstable_rethrow`); em sucesso fecha e avisa com o toast "Avatar criado.", "Avatar atualizado." ou "Avatar removido."; a recusa do servidor (`AVATAR_TAKEN`, `AVATAR_RACE`) bloqueia a cor (`refusedCombo`) e a mensagem fica dentro do diálogo.
- **Usa:** `Dialog` (`size="lg"`), `DialogCloseButton`, `DialogClose`, `AvatarPicker`, `AvatarStatusChip`, `AvatarTile`, `useAvatarSwapFocus`, `useAvatarRenderer`, `refusedCombo`, `AuthFieldError`, `Button` (`surface`, `pill-sm`, `pill-dialog`), `saveAvatarAction`, `sonner`.
- **Histórico:** 2026-12-03 — criado na Conta (avatar em diálogo): troca o cartão "Editar perfil" (o `ProfileSetup` em `mode="edit"`). Ganchos de teste sem texto: `data-slot="avatar-dialog-empty"` (o convite de criar do diálogo) e os do `AvatarPicker`.

### NoAvatarNotice
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/account/NoAvatarNotice.tsx` (servidor, sem estado)
- **Propósito:** o aviso da Conta para quem ainda não tem avatar.
- **Como funciona:** bloco `bg-warning` / `text-warning-foreground` de raio 24 (`rounded-3xl`), padding `16px 20px`, com o ícone `User` de 18px e "Você ainda não tem avatar. Ele aparece nas passagens, solicitações e comentários, para a equipe reconhecer você.". `role="note"`: é informação, não erro (sem `role="alert"`), e sem botão (o caminho é o "Criar avatar" do cartão de cima). A página o põe entre o topo (`ProfileCard` + `SessionCard`) e as passkeys só quando `profile.avatar === null`.
- **Usa:** `lucide-react` (`User`); tokens `warning`, `warning-foreground`.
- **Histórico:** 2026-12-03 — criado na Conta (avatar em diálogo), do handoff da Conta.

### ProfilePreview
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/ProfilePreview.tsx` (sem estado)
- **Propósito:** o que a equipe vai ver, ao lado do formulário, em tempo real.
- **Como funciona:** props `{ name, fallbackName, email, role, sector, avatarSrc, avatarLoading }`. `<section aria-label="Prévia do perfil">` `bg-card` de raio 34: o avatar numa moldura `bg-frame` inclinada −4° (`shadow-toast`; 188px, e 104px abaixo de 980), o nome (Satoshi 900; "Seu nome" na tinta `text-muted-foreground` enquanto o campo está vazio, não por opacidade: 45% sobre o cartão dava 2,8:1 no claro), o e-mail, os chips mono do papel (ADMIN ou OPERADOR) e do setor (bolinha na cor do setor) e "Assim a equipe vê você.". Sem avatar mostra as iniciais (de `fallbackName` se o rascunho está vazio); com avatar que ainda desenha, o `Skeleton` do projeto (`data-slot="skeleton"`, parado com `motion-reduce`). O chip do papel leva `data-slot="profile-role-chip"`. A partir de 980px é `sticky top-0` em coluna; abaixo, uma linha no topo.
- **Usa:** `AvatarTile`, `SECTOR_COLOR_BG`, `initialsOf`, tokens `card`, `frame`, `accent`.
- **Histórico:** 2026-12-03 — criado no PR A. Não reusa o `UserAvatar`: o tile também mostra as iniciais e tem a moldura ampliada. 2026-12-03 — Conta (avatar em diálogo): a moldura, a imagem, o esqueleto e as iniciais saem para o `AvatarTile` (o diálogo da Conta usa o mesmo), sem mudar o desenho.

### Auxiliares do editor de avatar (`avatarOptions`, `roving`, `useAvatarRenderer`)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/profile/avatarOptions.ts`, `roving.ts` (puros, com teste) e `useAvatarRenderer.ts` (`"use client"`)
- **Propósito:** a parte do editor que não é desenho: as escolhas de cada aba, a navegação por teclado e o carregamento do DiceBear.
- **Como funciona:** `AVATAR_TABS` (as oito partes e "Fundo", na ordem do catálogo), `avatarOptions(aba, rascunho, outras)` devolve as escolhas (`id`, `combo`, `checked`, `taken` só no fundo, `none`, `label` para o leitor de tela: "Cabelo 3", "Barba sem", "Fundo cor 4, em uso por outra pessoa") e `avatarHint(aba, bloqueadas)` a dica. `rovingTarget(tecla, atual, desabilitados, eixo)` devolve o índice que recebe o foco (pula o desabilitado, dá a volta nas pontas, Home e End nas pontas; nas abas só valem esquerda e direita). `useAvatarRenderer()` devolve `{ status: "loading" | "ready" | "error" }`: o `import()` dinâmico de `avatarRender` roda num efeito, depois da hidratação, e a promessa fica no módulo (o editor da Conta e a tela de primeiro acesso não baixam o pedaço duas vezes); se a rede cai a próxima tentativa recomeça.
- **Usa:** `avatarParts`, `avatarRender` (por `import()`).
- **Histórico:** 2026-12-03 — criado no PR A. 2026-12-03 — Conta (avatar em diálogo): `refusedCombo(falha, enviada)` em `avatarOptions.ts`: devolve a combinação que o servidor recusou por já ser de outra pessoa (`AVATAR_TAKEN` ou `AVATAR_RACE`), ou `null` para qualquer outra falha ou sem avatar enviado; o Configurar perfil e o diálogo da Conta a põem na lista de "em uso" da sessão. `avatarParts.ts` ganhou `sameAvatar(a, b)` (as oito partes e o fundo; `null` só é igual a `null`): é o que diz se o rascunho do diálogo mudou.

### Configuração da operação (o Onboarding) — `src/components/onboarding/*` (PR B, 2026-12-03)

A tela `/configuracao` leva o primeiro administrador do zero até a operação cadastrada: seis etapas (Setores, Turnos, Itens, Destinos, Revisão e Convites), a etapa inicial derivada dos dados e as regras de pendência iguais na tela e no servidor (`src/features/onboarding/validation.ts`; `architecture.md §10`, a entrada de 2026-12-03, PB-D1 a PB-D8). Nada daqui é rascunho no cliente: cada ação grava no servidor e a tela relê (`useSetupRunner`). Os textos das etapas moram em `stepCopy.ts` (um lugar só; o prazo do link do convite sai de `INVITE_TTL_MS`, nunca escrito à mão). O que a revisão do PR corrigiu (2026-12-03): a Revisão não "salva" (o rótulo é "Confirmar e continuar"; P168), o Concluir avisa dos convites sem link copiado, o "Sair" também existe no celular, o foco não cai no `body` depois de excluir ou copiar, o "Continuar" na fila não avança por cima de uma ação que falhou e o stepper não lê uma etapa já visitada como "Não iniciada". A seção termina no orquestrador (`OnboardingScreen`), no esqueleto e no layout do grupo de rotas `(configuracao)`.

### OnboardingStepper
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/OnboardingStepper.tsx` (`"use client"`) e `stepperModel.ts` (puro, com teste)
- **Propósito:** o stepper vertical da Configuração: onde a pessoa está, o que já fez e o que falta, sem deixá-la pular pendência.
- **Como funciona:** props `{ items: StepperItem[]; onGo(step); className? }`. `<nav aria-label="Etapas da configuração">` com um `<ol>` de seis etapas, cada uma um botão `min-h-11` com o marcador de 36px (número, check ou "!"), o rótulo em `font-heading` 16/700 e o texto de baixo 13,5px (a descrição da etapa atual, a contagem da concluída — "3 setores" — ou a mensagem da pendência em `danger-foreground`). As que já dá para alcançar levam à etapa; as outras ficam `aria-disabled` e fora da ordem de Tab (`tabIndex={-1}`); a atual leva `aria-current="step"`; o estado também vem em texto oculto (`sr-only`: "Etapa atual", "Concluída", "Com pendência", "Não iniciada", e "Já visitada" para a etapa já alcançada que a pessoa ainda não concluiu, que é alcançável e por isso nunca é lida como "Não iniciada"). Marcador por estado: `current` e `done` em `primary`, `pending` em `danger`/`danger-foreground`, `idle` em `accent`/`muted-foreground`; a etapa atual leva o anel duplo (o do cartão e o da tinta, `outline-danger-foreground` se tem pendência). O anel (`stepperRingTransition`) e o preenchimento da linha entre as etapas (`stepperLineTransition(index)`) são do Motion (`m`), sempre com `initial={false}` (nada anima na carga) e com o ramo de movimento reduzido (trocam na hora). `buildStepper({ current, furthest, pendings, tried, counts })` monta os itens: a pendência só aparece depois de a pessoa tentar seguir (`tried`) ou chegar na Revisão (`showsPending`), nunca antes; `stepAnnouncement(step)` dá o texto do leitor de tela ("Etapa 2 de 6: Turnos") e `segmentTone(item)` a cor de cada fatia da barra do celular (`ink`, `danger`, `idle`).
- **Usa:** `motion/react-m`, `stepperRingTransition` e `stepperLineTransition` (`src/lib/motion.ts`), `usePrefersReducedMotion`, `lucide-react` (`Check`), tokens `primary`, `danger`, `danger-foreground`, `accent`, `card`, `ring`.
- **Histórico:** 2026-12-03 — criado no PR B (Onboarding). Os dois tokens de movimento entram em `motion.ts` com teste em `motion.test.ts`. O modelo (`stepperModel.test.ts`) cobre a etapa atual com e sem pendência, a pendência que só aparece depois de tentar, as etapas alcançáveis e a linha preenchida.

### StepSectors
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/StepSectors.tsx` (`"use client"`)
- **Propósito:** etapa 1 da Configuração: cadastrar os setores (nome e cor).
- **Como funciona:** props `{ sectors, suggestedColor, run, onEdit, onDelete }`. Um `Card` `panel` com o formulário "Novo setor" (`LabeledInput` do nome e o `SectorColorChoice` do cadastro; a cor nasce na **sugerida**, a menos usada, e volta a ela depois de adicionar; o foco volta ao nome) e, embaixo, a grade de cartões (`grid-cols-1`, `md:grid-cols-2`, `min-[1440px]:grid-cols-3`): cada cartão é um `Card` `panel` com o bloco na cor do setor (raio 22, o nome em `font-heading` 28/900, o chip mono com o nome da cor), a contagem ("3 turnos · 5 itens" ou "Turnos e itens nas próximas etapas") e os `RowIconButton` Editar e Excluir. Sem setor: `SetupEmpty` com `EMPTY_SECTORS`. Nome vazio vira "Informe o nome do setor." no campo (`REQUIRED_MESSAGES`), sem ir ao servidor; erro do servidor (nome em uso) vai ao campo e o foco volta a ele. O formulário leva `data-slot="setup-add-form"`: é por ele que a tela acha o campo "Nome" para devolver o foco depois de excluir um setor.
- **Usa:** `Card` (`panel`), `Button`, `LabeledInput`, `SectorColorChoice` (`src/components/admin/sectors`), `RowIconButton`, `SetupEmpty`, `createSectorAction`, `suggestSectorColor`, `SECTOR_COLOR_BG`, tokens `on-pastel`, `on-pastel-secondary`.
- **Histórico:** 2026-12-03 — criado no PR B.

### StepShifts
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/StepShifts.tsx` (`"use client"`)
- **Propósito:** etapa 2: os turnos de cada setor, com a linha do dia para ver os horários de uma vez.
- **Como funciona:** props `{ sectors, shifts, truncated, selectedId, onSelectSector, run, onEdit, onDelete }`. `SectorTabs` (uma aba por setor, com o contador de turnos) e, no painel do setor escolhido, um `Card` `panel` com: o formulário "Novo turno em {setor}" (nome, início e fim em `type="time"` mono e "Adicionar"; **nasce preenchido**: "Turno N" sem repetir nome, início onde o último termina — 06:00 sem nenhum — e 8 h de duração, e depois de adicionar volta a nascer assim já contando o turno novo); o aviso de sobreposição ("Sobrepõe Turno 1 (06:00–14:00). Dá para salvar assim mesmo.", `<output>` em `warning-foreground`, que **não bloqueia**); a `DayLine` (trilho de 44px, raio 14, de 00h a 24h com uma barra por turno na cor do setor e dois segmentos se passa da meia-noite; o nome só vai na maior barra, e só com 150 min ou mais; régua 00h/06h/12h/18h/24h; é desenho de apoio, `aria-hidden`: a lista tem os mesmos dados em texto); e a lista (a barra de 6×38 na cor do setor, o nome, "06:00–14:00 · 8 h" em mono `tabular-nums`, a nota de sobreposição e Editar/Excluir). Setor sem turno: `SetupEmpty` "Nenhum turno em {setor}." com o botão "Copiar os turnos de {outro setor}" (o primeiro outro setor que já tem turnos; sem esse setor, só o texto). Lista cortada no teto: "Mostrando X de Y turnos.". Erros: nome em uso (`NAME_TAKEN`) → "Já existe um turno com este nome em {setor}." no campo; início/fim vazios ou iguais → mensagem sob os horários. A grade do formulário (nome, início, fim e "Adicionar" em uma linha) escolhe pela largura da **área útil** (container query `@min-[700px]/setup`, do `@container/setup` do `OnboardingScreen`), não pela da tela; abaixo disso empilha (P169). Depois de copiar os turnos de outro setor, o foco vai ao campo "Nome do turno" (o botão de copiar some quando os turnos chegam e o foco cairia no `body`); depois de excluir um turno, quem devolve o foco ao campo é o `OnboardingScreen`.
- **Usa:** `SectorTabs`, `Card` (`panel`), `LabeledInput`, `RowIconButton`, `SetupEmpty`, `createShiftAction`, `copyShiftsAction`, `setupRules` (`nextShiftDefaults`, `overlapsOf`, `overlapFormWarning`, `overlapRowNote`, `dayLineBars`, `formatShiftMeta`, `copySourceFor`), `SECTOR_COLOR_BG`, tokens `warning-foreground`, `on-pastel`.
- **Histórico:** 2026-12-03 — criado no PR B. A lógica da linha do dia, do aviso e da sugestão é pura e testada em `setupRules.test.ts`.

### StepItems
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/StepItems.tsx` (`"use client"`)
- **Propósito:** etapa 3: os itens que se contam na passagem de cada setor (nome, tipo e unidade).
- **Como funciona:** props `{ sectors, items, truncated, selectedId, onSelectSector, run, onEdit, onDelete }`. Mesma estrutura de abas e painel da etapa Turnos. Formulário "Novo item em {setor}": nome, `KindField` (Controle ou Estoque, o tipo marcado já traz a ajuda) e `UnitField` (as oito unidades do cadastro; só o modal de editar oferece "Outro…"); **nasce preenchido** com a unidade padrão. Lista: o nome, o chip do tipo (`bg-info` para Controle, `bg-success` para Estoque; o texto diz tudo, a cor é reforço) e a unidade ("Rolo"), com Editar/Excluir. Setor sem item: `SetupEmpty` com "Copiar os itens de {outro setor}". Nome em uso → "Já existe um item com este nome em {setor}." no campo. A grade do formulário escolhe pela largura da área útil (`@min-[780px]/setup`; P169). Depois de copiar os itens de outro setor, o foco vai ao campo "Nome do item" (o botão de copiar some quando os itens chegam).
- **Usa:** `SectorTabs`, `Card` (`panel`), `KindField`, `UnitField`, `LabeledInput`, `RowIconButton`, `SetupEmpty`, `createItemAction`, `copyItemsAction`, `ITEM_KIND_LABELS`, `DEFAULT_UNIT` (`src/features/admin/itemOptions`), tokens `info`, `success`.
- **Histórico:** 2026-12-03 — criado no PR B.

### StepDestinations
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/StepDestinations.tsx` (`"use client"`)
- **Propósito:** etapa 4: os destinos dos pedidos de material, que valem para todos os setores.
- **Como funciona:** props `{ destinations, total, run, onEdit, onDelete }`. Um `Card` `panel` com o formulário "Novo destino" (nome e "Adicionar") e a lista: um tile de 40px (`bg-accent`, raio 12) com o pino `MapPin`, o nome e Editar/Excluir. Vazio: `SetupEmpty` com `EMPTY_DESTINATIONS`. Lista cortada no teto: "Mostrando X de Y destinos.". Nome vazio ou em uso aparece no campo e o foco volta a ele.
- **Usa:** `Card` (`panel`), `Button`, `LabeledInput`, `RowIconButton`, `SetupEmpty`, `createDestinationAction`.
- **Histórico:** 2026-12-03 — criado no PR B.

### StepReview
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/StepReview.tsx` (`"use client"`)
- **Propósito:** etapa 5: conferir tudo antes de seguir para os convites, editando ou excluindo ali mesmo.
- **Como funciona:** props `{ snapshot, pendings, onGoTo, onEdit, onDelete }`. A linha-resumo em mono caixa alta (`data-slot="review-summary"`: setores, turnos, itens e destinos em números); o bloco "Falta pouco para continuar" (`REVIEW_PENDING_TITLE`; `data-slot="review-pending"`, `h2` 20/900, **só quando há pendência**) com a mensagem de cada uma e um botão "Ir para {etapa}" (`onGoTo`; translúcido, mais discreto que o resto da tela: P169); um cartão por setor (`role="group"`, `aria-label="Setor {nome}"`: cabeçalho colorido com o nome em 26/900, o chip mono da cor e o Editar/Excluir do setor em `RowIconButton` `on-pastel`; embaixo, em duas colunas a partir de `md`, as seções "Turnos de {setor}" e "Itens de {setor}" com linhas compactas cujas ações são `RowIconButton` `ghost`) e o cartão "Destinos" (as mesmas ações `ghost`). Cada ação grava no servidor na hora e a tela relê; nada precisa de "Salvar". O "Confirmar e continuar" (`REVIEW_CONFIRM_LABEL`; no handoff era "Confirmar e salvar": P168) fica no rodapé da tela (orquestrador): revalida e, sem pendência, segue para Convites; **não grava nada** (a Revisão não salva: cada ação já gravou), então não mostra toast de "salvo". Sem formulário na etapa, o foco depois de excluir vai ao título.
- **Usa:** `Card`, `Button`, `RowIconButton`, `ITEM_KIND_LABELS`, `SETUP_STEP_LABELS`, `setupRules` (`formatShiftMeta`, `formatUnit`, `overlapRowNote`, `overlapsOf`, `shiftsOf`), `SECTOR_COLOR_BG`, `EntryTarget` (de `SetupDialogs`).
- **Histórico:** 2026-12-03 — criado no PR B.

### SetupDialogs (SetupConfirmDialog e EditDialog)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/SetupDialogs.tsx` (`"use client"`)
- **Propósito:** os dois modais da Configuração: confirmar uma ação sem volta fácil (excluir, cancelar convite, concluir) e editar um registro.
- **Como funciona:** `SetupConfirmDialog` (`{ open, onOpenChange, title, description, confirmLabel, tone: "danger" | "primary", onConfirm, finalFocus? }`; `finalFocus` devolve o elemento que recebe o foco quando o modal termina de fechar, ou `null` para o padrão, o botão que o abriu) é um `alertdialog` sobre o `Dialog` global (centralizado, 480px; no celular vira folha presa embaixo) com "Voltar" (`accent`) e o botão da ação (`danger-solid` ou `default`, `pill-dialog`). `onConfirm` devolve `null` (deu certo: fecha) ou a mensagem de erro, que aparece **dentro do modal**, que fica aberto; enquanto roda, não fecha (nem por Esc nem por clique fora), e um redirect do Next (o "Concluir") sobe sem ser engolido. `EditDialog` (`{ open, target: EntryTarget | null, onClose, run, shifts }`; o `open` é separado do alvo para o conteúdo continuar visível na animação de saída) edita setor, turno, item ou destino com os mesmos campos do formulário de adicionar, empilhados e com o erro em cada campo; "Salvar alterações" fecha ao dar certo; turno e item mostram a bolinha e o nome do setor sob o título; o turno em edição avisa a sobreposição com os irmãos (sem bloquear). `EntryTarget` é a união `sector | shift | item | destination` (turno e item com o setor) que a Revisão e as etapas usam para abrir o modal e a exclusão. O conteúdo do modal que fecha continua visível durante a saída (`useLastValue`).
- **Usa:** `Dialog` (`src/components/ui/dialog`), `FieldError`, `Button`, `SectorColorChoice`, `KindField`, `UnitField`, `LabeledInput`, `SectorDot`, `update*Action` (`src/features/onboarding/actions`).
- **Histórico:** 2026-12-03 — criado no PR B.

### StepInvites
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/StepInvites.tsx` (`"use client"`)
- **Propósito:** etapa 6: com a operação já salva, criar um convite por pessoa e guardar o link para copiar ou compartilhar. Não bloqueia nada: a pessoa pode concluir sem convidar.
- **Como funciona:** props `{ sectors, invites, total, links, onLinkCreated, onLinkCopied, onCancel, run }`. Um `Card` `panel` "Novo convite" com o nome (`LabeledInput`, `placeholder="Ex.: Carla"`), o `RoleSectorFields` da Equipe (papel no `Segmented`, **Operador** de início; o setor só aparece para operador e o primeiro setor já vem escolhido; sem setor, "Cadastre um setor antes de convidar um operador.") e "Criar convite"; embaixo, a nota `INVITE_NOTE` (cada link vale 7 dias e funciona uma vez; `INVITE_DAYS` sai de `INVITE_TTL_MS` em `src/features/invites/inviteState`, e `stepCopy.test.ts` compara os dois). Nome vazio vira "Informe o nome de quem você está convidando." no campo, sem ir ao servidor. A lista "Convites criados" (com o total em mono) traz uma linha por convite (`data-slot="invite-row"`, `bg-card`, raio 24): o tile de 44px com a inicial (na cor do setor; `accent` para administrador), o nome, o chip de estado (`data-slot="invite-status"`: "Pendente", "Link pronto" ou "Link copiado" em `info`), "{papel} · {setor}" e, **só para o convite criado nesta sessão**, o link em mono com Copiar e Compartilhar (`useShareLink`; Compartilhar só onde `navigator.share` existe). O banco só guarda o hash do token: o link existe na resposta de `createInviteAction` e a tela o guarda em `links` (quem monta a tela, por id); um convite que veio do servidor depois de recarregar mostra "O link aparece só na criação. Para mandar outro, cancele e crie de novo." e só o Cancelar (`RowIconButton` com `danger`, que abre o `SetupConfirmDialog`). Vazio: `EMPTY_INVITES`. Lista cortada: "Mostrando X de Y convites.".
- **Usa:** `RoleSectorFields`, `ROLE_LABELS` (`src/components/admin/team`), `useShareLink`, `Card` (`panel`), `LabeledInput`, `RowIconButton`, `SetupEmpty`, `createInviteAction`, `inviteInitial`, `SECTOR_COLOR_BG`, tokens `info`, `on-pastel`.
- **Histórico:** 2026-12-03 — criado no PR B. Reaproveita o seletor de papel e setor e o compartilhamento da Equipe (o `useShareLink.copy` passou a devolver se copiou).

### SetupUserCard
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/SetupUserCard.tsx` (`"use client"`)
- **Propósito:** a pessoa no pé da barra lateral da Configuração, com a saída. A tela não tem o shell (nem o menu da sidebar), e quem entrou com a conta errada não pode ficar preso numa tela sem saída.
- **Como funciona:** props `{ name, email, avatarSrc, className? }` (o `className` troca o fundo onde o cartão cai sobre outro `card`: na folha de etapas do celular ele leva `bg-accent`). Cartão `bg-card` de raio 24 com o `UserAvatar` de 44 (inclinado −4°), o nome (`font-heading` 15/700, corta) e o e-mail (13px, `muted-foreground`, corta) e o botão "Sair" só com ícone (`LogOut`, `danger-soft`, 40px): `aria-label` e tooltip "Sair". Sai por `authClient.signOut()`, vai a `/entrar` e atualiza o roteador; o erro de sair (a resposta da API ou uma exceção) vira toast com a mensagem padrão de `authFormError`, e o botão fica desabilitado enquanto sai.
- **Usa:** `UserAvatar`, `authFormError`, `authClient`, `Button`, `Tooltip`, `sonner`, `lucide-react`; tokens `card`, `danger-soft`.
- **Histórico:** 2026-12-03 — criado no PR B.

### setupUi (SectorDot, RowIconButton, SetupEmpty, SectorTabs)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/setupUi.tsx` (`"use client"`)
- **Propósito:** as quatro peças que as etapas da Configuração repartem.
- **Como funciona:** `SectorDot` é a bolinha de 14px na cor do setor (`aria-hidden`: a cor nunca é a única pista, o nome vem ao lado). `RowIconButton` (`{ label, icon, onClick, tone?, appearance?, disabled? }`) é o botão redondo de ação de linha: só ícone, então leva `aria-label` **e** tooltip com o mesmo texto; três peles: `solid` (40px, `accent`, nos cartões das etapas), `ghost` (34px, sem fundo, nas linhas da Revisão) e `on-pastel` (36px, tinta translúcida, sobre o cabeçalho colorido do setor), todas com 44px no celular; `tone="danger"` põe `danger-foreground` e o fundo `danger` no hover. `SetupEmpty` é o vazio de borda tracejada (raio 22, `border-input`, texto 15px `muted-foreground`) com a ação opcional à direita. `SectorTabs` são abas de verdade (`tablist`, `tab`, `tabpanel`) de 44px em pílula com a bolinha, o nome (corta em 16ch, com `title`) e o contador (`danger` quando o setor tem 0, e o número lido por extenso por `countLabel`, "3 turnos"); setas, Home e End movem o foco e **ativam** (`rovingTarget`, o mesmo do editor de avatar), só a aba marcada entra na ordem de Tab; com muitos setores a fila rola na horizontal.
- **Usa:** `Button` (`accent`, `ghost`, `on-pastel-secondary`, `icon-pill`), `Tooltip`, `rovingTarget` (`src/components/profile/roving`), `SECTOR_COLOR_BG`.
- **Histórico:** 2026-12-03 — criado no PR B. 2026-12-03 — Modo demo (DM-C): `RemoveRowButton({ name, appearance?, onClick })`, o `RowIconButton` do "tirar de uso" de uma linha: "Excluir {nome}" (ícone `Trash2`, tom `danger`) na Configuração e "Desativar {nome}" (ícone `PowerOff`, tom padrão: é reversível) no tour da demonstração, escolhido por `useTour()`. As cinco etapas passaram a usá-lo no lugar do `RowIconButton` de excluir; o que o clique faz continua sendo de quem o chama.

### setupFields (LabeledInput, KindField, UnitField)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/setupFields.tsx` (`"use client"`)
- **Propósito:** os campos das telas de Configuração, nas duas formas: o formulário de adicionar (em grade, com os erros numa linha embaixo) e o modal de editar (empilhados, cada erro no campo).
- **Como funciona:** `LabeledInput` é o campo de 52px dos modais dos cadastros (anel de 2px de erro, rótulo Geist 14/600; `type="time"` e `mono` para os horários); com `showError={false}` o erro é desenhado por quem monta a grade, ligado por `errorId` ao `aria-describedby`. `KindField` é o `Segmented` Controle/Estoque, que **nunca fica vazio**, com a ajuda do tipo marcado. `UnitField` é o `SelectField` com as oito unidades do cadastro; só com `allowOther` (o modal de editar) oferece "Outro…" e traz o campo "Outra unidade" ao lado.
- **Usa:** `DIALOG_FIELD_CLASS`/`DialogFieldError` (`src/components/admin/dialogField`), `SelectField`, `Segmented`, `Input`, `Field`, `ITEM_UNITS`, `ITEM_KIND_HELP`.
- **Histórico:** 2026-12-03 — criado no PR B. Reaproveita o visual dos modais dos cadastros (Administração) em vez de criar um segundo campo. 2026-12-03 — `fix/onboarding-selects`: a `UnitField` passa a usar o `SelectField picker="popup"` (o `Select` do app, como os filtros de Passagens, no lugar do `<select>` nativo; as oito unidades e o "Outro…" do modal de editar não mudam); o `KindField` ganha `min-w-[15rem]` no segmentado (era 200px): na grade de quatro colunas cada opção ficava com 96px, com 6 a 9px de folga de cada lado do ícone, e passa a ter 116px.

### useSetupRunner
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/useSetupRunner.ts` (`"use client"`)
- **Propósito:** rodar uma Server Action da Configuração do mesmo jeito em toda etapa.
- **Como funciona:** devolve `{ run, busy, failures }`. `run(action, { success?, showError? })` chama a action, converte exceção (rede, servidor) em falha `INTERNAL`, mostra o toast de sucesso (se `success` dá texto; sem texto o sucesso é silencioso, a lista já mostra) e, no sucesso, pede os dados de novo ao servidor (`router.refresh()` numa transição: a tela atual fica no lugar até chegarem). O erro vira toast, a menos que o formulário ou o modal passe `showError: false` para mostrá-lo no campo. `busy` vale da chamada até os dados novos chegarem: quem valida o "Continuar" espera por ele, para nunca validar o que já mudou. `failures` é um contador que só cresce (uma ação que falhou, por recusa ou por exceção, soma um antes de o `busy` baixar): quem esperou por `busy` compara o número de antes e de depois para saber se a ação que esperou deu certo. Nunca lança por falha da action (um redirect do Next sobe, via `unstable_rethrow`).
- **Usa:** `next/navigation`, `sonner`, `AdminResult` e `fail` (`src/features/admin/result`).
- **Histórico:** 2026-12-03 — criado no PR B. A tela não guarda cópia dos dados (PB-D2, entrada de 2026-12-03): o que ela mostra é o que o servidor devolveu.

### setupRules e stepCopy (puros)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/setupRules.ts` e `stepCopy.ts` (sem React, sem relógio, sem banco; com teste em `setupRules.test.ts`)
- **Propósito:** a lógica e os textos que as etapas repartem, num lugar só e testáveis sem renderizar.
- **Como funciona:** `setupRules`: `dayLineBars` (as barras da linha do dia, com o corte à meia-noite e o nome só na maior), `formatShiftMeta`, `overlapsOf`/`overlapFormWarning`/`overlapRowNote`, `nextShiftDefaults`, `copySourceFor(setores, destino, "shifts" | "items")` (o primeiro outro setor que já tem registros), `pickSectorTab`/`firstSectorToFill` (a aba que abre é a do primeiro setor com pendência), `shiftsOf`, `inviteInitial` e `formatUnit`. `stepCopy`: `STEP_DESCRIPTIONS` e `STEP_SUBTITLES` por etapa, `SIDEBAR_INTRO`, `SAVE_NOTE`, os vazios (`EMPTY_SECTORS`, `EMPTY_DESTINATIONS`, `EMPTY_INVITES`), `REQUIRED_MESSAGES`, `shiftNameTakenMessage`/`itemNameTakenMessage`, `copiedMessage`, `completeDescription` (com o terceiro parâmetro, os convites sem link copiado), `sectorDeleteDescription`, os textos de cancelar convite, os rótulos da Revisão (`REVIEW_CONFIRM_LABEL`, `REVIEW_CONFIRM_BUSY_LABEL`, `REVIEW_PENDING_TITLE`) e `INVITE_NOTE`, cujo prazo (`INVITE_DAYS`) sai de `INVITE_TTL_MS`.
- **Usa:** `src/features/onboarding/validation`, `src/features/admin/shiftRules` (sobreposição, duração e sugestão de turno), `src/features/admin/timeOfDay`, `src/features/admin/itemOptions`, `src/lib/plural`.
- **Histórico:** 2026-12-03 — criado no PR B.

### OnboardingScreen
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/OnboardingScreen.tsx` (`"use client"`)
- **Propósito:** a tela inteira da Configuração inicial: a barra lateral com o stepper, o cabeçalho, a etapa atual e o rodapé fixo. É o orquestrador: junta as seis etapas, os modais e o "Concluir".
- **Como funciona:** props `{ snapshot, initialStep, user: { name, email, avatarSrc }, profilePending }`. **Não guarda cópia dos dados**: o `snapshot` vem do servidor (`loadSetupSnapshot`) e cada ação, ao dar certo, pede os dados de novo (`useSetupRunner`). O que mora aqui é só o que é da tela: a etapa (`step`) e até onde a pessoa já chegou (`furthest`), em quais etapas tentou seguir com pendência (`tried`; a Revisão entra sozinha ao chegar nela), a aba de setor de Turnos e de Itens, os links dos convites criados (`links`) e os modais abertos. Layout: duas colunas. **Barra lateral de 340px** (`max-md:hidden`) com a marca, o título "Configuração inicial", a intro (`SIDEBAR_INTRO`), o `OnboardingStepper` dentro de um cartão de raio 28 e o `SetupUserCard` no pé; **coluna principal** com o cabeçalho de 76px (a nota "Seu progresso fica salvo..." com `CloudCheck` e o `ThemeSwitch`), o `<main>` rolável (`max-w-[880px]`) com o eyebrow mono "ETAPA N DE 6", o `h1` com o nome da etapa (Satoshi 900, 68px; 56 abaixo de 1240 e 44 abaixo de 860) e o subtítulo, a etapa atual, e o **rodapé fixo** (`data-slot="onboarding-footer"`, borda no topo): "Voltar" (`surface`, fora da primeira etapa) e o botão primário "Continuar", que vira "Confirmar e continuar" (ocupado, "Continuando…") na Revisão e "Concluir" em Convites. O `<div>` do conteúdo do `<main>` é o `@container/setup`: os formulários de adicionar escolhem grade ou coluna pela largura da área útil, não pela da tela (de 860 a 1239 a barra lateral deixa a área estreita; P169). No celular (abaixo de 860px) a barra lateral some e entra o `StepsSummary` ("2/6", o nome da etapa e uma barra de seis fatias; tocar abre uma folha de baixo, `Sheet` `drawer`, com o stepper completo, a nota de progresso, o botão "Fechar etapas" com tooltip e **o `SetupUserCard` com o "Sair"**, num `md:hidden` para o do desktop ser o único lido por leitor de tela). Os dois layouts ficam no DOM e o CSS escolhe.
  - **Avançar:** `validateStep(etapa, snapshot)` (a MESMA regra do servidor, `validation.ts`). Com pendência, não sai da etapa: marca `tried`, mostra a primeira mensagem sobre os botões (`DialogFieldError`) e, em Turnos e Itens, seleciona a aba do primeiro setor com a pendência. Um "Continuar" clicado enquanto uma ação ainda grava (`busy`) fica na fila (`queued`: o botão mostra o spinner e `aria-disabled`) e valida quando os dados novos chegam, para nunca validar o que já mudou. Se a ação que esperou **falhou** (o contador `failures` do `useSetupRunner` cresceu desde que o clique entrou na fila), a etapa **não avança** e o erro segue no formulário. Na Revisão, "Confirmar e continuar" só revalida e segue para Convites, sem toast (as ações já gravaram cada coisa); só o **Concluir** chama `completeSetupAction`, depois de um `SetupConfirmDialog` ("Concluir a configuração?", com a contagem de convites e, se há convite pendente cujo link não foi copiado, o aviso de que depois só dá para cancelar e criar de novo em Administração › Equipe: `completeDescription(inviteCount, profilePending, uncopiedCount)`).
  - **Trocar de etapa:** `go(etapa)` atualiza a URL por `history.replaceState` (`?etapa=`; não navega nem refaz o servidor), leva o foco ao `h1` (`tabIndex={-1}`, nunca na carga) e anuncia "Etapa N de 6: nome" num `role="status"` `aria-live="polite"` `sr-only` fora da barra lateral (escondida no celular, e o escondido não é anunciado). A Revisão leva "Ir para {etapa}" por pendência (`goToPending`).
  - **Modais:** editar (`EditDialog`), excluir e cancelar convite (`SetupConfirmDialog`, `tone="danger"`; a exclusão de setor cita o que sai junto) e concluir (`tone="primary"`). O erro do servidor aparece dentro do modal, que fica aberto. O "Concluir" termina em `redirect` no servidor: a transição devolve o erro de redirecionamento ao Next (`unstable_rethrow`), e, como rede de segurança, se a action voltar `ok` sem redirecionar (ela sempre redireciona: ao Configurar perfil ou ao Início, mesmo numa segunda chamada) a tela vai ao Início (`router.replace("/")`), de onde o portão leva ao que falta. Os alvos dos modais ficam em `useLastValue` para o conteúdo não sumir durante a animação de saída. **Foco depois de excluir:** o botão que abriu o modal some junto com a linha, então, depois de excluir ou cancelar um convite com sucesso, o `finalFocus` do modal leva o foco ao campo "Nome" do formulário da etapa (o primeiro `input[type=text]` do `[data-slot="setup-add-form"]`) ou, na Revisão, ao título; "Voltar" e a recusa do servidor deixam o foco voltar ao botão de antes.
- **Usa:** `OnboardingStepper`, `stepperModel`, `SetupUserCard`, `Step*`, `EditDialog`, `SetupConfirmDialog`, `useSetupRunner`, `useLastValue`, `setupRules` (`firstSectorToFill`, `pickSectorTab`), `stepCopy`, `validateStep`/`pendingsByStep` (`src/features/onboarding/validation`), `completeSetupAction` e as `delete*Action`/`cancelInviteAction`, `Sheet`, `Tooltip`, `ThemeSwitch`, `ToastOffsetMarker` (o toast sobe com o rodapé fixo), `DialogFieldError`, `Button`, tokens `card`, `accent`, `border`, `scrim`, `shadow-sheet`.
- **Histórico:** 2026-12-03 — criado no PR B (Onboarding). A tela é de administrador e abre na etapa que vem dos dados (`resolveStep`, `architecture.md §10`, entrada de 2026-12-03, PB-D2). 2026-12-03 — Modo demo (DM-C): o mesmo componente abre em **modo tour** (prop discriminada `mode: "tour"` + `inactive: InactiveCatalog`; sem `mode` nada muda). No tour: a operação já está concluída, então a navegação é livre (`furthest` começa em Convites, `pendings` é sempre vazio, `advance()` não valida e o botão principal é "Continuar" em todas as etapas menos Convites, onde é "Concluir"); "Excluir" vira "Desativar" (`SetupConfirmDialog` `tone="primary"`, texto de `deactivateCopy`, as actions de Desativar do painel de Administração com `active: false`) e cada etapa lista os desativados com o "Reativar" (`active: true`); "Copiar de outro setor" some; a etapa Convites mostra o `TourInvites` no lugar do formulário. O `TourBanner` no topo do `<main>` diz que é a demonstração da configuração e que o que a pessoa mudar volta ao original todo dia, e leva o "Pular para o Início" (em toda etapa). "Concluir" e "Pular" chamam `completeTourAction` e `skipTourAction` (`src/features/demo/actions.ts`; **nunca** `completeSetupAction`, e não há o modal "Concluir a configuração?"), vão ao `destination` que elas devolvem (`router.push` + `router.refresh()`), travam os dois botões enquanto rodam (`leaving`) e, se falham (recusa ou exceção), mostram a mensagem no rodapé e destravam. O que muda nas etapas chega por `TourProvider` (`tourContext.tsx`), não por prop em cada uma; sem o provedor `useTour()` é `null` e as etapas são as de sempre. Sem a nota "Seu progresso fica salvo..." (cabeçalho e folha), com `TOUR_SIDEBAR_INTRO` na barra lateral e subtítulos próprios na Revisão e em Convites (`tourCopy.ts`).

### OnboardingSkeleton
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/OnboardingSkeleton.tsx` (server-safe)
- **Propósito:** o esqueleto da tela de Configuração, para a página não pular quando a sessão e os dados chegam. É o `fallback` do `<Suspense>` da página (a primeira resposta é ele).
- **Como funciona:** a mesma divisão da tela real: a barra lateral de 340px (`max-md:hidden`, com os blocos da marca, do título, da intro, do cartão do stepper de 330px e da pessoa) e a coluna com o cabeçalho de 76px vazio, o resumo do celular (`md:hidden`), o título, o primeiro cartão de 260px e o rodapé com um botão de 170px. `aria-busy="true"`. Só desenho (`Skeleton`): nenhum texto da pessoa.
- **Usa:** `Skeleton`.
- **Histórico:** 2026-12-03 — criado no PR B.

### SetupLayout (grupo `(configuracao)`)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/app/(configuracao)/layout.tsx` (servidor, sem sessão) e a página `src/app/(configuracao)/configuracao/page.tsx`
- **Propósito:** o casco da Configuração inicial, fora do shell: sem a sidebar do app (que o administrador ainda não pode usar) e sem o cabeçalho público. É um grupo à parte do `(foco)` porque o casco é outro: o `(foco)` põe o `PublicHeader` e um `<main>` que a Configurar perfil divide com o rodapé dela, e aqui a barra lateral vai de cima a baixo.
- **Como funciona:** o layout é um `div` `h-svh bg-background text-foreground` com os `children` e o `VisualTweaksGate` depois deles, dentro de `<Suspense fallback={null}>` (como `(app)` e `(foco)`: sem isso o painel de Tweaks não aparece na tela e os quatro estados de Onboarding não têm como ser escolhidos; fora do app visual devolve `null` sem ler a sessão). A tela tem o próprio cabeçalho, a barra lateral e o `<main>` rolável. Sem sessão no layout: a página guarda tudo dentro de `<Suspense fallback={<OnboardingSkeleton />}>` e chama `requireAdmin({ allowIncompleteProfile: true, allowIncompleteSetup: true })` (a primeira opção para o portão não redirecioná-la ao Configurar perfil, a segunda para não redirecioná-la a si mesma, em laço); o operador recebe o 404 do próprio `requireAdmin` e o administrador que já concluiu vai a `/admin` (`isSetupComplete`). A etapa em que abre é `resolveStep(?etapa=, snapshot)`: o `?etapa=` só volta, nunca pula pendência. O `appPagesAuth.test.ts` varre este grupo (toda página chama `requireAdmin`) e tem a página na lista fechada de quem usa `allowIncompleteSetup`. Como o `(foco)`, fica fora do slot `@detalhe` (o espelho de §14 vale só para `(app)`).
- **Usa:** `VisualTweaksGate`, `OnboardingScreen`, `OnboardingSkeleton`, `requireAdmin`, `loadSetupSnapshot`, `isSetupComplete`, `resolveStep`, `avatarUrl`.
- **Histórico:** 2026-12-03 — criado no PR B. 2026-12-03 — Modo demo (DM-C): a página lê `isSetupComplete()` e, com a configuração concluída, `getTourState()`; só com `demo` ligada e o tour desta sessão `pending` renderiza a tela em modo tour (`mode="tour"`, os desativados de `loadInactiveCatalog`, abrindo na etapa pedida ou em Setores, `profilePending` falso). Qualquer outro caso com a configuração concluída segue como hoje: `redirect("/admin")`; operador, 404. É o que fecha o laço com o portão de `requireUser`, que manda o administrador para esta rota enquanto o tour está pendente (`allowIncompleteSetup` já a dispensa do redirecionamento).

### Modo demo (instalação pública) — `src/components/auth/Demo*`, `src/components/demo/*`, `src/components/privacy/DemoPrivacyNotice.tsx` e o tour (DM-C, 2026-12-03)

Tudo desta seção só existe com `CLOSERY_DEMO=1` (`src/features/demo/demoMode.ts`); sem a variável o app é o de produção, e cada peça tem o teste "sem a variável, não existe". As páginas leem a variável em tempo de requisição: `isDemoRequest()` (`src/features/demo/demoRequest.ts`: `await connection()` e `isDemoMode()`) dentro de `<Suspense>`, de modo que o mesmo build serve produção e demo e a casca estática (a `/privacidade`, o quadro da `/entrar`) continua estática. Os textos moram em `src/features/demo/copy.ts` (sem `server-only`, o cliente os lê) e nenhuma senha chega ao cliente (a do visitante só existe no servidor).

### DemoNote e DemoSwitchPrompt
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/DemoNote.tsx`
- **Propósito:** as duas peças de texto do cartão de entrada da demonstração: o aviso e o link de trocar entre "Entrar" e "Criar conta".
- **Como funciona:** `DemoNote({ children })` é um bloco `role="note"` em `bg-info text-info-foreground` com o ícone `Info` (`aria-hidden`); não é alerta (não interrompe o leitor de tela). `DemoSwitchPrompt({ prompt, label, onClick })` é a frase com o botão de texto sublinhado ("Ainda não tem conta? Criar conta"), `min-h-11` (alvo de 44px em qualquer largura); um botão, não um link, porque troca o conteúdo do cartão. Quem o usa ignora o clique enquanto uma ação roda.
- **Usa:** `lucide-react` (`Info`), tokens `info`, `info-foreground`.
- **Histórico:** 2026-12-03 — criado na DM-C.

### DemoSignUp
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/DemoSignUp.tsx` (`"use client"`)
- **Propósito:** o cadastro aberto da demonstração: nome, e-mail e senha, sem convite.
- **Como funciona:** o `AuthCard label="Criar conta"` com o `DemoNote` ("o e-mail não precisa ser real" e "o nome e o e-mail da conta aparecem para quem usa a demonstração: use um e-mail inventado"), o formulário (`AuthField` Nome e E-mail, `PasswordField` Senha com a dica de 8 caracteres) e o `AuthButton` "Criar conta" ("Criando conta…" com spinner e `aria-disabled`). Chama `authClient.signUp.email({ name, email, password })` (o padrão do `InviteSignup`); sucesso leva a `/bem-vindo` (`router.push`), erro vai por `authFormError(errorCodeOf(erro))`: o campo certo recebe `aria-invalid` e a mensagem, o resto cai no `AuthErrorBlock`. Os dois códigos da demo (`SIGNUP_DEMO_EMAIL_RESERVED`, e-mail do mundo inventado, e `SIGNUP_DEMO_LIMIT`, teto de contas) vêm mapeados em `src/lib/auth/errors.ts`. O foco vai ao campo Nome ao aparecer (ref e efeito, não `autoFocus`); o rodapé tem o `DemoSwitchPrompt` de volta a "Entrar" (ignorado enquanto cria) e o `PrivacyLink`.
- **Usa:** `AuthCard`, `AuthField`, `PasswordField`, `AuthErrorBlock`, `AuthButton`, `AuthCardFooter`, `DemoNote`, `DemoSwitchPrompt`, `PrivacyLink`, `authClient`, `authFormError`.
- **Histórico:** 2026-12-03 — criado na DM-C.

### DemoAuthPanel
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/auth/DemoAuthPanel.tsx` (`"use client"`)
- **Propósito:** o cartão da `/entrar` na demonstração: alterna, dentro do mesmo quadro, entre o `SignInPanel` (com a prop `demo`) e o `DemoSignUp`.
- **Como funciona:** guarda só a visão (`"signin"` ou `"signup"`) e se a pessoa já trocou (para o foco ir ao e-mail ao voltar a "Entrar", e nunca na carga). É o único lugar que importa `signInAsVisitorAction` (`src/features/demo/visitorLogin.ts`), que passa como `onVisitor`. A troca é por botão (teclado: Tab e Enter ou Espaço), sem animação nova. Recebe as mesmas props do `SignInPanel` (erro inicial de `?error=`, destino).
- **Usa:** `SignInPanel`, `DemoSignUp`, `signInAsVisitorAction`.
- **Histórico:** 2026-12-03 — criado na DM-C. A página `/entrar` o escolhe (e o lead "Uma demonstração pública, com dados inventados..." no `AuthHero`) só quando `isDemoRequest()`; sem a variável o `SignInPanel` e o lead "O acesso é só por convite." são os de hoje.

### DemoSwitch
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/demo/DemoSwitch.tsx` (servidor, assíncrono)
- **Propósito:** escolher entre dois trechos conforme o modo demo está ligado, sem transformar a página em dinâmica.
- **Como funciona:** `DemoSwitch({ demo, otherwise })` devolve `demo` se `await isDemoRequest()`, senão `otherwise`. Como é assíncrono e lê a requisição, vai sempre dentro de `<Suspense>` com o texto de produção como `fallback` (é o que a casca estática mostra e o que a demo troca em seguida).
- **Usa:** `isDemoRequest`.
- **Histórico:** 2026-12-03 — criado na DM-C.

### DemoPrivacyNotice
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/privacy/DemoPrivacyNotice.tsx` (servidor, assíncrono)
- **Propósito:** o aviso no topo da `/privacidade` na demonstração (dados inventados, volta ao original todo dia, e-mail qualquer, e que o nome e o e-mail de quem cria conta aparecem para quem usa a demo).
- **Como funciona:** devolve `null` sem a variável; com ela, um bloco `role="note"` em `bg-info text-info-foreground` com `PRIVACY_DEMO_NOTICE` (`src/features/privacy/privacyContent.ts`). A página o põe depois do `h1`, dentro de `<Suspense fallback={null}>`: o resto da página segue estático e, sem a variável, idêntico ao de antes.
- **Usa:** `isDemoRequest`, tokens `info`, `info-foreground`.
- **Histórico:** 2026-12-03 — criado na DM-C.

### tourContext, TourInactive e TourInvites (o tour da demonstração)
- **Status:** ✅ pronto (2026-12-03)
- **Local:** `src/components/onboarding/tourContext.tsx`, `TourInactive.tsx`, `TourInvites.tsx` (`"use client"`), `tourCopy.ts` (puro) e `src/features/onboarding/tourInactive.ts` (`server-only`, a leitura)
- **Propósito:** o que o `OnboardingScreen` em modo tour acrescenta às etapas da Configuração: o contexto que as avisa de que estão no tour, a lista de desativados com o "Reativar" e a explicação da etapa Convites.
- **Como funciona:** `TourProvider` entrega `{ inactive, reactivate(alvo) }` e `useTour()` devolve `null` fora do tour. `loadInactiveCatalog(db)` lê os registros desativados (setores; turnos e itens só dos setores ativos; destinos), com teto de 100 por lista, porque o `SetupSnapshot` só traz o que está ativo. `InactiveSectors`, `InactiveShifts({ sectorId })`, `InactiveItems({ sectorId })` e `InactiveDestinations` desenham a seção "… desativados · N" (nome, complemento e o botão `accent` "Reativar" com `aria-label="Reativar {nome}"`, um de cada vez) e não saem fora do tour nem sem desativados. `TourInvites` é o cartão `panel` que diz que, na demonstração, qualquer pessoa cria a própria conta e entra como administrador, e por isso não há convite a criar. `tourCopy.ts` guarda os textos do tour (aviso, "Pular para o Início", "Concluir", subtítulos de Revisão e Convites, `deactivateCopy(alvo)` e os toasts "Desativado." e "Reativado.").
- **Usa:** `Button` (`accent`), `Card` (`panel`), `useSetupRunner` (o `run` que as ações do painel usam), `setSectorActiveAction`, `setShiftActiveAction`, `setItemActiveAction` e `setDestinationActiveAction` (`src/app/(app)/admin/*/actions.ts`), `completeTourAction` e `skipTourAction`.
- **Histórico:** 2026-12-03 — criado na DM-C.
