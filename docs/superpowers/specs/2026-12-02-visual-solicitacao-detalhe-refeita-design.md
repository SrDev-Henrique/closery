# Visual da Solicitação completa, do preview e do Dialog global, refeitos (spec de design)

Data: 2026-12-02 · Branch: `feat/visual-solicitacao-detalhe-refeita` (base `2e123ca`, merge do PR #19) · Handoffs #5
(`design_handoff_solicitacao/`, a página `/solicitacoes/[id]`, README inteiro) e #4 (`design_handoff_solicitacoes/`, só o
**§8**, o preview em painel). Processo: `/handoff-visual`, passo 4 do plano aprovado pelo dono em 2026-11-30 (D e E feitas;
agora F; depois G). Pendências que fecha: **P47** (o X do Dialog sem tooltip), **P54** (erro do preview fora do painel) e a
parte da F na **P122**; a **P44** ganha `Atualização` (a rota interceptada continua dependendo do `next-url`).

A outra IA mexeu no detalhe na PR #13, sem spec nem pixel. A base é o código de hoje, conferido em
`.git/sdd/visual-solicitacao-detalhe/mapa-atual.md` (Etapa 0.5: 248 afirmações, 48 corrigidas).

## 1. Objetivo

Levar o detalhe da solicitação ao desenho novo, nas duas peles, sem tocar nas regras de negócio:

- **página** (`RequestDetail variant="page"`): cabeçalho com "Ver todas as solicitações" em pílula, a linha de status (selo
  de 30, parada, "N dias neste status"), `h1` 60/48/36 e a descrição; corpo em **duas colunas** com a lateral sticky (Mudar
  status, Dados, Linha do tempo) a partir de 940 de área útil e **uma coluna** abaixo, na ordem Mudar status → Dados →
  Itens → Linha do tempo → Comentários; cartões de raio 30; Mudar status em blocos de 52 com a seta; Dados com avatar 40 e a
  origem em bloco; Itens; Linha do tempo com círculo de 30 e a linha; Comentários com avatar 44, o compositor com contador e
  "Comentar" desabilitado sem texto; os diálogos de cancelar e de apagar na casca nova; o esqueleto;
- **preview** (`RequestSheet` + `RequestDetail variant="sheet"`, README #4 §8): painel flutuante à direita no desktop e
  bottom sheet no celular, barra do topo com o selo e "Fechar", o corpo rolável com Dados em bloco, Itens, Mudar status de
  44 com o **cancelamento inline** (bloco `--danger`, sem diálogo), Linha do tempo de 28 e Comentários com avatar 36;
- **Dialog global** (T12): uma casca só para todo diálogo do app (raio 32, 480 centrado no desktop, preso embaixo a 12px no
  celular com altura máxima e rolagem), inclusive os do admin e o "Nova solicitação" (só a casca, SF-D1);
- o que o PR #13 pulou: pixel, legibilidade, revisão final, documentos e portão.

**Regra de ouro:** se aumenta o atrito de quem passa ou recebe o turno, está errado. Aqui pesam: mover e cancelar continuam
a um toque (o cancelamento do preview vira bloco no próprio painel, sem um diálogo por cima), o texto do comentário e do
motivo fica no erro do servidor e na troca de estado do painel (o primeiro Esc fecha só o bloco de cancelamento; fechar o
painel descarta de propósito, como o X da D no `ui-rules.md §2.7`; sair por um link com rascunho fica registrado, SF-E24), e
a página volta ao topo depois de mover para mostrar o selo novo.

**O protótipo manda no valor fino.** Os px vêm das cópias renderizadas em `.git/sdd/visual-solicitacao-detalhe/proto/` (12
cópias com o mundo do seed, §10.1), das medidas da Etapa 0.6 (`medidas.md`, `medidas/`) e, para o preview, das cópias da E
(`.git/sdd/visual-solicitacoes/proto/`). Onde o README e o protótipo divergem, vale o protótipo, e a divergência entra no
`pixel.md`.

## 2. Decisões

### 2.1 Do dono

| # | Decisão | Efeito |
|---|---|---|
| Lote 0 | T1 a T20, SO-D9 e SC-D1 a SC-D13, como recomendado | ver §2.3 |
| SF-D1 (2026-12-02) | O diálogo "Nova solicitação" ganha **só a casca** do Dialog global (o desenho não chegou; T19 opção b) | nenhum desenho inventado; o formulário fica como está |
| SF-D2 (2026-12-02) | O aviso "Setor inativo: só leitura." continua **o da D** nas duas telas; a página só limita a largura a 880 | diferença com o #5 vai ao `pixel.md` |
| SF-D3 (2026-12-02) | A P54 é corrigida na F: `error.tsx` próprio no slot `@detalhe` | o erro aparece dentro do painel |

### 2.2 De engenharia (ciência do dono)

| # | Decisão | Por quê |
|---|---|---|
| SF-E1 | Cada filho do detalhe recebe a prop `layout: "page" \| "sheet"` (`RequestStatusActions`, `RequestTimeline`, `RequestComments`, `CommentComposer`, `RequestDetailSkeleton`); o `RequestDetail` pai mantém o `variant` de hoje e o repassa; o `CancelReasonForm` tem o próprio eixo (`"dialog" \| "inline"`, SF-E14); nunca CSS por contêiner nem `useIsSheet` | os dois READMEs dão valores diferentes para a mesma peça (círculo 30/28, avatar 44/36, botão 52/44); a pele da página não vaza para o Quadro |
| SF-E2 | Cabeçalho local `RequestPageHeader` (`components/solicitacoes/`): "Ver todas" (44), a linha de status, o `h1` e a descrição; **não** mexe no `PageHero` | o `PageHero` (C, D) não tem o slot entre o voltar e o `h1` nem o voltar de 44 com `ArrowLeft`; mudar a peça medida mexeria em quatro telas |
| SF-E3 | `h1` da página: Satoshi 900 **60** com área útil ≥ 900, **48** abaixo de 900 de área útil, **36** abaixo de 860 de viewport; line-height 1, `-0.035em`, `text-balance`, `break-words`; o **bloco inteiro** (linha de status, `h1` e descrição) com `max-w-[880px]`, e a descrição com `text-pretty` | README #5 §1 e o protótipo concordam: a área útil conta o padding (a 1200 com a sidebar aberta ela é 920 e o `h1` mede 60); o `max-width` do protótipo está no bloco |
| SF-E4 | Corpo com **grade própria** (`RequestDetailBody`), não o `RailLayout`: `@min-[940px]/main:grid-cols-[minmax(0,1fr)_380px]` com gap 16 e `align-items: start`; abaixo, uma coluna com gap 16 (12 no celular) e os wrappers em `display: contents` com `order` 1 a 5 nos cartões (SC-D11). A lateral é sticky (`top-6`) com `max-height: calc(100dvh - 48px)` e rolagem interna (SC-D12) | o `RailLayout` (D) empilha o rail inteiro depois, e a ordem do celular intercala as duas colunas; o corte é 940, não 1080 |
| SF-E5 | `Card variant="panel"`: raio 30, padding 26 (20 abaixo de 860), gap 14 (T14); títulos `h2` Satoshi 900, 24 na principal e 22 na lateral, `-0.02em` | um cartão para a F e a G |
| SF-E6 | `Badge size="2xl"` (30; `pl-[10px] pr-[13px]`, Geist 600 13,5, ícone 15) e `RequestStatusBadge`/`StaleBadge` com `size` `xl` (28, preview) e `2xl` (30, página); no preview o selo `xl` leva `pl-[9px] pr-3`, gap 6, Geist 600 13 e ícone 14 por `className` (o `xl` base, do `HandoverSummaryCard` e do "Corrigida", não muda; teste com `toHaveClass("pl-[9px]")`) | o `xl` 28 já existe (D) |
| SF-E7 | `Button`: variante **`danger-solid`** (fundo `--danger-foreground`, texto `--card`, hover `brightness(1.08)`, desabilitado `.45`; 7,00/6,91, `contraste.md`), variante **`accent`** (fundo `--accent`, texto `--foreground`, hover `brightness(1.08)`; o "Fechar", o "Abrir página completa", o "Ver comentários anteriores" e o "Voltar" dos diálogos), e os tamanhos **`pill-sm`** (44, Satoshi 700 14) e **`pill-dialog`** (48, padding `0 20`, Satoshi 700 15, os botões do rodapé do Dialog); os nomes de hoje (`pill` 48 com 16px, `pill-md` 52, `pill-lg` 56) ficam | T9; o `--danger*` nasceu na D e a cor do protótipo (`--dangInk`) não entra: vale o token; o `surface` é `--card` e some sobre o painel |
| SF-E8 | `MoveStatusButton size="page"` (altura **mínima** 52, padding `0 18 0 16`, Satoshi 700 15, ícone 18, rótulo `flex-1` que quebra a 390, `ArrowRight` 16 a .7 à direita, largura toda) e `size="sheet"` (44, padding `0 18 0 14`, ícone 16, sem quebra; conferido no pixel); o "Cancelar solicitação" no mesmo formato em `danger-soft` com `CircleX` e 6px a mais em cima; os tamanhos de hoje (`sm`, `default`) não mudam (Quadro e Lista) | opt-in: o botão é compartilhado com o Quadro e a Lista |
| SF-E9 | `UserAvatar` 30 (moldura 30, padding 2, raio 10) para o "Criada por" do preview; 40 (página), 44 e 36 (comentários) já existem | T16 |
| SF-E10 | Dados: `RequestDetailView` ganha `createdById` e `sectorColor`; `RequestComment` ganha `authorId` (já selecionado em `comments.ts`); avatares pela rota (`avatarUrl(id)`, PD-E1/SE-E1); "Criada por" da página inclinado −3° fixo, "Criada por" do preview com `avatarTilt(detail.id)` (o mesmo do cartão do Quadro), comentários `avatarTilt(comment.id)` (T18) | sem migração nem consulta nova |
| SF-E11 | `statusAgeLabel(daysInStatus)` em `features/requests/stale.ts`: "Mudou hoje" (0), "1 dia neste status", "{n} dias neste status" | README #5 §1.2 |
| SF-E12 | Voltar ao topo depois de mover (SC-D6): só com sucesso e só na página (`layout="page"`), `window.scrollTo({ top: 0, behavior })` com `"auto"` em movimento reduzido | README #5 §2 |
| SF-E13 | Comentários: "Ver comentários anteriores" continua `<a>` com `?comentarios=` (sai da interceptação de propósito) e ganha a âncora `#comentarios` (SC-D10). O compositor, nas duas peles, tem `maxLength` 2000 e desabilita "Comentar" com `body.trim() === ""` (SC-D7), mantendo o `FieldError` do servidor. **Página:** bloco com o contorno `inset 0 0 0 1.5px --border`, textarea `Textarea variant="surface" tone="accent"` com raio 16 e `min-h-24`, e o rodapé em linha com "{n}/2000" à esquerda (`aria-describedby`, sem `aria-live` por tecla) e "Comentar" (46) à direita. **Preview:** bloco `--accent` sem contorno, textarea `tone="card"` raio 16 `min-h-[84px]`, **sem** contador, e "Comentar" (44, Satoshi 700 14, padding `0 20`) abaixo do textarea com `self-start`. O contador conta pontos de código (`codePointLength`, o mesmo do schema) | README #5 §2 e #4 §8.6 |
| SF-E14 | `CancelReasonForm` sai do `CancelRequestDialog` num `refactor` (SC-D3), com `layout: "dialog" \| "inline"`; a validação e a action são as de hoje; o contador conta pontos de código. **`dialog`** (a página): rótulo Geist Mono 11 maiúsculo "Motivo do cancelamento", textarea `surface` `tone="accent"` raio 16 `min-h-24` `maxLength` 500, a linha de baixo com "Obrigatório." (Geist 13) à esquerda e "{n}/500" (Geist Mono 12) à direita; com erro, a mensagem do `cancelRequestSchema` (ou a do servidor) **substitui** o "Obrigatório." no mesmo lugar, em `--danger-foreground`, o contador fica à direita e o textarea ganha o contorno `inset 0 0 0 2px --danger-foreground`; botões "Voltar" (`accent`) e "Cancelar solicitação" (`danger-solid`), `pill-dialog`. **`inline`** (o preview): bloco `--danger` (raio 24, padding 18, gap 12); rótulo Satoshi 700 15; textarea `tone="card"` raio 16 `min-h-[84px]` (padding `12 14`) com o placeholder "Por que esta solicitação vai ser cancelada?", **sem** "Obrigatório." nem contador; com erro, a mensagem embaixo do textarea; botões "Cancelar solicitação" (`danger-solid`, desabilitado a .45 sem texto) e depois "Voltar" (fundo `--card`, `--foreground`), `pill-sm`, largura do conteúdo, `flex-wrap` com gap 8 | README #4 §8.4 e #5 §4 |
| SF-E15 | **Dialog global** (`ui/dialog.tsx`, T12): véu `bg-scrim` (.45, SC-D9) sem blur (`supports-backdrop-filter:backdrop-blur-none`), animado pelo `overlayMotion` como o `SheetOverlay`; painel `--card`, raio 32, padding 24, gap 18, `shadow-dialog` **e o `ring-1 ring-foreground/10` de hoje** (no escuro o painel fica a 1,28:1 contra o véu, `contraste.md` §2.2); título e descrição num grupo com gap 6; 480 centrado de 860 em diante; abaixo de 860, preso embaixo a 12px das bordas, `max-height: calc(100dvh - 24px)` e rolagem interna; título Satoshi 900 26 `-0.02em`; descrição 15 `--muted-foreground`; rodapé sem a faixa, botões à direita com gap 8 (`pill-dialog`); o X só onde existe hoje (`EditDialog`, `PasswordResetLinkButton`), com tooltip "Fechar" (fecha a P47); movimento do painel por um preset `dialogMotion` em `lib/motion.ts` (fade e 8px de subida; só fade com movimento reduzido); o toast fica **acima** do véu e do painel (z-index), para não ser coberto pelo diálogo preso embaixo | uma casca só; um commit para o primitivo e outro para os ajustes das telas que o usam |
| SF-E16 | Preview (`RequestSheet`): no desktop, painel com top, right e bottom de 12, `width: min(540px, calc(100% - 24px))`, raio 32, `--card`, `shadow-preview` e o `ring-1 ring-foreground/10` (como o Dialog); no celular, bottom sheet com `top: 5%`, raio `32 32 0 0` e a alça (40×5, raio 9, `--muted-foreground` a .45, 10 de padding em cima); véu `bg-scrim`; um `SheetContent` só, com a posição por CSS (`max-md:`/`md:`) e a direção da entrada escolhida por `useIsMobile()` (`useSyncExternalStore`): o painel só monta em navegação no cliente (a rota interceptada), então não há HTML do servidor para divergir; só a entrada anima (SO-D9) | README #4 §8 |
| SF-E17 | Barra do topo do preview (padding `14 20 12`): o **"Fechar" continua no `RequestSheet`** (40, `accent`, Satoshi 700 14, `max-md:h-11`, à direita, gap 10 dos selos), presente no carregamento, no erro e no "não encontrada"; os selos (o `xl` e a parada, gap 6) vêm do `RequestDetail variant="sheet"` (o status vem do servidor e muda com `router.refresh()`), do esqueleto e do erro, num espaço que não passa por baixo do "Fechar". O corpo rola (padding `4 20 28`, gap 28) e volta ao topo ao abrir outra solicitação (`key` por id) | um botão de fechar sempre; os 5 casos da trava continuam mirando o mesmo "Fechar" |
| SF-E18 | Tokens `--shadow-dialog` (`0 30px 80px rgba(0,0,0,.45)`) e `--shadow-preview` (`0 30px 80px rgba(0,0,0,.4)`) no `@theme`; o scrim fica o `--scrim` (.45) | `contraste.md` §3 |
| SF-E19 | O "Nova solicitação" ganha só a casca (SF-D1): o `max-h-[calc(100dvh-2rem)] sm:max-w-lg` de hoje sai para a regra do Dialog global; teste a 390 com altura reduzida (o teclado virtual); o foco devolvido ao gatilho só no desktop (no celular, a P131 registra o tooltip do gatilho `hero` que reabre por foco) | T19 opção b |
| SF-E20 | `error.tsx` em `src/app/(app)/@detalhe/(.)solicitacoes/[id]/` (SF-D3, P54; não na raiz do slot, que cobre as outras rotas espelho): um client component que monta o **próprio `<RequestSheet>`** aberto (o erro sobe acima da `page` que o renderiza), com a barra (o "Fechar" e a trava de um `router.back()`), o título "Não foi possível abrir a solicitação." e "Tentar de novo" chamando o **`retry`** (refaz a busca no servidor, como o `(app)/error.tsx`); registra o erro com `logServerError` | o `(app)/error.tsx` continua para o resto |
| SF-E21 | `avatarTilt` sai de `features/handovers/historyPresentation.ts` para `src/lib/avatarTilt.ts` num `refactor` (o roteiro já previa; a F é a quinta tela que o usa) | uma regra de inclinação só |
| SF-E22 | Terceira largura do pixel: **1200** (área útil 920: uma coluna, `h1` 60) e um estado a **1100** (área útil 820: `h1` 48) | os dois cortes da página |
| SF-E23 | Esqueletos: `RequestDetailSkeleton layout="page"` (o link, os selos, o `h1` em duas linhas, a descrição e a grade com dois cartões à esquerda e três à direita, raio 30) e `layout="sheet"` (os selos da barra em bloco de esqueleto, ao lado do "Fechar" real do `RequestSheet`, e os blocos do corpo; nunca duas colunas) | README #5 §6 |
| SF-E24 | Texto digitado no preview: o primeiro Esc com o bloco de cancelamento inline aberto (ou com o "Apagar comentário?" aberto) fecha **só** o bloco ou o diálogo e mantém o texto do motivo enquanto o painel estiver aberto; o segundo Esc fecha o painel. Fechar o painel (Esc, véu, "Fechar") descarta de propósito o compositor e o motivo, como o X da D (`ui-rules.md §2.7`). Sair por um link com rascunho ("Abrir página completa" no preview, "Ver comentários anteriores" na página, que recarrega) descarta sem aviso: **pendência nova** `Aberto, não triado`, no molde da P128 e da P130 | o rascunho em memória por solicitação seria escopo novo |
| SF-E25 | `TimelineStep` (D) ganha a variante opt-in `spacing="request"`: o conteúdo com padding `4 0 20` (o último passo **mantém** os 20) e a linha de 2px indo do marcador (4 de margem) até o fim do passo, sem vão até o próximo; o padrão (`spacing` ausente) é o de hoje, e a Entrega e as Correções da Passagem de turno não mudam (teste). No preview, `spacing="request-sheet"`: padding `3 0 18` | acrescentar variante em vez de duplicar; a geometria do #5 não é a da D |

### 2.3 Já decididas (não reabrir)

- **T2** (o preview do #4 na F), **T7** (44 abaixo de 860; desktop na medida do protótipo), **T8** (sombras como token),
  **T9** (`--danger` só em Solicitações; `danger-solid` nasce aqui), **T10** (cores de status do código), **T11** (avatares:
  medir; a rota com cache, PD-E1), **T12** (Dialog global), **T13** (toast em pílula da D, com o ícone do #3), **T14** (`panel`),
  **T16**, **T18** (inclinação por posição: −3° fixo no "Criada por", estável por comentário), **T19** (SF-D1).
- **SO-D9** (só a entrada do preview anima), **SC-D1** a **SC-D13**.
- Regras de negócio intactas: `requestCapabilities`, `canDeleteComment` (só o autor, nunca o motivo, nunca em setor inativo:
  igual ao protótipo), `moveTargets` (da Cancelada, os três do Quadro), as actions, a checagem de conflito, `?comentarios=`,
  os limites (`COMMENT_MAX_LENGTH` 2000, `CANCEL_REASON_MAX_LENGTH` 500, `TIMELINE_LIMIT` 200, `COMMENTS_PAGE_SIZE` 50).

### 2.4 Desvios declarados (o `pixel.md` registra cada um)

| Desvio | Onde | Motivo |
|---|---|---|
| Cores de status do código (Solicitada neutra, Em separação azul), não as do protótipo (azul e âmbar) | selos, Mover para, círculos | T10 |
| `--danger`/`--danger-foreground` do projeto, não o `--dang`/`--dangInk` do protótipo | Cancelar, "Apagar" em hover, erro do motivo, `danger-solid` | T9 |
| Véu de .45 (o `--scrim`), não .5 | diálogos | SC-D9 |
| O aviso de setor inativo da D (SF-D2) | página | dono |
| Toast em pílula da D (o ícone do #3) | todo o app | T13 |
| Padding inferior `pb-12` (48) do layout, não 56 | página | PT-D14 |
| Alvos de 44px abaixo de 860px ("Ver anteriores" de 40, "Apagar" de 32 e 28, "Fechar" de 40, "Abrir página completa" de 40, o link de Origem de ~40 quando cabe numa linha, `max-md:min-h-11`; botões de 52 e 44 na largura toda) | celular | T7 |
| Tooltip no X do Dialog onde ele existe | admin | AGENTS, P47 |
| O `ring-1 ring-foreground/10` no painel do Dialog e do preview (o protótipo só tem a sombra) | diálogos, preview | `contraste.md` §2.2: no escuro o painel fica a 1,28:1 contra o véu |
| Só a entrada do preview anima; a saída fecha na hora | preview | SO-D9 |
| "Nova solicitação" só com a casca (SF-D1) | diálogo | dono |
| "Apagar" no preview abre o diálogo de confirmação (o protótipo apaga direto) | preview | regra de hoje (`DeleteCommentButton`) |
| "Ver comentários anteriores": link com âncora e limiar de 50 no app (o protótipo mostra 4 e expande por estado) | página, preview | `COMMENTS_PAGE_SIZE`, SC-D10 |
| Contraste não-textual abaixo de 3 aceito: `--accent` sobre `--card` (Itens, comentário, textarea, Origem), o contorno de 1,5px do compositor, os botões `info` e `danger` sobre `--card` no escuro (1,02 e 1,01), os selos sobre o fundo e o painel do diálogo sobre o véu no escuro | todos | `contraste.md` §2.2 (o rótulo e o ícone identificam; T10, E) |

## 3. Escopo

**Dentro:** `src/app/(app)/solicitacoes/[id]/page.tsx`, `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx` e o
`error.tsx` novo do slot; `src/components/solicitacoes/` (`RequestDetail`, `RequestDetailSkeleton`, `RequestPageHeader` e
`RequestDetailBody` novos, `RequestStatusActions`, `MoveStatusButton`, `CancelRequestDialog` e `CancelReasonForm` novo,
`RequestTimeline`, `RequestComments`, `CommentComposer`, `DeleteCommentButton`, `RequestSheet`, `RequestStatusBadge`,
`StaleBadge`, `NewRequestDialog` (só a casca)); `src/components/ui/` (`dialog`, `card`, `badge`, `button`, `sheet` se
preciso); `src/components/app-shell/UserAvatar.tsx`; os consumidores do Dialog (`admin/ConfirmDialog`, `admin/EditDialog`,
`admin/team/PasswordResetLinkButton`, `passagens/CorrectionForm`); `src/features/requests/` (`detail.ts`, `comments.ts`,
`types.ts`, `stale.ts`, `urls.ts`); `src/lib/avatarTilt.ts` (do refactor), `src/lib/motion.ts`, `src/app/globals.css`; o seed e a
configuração visual; os E2E da §9; os documentos.

**Fora:** a tela de lista (E, pronta); o desenho do "Nova solicitação" (SF-D1); o redesenho das telas do admin (só a casca
do Dialog muda nelas); o Dashboard (G).

## 4. Fundação: tokens, variantes e peças

### 4.1 Tokens (com par no `themeContrast.test.ts`; contraste em `.git/sdd/visual-solicitacao-detalhe/contraste.md`)

| Token | Valor | Uso |
|---|---|---|
| `--shadow-dialog` | `0 30px 80px rgba(0,0,0,.45)` | o painel do Dialog (`shadow-dialog`) |
| `--shadow-preview` | `0 30px 80px rgba(0,0,0,.4)` | o painel do preview no desktop (`shadow-preview`) |

Pares novos no guarda: `danger-solid` (`--card` sobre `--danger-foreground`, e o hover), a variante `accent` (`--foreground`
sobre `--accent`, e o hover), o bloco `--danger` com o textarea `--card` e o texto `--foreground`, o "Apagar" em hover
(`--danger-foreground` sobre `--danger`) e o contador (`--muted-foreground` sobre `--card` e `--accent`).

### 4.2 Variantes e peças

- **`Card variant="panel"`** (SF-E5), **`Badge size="2xl"`** e os `size` `xl`/`2xl` dos selos (SF-E6), **`Button`**
  `danger-solid`, `accent`, `pill-sm` e `pill-dialog` (SF-E7), **`MoveStatusButton size="page" | "sheet"`** (SF-E8),
  **`UserAvatar` 30** (SF-E9), **`TimelineStep spacing`** (SF-E25).
- **`ConfirmDialog`** ganha `confirmVariant?: "destructive" | "danger-solid"` (padrão `destructive`, o de hoje): só o
  `DeleteCommentButton` passa `danger-solid`; o admin mantém o `destructive` (SC-D4: `--danger` só em Solicitações).
- **Dialog global** (SF-E15) e **`dialogMotion`** em `lib/motion.ts`.
- **`RequestPageHeader`**, **`RequestDetailBody`** (SF-E2, SF-E4), **`CancelReasonForm`** (SF-E14), **`statusAgeLabel`** (SF-E11).
- **Movimento** (só `m` e tokens): a entrada do Dialog (`dialogMotion`, o véu pelo `overlayMotion`) e do preview
  (`sheetMotion` de hoje, a direção por `useIsMobile`); o pendente dos botões pela `PENDING_OPACITY`; nada anima na carga.

### 4.3 Refatorações antes das features (commits `refactor`, testes verdes antes e depois)

1. `CancelReasonForm` sai do `CancelRequestDialog` sem mudar desenho nem comportamento (os 10 casos de
   `CancelRequestDialog.test.tsx` verdes antes e depois; eles passam a testar o formulário).
2. `avatarTilt` muda para `src/lib/avatarTilt.ts` (os quatro usos e o teste mudam de import; nenhum valor muda).

## 5. Dados

Sem migração. `RequestDetailView` ganha `createdById` e `sectorColor` (`getRequestDetail` já lê o setor e quem criou);
`RequestComment` ganha `authorId` (já no `select` de `listRequestComments`, falta no `map`). Testes PGlite: os campos novos;
`detail.test.ts` e `comments.test.ts` (com `toEqual` literal) acompanham; outro setor continua fora; setor inativo continua
sem ações. `requestHref` ganha a opção da âncora `#comentarios` (SF-E13), com teste. `statusAgeLabel` pura, com 0, 1, 2 e um
número grande.

## 6. Telas

### 6.1 Página: cabeçalho (README #5 §1)

Container de 1240 (o do layout), padding 40/16; padding do cabeçalho `20 0 36` (desktop) e `8 0 24` (celular); coluna com 18
entre o link e o bloco e **14** dentro do bloco (status, `h1`, descrição; medidas.md §1). "Ver todas as solicitações": pílula de
44 (`pill-sm`), padding `0 18 0 12`, `--card`, hover `--accent`, `ArrowLeft` 16, href `requestsHref(admin ? sectorId : null)`.
O bloco (linha de status, `h1` e descrição) tem `max-w-[880px]` (SF-E3). Linha de status (wrap, gap 6): o selo `2xl`, o de
parada `2xl` quando `stale`, e `statusAgeLabel` (Geist Mono 13, `--muted-foreground`). `h1` (SF-E3) "Solicitação para
{destino}". Descrição 18 (16,5 no celular), line-height 1.55, `pre-wrap`, `break-words`, `text-pretty`. Setor inativo: o
`ReadOnlySectorNotice` da D (SF-D2) com o próprio `max-w-[880px]`.

### 6.2 Página: corpo e cartões (README #5 §2, §3 e "Cartões")

Grade da SF-E4: principal com Itens e Comentários; lateral com Mudar status, Dados e Linha do tempo; uma coluna abaixo de 940
de área útil na ordem Mudar status → Dados → Itens → Linha do tempo → Comentários. Cartões `panel`.

- **Mudar status** (com `canMove`): `h2` 22; um `MoveStatusButton size="page"` por `moveTargets` (gap 8), empilhados; da
  Cancelada, os três do Quadro; com `canCancel`, "Cancelar solicitação" (mesmo formato, `danger-soft`, `CircleX`, 6 a mais em
  cima) abre o Dialog com o `CancelReasonForm layout="dialog"`; ao mover, o toast de hoje, a linha do tempo nova e o topo
  (SF-E12).
- **Dados** (`<dl>` sem `h2` visível, com `<h2 className="sr-only">Dados</h2>` para a região ter nome; o 1º `dt` a 26 do
  topo, como o protótipo): pares com gap 16; `dt` Geist Mono 11 maiúsculo
  `.06em` `--muted-foreground`; `dd` 15,5, gap 6. Setor (só admin): bolinha de 9 em `SECTOR_COLOR_BG` e o nome. Destino:
  `destinationLabel`. Criada por: `UserAvatar` 40 (−3°), o nome (Satoshi 700 15,5) e "dd/mm/aaaa às HH:MM"
  (`formatDateAtTimeBR`, Geist Mono 12,5) embaixo (gap 2). Origem: bloco `--accent` (raio 18, padding `10 14 10 12`, `Clipboard`
  16, gap 10, 14,5px, inline-flex de conteúdo, hover `brightness(1.08)`, `max-md:min-h-11`) com "Criada na passagem de
  {turno} de dd/mm/aaaa".
- **Itens**: `h2` 24 e, com pelo menos um item, "N itens" (`itemCountLabel`, Geist Mono 13) à direita pela baseline (sem item a contagem não aparece: o protótipo não mostra "0 itens", commit `be13ae5`); lista `--accent` raio 22, padding
  vertical 4; linhas com margem 18, padding 14, separador `--border` a partir da 2ª; nome 15,5; quantidade Satoshi 900 20
  `tabular-nums` e a unidade Geist Mono 12 (gap 6), o texto "12 rolo" continua num nó acessível (o E2E o procura); vazio:
  "Nenhum item." (15).
- **Linha do tempo** (`RequestTimeline layout="page"` sobre o `TimelineStep spacing="request"`, SF-E25): `h2` 22;
  `StatusCircle size={30} neutral="accent"` (gap 14 até o texto); a linha de 2px `--border` com 4 de margem até o fim do passo;
  texto com padding `4 0 20` (a última mantém os 20), gap 3; a frase
  (`timelineSentence`) 15/600, a data Geist Mono 12, e o motivo num bloco `--accent` (raio 14, padding `10 12`, 14px
  `--muted-foreground`, `pre-wrap`) com "Motivo: {texto}" num nó só.
- **Comentários** (`RequestComments layout="page"`, `id="comentarios"`): `h2` 24 "Comentários" ou "Comentários (N)"
  (`tabular-nums`); "Ver comentários anteriores" (pílula de 40, `--accent`, `ChevronUp` 15, `<a>` com a âncora); cada comentário
  num bloco `--accent` (raio 24, padding `16 18`, gap 14; 8 entre blocos) com o `UserAvatar` 44 (`avatarTilt`), o nome (Satoshi
  700 15,5) e a hora (Geist Mono 12; no celular quebra para a 2ª linha), "Apagar" (32, transparente, Geist 600 13,5,
  `--muted-foreground`, hover `--danger`/`--danger-foreground`, 44 no celular, `aria-label` de hoje; só com `canDelete`), o
  eyebrow "Motivo do cancelamento" (pílula de 22 em `--card`, Geist Mono 11 `.04em`) e o corpo 15,5/1.55 `pre-wrap`; vazio:
  "Nenhum comentário ainda.".
- **Compositor** (com `canComment`; a pele da página da SF-E13): bloco com `box-shadow: inset 0 0 0 1.5px --border`, raio
  24, padding 16, gap 10; o label mono "Novo comentário"; o textarea com o placeholder "Escreva para a equipe do setor"; o
  rodapé com "{n}/2000" à esquerda e "Comentar" (46, `--primary`, Satoshi 700 15, padding `0 22`; desabilitado .45 sem texto;
  "Comentando…" no pendente) à direita; os erros de hoje (`FieldError`).

### 6.3 Diálogos (README #5 §4, SF-E15)

Cancelar solicitação: título "Cancelar solicitação", descrição "O motivo fica na linha do tempo e nos comentários.", o
`CancelReasonForm layout="dialog"` da SF-E14 (com erro, a mensagem substitui o "Obrigatório." na mesma linha e o contador
fica à direita), botões "Voltar" (`accent`) e "Cancelar solicitação" (`danger-solid`), `pill-dialog`; o pendente
("Cancelando…"), o erro de rodapé e o stale-screen como hoje. Apagar comentário: "Apagar comentário?", "Ele some da solicitação
para todos." e "Apagar comentário" (`ConfirmDialog confirmVariant="danger-solid"`).

### 6.4 Preview (README #4 §8, SF-E16 e SF-E17)

Painel e barra da SF-E16/17. As seções do corpo têm `h3` Satoshi 700 19 `-0.01em` (Itens, Mudar status, Linha do tempo,
Comentários) e gap 12 (a linha do tempo 14; a lista de comentários 8). Corpo: (1) cabeçalho (gap 12) com o `SheetTitle`
"Solicitação para {destino}" (Satoshi 900 30, line-height 1.05, `-0.03em`), a descrição (16, `pre-wrap`) e "Abrir página
completa" (40, `accent`, ↗, 44 no celular); (2) Dados num bloco `--accent` (raio 24, padding `18 20`, grade `auto
minmax(0,1fr)` com gap `12 20`, `align-items: center`; `dt` mono 11; `dd` 14,5; Criada por com o `UserAvatar` 30
(`avatarTilt(detail.id)`) e "{nome} em dd/mm/aaaa às HH:MM"; Origem como link sublinhado); (3) Itens (lista `--accent` raio 22,
linhas com padding 12 e margem 16, "{qtd} {unidade}" em Satoshi 700 `tabular-nums`); (4) Mudar status (`MoveStatusButton
size="sheet"`; com `canCancel`, "Cancelar solicitação" em `danger-soft` que troca os botões pelo `CancelReasonForm
layout="inline"` da SF-E14); (5) Linha do tempo (`StatusCircle size={28}`, `TimelineStep spacing="request-sheet"`: texto
`3 0 18`, margem do motivo 4; frase 14,5/600); (6) Comentários: avatar 36 (moldura com padding 2 e raio 12), bloco `--accent`
raio 22 padding `14 16` gap 12, nome Satoshi 700 14 na mesma linha da data, "Apagar" de 28 (padding `0 10`; 44 no celular), o
eyebrow "Motivo do cancelamento" só como texto mono 11 `.06em` maiúsculo (sem pílula), corpo 14,5 com line-height 1.5; e o
compositor na pele do preview (SF-E13).

### 6.5 Dialog global nas telas (SF-E15, SF-E19)

`ConfirmDialog` e `EditDialog` (admin), `PasswordResetLinkButton` (a URL longa sem rolagem horizontal), o diálogo de descartar
do `CorrectionForm` (D), o `CancelRequestDialog` e o `NewRequestDialog` (só a casca). Os textos ficam; os botões do rodapé
passam ao `pill-dialog`, com as variantes de hoje no admin e na Passagem de turno, e as da §6.3 só nos consumidores de
Solicitações; o rodapé perde a faixa (o teste de hoje que fixa a faixa muda junto, P83).

### 6.6 Esqueletos e erro

`RequestDetailSkeleton` por `layout` (SF-E23); o `error.tsx` do slot (SF-E20).

## 7. Interação e acessibilidade

- O Dialog: foco preso, Esc fecha, o foco volta ao gatilho; "Apagar comentário?" aninhado no preview continua só fechando ele no
  primeiro Esc. No celular, o painel preso embaixo não deixa o fundo rolar.
- O preview: a trava de um `router.back()` só (os 5 casos de hoje ficam, mirando o "Fechar" do `RequestSheet`); o foco inicial é
  o padrão do Base UI, o primeiro focável, que é o "Fechar" nos três estados (carregando, pronto e erro), e nunca cai no `body`
  quando o conteúdo substitui o esqueleto; Esc e o véu fecham, com a regra da SF-E24 (o primeiro Esc fecha só o bloco de
  cancelamento ou o "Apagar comentário?" aberto).
- A ordem do corpo da página no celular (SC-D11, aceita): no DOM e no foco, a coluna principal (Itens, Comentários) e depois a
  lateral (Mudar status, Dados, Linha do tempo); na tela, a ordem do `order` (Mudar status, Dados, Itens, Linha do tempo,
  Comentários). O teste fixa as duas ordens (a do DOM e o `order` computado) e a ausência de `id` repetido.
- Alvos de 44 abaixo de 860 (T7); tooltip em controle só com ícone; o contador com `aria-describedby`.
- Sem largura nem `matchMedia` no render das telas com HTML do servidor (a página); o preview só monta no cliente (SF-E16).
- Voltar ao topo (SF-E12) sem `smooth` com movimento reduzido.

## 8. Erros e limites

- Conflito ao mover e ao cancelar: as mensagens e o stale-screen de hoje.
- Textos longos: descrição de 500 sem espaço, destino "Outro" de 80, motivo de 500, comentário de 2.000 (`min-w-0`,
  `break-words` nos cartões, no `h1` e no painel).
- 0 (só "Nenhum item.", sem a contagem), 1 e 50 itens; 0 e 50+ comentários ("Ver comentários anteriores"); linha do tempo com 1 e 200 entradas (a lateral rola,
  SC-D12); Cancelada sem itens.
- Permissão: operador sem a linha "Setor" e sem setor alheio; setor inativo sem Mudar status, compositor e "Apagar"; o
  "Apagar" só no comentário próprio e nunca no motivo.
- Não encontrada: o `notFound()` de hoje (página) e o do sheet com a barra.
- Erro no preview: dentro do painel (SF-E20).

## 9. Testes

Erro, limite e permissão, não só o caminho feliz; estilo provado por estilo computado (não por classe) para cor, foco e
tamanho.

- **Puros:** `statusAgeLabel`, `requestHref` com a âncora, o `dialogMotion` (os dois ramos).
- **Componentes:** `Card panel`, `Badge 2xl`, `Button danger-solid`/`accent`/`pill-sm`/`pill-dialog`, `UserAvatar` 30,
  `MoveStatusButton` `page` (o rótulo longo quebra a 390) e `sheet` (e `sm`/`default` sem mudança), os selos `xl`/`2xl` (o
  `OpenRequestItem` continua 24; o `pl-[9px]` do preview), `TimelineStep spacing` (o padrão da D sem mudança),
  `RequestPageHeader`, `RequestDetailBody` (a ordem do DOM e o `order` computado), `RequestStatusActions` (`layout`, Cancelada,
  cancelar inline e por diálogo, o primeiro Esc fecha só o bloco), `CancelReasonForm` (vazio, só espaços, 501, erro do servidor
  no lugar do "Obrigatório.", stale, pendente, contador por pontos de código com 3 emoji contando 3, as duas peles),
  `RequestTimeline` (30/28, linha, a última, o motivo num nó), `RequestComments` (avatar, "Apagar" só no próprio e nunca no
  motivo, eyebrow nas duas peles, âncora), `CommentComposer` (as duas peles: contador só na página; desabilitado sem texto e
  com só espaços; erro do servidor; texto preservado), `RequestSheet` (painel, "Fechar" presente no esqueleto e no erro, topo ao
  trocar de id, a trava, o foco que não cai no `body`), o Dialog (casca, `ring-1`, véu sem blur, X com tooltip, rodapé sem
  faixa, `max-h` e rolagem, o toast acima), os consumidores do Dialog (textos iguais; `ConfirmDialog confirmVariant`), o
  `error.tsx` do slot (um filho que lança dentro do `<RequestSheet>`: a mensagem dentro de `role=dialog`, "Tentar de novo"
  chamando o `retry`, "Fechar" com um único `router.back()`), `RequestDetailSkeleton` nas duas peles.
- **Servidor (PGlite):** `createdById`, `sectorColor`, `authorId`; o escopo do operador; setor inativo.
- **E2E:** `e2e/solicitacoes.spec.ts`: (b) o preview com o **cancelamento inline** (reescrito: com o bloco aberto, o
  primeiro Esc fecha só o bloco e a URL continua a do detalhe; o segundo fecha o preview), mover e comentar; (d) o cancelar na
  página pelo Dialog novo; novos: voltar ao topo depois de mover (SC-D6), "Ver comentários anteriores" com a âncora (SC-D10), a
  ordem do DOM e a visual no celular (SC-D11), a lateral sticky com rolagem (SC-D12), o Dialog preso embaixo a 390 com a altura
  reduzida (o teclado) no "Nova solicitação" e num `EditDialog`, com o toast acima dele (o erro dentro do painel, P54, fica no
  Vitest: não há gancho para o slot lançar no E2E); `e2e/cadastros.spec.ts` com os nomes de hoje; `e2e/touch-targets.spec.ts` com a página, o preview aberto e o
  diálogo de cancelar a 390; `e2e/hydration.spec.ts` com a página a 1440 e 390 e o preview aberto; provas por estilo
  computado (o `h1` 60/48/36 nas três áreas úteis, as duas colunas a 940, o raio e a sombra do Dialog, o foco do "Fechar").

## 10. Verificação visual

### 10.1 O mundo visual

Relógio visual: 27/11/2026 18:00 (SP). O estado do seed `solicitacao-detalhe:*` reproduz as quatro solicitações do protótipo
(`DETAIL_EXAMPLES` em `.git/sdd/visual-solicitacao-detalhe/proto.config.mjs`, que a tarefa do seed leva ao vocabulário):
`separacao` (Em separação há 2 dias, 3 itens, origem na passagem do Turno 3 de 25/11, 7 comentários), `parada` (Solicitada há
4 dias, 1 item), `entregue` (destino "Outro", 3 eventos, 1 comentário), `cancelada` (setor Carga, sem itens, o motivo na
linha do tempo e no comentário) e `inativo` (o `separacao` com o setor ULD inativo). Cada um devolve o id da solicitação que o
par abre (`request` no `state.json`). As pessoas: Ana Teste (admin), Carla Teste (colega), Bruno e Diego. Os estados
`solicitacao-completa:*` e a configuração `scripts/visual/screens/solicitacao-completa.mjs` da PR #13 dão lugar aos da F. O
preview usa o seed `solicitacoes:varias` da E e as cópias da E.

### 10.2 Pares

Cada estado em 1440×900 e 390×844, escuro e claro; 1200×900 (SF-E22) em `separacao` e `cancelada`; 1100×900 em `separacao`
(o `h1` de 48); a sidebar recolhida num estado. Máscaras: a sidebar do shell, as imagens e o cabeçalho (76px).

| Estado | Como chega |
|---|---|
| `separacao-admin`, `separacao-colega`, `inativo-admin` | o app pela URL `/solicitacoes/{request}` (mostra os 7 comentários: o limite é 50); o protótipo abre e clica "Ver comentários anteriores" (mostra 4 e expande; `equivalence`) |
| `parada-admin`, `entregue-admin`, `cancelada-admin` | a URL (1 ou nenhum comentário: os dois lados mostram tudo) |
| `dialogo-cancelar` | clicar "Cancelar solicitação" nos dois lados (desktop e celular) |
| `dialogo-cancelar-erro` | clicar "Cancelar solicitação" e confirmar vazio nos dois lados |
| `dialogo-apagar` | o protótipo expande os comentários; clicar "Apagar" no comentário de Ana Teste nos dois lados |
| `compositor-digitando` | o protótipo expande os comentários; digitar um texto do vocabulário no compositor nos dois lados |
| `preview-quadro` (1440) e `preview-lista` (390) | o seed da E; clicar o primeiro cartão (Quadro) ou a primeira linha (Lista) nos dois lados |
| `preview-cancelar` | no preview, clicar "Cancelar solicitação" nos dois lados (o bloco inline) |

Meta: cerca de 0,1 a 0,2% por par, com os resíduos da §2.4 (as cores de status e o `--danger` são o maior). Mexeu numa peça
medida (`Dialog`, `Badge`, `Button`, `UserAvatar`, `Card`, `ReadOnlySectorNotice`, `TimelineStep`, os selos, o
`MoveStatusButton`), rerodar os pares da tela dona (Passagens, Passagem de turno, Início, Solicitações). O admin não tem pares
(layout antigo): a legibilidade cobre a casca do Dialog nele.

### 10.3 Legibilidade

`visual:audit` na página (os cinco estados), no preview aberto, nos diálogos, e nas vizinhas tocadas pelo Dialog global (o admin
com o `EditDialog` e o `ConfirmDialog` abertos, a Passagem de turno com o diálogo de descartar), a 1440, 820 e 390, nos dois temas.
Um achado só é defeito novo se o par não estiver na linha de contraste não-textual aceito da §2.4.

## 11. Documentos

`ui-registry.md` (peças novas e `Histórico`), `ui-tokens.md` (`--shadow-dialog`, `--shadow-preview`, `Badge 2xl`, `Button
danger-solid` e `pill-sm`, `UserAvatar` 30, `Card panel`), `ui-rules.md` (o Dialog global: uma casca só; a pele por `layout`, nunca
por contêiner), `library-docs.md` (o Dialog do Base UI com a casca e o `dialogMotion`), `architecture.md` (registro com as decisões
da §2), `progress-tracker.md`, `pendencias.md` (P47 e P54 resolvidas; P44 e P122 com `Atualização`; o que a revisão final mandar),
`memory.md` e, fora do git, o roteiro §2 e §3 depois do merge. A pendência nova da SF-E24 (rascunho perdido ao sair por um
link) entra como `Aberto, não triado`.

## 12. Riscos

1. **Peças compartilhadas com o Quadro e a Lista** (`MoveStatusButton`, os selos): tamanhos novos opt-in; a pele da página não vaza.
2. **Dialog global** muda seis arquivos e as telas do admin e da operação: um commit para o primitivo e outro para os ajustes;
   os E2E de cadastros procuram os diálogos pelo nome.
3. **Preview responsivo** num `SheetContent` só (SF-E16); hidratação conferida no E2E.
4. **Ordem do celular** por `display: contents`: o foco segue o DOM; nenhum `id` repetido.
5. **E2E de texto exato** (`12 rolo`, `Motivo: …`, `/Ana Teste cancelou/`): o texto continua num nó.
6. **Corte de 940** só se confere no navegador (as capturas do README são a 920 com o limite baixado).
7. **Toast sob o Dialog preso embaixo** (o toast a 24 do fundo, o painel a 12): o z-index do toast fica acima do véu e do painel
   (SF-E15), conferido no E2E a 390.
8. **`TimelineStep` compartilhado** com a Passagem de turno: a variante é opt-in; os pares da D rodam de novo.
9. **Pouca memória**: um servidor e um navegador por vez.

## 13. Critério de pronto

- As telas como na §6, com os pares da §10.2 em cerca de 0,1 a 0,2% (resíduos declarados) e a legibilidade sem defeito novo.
- As peças da §4 registradas e com teste de uso; os guardas verdes.
- Revisão por tarefa limpa, revisão final em 3 lentes sem Critical nem Important aberto.
- Portão: `check-types`, `lint`, Vitest em seis partes (a soma bate com o `git ls-files`), `test:e2e`, `build`,
  `visual:names --range=main...HEAD` limpo, nenhum arquivo do handoff no git.
- Documentos da §11 e o walkthrough didático no chat.
