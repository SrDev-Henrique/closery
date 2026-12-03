# Visual Passagens: fechamento (spec de design)

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

Data: 2026-12-01 · Branch: `feat/visual-passagens-fechamento` (base `2fef58b`) · Handoff #2
(`design_handoff_passagens/`). Processo: `/handoff-visual`, passo 3 do plano aprovado pelo dono em 2026-11-30.
Pendência: **P120**.

Esta spec complementa a de 2026-11-28 (`2026-11-28-visual-passagens-design.md`), que continua valendo para o desenho da
tela, **salvo o que a §2.4 e a §4.3 desta spec mudam**. Aqui está o que falta para a tela chegar ao handoff, às regras do
projeto e ao roteiro das peças compartilhadas. A base é a auditoria de 2026-11-30 (achados PA-01 a PA-29), conferida de
novo contra a `main` de hoje: o hotfix (PR #15) e o passo 2 (PR #16) fecharam PA-01, 02, 03, 09, 11 e 23.

## 1. Objetivo

Fechar `/passagens` em cima do que existe, sem reescrever a tela:

- os defeitos que a pessoa vê ou sente: o `h1` menor que o handoff nas larguras de notebook, nenhum retorno visual
  enquanto o filtro carrega, o Intervalo do desktop com a pele e o lugar errados, o menu que cobre o gatilho, o selo de
  28px, o thumb do seletor que cresce da borda a cada carga, o rótulo do setor escolhido ilegível antes de medir, as
  setas da paginação com 40px no celular, controles só com ícone sem tooltip, a data que navega a cada dígito e o HTML
  de 846 KB com 20 linhas;
- as peças que o roteiro manda nascer aqui, para a E e a G consumirem (§4.3);
- os comportamentos que perderam teste no PR #10 (os casos de PA-16, §9) e os E2E da spec anterior (§9 dela);
- o que o PR #10 pulou: pixel, legibilidade, revisão final, documentos e portão.

**Regra de ouro:** se aumenta o atrito de quem passa ou recebe o turno, está errado. O retorno imediato dos filtros
(estado otimista e a lista a .6) é o item que mais pesa para quem filtra no celular.

**O protótipo manda no valor fino.** Os px vêm das cópias renderizadas em `.git/sdd/visual-passagens/proto/` e das
medidas em `medidas.md` (2026-11-28) e `medidas-fechamento.md` (2026-12-01, estados de interação). As screenshots são
reduzidas.

## 2. Decisões

### 2.1 Do dono nesta abertura (`decisions.md`, 2026-12-01)

| # | Decisão | Efeito |
|---|---|---|
| PF-D1 | Setores em **ordem alfabética em todas as telas** | sai o `COLOR_ORDER` (e o sort por cor) de `HandoverHistory`; o seletor usa a ordem de `listActiveSectors` (`lower(name), id`); a cópia do protótipo é reordenada fora do git para o par |
| PF-D2 | Avatares das linhas por uma **rota GET autenticada com cache longo** (T11), só na lista de Passagens | a página volta a uns 230 KB de HTML com 20 linhas; o Início segue com data URI |

### 2.2 De engenharia (ciência do dono)

| # | Decisão | Por quê |
|---|---|---|
| PF-E1 | O thumb `fit` anima por `transform` com `MOTION_SPRING.thumb`, não pela transição de `left/width` do README | `ui-rules.md §9` (só `transform`/`opacity`, só tokens, nada anima na carga); a mola `thumb` foi desenhada para imitar a curva do protótipo |
| PF-E2 | Nascem aqui as peças da §4.3. Ficam para a primeira consumidora: `SwitchRow` e o modo link do `Segmented` (E), `ShiftSelect` sobre `ui/select` e o `tone` do `EmptyCard` (D), e a troca das cópias do campo de data do Dashboard e de Solicitações pelo `DateRangeField` (G e E) | peça sem consumidor não tem teste de uso; o roteiro §3 continua: a seguinte só acrescenta a variante |
| PF-E3 | A escala do `Button` fica com os nomes que já existem (`pill` 48, `pill-md` 52, `pill-lg` 56, `icon-pill` 44) | renomear agora mexe em telas da D sem ganho; o registro passa a descrever a escala real |
| PF-E4 | O cartão de raio 28 é classe (`rounded-[28px] bg-card`), com padding por uso | os três usos (grupo do dia, rail da D, grupo da E) têm elemento e padding diferentes |
| PF-E5 | O campo de data ganha só `max` = hoje; sem `min` | o servidor aceita qualquer início e corta a janela em 93 dias (`parseRange`); um `min` fixo esconderia o histórico antigo |
| PF-E6 | O esqueleto não desenha o seletor de setor | o fallback do `Suspense` não sabe o papel; o operador, que é quem mais usa a tela, nunca vê o seletor. O admin vê o seletor aparecer (desvio da §2.4) |
| PF-E7 | Solicitações continua com 50 por página até a E | a E adota `OPERATION_PAGE_SIZE` com a tela dela |
| PF-E8 | Em "Todos os setores", Turno e Item somem da barra, como o README diz e o app já faz | o protótipo os mantém por simplificação; resíduo de pixel declarado |
| PF-E9 | Chips da folha e setas da paginação com 44px no celular | T7 |

### 2.3 Já decididas (não reabrir)

As da spec anterior (§2.1 e §2.2): PA-D1 a PA-D14, PA-Dextra, T4 a T8, T11, T17 e T18. Em especial: filtros na hora
com `router.replace` (T5), URL como única fonte (PA-D8), Base UI `Select` (T6), 44px abaixo de 860px (T7), selo de 26px
com `Badge size="lg"` (PA-D13), `CircleSlash` (PA-D4), "Corrigida" com fundo `accent` (PA-D14). O Intervalo abre na
última semana (regra "formulário nunca em branco"); as datas fixas do protótipo (01/11 a 27/11) são dado dele, não
desvio.

### 2.4 Desvios declarados (somam-se aos da spec anterior §2.3; o `pixel.md` registra cada um)

| Protótipo / README / spec anterior | Implementação | Motivo |
|---|---|---|
| Thumb com `transition: left/width .4s cubic-bezier(.3,1.25,.4,1)` | `transform` com `MOTION_SPRING.thumb`; primeira medida e remedidas sem animação | PF-E1 |
| Thumb sem deformação durante o deslize | o `scaleX` deforma levemente as pontas por ~0,4 s na troca; o repouso é igual | custo do FLIP sem `layout` (o projeto carrega só o `domAnimation`); se a revisão visual reprovar, mola sem sobra só no `scaleX`, nunca animar `borderRadius` |
| Em "Todos", Turno e Item na barra | somem | PF-E8 |
| Chips da folha de 40px; setas da paginação de 40px (46 de largura) no celular | 44px | PF-E9 |
| Input de data da folha em Satoshi 700 15px | 16px (pele `card`, só na folha; a pílula do desktop fica em 14px) | o iOS não dá zoom em campo de 16px ou mais (regra do `Input` no `ui-registry.md`); o cartão pode divergir 1 a 2px dos 61 do protótipo |
| Setores na ordem da paleta | ordem alfabética | PF-D1 |
| Avatar das linhas como data URI | URL curta da rota de avatar | PF-D2 |
| Esqueleto com o seletor de setor | sem ele; o admin vê o seletor aparecer (~80px) | PF-E6 |
| Spec anterior: rolagem do `<main>` ao trocar de página | rolagem da **janela** (o app não rola o `<main>`, roteiro §3.2) | o shell do app |
| Spec anterior: `HISTORY_PAGE_SIZE` em `features/handovers/limits.ts` | `OPERATION_PAGE_SIZE` em `features/admin/pagination.ts` | roteiro §3.1 (T4) |
| Reticências da paginação | sem par de pixel (o protótipo tem no máximo 5 páginas); estilo lido do código do protótipo e provado por teste | dado do protótipo |

## 3. Escopo

**Entra:** tudo o que a §6 lista, as extrações da §4.3 (cada uma num commit `refactor` antes da mudança que a usa), a
rota de avatar (§5.2), os testes da §9, a verificação visual da §10 e os documentos da §11.

**Não entra:** regra de negócio, `parseHistoryFilters`/`buildHistoryHref` (salvo a extração da função de corte da
janela, §6.3, sem mudar o resultado), limites de data, paridade com Dashboard e CSV, schema ou migração; as telas D a G
(o `PageHero` muda o tamanho do `h1` delas, §6.1, e nada mais); o `Greeting` do Início; o `EmptyState` do admin volta a
ser o de antes do PR #10.

**Migração:** nenhuma.

## 4. Fundação

### 4.1 Tokens e contraste

Nenhuma cor nova: `--menu`, `--shadow-menu` (já com `var(--border)`), `--shadow-sheet` e `shadow-thumb` existem. Os pares
de `medidas.md` passam nos dois temas. O guarda `themeContrast.test.ts` ganha os pares novos desta spec, nos dois temas:

| Par | Onde |
|---|---|
| `foreground` sobre `seg` | rótulo do setor marcado **antes** da medida do thumb (PA-08) |
| `muted-foreground` sobre `card` | rótulo mono "DE"/"ATÉ" da pílula de data |
| `foreground` a 70% sobre `card` e `primary-foreground` a 70% sobre `primary` | rótulo mono das pílulas de filtro, inativa e ativa (a opacidade .7 vira constante lida pelo guarda) |
| `foreground` sobre `menu` (opção marcada em 600) | popup do `Select` (já medido: 11,67 e 17,21) |
| `primary-foreground` sobre `primary`, com o anel `background` | selo de contagem do botão de filtros |

Ícone do calendário no escuro: regra no `globals.css`
(`.dark input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1) }`), nunca inline.

Movimento: `PRESS_SCALE_ICON = 0.94` (botão de ícone de 48px do handoff, README §1) entra em `src/lib/motion.ts`, ao lado
do `PRESS_SCALE`; o popup do `Select` ganha um preset puro (como o `sheetMotion`), com o ramo reduzido.

### 4.2 Formas e primitivos

- **`Badge size="lg"`**: 26px, padding `0 11px`, Geist 600 12.5px, `gap-1.5`, ícone `[&>svg]:size-[13px]!` (com o `!`,
  como o `size-3!` de hoje). `text-xs`, `gap-1` e `[&>svg]:size-3!` saem da base e vão para os tamanhos `default` e `md`
  (sem mudar o que eles desenham), para o `lg` não depender da ordem do `cn`.
- **`ui/select`** (`medidas-fechamento.md` §2 e §3):
  - gatilho: 44px, padding `0 14px 0 16px`, gap 8, `max-w-[320px]` com reticências, largura pelo conteúdo (sai o
    `minWidth` fixo do gatilho);
  - chevron de 14px que gira 180° com o popup aberto, por `m` com token (ramo reduzido: troca na hora);
  - `Positioner` com `side="bottom"`, `align="start"`, `alignItemWithTrigger={false}` e `sideOffset={8}`: o popup fica
    **52px abaixo do topo do gatilho** (44 + 8) e não cobre o gatilho;
  - popup com largura mínima de **232px** (Item: **332px**) em border-box, ou seja, 220 (320) de conteúdo mais o padding
    de 6 de cada lado; a prop `minWidth` do componente vira `popupMinWidth` (220 ou 320, aplicada já com o padding);
    raio 22, `bg-menu`, `shadow-menu`, 1px entre as opções;
  - opção: 220×42, raio 14, padding `0 14px 0 10px`, gap 10, Geist **14.5px**; a marcada em **600**; o `Check` de 16px
    fica reservado em todas (`ItemIndicator keepMounted`, invisível por `opacity-0` nas não marcadas, nunca `hidden`),
    para o texto não andar;
  - entrada e saída com Motion (preset puro: escala e opacidade a partir de `--transform-origin`, mola `panel`; a saída
    por opacidade, que o Base UI espera; ramo reduzido só com fade); o portal sem `keepMounted`.
- **`Segmented layout="fit"`** (PA-07, PA-08):
  - mede num `useLayoutEffect` (antes da pintura), com `getBoundingClientRect` contra o **trilho** (o filho que rola,
    não o `radiogroup`): `left = caixa.left − trilho.left`, `width = caixa.width`; `left`/`width` sem transição;
  - a troca anima por FLIP com dois `useSpring` (`x` e `scaleX`, `MOTION_SPRING.thumb`, `originX: 0`): no meio do voo
    parte do visual atual (`x.jump(visualLeft − novoLeft)`, `scaleX.jump(visualW / novoW)`, depois `set(0)` e `set(1)`);
  - a primeira medida, `document.fonts.ready` e o resize pulam direto (`jump`); ramo reduzido sem animação;
  - o rótulo marcado só usa a tinta do thumb quando o thumb está visível (medido); antes, fica em `foreground` sobre
    `seg`. A troca de cor do rótulo acompanha o thumb pela mesma regra do ramo `equal`;
  - o ramo `equal` (Início) não muda: o que for comum aos dois layouts fica igual, e o que mudar vai só para o ramo `fit`.
- **`Segmented`, props aditivas** (padrão = o de hoje, então o Início e o `segmented.test.tsx` não mudam):
  `size` (`"md"`: trilho de 48 e alvo `max-md:-my-0.5 max-md:h-11`; `"sm"`: trilho de 44 e alvo `-my-1 h-11`),
  `itemClassName` (corpo, peso, padding) e `focusRing` (`"item"`: o `ring-inset` de hoje; `"pill"`: o anel só na pílula,
  pelo `after:` do PR #16). A largura vem por `className` (`w-[330px]` ou `w-full`).
- **`PeriodSegmented`** passa a ser o `Segmented layout="equal" size="sm" focusRing="pill"` com as peles do Período:
  desktop 330×44 em `seg`, rótulos de 14px; folha 100%×44 em `accent`, rótulos curtos de **13px**, alvo de 44px com o anel
  só na pílula. O thumb desliza com a mola do `equal`, como o seletor do Início.
- **`FiltersButton`**: `PressButton` ganha a prop `pressScale` (padrão `PRESS_SCALE`; o valor vem de `motion.ts`, nunca
  número no componente); o botão usa `pressScale={PRESS_SCALE_ICON}` e continua sem `aria-haspopup` (com ele o aperto
  some). `aria-label` e tooltip com `pluralize` ("Filtros (1 ativo)", "Filtros (3 ativos)").
- Chips e botões do rodapé da folha apertam com o `PressButton` (0,97).
- **Classes de movimento:** nada de duração, curva ou transição de `left`/`width` literal nas classes dos componentes
  que esta spec toca (`Segmented`, `ui/select`, `HistoryRowItem`); hover de brilho e afins usam token de duração.

### 4.3 Peças compartilhadas (extrações em commits `refactor`)

Cada extração é pura: testes verdes antes e depois, nenhum valor muda, e vem antes da mudança que a usa. Testes que
citam o nome antigo mudam no mesmo commit da extração.

| Peça | De | Para | Consumidores agora |
|---|---|---|---|
| `OPERATION_PAGE_SIZE = 20` | `HISTORY_PAGE_SIZE` em `features/handovers/limits.ts` | `features/admin/pagination.ts` (ao lado de `PAGE_SIZE = 50`) | histórico (`history.ts`, `HandoverHistory`) |
| `pageWindow` | `features/handovers/historyPresentation.ts` | `features/admin/pagination.ts` | `Pagination` numerada |
| `useDebouncedCommit(fn, ms)` (cancela no unmount; `flush()` para blur e Enter) e `DATE_DEBOUNCE_MS = 700` | o efeito de data do `HandoverHeader` (inline) | `src/hooks/` e `features/handovers/limits.ts` | `HandoverHeader`; depois o `DateRangeField` |
| `FiltersButton` | `passagens/` | `filters/` | `HistoryFiltersMobile` |
| `ChipGroup`, `CheckList` (o `ItemList` de hoje) | funções privadas de `HistoryFiltersSheet` | `filters/` | a folha |
| `FilterSheet` (alça, título, fechar, corpo que rola, rodapé fixo "Limpar" e "Ver N") | o casco de `HistoryFiltersSheet` | `filters/` | a folha |
| `SectorChip` | `passagens/` | `app-shell/` | `HistoryRowItem` |
| `EmptyCard` (cartão `card` raio 32, padding 32/22, avatar em moldura girada −5°, título 28, texto 15, ação; `avatarSize` com padrão 84) | a variante `visual="card"` do `EmptyState` do admin | `app-shell/` | os três vazios de `HandoverHistory`; o `EmptyState` do admin perde a variante |
| `DashedTile` (`2px dashed` em `muted-foreground`, opacidade .6, `size`, filho opcional, inclinação por prop) | as classes soltas de `HistoryRowItem` | `app-shell/` | `HistoryRowItem` (as cópias da D migram na D) |
| `historyOptions` (opções de Situação, Turno e Item, com "(inativo)" e "Todos os …") | copiadas em `HistoryFilters` e `HistoryFiltersSheet` | `features/handovers/` (puro) | barra e folha |
| `clampHistoryRange(from, to, today)` (ordena, corta o futuro e a janela de 93 dias) | dentro de `parseRange` | exportada de `historyFilters.ts`, usada por `parseRange` | servidor; depois o `DateRangeField` |

Depois das extrações, a peça muda em commit de feature ou de fix. A correção do `emptyPage().pageSize` (§5.1) é um `fix`
à parte, depois da extração do `OPERATION_PAGE_SIZE`.

## 5. Dados

### 5.1 Histórico

Sem campo novo. Uma correção: `emptyPage()` devolve `pageSize` 50 (`PAGE_SIZE`) enquanto a lista devolve 20; passa a usar
`OPERATION_PAGE_SIZE`.

### 5.2 Rota de avatar (PF-D2)

- Caminho **`/api/avatar/v1/<semente>`** (`src/app/api/avatar/v1/[seed]/route.ts`): o `proxy.ts` não redireciona `/api`,
  e o `v1` muda se o estilo mudar. Só `GET`; forma do handler do Next 16 (`RouteContext`, `await ctx.params`), conferida em
  `node_modules/next/dist/docs/`.
- Autentica com `getAuthz()` como primeira instrução: sem sessão (sem cookie ou cookie inválido) devolve **401** com
  `Cache-Control: private, no-store`, sem `Location`. O `requireUser()` não serve (ele redireciona). O guarda
  `routeHandlersAuth.test.ts` passa a aceitar esse padrão (`getAuthz` + 401 como primeira instrução) no mesmo commit; o
  resto da regra fica (só GET, sem `use cache`, autenticação antes de qualquer trabalho).
- A semente precisa ser conhecida: o id de um usuário existente ou uma das sementes fixas de arte (a do vazio). O resto
  devolve **404**; formato inválido (vazia, mais de 64 caracteres, fora de `[A-Za-z0-9_-]`) devolve **400**. Assim o cache
  de SVGs do processo não cresce com sementes arbitrárias.
- Responde o SVG cru (`avatarSvg(seed)`, nova em `avatar.ts`; `avatarDataUri` passa a derivar dela) com
  `Content-Type: image/svg+xml; charset=utf-8` e `Cache-Control: private, max-age=31536000, immutable`. Um GET que lê a
  sessão é dinâmico com Cache Components, então o `Cache-Control` explícito é o que vale. O CSP do projeto não restringe
  `img-src` (só `frame-ancestors`).
- `HistoryRowItem` e os vazios de Passagens usam a URL; o `<img>` mantém `alt=""` e o tamanho. Nenhum `avatarDataUri`
  por linha. O `avatarMap(ids)` do roteiro não nasce: a rota o substitui nas listas (registro no `architecture.md`).
- **Critério:** HTML cru de `/passagens` com 20 linhas **até 300 KB**, medido antes e depois e registrado em `pixel.md` e
  na pendência, com o gzip, o brotli e o número de requisições de avatar (uma por pessoa distinta; zero numa segunda
  visita).
- **Nota de 2026-12-01 (fechamento):** o código e o teste seguem o critério da T11, não o do HTML total: nenhum avatar embutido na lista
  e a soma dos data URIs da página abaixo de 300 KB. O HTML total fica registrado como anotação, porque o avatar de quem está logado
  no cartão da barra lateral (data URI de 12 a 38 KB, duas vezes: HTML e RSC) o faz variar de cerca de 250 a 320 KB (P126).

## 6. Telas e componentes

Os px abaixo valem a 1440 (desktop) e a 390 (celular). O shell não muda.

### 6.1 Cabeçalho (`PageHero`) e espaçamentos (PA-05, PA-19)

- `PageHero` ganha a fórmula do `Greeting`: `h1` Satoshi 900 **72px**, **60px** com área útil abaixo de 900
  (`md:@max-[899px]/main`), **44px** abaixo de 860 (`max-md`), `leading 0.95`, `-0.04em`, `break-words`. Isso corrige
  também o `h1` de `NewHandover`, `HandoverDetail` e Solicitações, que usam o `PageHero`.
- `PageHero` ganha um espaço de ação **à direita do `h1`**, centrado na linha dele, com a descrição em largura inteira
  embaixo (celular: o botão de filtros, README §1 e screenshot 13). Ele aceita `className` para o padding de cada tela;
  o padrão de hoje (`pt-6`) não muda para as outras telas.
- Passagens troca o `Header` local pelo `PageHero` e reproduz as distâncias medidas (`medidas.md`,
  `medidas-fechamento.md` §9):
  - topo do conteúdo → `h1`: 28px no desktop, 12px no celular; título → descrição 14px;
  - descrição → seletor de setor: 28px (20 no celular);
  - seletor → barra de filtros: **32px** no desktop; no celular (sem barra) seletor → resumo: **24px**;
  - operador (sem seletor): descrição → barra 32px no desktop; descrição → resumo 24px no celular;
  - barra de filtros → resumo: medido da caixa da barra até a caixa do texto do resumo, como no protótipo; resumo →
    lista 16px; entre grupos de dia 28px; lista → paginação 32px (o `mt-8` da `Pagination` não soma com o gap; o ajuste é
    só da variante numerada, o admin não muda);
  - linhas de filtro do desktop com 12px entre a linha principal e a do Intervalo;
  - os estados sem setor, setor inativo e nenhum setor usam o mesmo invólucro (sem pular ao trocar de estado).
- O resumo alinha pela linha de base (`baseline`), se o par confirmar.

### 6.2 Seletor de setor (PA-07, PA-08, PA-22)

`SectorPicker layout="fit"` com o `Segmented` corrigido (§4.2). O `COLOR_ORDER` e o sort por cor saem: os setores vêm na
ordem de `listActiveSectors` (PF-D1), com "Todos" **por último** para o admin (nota de 2026-12-01: como no protótipo e no código; o texto antigo dizia primeiro). A centralização do ativo com `scrollTo` continua;
o teste prova o cálculo filtrando as chamadas próprias (roteiro §3.1). O pending da troca de setor alimenta o escopo da
§6.3.

### 6.3 Filtros no desktop e o escopo otimista (PA-10, PA-15, PA-21, PA-04)

- Linha principal: Período (330×44), Turno, Item e Situação (pílulas do `ui/select`, §4.2), e "Limpar filtros" só com
  filtro ativo: botão de texto de 44px, `X` de 14px, `muted-foreground` com hover `foreground`, padding `0 14px`, gap 6.
  "Limpar filtros" passa de `Link` (push) a botão com `router.replace` (T5); o "Limpar filtros" do vazio também.
- **Intervalo:** com o período em "Intervalo", uma **segunda linha**, 12px abaixo da primeira e alinhada à esquerda, com
  duas pílulas do `DateRangeField skin="pill"` (`medidas-fechamento.md` §1): 44px, `bg-card`, padding `0 16px`, rótulo
  Geist Mono 11/500 maiúsculo `muted-foreground` **ao lado** do `<input type="date">` sem borda, gap 10, Satoshi 700 14px.
  As pílulas de Turno, Item e Situação **não descem**.
- **`DateRangeField`** (`filters/`, cliente), duas peles: `pill` (desktop) e `card` (folha: grade de 2 colunas, gap 8,
  cartões `accent` raio 18, padding `10px 14px`, rótulo acima com gap 4, input de **16px**, §2.4). Regras no campo, não no
  consumidor:
  - o rascunho fica local e volta a ler a URL quando ela muda (o `useRangeDraft` do hotfix vira parte da peça);
  - **data completa** = `YYYY-MM-DD` válida com ano de 4 dígitos e ≥ 1000 (exclui os intermediários 0002, 0020 e 0202 da
    digitação no Chromium, sem `min` no HTML);
  - a **pausa de digitação** (`useDebouncedCommit` com `DATE_DEBOUNCE_MS`, §4.3) navega só quando as duas datas estão
    completas **e** já em ordem (De ≤ Até) e dentro do limite (Até ≤ hoje);
  - no **blur** e no **Enter** (`flush`), com as duas completas: ordena as pontas, corta o futuro em hoje e a janela em 93
    dias com `clampHistoryRange` (a mesma função do servidor), mostra o resultado no campo e navega. Assim o campo mostra o
    que a URL terá, e uma data que resulta na mesma URL volta ao valor normalizado;
  - De no futuro: cortado em hoje no campo (o servidor descartaria o intervalo e voltaria a 7 dias; o campo nunca manda
    um intervalo inteiro no futuro);
  - `max` = hoje, vindo do servidor por prop (nunca `new Date()` no render); sem `min` (PF-E5);
  - foco visível: anel de 2px em `ring` no rótulo (`focus-within`), nas duas peles.
- **Escopo otimista e a lista a .6 (PA-04):** um provider cliente envolve o conteúdo inteiro de `HandoverHistory`
  depois da sessão (o hero com o botão de filtros, o seletor, a barra, a folha, o resumo, a lista e a paginação); as
  partes de servidor entram como `children` e continuam Server Components.
  - Ele guarda o `useTransition` e o `useOptimistic` dos filtros (reducer `(_, next) => next`). `apply(patch)` calcula
    `next = {...otimista, ...patch}` (nunca sobre as props do servidor) e, dentro de **uma** `startTransition`, chama
    `setOptimistic(next)` e `router.replace(buildHistoryHref(next, extras))`.
  - Pílulas, chips, thumb do Período e o contador do botão leem o valor otimista; a URL vence quando o servidor devolve
    outro valor.
  - O `SectorPicker` mantém a Server Action, mas a transição dele passa a ser a do escopo (ou ele avisa o início e o fim),
    para a troca de setor também escurecer a lista.
  - Um único wrapper com `data-pending` envolve a **lista e a paginação**: opacidade .6 enquanto a transição dos filtros,
    do setor ou da página está pendente (Motion, `opacity`, token; ramo reduzido instantâneo; nada na carga). O resumo
    "N passagens", o "Ver N" e o contador não escurecem e usam sempre o total do servidor.

### 6.4 Folha de filtros no celular (PA-25, PA-13)

Sobre o `FilterSheet` (§4.3). Mudam:
- Período: rótulos curtos de 13px (§4.2) e, no Intervalo, o `DateRangeField skin="card"` logo abaixo;
- lista de Item (`CheckList`): sem espaço entre as linhas, linha mínima de 46px, raio 18, padding `8px 14px 8px 12px`,
  gap 10, Geist **14.5px**/1,35, `Check` de 16px reservado, a marcada em 600; nomes longos quebram;
- rodapé: "Limpar" e "Ver N" em Satoshi 700 **15px**, 52px; "Limpar" sem filtro ativo fica `aria-disabled` com
  opacidade .45 e não navega (continua focável);
- fechar: tooltip "Fechar filtros" (o alvo de 44 com o círculo de 40 do PR #16 fica);
- chips de 44px (PF-E9) e o aperto do `PressButton`.

### 6.5 Lista (PA-06, PA-26, PA-18)

- Selo de situação de 26px (§4.2) e "Corrigida" no mesmo tamanho.
- `HistoryRowItem` (`medidas.md` e protótipo):
  - o tile tracejado vira `DashedTile` de 44px e **inclina** com o mesmo ângulo do avatar da linha;
  - linha 1 com gap 8 entre nome do turno, horário e chip; as duas linhas do bloco com 3px entre elas; nome do turno com
    `min-w-0 break-words`;
  - horário e data do grupo em peso 500;
  - ação: "Abrir" com gap 6, padding `0 14px 0 16px` e hover `brightness(1.12)` só nele (duração por token); "Entregar
    turno" / "Continuar passagem" com gap 8 e sem o filtro de brilho; ícones de 15px; 40px no desktop e 44 no celular;
  - avatar pela rota (§5.2).
- `SectorChip`: 22px, padding `0 9px`, gap 6, bolinha de 7px, Geist Mono 11/500 (`medidas-fechamento.md` §8); nome de
  setor longo com reticências.

### 6.6 Paginação numerada (PA-20, PA-12, PA-13)

Só a variante numerada muda; a compacta do admin e da Tabela de Solicitações fica igual e continua Server Component (os
testes "Página 2 de 3" continuam). Na numerada, os links e as setas são uma ilha cliente; o resto segue servidor.
- Desktop (`medidas-fechamento.md` §4): "Mostrando a–b de N" Geist Mono 13/500 `muted-foreground` à esquerda; pílula
  `card` com padding 5 e gap 6 à direita; números de 40×40 com **2px** entre eles, Satoshi 700 14px `tabular-nums`; a
  atual em `primary` com `aria-current="page"`; "Anterior"/"Próxima" Satoshi 700 14px, 40px, padding `0 14px 0 10px` /
  `0 10px 0 14px`, gap 6, ícone 16; reticências de 28px `muted-foreground` 700.
- Desabilitada (as duas larguras): `aria-disabled`, focável, sem link e sem `pointer-events-none` (o tooltip abre por
  hover e foco), opacidade **.35** por classe própria.
- Celular (§5): `flex-wrap` com `justify-between`: "Mostrando a–b de N" à esquerda e a pílula à direita (o texto quebra
  acima se não couber); setas só de ícone com alvo de 44 (contra 46×40 no protótipo, §2.4) e tooltip só abaixo de 860;
  "{p} de {n}" em Geist Mono 13 **`foreground`** no meio.
- Trocar de página entra no escopo da §6.3 (lista a .6 até a resposta) e rola a **janela** ao topo: suave, ou na hora com
  movimento reduzido (lido dentro do handler, nunca no render); só em clique primário sem modificador (Ctrl, Cmd, Shift,
  Alt, botão do meio e nova aba seguem o navegador); o Next não rola nesses links.

### 6.7 Vazio e esqueleto (PA-14, PA-24)

- Os três vazios (sem passagem, sem setor, setor inativo) usam o `EmptyCard` com a arte genérica (PA-Dextra), pela rota
  de avatar. O "Limpar filtros" do vazio usa o `apply` do escopo (`replace`).
- Esqueleto com a grade da tela: mesmo invólucro e padding do hero; título com as classes de tamanho do `PageHero`
  (72/60/44) e descrição; o círculo do botão de filtros só abaixo de 860; as pílulas de 44px só a partir de 860; sem
  seletor de setor (PF-E6); resumo; dois grupos com cabeçalho e um cartão de raio 28 com 3 linhas de 72px separadas por
  borda, com a margem de 14 das linhas reais.

## 7. Interação e acessibilidade

- URL como única fonte; estado local só para o que está aberto, o rascunho das datas e a medida do thumb; o valor
  otimista é só a ponte até a URL nova (§6.3). Nenhum `key` remonta os filtros.
- Popup do `Select`: semântica do Base UI (listbox, `aria-selected`, Esc e clique fora fecham, foco volta ao gatilho).
- Tooltip em todo controle só com ícone: botão de filtros (já tem), fechar da folha, setas da paginação no celular (a
  desabilitada inclusive, por isso focável).
- Alvos de 44px abaixo de 860px em todos os controles; o guarda de toque passa a medir a paginação (com mais de 20
  linhas) e as pílulas do Intervalo.
- Foco visível nas pílulas de data, nos chips, nas opções e nas setas, **provado em E2E por estilo computado** (§9).
- Movimento: só `m` e tokens; ramo reduzido em tudo o que se move; nada anima na carga nem na hidratação (o thumb do
  setor aparece no lugar).
- Tema claro e escuro em toda peça; nenhuma cor crua.

## 8. Erros e limites

| Situação | Comportamento |
|---|---|
| Ano parcial ou data incompleta no campo | não navega, nem na pausa; o rascunho fica no campo |
| De > Até | a pausa não navega nem troca os campos; no blur ou no Enter as pontas são ordenadas e navega |
| Até ou De no futuro | cortados em hoje no campo antes de navegar |
| De = Até | 1 dia, válido |
| Intervalo de 93 dias / de 94 dias | 93 passa inteiro; 94 corta o início no campo (a mesma função do servidor, que repete o corte como defesa) |
| Filtro aplicado e o servidor devolve outro valor (turno de outro setor, por exemplo) | a URL vence o otimista; nenhum id aparece na tela |
| Rede lenta ao filtrar, trocar de setor ou de página | a escolha aparece na hora; a lista e a paginação ficam a .6 até a resposta |
| Zero passagens com filtro ativo | o `EmptyCard` com "Limpar filtros"; o contador do botão segue os filtros |
| "Limpar" da folha sem filtro ativo | não navega; `aria-disabled` |
| Rota de avatar sem sessão / semente desconhecida / semente inválida | 401 / 404 / 400; o `<img>` falho não quebra a linha (moldura vazia) |
| 20 linhas / 21 linhas | 1 página, sem paginação / 2 páginas |
| `?pagina=` 0, negativo, não numérico ou acima da última | o clamp de hoje (a primeira ou a última) |
| Nome de turno, de pessoa ou de item longo | quebra linha; a pílula do Item cresce até 320 e põe reticências |
| Nome de setor longo | reticências no chip; o trilho do seletor rola |
| 5 setores | o trilho rola; "Todos" visível; o ativo centralizado |
| Operador | sem seletor; forçado ao próprio setor no servidor |

## 9. Testes (`code-standards.md §7`)

Duas camadas. O **Vitest** (jsdom, sem o CSS do Tailwind) prova comportamento e contrato: navegação, regras do campo,
FLIP e Motion com a `MotionTree`, ramo reduzido, aria, foco preso e devolvido, e a presença das classes. O **E2E**
(Playwright, build de produção) prova o que depende de CSS, por estilo computado ou `getBoundingClientRect`.

- **Restaurar (PA-16)**, adaptados à tela de hoje, em `HandoverHistory.test.tsx` e `HistoryFilters.test.tsx`:
  - `?item=` de item ativo filtra e a pílula mostra o item; "Aplicar" leva item e turno juntos;
  - item e turno inativos vindos da URL aparecem com "(inativo)", e o inativo que ninguém escolheu não aparece; turno sem
    a propriedade `active`;
  - Item depois de Turno, "Todos os itens" como padrão, opções com unidade;
  - `?item=` de outro setor, inexistente ou em "Todos" é ignorado; `?turno=` de qualquer id em "Todos" também (barra e
    folha), sem aparecer nem contar como filtro;
  - setor sem itens não tem a pílula Item; "Todos" sem Turno e Item;
  - troca de setor com turno escolhido mostra os turnos do novo setor com "Todos os turnos";
  - o `query` do seletor de setor é o canônico (sem setor, sem página, sem lixo, P45);
  - **ordem dos setores (PF-D1):** setores cuja ordem alfabética difere da ordem da paleta aparecem na ordem de
    `listActiveSectors` (a mesma do Início), e um setor de cor fora da paleta antiga fica na posição alfabética;
  - Entregues e Esperadas vão para a URL e voltam do parse; a situação inicial vem da URL;
  - turno e situação filtram as linhas;
  - página 999 cai na última;
  - admin sem setor ativo vê o caminho para Setores;
  - voltar o Item a "Todos" tira o item da URL;
  - "Limpar filtros" preserva o setor e usa `replace`.
- **Vitest das peças novas e mexidas:** `DateRangeField` (peles, `max`, data completa, a pausa só com as duas completas e
  em ordem, `flush` no blur e no Enter, ordenação, futuro, corte de 93, volta a ler a URL, URL já cortada com De alargado
  volta ao valor cortado), `useDebouncedCommit` (a pausa cancelada por nova digitação, `flush`, nenhum timer depois do
  unmount; o `HandoverHeader` continua igual), `clampHistoryRange`, `FilterSheet` (abre, fecha por X, véu e Esc, foco
  preso e devolvido ao botão, rodapé, "Ver N" e "Nenhuma passagem"), `ChipGroup`, `CheckList`, `FiltersButton` (selo,
  `pluralize`, tooltip, aperto 0,94 e ramo reduzido), `FilterPill`, `HistoryFiltersMobile`, `EmptyCard`, `DashedTile`,
  `SectorChip`, `historyOptions`, `ui/select` (props do `Positioner`, `popupMinWidth`, `Check` reservado, classe da
  marcada, chevron por `m`, entrada e saída com Motion e ramo reduzido), `Segmented fit` (sem animação na carga, em
  `fonts.ready` e no resize; FLIP na troca; parte do visual atual no meio do voo; ramo reduzido; rótulo marcado sem a
  tinta do thumb antes da medida), `Segmented` com as props aditivas no padrão (o Início igual), `PeriodSegmented` sobre o
  `Segmented`, `Pagination` numerada (Mostrando no celular, números, desabilitada focável com `aria-disabled`, tooltip,
  rolagem ao topo com e sem movimento reduzido e com modificador, a compacta intacta, reticências com 20 páginas),
  `PageHero` (as três classes do `h1`, ação, descrição em largura inteira), `Badge lg` (classes novas; sem `h-7` nem
  `px-2.5`), escopo otimista (valor na hora, dois `apply` seguidos antes da resposta somam os dois filtros, `data-pending`
  no wrapper da lista e da paginação, a URL vence, troca de setor e de página escurecem, "Ver N" do servidor), rota de
  avatar (200 com sessão e os cabeçalhos; 401 sem cookie e com cookie inválido; 404; 400) e `emptyPage().pageSize`.
- **Guardas:** `motionUsage.test.ts` passa a recusar transição de `left`/`width`/`top`/`height` literal em classes em todo
  o `src`, e duração ou curva literais em classes nos arquivos que importam de `motion/react` ou `motion/react-m` (os
  componentes de CSS puro ficam de fora); `themeContrast.test.ts` ganha os pares da §4.1; `routeHandlersAuth.test.ts`
  aceita o padrão da rota de avatar; os de sempre seguem verdes.
- **E2E (`e2e/`), por estilo computado e caixa:**
  - filtros na hora preservando o setor do admin; a lista e a paginação a .6 com a rede atrasada;
  - Intervalo no desktop: segunda linha 12px abaixo, pílulas de 44, Turno/Item/Situação sem descer; a data digitada não
    navega a cada dígito (contando navegações);
  - `h1` (`getComputedStyle(h1).fontSize`) em viewports que cobrem os cortes: 1440 (72), uma com área útil entre 900 e
    1039 (72), uma com área útil abaixo de 900 (60), 861 (60), 859 (44) e 390 (44), com a área útil calculada pela largura
    real da sidebar; em Passagens e numa tela da D que usa o `PageHero`;
  - distâncias do §6.1 por `getBoundingClientRect`, com admin e operador, a 1440 e a 390;
  - popup do `Select`: 52px abaixo do gatilho, 232 (Turno) e 332 (Item) de largura mínima, opção de 220, a marcada em 600;
  - selo: altura 26, `font-size` 12,5, gap 6 e svg 13×13, no de situação e no "Corrigida";
  - foco visível (`box-shadow` diferente de `none` com foco e `none` sem foco) nas pílulas de data, nos chips, nas opções
    e nas setas; opacidade .35 da seta desabilitada e .45 do "Limpar"; `font-size` 16 no input da folha;
  - contraste computado do rótulo do setor marcado antes da medida (JS bloqueado);
  - paginação a 390 (20 por página, setas de 44 com tooltip, links com os filtros, rolagem ao topo);
  - folha a 390 (Ver N, Esc, véu);
  - rota de avatar: sem cookie devolve 401 sem `Location`; com sessão, 200 com `image/svg+xml` e o `Cache-Control`;
  - guarda de toque com mais de 20 linhas e com o Intervalo; hidratação sem ids `_r_` com a folha aberta.
- Erro, limites e permissão negada em cada um, não só o caminho feliz.

## 10. Verificação visual

1. **Configuração de tela:** o rascunho `.git/sdd/visual-passagens/screen.mjs` (Etapa 0.6) é promovido a
   `scripts/visual/screens/passagens.mjs` por uma tarefa do plano, sem nenhum nome. Estados novos (passos que
   interagem nos dois lados): Situação aberta, filtros ativos, Item longo, Intervalo (claro), página 3, paginação no
   celular (páginas 1 e 3), folha com filtros ativos e Intervalo (claro), selo do botão (claro), "Todos os setores" e
   `varias-admin` a 820 (os dois temas); mais um estado com a sidebar recolhida.
2. **Seed:** o estado de 30 dias reproduz as linhas do protótipo (88 passagens, 5 páginas: dia, turno, situação,
   pessoa inventada e horários), e o "Todos" tem linhas nos setores que o protótipo mostra; as contagens que dependem
   do filtro do protótipo (que não filtra de verdade) ficam mascaradas e declaradas.
3. **Cópia do protótipo:** os setores reordenados em ordem alfabética (PF-D1), fora do git.
4. **Pares:** os base da spec anterior (§10.3) mais os da §10.1, em 1440 e 390 nos dois temas, mais 820; e os do
   Início (o `Segmented` é compartilhado) e das telas da D e da E com o `PageHero` (só o `h1`, conferido por medida).
5. **Meta:** cerca de 0,1 a 0,2% por par, com os resíduos explicados em `pixel.md` (os desvios da §2.4 e da spec
   anterior). Linha de base: `pairs-base.log` (desktop 0,76 a 2,58%; celular 2,33 a 13,10%).
6. **Legibilidade:** `visual:audit` em Passagens a 1440, 820 e 390, nos dois temas, mais as telas de admin (a
   `Pagination` e o `EmptyState` são compartilhados).

## 11. Documentos

- `ui-registry.md`: entradas novas (`DateRangeField`, `FilterSheet`, `ChipGroup`, `CheckList`, `FiltersButton` no lugar
  novo, `EmptyCard`, `DashedTile`, `SectorChip` no lugar novo, `useDebouncedCommit`) e as corrigidas (`FilterPill`,
  `Badge`, `Segmented`, `PeriodSegmented`, `HandoverHistory`, `HistoryFilters`, `HistoryRowItem`, `EmptyState`,
  `Pagination`, `PageHero`, `ui/select`, `Button` com a escala real), cada uma com `Histórico` datado.
- `ui-tokens.md`: `Badge lg` 26px, `PRESS_SCALE_ICON` e o preset do popup.
- `ui-rules.md`: chip de setor, tile tracejado, cartão de raio 28 como classe, popup 52px abaixo do gatilho.
- `library-docs.md`: a rota de avatar (caminho em `/api`, `getAuthz` + 401, cache, semente conhecida) e o `Select`
  (posição do popup, `keepMounted` do indicador).
- `architecture.md`: registro das decisões PF-D1, PF-D2 e PF-E1 a PF-E9, e que a rota de avatar substitui o
  `avatarMap(ids)` do roteiro nas listas (a D, a E e a F usam o `UserAvatar` com a URL da rota).
- A spec e o plano de 2026-11-28 ganham no topo um aviso apontando para esta spec e para a auditoria (PA-29).
- `pendencias.md`: P120 resolvida (muda de seção, com `Atualização`); P61 item 3 com `Atualização` (o `?turno=` saneado
  com testes); P34 e P36 conferidas; P121 e P122 ganham `Atualização` com o que nasceu aqui para a D, a E e a G (troca
  das cópias do campo de data pelo `DateRangeField`, `ShiftSelect` sobre `ui/select`, `DashedTile`, `SwitchRow`); o que
  sobrar vira pendência nova como "Aberto, não triado".
- `progress-tracker.md` e `memory.md`.

## 12. Riscos

1. **Escopo otimista em volta de Server Components:** as partes de servidor entram como `children` do cliente; se o
   escopo puser `<script>` ou ler `matchMedia` no render acima do `Suspense`, a hidratação quebra
   (`e2e/hydration.spec.ts`).
2. **`PageHero` compartilhado:** o `h1` muda em três telas fora daqui; o padding delas não muda. Conferir por medida.
3. **`Segmented` compartilhado com o Início:** com as props novas no padrão, o comportamento do `equal` não muda; os
   pares do Início rodam de novo.
4. **`Pagination` e `EmptyState` compartilhados com o admin:** só a variante numerada e só Passagens mudam; os testes
   do admin e a legibilidade das telas de admin seguram.
5. **Rota de avatar:** o caminho é `/api/...`, que o `proxy.ts` já ignora; a rota se autentica sozinha e devolve 401.
   Cache `private` e `immutable` com a versão no caminho.
6. **Seed de 30 dias:** reproduzir o gerador do protótipo é trabalhoso; o par da página 3 depende dele.
7. **Reescrita de testes:** o `segmented.test.tsx` e o `badge.test.tsx` afirmam hoje o defeito; trocar a afirmação,
   nunca apagar o caso.

## 13. Critério de pronto

- [ ] Spec revisada e aprovada pelo dono; commit `docs(spec):`.
- [ ] Os achados abertos e parciais da auditoria (PA-04 a PA-08, 10, 12 a 22, 24 a 29) fechados ou registrados como
      pendência com motivo.
- [ ] HTML cru de `/passagens` com 20 linhas até 300 KB, medido e registrado. (Nota de 2026-12-01: o critério é o da T11, sem avatar embutido na lista e a soma dos data URIs abaixo de 300 KB; o HTML total fica anotado, P126.)
- [ ] Os pares da §10 dentro da meta, ou com o resíduo explicado; legibilidade sem achado novo.
- [ ] Revisão final em três lentes feita e os achados tratados.
- [ ] `check-types`, `lint`, Vitest, `test:e2e` e `build` verdes; `visual:names --range=main...HEAD` limpo; CI verde.
- [ ] Documentos da §11 em dia; P120 fechada.
- [ ] Walkthrough didático entregue no fim (`code-standards.md §9`).
- [ ] Nenhum nome, e-mail, screenshot ou texto operacional do handoff no git.
