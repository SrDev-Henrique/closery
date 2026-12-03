# Visual Passagens — spec de design

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

> **Aviso (2026-12-01):** esta peça foi complementada e corrigida pela spec `docs/superpowers/specs/2026-12-01-visual-passagens-fechamento-design.md` e pelo plano `docs/superpowers/plans/2026-12-01-visual-passagens-fechamento.md`, a partir da auditoria de 2026-11-30 (achados PA-01 a PA-29, `.git/sdd/auditoria/relatorio.md`, fora do git). Onde divergirem, valem as de 2026-12-01. O resto abaixo não foi reescrito.

Data: 2026-11-28 · Branch: `feat/visual-passagens` (base `e72170f`) · Handoff #2
(`design_handoff_passagens/`). Processo: `/handoff-visual` Etapa 2.

## 1. Objetivo

Levar a tela `/passagens` ao visual novo do produto (o mesmo shell, tokens e tipografia do Início),
sem mudar regra de negócio nem a fonte da verdade dos filtros. Hoje a tela é a última grande lista
no layout antigo: `<h1>` pequeno, `<form>` de filtros com "Aplicar filtros", `<ul>` plano de
`AdminListRow` e paginação de texto.

A regra de ouro continua valendo: **se aumenta o atrito de quem passa ou recebe o turno, está
errado**. A aplicação na hora dos filtros e a linha rica com quem entregou, quando e em que setor
reduzem atrito; cada toque no celular vira uma ida ao servidor e é o risco a medir no piloto.

**O protótipo manda no valor fino.** Onde o README e as screenshots divergem do renderizado, vale
o renderizado em `.git/sdd/visual-passagens/ref/` e os px medidos em `medidas.md`. As screenshots
estão em escala reduzida.

## 2. Decisões

### 2.1 Etapa 1 (aceitas pelo dono em 2026-11-28, `decisions.md`)

| # | Decisão | Efeito |
|---|---|---|
| PA-D12 | O Início **não** muda: segmentos iguais. A variante de largura medida entra na C | `Segmented` com prop de layout (`fit` em Passagens, `equal` no Início); extração em tarefa `refactor` própria, com os pares do Início rerodados |
| PA-D13 | Selo de situação com **26px** | `Badge` ganha tamanho `lg`; `md` (24px) fica nas outras telas |
| PA-Dextra | Vazio com avatar **genérico inventado** | Arte fixa do vocabulário visual, nunca o avatar da pessoa logada |

### 2.2 Já decididas no Lote 0 (não reabrir)

- **T4/PA-D1:** 20 linhas por página no histórico (`HISTORY_PAGE_SIZE`), 50 no admin (inalterado).
- **T5/PA-D2, PA-D8:** filtros aplicam na hora, sem `<form>`, URL como única fonte e `router.replace`
  (o Voltar não percorre filtros); data só com as duas pontas válidas; lista com `isPending`.
- **T6/PA-D3:** Base UI `Select` novo para os dropdowns — carregar a skill e a doc antes de usar.
- **T7/PA-D5:** 40px no desktop como no protótipo; **44px abaixo de 860px**. O guarda de toque não afrouxa.
- **T8:** tokens `--menu`, `--shadow-menu` e `--shadow-sheet`; regra das sombras emendada.
- **T11/PA-D6:** avatar em data URI gerado no servidor e deduplicado; rascunho na linha com quem e quando, lido só das 20 linhas da página.
- **T17/P34:** o horário do turno exibido é o **atual**, não o da época da passagem; `Atualização` datada na P34.
- **T18:** inclinação do avatar por posição: estável por linha nas listas, derivada da chave da linha (sem `Math.random`, por hidratação).
- **PA-D4:** manter `CircleSlash` no "Sem passagem" até o handoff do Dashboard.
- **PA-D7:** a variável de largura do seletor mora numa prop da peça única.
- **PA-D9:** lista de Item longa rola dentro do sheet; sem busca nesta entrega.
- **PA-D10:** manter "(inativo)" nas escolhas de turno e item.
- **PA-D11:** as peças de filtro genéricas nascem já na C, para E e G consumirem.
- **PA-D14:** o selo "Corrigida" ganha fundo `--accent` em vez do contorno de 1px fraco; desvio declarado abaixo.

### 2.3 Desvios declarados (registrados também na spec e no pixel)

| Protótipo README | Implementação | Motivo |
|---|---|---|
| `Ban` no "Sem passagem" | `CircleSlash` (PA-D4) | `SITUATION_STYLE` é compartilhado com o anel do Dashboard; troca fica para a G |
| Selo "Corrigida" com `inset 0 0 0 1px --line` | fundo `--accent`, sem contorno (PA-D14) | contorno de 1px reprovado no passe de legibilidade; o par de pixel registra a diferença |
| "DropdownMenu/Select do shadcn" | Base UI `Select` (T6) | semântica de valor; `DropdownMenu` é para ações |
| `router.push` a cada filtro | `router.replace` (T5) | o botão Voltar fecha o sheet/sai da tela em vez de percorrer o histórico de filtros |
| Alvos de 40px no celular | 44px abaixo de 860px (T7) | guarda `e2e/touch-targets.spec.ts`; o contador amplia só a área, não encolhe o alvo |
| `--popover` como fundo do dropdown | `--menu` novo | no escuro o menu é mais claro que o card (`#302f2b` vs `#282724`) |
| Texto do vazio com avatar de pessoa | avatar genérico (PA-Dextra) | estado é informativo; sem dado de pessoa e par de pixel estável |

## 3. Escopo

**Entra:** apresentação de `/passagens` (hero, seletor de setor, filtros desktop e sheet, resumo,
lista agrupada, paginação numerada, vazio, esqueleto), campos novos na leitura do histórico,
utilitários puros de apresentação, tokens/peças compartilhadas (`--menu`, sombras, `Segmented`,
`Badge lg`, primitivos de filtro), documentos e verificações visuais.

**Não entra:** mudança de regra de negócio, de `parseHistoryFilters`/`buildHistoryHref`, de limites
de data, de paridade dashboard/CSV, de schema ou migração, de rotas (a página já existe; o espelho
`@detalhe/passagens/page.tsx` já existe e não muda), de layout das outras telas.

**Migração:** nenhuma. `sector.color`, `shift.starts_at/ends_at`, `handover.delivered_by` e
`handover.updated_by/updated_at` já existem.

## 4. Fundação

### 4.1 Tokens

Os valores do protótipo são exatamente os do Início (`ui-tokens.md §2`). Medidos em `medidas.md`;
todos os pares de texto passam 4,5:1 nos dois temas, e as bordas passam o piso de 1,1:1.

| Protótipo | Token | Escuro | Claro |
|---|---|---|---|
| `--menu` | **novo** `--menu` / `--color-menu` | `#302f2b` | `#ffffff` |
| sombra do popover | **novo** `--shadow-menu` | `0 20px 50px rgba(0,0,0,.35), 0 0 0 1px var(--line)` | idem |
| sombra da folha | **novo** `--shadow-sheet` | `0 -20px 60px rgba(0,0,0,.35)` | idem |
| polegar do seletor | `shadow-thumb` (já existe) | `0 2px 8px rgba(0,0,0,.18), 0 0 0 .5px rgba(0,0,0,.06)` | idem |
| setores | `sector-lilac/peach/sky/green/pink` (já existem) | — | nunca ciclados |

`--destructive` é `#b80000`/`#ff9393` (valor atual do repo); os mapas que citam o valor antigo
estão desatualizados. Nenhum hex cru em `.tsx` — os valores literais ficam só no `globals.css`.

### 4.2 Formas e primitivos

- `Segmented` extraído do `SectorPicker`: prop `layout="equal" | "fit"`. No `fit`, trilho
  `width: max-content`, segmentos `flex: none`, thumb com `left`/`width` medidos por
  `offsetLeft`/`offsetWidth`, remedido no mount, em `document.fonts.ready`, no resize e na troca.
  No Início, `equal` mantém `calc(100%/N)` e o pixel já verificado.
- `Badge` com `size="lg"` (26px de altura); ícones de 13px nos selos.
- `Button` `pill` em 40px (desktop) / 44px (celular), `icon-pill` de 48px no botão de filtros.
- `Card` `feature` (raio 32, padding 32/22) **só** no vazio; os grupos da lista são raio 28, padding 6.
- `Sheet` do Base UI com classes/estados (`side="bottom"`, `data-starting-style`/`data-ending-style`),
  `max-height: 86%`, raio `32px 32px 0 0`, `--shadow-sheet`, scrim `--color-scrim`. Mantém foco preso,
  Esc e `aria-modal` — não recriar um `<div>` próprio.
- Base UI `Select` estilizado para os dropdowns, com a skill e a doc carregadas antes da implementação.
- Motion só via `src/lib/motion.ts` e `m` de `motion/react-m`, com ramo de movimento reduzido; o
  deslize do thumb usa `MOTION_SPRING.thumb` e a folha `sheetMotion`.

## 5. Dados

### 5.1 Campos novos em `HistoryRow` (`src/features/handovers/history.ts`)

| Campo | Origem | Observação |
|---|---|---|
| `sectorColor: SectorColor` | `sector.color` | já existe (D-V3); sem migração |
| `shiftStartsAt`, `shiftEndsAt` | `shift.starts_at/ends_at` | "HH:MM:SS" → "HH:MM" ao formatar; é o horário **atual** do turno (P34) |
| `deliveredById` | `handover.delivered_by` | semente do avatar na linha |
| `draftSavedAt`, `draftSavedByName`, `draftSavedById` | `handover.updated_at/updated_by` do rascunho | `hasDraft` hoje é só booleano (P36); ler só das linhas da página |

Os campos entram na fonte (`historySource`) e no `select` da consulta paginada; **dados de rascunho
não entram no `UNION ALL` dos até 93 dias** — usar `left join` na consulta já limitada ou uma
segunda leitura pelas chaves `(sector_id, shift_id, operational_date)` das 20 linhas, com `EXPLAIN`.

`count(*)`, `limit` e `offset` continuam no SQL. O agrupamento por dia é formatação das linhas da
página, não agregação. `historySource`/`historyPairsSql` alimentam também o dashboard e o CSV: as
colunas extras não podem alterar os consumidores nem a paridade (`history.parity.test.ts`,
`historySource.test.ts`, `awaiting.test.ts`, `criterioDePronto.test.ts`).

### 5.2 Paginação e utilitários

- `HISTORY_PAGE_SIZE = 20` em `src/features/handovers/limits.ts`; `resolvePage` ganha parâmetro
  `pageSize` com padrão `PAGE_SIZE` (50) para não mexer nos cinco admins nem em `RequestTable`.
- Utilitários puros, testáveis sem banco: `groupHistoryByDay(rows)` (rótulos Hoje/Ontem/Outros no
  fuso de São Paulo), `pageWindow(page, pageCount)` (reticências), `activeFilterCount(filters)`
  (período ≠ 7 dias, turno, item, situação ≠ todas; `range` conta mesmo que cubra 7 dias) e
  `avatarTilt(row.key)` (estável, −4° a 4°).

## 6. Telas e componentes

Os px abaixo vêm das capturas de referência e de `medidas.md`. O shell (sidebar 280px, header 76px,
conteúdo de x=320 a x=1400) já está pronto e não muda.

### 6.1 Cabeçalho e botão de filtros

- Hero com padding `28px 0 32px` (12/24 no celular), gap 28 (20 no celular).
- `h1` "Passagens" em Satoshi 900 **72px**/68,4, `letter-spacing: -2,88px` a 1440; **60px** quando a
  área útil for < 900px (`@container/main`, como no Início); **44px**/41,8 a 390. Descrição em Geist
  17px/25,5, `--muted`.
- No celular, à direita do `h1`: botão circular de 48px, `--surface`, `SlidersHorizontal` 20px,
  active `scale(.94)`. Com filtros ativos, badge de 20px no canto (top/right −2px), fundo `--btn`,
  texto `--btnInk`, Geist 700 11px e anel de 3px na cor do fundo. `aria-label` "Filtros" ou
  "Filtros (N ativos)"; ícone sem texto ganha tooltip.

### 6.2 Seletor de setor (admin)

- Container rolável `width: fit-content; max-width: 100%`, raio 999, fundo `--seg`, sem scrollbar;
  trilho interno `height: 48px`, padding 4; segmentos com padding `0 20px` (16px no celular),
  Satoshi 15px (14px no celular), peso 700 no ativo, bolinha de 8px com a cor do setor e gap 7px.
- "Todos" não tem bolinha; `aria-label` "Todos os setores", texto visível "Todos".
- Thumb medido (§4.2), sombra `shadow-thumb`, transição `left/width .4s cubic-bezier(.3,1.25,.4,1)`;
  centralizar o segmento ativo com `scrollTo` (nunca `scrollIntoView`), com ramo de movimento reduzido.
- Mantém `chooseSectorAction`, `useTransition`, `useOptimistic`, `query` e `radiogroup`/`radio`.
  Operador não vê o seletor. Com 5 setores, rola (o rótulo "Todos" fica visível como no Início).

### 6.3 Filtros desktop (≥ 860px)

- Linha em flex-wrap, gap 10px, 24px abaixo; sem card e sem "Aplicar filtros". Medidas: período
  330×44 em x=320/y=319,9; pílulas Turno 199×44, Item 181×44, Situação 156×44.
- Período: segmented de 3 partes iguais, fundo `--seg`, padding 4, botões de 36px de altura e
  Satoshi 14px (700 ativo, 500 demais). Rótulos: "Últimos 7 dias", "Últimos 30 dias", "Intervalo".
- Pílulas: 44px de altura, padding `0 14px 0 16px`, `max-width: 320px`; label Geist Mono 11px 500,
  `letter-spacing: .66px`, opacidade .7; valor Satoshi 700 14px com ellipsis; `ChevronDown` 14px
  gira 180° ao abrir. Inativa `--surface`/`--ink`; ativa `--btn`/`--btnInk`.
- Popover: top 52px, min-width 220px (Item 320px), padding 6, raio 22, fundo `--menu`, `--shadow-menu`;
  opções com altura mínima 42px, raio 14, hover `--accent`, `Check` 16px na selecionada (peso 600),
  fonte 14.5px; fechar ao clicar fora. Base UI `Select` (T6).
- "Limpar filtros" aparece só com filtro ativo: botão de texto 44px, `X` 14px, `--muted`, hover `--ink`.
- Intervalo: segunda linha com duas pílulas de 44px (`--surface`), labels mono "DE"/"ATÉ" e
  `<input type="date">` sem borda, Satoshi 700 14px; no escuro, tratar o ícone do calendário com
  `filter: invert(1)` ou `color-scheme` (decidir no pixel). Clamp e limites como hoje.

### 6.4 Bottom sheet (< 860px)

- Botão de filtros abre o sheet; ele fica sempre montado, escondido por `translateY(105%)`, com
  transição `transform .42s cubic-bezier(.2,.9,.25,1)` via `sheetMotion`. Scrim `--color-scrim`,
  tocar fecha.
- Container: left/right/bottom 0, `max-height: 86%`, raio `32px 32px 0 0`, fundo `--surface`,
  `--shadow-sheet`, coluna flex. Alça 40×5, raio 9, `--muted` a 45%, padding `10px 0 2px`.
- Topo: "Filtros" em Satoshi 900 **26px** (medido: caixa 74,1×35 em y=404,8), fechar de 40px em
  `--surface2`; padding `6px 20px 10px`.
- Corpo rolável, padding `8px 20px 20px`, gap 24 entre seções; eyebrow Geist Mono 12px 500,
  `letter-spacing: .72px`, `--muted`, gap 10.
  1. **Período:** segmented de 100% × 44px em `--surface2`, rótulos curtos "7 dias", "30 dias",
     "Intervalo" (13px); no intervalo, grid de 2 colunas com cards de data em `--surface2`
     (raio 18, padding `10px 14px`, label mono, input Satoshi 700 15px).
  2. **Turno / Situação:** chips em flex-wrap, gap 8, 40px desktop / 44px celular, padding
     `0 16px`, Satoshi 700 14px; selecionado `--btn`/`--btnInk`, demais `--surface2`/`--ink`.
  3. **Item:** bloco `--surface2` (raio 22, padding 4), linhas mínimas de 46px, raio 18, `Check`
     16px na selecionada, texto 14.5px/1,35; nomes longos quebram linha; a lista rola (PA-D9).
- Rodapé fixo: `border-top: 1px --line`, padding `12px 20px 22px`, gap 10. "Limpar" 52px em
  `--surface2` com opacidade .45 sem filtro ativo; "Ver N passagens" `flex: 1`, 52px, `--btn`,
  com os textos "Nenhuma passagem", "Ver 1 passagem" ou "Ver N passagens" (`pluralize`). Fecha o sheet.

### 6.5 Resumo e lista

- Resumo: "Período: dd/mm/aaaa a dd/mm/aaaa" em Geist Mono 13px 500, `--muted`, à esquerda;
  "N passagens" em Satoshi 700 15px à direita; linha flex-wrap, 16px abaixo. Medido em y=390,9.
- Grupos com gap 28px. Cabeçalho com padding `0 4px`: rótulo Satoshi 900 22px, `letter-spacing:
  -0,44px`, e data Geist Mono 13px ao lado. "Hoje", "Ontem" ou "{dia da semana}, {d} {mês}" no fuso
  de São Paulo. Um grupo pode continuar na página seguinte e o cabeçalho se repete.
- Card do grupo: `<ul>` em `--surface`, raio 28, padding 6. `<li>` com margem lateral 14px e
  `border-top: 1px --border` a partir da segunda linha; conteúdo flex-wrap, column-gap 14, row-gap 10,
  padding vertical 14. Medido: 1040×72 a 1440; 318×158 a 390.
- Bloco principal (`flex: 1 1 260px`): avatar de 44px em moldura `--frame` (padding 3, raio 15,
  inclinação estável por linha); sem pessoa e sem rascunho, tile tracejado (`2px dashed --muted`,
  opacidade .6). Linha 1: nome do turno Satoshi 700 17px e horário Geist Mono 12px 500 `--muted`
  ("06:00–14:00"); em "Todos", chip de setor de 22px, `--surface2`, bolinha 7px, Geist Mono 11px.
  Linha 2: Geist 13.5px `--muted` — "Entregue por {nome} às {HH:MM}", "Rascunho salvo às {HH:MM}
  por {nome}" ou "Ninguém entregou este turno" (P36).
- Selos: situação 26px, padding `0 11px`, Geist 600 12.5px, ícone 13px, com `situationLabel`;
  "Corrigida" com fundo `--accent` (PA-D14) e `PencilLine`. Sempre ícone + texto.
- Ação à direita (`margin-left: auto`), 40px desktop / 44px celular: "Abrir" com `ChevronRight` em
  `--surface2` (hover `brightness(1.12)`); "Entregar turno" ou "Continuar passagem" com `ArrowRight`
  em `--btn`/`--btnInk` quando não há passagem e a data está dentro de `MAX_DAYS_BACK`; sem ação se
  mais antiga. `aria-label`s e a regra `minDate` continuam os de hoje.
- Avatar e dados de quem entregou/salvou vêm do servidor (`avatarDataUri` é `server-only`); a linha
  continua Server Component. Só filtros, sheet, picker e dropdowns são `"use client"`.

### 6.6 Paginação

Só com `pageCount > 1`, 32px abaixo da lista, flex-wrap com `justify-between` e gap 16. À esquerda,
"Mostrando {a}–{b} de {total}" em Geist Mono 13px 500 (medido: 156×17); à direita, pílula `--surface`
com padding 5, gap 6 (caixa 428×50). Botões "Anterior"/"Próxima" de 40px, transparentes, hover
`--accent`, desabilitados com opacidade .35 e sem link; no celular, só ícones. Botões numerados de
40×40, Satoshi 700 14px, `tabular-nums`; atual em `--btn`/`--btnInk` com `aria-current="page"`.
Reticências: até 7 páginas, todas; acima disso, 1 + vizinhança + última, com "…" (28px, `--muted`).
No celular, entre as setas, "{p} de {n}" em Geist Mono 13px. Links via `buildPageHref` (`?pagina=`),
rolagem suave do `<main>` ao topo. A variante atual de `Pagination` fica intacta para admin e
`RequestTable`; a numerada é opt-in.

### 6.7 Vazio, sem setor e esqueleto

- Vazio: card `--surface`, raio 32, padding 32 (22 no celular), com avatar genérico de 84px em
  moldura `--frame` de 91px (padding 4, raio 26, rotação −5°), título Satoshi 900 28px, descrição
  Geist 15px `--muted` e botão "Limpar filtros" de 48px `--btn`; paginação some.
- Sem setor ativo / setor inativo: mantidos os `EmptyState` atuais, com o mesmo visual do vazio.
- `PageSkeleton`: título 72px, descrição, barra de filtros com pílulas de 44px e dois grupos com
  cabeçalho e card de 3 linhas de 72px (raio 28, `--surface`). Cache Components: sessão e banco dentro
  do `<Suspense>` da página.

## 7. Interação e acessibilidade

- Filtros: URL é a única fonte; cada controle chama `router.replace` com `buildHistoryHref`, volta à
  página 1 e usa `useTransition` (lista a `.6` de opacidade durante `isPending`). Estado local só para
  dropdown aberto, sheet aberto, rascunho das datas e medição do thumb. Data parcialmente digitada não
  navega. `key` de remontagem do `HistoryFilters` sai ou fica só na linha de datas.
- Setor: `radiogroup`/`radio`, `aria-checked`, `aria-label` "Todos os setores"; thumb centraliza o
  ativo com `scrollTo` e movimento reduzido; `useOptimistic` mantém o reponsivo durante a action.
- Dropdowns: semântica de `Select`, foco preso, Esc e clique fora fecham; opção selecionada com
  `aria-selected`/`Check`. Chips do sheet são `radio`; `aria-modal` e foco preso do `Sheet`.
- Controle só com ícone (filtros, fechar, setas no celular) tem `aria-label` **e** tooltip.
- Paginação: `aria-current="page"`, desabilitados sem link, rolagem suave ao trocar de página.
- Toque: alvo mínimo 44px abaixo de 860px em todos os controles novos; badge de contagem não é
  controle (o botão tem 48px).
- Tema claro e escuro em toda peça; nenhuma cor crua; todos os pares já medidos passam AA.

## 8. Erros e limites

| Situação | Comportamento |
|---|---|
| Nenhuma passagem | card do §6.7, sem paginação; "Limpar filtros" sempre presente |
| Zero passagens com filtros ativos | o mesmo card; a contagem do botão de filtros atualiza |
| Poucas passagens | lista sem paginação (`pageCount <= 1`) |
| Item com nome longo / até 200 itens | quebra linha na lista do sheet; a lista rola, sem busca |
| Período > 93 dias, datas trocadas, futuro | clamp atual do servidor; a URL devolvida é mostrada no resumo |
| Turno/item inexistente, de outro setor ou em "Todos" | vira "todos os turnos"/"todos os itens", como hoje; "(inativo)" mantido (PA-D10) |
| "Todos os setores" | some Turno e Item; chip de setor em cada linha |
| Operador | não vê seletor e é forçado ao próprio setor no servidor |
| Setor inativo / nenhum setor | `EmptyState` atual com visual do vazio |
| Rascunho sem `updated_by` | linha mostra "Ninguém entregou este turno"; sem avatar de salvador |
| Passagem mais antiga que `MAX_DAYS_BACK` | sem ação (regra atual) |
| Cinco setores no seletor | trilho rola, "Todos" visível, thumb medido e centralizado |
| Hidratação | rótulos de dia e inclinação vêm do servidor; nada de `Date.now()`/`Math.random()` no cliente |

## 9. Testes (`code-standards.md §7`)

- **Puros:** `groupHistoryByDay` (vazio, um dia, mesmo dia na página seguinte, Hoje/Ontem/outros,
  virada de mês e ano), `pageWindow` (1, 2, 7, 8, 20, último/penúltimo, reticências),
  `activeFilterCount` (cada filtro, combinações, padrão 0, `range` de 7 dias conta),
  `avatarTilt` (estável, limites ±4°).
- **Banco (PGlite):** `listHandoverHistory` devolve cor, horários, id de quem entregou e dados do
  rascunho; `pageSize` 20; página fora do intervalo clampada; rascunho sem `updated_by`; operador
  forçado ao próprio setor; paridade com dashboard e CSV verde; `resolvePage` com padrão 50 nos admins.
- **Componentes:** `HistoryFilters` (cada controle gera a URL certa e volta à página 1, "Limpar" só
  com filtro ativo, `(inativo)`), `HistoryFiltersSheet` (abre/fecha por scrim, X e Esc, contagem,
  "Ver N"), `PeriodSegmented`, `FilterPill`, `Select` estilizado, `HistoryRowItem` (5 variações +
  `showSector` + `minDate` + `aria-label`s), `Pagination` numerada (reticências, desabilitados,
  `aria-current`, compacta) e a antiga intacta, `SectorPicker` `fit` com medidas simuladas em jsdom,
  vazio, esqueleto. Erro, limites e permissão negada sempre, não só o caminho feliz.
- **E2E:** filtros aplicam na hora e preservam setor, paginação a 390px, sheet a 390px, guarda de
  44px com os controles novos (inclusive o botão de filtros), tema claro/escuro. Guarda de hidratação
  não pode acusar ids `_r_` onde deve haver `_R_`.
- **Guardas que seguem verdes:** cor crua, `themeContrast`, `chartPalette`, `motionUsage`,
  `mutedBackground`, `uiRegistryDoc`, `pendenciasDoc`, `routeStructure` (espelho `@detalhe`),
  `actionsGuards`, `touchTargets`.

## 10. Verificação visual (pixel perfect)

1. **Referência:** as 12 cópias de `.git/sdd/visual-passagens/proto/`, renderizadas no Chromium e
   capturadas em `ref/` (26 imagens: 12 × 1440×900, 12 × 390×844 e 2 × 820×900). Os nomes, e-mails
   e textos operacionais são os do vocabulário inventado; a lista de nomes global barra qualquer
   termo do protótipo (`pre-commit` via `visual:names --staged`).
2. **App:** `next dev` no **localhost:3202** com `. scripts/visual/env.sh` e banco visual PGlite na
   54332. Nunca a 3000. O seed de pixel de Passagens reproduz as linhas do protótipo com dados
   inventados e datas relativas a `now`. **Antes dos pares, corrigir o item 12 do mapa**: o snapshot
   da pendente no seed diz um turno diferente do `others[0]` escolhido, e os horários do seed geral
   são incoerentes com os turnos — com teste.
3. **Pares base** (cada um nos dois temas, 1440×900 e 390×844):
   `varias-admin`, `varias-operador`, `poucas-admin`, `poucas-operador`, `vazio-admin`,
   `vazio-operador`. Os estados `varias-admin` também entram a **820×900** (terceira largura, perto
   do corte de 860px). Um par com a sidebar recolhida.
4. **Estados de interação** (com passos explícitos dos dois lados):
   - dropdown de Situação aberto (1440, escuro) — clique na pílula;
   - filtros ativos com pílulas invertidas e "Limpar filtros" (1440, escuro);
   - intervalo com as duas datas (1440, claro);
   - paginação nas páginas 1 e 3 (1440, escuro) e compacta (390, escuro) — o estado "Várias" de
     7 dias tem 19 linhas e **não** pagina; usar o período de 30 dias (>20 linhas) e clicar na página 3;
   - bottom sheet fechado/aberto (390, escuro) e aberto com filtros ativos + intervalo (390, claro);
   - badge de contagem no botão de filtros (390, claro);
   - "Todos os setores" com o chip de setor nas linhas (1440, escuro).
5. **Máscaras:** rótulos de dia ("Hoje"/"Ontem") e datas do cabeçalho, faixa "Período: …", contagem
   quando depender do seed, horário do rascunho e qualquer texto derivado de `now`. O `patch` copia do
   app para o protótipo os valores que dependem do relógio (padrão `readShift`/`writeShift` do Início)
   antes de medir; as máscaras cobrem o que não dá para igualar.
6. **Comparação:** caixas, tipografia, cor, raio, padding e transform por elemento; corrigir até
   sumir ou registrar o resíduo com motivo (anti-aliasing, contorno do "Corrigida" PA-D14, 44px no
   celular PA-D5). Meta 0,1–0,2% por par. Mexeu em peça compartilhada (`Segmented`, `Badge`,
   `Pagination`, tokens)? Rerodar os pares da tela dona (Início e admin).

## 11. Documentos a atualizar

- `ui-tokens.md`: `--menu`, `--shadow-menu`, `--shadow-sheet`, `Badge lg` 26px e as tabelas de contraste.
- `ui-rules.md`: 44px abaixo de 860, tooltip dos controles só com ícone e chip de setor.
- `ui-registry.md`: `Segmented`, `PageHero` se extraído, `FilterPill`, `FilterSheet`, `ChipGroup`,
  `CheckList`, `SwitchRow`, `FiltersButton`, `DateRangeField`, `HistoryDayGroup`, `SectorChip`,
  `EmptyCard`, `Pagination` numerada e o histórico datado das peças tocadas.
- `library-docs.md`: Base UI `Select` e a exceção das sombras na regra "nada usa sombra".
- `architecture.md`: ADR com as decisões PA-D12/13/extra e os campos novos de `HistoryRow` (sem migração).
- `pendencias.md`: **P34** ganha `Atualização` datada (horário atual do turno); **P36** ganha
  `Atualização` (o "salvo por" do rascunho fica visível); **P61 item 3** é fechado com `Atualização`
  e muda de seção. Pendências novas entram como `Aberto, não triado`.
- `progress-tracker.md` e `memory.md`: estado da obra e handoff entre sessões.

## 12. Riscos

1. **Latência no sheet:** cada escolha dispara `router.replace` e uma consulta com `count(*)` + geração
   de dias. Mitigar com estado otimista nos chips e `isPending` visível; medir no piloto. Se o piloto
   mostrar lentidão, migrar só o sheet para "confirmar" (T5).
2. **Hidratação:** inclinação e rótulos de dia não podem vir de relógio/randômico no cliente.
3. **Medição do thumb:** SSR sem medida pode dar salto único; esconder até medir. jsdom devolve 0 em
   `offsetLeft/offsetWidth` — simular nos testes.
4. **Custo dos avatares:** data URI por linha (20 linhas); medir o peso da página e deduplicar as sementes.
5. **`Pagination` compartilhada:** cinco telas de admin e `RequestTable` dependem da variante atual;
   a numerada é opt-in e os testes "Página 2 de 3" continuam.
6. **Reescrita de testes:** `HistoryFilters`, `HandoverHistory`, `HistoryRowItem`, `SectorPicker` e
   `Pagination` mudam; revisar em vez de só ajustar, para não esconder regressão.
7. **Item 12 do mapa:** corrigir o seed visual antes dos pares, senão a paginação e a ordem das linhas
   ficam comparando dados diferentes.
8. **Sem migração:** qualquer mudança de schema nesta branch é erro de escopo.

## 13. Critério de pronto

- [ ] A spec revisada contra README, `mapa-atual.md`, `medidas.md`, `decisions.md` e as regras do repo.
- [ ] Aprovada pelo dono e commitada como `docs(spec):`.
- [ ] Os pares da §10 batem nos dois temas e nas três larguras, com resíduos explicados.
- [ ] `check-types`, `lint`, `test`, `build` e `test:e2e` verdes; CI verde no PR.
- [ ] Documentos da §11 atualizados; pendências P34/P36/P61-3 com `Atualização` datada.
- [ ] Nenhum nome, e-mail, screenshot ou texto operacional do handoff no git.
