# Visual Passagem de turno, refeita (spec de design)

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

Data: 2026-12-01 · Branch: `feat/visual-passagem-de-turno-refeita` (base `012e5e8`, merge do PR #17) · Handoff #3
(`design_handoff_passagem_de_turno/`). Processo: `/handoff-visual`, passo 4 do plano aprovado pelo dono em 2026-11-30
(D, depois E, F e G, uma por vez). Pendência que fecha: **P121**. Ganham `Atualização`: P34, P36, P67, P72 e P127 (itens
5, 9 e 11).

**Esta spec substitui a de 2026-11-29** (`2026-11-29-visual-passagem-de-turno-design.md`, da outra IA, PR #11), que
ganha um aviso no topo. A base é o código de hoje, conferido em `.git/sdd/visual-passagem-de-turno/mapa-atual.md`
(Etapa 0.5, 2026-12-01). A auditoria de 2026-11-30 (`.git/sdd/auditoria/passagem-de-turno.md`, PT-01 a PT-20) é o
histórico: o hotfix (PR #15) fechou PT-01 a PT-06 e o "Cancelar" com confirmação do PT-09.

## 1. Objetivo

Levar os quatro estados do fluxo de passagem ao handoff #3, sem tocar nas regras de negócio:

- **Preenchendo** (`/passagens/nova`): o que falta da casca (seletor `fit`, turno e data lado a lado, observação em três
  estados, "N de M com valor", rail por modo, **barra fixa abaixo de 1080px**, vazios em cartão, esqueleto na grade);
- **Resumo** (`/passagens/[id]`): refeito pelo README §2 e pelo item 5 do pack do Início (cartão do setor com o horário
  grande e o bloco de status, rail "Entrega" com avatares, linha do tempo das correções, seções em cartão);
- **Corrigir** e **Corrigir com motivo** (`?editar=1`): hero, rail e barra por modo, selos "Era X", lista de alterações,
  erro do motivo com contorno e foco, aviso de saída;
- **as peças que o roteiro manda nascer na D**, para a E, a F e a G (§4): `RailLayout`, `TimelineStep`,
  `HandoverStatusBlock`, o toast em pílula, `--danger` e o `danger-soft`, os selos de 22 e 28, `Input`/`Textarea`
  `surface`, `UserAvatar` 64, o `tone` do `EmptyCard` e o `ShiftSelect` sobre o `ui/select`;
- o que o PR #11 pulou: pixel, legibilidade, revisão final, documentos, portão e o E2E da passagem padrão (PT-D15).

**Regra de ouro:** se aumenta o atrito de quem passa ou recebe o turno, está errado. Os três pontos que mais pesam aqui:
a barra fixa ("Entregar turno" sempre à mão no celular), nenhum texto digitado perdido (PT-D1) e o número de ações da
passagem padrão, que não pode subir (PT-D15).

**O protótipo manda no valor fino.** Os px vêm das cópias renderizadas em `.git/sdd/visual-passagem-de-turno/proto/`
(30 cópias com o mesmo mundo do seed visual, §10.1) e das medidas da Etapa 0.6 (`medidas/`). O README e as screenshots
(reduzidas) são o guia. Onde o README e o protótipo divergem, vale o protótipo, e a divergência entra no `pixel.md`.

## 2. Decisões

### 2.1 Do dono

| # | Decisão | Efeito |
|---|---|---|
| Lote 0 | Todas as do roteiro §4.1 (T1 a T20) e §4.4 (PT-D1 a PT-D15) como recomendado | ver §2.3 |
| PD-D1 (2026-12-01) | O termo nº 30 sai da lista de nomes: o selo "Era outra obs." do README §4 é texto de interface | a lista ficou com 135 linhas (cópia da anterior em `.git/sdd/visual-passagem-de-turno/`); o selo fica como no handoff |

### 2.2 De engenharia (ciência do dono)

| # | Decisão | Por quê |
|---|---|---|
| PD-E1 | Os avatares da D (quem entregou, quem confirmou, quem corrigiu e "Último salvamento") vêm da rota `/api/avatar/v1/<semente>` (`avatarUrl`), não de data URI | a mesma escolha do dono para as listas (PF-D2): cada avatar é baixado uma vez e reaproveitado, e o HTML não carrega de 12 a 38 KB por pessoa (duas vezes, com o RSC). A P126 continua só para o avatar do shell. Semente nula nunca chama `avatarUrl` |
| PD-E2 | O `ShiftSelect` passa a usar as partes do `ui/select` (popup, opção, `Check` reservado, `popupMotion`, `chevronMotion`); o gatilho escuro de 64px continua dele | PF-E2. O gatilho do `ui/select` é a pílula clara de 44 dos filtros; o turno é um campo escuro com rótulo "TURNO", nome e horário. O `ui/select` passa a exportar as partes, sem mudar o uso de Passagens |
| PD-E3 | `RailLayout` decide as colunas por **container query** (`@min-[1080px]/main`), só com CSS. O rail e a barra existem no DOM nas duas larguras e o que não vale fica com `display: none`. Cada região tem `data-slot` próprio (`rail`, `bar`) | nada de largura medida em JS no render (P125, erro #418). `display: none` tira o controle duplicado da árvore de acessibilidade. No jsdom (sem CSS) os dois aparecem: os testes de unidade escopam por `within(data-slot)` e a prova de "só um visível" vai ao E2E |
| PD-E4 | O `Toaster` lê o deslocamento de baixo de uma variável CSS (`offset={{ bottom: "var(--toast-offset, 24px)" }}`). A barra, **depois da hidratação** (efeito com `ResizeObserver` sobre ela mesma), grava `--toast-offset: 96px` no `<html>` enquanto está visível (tem caixa) e o apaga quando some ou desmonta. Na troca de rota (entregar leva ao resumo, que não tem barra), o toast desce para 24px com ela | o `Toaster` é global e fica fora do `@container/main`: um `:has()` casaria a barra escondida por `display: none` no desktop largo. O efeito roda depois da hidratação e só lê a própria caixa, sem decidir layout. E2E: a 1440 o toast fica a 24px da borda; a 1280 e a 390, com a barra, a 96px |
| PD-E5 | Toast global em pílula (T13) para todo o app, estilizado pelas `classNames` do sonner 2.0.8 (o ciclo de vida, a entrada, a saída e o arrasto continuam do sonner): sucesso em `--primary`; erro em `--danger` com `CircleAlert`; centrado embaixo | um toast só no app (roteiro §3.3). As telas do admin passam a ver o toast novo; a legibilidade mede as duas |
| PD-E6 | A observação do item guarda o rascunho **local** (README "Estado"); vai ao formulário no ✓, no Enter e no blur com texto **quando o foco sai do grupo do editor** (`relatedTarget` fora do campo, do X, do ✓ e do excluir); X, ✓ e excluir usam `onPointerDown` com `preventDefault` para não tirar o foco do campo; X e Esc descartam; entregar, ver o resumo e trocar turno ou data confirmam o que estiver aberto; o rascunho aberto entra no `hasUnsaved` do aviso de saída | PT-D1 (Lote 0). Nenhum caminho perde texto digitado, e o X nunca grava (o defeito PT-02 vinha do blur que confirmava antes do clique) |
| PD-E7 | "Com valor" (no "N de M com valor" e no checklist) = quantidade > 0 **ou** observação com texto depois do `trim`; "Preenchido" das textareas = texto com `trim` não vazio. O indicador do checklist fica feito com N ≥ 1 (nunca exige N = M). Uma função pura só devolve a contagem e o `done` de cada linha | PT-D7 e PT-20 (texto só de espaços não conta) |
| PD-E8 | Os selos "Era X" e a lista de alterações saem de uma função pura que compara os valores do formulário com os iniciais **com a mesma normalização do servidor** (`normalizeFreeText`, `normalizeItemNote`: espaço duplicado, só espaços e `null` igual a vazio), reusando os rótulos de `features/handovers/diff.ts`. Mudança só de observação conta como campo alterado ("{item} · observação") e o selo diz "Era outra obs."; mudança de texto entra como "{campo} · texto" | o servidor registra exatamente essas mudanças (`diffHandover`); o rail não pode prometer uma alteração que o servidor descarta nem esconder uma que ele grava. O protótipo não conta a mudança só de observação (desvio declarado) |
| PD-E9 | Na situação "Não confirmada" o bloco de status usa `--on-pastel-warning-soft` e `--on-pastel-warning` (fixos, medidos nos 5 pastéis) com `TriangleAlert` e o rótulo "Não confirmada"; o rail mantém "Confirmar recebimento" | PT-D8. `canConfirm` já é verdadeiro nessa situação (`access.ts:38`); a D não muda a regra |
| PD-E10 | O erro do motivo usa a mensagem do código ("Informe o motivo da correção.") | o README pede para conferir a cópia com o código; o E2E (e) depende dela |
| PD-E11 | Nomes novos do `Badge`: `sm` = 22 e `xl` = 28 (a escala fica `default` 20 · `sm` 22 · `md` 24 · `lg` 26 · `xl` 28; o 30 da F será `2xl`). Variante nova `on-pastel` | os nomes `default`, `md` e `lg` já existem e são usados; numerar quebraria todos os usos |
| PD-E12 | `Input` e `Textarea` ganham `variant="surface"` com `tone="accent" \| "card" \| "on-pastel"`, 16px em todos os breakpoints e foco por anel de 2px na tinta | PT-D12. `accent` sobre cartão (observação, ocorrências, recebimento, motivo); `card` dentro de bloco `accent` ou `danger` (a F); `on-pastel` no cartão amarelo. O padrão das outras telas não muda |
| PD-E13 | O seletor de setor do admin em `/passagens/nova` passa a `layout="fit"` | README §1.1 ("o mesmo da tela Passagens"); a PA-D12 (segmentos iguais) vale só para o Início |
| PD-E14 | A observação do recebimento e o motivo seguem sem autosave e sem rascunho local. No "Corrigir com motivo", com alteração ou motivo: `beforeunload` (recarregar, fechar a aba) e o mesmo diálogo "Descartar a correção?" do "Cancelar" no voltar "Resumo" do hero e na barra. A navegação pelos links do shell e pelo voltar do navegador não é interceptada: vira pendência nova `Aberto, não triado` | PT-D1: a correção não tem autosave; hoje voltar ou fechar a aba perde tudo em silêncio. O Next não tem bloqueio de navegação do cliente para o shell inteiro; o resíduo fica registrado, não escondido |
| PD-E15 | Terceira largura do pixel: **1280** (área útil abaixo de 1080: a barra fixa aparece no desktop e o rail do resumo desce) | é a largura em que o layout muda de forma, como pede a skill |
| PD-E16 | O contador mantém a pílula de 48 e os botões de 40 **em todas as larguras**; abaixo de 860 só a área de toque cresce a 44 (pseudo-elemento), sem mudar o desenho. Sai o `max-md:size-11` de hoje (pílula de 52 no celular) | T7 e PT-D11: o desenho é o do protótipo (48 a 390); a área de 44 de cada botão cabe na pílula sem cobrir o valor |
| PD-E17 | O "Registrar correção" fica sempre habilitado (exceto no envio). Ordem dos erros: motivo vazio primeiro (cliente, foco no motivo); depois o `NO_CHANGES` do servidor como erro do formulário | é o comportamento de hoje; o rail já mostra "Nenhuma alteração ainda" antes do clique |
| PD-E18 | Os rótulos da observação: "Adicionar observação **em** {item}" (o do protótipo e o do código de hoje; o E2E usa) e "… **de** {item}" nos outros cinco (README) | o protótipo manda; mudar quebraria o E2E sem ganho |
| PD-E19 (execução, 2026-12-01) | Os selos das duas seções de solicitações da passagem (a do formulário e a do resumo) saem sem ícone; o texto do status continua | decisão do controlador no passe de pixel: o protótipo e o README §1.3 ("linhas iguais às do card de Solicitações do Início") não mostram ícone. Amplia a exceção D-V5, que era só do cartão do Início (`architecture.md`); vai ao dono como ciência |

### 2.3 Já decididas (não reabrir)

- **T6** (Base UI `Select`), **T7** (44px abaixo de 860px; desktop na medida do protótipo; o contador mantém os botões
  de 40 e amplia só a área, PT-D11), **T8** (sombras e `--menu` como tokens), **T9** (`--destructive` para texto de
  erro, `--danger` suave para ação perigosa e para o "Tentar de novo"), **T13** (toast em pílula; "Desfazer" na exclusão
  da observação, de 6 a 8s com pausa no foco e no hover; cerca de 2,6s sem ação), **T15** (a mensagem real do erro do
  autosave, sem prometer "guardadas neste aparelho"), **T16** e **PF-E3** (botões `pill` 48, `pill-md` 52, `pill-lg` 56,
  `icon-pill` 44), **T17** (o horário do turno no resumo é o atual: `Atualização` na P34), **T18** (inclinação por
  posição: no #3, −4° quem entregou, +3° quem confirmou, −3° nas correções; o rascunho mantém a do pack no Início).
- **PT-D1** a **PT-D15** (roteiro §4.4). **PF-D1** (setores em ordem alfabética), **PF-D2**, **PF-E2**, **PF-E4** (cartão de
  raio 28 é classe).
- Regras de negócio intactas: D13, as capacidades (`canEditDirectly`, `canDeliver`, `canConfirm`,
  `canCorrectWithReason`), `MAX_DAYS_BACK`, as server actions, o autosave e o `flush` antes de entregar ou trocar de turno.

### 2.4 Desvios declarados (o `pixel.md` registra cada um)

| Desvio | Onde | Motivo |
|---|---|---|
| Alvos de 44px abaixo de 860px (botões do contador com área de 44 e desenho de 40, PD-E16; X, ✓ e excluir da observação já têm 44; voltar de 36 com área de 44) | celular | T7 |
| Mudança só de observação conta em "N campos alterados" e aparece na lista ("{item} · observação") | Corrigir com motivo, rail | PD-E8 (o servidor registra) |
| O status "Salvo às…" que o protótipo deixa na barra do Corrigir com motivo não existe no app (sem autosave); a região é mascarada no par | Corrigir com motivo, barra | PD-E14 |
| Observação do recebimento em 16px (o protótipo usa 15) | Resumo, rail | iOS (`ui-rules.md §2.3`) |
| Pressão pelos tokens do projeto (`PRESS_SCALE` .97 nos CTAs, `PRESS_SCALE_ICON` .94 nos botões de ícone), não os .98 e .92 do README | todos | tokens de `lib/motion.ts`; diferença imperceptível |
| Toast pela animação do sonner (entrada, saída, arrasto), não por Motion | todo o app | PD-E5 |
| A barra fixa aparece sem animação de entrada | Preenchendo, correções | nada anima na carga (PD-E3) |
| Tooltip em todo controle só com ícone (X, ✓, excluir, −, +) | todos | `AGENTS.md` |
| Erro do motivo: "Informe o motivo da correção." | Corrigir com motivo | PD-E10 |
| Erro do autosave: a mensagem real, sem a frase do outbox | Preenchendo, Corrigir | T15 |
| Bloco "Confirmada": tinta `#123b27` (o `#14402a` do README reprova no lilás) | Resumo | PK-D2 |
| "Não confirmada" (o README não desenha) | Resumo | PD-E9 |
| O menu do turno abre com a opção marcada destacada (foco do teclado do Base UI) | Preenchendo | P127 item 11, resíduo aceito em Passagens |
| Padding inferior `pb-12` (48) do layout, não os 32 do README | todas | PT-D14: muda só se o par mostrar diferença na barra |
| Rolar ao topo instantâneo (`router.push`), sem a rolagem suave (execução, 2026-12-01) | todas | decisão da montagem do plano; registrado no `pixel.md` |

## 3. Escopo

**Dentro:** os quatro estados nas duas rotas (`nova/page.tsx`, `[id]/page.tsx` e os componentes de
`src/components/passagens/`), as seções de solicitações dessas rotas (`OpenRequestsNowSection`,
`OpenRequestsAtDeliverySection`: só a casca), o gatilho "+ Nova solicitação" (só a pílula), o `ReadOnlySectorNotice`
(usado também na Solicitação, que a F refaz), os primitivos e tokens da §4, os dados da §5, o seed e a configuração
visual da tela, os E2E da §9 e os documentos.

**Fora:** o diálogo "Nova solicitação" (F, T19); a persistência local do rascunho (P67, T15); o `fill_ms` (P72 b); o
Início (só a extração do `HandoverStatusBlock`, sem mudar o desenho, com os pares do Início rerodados); a lista de
Passagens (os itens 1 a 4, 6, 8 e 10 da P127 são dela); o avatar do shell (P126).

## 4. Fundação: tokens, variantes e peças compartilhadas

### 4.1 Tokens novos (`globals.css`, com par no `themeContrast.test.ts`)

| Token | Escuro / Claro | Uso | Contraste medido (`contraste.md`) |
|---|---|---|---|
| `--danger` | `#3a1f1b` / `#fbe3df` | fundo do excluir observação, do "Tentar de novo" e do toast de erro | — |
| `--danger-hover` | `#4a2621` / `#f7d3cd` | hover do `danger-soft` | — |
| `--danger-foreground` | `#ff9393` / `#b80000` (os valores do `--destructive`) | texto e ícone sobre `--danger` e `--danger-hover` | 7,08 / 5,65 (base); 6,19 / 4,99 (hover) |
| `--on-pastel-warning-soft` | `rgba(196,120,0,.24)` fixo | fundo do bloco "Não confirmada" | — |
| `--on-pastel-warning` | `#452b00` fixo | texto e ícone do bloco | lilás 5,21 · pêssego 6,36 · azul 6,07 · verde 6,52 · rosa 6,00 |
| `--shadow-bar` | `0 16px 40px rgba(0,0,0,.3), 0 0 0 1px var(--border)` | barra fixa | — |
| `--shadow-toast` | `0 16px 40px rgba(0,0,0,.35)` | toast | — |

O par "Não confirmada" segue o padrão do `--on-pastel-success` (fundo com `-soft`, tinta sem sufixo) e substitui o
`--on-pastel-warning` e `-foreground` do roteiro (PT-D8); o roteiro é corrigido depois do merge (§11).

**Nomes do README → tokens do projeto** (nunca o nome do protótipo em classe: foi o erro do PT-01):

| README | Token |
|---|---|
| `--surface` / `--surface2` | `--card` / `--accent` |
| `--muted` (**texto**) | `--muted-foreground` (o `--muted` do projeto é fundo, igual ao `--card`) |
| `--ink` | `--foreground` |
| `--line` | `--border` |
| `--btn` / `--btnInk` | `--primary` / `--primary-foreground` |
| `--info` / `--infoInk` | `--info` / `--info-foreground` |
| `--err` / `--errBg` | `--destructive` (texto de erro) e `--danger-foreground` / `--danger` (T9) |
| `#1c1b19`, `#f2efe8` | `--on-pastel`, `--on-pastel-ink` |
| `#ffd23f`, `#3b3628`, `#4a4332` | `--highlight`, `--on-highlight-muted`, `--on-highlight-soft` |
| `rgba(28,27,25,.08)` / `.10` | `--on-pastel-soft` / `--on-pastel-secondary` |
| `rgba(46,125,79,.22)` + `#14402a` | `--on-pastel-success-soft` + `--on-pastel-success` (`#123b27`, PK-D2) |

Os valores dos cartões pastel (`--on-pastel*`, `--on-pastel-success*`, `--highlight`, `--on-highlight-*`) já existem. O
`themeContrast.test.ts` ganha: `--danger-foreground` sobre `--danger` nos dois temas; o bloco "Não confirmada" nos cinco
pastéis; `--info-foreground` sobre `--info` composto sobre `--card` (selo "Era X"); `--primary-foreground` sobre
`--primary` (toast); o status curto da barra (`--muted-foreground` sobre `--menu`); `--muted-foreground` sobre `--card` e
sobre `--accent` (ajudas, unidade, observação salva).

### 4.2 Variantes

- **`Button`**: `danger-soft` (`bg-danger text-danger-foreground`, hover `bg-danger-hover`, foco do projeto). Nunca
  `bg-destructive/10` (abaixo do AA).
- **`Badge`**: tamanhos `sm` (22: padding-x 9, gap 5, ícone 11, Geist 11.5/600) e `xl` (28: padding-x 12, gap 6, ícone
  14, Geist 13/600) e a variante `on-pastel` (`bg-on-pastel-secondary text-on-pastel`, igual nos dois temas).
  `leading-[normal]` depois do `text-*` (twMerge).
- **`Input` e `Textarea`**: `variant="surface"` e `tone` (PD-E12). `Input surface`: altura 44, raio 16, 16px.
  `Textarea surface`: raio 20, 16px, `resize-y` (o protótipo mantém a alça); a altura vem de `rows` por uso:
  ocorrências e próximo turno `rows={4}` com mínimo de 120 (o protótipo mede 124); motivo `rows={3}` com mínimo de 96;
  observação do recebimento `rows={3}` com mínimo de 84, padding 12/14 e raio 18. Foco: anel de 2px na tinta do tom
  (`--foreground`, ou `--on-pastel` no tom `on-pastel`), sem `outline-offset`. Nenhum `md:text-sm`.
- **`UserAvatar`**: tamanho 64 (raios da moldura e da imagem pelo protótipo).
- **`EmptyCard`**: `tone="card" | "sector"` (com `color: SectorColor`): no `sector` o cartão fica na cor do setor e o
  texto em `--on-pastel`/`--on-pastel-muted`; o botão da ação vira `on-pastel`. `avatarSize` aceita 64.
- **`DashedTile`**: `radius` opcional (o indicador de 22 do checklist é redondo; o tile de 40 da linha do tempo, raio
  pelo protótipo).
- **`ui/select`**: exporta as partes que o `Select` já usa por dentro, `SelectPopup` (aceita largura e `sideOffset`:
  o turno abre a 72px do topo do campo, na largura dele) e `SelectItem` (aceita `className` e `children`: a opção do
  turno tem 46 com nome e horário), sem mudar o `Select` de Passagens. O nome do tipo `SelectOption` que já existe não
  muda. A extração é o `refactor` 4 da §4.4; o `ShiftSelect` passa a usá-las depois (PD-E2).

### 4.3 Peças novas

- **`RailLayout`** (`app-shell/RailLayout.tsx`): `{ children, rail, bar?, railBelow: "hide" | "stack" }`. Com área útil
  ≥ 1080 (`@min-[1080px]/main`): grade `minmax(0,1fr) 340px`, gap 20, rail `sticky top-5` com `self-start`. Abaixo: uma
  coluna; o rail some (`hide`, Preenchendo e correções) ou desce para o fim (`stack`, Resumo); a `bar` só aparece abaixo.
  A barra é filha **em fluxo**, depois da grade, com `margin-top` 20 e `sticky` (`bottom-3` no celular, `bottom-5` no
  desktop estreito): ela ocupa o próprio espaço e repousa depois do último campo, então o conteúdo não ganha padding
  extra. Regiões com `data-slot="rail"` e `data-slot="bar"` (PD-E3). A primeira tarefa confere que nenhum ancestral do
  `SidebarInset` tem `overflow` diferente de `visible` (o `sticky` falha com ele).
- **`TimelineStep`** (`app-shell/TimelineStep.tsx`): `{ marker, children, last? }`: o marcador (avatar ou tile), a linha
  vertical de 2px em `--border` até o próximo passo (`aria-hidden`), nenhuma linha no último. Lista semântica (`ol`/`li`)
  por quem usa. A F reusa (`RequestTimeline`).
- **`HandoverStatusBlock`** (`passagens/HandoverStatusBlock.tsx`): extraído do `MyShiftCard` num `refactor` próprio
  (`STATUS_TONE` continua exportado e lido pelo guarda; pares do Início rerodados), depois ganha `unconfirmed` (PD-E9).
  Largura inteira, raio 22, `px-[22px] py-[18px]`, Satoshi 700 16, ícone 18.
- **Toast** (`ui/sonner.tsx`, PD-E5, sonner 2.0.8): pílula de 48px (`--primary`/`--primary-foreground`), padding
  `0 20px 0 14px`, gap 10, um círculo de 24 em `--primary-foreground` com o check de 13 (traço 3) em `--primary`, texto
  Satoshi 700 15; `--shadow-toast`; `bottom-center`, centrado na janela (não na área do conteúdo), a
  `var(--toast-offset, 24px)` da borda (PD-E4); 2600ms sem ação; com ação ("Desfazer", um botão nosso no `action`)
  7000ms, sem expirar enquanto o botão tem foco (no foco o toast é reemitido com o mesmo `id` e `duration: Infinity`; no
  blur, volta aos 7000) e pausado no hover pelo próprio sonner; erro em `--danger`/`--danger-foreground` com
  `CircleAlert`. O estilo vai pelas `classNames` (`toastOptions`) e por classes com tokens; a entrada, a saída e o
  arrasto continuam os do sonner, com o ramo de movimento reduzido conferido no CSS dele (se faltar, uma regra
  `prefers-reduced-motion` no `globals.css`). Provas no E2E por estilo computado: fundo, cor, sombra, altura de 48 e o
  deslocamento de 24 ou 96.

### 4.4 Refatorações antes das features (commits `refactor`, testes verdes antes e depois)

1. `initialValues`, `applyChange` e `sameValues` saem de `HandoverForm` e `CorrectionForm` para
   `features/handovers/handoverValues.ts` (puro, sem `server-only`).
2. `HandoverStatusBlock` sai do `MyShiftCard` (pares do Início rerodados, sem diferença).
3. A contagem do checklist e do "N de M" sai do `HandoverForm` para uma função pura (com o `trim` da PD-E7 entrando
   como `fix` à parte, com teste).
4. `ui/select` exporta `SelectPopup` e `SelectItem` sem mudar o `Select` (`select.test.tsx` verde, pares de Passagens
   rerodados no pixel).

O `sectorColor` do `HandoverForm` deixa de ter o padrão silencioso `"lilac"` (PT-20): o tipo o exige no rascunho e o
Corrigir não o recebe (não há cartão do setor), com teste de tipos.

### 4.5 Movimento (`lib/motion.ts`, só `m` e tokens, ramo reduzido sempre)

Nenhum preset novo de entrada: o toast anima pelo sonner (PD-E5) e a barra aparece sem animação (PD-E3; ela existe
desde a carga). A linha da observação troca de estado sem animar a altura. O chevron do turno e do acordeão "Demais
itens" usam o `chevronMotion`; o popup do turno, o `popupMotion`. A cor do cartão do setor continua no `SectorColorFade`
(`COLOR_FADE`) quando o admin troca de setor. Pressionar: `PRESS_SCALE` nos CTAs, `PRESS_SCALE_ICON` nos botões de
ícone e `scale(.9)` nos do contador (token novo `PRESS_SCALE_COUNTER = 0.9`).

## 5. Dados

Sem migração e sem consulta nova. Campos a mais nas consultas que já existem:

| Campo | Onde | Fonte |
|---|---|---|
| `sectorColor` | `HandoverSummary` | `sector.color` no `select` de `getHandoverSummary` |
| `shiftStartsAt`, `shiftEndsAt` | `HandoverSummary` | o turno atual (T17, P34) |
| `deliveredById`, `confirmedById` | `HandoverSummary` | já carregados em `HandoverRow` |
| `correctedById` | `SummaryCorrection` | `handoverCorrection.correctedBy` no `select` de `loadCorrections` |

Os avatares são `avatarUrl(id)` montados no servidor (`HandoverDetail`), só quando o id existe (PD-E1). O "Último
salvamento por {nome}" já tem `SavedMark.byId`. `?editar=1` deixa de rodar o `getHandoverSummary` antes da decisão do
modo (hoje paga `findHandoverById` duas vezes): melhoria sem mudança de comportamento, com teste.

Testes de servidor (PGlite): os campos novos; outro setor continua 404; correção sem autor ativo continua listada.

## 6. Telas e componentes

### 6.1 Layout geral (README "Layout geral")

- Conteúdo com `max-width` 1240, padding lateral 40 (16 no celular). Cartões: raio 32, `--card`, padding `28px 32px`
  (22 no celular); cartões com lista: `28px 32px 12px` (`22px 22px 8px`); gap 16. Cartões do rail: raio 28, padding 24.
- **Hero** pelo `PageHero`: voltar em pílula de 36 ("Passagens" no resumo, "Resumo" nas correções), `h1` 72/60/44, o
  subtítulo em 17px e, nas correções, a linha de contexto mono 13 "{Setor} · {Turno} · {dd/mm/aaaa}".
- Rolar ao topo ao trocar de estado (entregar, ver resumo, corrigir): rola a **janela**, suave salvo com movimento
  reduzido (roteiro §3.2). (execução, 2026-12-01) Ficou instantâneo: o `router.push` já leva ao topo, sem a rolagem suave (§2.4).

### 6.2 Preenchendo

- **Seletor de setor** (admin, sem "Todos"): `SectorPicker layout="fit"`, ordem alfabética (PD-E13, PF-D1).
- **Cartão do setor** (`HandoverSectorCard`): eyebrow "SETOR" (mono 12), nome 40/32, e os dois campos escuros **lado a
  lado** (`flex-wrap`, gap 10): Turno `flex 1 1 240px` e Data `flex 0 1 220px`, altura mínima 64, raio 24. Turno: rótulo
  mono 11 a .65, nome Satoshi 900 20 e horário mono 14 a .75, chevron que gira (`chevronMotion`); popup (PD-E2) a 72px,
  largura total, raio 22, padding 6, opções de 46 com `Check`, nome e horário. Data: `input type="date"` sem borda em
  Satoshi 900 20, `min` = hoje − `MAX_DAYS_BACK`, `max` = hoje, ícone do calendário claro sobre o campo escuro nos dois
  temas. Trocar turno ou data navega como hoje (`router.push`, `beforeNavigate`, `flush`), com tudo travado durante o
  `busy` e o **foco devolvido ao gatilho** quando ele reabilita (P121).
- **Solicitações abertas**: cartão com título Satoshi 700 20, a descrição do README, as linhas de hoje (`OpenRequestItem`)
  e as ações: "+ Nova solicitação" em pílula de 44 `--accent` e "Ver todas as solicitações" em texto `--muted-foreground`.
- **Controles e Estoque** (`HandoverFields`): um cartão por seção; cabeçalho com o título e "N de M com valor" (mono 12,
  PD-E7); a ajuda (14px); linhas com `border-top` e `py-4`. Linha (`ItemLineField`): nome em Satoshi 700 16 (quebra
  linha), contador e unidade (14, `min-w-[52px]`) e a observação. Contador (`QuantityCounter`, PD-E16): pílula de 48 em
  `--accent`, padding 4, em todas as larguras; botões de 40 (área de 44 abaixo de 860); − transparente (opacidade .35
  com 0), valor de 56px em Satoshi 900 20 com `--muted-foreground` quando 0, + em `--primary`; foco seleciona tudo; só
  dígitos, até 5.
- **Observação** (`ItemNoteField`, novo, PD-E6), três estados: (1) "+ Adicionar observação": botão transparente de 32,
  raio pílula, padding `0 12px 0 8px`, `margin-left: -8px` (o `Plus` 14 alinha com o nome), Geist 13.5/500 em
  `--muted-foreground`; hover fundo `--accent` e texto `--foreground`; (2) editando: `Input surface` de 44 com
  `maxlength=200` e foco automático, X (`--accent`) e ✓ (`--primary`, desabilitado com .4 quando vazio e sem observação
  anterior), Esc e Enter; salvar vazio apaga; (3) salva: bloco clicável `--accent` raio 16 (mínimo 44, padding 10/16,
  gap 10, `cursor: text`) com `PencilLine` 15 em `--muted-foreground` e o texto 15, e o excluir (`danger-soft`, 44,
  `Trash2` 17). Excluir apaga na hora (vai ao autosave) e mostra "Observação excluída." com "Desfazer". Rótulos
  (PD-E18): "Adicionar observação em {item}", "Observação de {item}", "Editar observação de {item}", "Cancelar
  observação de {item}", "Salvar observação de {item}", "Excluir observação de {item}". Tooltip em X, ✓ e excluir.
- **Ocorrências do turno**: cartão com o rótulo (Satoshi 700 20), a ajuda e `Textarea surface` (120, `maxlength=2000`).
- **Fica para o próximo turno**: cartão `--highlight` com o rótulo Satoshi 900 26/22 e `TriangleAlert`, a ajuda em
  `--on-highlight-muted` e `Textarea surface tone="on-pastel"`.
- **Rail** (área útil ≥ 1080): "Antes de entregar" (4 linhas de 44: Controles "N de M", Estoque "N de M", Ocorrências e
  Próximo turno com "Preenchido"/"Vazio"; indicador de 22: preenchido em `--primary` com check quando a linha está feita
  pela PD-E7, ou `DashedTile` redondo) e o cartão de ação: `<output aria-live="polite">` do autosave, "Entregar turno" (`pill-lg` 56, largura
  inteira, `ArrowRight`; "Entregando…" a .6) e a ajuda de 13px "Você ainda pode corrigir até alguém confirmar o
  recebimento.".
- **Barra fixa** (`HandoverStickyBar`, abaixo de 1080): pílula `--menu`, padding `8px 8px 8px 18px`, `--shadow-bar`;
  à esquerda o status curto (ellipsis; no erro vira o botão "Não salvo · Tentar de novo"), à direita "Entregar turno"
  (`pill` 48). O rail e a barra chamam o **mesmo** `deliver()`.
- **Autosave** (`AutosaveIndicator`): os cinco estados do README (§1.8) com a mensagem real no erro (T15) e o "Tentar de
  novo" em `danger-soft` de 40 (44 no celular); variante `compact` para a barra.
- **Vazios** (`EmptyCard`): sem itens (avatar 64, `tone="card"`, textos por papel, "Ir para Itens" só para o admin; o
  formulário de ocorrências e próximo turno continua); sem turnos (substitui o corpo: `tone="sector"`, avatar 84, "Ir
  para Turnos" só para o admin); setor inativo e nenhum setor ativo (PT-D8: `EmptyCard tone="card"` com os textos de
  hoje). As artes de avatar dos vazios são sementes de arte novas (`AVATAR_ART_SEEDS`).

### 6.3 Resumo

- Grade do `RailLayout` com `railBelow="stack"`.
- **Cartão do setor**: o setor e, à direita, o selo "Corrigida" (`Badge on-pastel xl` com `PencilLine`) quando houver
  correções; o turno (Satoshi 700 20), o horário grande (Satoshi 900 56/44, `tabular-nums`; o atual, T17) e a data (mono
  14); o `HandoverStatusBlock` (Aguardando, Confirmada por {nome}, Não confirmada).
- **`ReadOnlySectorNotice`**: cartão `--card` com contorno `inset 0 0 0 1px --border`, raio 24, tile de 36 em `--accent`
  com `Lock`; esconde todas as ações (como hoje).
- **Fica para o próximo turno**: cartão `--highlight` com o bloco interno `--on-pastel-soft`, raio 22, padding 20/22,
  16px, `leading-[1.55]`, `pre-wrap`; vazio "Nada registrado para o próximo turno." em `--on-highlight-soft`.
- **Solicitações** (snapshot): o mesmo cartão da §6.2, com "Como estavam na entrega, em {data} às {HH:MM}." e o "Agora:
  {status}" de hoje; sem o botão de nova.
- **Itens**: um cartão por seção, só com valor ou observação, linhas com padding 14/0: nome (Satoshi 700 16) e
  observação (13.5, `--muted-foreground`); à direita o valor Satoshi 900 24 `tabular-nums` e a unidade. Os zerados num acordeão "Demais itens: 0 (N)" (raio 24,
  altura 56, chevron que gira). Sem destaque: "Nenhum item com valor ou observação.".
- **Ocorrências**: cartão com o texto em `pre-wrap`; vazio "Nenhuma ocorrência registrada." em `--muted-foreground`.
- **Correções** (`CorrectionsTimeline` sobre o `TimelineStep`, gap 14 entre passos): avatar de 36 (moldura `--frame`,
  −3°), o campo (Satoshi 700 16), o valor antigo riscado em `--muted-foreground`, `ArrowRight` e o novo em peso 600,
  "Motivo: {motivo}" (14, o motivo como foi digitado, sem pontuação acrescentada) e "{autor} · {data hora}" (mono 12).
- **Rail "Entrega"** (`DeliveryTimeline`, servidor): dois passos no `TimelineStep`, cada um com o rótulo mono 11 em
  maiúsculas ("ENTREGUE", "RECEBIMENTO", como no protótipo): "Entregue por {nome} em {data} às {HH:MM}." com avatar 40
  a −4°; "Recebido por {nome} em {data} às {HH:MM}." com avatar 40 a +3°, ou o `DashedTile` 40
  com `Clock` e "Aguardando recebimento." em `--muted-foreground`; gap 12 entre passos; a observação do recebimento num
  bloco `--accent` raio 16, com o prefixo "Observação do recebimento:" de hoje. Depois: `canConfirm` → divisória,
  "Observação do recebimento (opcional)", `Textarea surface` (`maxlength=500`) e "Confirmar recebimento" (`pill-lg`,
  `Check`; "Confirmando…"); quem entregou → o aviso em `--info`/`--info-foreground` raio 16; ações em pílulas de 44
  `--accent` ("Corrigir" com `canEditDirectly`, "Corrigir com motivo" com `canCorrectWithReason`) e o link "Ver todas as
  passagens".

### 6.4 Corrigir (entregue, não confirmada)

Hero "Corrigir passagem" com o subtítulo do README, voltar "Resumo" e a linha de contexto. Os mesmos itens e textareas
do Preenchendo, com autosave; sem cartão do setor e sem solicitações. Rail: o cartão de ação com o autosave e "Ver
resumo" (`pill-md` 52), **sem checklist**; barra: o status curto e "Ver resumo".

### 6.5 Corrigir com motivo (confirmada, admin)

Hero com o subtítulo do README. Sem autosave (nada é gravado até registrar). Cada item alterado ganha o selo "Era
{valor}" (`Badge info sm`, `PencilLine` 11), ou "Era outra obs." quando só a observação mudou (PD-E8), logo depois do
nome do item, no mesmo `flex-wrap` (gap 10), antes do contador. Cartão "Motivo da
correção" (título Satoshi 700 20, `Textarea surface` obrigatória, `maxlength=500`, a ajuda "Obrigatório. Aparece na lista
de correções."); erro sem motivo: contorno `inset 0 0 0 2px --destructive` no cartão, a mensagem (14, 600,
`role="alert"`) e **foco na textarea** (nos dois caminhos: validação no cliente e resposta do servidor; ordem da
PD-E17). Rail em **dois cartões** (gap 16): o das alterações (padding 24, gap 12; título Satoshi 700 18 "N campos
alterados", "1 campo alterado" ou "Nenhuma alteração ainda"; vazio com a ajuda "Altere os valores ao lado. O servidor
registra só o que mudou." em 14 `--muted-foreground`; cada linha com o campo à esquerda, 14 com ellipsis, e à direita,
em mono 12, "18 → 20", "observação" ou "texto") e o de ação (gap 14: "Registrar correção" `pill-md`, "Registrando…", e
"Cancelar" `pill` 48 `surface`, com o diálogo de hoje). Barra: "Cancelar" e "Registrar". Aviso de saída e diálogo no
voltar "Resumo" quando há alteração ou motivo (PD-E14). Depois de registrar: volta ao resumo com o selo, a linha do
tempo e o toast "Correção registrada.".

### 6.6 Esqueletos

`nova/page.tsx` e `[id]/page.tsx` desenham a mesma grade do `RailLayout` (hero, cartão do setor, dois cartões e o rail),
sem o seletor de setor (PF-E6), para a página não pular ao carregar. (execução, 2026-12-01) O esqueleto do resumo
(`HandoverDetailSkeleton`) tem o cartão do setor e quatro cartões na coluna, um por seção, mais o rail (o plano, Task 15,
mandou quatro e o controlador manteve).

## 7. Interação e acessibilidade

- Hover `--accent` nas linhas e botões neutros e `brightness` nos blocos e botões de ícone, 150ms; active pelos tokens de
  pressão (§4.5); foco do projeto (`focus-visible`, `outline-offset-2` sobre os campos escuros) e anel de 2px nos campos
  `surface`.
- Todo controle só com ícone com `aria-label` e tooltip. Avatares decorativos (`alt=""`) com o nome sempre ao lado.
- Alvos de 44px abaixo de 860px (T7); o contador amplia só a área (PD-E16: desenho de 40 dentro da pílula de 48).
- `aria-live="polite"` no status do autosave (rail e barra: só um deles fica visível; o escondido sai da árvore).
- A barra é sticky no fim do fluxo: repousa depois do último campo e não o cobre, sem padding extra além do `pb-12` do
  layout. Com o teclado virtual, o E2E a 390 confere que o campo em foco fica visível acima da barra.
- Teclado: Esc fecha o popup do turno e cancela a observação; Enter salva a observação; o foco volta ao gatilho que abriu
  (turno, observação).

## 8. Erros e limites

- Autosave com erro: "Não salvo." + a mensagem real + "Tentar de novo" (rail) / "Não salvo · Tentar de novo" (barra).
  Excluir observação com o autosave falhando: o erro aparece como em qualquer campo; o "Desfazer" repõe o texto.
- Limites: quantidade 0 a 99.999 (já); observação 200; ocorrências e próximo turno 2000; recebimento e motivo 500.
- Nomes longos de item quebram linha sem empurrar o contador; nome longo de pessoa no rail quebra linha.
- Vazios: sem itens, sem turnos, setor inativo, nenhum setor ativo, nenhum item com valor, nenhuma ocorrência, nada para
  o próximo turno, nenhuma solicitação.
- Situações: aguardando (quem confirma, quem entregou), confirmada, confirmada e corrigida, não confirmada, setor inativo.
- Permissão negada: operador de outro setor continua 404; o operador não vê "Corrigir com motivo"; o admin não confirma
  a própria entrega.

## 9. Testes

Padrão `code-standards.md §7`: erro, limite e permissão negada, não só o caminho feliz; estilo provado por estilo
computado (não por classe) para cor, foco e tamanho.

- **Puros**: `handoverValues`, a contagem "com valor" (0 com observação, 0 sem, só espaços, 99.999), as alterações e o
  "Era X" (só a observação → "Era outra obs."; voltar ao original tira a linha), o rótulo "N campos alterados".
- **Componentes**: `ItemNoteField` (3 estados, Esc, Enter, ✓ desabilitado, blur para fora confirma, excluir e
  "Desfazer", com um pai que guarda estado; **tocar no X depois de digitar não confirma nem grava**: `userEvent.click`
  dispara o blur, e o pai não recebe a mudança nem o autosave roda; o mesmo para o Esc e o excluir), `HandoverForm`
  (entregar e ver resumo confirmam a observação aberta; os dois "Entregar turno", achados por `within` no
  `data-slot="rail"` e no `data-slot="bar"`, chamam o mesmo `deliver()`; checklist só no rascunho; os testes de hoje que
  acham um botão só passam a escopar por região), `HandoverHeader` (trava e foco devolvido), `ShiftSelect`
  (teclado, `disabled`, chevron), `AutosaveIndicator` (5 estados e o compacto), `RailLayout`, `TimelineStep`,
  `HandoverStatusBlock` (3 tons), `DeliveryTimeline`, `CorrectionsTimeline`, `CorrectionForm` (erro e foco nos dois
  caminhos, lista de alterações, `beforeunload`), `EmptyCard tone`, `Badge` novos, `Input`/`Textarea surface`, toast.
- **Servidor (PGlite)**: os campos da §5.
- **Guardas**: `themeContrast` (§4.1), `themeTokens`, `rawColors`, `motionUsage`, `uiRegistryDoc`, `pendenciasDoc`.
- **E2E**: `e2e/passagem.spec.ts` atualizado (rótulos da observação, o estado "salva" depois do reload, a barra no
  celular, o toast, "Era X", o erro do motivo com foco, a confirmação do "Cancelar"); **`e2e/passagem-padrao.spec.ts`
  (PT-D15)**: a passagem padrão (3 itens com valor, 2 observações, uma ocorrência e a entrega) conta as ações (cliques,
  teclas e campos) e o tempo, rodada na `main` (antes) e na branch, com o número de ações como medida; o resultado vai ao
  PR e à `Atualização` da P72; `e2e/touch-targets.spec.ts` com o admin em `/passagens/nova`, o resumo e a barra;
  `e2e/hydration.spec.ts` com `/passagens/[id]` e a correção no celular; provas por estilo computado (16px, foco dos
  campos `surface`, contraste do toast e do bloco "Não confirmada", só um entre rail e barra visível a 390, 1280 e 1440,
  o toast a 24px a 1440 e a 96px com a barra, o diálogo no voltar "Resumo" da correção alterada).

## 10. Verificação visual

### 10.1 O mundo visual (o seed e as cópias do protótipo têm os mesmos dados)

Relógio visual: 27/11/2026 18:00 (SP); o turno sugerido é o Turno 2. Setor ULD (lilás); itens Rede de proteção e Cinta
azul (controle, unidade) e Stretch (estoque, rolo); pessoas Ana Teste (admin), Bruno, Carla e Diego Teste. Os textos
vêm de `scripts/visual/vocabulary.mjs`, que ganha `history.receiptNote` e `history.countReason`.

| Estado do seed (`passagem-de-turno:`) | O que grava |
|---|---|
| `preenchendo` | rascunho de hoje, Turno 2: Rede 3, Cinta 1, Stretch 12, sem textos; salvo às 17:58 por Ana; 2 solicitações abertas (1ª solicitada, parada há 4 dias; 2ª em separação, há 3) |
| `preenchendo-cheio` | o mesmo, com a observação na Rede e as duas textareas preenchidas |
| `sem-itens`, `sem-turnos` | os itens (ou os turnos) do ULD desativados |
| `resumo-aguardando`, `resumo-confirmada`, `resumo-corrigida`, `resumo-inativo` | a entrega de 26/11, Turno 2: Rede 20 (com a observação), Cinta 0, Stretch 15, os dois textos; entregue por Bruno às 21:52; confirmada por Carla às 22:06 com a observação do recebimento; corrigida por Ana em 27/11 às 09:10 (Rede 18 → 20 com `countReason` e a ocorrência com `correctionReason`); no inativo o ULD fica inativo. As duas solicitações do snapshot: a 1ª solicitada desde 22/11 às 21:00 (parada há 4 dias na entrega e hoje), a 2ª em separação desde 23/11 às 21:00 (há 3) e entregue em 27/11 às 08:00 (o "Agora: Entregue") |
| `resumo-voce-entregou` | a mesma entrega, entregue por Diego (quem olha) |
| `resumo-nao-confirmada` | a entrega de 26/11 aguardando e uma entrega mais nova do ULD (27/11, Turno 1): a situação `unconfirmed` (PD-E9). Sem cópia do protótipo: entra na legibilidade e no E2E de contraste, não no pixel |
| `corrigir`, `corrigir-motivo` | a entrega aguardando (Corrigir) ou confirmada (com motivo), aberta pela Ana |

Em todo estado o Stretch é `stock` em `rolo` (como no estado `geral`) e as solicitações do `preenchendo` são as mesmas
duas do snapshot, ainda abertas. O `resetVariable` passa a reativar itens e setores (hoje só turnos e pessoas). Os
motivos aparecem como foram gravados (sem ponto acrescentado), nos dois lados. A configuração versionada
(`scripts/visual/screens/passagem-de-turno.mjs`) e o estado do seed entram por uma tarefa do plano, antes dos passes.

### 10.2 Pares

Cada estado em 1440×900 e 390×844, escuro e claro; 1280×900 (PD-E15) em `preenchendo-admin`, `preenchendo-erro`,
`preenchendo-cheio`, `corrigir`, `corrigir-motivo`, `resumo-aguardando` e `resumo-corrigida`; um estado com a sidebar
recolhida. Máscaras: sidebar, imagens e o cabeçalho do shell (76px), como em Passagens. Estados de interação (passos nos
dois lados, salvo onde diz `equivalence`):

| Estado | Passos |
|---|---|
| `observacao-editando` | em `preenchendo-cheio`: clicar "Adicionar observação em Cinta azul" e digitar um texto do vocabulário |
| `menu-turno` | clicar o gatilho "Turno" |
| `preenchendo-erro` | app: `failRequests` nas ações e um clique em "Aumentar Rede de proteção" seguido de "Diminuir" (`equivalence`: a cópia `preenchendo-erro` usa `salvamento: "Erro"`) |
| `motivo-alterado` | em `corrigir-motivo`: clicar "Aumentar Rede de proteção" |
| `motivo-erro` | em `corrigir-motivo`: clicar "Registrar correção" sem motivo (execução, 2026-12-01: o passo clica "Registrar", o nome que casa o botão do rail e o da barra, um por largura) |
| `demais-itens` | no resumo: abrir "Demais itens" |

O toast (2,6s) e a troca de estado depois de entregar ficam fora do pixel: provados no E2E por estilo computado.

Meta: cerca de 0,1 a 0,2% por par; os resíduos aceitos vão listados no `pixel.md`. Mexeu numa peça já medida (o
`ui/select`, o `EmptyCard`, o `PageHero`, o `MyShiftCard`, o toast), rerodar os pares da tela dona (Passagens e Início).

### 10.3 Legibilidade

`visual:audit` nas duas rotas (com o `resumo-nao-confirmada`) e nas vizinhas tocadas por mudança global (o toast em
todo o app, o `ReadOnlySectorNotice` na Solicitação, o `ui/select` em Passagens, o `HandoverStatusBlock` no Início), a
1440, 820 e 390, nos dois temas.

## 11. Documentos

`ui-registry.md` (peças novas e `Histórico` datado das que mudaram; o `ShiftSelect` deixa de dizer que não reaproveita o
`ui/select`), `ui-tokens.md` (tokens da §4.1 e as escalas do `Badge`, do `UserAvatar` e do `Input`/`Textarea`),
`ui-rules.md` (a regra "texto digitado nunca se perde", PT-D1, com o escopo: todo campo de texto livre das telas novas),
`library-docs.md` (o toast: `offset`, ação, duração e pausa; as partes do `ui/select`), `architecture.md` (registro com as
decisões da §2.2), `progress-tracker.md`, `pendencias.md` (P121 resolvida; `Atualização` datada em P34, P36, P67, P72 e
P127 itens 5, 9 e 11; nova pendência `Aberto, não triado` para a navegação do shell e o voltar do navegador na
correção com motivo, PD-E14), `memory.md` e, fora do git, o roteiro §2 e §3 depois do merge (com a troca do nome do par
"Não confirmada", §4.1).

## 12. Riscos

1. **Testes que conferem classe** (PT-14): vão quebrar em massa ao trocar as classes. Reescrever por comportamento ou
   estilo computado, no mesmo commit da mudança. Com o rail e a barra no DOM, os 27 casos de `HandoverForm.test.tsx` e
   os de `HandoverDetail.edit.test.tsx` passam a escopar por região (PD-E3).
2. **`sticky` dentro do `SidebarInset`** (rail e barra): conferir os ancestrais na primeira tarefa de layout.
3. **Toast global**: muda o aspecto de todos os toasts do app; a legibilidade mede o admin e as solicitações.
4. **E2E (a)** depende de a observação reabrir como campo depois do reload; com o estado "salva" ele muda no mesmo commit.
5. **`ReadOnlySectorNotice` compartilhado** com a Solicitação: a F ainda refaz aquela tela; medir os dois lados.
6. **Barra fixa e teclado virtual** no celular: a barra não pode cobrir o campo em foco (testar a 390 com o foco no
   último campo).
7. **Hidratação**: nada de largura em JS no render (PD-E3); o `e2e/hydration.spec.ts` cobre as duas rotas no celular.
8. **Pouca memória**: um servidor e um navegador por vez; E2E e build só nos portões.

## 13. Critério de pronto

- Os quatro estados como na §6, com os pares da §10.2 em cerca de 0,1 a 0,2% (resíduos declarados) e a legibilidade sem
  defeito novo.
- As peças da §4 registradas e com teste de uso; os guardas verdes.
- PT-D15: o número de ações da passagem padrão na branch **não é maior** que na `main`.
- Revisão por tarefa limpa, revisão final em 3 lentes sem Critical nem Important aberto.
- Portão: `check-types`, `lint`, Vitest em seis partes (a soma bate com o `git ls-files`), `test:e2e`, `build`,
  `visual:names --range=main...HEAD` limpo, nenhum arquivo do handoff no git.
- Documentos da §11 e o walkthrough didático no chat.
