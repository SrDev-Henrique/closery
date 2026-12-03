# Visual Solicitações, refeita (spec de design)

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

Data: 2026-12-01 · Branch: `feat/visual-solicitacoes-refeita` (base `7a37154`, merge do PR #18) · Handoff #4
(`design_handoff_solicitacoes/`), **README §1 a §7 e §9** (a tela de lista). O §8 (o preview) é da F (T2). Processo:
`/handoff-visual`, passo 4 do plano aprovado pelo dono em 2026-11-30 (D feita; agora E; depois F e G). Pendências que
fecha: a parte da E na **P122**, **P46**, **P50**, **P56** e os itens 1 e 2 da **P61**.

A outra IA só trocou o `h1` pelo `PageHero` (PR #12); o hotfix (PR #15) desfez o colapso dos filtros. A base é o código
de hoje, conferido em `.git/sdd/visual-solicitacoes/mapa-atual.md` (Etapa 0.5, 2026-12-01).

## 1. Objetivo

Levar `/solicitacoes` ao handoff #4, sem tocar nas regras de negócio:

- **cabeçalho** com o `PageHero` (72/60/44), "Nova solicitação" em pílula no desktop e círculo no celular, o seletor de
  setor `fit`;
- **busca sempre visível** e **todos os outros filtros num bottom sheet** em todas as larguras, aplicados na hora; no
  desktop, as **pílulas dos filtros ativos**, removíveis uma a uma;
- **seletor de visão** em `Segmented` (Quadro, Lista, Tabela) com as notas;
- **Quadro** com as três colunas lado a lado (trilho com snap), **arrastar e soltar** no desktop, cartões novos;
- **Lista** agrupada pelos quatro status, com o avatar de quem criou; **Tabela** paginada (20, numerada);
- **vazios** em cartão e o **esqueleto** no layout novo;
- as peças que o roteiro manda nascer aqui: `SwitchRow`, o modo link e o ícone do `Segmented`, a pele desktop do
  `FilterSheet`, `StatusCircle`, `RequestGroupSection` por variante, os tokens `--column` e `--shadow-card`, `UserAvatar` 26;
- o que o PR #12 pulou: pixel, legibilidade, revisão final, documentos e portão.

**Regra de ouro:** se aumenta o atrito de quem passa ou recebe o turno, está errado. Aqui pesam: os filtros aplicam na
hora (sem "Aplicar filtros"), a escolha aparece imediatamente (estado otimista, a lista a .6) e o Quadro responde ao
arrasto sem esperar o servidor.

**O protótipo manda no valor fino.** Os px vêm das cópias renderizadas em `.git/sdd/visual-solicitacoes/proto/` (10
cópias com o mesmo gerador do seed, §10.1) e das medidas da Etapa 0.6 (`medidas/`). Onde o README e o protótipo divergem,
vale o protótipo, e a divergência entra no `pixel.md`.

## 2. Decisões

### 2.1 Do dono

| # | Decisão | Efeito |
|---|---|---|
| Lote 0 | T1 a T20 e SO-D1 a SO-D15, como recomendado | ver §2.3 |
| SD-D1 (2026-12-01) | O cartão arrastado para uma coluna aberta e truncada aparece **no fim dela** na hora; a resposta do servidor reordena | fecha a P46 (`applyMove`) |
| SD-D2 (execução, 2026-12-02) | A **ordem dos cartões nas colunas abertas continua a do app**: a parada há mais tempo no status primeiro, como o Início e a Passagem de turno; o protótipo ordena pela criação, a mais recente primeiro | o desvio entra no `pixel.md`; com a ordem do protótipo, o `quadro-varias-escuro` cairia de cerca de 2,6% para 0,63% (medido no passe do Quadro, depois revertido) |

### 2.2 De engenharia (ciência do dono)

| # | Decisão | Por quê |
|---|---|---|
| SE-E1 | Avatares de quem criou pela rota `/api/avatar/v1/<id>` (`avatarUrl`), inclinação estável por solicitação (`avatarTilt(id)`, SO-D8) | a mesma escolha do dono para as listas (PF-D2) e da D (PD-E1): Quadro e Lista ficam os dois no DOM sem `visao` (C2), e o data URI dobraria o peso |
| SE-E2 | Um escopo otimista (`RequestsScope`, no molde do `HistoryScope` de Passagens) liga busca, filtros, pílulas, setor, visão, "Carregar mais" e paginação: a escolha aparece na hora e a lista fica a .6 até a resposta. Filtro, busca, pílula e "Carregar mais" usam `router.replace` (T5: o Voltar não percorre filtros); setor, visão e página navegam com `router.push` | sem retorno visual o toque parece não funcionar (o PA-04 de Passagens); a URL continua a única fonte |
| SE-E3 | O `FilterSheet` ganha a prop `width="wide"`: continua **ancorado embaixo**, entrando pela base com o `sheetMotion` de hoje, e com área útil de desktop (`md:`) fica centrado **na horizontal da janela** (`left: 0; right: 0; margin-inline: auto`), com 640 de largura e `max-height: calc(100% - 48px)`; abaixo de 860, largura total e `max-height` 88%. O padrão (`width` ausente) é o de hoje, e Passagens não muda | uma casca só (roteiro §3.1); o README desenha um bottom sheet em todas as larguras, nunca um modal no meio da tela |
| SE-E4 | O `Segmented` ganha o modo link (`href` por opção, `aria-current="page"`, sem `radiogroup`) e `icon` por opção; o seletor de visão o usa com 390×48 no desktop e largura total no celular. Sem `visao` continuam as duas instâncias por CSS (C2) | as visões são links (`viewHrefs`) e o E2E abre por URL |
| SE-E5 | `SwitchRow` novo em `components/filters/` ("Só as paradas"): `role="switch"`, 52 de altura, trilho 46×28, botão de 22 pela mola `MOTION_SPRING.knob` | PF-E2: nasce na primeira consumidora |
| SE-E6 | O `DateRangeField` ganha `clamp` e `labels` por prop (execução, 2026-12-02: o teto se chama `maxDays`, número de dias ou `null` sem teto): Solicitações não corta em 93 dias (o `rangeFrom` do servidor já troca e corta o futuro) e usa "De/Até" e "Entregue de/Entregue até" | o corte de 93 dias é regra do histórico de Passagens |
| SE-E7 | Chips do sheet com 40 no desktop e 44 abaixo de 860 (`ChipGroup size`) | T7 |
| SE-E8 | Busca em pílula própria (`RequestSearch`): 300×44 no desktop e 100%×48 no celular, `Search` 17, X de limpar de 28 (área de 44 no celular), 15/16px; debounce de 300 ms (`SEARCH_DEBOUNCE_MS`) com `router.replace`; a busca **não** conta no contador (SO-D2) mas faz aparecer "Limpar filtros" | README §2 |
| SE-E9 | Pílulas de filtro ativo (`ActiveFilterChips`), só no desktop: uma por filtro diferente do padrão, na ordem das pílulas do protótipo (Status, Paradas, Destino, Período, Entregue em, Quem criou, Item); rótulo mono e valor; remover leva à URL sem aquele filtro (função pura `activeRequestFilters` em `features/requests/activeFilters.ts`, que também dá a contagem) | README §2 |
| SE-E10 | "Nova solicitação" é **um** elemento (SO-D12): pílula de 48 no desktop e círculo de 48 com tooltip abaixo de 860; o `NewRequestDialog` ganha o gatilho por prop, sem mudar o uso da Passagem | dois diálogos duplicariam estado; o E2E usa um botão só |
| SE-E11 | Quadro: trilho `display: grid; grid-auto-flow: column; align-items: start` com `scroll-snap-type: x mandatory`, `scrollbar-width: none` e `overscroll-behavior-x: contain`; gap 14 (10 no celular); colunas `minmax(0,1fr)` com área útil ≥ 1020, 340 abaixo, 86% no celular (área útil = a largura do `@container/main`, sem a sidebar); a sangria até a borda por `margin-inline: -{padX}`, `padding: 0 {padX} 4px` e `scroll-padding` igual; o trilho cresce até 1480 (`min(1480px, 100cqw)` de largura útil) por margem negativa local dentro do `@container/main` (SO-D14); saem os botões "Coluna" do celular | README §5 |
| SE-E12 | Arrastar com o drag nativo (SO-D1) num hook `useBoardDrag`: só com ponteiro fino (lido no `onDragStart`, nunca no render); o link esticado e o ↗ com `draggable={false}`. **Coluna válida** = uma coluna do Quadro cujo status está em `moveTargets(status do cartão)` (as outras duas colunas; de Entregue pode voltar a Solicitada ou Em separação; Cancelada nunca é alvo, não há coluna dela); só a coluna válida realça e aceita o drop; soltar na própria coluna não faz nada; soltar chama o mesmo `move` do `useRequestMove`; depois de mover (arrasto ou botão), toast com **"Desfazer"** (`showUndoToast`) que move de volta ao status anterior (SO-D15) | README §5; a checagem de conflito é a de hoje e a linha do tempo guarda as duas mudanças |
| SE-E13 | `StatusCircle` (o círculo do status com o ícone) sai do `RequestGroupSection` e do `RequestTimeline` num `refactor` que **mantém o desenho de hoje** (24 e `bg-accent` no neutro); a tarefa visual acrescenta os tamanhos 28 e 30 e o neutro da Solicitada em `--card` (T10) | uma peça para E, F e G; o refactor não muda valor visual |
| SE-E14 | `RequestGroupSection` ganha `variant="column" \| "list"` num `refactor` antes do visual (R10) | o Quadro e a Lista divergem muito |
| SE-E15 | A Tabela vira uma grade de `div` com os papéis de tabela (`role="table"`, `rowgroup`, `row`, `columnheader`, `cell`), raio 28, linhas de 64 com raio 18; a linha inteira abre o preview pelo link esticado da descrição | `border-radius` em `<tr>` não funciona; os testes e o E2E acham `table` e `columnheader` pelo papel |
| SE-E16 | Tabela com 20 por página (`OPERATION_PAGE_SIZE`, T4) e a paginação numerada de Passagens (`Pagination variant="numbered"` + `PaginationControls`) | PF-E7 previa a troca na E |
| SE-E17 | `RequestListItem` ganha `createdById` e `sectorColor` (os `join` com `user` e `sector` já existem na consulta das listas) | avatar e bolinha do setor |
| SE-E18 | `?destino=` validado por existência, como o `?item=`: `listFilterDestinations` recebe o `selectedDestinationId` e inclui o escolhido mesmo além do teto de 200 (destinos são globais; fecha a P56). `FilterItem` ganha `sectorName` (o `join` com `item` e `sector`), e em "Todos os setores" o item de mesmo nome em setores diferentes ganha " · {setor}" no rótulo da lista e da pílula (fecha a P61 item 1). Com Status = Cancelada e sem período escolhido (o Quadro vira Lista), o subtítulo é "{n} canceladas nos últimos 30 dias" (P61 item 2) | ui-rules §2.5 |
| SE-E19 | P50: o item 1 (Intervalo só navega com as duas datas) é o `DateRangeField`; o item 2 (trocar o "Carregar mais" por `Link`) é **recusado**: ele continua botão com `router.replace` dentro do escopo, porque um `Link` não participaria da transição (a coluna a .6); o item 3 ganha o JSDoc do contrato das escolhas. A P50 muda para Resolvido com essa `Atualização` | a pendência fecha com o motivo registrado |
| SE-E20 | O hover do "Mover para…" é `brightness(1.08)` (README), na Lista e no Quadro; o preview (F) herda | um botão só |
| SE-E21 | Terceira largura do pixel: **1280** (área útil 1000: as colunas passam a 340 e rolam) | é onde o Quadro muda de forma |
| SE-E22 | `RequestStatusBadge` e `StaleBadge` ganham `size` (padrão `md`, 24): o Quadro, a Lista e a Tabela passam `lg` (26); o `OpenRequestItem` (Início e Passagem de turno) não passa nada e continua em 24 | as duas peças são compartilhadas com telas já medidas |
| SE-E23 | "Ver N solicitações" sem `visao` na URL (Quadro e Lista os dois no DOM, C2): o rodapé do sheet traz os dois rótulos, um por largura por CSS (`max-md:hidden` com a soma dos três totais do Quadro; `md:hidden` com a dos quatro da Lista); com `visao`, um só | o render não lê largura (PD-E3) e o `display: none` tira o rótulo escondido do nome acessível |

### 2.3 Já decididas (não reabrir)

- **T4** (20 por página nas listas de operação), **T5** (na hora, `router.replace`, intervalo só com as duas datas),
  **T6**, **T7** (44 abaixo de 860; desktop na medida do protótipo), **T8** (sombras como token), **T10** (cores de status do
  código: Solicitada neutra, Em separação azul; o círculo neutro em `--card`; o realce do arrasto também pelo contorno),
  **T13** (toast em pílula; "Desfazer" de 6 a 8 s com pausa), **T18** (inclinação estável por linha), **SO-D1** a **SO-D15**.
- **PF-D1** (setores em ordem alfabética), **PF-D2**/**PD-E1** (avatar por rota), **PD-E3** (layout por CSS), **PF-E2**.
- Regras de negócio intactas: `moveTargets`, `nextStep`, `closedWindowApplies`, `requestScopeSql`, as actions, os nomes
  dos parâmetros de `requestFilters.ts` e o "Quadro vira Lista com Status = Cancelada".

### 2.4 Desvios declarados (o `pixel.md` registra cada um)

| Desvio | Onde | Motivo |
|---|---|---|
| Cores de status do código (Solicitada neutra, Em separação azul), não as do protótipo (azul e âmbar) | Quadro, Lista, Tabela, "Mover para" | T10 |
| Alvos de 44px abaixo de 860px (chips, X da busca, ↗, fechar do sheet, pílulas) | celular | T7 |
| Tooltip em todo controle só com ícone (círculos, ↗, X) | todos | `AGENTS.md` |
| "Desfazer" depois de mover (o protótipo não tem) | toast | SO-D15 |
| O sheet entra pelo `sheetMotion` e o véu pelo `--color-scrim` do projeto (o README pede .42s, `visibility: hidden` sempre montado e scrim .45) | sheet de filtros | tokens de `lib/motion.ts` e do tema |
| "Mover para…" e o link da descrição da Tabela também com área de 44 abaixo de 860 | celular | T7 |
| O cartão arrastado para coluna truncada aparece no fim | Quadro | SD-D1 |
| Ordem das colunas abertas (SD-D2) (execução, 2026-12-02) | Quadro e Lista | o app mostra primeiro a parada há mais tempo; o protótipo, a criada mais recentemente; é o maior resíduo de pixel junto das cores de status |
| Largura do conteúdo com a sidebar recolhida (1240, §6.1) (execução, 2026-12-02) | todas as larguras com sidebar recolhida | o app segue a §6.1 (1240 centrado, o Quadro até 1480 por margem negativa); o protótipo usa de 40 a 1400 com a sidebar recolhida; o par `sidebar-recolhida-quadro` fica em 4,3% por isso e pela ordem e as cores |
| Seletor de visão por links (o protótipo usa botões) | todos | SE-E4 |
| Padding inferior `pb-12` do layout (o README também pede 48: igual) | — | — |

## 3. Escopo

**Dentro:** `src/app/(app)/solicitacoes/page.tsx`, `src/components/solicitacoes/` (`RequestsScreen`, `RequestFiltersForm`
que vira o sheet, `RequestViewSwitcher`, `RequestBoard`, `RequestColumn`, `RequestCard`, `RequestGroupSection`,
`RequestList`, `RequestListRow`, `RequestTable`, `LoadMoreButton`, `MoveStatusButton`, `StaleBadge`,
`RequestStatusBadge`, `statusStyle`, `useRequestMove`, o gatilho do `NewRequestDialog`), `src/features/requests/`
(`lists.ts`, `types.ts`, `activeFilters.ts` novo, `choices.ts`, `boardMove.ts`, `limits.ts`), as peças da §4, o seed e a
configuração visual, os E2E da §9 e os documentos.

**Fora:** o preview (`RequestSheet`, `RequestDetail`, timeline, comentários, cancelar inline: a F); a página completa
(F); o diálogo "Nova solicitação" (F, T19); o admin.

## 4. Fundação: tokens, variantes e peças

### 4.1 Tokens (com par no `themeContrast.test.ts`; contraste em `.git/sdd/visual-solicitacoes/contraste.md`)

| Token | Escuro / Claro | Uso |
|---|---|---|
| `--column` | `#222120` / `#ebe7de` | fundo das colunas do Quadro (`bg-column`); texto 14,0/13,95 e `muted-foreground` 6,48/4,84 sobre ele |
| `--shadow-card` | `0 0 #0000` / `0 1px 2px rgba(28,27,25,.06)` | cartões do Quadro (`shadow-card`); o valor por tema mora em `--card-shadow` (`:root` e `.dark`) e o `@theme inline` faz a ponte (o Tailwind 4 copia o valor do `@theme` para a classe); o escuro é uma sombra transparente, não `none`, para não derrubar a lista do `box-shadow` com o anel de foco |

### 4.2 Variantes e peças

- **`Segmented`**: modo link (`options[i].href`, `aria-current`) e `icon` (SE-E4); 4 partes iguais nos segmented do sheet.
- **`FilterSheet`**: `width="wide"` (SE-E3); a pele de Passagens não muda.
- **`RequestStatusBadge`** e **`StaleBadge`**: `size` (SE-E22).
- **`SwitchRow`** (SE-E5), **`ChipGroup size="sm" | "md"`** (40/44, SE-E7), **`DateRangeField`** com `clamp` e `labels` (SE-E6).
- **`UserAvatar`** 26 (cartão do Quadro e Tabela; o 44 da Lista existe; o 30 e o 36 são da F).
- **`StatusCircle`** (`components/solicitacoes/StatusCircle.tsx`, tamanhos 28 e 30, SE-E13).
- **`RequestGroupSection variant`** (SE-E14).
- **`RequestSearch`**, **`ActiveFilterChips`**, **`RequestFiltersSheet`** (o `RequestFiltersForm` vira o conteúdo do
  sheet), **`RequestsScope`**, **`useBoardDrag`**, **`features/requests/activeFilters.ts`** (pura).
- **Movimento** (`lib/motion.ts`, só `m` e tokens): o thumb do seletor de visão pela mola do `Segmented`; o botão do
  `SwitchRow` pela `MOTION_SPRING.knob`; o sheet pelo `sheetMotion` de hoje (sobe pela base, nas duas peles); a opacidade
  do pendente é a `PENDING_OPACITY` (.6) do projeto; nada anima na carga.

### 4.3 Refatorações antes das features (commits `refactor`, testes verdes antes e depois)

1. `StatusCircle` sai do `RequestGroupSection` e do `RequestTimeline` com o desenho de hoje (24, `bg-accent`); o preview
   muda de casa sem mudar de desenho.
2. `RequestGroupSection` ganha `variant` sem mudar o desenho de hoje.
3. O `DateRangeField` passa a receber `clamp` e `labels` com os padrões de Passagens (sem mudar Passagens).

## 5. Dados

Sem migração. `RequestListItem` ganha `createdById` e `sectorColor` (`listColumns` em `lists.ts`; os `join` com `user` e
`sector` já existem). `listFilterItems` passa a devolver o `sectorName` de cada item e `listFilterDestinations` passa a
receber o `selectedDestinationId` (SE-E18). A Tabela usa `OPERATION_PAGE_SIZE` (20). O "Ver N solicitações" vem dos
totais do servidor (Tabela: `table.total`; Quadro: a soma dos três totais; Lista: dos quatro; sem `visao`, SE-E23), nunca
de `rows.length` nem do estado otimista. `applyMove` insere no fim da coluna **aberta** truncada (SD-D1; Entregue e
Cancelada seguem no topo, como hoje). Testes PGlite: os campos novos; outro setor continua fora; o destino além das 200
escolhas continua filtrando; um item de mesmo nome em dois setores sai com o setor de cada um.

## 6. Tela

### 6.1 Layout e cabeçalho (README §1, Layout)

- Conteúdo de 1240 (o Quadro, 1480 por margem negativa local), padding 40/16, inferior 48.
- **Hero** (`PageHero`): `h1` "Solicitações" 72/60/44; subtítulo 17px com o `boardSummary` (Quadro e Lista) ou o
  `tableSummary` (Tabela); à direita, a ação: "Nova solicitação" (SE-E10) e, no celular, também o `FiltersButton` (círculo
  de 48 com o selo da contagem, gap 8).
- **Seletor de setor** (admin): `SectorPicker layout="fit"` com "Todos" por último; o operador não vê.

### 6.2 Busca e filtros (README §2 e §3)

- Linha `flex-wrap`, gap 10, 16 abaixo: `RequestSearch` (SE-E8); no desktop, a pílula "Filtros" (44; com filtros, `--primary`
  e o contador de 20), as pílulas ativas (SE-E9) e "Limpar filtros" (como em Passagens, com filtro ou busca).
- **Sheet** (`FilterSheet`, SE-E3): título "Filtros", seções com eyebrow mono: Status (chips de 40 no desktop e de 44 visuais abaixo de 860, T7 e SE-E7; execução, 2026-12-02, sem área de toque por `::after`) e "Só as paradas"
  (`SwitchRow`); Período (Segmented de 4: "Todo", "7 dias", "30 dias", "Intervalo"; no Intervalo, os cartões "De/Até");
  Entregue em ("Qualquer", "7 dias", "30 dias", "Intervalo"; cartões "Entregue de/Entregue até"); Destino (`CheckList`:
  "Todos os destinos", os destinos com " (inativo)", "Outro"); Quem criou (chips: "Todas as pessoas" e os nomes); Item
  (`CheckList`, só com itens; " · {setor}" no rótulo repetido em "Todos"). Rodapé: "Limpar" e "Ver N solicitações"
  ("Nenhuma solicitação", "Ver 1 solicitação"; SE-E23), botões de 52 no rodapé de padding 12/20/22, "Limpar" a .45 sem
  filtros. Tudo aplica na hora pelo escopo (SE-E2); os intervalos abrem com a última semana. As pílulas ativas: rótulos
  mono "STATUS", "PARADAS", "DESTINO", "PERÍODO", "ENTREGUE EM", "QUEM CRIOU", "ITEM", o valor (o rótulo da opção; Paradas
  = "Só as paradas") e o `aria-label` "Remover filtro {label}: {valor}" (README §2).

### 6.3 Seletor de visão (README §4)

`Segmented` link (SE-E4) com `SquareKanban`, `List`, `Table2`; à direita no desktop, a nota mono 13 da visão (Quadro:
"Arraste um cartão para outra coluna para mudar o status", sempre que a visão ativa é o Quadro, inclusive com o vazio,
como o protótipo; não quando o Quadro virou Lista por Status = Cancelada; Lista com a janela:
"Abertas + encerradas nos últimos 30 dias"; Tabela: "Todas as datas, da mais recente à mais antiga").

### 6.4 Quadro (README §5)

- Trilho (SE-E11); coluna `bg-column` raio 30, padding 10, gap 10, snap; cabeçalho com `StatusCircle` 28, rótulo Satoshi
  700 17 e o total numa pílula `--card` de 26 (mono 12.5); "Últimos 30 dias" na Entregue com a janela; vazia: o bloco
  tracejado; "Carregar mais" de 44 e "{n} de {total}".
- Cartão (`<li>` raio 22, padding 16, `--card`, `shadow-card`, gap 10; hover `0 0 0 2px --border`; `cursor: grab` só
  quando arrastável): descrição Satoshi 700 16 (clamp 2) e o ↗ (32, tooltip "Abrir página completa", área de 44 no
  celular); meta 13 ("Para {destino}", o `SectorChip` só em "Todos", "{n} itens", comentários com `MessageSquare`);
  "Criada por **{nome}** em dd/mm/aaaa" (nome em 500 e `--foreground`) com o avatar 26;
  o selo "Parada há N dias" (26); "Mover para {próximo}" (40, cor do destino, ellipsis); pendente a .55 e `scale(.98)`.
- Arrastar (SE-E12): ao começar, o cartão a .4 e as **colunas válidas** com o contorno `inset 0 0 0 2px --border`; sobre
  uma coluna válida, o fundo na cor do status e o contorno na tinta do status; as outras não realçam nem aceitam; soltar
  move, com o "Desfazer".

### 6.5 Lista (README §6)

Grupos na ordem dos quatro status, gap 28: cabeçalho com `StatusCircle` 30, rótulo Satoshi 900 22, total mono 13 e a nota
"Últimos 30 dias" à direita; o cartão do grupo `--card` raio 28 padding 6; o grupo vazio com "Nenhuma solicitação." num
bloco tracejado (raio 24, padding 18/20); a linha com o avatar 44, a descrição 16.5 (clamp 2) e o ↗, a meta 13.5 com
"Criada por **{nome}** em dd/mm/aaaa", o selo de parada e o "Mover para…" de 42 à direita (quebra no celular);
"Carregar mais" à esquerda.

### 6.6 Tabela (README §7)

Grade (SE-E15) com `min-width` 980 (1080 com Setor) dentro de um contêiner `--card` raio 28 que rola na horizontal sozinho;
colunas do README; cabeçalho mono 11 maiúsculo; linhas de **84** (raio 18, hover `--accent`, separador `inset 0 1px 0`; o README diz 64, vale o protótipo renderizado; execução, 2026-12-02);
Setor com a bolinha de 7 (`SECTOR_COLOR_BG`); Quem criou com o avatar 26; Status com o selo de 26 (padding de 8, medido no protótipo; execução, 2026-12-02) e o de parada; a
paginação numerada (SE-E16) a 24 da tabela (execução, 2026-12-02).

### 6.7 Vazios e esqueleto (README §9)

`EmptyCard` (avatar 84, arte `vazio-lilac`) com os textos de hoje: com filtros (com "Limpar filtros" pelo escopo), sem
filtros (Tabela: só a segunda frase), sem setor ativo e setor inativo. O esqueleto (`page.tsx`) no layout novo: o título,
a busca e as pílulas de 44, o seletor de visão e três colunas de raio 30 (sem o seletor de setor, PF-E6).

## 7. Interação e acessibilidade

- O sheet: foco preso, Esc fecha, o foco volta ao gatilho; a pele larga (`width="wide"`) também.
- Alvos de 44 abaixo de 860 (T7); tooltip em controle só com ícone; o selo da contagem no nome acessível do botão
  ("Filtros (N ativos)").
- Arrastar é só um atalho: "Mover para…" continua o caminho de teclado e toque (WCAG 2.5.7).
- Sem largura nem `matchMedia` no render (hidratação); a mídia do ponteiro se lê no `onDragStart`.
- Rolar ao topo na paginação (janela; sem `smooth` com movimento reduzido), como em Passagens.

## 8. Erros e limites

- Mover com conflito: a mensagem de hoje; o "Desfazer" de um movimento que já mudou de novo no servidor cai no mesmo
  conflito, sem estado inconsistente.
- Busca até 80 caracteres; descrição longa (clamp 2), destino "Outro" de 80 (ellipsis), 0/1/99+ itens e comentários,
  setor de nome longo, 5 setores, "Todos".
- Vazios: com e sem filtros, sem setor ativo, setor inativo, coluna vazia, grupo vazio na Lista.
- Permissão: o operador não vê o seletor de setor nem setor alheio; a URL de outro setor cai no próprio.

## 9. Testes

Erro, limite e permissão, não só o caminho feliz; estilo provado por estilo computado (não por classe) para cor, foco e
tamanho.

- **Puros:** `activeRequestFilters` (cada filtro vira uma pílula; o padrão não vira; a busca não conta; rótulos de período
  e intervalo; destino inativo e "Outro"; item "Nome (unidade)" e " · {setor}"; remover mantém visão e setor e zera a
  página; o `aria-label` "Remover filtro {label}: {valor}"), `applyMove` no fim da coluna aberta truncada (SD-D1), o
  destino por existência, a coluna válida do arrasto (`moveTargets`, inclusive de Entregue para trás).
- **Componentes:** `SwitchRow`, `Segmented` link, `FilterSheet width="wide"`, `ChipGroup size`, `DateRangeField` com `clamp`
  e `labels`, `RequestSearch` (debounce, limpar, 80), `ActiveFilterChips`, `RequestFiltersSheet`, `RequestsScope`,
  `useBoardDrag` (começar, entrar, sair, soltar, mesma coluna, ponteiro grosso bloqueia), o "Desfazer" do mover,
  `StatusCircle`, `RequestGroupSection` nas duas variantes, `RequestCard`, `RequestListRow` (arquivo novo), `RequestTable`
  (papéis de tabela, 20, numerada), `NewRequestDialog` (os dois gatilhos), `UserAvatar` 26, `RequestStatusBadge` e
  `StaleBadge` com `size` (o `OpenRequestItem` continua em 24), o "Ver N" sem `visao` (dois rótulos por CSS), o subtítulo
  com Cancelada (com e sem período) e a lista de Item em "Todos" com nomes repetidos e num setor só.
- **Servidor (PGlite):** `createdById` e `sectorColor`; o escopo; 20 por página.
- **E2E:** `e2e/solicitacoes.spec.ts` atualizado (os rótulos e o `h2` mantidos) e cenários novos: filtro na hora sem
  "Aplicar", a pílula remove só o seu filtro, o sheet no celular e no desktop, o arrasto entre colunas (`dragTo`) com o
  "Desfazer", o operador sem seletor, a Tabela com 20 numerada; `e2e/touch-targets.spec.ts` com o Quadro, a Tabela e o sheet
  aberto com o Intervalo a 390; `e2e/hydration.spec.ts` com o Quadro, a Lista e a Tabela no celular; provas por estilo
  computado (16px da busca no celular, foco das pílulas e dos chips, o contorno do arrasto).

## 10. Verificação visual

### 10.1 O mundo visual

Relógio visual: 27/11/2026 18:00 (SP). O estado do seed `solicitacoes:*` reproduz o gerador do protótipo (as 76
solicitações do `rnd`, com o setor `i % 4`, o status, os dias no status e desde a criação, o destino, os itens, os
comentários e quem criou) no mundo do seed: as quatro pessoas (o gerador vai de 6 para 4), os destinos do vocabulário (o
Box 7 inativo), dois "outro destino" inventados, os itens do ULD (três; nos outros setores, os dois primeiros), e 18
descrições, 6 comentários e 2 motivos novos no vocabulário (os mesmos das cópias: `REQUEST_*` em
`.git/sdd/visual-solicitacoes/proto.config.mjs`). "Poucas" são as 16 primeiras; "Vazio", nenhuma. A origem (passagem)
fica de fora: só o preview a mostra (F). Nos estados com solicitações, o seed desativa o Box 7 depois de inserir (o
"(inativo)" da lista de Destino), e o `resetVariable` passa a reativar os destinos, com teste de que o estado seguinte
não herda o inativo.

### 10.2 Pares

Cada estado em 1440×900 e 390×844, escuro e claro; 1280×900 (SE-E21) no Quadro várias e poucas; a sidebar recolhida num
estado. Máscaras: a sidebar do shell, as imagens e o cabeçalho (76px).

| Estado | Como chega |
|---|---|
| `quadro-varias-admin`, `quadro-poucas-admin`, `quadro-varias-colega` | a URL (desktop abre no Quadro; o celular abre na Lista) |
| `quadro-celular`, `quadro-poucas-celular` (só 390) | os dois lados clicam "Quadro" (a referência é uma rodada nova do protótipo com o clique: `ref/` não a tem) |
| `lista-varias-admin`, `tabela-varias-admin`, `tabela-pagina-2` | o app pela URL; o protótipo clica a visão (e a página) |
| `todos-admin` | clicar "Todos" nos dois lados |
| `filtros-aberto` | clicar "Filtros" nos dois lados (desktop e celular) |
| `filtros-ativos` | o app pela URL com Status, Período e Destino; o protótipo escolhe no sheet e fecha (`equivalence`) |
| `busca` | digitar um termo do vocabulário nos dois lados |
| `vazio`, `vazio-filtros` | o seed vazio; um filtro sem resultado |

Meta: cerca de 0,1 a 0,2% por par, com os resíduos da §2.4 (as cores de status são o maior). Mexeu numa peça medida
(`Segmented`, `FilterSheet`, `ChipGroup`, `DateRangeField`, `EmptyCard`, `Pagination`, `SectorPicker`, `Badge`), rerodar os
pares de Passagens e do Início. O arrasto em si fica fora do pixel (provado no E2E).

### 10.3 Legibilidade

`visual:audit` em Quadro, Lista, Tabela, o sheet aberto e os vazios, e nas vizinhas tocadas (Passagens: o `FilterSheet`, o
`Segmented`, o `DateRangeField`; o Início: as linhas de solicitação), a 1440, 820 e 390, nos dois temas.

## 11. Documentos

`ui-registry.md` (peças novas e `Histórico`), `ui-tokens.md` (`--column`, `--shadow-card`, a escala do `UserAvatar`),
`ui-rules.md` (o arrasto como atalho, nunca o único caminho), `library-docs.md` (o drag nativo), `architecture.md`
(registro com as decisões da §2), `progress-tracker.md`, `pendencias.md` (P46, P56 e P50 resolvidas, a P50 com o item 2
recusado e o motivo; P61 com `Atualização` dos itens 1 e 2; P122 com `Atualização`, corrigindo o texto de 2026-12-01 sobre o `SwitchRow` e o modo link), `memory.md` e,
fora do git, o roteiro §2 e §3 depois do merge.

## 12. Riscos

1. **Testes de DOM antigo** (29 arquivos em `components/solicitacoes/`; "Aplicar filtros", o grupo "Coluna", a `<table>`):
   reescrever por comportamento no mesmo commit.
2. **Duas visões no DOM sem `visao`** (C2): o thumb mede só a visível; o `useRequestMove` roda nas duas.
3. **Drag nativo e o link esticado**: `draggable={false}` nos links; o clique sem arrasto continua abrindo o preview.
4. **`FilterSheet` compartilhado**: a pele larga não pode mudar Passagens (rerodar os pares).
5. **Arrasto e toque**: o ponteiro grosso não arrasta; o "Mover para" fica.
6. **Peso**: Quadro e Lista no DOM com avatares: por rota (SE-E1).
7. **Pouca memória**: um servidor e um navegador por vez.

## 13. Critério de pronto

- A tela como na §6, com os pares da §10.2 em cerca de 0,1 a 0,2% (resíduos declarados) e a legibilidade sem defeito novo.
- As peças da §4 registradas e com teste de uso; os guardas verdes.
- Revisão por tarefa limpa, revisão final em 3 lentes sem Critical nem Important aberto.
- Portão: `check-types`, `lint`, Vitest em seis partes (a soma bate com o `git ls-files`), `test:e2e`, `build`,
  `visual:names --range=main...HEAD` limpo, nenhum arquivo do handoff no git.
- Documentos da §11 e o walkthrough didático no chat.
