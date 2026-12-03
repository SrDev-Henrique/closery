# Solicitações refeita: plano de implementação

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar `/solicitacoes` (README §1 a §7 e §9 do handoff #4) ao desenho novo, sem mudar regra de negócio:
busca sempre visível, filtros num sheet que aplica na hora com pílulas removíveis, seletor de visão por links, Quadro com
trilho e arrastar e soltar (com "Desfazer"), Lista em grupos, Tabela numerada de 20 em 20; fechando P46, P50, P56, os itens
1 e 2 da P61 e a parte da E na P122.

**Architecture:** Três extrações `refactor` (`StatusCircle`, a variante do `RequestGroupSection`, o teto e os rótulos do
`DateRangeField`) vêm antes das mudanças. Depois a fundação (tokens `--column` e `--shadow-card`, `UserAvatar` 26,
`Segmented` em modo link com ícone, `ChipGroup size`, `SwitchRow`, `FilterSheet width="wide"`, `FiltersButton` em pílula),
os dados (quem criou, cor do setor, 20 por página, destino por existência), as funções puras (opções do sheet, pílulas
ativas, `applyMove` no fim da coluna) e as peças de status. A tela passa a viver num escopo otimista (`RequestsScope`,
no molde do `HistoryScope` de Passagens) e ganha a busca, as pílulas, o cabeçalho, o sheet, o Quadro com arrasto, a
Lista, a Tabela, os vazios e o esqueleto. Por fim o seed e a configuração visual e o E2E; o controlador roda o E2E
completo três vezes, o pixel, a legibilidade, a revisão final e os documentos.

**Tech Stack:** Next.js 16.4 (Cache Components), React 19, Base UI (`Switch`, `Dialog`/`Sheet`, `Tooltip`, `RadioGroup`),
Tailwind 4 com tokens e container queries, Motion 14 (`m`), drag and drop nativo do HTML, sonner 2.0.8, Drizzle + PGlite
nos testes, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-01-visual-solicitacoes-refeita-design.md`.

## Global Constraints

- A spec manda (`docs/superpowers/specs/2026-12-01-visual-solicitacoes-refeita-design.md`). Quando a spec e o protótipo
  renderizado divergirem num valor fino, o protótipo manda (`.git/sdd/visual-solicitacoes/medidas.md`, `medidas/*.json` e
  as capturas `ref/`). O protótipo se lê pelas **cópias** com dados inventados (`.git/sdd/visual-solicitacoes/proto/*.html`);
  o `handoff/*.dc.html`, o `handoff/support.js`, o `proto/support.js` e as screenshots do handoff nunca.
- Só tokens: nenhum hex, `rgb()` ou `rgba()` nem classe de cor crua do Tailwind em `.tsx` (exceção: `src/lib/avatar.ts`).
  Sombra e véu são tokens (`shadow-card`, `shadow-sheet`, `bg-scrim`). Tema claro **e** escuro em todo componente.
- O tema é o do projeto (`src/lib/theme.ts`). Componente client acima de `Suspense` fica sem `<script>`; nada de
  `matchMedia`, `Date.now()`, `new Date()` ou `Math.random()` no render (hidratação); a largura nunca é lida em JS para
  decidir o layout (PD-E3): o trilho, as colunas e as duas visões sem `visao` são CSS. A mídia do ponteiro
  (`(pointer: coarse)`) só se lê dentro do `onDragStart`.
- "Celular" é abaixo de **860px** de viewport (`max-md:`; `--breakpoint-md: 53.75rem`). Abaixo disso, todo controle tem
  44px (T7: chips, X da busca, ↗, fechar do sheet, pílulas, "Mover para…", o link da descrição da Tabela); controle só
  com ícone tem `aria-label` e tooltip; ícones `aria-hidden`.
- Os cortes de layout do Quadro são de **área útil** (`@container/main`; a área útil inclui o padding de 40px): colunas
  `minmax(0,1fr)` com área útil ≥ **1020** (`@min-[1020px]/main`), 340 abaixo, 86% no celular; o trilho cresce até
  `min(1480px, 100cqw)` por margem negativa local (SO-D14). `h1` 72/60/44 é o `PageHero` (pronto).
- Movimento: componente novo ou restilizado nasce com Motion (`ui-rules.md §9`, `library-docs.md §23`): só `m`
  (`import * as m from "motion/react-m"`) e os tokens de `src/lib/motion.ts` (`MOTION_SPRING.knob`, `.thumb`,
  `PENDING_OPACITY`, `pendingTransition`, `sheetMotion`); nada anima na carga nem na hidratação; com
  `prefers-reduced-motion`, nada desliza, escala nem usa mola: no máximo um fade curto (`MOTION_DURATION.instant`) ou a
  troca na hora; os dois ramos testados com a `MotionTree` e o `stubReducedMotion` (`test/motion.tsx`). Nenhuma duração,
  curva ou transição literal em classe. Um dono por propriedade (CSS e Motion não animam a mesma).
- A URL é a única fonte dos filtros. Filtro, busca, pílula, "Limpar" e "Carregar mais" usam `router.replace` dentro do
  `RequestsScope` (T5); setor, visão e página navegam com `router.push` (links). Nenhum nome de parâmetro de
  `requestFilters.ts` muda; o `buildRequestsHref` continua o único que escreve a query (ordem dos parâmetros igual:
  `e2e/dashboard.spec.ts:175` confere a URL literal).
- Regra de negócio igual: `moveTargets`, `nextStep`, `closedWindowApplies`, `requestScopeSql`, as server actions, a
  checagem de conflito do mover, "Quadro vira Lista com Status = Cancelada". Só campos a mais no `select` (§5 da spec);
  nenhuma migração. Agregação no SQL; "Ver N" e subtítulos vêm dos totais do servidor, nunca de `rows.length`.
- Avatar de pessoa pela rota `/api/avatar/v1/<id>` (`avatarUrl(createdById)`, SE-E1), inclinação `avatarTilt(id)` da
  solicitação; arte do vazio `avatarUrl("vazio-lilac")`.
- A Satoshi mora fora do git (`bun run fonts` no `predev`/`prebuild`).
- Pessoas e textos: só Ana Teste, Bruno Teste, Carla Teste e Diego Teste e o vocabulário de
  `scripts/visual/vocabulary.mjs`, em teste, seed, commit e mensagem. Nada do handoff entra no repositório.
- `bunx vitest run <arquivo>` (o runner do Bun fica de fora). Porta 3000 nunca. Segredo e `.env.local` nunca impressos.
- Commits: mensagem gravada com Write em `.git/sdd/visual-solicitacoes/msg-task-<N>.txt` e `git commit -F`, terminando
  com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. O `pre-commit` roda o `check-names` e o `commit-msg`
  confere a mensagem: um achado é texto a trocar, nunca hook a contornar.
- Toda tarefa termina com `bun run check-types`, `bun run lint` e os testes tocados verdes (cada arquivo de teste que a
  tarefa cria ou muda, mais os que importam o que ela mudou: `grep -rl <nome> src test`). Componente visual novo ou
  mudado atualiza o `ui-registry.md` no mesmo commit (entrada nova ou `Histórico` datado 2026-12-01; o
  `node scripts/visual/registry.mjs <Componente> historico "<frase>"` edita uma entrada sem tocar nas outras).
- Peça compartilhada: consulte o §3 do roteiro (`.git/sdd/roadmap/roteiro.md`) e o `ui-registry.md` antes de criar;
  acrescente variante em vez de duplicar. Variante nova nunca muda o padrão de quem já usa a peça (Passagens, Início,
  Passagem de turno).
- Mexeu em peça já verificada no pixel (`Segmented`, `FilterSheet`, `FiltersButton`, `ChipGroup`, `DateRangeField`,
  `EmptyCard`, `Pagination`, `SectorPicker`, `Badge`, `UserAvatar`, `PageHero`)? Os pares da tela dona (Passagens, Início)
  rodam de novo no passe de pixel (o controlador roda; a tarefa só registra no relatório).
- Extrair uma peça que já existe é tarefa `refactor` própria, antes da feature, com testes verdes antes e depois e nenhum
  valor visual mudando; testes que citam o nome antigo mudam no mesmo commit.
- Testes que hoje conferem só a classe ou o DOM antigo ("Aplicar filtros", o grupo "Coluna", a `<table>`) e quebram com a
  troca são reescritos por comportamento ou por estilo computado, no mesmo commit; nunca apagados sem substituto.
- Texto que o protótipo deixa sem `line-height` declarado usa `leading-[normal]`, escrito **depois** de qualquer
  `text-*` na mesma string.
- Pílula e selo vão sem borda transparente (`border-0` no tamanho).
- Fundo de estado dentro de `card` é `accent` (`muted` = `card` na paleta; `src/app/mutedBackground.test.ts`).
- Foco por contorno, com `outline-none` na base, leva `focus-visible:outline-solid`. Foco, contraste e tamanho se
  provam por estilo computado no E2E; o Vitest (jsdom, sem o CSS do Tailwind) prova comportamento e a presença da classe.
- Contraste medido sobre cada fundo real da peça e nos estados hover, active e disabled (`themeContrast.test.ts`);
  `.git/sdd/visual-solicitacoes/contraste.md` tem os pares de `--column`.
- Armadilhas do Tailwind 4 e do twMerge: `outline-solid`; `ring-0` depois do `ring-3`; `leading` antes do `text-*`
  some; `buttonVariants` cru fora do `cn` soma classes; um `dark:bg-*` da base vence o `bg-*` do consumidor (repita o
  `dark:`); `md:text-sm` da base sobrevive ao lado de `text-[20px]`.
- Arrastar é só um atalho: "Mover para…" continua o caminho de teclado e toque (WCAG 2.5.7). O link esticado e o ↗ levam
  `draggable={false}`; o clique sem arrasto continua abrindo o preview.
- Nenhuma página nova em `src/app/(app)` nesta branch.

## Convenção dos passos em arquivos compartilhados

Vários arquivos são tocados por mais de uma tarefa (`RequestsScreen.tsx`, `RequestsScreen.test.tsx`,
`RequestGroupSection.tsx`, `StatusCircle.tsx`, `statusStyle.ts`, `RequestCard.tsx`, `LoadMoreButton.tsx`,
`useRequestMove.ts`, `lists.ts`, `types.ts`, `globals.css`, `themeContrast.test.ts`, `lib/motion.ts`,
`ui-registry.md`, `library-docs.md`, `e2e/solicitacoes.spec.ts`, `e2e/touch-targets.spec.ts`). Cada tarefa parte do
estado em que as anteriores deixaram o repositório: o passo mostra o trecho ancorado (antes e depois) ou o arquivo
inteiro esperado. **Leia o arquivo como está antes de editar.** Se uma âncora "antes" não for achada literalmente, ache o
trecho equivalente e aplique o "depois" sem desfazer o que as tarefas anteriores puseram. Números de linha citados são da
base `7a37154`.

## Decisões tomadas na montagem do plano

- Trailer `Claude Sonnet 5.5` nos commits das tarefas; os commits do controlador levam `Claude Opus 5.5`.
- As opções puras do sheet moram em `src/features/requests/filterOptions.ts`, irmão do `activeFilters.ts` (a spec só
  nomeia o segundo; o molde é o `historyOptions.ts` de Passagens).
- O teto do `DateRangeField` se chama `maxDays` (a spec diz `clamp`): número de dias ou `null` sem teto.
- `StatusCircle` ganha `neutral?: "accent" | "card"` em vez de trocar o neutro para todos: a linha do tempo do preview
  fica sobre `card` e continua `accent` (o círculo sumiria).
- `Segmented mode="link"`, `NewRequestDialog trigger="hero"`, `FiltersButton variant="pill"`, `FilterSheet` com
  `confirmLabel: ReactNode` e o `RequestsScope` com `sheetOpen` (um sheet só para os dois gatilhos): plan-contract.md.
- O movimento do "Desfazer" não oferece outro "Desfazer" (`move(…, { undo: true })`).
- Chip `sm` do sheet: 40 em md+ e 44 visuais abaixo de 860 (T7; o desvio "alvos de 44" da §2.4 da spec já cita os
  chips), igual aos chips do sheet de Passagens no celular; nenhuma área de toque por `::after`.
- Pílulas ativas na ordem do protótipo (Status, Paradas, Destino, Período, Entregue em, Quem criou, Item); a spec
  (SE-E9) foi ajustada.
- Sombra por tema: `--card-shadow` em `:root` e `.dark` (escuro `0 0 #0000`) com a ponte `--shadow-card` no
  `@theme inline`; a classe continua `shadow-card` (a spec §4.1 foi ajustada).
- `requests.parity.test.ts` (o espelho da tela no dashboard) acompanha a assinatura nova de `listFilterDestinations`
  na Task 7.
- O `SheetSection` vira peça compartilhada (`components/filters`) num `refactor` próprio no começo da Task 13.
- `SwitchRow` ganha `icon?: LucideIcon` (o `ClockAlert` do protótipo em "Só as paradas") e o `knobTransition` em
  `lib/motion.ts`; o `clampHistoryRange` ganha o `maxDays` (uma regra de corte só, Task 3); `CARD_PENDING` e
  `CARD_DRAG_OPACITY` em `lib/motion.ts` (Tasks 14 e 15); `filterOptions.ts`, `viewNote.ts`, `RequestListGroup.tsx` e
  `test/requestsScope.tsx` são arquivos que os redatores acrescentaram ao contrato.
- Valor da URL que as escolhas não conhecem (destino, pessoa, item) vira a pílula "Indisponível", removível e contada
  (nunca o id).
- Relatórios da montagem: `.git/sdd/visual-solicitacoes/consistency-report.md` e `audit-report.md`.

## Tarefas e ordem

| # | Tarefa | Spec | Redator | Depende de | Commit |
|---|---|---|---|---|---|
| 1 | `StatusCircle` extraído do `RequestGroupSection` e do `RequestTimeline`, sem mudar desenho | §4.3.1, SE-E13 | R1 | — | `refactor(solicitacoes): …` |
| 2 | `RequestGroupSection variant="column" \| "list"`, sem mudar desenho | §4.3.2, SE-E14 | R1 | 1 | `refactor(solicitacoes): …` |
| 3 | `DateRangeField` com `maxDays` e `labels` (padrões de Passagens) | §4.3.3, SE-E6 | R1 | — | `refactor(filters): …` |
| 4 | Tokens `--column` e `--shadow-card` com os guardas; `UserAvatar` 26 | §4.1, §4.2 | R2 | — | `feat(ui): …` |
| 5 | `Segmented` em modo link e com ícone; `ChipGroup size` | §4.2, SE-E4, SE-E7 | R2 | — | `feat(ui): …` |
| 6 | `SwitchRow`; `FilterSheet width="wide"` e `confirmLabel: ReactNode`; `FiltersButton variant="pill"` | §4.2, SE-E3, SE-E5 | R3 | — | `feat(filters): …` |
| 7 | Dados: `createdById`, `sectorColor`, Tabela com 20, `FilterItem.sectorName`, destino por existência (P56), `SEARCH_DEBOUNCE_MS` | §5, SE-E16, SE-E17, SE-E18 | R3 | — | `feat(solicitacoes): …` |
| 8 | Puros: `filterOptions.ts`, `activeFilters.ts`, `applyMove` no fim da coluna aberta (SD-D1), `cancelledSummary` | §5, §6.2, §9, SE-E9, SE-E18 | R4 | 7 | `feat(solicitacoes): …` e `fix(solicitacoes): …` (o SD-D1) |
| 9 | Peças: `StatusCircle` 28/30 e `neutral="card"`; `RequestStatusBadge`/`StaleBadge size`; hover `brightness(1.08)` do mover | §4.2, SE-E13, SE-E20, SE-E22 | R4 | 1 | `feat(solicitacoes): …` |
| 10 | `RequestsScope` (otimista), `RequestsPendingArea`, `ClearRequestFiltersButton`; `LoadMoreButton` no escopo; a tela dentro do escopo | §6, SE-E2, SE-E19 | R5 | 8 | `feat(solicitacoes): …` |
| 11 | `RequestSearch` e `ActiveFilterChips` (peças, ainda fora da tela) | §6.2, SE-E8, SE-E9 | R5 | 8, 10 | `feat(solicitacoes): …` |
| 12 | Cabeçalho: `PageHero action`, gatilho `hero` do `NewRequestDialog`, `SectorPicker fit`, seletor de visão em `Segmented` link com as notas, subtítulo da Cancelada | §6.1, §6.3, SE-E4, SE-E10, SE-E18 | R6 | 5, 8, 10 | `feat(solicitacoes): …` |
| 13 | `SheetSection` compartilhado (Step 0); sheet de filtros (`RequestFiltersSheet`), barra (`RequestFiltersBar`), botão do celular; sai o `RequestFiltersForm` e o `key` | §6.2, SE-E2, SE-E3, SE-E5, SE-E7, SE-E23 | R6 | 3, 5, 6, 8, 10, 11, 12 | `refactor(filters): …` e `feat(solicitacoes): …` |
| 14 | Quadro: trilho, coluna e cartão novos | §6.4, SE-E11 | R7 | 2, 4, 7, 9, 10 | `feat(solicitacoes): …` |
| 15 | Arrastar (`useBoardDrag`) e o "Desfazer" do mover | §6.4, §8, SE-E12 | R7 | 14 | `feat(solicitacoes): …` |
| 16 | Lista: grupo `list`, `RequestListRow`, grupo vazio tracejado | §6.5 | R8 | 2, 4, 7, 9, 10, 14 | `feat(solicitacoes): …` |
| 17 | Tabela: grade com papéis de tabela, 20 por página, numerada | §6.6, SE-E15, SE-E16 | R8 | 4, 7, 9, 10 | `feat(solicitacoes): …` |
| 18 | Vazios da tela em `EmptyCard` e o esqueleto | §6.7 | R9 | 10, 12, 13, 14 | `feat(solicitacoes): …` |
| 19 | Seed visual (o gerador do protótipo, Box 7 inativo, `resetVariable` reativa destinos) e a configuração de tela | §10.1, §10.2 | R9 | 7, 11, 12, 13 | `chore(visual): …` |
| 20 | E2E: `solicitacoes.spec.ts`, toque, hidratação e provas de estilo | §9, §7 | R10 | 15, 16, 17, 18, 19 | `test(e2e): …` |
| C1 | E2E completo com build, depois da fundação, dos dados e das peças | — | controlador | 9 | nenhum |
| C2 | E2E completo com build, na metade (Quadro com arrasto) | — | controlador | 15 | nenhum |
| C3 | E2E completo com build, antes dos passes visuais | §9 | controlador | 20 | nenhum |
| C4 | Pixel perfect (Etapa 5) | §10.2 | controlador | C3 | `fix(visual): …` |
| C5 | Legibilidade (Etapa 6) | §10.3 | controlador | C4 | `fix(visual): …` |
| C6 | Revisão final em 3 lentes e correções (Etapas 7 e 8) | — | controlador | C5 | `fix(…): …` |
| C7 | Documentos e portão (Etapas 9 e 10), PR | §11, §13 | controlador | C6 | `docs: …` |

---

### Task 1: `StatusCircle` extraído do `RequestGroupSection` e do `RequestTimeline`

**Spec:** §4.3.1, SE-E13 · **Redator:** R1 · **Depende de:** nenhuma

Refactor puro: o círculo do status (24, `bg-accent` no neutro) sai das duas casas para uma peça, sem mudar uma classe do
que renderiza. Os tamanhos 28/30 e o neutro em `--card` são da Task 9. Testes verdes antes e depois; nenhuma asserção
existente muda (só entram asserções novas de regressão).

**Files:**
- Create: `src/components/solicitacoes/StatusCircle.tsx`
- Create: `src/components/solicitacoes/StatusCircle.test.tsx`
- Modify: `src/components/solicitacoes/RequestGroupSection.tsx` (o `<span>` do círculo vira `<StatusCircle status={group.status} />`; saem os imports de `cn` e de `REQUEST_STATUS_STYLE`)
- Modify: `src/components/solicitacoes/RequestTimeline.tsx` (idem, com `className="mt-0.5 shrink-0"`; saem os mesmos imports)
- Test: `src/components/solicitacoes/RequestGroupSection.test.tsx` (um caso novo de regressão), `src/components/solicitacoes/RequestTimeline.test.tsx` (um caso novo de regressão)
- Modify: `.context/ui-registry.md` (entrada nova `StatusCircle`; `Histórico` em `RequestGroupSection` e `RequestTimeline`)

**Interfaces:**
- Consumes: `REQUEST_STATUS_STYLE` (`./statusStyle`, `{ icon, badgeClass, buttonClass }` por `RequestStatus`), `RequestStatus` (`@/lib/requestStatuses`), `cn` (`@/lib/utils`).
- Produces: `export function StatusCircle(props: { status: RequestStatus; className?: string }): JSX.Element` em `src/components/solicitacoes/StatusCircle.tsx` (sem `"use client"`).

Testes existentes que citam o que muda (`grep -rl "RequestGroupSection\|RequestTimeline" src test e2e`): `RequestGroupSection.test.tsx`,
`RequestTimeline.test.tsx`, `RequestColumn.test.tsx`, `RequestList.test.tsx`, `RequestBoard.test.tsx`, `RequestDetail.test.tsx`,
`RequestSheet.test.tsx`, `RequestsScreen.test.tsx`. Nenhum confere a classe do círculo, então nenhum muda; todos rodam no
passo de verificação.

- [ ] **Step 1: Escrever o teste da peça nova (falha: o arquivo não existe)**

Criar `src/components/solicitacoes/StatusCircle.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { REQUEST_STATUS_ORDER } from "@/features/requests/status";
import { StatusCircle } from "./StatusCircle";
import { REQUEST_STATUS_STYLE } from "./statusStyle";

describe("StatusCircle", () => {
  it.each([
    ...REQUEST_STATUS_ORDER,
  ])("%s: círculo de 24 com a cor e o ícone do status", (status) => {
    const { container } = render(<StatusCircle status={status} />);

    const circle = container.firstElementChild;
    expect(circle?.tagName).toBe("SPAN");
    expect(circle).toHaveClass(
      "flex",
      "size-6",
      "items-center",
      "justify-center",
      "rounded-full",
    );
    for (const token of REQUEST_STATUS_STYLE[status].badgeClass.split(" ")) {
      expect(circle).toHaveClass(token);
    }
    const { icon: Icon } = REQUEST_STATUS_STYLE[status];
    const expected = render(<Icon className="size-3.5" aria-hidden="true" />)
      .container.innerHTML;
    expect(circle?.innerHTML).toBe(expected);
  });

  it("o neutro da Solicitada é bg-accent (o de hoje)", () => {
    const { container } = render(<StatusCircle status="requested" />);

    expect(container.firstElementChild).toHaveClass("bg-accent");
  });

  it("é decorativo: o ícone é aria-hidden e o círculo não tem texto nem papel", () => {
    const { container } = render(<StatusCircle status="delivered" />);

    const circle = container.firstElementChild;
    expect(circle?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(circle?.textContent).toBe("");
    expect(circle?.getAttribute("role")).toBeNull();
  });

  it("cada status tem um ícone próprio (nunca só a cor)", () => {
    const icons = REQUEST_STATUS_ORDER.map(
      (status) =>
        render(<StatusCircle status={status} />).container.querySelector("svg")
          ?.outerHTML,
    );

    expect(new Set(icons).size).toBe(REQUEST_STATUS_ORDER.length);
  });

  it("className soma à base sem tirar o tamanho nem a cor", () => {
    const { container } = render(
      <StatusCircle status="in_transit" className="mt-0.5 shrink-0" />,
    );

    expect(container.firstElementChild).toHaveClass(
      "mt-0.5",
      "shrink-0",
      "size-6",
      "rounded-full",
      "bg-info",
    );
  });

  it("sem className não escreve a palavra undefined", () => {
    const { container } = render(<StatusCircle status="cancelled" />);

    expect(container.firstElementChild?.className).not.toContain("undefined");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/StatusCircle.test.tsx` · Expected: FAIL com `Failed to resolve import "./StatusCircle"`.

- [ ] **Step 3: Criar a peça**

Criar `src/components/solicitacoes/StatusCircle.tsx` (o `<span>` de hoje, movido sem mudar classe):

```tsx
import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// O círculo do status com o ícone do status (decorativo: o nome do status vem
// do texto ao lado, nunca só da cor). Server-safe, sem estado. Mesmo desenho que
// o RequestGroupSection e a linha do tempo tinham cada um: 24 de lado, a cor
// do selo do status. `className` é para o chamador posicionar (margem, shrink).
export function StatusCircle({
  status,
  className,
}: {
  status: RequestStatus;
  className?: string;
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full",
        badgeClass,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
    </span>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/StatusCircle.test.tsx` · Expected: PASS (9 casos: 4 do `it.each` + 5).

- [ ] **Step 5: Escrever as asserções de regressão nos dois consumidores (passam antes e depois do refactor)**

Em `src/components/solicitacoes/RequestGroupSection.test.tsx`, dentro do `describe("RequestGroupSection", …)`, logo depois do teste `"a contagem lida em voz alta é só \`7 solicitações\`, sem outro dígito no meio"`:

```tsx
  it("o círculo do cabeçalho é o de 24 com o desenho de hoje (StatusCircle)", () => {
    setup({}, groupOf(1));

    const heading = screen.getByRole("heading", { level: 2 });
    const circle = heading.querySelector("span");
    expect(circle).toHaveClass(
      "flex",
      "size-6",
      "items-center",
      "justify-center",
      "rounded-full",
      "bg-accent",
    );
    expect(circle?.querySelector("svg")).toHaveClass("size-3.5");
    expect(heading).toHaveAccessibleName("Solicitada");
  });
```

Em `src/components/solicitacoes/RequestTimeline.test.tsx`, dentro do `describe("RequestTimeline", …)`, depois do teste `"cada evento usa o ícone do status de destino (não só cor)"`:

```tsx
  it("o círculo de cada evento é o StatusCircle: 24, a cor do destino, mt-0.5 e shrink-0", () => {
    render(<RequestTimeline entries={[entry({ id: "1", to: "delivered" })]} />);

    const circle = screen.getByRole("listitem").firstElementChild;
    expect(circle).toHaveClass(
      "mt-0.5",
      "shrink-0",
      "flex",
      "size-6",
      "items-center",
      "justify-center",
      "rounded-full",
      "bg-success",
    );
    expect(circle?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
```

- [ ] **Step 6: Trocar o `<span>` no `RequestGroupSection`**

Substituir o arquivo `src/components/solicitacoes/RequestGroupSection.tsx` inteiro por (só o círculo e os imports mudam):

```tsx
import { type ReactNode, useId } from "react";

import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type {
  RequestCardView,
  RequestGroupView,
} from "@/features/requests/types";

import { LoadMoreButton } from "./LoadMoreButton";
import { StatusCircle } from "./StatusCircle";

// Seção de um status: cabeçalho (ícone, nome, total do servidor), nota, linhas
// e "Carregar mais". É o miolo que o Quadro (RequestColumn) e a Lista
// (RequestList) compartilham; cada um só diz as classes da <section> e como
// desenhar uma linha (`renderRow` devolve o <li> já com key).
// O id do título vem de useId: sem `visao` o Quadro e a Lista estão os dois no
// DOM e um id derivado do status se repetiria.
export function RequestGroupSection({
  group,
  moreHref,
  note,
  className,
  renderRow,
}: {
  group: RequestGroupView;
  moreHref: string | null;
  note: string | null;
  className: string;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={className}>
      <header className="flex items-center justify-between gap-2">
        <h2
          id={headingId}
          className="flex items-center gap-2 text-base font-medium"
        >
          <StatusCircle status={group.status} />
          {REQUEST_STATUS_LABEL[group.status]}
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {group.total}
          <span className="sr-only"> solicitações</span>
        </span>
      </header>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      {group.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma solicitação.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {group.rows.map((row) => renderRow(row))}
        </ul>
      )}
      {moreHref && (
        <LoadMoreButton
          href={moreHref}
          shown={group.rows.length}
          total={group.total}
        />
      )}
    </section>
  );
}
```

- [ ] **Step 7: Trocar o `<span>` no `RequestTimeline`**

Substituir o arquivo `src/components/solicitacoes/RequestTimeline.tsx` inteiro por:

```tsx
import { timelineSentence } from "@/features/requests/timeline";
import type { RequestTimelineEntry } from "@/features/requests/types";
import { formatDateTimeBR } from "@/lib/dateTime";

import { StatusCircle } from "./StatusCircle";

// Linha do tempo: mais antigo primeiro. O ícone é o do status de destino; o
// motivo do cancelamento aparece junto do "cancelou".
export function RequestTimeline({
  entries,
}: {
  entries: readonly RequestTimelineEntry[];
}) {
  return (
    <ol className="flex flex-col gap-3">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-start gap-3">
          <StatusCircle status={entry.to} className="mt-0.5 shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-medium">{timelineSentence(entry)}</p>
            <time
              dateTime={entry.at.toISOString()}
              className="text-xs text-muted-foreground tabular-nums"
            >
              {formatDateTimeBR(entry.at)}
            </time>
            {entry.reason !== null && (
              <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                Motivo: {entry.reason}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
```

- [ ] **Step 8: Rodar os testes de quem usa as duas peças, os tipos e o lint** — Run:
`bunx vitest run src/components/solicitacoes/StatusCircle.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestTimeline.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestDetail.test.tsx src/components/solicitacoes/RequestSheet.test.tsx`
· Expected: PASS em todos, nenhuma asserção antiga alterada. Depois `bun run check-types` e `bun run lint` · Expected: sem erro.

- [ ] **Step 9: Registrar no `ui-registry.md` (mesmo commit)**

Três edições com a ferramenta Edit em `.context/ui-registry.md`:

1. Entrada nova `StatusCircle`, inserida logo depois da entrada `RequestGroupSection` (antes de `### Dashboard — …`). `old_string`:
```
### Dashboard — `src/components/dashboard/*` e `src/components/kokonutui/*` (Fase 5)
```
`new_string`:
```
### StatusCircle
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/StatusCircle.tsx` (server-safe, sem `"use client"`)
- **Propósito:** o círculo do status com o ícone do status, uma peça só para o cabeçalho do grupo (`RequestGroupSection`) e a linha do tempo (`RequestTimeline`); o Quadro, a Lista e o preview (E, F e G) a reusam.
- **Como funciona:** `StatusCircle({ status, className? })`: `<span>` `flex size-6 items-center justify-center rounded-full` com a `badgeClass` do status (`REQUEST_STATUS_STYLE`) e o ícone do status (`size-3.5`, `aria-hidden`); decorativo (o nome do status vem do texto ao lado, nunca só da cor). `className` é para o chamador posicionar (a linha do tempo passa `mt-0.5 shrink-0`).
- **Usa:** `REQUEST_STATUS_STYLE`, `cn`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 1): extraído do `RequestGroupSection` e do `RequestTimeline` sem mudar o desenho (24, `bg-accent` no neutro).

### Dashboard — `src/components/dashboard/*` e `src/components/kokonutui/*` (Fase 5)
```

2. `RequestGroupSection`, o fim do `Histórico` (a frase de hoje continua, a nova entra no fim). `old_string`:
```
2026-11-25 — criado na Fase 5 (Tarefa 1, P48), extraído de `RequestColumn` e do `ListGroup` de `RequestList`.
```
`new_string`:
```
2026-11-25 — criado na Fase 5 (Tarefa 1, P48), extraído de `RequestColumn` e do `ListGroup` de `RequestList`. 2026-12-01 — Solicitações refeita (Task 1): o círculo do status do cabeçalho sai para o `StatusCircle`; mesmo HTML e mesmos testes.
```

3. `RequestTimeline`, a linha `Usa` e o `Histórico`. `old_string`:
```
- **Usa:** `REQUEST_STATUS_STYLE`, `timelineSentence`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12).
```
`new_string`:
```
- **Usa:** `StatusCircle`, `timelineSentence`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-01 — Solicitações refeita (Task 1): o círculo do ícone é o `StatusCircle` (com `mt-0.5 shrink-0`); mesmo HTML.
```

Conferir: `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS (a guarda exige o nome `StatusCircle` no catálogo, e nenhum cabeçalho `###` some).

- [ ] **Step 10: Commit** — gravar com Write `.git/sdd/visual-solicitacoes/msg-task-1.txt`:

```
refactor(solicitacoes): StatusCircle extraído do grupo e da linha do tempo

O círculo do status com o ícone sai do RequestGroupSection e do
RequestTimeline para uma peça só. O desenho não muda (24, bg-accent no
neutro, ícone de 14); o preview e o Quadro passam a usar a mesma peça.
Testes verdes antes e depois, só entram asserções de regressão.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/StatusCircle.tsx src/components/solicitacoes/StatusCircle.test.tsx src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestTimeline.tsx src/components/solicitacoes/RequestTimeline.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-1.txt`
· Expected: o `pre-commit` (`visual:names`) e o `commit-msg` passam; um achado deles é texto a trocar.

---

### Task 2: `RequestGroupSection variant="column" | "list"`, sem mudar o desenho

**Spec:** §4.3.2, SE-E14 · **Redator:** R1 · **Depende de:** Task 1

Refactor puro: a prop `variant` entra, vai para `data-variant` na `<section>` e **nada mais muda** (mesmo HTML e as mesmas
classes). As Tasks 14 e 16 restilizam cada variante por esse atributo e pelo `className`. Serve só para as duas
visões dizerem quem são antes do visual.

**Files:**
- Modify: `src/components/solicitacoes/RequestGroupSection.tsx` (prop `variant` obrigatória e `data-variant`)
- Modify: `src/components/solicitacoes/RequestColumn.tsx` (passa `variant="column"`)
- Modify: `src/components/solicitacoes/RequestList.tsx` (`ListGroup` passa `variant="list"`)
- Test: `src/components/solicitacoes/RequestGroupSection.test.tsx` (o `setup` e os dois usos diretos ganham `variant`; casos novos)
- Test: `src/components/solicitacoes/RequestColumn.test.tsx`, `src/components/solicitacoes/RequestList.test.tsx` (um caso novo cada)
- Modify: `.context/ui-registry.md` (`Histórico` em `RequestGroupSection`, `RequestColumn` e `RequestList`)

**Interfaces:**
- Consumes: `RequestGroupSection` e `StatusCircle` da Task 1.
- Produces: `RequestGroupSection` com a prop `variant: "column" | "list"` (obrigatória; gravada em `data-variant` da `<section>`).

Testes existentes que mudam (`grep -rln "<RequestGroupSection" src test`): só `RequestGroupSection.test.tsx` monta a peça direto
(o `setup` e o teste dos dois ids); `RequestColumn` e `RequestList` a montam por dentro e seus testes não mudam além do
caso novo.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/components/solicitacoes/RequestGroupSection.test.tsx`:

(a) No `setup`, o `variant` entra antes do espalhamento `{...props}` (o teste pode sobrescrevê-lo). Trocar o trecho

```tsx
    <RequestGroupSection
      group={group}
      moreHref={null}
      note={null}
      className="flex flex-col gap-2"
      renderRow={renderRow}
      {...props}
    />,
```

por

```tsx
    <RequestGroupSection
      group={group}
      variant="column"
      moreHref={null}
      note={null}
      className="flex flex-col gap-2"
      renderRow={renderRow}
      {...props}
    />,
```

(b) No teste `"duas seções no mesmo documento não repetem o id do título"`, as duas seções ganham `variant`:

```tsx
        <RequestGroupSection
          group={groupOf(1)}
          variant="column"
          moreHref={null}
          note={null}
          className="a"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
        <RequestGroupSection
          group={groupOf(1)}
          variant="list"
          moreHref={null}
          note={null}
          className="b"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
```

(c) Casos novos, antes do `});` que fecha o `describe`:

```tsx
  it.each([
    "column",
    "list",
  ] as const)("variant %s é gravada em data-variant na <section>", (variant) => {
    setup({ variant });

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveAttribute(
      "data-variant",
      variant,
    );
  });

  it("as duas variantes têm o mesmo HTML por dentro (só o data-variant da <section> muda)", () => {
    const strip = (html: string) => html.replace(/ id="[^"]*"/g, "");
    const group = groupOf(2, 45);
    const html = (variant: "column" | "list") => {
      const { container, unmount } = render(
        <RequestGroupSection
          group={group}
          variant={variant}
          moreHref="/solicitacoes?mais_solicitada=40"
          note="Últimos 30 dias"
          className="flex flex-col gap-2"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />,
      );
      const inner = strip(container.querySelector("section")?.innerHTML ?? "");
      unmount();
      return inner;
    };

    expect(html("list")).toBe(html("column"));
  });

  it("a variante vale também para o grupo vazio e com className do chamador", () => {
    setup({ variant: "list", className: "classe-do-chamador" }, groupOf(0));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-variant", "list");
    expect(region).toHaveClass("classe-do-chamador");
    expect(screen.getByText("Nenhuma solicitação.")).toBeInTheDocument();
  });
```

Em `src/components/solicitacoes/RequestColumn.test.tsx`, dentro do `describe("RequestColumn", …)`, depois do teste `"é uma região com o nome do status e a contagem do servidor"`:

```tsx
  it("a seção é da variante column", () => {
    setup();

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveAttribute(
      "data-variant",
      "column",
    );
  });
```

Em `src/components/solicitacoes/RequestList.test.tsx`, dentro do `describe` principal, no fim (antes do `});` final; `group` e `setup` já existem no arquivo):

```tsx
  it("as quatro seções são da variante list", () => {
    setup();

    for (const name of ["Solicitada", "Em separação / Trânsito", "Entregue", "Cancelada"]) {
      expect(group(name)).toHaveAttribute("data-variant", "list");
    }
  });
```


- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestList.test.tsx` · Expected: FAIL nos casos novos com `Expected the element to have attribute: data-variant="column"` (o atributo não existe).

- [ ] **Step 3: Implementar a prop**

Em `src/components/solicitacoes/RequestGroupSection.tsx` (o arquivo da Task 1), a assinatura e a `<section>`:

```tsx
// Seção de um status: cabeçalho (ícone, nome, total do servidor), nota, linhas
// e "Carregar mais". É o miolo que o Quadro (RequestColumn) e a Lista
// (RequestList) compartilham; cada um diz a sua `variant`, as classes da
// <section> e como desenhar uma linha (`renderRow` devolve o <li> já com key).
// `variant` vai para `data-variant`: o Quadro e a Lista divergem no visual e
// cada um restiliza a sua pelo className e por esse atributo.
// O id do título vem de useId: sem `visao` o Quadro e a Lista estão os dois no
// DOM e um id derivado do status se repetiria.
export type RequestGroupVariant = "column" | "list";

export function RequestGroupSection({
  group,
  variant,
  moreHref,
  note,
  className,
  renderRow,
}: {
  group: RequestGroupView;
  variant: RequestGroupVariant;
  moreHref: string | null;
  note: string | null;
  className: string;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      data-variant={variant}
      className={className}
    >
```

O resto do componente (header, nota, vazio, lista, `LoadMoreButton`) fica como está. Em `RequestColumn.tsx`, a chamada vira:

```tsx
    <RequestGroupSection
      group={group}
      variant="column"
      moreHref={moreHref}
      note={note}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-lg border bg-muted/30 p-3",
        className,
      )}
```

Em `RequestList.tsx`, a chamada do `ListGroup` vira:

```tsx
    <RequestGroupSection
      group={group}
      variant="list"
      moreHref={moreHref}
      note={note}
      className="flex flex-col gap-2"
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx` · Expected: PASS. Depois `bun run check-types` (o TypeScript prova que não sobrou chamador sem `variant`) e `bun run lint` · Expected: sem erro.

- [ ] **Step 5: Registrar no `ui-registry.md` (mesmo commit)**

Três edições com a ferramenta Edit em `.context/ui-registry.md`:

1. `RequestGroupSection`: `Como funciona` e `Histórico`. `old_string`:
```
2026-12-01 — Solicitações refeita (Task 1): o círculo do status do cabeçalho sai para o `StatusCircle`; mesmo HTML e mesmos testes.
```
`new_string`:
```
2026-12-01 — Solicitações refeita (Task 1): o círculo do status do cabeçalho sai para o `StatusCircle`; mesmo HTML e mesmos testes. 2026-12-01 — Solicitações refeita (Task 2): prop `variant: "column" | "list"` (obrigatória), gravada em `data-variant` na `<section>`; o HTML e as classes não mudam (as Tasks 14 e 16 restilizam cada variante).
```
e, na mesma entrada, o `Como funciona`: `old_string` `<section aria-labelledby>` (o id vem de `useId()`:` (o primeiro trecho do parágrafo) → `new_string` `<section aria-labelledby data-variant="column" | "list">` (o id vem de `useId()`:`. Se o Edit recusar por duplicidade, ampliar o `old_string` com o trecho seguinte do mesmo parágrafo.

2. `RequestColumn`. `old_string`:
```
2026-11-25 — Fase 5 (Tarefa 1, P48): o miolo (cabeçalho, contagem, nota, vazio, `LoadMoreButton`) sai para `RequestGroupSection`; mesmo HTML e mesmos testes.
```
`new_string`:
```
2026-11-25 — Fase 5 (Tarefa 1, P48): o miolo (cabeçalho, contagem, nota, vazio, `LoadMoreButton`) sai para `RequestGroupSection`; mesmo HTML e mesmos testes. 2026-12-01 — Solicitações refeita (Task 2): passa `variant="column"` à seção; nada visual muda.
```

3. `RequestList`. `old_string`:
```
2026-11-25 — Fase 5 (Tarefa 1, P48): o `ListGroup` local passa a usar `RequestGroupSection`; mesmo HTML e mesmos testes.
```
`new_string`:
```
2026-11-25 — Fase 5 (Tarefa 1, P48): o `ListGroup` local passa a usar `RequestGroupSection`; mesmo HTML e mesmos testes. 2026-12-01 — Solicitações refeita (Task 2): o `ListGroup` passa `variant="list"` à seção; nada visual muda.
```

Conferir: `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS.

- [ ] **Step 6: Commit** — gravar com Write `.git/sdd/visual-solicitacoes/msg-task-2.txt`:

```
refactor(solicitacoes): RequestGroupSection ganha a variante column ou list

A seção de um status passa a saber se é coluna do Quadro ou grupo da Lista
(prop variant, gravada em data-variant). O HTML e as classes de hoje não
mudam nas duas; as tarefas visuais restilizam cada uma. Testes verdes antes
e depois.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestList.tsx src/components/solicitacoes/RequestList.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-2.txt`

---

### Task 3: `DateRangeField` com `maxDays` e `labels`

**Spec:** §4.3.3, SE-E6 · **Redator:** R1 · **Depende de:** nenhuma

Refactor com padrões de Passagens: sem passar nada, Passagens é byte a byte o de hoje (corte de 93 dias, rótulos "De" e
"Até"). A Solicitações (Task 13) passa `maxDays={null}` e os rótulos "Entregue de/Entregue até". O corte em si mora em
`clampHistoryRange` (uma implementação só), que ganha um quarto parâmetro opcional com o padrão de hoje.

**Files:**
- Modify: `src/features/handovers/historyFilters.ts` (`clampHistoryRange(from, to, today, maxDays = HISTORY_MAX_DAYS)`; `null` = sem janela)
- Modify: `src/components/filters/DateRangeField.tsx` (props `maxDays` e `labels`)
- Test: `src/features/handovers/historyFilters.test.ts` (casos novos do 4º parâmetro)
- Test: `src/components/filters/DateRangeField.test.tsx` (sem teto, teto próprio, rótulos)
- Modify: `.context/ui-registry.md` (`DateRangeField`)

**Interfaces:**
- Consumes: `clampHistoryRange`, `HISTORY_MAX_DAYS` (`@/features/handovers/limits`, 93), `useDebouncedCommit`, `DATE_DEBOUNCE_MS`.
- Produces:
  - `DateRangeField` com as props novas `maxDays?: number | null` (padrão `HISTORY_MAX_DAYS`; `null` = sem teto) e `labels?: { from: string; to: string }` (padrão `{ from: "De", to: "Até" }`).
  - `clampHistoryRange(from: string, to: string, today: string, maxDays?: number | null): { from: string; to: string } | null`.

Testes existentes que citam o que muda (`grep -rl "DateRangeField\|clampHistoryRange" src test e2e`): `DateRangeField.test.tsx`,
`historyFilters.test.ts`, `HistoryFilters.test.tsx`, `HistoryFiltersSheet.test.tsx` (Passagens passa nada e roda sem mudar).
Nenhuma asserção existente muda.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/features/handovers/historyFilters.test.ts`, no `describe("clampHistoryRange", …)`, antes do teste
`"data inválida lança (quem chama valida antes)"` (TODAY = 2026-11-21):

```ts
  it("maxDays null: sem janela, o início muito antigo passa inteiro", () => {
    expect(clampHistoryRange("2025-01-01", "2026-11-10", TODAY, null)).toEqual({
      from: "2025-01-01",
      to: "2026-11-10",
    });
  });

  it("maxDays null ainda ordena as pontas e corta o fim em hoje", () => {
    expect(clampHistoryRange("2026-11-10", "2025-01-01", TODAY, null)).toEqual({
      from: "2025-01-01",
      to: "2026-11-10",
    });
    expect(clampHistoryRange("2025-01-01", "2026-12-31", TODAY, null)).toEqual({
      from: "2025-01-01",
      to: TODAY,
    });
  });

  it("maxDays null com o intervalo inteiro no futuro devolve null", () => {
    expect(clampHistoryRange("2026-11-22", "2026-12-31", TODAY, null)).toBeNull();
  });

  it("maxDays próprio: 7 dias exatos ficam, 8 sobem o início para a janela", () => {
    expect(clampHistoryRange("2026-11-15", TODAY, TODAY, 7)).toEqual({
      from: "2026-11-15",
      to: TODAY,
    });
    expect(clampHistoryRange("2026-11-14", TODAY, TODAY, 7)).toEqual({
      from: "2026-11-15",
      to: TODAY,
    });
  });

  it("maxDays 1: só o dia do fim", () => {
    expect(clampHistoryRange("2026-11-10", TODAY, TODAY, 1)).toEqual({
      from: TODAY,
      to: TODAY,
    });
  });

  it("maxDays 0 ou negativo vale como 1 (nunca devolve início depois do fim)", () => {
    expect(clampHistoryRange("2026-11-10", TODAY, TODAY, 0)).toEqual({
      from: TODAY,
      to: TODAY,
    });
    expect(clampHistoryRange("2026-11-10", TODAY, TODAY, -5)).toEqual({
      from: TODAY,
      to: TODAY,
    });
  });

  it("maxDays omitido é o de hoje (93)", () => {
    expect(clampHistoryRange("2026-08-20", TODAY, TODAY)).toEqual(
      clampHistoryRange("2026-08-20", TODAY, TODAY, HISTORY_MAX_DAYS),
    );
  });
```

Em `src/components/filters/DateRangeField.test.tsx`:

(a) Trocar o `setup` e o `type` (aceitam as props novas e qualquer rótulo):

```tsx
function setup(
  props: Partial<{
    from: string;
    to: string;
    skin: "pill" | "card";
    maxDays: number | null;
    labels: { from: string; to: string };
  }> = {},
) {
  const onRange = vi.fn();
  const view = render(
    <DateRangeField
      from={props.from ?? "2026-11-20"}
      to={props.to ?? TODAY}
      today={TODAY}
      skin={props.skin ?? "pill"}
      maxDays={props.maxDays}
      labels={props.labels}
      onRange={onRange}
    />,
  );
  return { onRange, ...view };
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
```

(`maxDays={undefined}` e `labels={undefined}` caem nos padrões; `null` chega como `null`.)

(b) Um `describe` novo no fim do arquivo:

```tsx
describe("DateRangeField — maxDays", () => {
  it("padrão: 94 dias cortam o início em 93 (o de Passagens)", () => {
    const { onRange } = setup();
    type("De", "2026-08-26");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledWith("2026-08-27", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
  });

  it("maxDays null: mais de 200 dias passam inteiros no blur e vão para a URL", () => {
    const { onRange } = setup({ maxDays: null });
    type("De", "2026-05-11");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-05-11", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-05-11");
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("maxDays null: a pausa de digitação também navega com o intervalo longo", () => {
    const { onRange } = setup({ maxDays: null });
    type("De", "2026-01-05");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledWith("2026-01-05", TODAY);
  });

  it("maxDays null ainda ordena as pontas e corta o futuro", () => {
    const { onRange } = setup({
      maxDays: null,
      from: "2026-11-01",
      to: "2026-11-10",
    });
    type("De", "2026-11-15");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenLastCalledWith("2026-11-10", "2026-11-15");

    type("Até", "2026-12-05");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenLastCalledWith("2026-11-10", TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("maxDays null: o intervalo inteiro no futuro vira hoje a hoje, nunca vai para a URL", () => {
    const { onRange } = setup({ maxDays: null });
    type("De", "2026-12-05");
    type("Até", "2026-12-10");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
  });

  it("maxDays 30: 30 dias passam inteiros e 31 cortam o início", () => {
    const { onRange } = setup({ maxDays: 30 });
    type("De", "2026-10-29");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenLastCalledWith("2026-10-29", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-10-29");

    type("De", "2026-10-28");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(screen.getByLabelText("De")).toHaveValue("2026-10-29");
  });
});

describe("DateRangeField — labels", () => {
  it("o padrão é De e Até", () => {
    setup();
    expect(screen.getByText("De")).toBeInTheDocument();
    expect(screen.getByText("Até")).toBeInTheDocument();
  });

  it("labels troca os rótulos dos dois campos e o resto fica igual", () => {
    const { onRange } = setup({
      labels: { from: "Entregue de", to: "Entregue até" },
    });
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-20");
    expect(screen.getByLabelText("Entregue até")).toHaveValue(TODAY);
    expect(screen.queryByLabelText("De")).toBeNull();
    expect(screen.queryByLabelText("Até")).toBeNull();
    expect(screen.getByRole("group", { name: "Intervalo" })).toBeInTheDocument();
    expect(screen.getByText("Entregue de")).toHaveClass(
      "font-mono",
      "uppercase",
      "text-muted-foreground",
    );

    type("Entregue de", "2026-11-10");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", TODAY);
  });

  it("os rótulos novos valem nas duas peles", () => {
    setup({
      skin: "card",
      labels: { from: "Entregue de", to: "Entregue até" },
    });
    const field = screen.getByText("Entregue até").closest("label");
    expect(field).toHaveClass("flex-col", "rounded-[18px]", "bg-accent");
    expect(field?.querySelector("input")).toHaveValue(TODAY);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/features/handovers/historyFilters.test.ts src/components/filters/DateRangeField.test.tsx` · Expected: FAIL em `maxDays null: sem janela…` (recebe `2026-08-…` em vez de `2025-01-01`), nos casos de `maxDays` do campo e nos de `labels` (`Unable to find a label with the text of: Entregue de`).

- [ ] **Step 3: Implementar o 4º parâmetro em `clampHistoryRange`**

Em `src/features/handovers/historyFilters.ts`, trocar o bloco da função (comentário e corpo):

```ts
/**
 * Ordena as pontas; `null` se o intervalo inteiro está no futuro; corta o fim
 * em hoje e o início na janela de `maxDays` (padrão HISTORY_MAX_DAYS: 93 dias
 * terminando no fim já cortado; `null` = sem janela; menos de 1 vale 1). As
 * três datas precisam ser YYYY-MM-DD reais (lança RangeError se não forem):
 * quem chama valida antes. É o mesmo corte do parse da URL e do campo de datas
 * da tela.
 */
export function clampHistoryRange(
  from: string,
  to: string,
  today: string,
  maxDays: number | null = HISTORY_MAX_DAYS,
): { from: string; to: string } | null {
  // Pontas invertidas são trocadas.
  const [low, high] = from <= to ? [from, to] : [to, from];
  // Intervalo inteiro no futuro não diz nada: volta ao padrão.
  if (low > today) return null;
  const end = high > today ? today : high;
  let start = low;
  if (maxDays !== null) {
    const window = Math.max(1, maxDays);
    if (daysBetween(start, end) + 1 > window) {
      start = addDays(end, -(window - 1));
    }
  }
  return { from: start, to: end };
}
```

(`parseRange` e os demais chamadores não passam o 4º argumento: continuam em 93.)

- [ ] **Step 4: Implementar as props no `DateRangeField`**

Em `src/components/filters/DateRangeField.tsx`:

(a) Import: `import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";` vira

```tsx
import {
  DATE_DEBOUNCE_MS,
  HISTORY_MAX_DAYS,
} from "@/features/handovers/limits";
```

(b) Depois do objeto `SKINS` (antes do comentário JSDoc do componente), a constante dos rótulos:

```tsx
const DEFAULT_LABELS = { from: "De", to: "Até" } as const;
```

(c) O JSDoc e a assinatura:

```tsx
/**
 * Intervalo de datas dos filtros: duas datas (`De` e `Até`, ou os `labels` do chamador), na pele
 * `pill` (desktop) ou `card` (folha do celular). As regras de navegação moram aqui, não no
 * consumidor (spec §6.3):
 * - o rascunho local volta a ler a URL quando `from` ou `to` mudam;
 * - a pausa de digitação só navega com as duas datas completas, em ordem e até hoje;
 * - blur e Enter ordenam as pontas, cortam o futuro e a janela de `maxDays` (`clampHistoryRange`;
 *   padrão 93 dias, o de Passagens; `null` = sem janela, o de Solicitações), mostram o resultado
 *   no campo e navegam.
 */
export function DateRangeField({
  from,
  to,
  today,
  skin,
  onRange,
  maxDays = HISTORY_MAX_DAYS,
  labels = DEFAULT_LABELS,
}: {
  from: string;
  to: string;
  today: string;
  skin: "pill" | "card";
  onRange: (from: string, to: string) => void;
  /** Teto de dias do intervalo no blur e no Enter; `null` = sem teto. */
  maxDays?: number | null;
  /** Rótulos dos dois campos (o legend `Intervalo` não muda). */
  labels?: { from: string; to: string };
}) {
```

(d) No `settle`, o corte usa o teto:

```tsx
    const next = clampHistoryRange(draftFrom, draftTo, today, maxDays) ?? {
      from: today,
      to: today,
    };
```

(e) O array `fields` e o `map` usam chave e rótulo do `labels`:

```tsx
  const fields = [
    { key: "from", label: labels.from, value: draftFrom, set: setDraftFrom },
    { key: "to", label: labels.to, value: draftTo, set: setDraftTo },
  ] as const;

  return (
    <fieldset className={skinClasses.group}>
      <legend className="sr-only">Intervalo</legend>
      {fields.map((field) => (
        <label key={field.key} className={skinClasses.field}>
```

O resto do `<label>` (o `<span>` do `caption` com `{field.label}`, o `<input>` e os handlers) fica como está.

- [ ] **Step 5: Rodar e ver passar** — Run: `bunx vitest run src/features/handovers/historyFilters.test.ts src/components/filters/DateRangeField.test.tsx src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx` · Expected: PASS (os testes antigos de Passagens sem mudança). Depois `bun run check-types` e `bun run lint` · Expected: sem erro.

- [ ] **Step 6: Registrar no `ui-registry.md` (mesmo commit)**

Duas edições com a ferramenta Edit em `.context/ui-registry.md`, na entrada `DateRangeField`:

1. `Como funciona`. `old_string`:
```
`DateRangeField({ from, to, today, skin, onRange })`.
```
`new_string`:
```
`DateRangeField({ from, to, today, skin, onRange, maxDays?, labels? })`. `maxDays` (padrão `HISTORY_MAX_DAYS`, 93; `null` = sem teto) é a janela do blur e do Enter; `labels` (padrão `{ from: "De", to: "Até" }`) troca os rótulos dos dois campos (Solicitações: `maxDays={null}` e "Entregue de/Entregue até").
```
2. `Histórico`. `old_string`:
```
As cópias do Dashboard e de Solicitações migram na G e na E.
```
`new_string`:
```
As cópias do Dashboard e de Solicitações migram na G e na E. 2026-12-01 — Solicitações refeita (Task 3): props `maxDays` (corte do intervalo; `null` sem teto) e `labels` (rótulos dos campos), com os padrões de Passagens; o corte é o 4º parâmetro de `clampHistoryRange`. Passagens não passa nada e não muda.
```

Conferir: `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS.

- [ ] **Step 7: Commit** — gravar com Write `.git/sdd/visual-solicitacoes/msg-task-3.txt`:

```
refactor(filters): DateRangeField recebe o teto de dias e os rótulos

maxDays (padrão 93, null sem teto) e labels (padrão De e Até) entram como
props; clampHistoryRange ganha o teto como quarto parâmetro opcional.
Passagens não passa nada e não muda. Solicitações usa sem teto e com
"Entregue de" e "Entregue até".

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/handovers/historyFilters.ts src/features/handovers/historyFilters.test.ts src/components/filters/DateRangeField.tsx src/components/filters/DateRangeField.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-3.txt`

---

### Task 4: Tokens `--column` e `--shadow-card` e o `UserAvatar` de 26

**Spec:** §4.1, §4.2, SE-E13 (círculo neutro em `--card`), T8, T10 · **Redator:** R2 · **Depende de:** nenhuma

**Files:**
- Modify: `src/app/globals.css` (`--column` e `--card-shadow` em `:root` e `.dark`; as pontes `--color-column` e `--shadow-card` no `@theme inline`)
- Modify: `src/components/app-shell/UserAvatar.tsx` (tamanho `26`)
- Modify: `.context/ui-tokens.md` (a linha da cor, a sombra, a escala do avatar)
- Modify: `.context/ui-registry.md` (`Histórico` datado de `UserAvatar`, via `node scripts/visual/registry.mjs`)
- Test: `src/app/themeContrast.test.ts`, `src/app/themeTokens.test.ts`, `src/components/app-shell/UserAvatar.test.tsx`

`src/app/rawColors.test.ts` não muda: ele só varre `.tsx`, e os dois valores novos nascem em `.css` (a regra "hex cru" já recusa
`#222120` e `#ebe7de` em qualquer `.tsx`).

**Interfaces:**
- Consumes: nada.
- Produces:
  - classe `bg-column` (fundo da coluna do Quadro; `--column`: claro `#ebe7de`, escuro `#222120`);
  - classe `shadow-card` (claro `0 1px 2px rgba(28, 27, 25, 0.06)`, escuro nenhuma). O valor mora na variável de tema
    `--card-shadow` (em `:root` e `.dark`) e a ponte `@theme inline { --shadow-card: var(--card-shadow) }` gera a classe.
    Motivo: o Tailwind copia para dentro da classe o valor de um `--shadow-*` de `@theme` comum (`.shadow-card { --tw-shadow: 0 1px 2px … }`),
    e um `.dark { --shadow-card: … }` não a alcançaria; com a ponte `inline` a classe lê `var(--card-shadow)` e o tema vale. No
    escuro o valor é `0 0 #0000` (nenhuma sombra), e não `none`: o `box-shadow` do Tailwind é uma lista (`var(--tw-ring-shadow), var(--tw-shadow)`)
    e um `none` dentro dela invalidaria a declaração inteira, anel de foco ou de hover incluído;
  - `UserAvatarSize = 26 | 34 | 36 | 40 | 44 | 52 | 64 | 84`; o `26` é moldura `size-[26px] p-[2px] rounded-[9px]`, imagem `rounded-[7px]` de 22.

- [ ] **Step 1: Escrever os testes que falham no `themeContrast.test.ts`**

Quatro edições (ferramenta Edit; os trechos de `old_string` são únicos no arquivo).

(a) `THEMED_TOKENS` ganha `column` (o guarda confere que existe em `:root` e `.dark` e que a ponte `--color-column` existe):

```ts
// old_string
  "frame",
  "menu",
  "danger",
// new_string
  "frame",
  "column",
  "menu",
  "danger",
```

(b) Os valores da spec §4.1, tema a tema (o `it.each` da tabela os lê):

```ts
// old_string (em ":root")
    frame: "#1c1b19",
    danger: "#fbe3df",
// new_string
    frame: "#1c1b19",
    column: "#ebe7de",
    danger: "#fbe3df",
```
```ts
// old_string (em ".dark")
    frame: "#0f0e0d",
    danger: "#3a1f1b",
// new_string
    frame: "#0f0e0d",
    column: "#222120",
    danger: "#3a1f1b",
```

(c) Os dois pares de texto sobre a coluna entram na lista medida nos dois temas (piso 4,5:1; o ícone `--foreground` sobre o círculo
neutro `--card` já está na lista como `["foreground", "card"]`, 13,01 e 17,21):

```ts
// old_string
  ["danger-foreground", "danger-hover"],
];
// new_string
  ["danger-foreground", "danger-hover"],
  // O Quadro de Solicitações (handoff #4, T10): o título e o texto da coluna (`foreground`, 14,00 e 13,95) e a nota
  // "Últimos 30 dias" e o vazio da coluna (`muted-foreground`, 6,48 e 4,84) sobre `--column`.
  ["foreground", "column"],
  ["muted-foreground", "column"],
];
```

(d) A sombra do cartão e os blocos novos. Primeiro dentro do `describe("estrutura do globals.css")`, depois do teste do `@theme`:

```ts
// old_string
    expect(theme).toMatch(
      /--shadow-toast:\s*0 16px 40px rgba\(0, 0, 0, 0?\.35\)\s*;/,
    );
  });
});
// new_string
    expect(theme).toMatch(
      /--shadow-toast:\s*0 16px 40px rgba\(0, 0, 0, 0?\.35\)\s*;/,
    );
  });

  it("--shadow-card (os cartões do Quadro): sombra sutil no claro, nenhuma no escuro, pela ponte do @theme inline", () => {
    // O valor mora em --card-shadow (um `@theme` comum seria copiado para dentro da classe e o `.dark` não o alcançaria).
    expect(blockOf(css, "@theme inline")).toMatch(
      /--shadow-card:\s*var\(\s*--card-shadow\s*\)\s*;/,
    );
    expect(blockOf(css, ":root")).toMatch(
      /--card-shadow:\s*0 1px 2px rgba\(28, 27, 25, 0?\.06\)\s*;/,
    );
    // `0 0 #0000`, e não `none`: o box-shadow do Tailwind é uma lista e um `none` nela invalida o anel.
    expect(blockOf(css, ".dark")).toMatch(/--card-shadow:\s*0 0 #0000\s*;/);
  });

  it("o @theme comum não define --shadow-card (a classe leria o valor fixo e o escuro mostraria a sombra)", () => {
    expect(blockOf(css, "@theme")).not.toMatch(/--shadow-card:/);
  });
});
```

Depois do bloco "pares da spec §4.1 que as peças da passagem refeita usam" (acrescentar logo abaixo dele):

```ts
// old_string
  ] as const)("%s sobre %s está em SURFACE_PAIRS", (fg, bg) => {
    expect(SURFACE_PAIRS).toContainEqual([fg, bg]);
  });
});
// new_string
  ] as const)("%s sobre %s está em SURFACE_PAIRS", (fg, bg) => {
    expect(SURFACE_PAIRS).toContainEqual([fg, bg]);
  });
});

// ---------------------------------------------------------------- o Quadro de Solicitações (handoff #4, T10)
describe("pares do Quadro de Solicitações (--column): o guarda das superfícies os mede", () => {
  it.each([
    ["foreground", "column"],
    ["muted-foreground", "column"],
    ["foreground", "card"],
  ] as const)("%s sobre %s está em SURFACE_PAIRS", (fg, bg) => {
    expect(SURFACE_PAIRS).toContainEqual([fg, bg]);
  });
});

/**
 * Piso de separação do círculo neutro da Solicitada sobre a coluna. Não é texto (o ícone `foreground` sobre `card`
 * carrega o sentido, 13:1 e 17:1): é o piso para o círculo não sumir. Fica abaixo do menor par que a T10 aceita
 * (`--card` sobre `--column`, 1,08 no escuro) e acima do 1,00 do `--accent` no claro, que é a razão da troca.
 */
const COLUMN_CIRCLE_MIN = 1.05;

for (const [theme, selector] of THEMES) {
  describe(`círculo neutro da Solicitada sobre a coluna — tema ${theme}`, () => {
    const token = (name: string) => solid(readToken(css, selector, name), name);

    it("--card se separa de --column (≥1,05:1)", () => {
      expect(
        contrast(token("card"), token("column")),
      ).toBeGreaterThanOrEqual(COLUMN_CIRCLE_MIN);
    });
  });
}

describe("caso negativo: o círculo neutro em --accent sumiria sobre a coluna no claro (por isso --card, T10)", () => {
  it("claro: --accent e --column têm o mesmo valor (1,00:1) e ficam abaixo do piso", () => {
    const accent = solid(readToken(css, ":root", "accent"), "accent");
    const column = solid(readToken(css, ":root", "column"), "column");
    expect(contrast(accent, column)).toBeLessThan(COLUMN_CIRCLE_MIN);
  });
});
```

- [ ] **Step 2: Escrever o teste que falha no `themeTokens.test.ts`**

```ts
// old_string
  it("ignora comentários e texto que não é classe", () => {
// new_string
  it("aceita os tokens do Quadro de Solicitações: a coluna e a sombra do cartão", () => {
    expect(
      deadColorClasses(
        `<i className="bg-column text-foreground text-muted-foreground bg-card shadow-card" />`,
        generatesCss,
      ),
    ).toEqual([]);
  });

  it("recusa o nome do protótipo da coluna (`--col`) e da sombra (`--cardSh`), que não existem no app", () => {
    expect(
      deadColorClasses(`<i className="bg-col shadow-cardSh" />`, generatesCss),
    ).toEqual(["bg-col", "shadow-cardSh"]);
  });

  it("ignora comentários e texto que não é classe", () => {
```

- [ ] **Step 3: Escrever os testes que falham no `UserAvatar.test.tsx`**

(a) A linha do `it.each` (a primeira):

```tsx
// old_string
    [34, "size-[34px]", "p-[2.5px]", "rounded-[11px]", "rounded-[9px]", 29],
// new_string
    [26, "size-[26px]", "p-[2px]", "rounded-[9px]", "rounded-[7px]", 22],
    [34, "size-[34px]", "p-[2.5px]", "rounded-[11px]", "rounded-[9px]", 29],
```

(b) O bloco do 26, antes do bloco "imagem decorativa":

```tsx
// old_string
describe("UserAvatar — imagem decorativa", () => {
// new_string
describe("UserAvatar — 26px (o cartão do Quadro e a Tabela de Solicitações, handoff #4)", () => {
  it("a moldura de 26 tem 2px de padding e a imagem 22px: 26 = 2 + 22 + 2", () => {
    const { container } = render(<UserAvatar src={SRC} size={26} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass("size-[26px]", "p-[2px]", "bg-frame", "flex-none");
    expect(Number(img.getAttribute("width")) + 2 * 2).toBe(26);
    expect(img).toHaveAttribute("height", "22");
  });

  it.each([
    [-4, "rotate(-4deg)"],
    [4, "rotate(4deg)"],
  ])("a inclinação estável de %s° (o intervalo do README, de -4° a 4°) gira a moldura", (tilt, transform) => {
    const { container } = render(<UserAvatar src={SRC} size={26} tilt={tilt} />);
    expect(parts(container).frame.style.transform).toBe(transform);
  });

  it("sem inclinação não escreve transform e a className de quem usa entra sem perder as classes fixas", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={26} className="mt-px" />,
    );
    const { frame } = parts(container);
    expect(frame.style.transform).toBe("");
    expect(frame).toHaveClass("mt-px", "size-[26px]", "bg-frame");
  });
});

describe("UserAvatar — imagem decorativa", () => {
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/app-shell/UserAvatar.test.tsx`
Expected: FAIL. Em `themeContrast`: `--column ausente em :root`, `a ponte --color-column existe no @theme inline`, `--shadow-card (…)` (não casa); em `themeTokens`: `bg-column` e `shadow-card` na lista dos mortos; em `UserAvatar`: `Cannot read properties of undefined (reading 'frame')` no tamanho 26 (a tabela `SIZE_CLASSES` não tem a chave).

- [ ] **Step 5: Implementar os tokens no `src/app/globals.css`**

Três edições. As pontes no `@theme inline`:

```css
/* old_string */
  --color-frame: var(--frame);
/* new_string */
  --color-frame: var(--frame);
  --color-column: var(--column);
  /* A sombra do cartão do Quadro muda com o tema: o valor mora em --card-shadow (:root e .dark). Um `--shadow-card`
     no @theme comum seria copiado para dentro da classe e o `.dark` nunca o alcançaria. */
  --shadow-card: var(--card-shadow);
```

O tema claro (depois do `--frame` do `:root`; o `old_string` com os dois pontos e o valor `#1c1b19;` é único porque o `.dark` usa `#0f0e0d`):

```css
/* old_string */
  --frame: #1c1b19;

/* new_string */
  --frame: #1c1b19;
  /* O Quadro de Solicitações (handoff #4, README `--col` e `--cardSh`): fundo da coluna e sombra do cartão. */
  --column: #ebe7de;
  --card-shadow: 0 1px 2px rgba(28, 27, 25, 0.06);

```

O tema escuro:

```css
/* old_string */
  --frame: #0f0e0d;
}
/* new_string */
  --frame: #0f0e0d;
  --column: #222120;
  /* "Nenhuma sombra" é `0 0 #0000`, nunca `none`: o box-shadow do Tailwind é uma lista e um `none` nela invalida o anel. */
  --card-shadow: 0 0 #0000;
}
```

- [ ] **Step 6: Implementar o tamanho 26 no `src/components/app-shell/UserAvatar.tsx`**

```tsx
// old_string
export type UserAvatarSize = 34 | 36 | 40 | 44 | 52 | 64 | 84;
// new_string
export type UserAvatarSize = 26 | 34 | 36 | 40 | 44 | 52 | 64 | 84;
```
```tsx
// old_string
> = {
  34: {
    frame: "size-[34px] p-[2.5px] rounded-[11px]",
// new_string
> = {
  // "Criada por" do cartão do Quadro e a coluna Quem criou da Tabela de Solicitações (handoff #4): moldura 26
  // com 2px de padding e raios 9/7 (valor fino do protótipo renderizado; o README diz "padding 2, raio 9").
  26: {
    frame: "size-[26px] p-[2px] rounded-[9px]",
    image: "rounded-[7px]",
    inner: 22,
  },
  34: {
    frame: "size-[34px] p-[2.5px] rounded-[11px]",
```

- [ ] **Step 7: Rodar e ver passar (e os testes que importam o que mudou)**

Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/app/rawColors.test.ts src/components/app-shell/UserAvatar.test.tsx src/components/app-shell/AvatarStack.test.tsx`
Expected: PASS (todos). Se o `themeTokens` reclamar de `var(--card-shadow)` sem definição, a definição de `:root` do Step 5 não foi gravada.

- [ ] **Step 8: Documentar os tokens e a escala em `.context/ui-tokens.md`**

Três edições (Edit):

```md
<!-- old_string -->
| `frame` | `frame`: moldura dos avatares | `#1c1b19` | `#0f0e0d` |
<!-- new_string -->
| `frame` | `frame`: moldura dos avatares | `#1c1b19` | `#0f0e0d` |
| `col` | `column`: fundo das colunas do Quadro de Solicitações (`bg-column`; handoff #4, T10). Texto: `foreground` 13,95:1 (claro) e 14,00:1 (escuro), `muted-foreground` 4,84:1 e 6,48:1. O círculo neutro da Solicitada nela é `card`, nunca `accent` (no claro `accent` = `column`, 1,00:1: some) | `#ebe7de` | `#222120` |
```
```md
<!-- old_string -->
Fora isso nada usa sombra: os cards se separam pela cor.
<!-- new_string -->
`shadow-card` (claro `0 1px 2px rgba(28,27,25,.06)`, escuro nenhuma; os cartões do Quadro de Solicitações; o valor mora em `--card-shadow`, em `:root` e `.dark`, e a ponte `@theme inline` o expõe como `shadow-card`: um `--shadow-card` no `@theme` comum seria copiado para dentro da classe e o tema escuro não o mudaria; "nenhuma" é `0 0 #0000`, nunca `none`, para não invalidar o anel na lista de `box-shadow`). Fora isso nada usa sombra: os cards se separam pela cor.
```
```md
<!-- old_string -->
| avatar 34 / 36 / 44 / 52 / 64 / 84px | moldura 11 / 12 / 15 / 17 / 21 / 26px, padding 2,5 / 2,5 / 3 / 3 / 3 / 4px, imagem interna 9 / 10 / 12 / 14 / 18 / 22px
<!-- new_string -->
| avatar 26 / 34 / 36 / 44 / 52 / 64 / 84px | moldura 9 / 11 / 12 / 15 / 17 / 21 / 26px, padding 2 / 2,5 / 2,5 / 3 / 3 / 3 / 4px, imagem interna 7 / 9 / 10 / 12 / 14 / 18 / 22px (o de 26 é o do cartão do Quadro e da Tabela de Solicitações)
```

- [ ] **Step 9: Registrar a mudança do `UserAvatar` em `.context/ui-registry.md`**

Gravar a frase com a ferramenta Write em `.git/sdd/visual-solicitacoes/reg-task-4-useravatar.txt` (acento: Write, nunca heredoc):

```
2026-12-01 - Solicitações refeita (Task 4): tamanho 26 (moldura `rounded-[9px]` com `p-[2px]`, imagem `rounded-[7px]` de 22px) para o "Criada por" do cartão do Quadro e a coluna Quem criou da Tabela; valores do protótipo renderizado (README: padding 2, raio 9). Os outros tamanhos não mudam.
```

Run:
```bash
node scripts/visual/registry.mjs UserAvatar historico "$(cat .git/sdd/visual-solicitacoes/reg-task-4-useravatar.txt)"
node scripts/visual/registry.mjs UserAvatar troca "size: 34 | 36 | 40 | 44 | 52 | 64 | 84" "size: 26 | 34 | 36 | 40 | 44 | 52 | 64 | 84"
```
Expected: `ok: UserAvatar (historico)` e `ok: UserAvatar (troca)`.

- [ ] **Step 10: Verificar tipos, lint e o guarda do registro**

Run: `bun run check-types` · Expected: sem erro.
Run: `bun run lint` · Expected: sem achado (o Biome só verifica).
Run: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS.

- [ ] **Step 11: Commit**

Gravar a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacoes/msg-task-4.txt`:

```
feat(ui): tokens da coluna e da sombra do cartão e o avatar de 26

O Quadro de Solicitações ganha o fundo de coluna (--column, bg-column) e a
sombra do cartão (shadow-card, nenhuma no escuro), com os pares de contraste
medidos nos dois temas e o caso negativo do círculo neutro em --accent. A
sombra mora em --card-shadow e sai pela ponte do @theme inline, porque o
Tailwind copia o valor de um --shadow-* comum para dentro da classe e o tema
escuro não o alcançaria. O UserAvatar passa a ter o tamanho 26. ui-tokens e
ui-registry no mesmo commit.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/app/globals.css src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/app-shell/UserAvatar.tsx src/components/app-shell/UserAvatar.test.tsx .context/ui-tokens.md .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-4.txt`
Expected: o `pre-commit` (`check-names`) e o `commit-msg` passam; um achado é texto a trocar.

---

### Task 5: `Segmented` em modo link e com ícone; `ChipGroup size`

**Spec:** §4.2, SE-E4, SE-E7, T7 · **Redator:** R2 · **Depende de:** nenhuma

**Files:**
- Modify: `src/components/ui/segmented.tsx` (`mode`, `icon`, `href`; o resto igual)
- Modify: `src/components/filters/ChipGroup.tsx` (`size`)
- Modify: `.context/ui-registry.md` (`Histórico` datado de `Segmented` e `ChipGroup`)
- Test: `src/components/ui/segmented.link.test.tsx` (novo), `src/components/filters/ChipGroup.size.test.tsx` (novo)
- Testes existentes que importam o que muda e ficam verdes sem mudança de asserção: `src/components/ui/segmented.test.tsx`,
  `src/components/passagens/PeriodSegmented.test.tsx`, `src/components/passagens/SectorPicker.test.tsx`,
  `src/components/filters/ChipGroup.test.tsx`, `src/components/filters/pressFeedback.test.tsx` e os testes de `HistoryFilters*`
  (`grep -rl "Segmented\|ChipGroup" src test e2e`, conferido em 2026-12-01: só Passagens usa as duas peças).

**Interfaces:**
- Consumes: nada (a Task 4 não é pré-requisito).
- Produces:
  ```ts
  // src/components/ui/segmented.tsx
  export type SegmentedOption = {
    id: string; name: string; label: string; color?: SectorColor | null;
    icon?: LucideIcon;   // 16px, antes do rótulo, aria-hidden, strokeWidth 2.2 (o do protótipo)
    href?: string;       // obrigatório em mode="link" (a opção sem href lança no render)
  };
  // props novas do Segmented:
  mode?: "radio" | "link";   // padrão "radio" (o de hoje, sem mudança)
  ```
  Em `mode="link"`: `<nav aria-label={label} data-layout>` com um `<Link href aria-label={name} aria-current="page">` por opção (só a atual leva
  `aria-current`), sem `radiogroup`; o thumb, o `fit` e o scroll leem o marcado por `[aria-current="page"]`. Clique simples (botão 0, sem
  Ctrl, Meta, Shift nem Alt): `preventDefault` e `onValueChange(id)` **só se o id mudou** (clicar na visão atual não navega nem chama).
  Com modificador ou botão do meio o `Link` segue sozinho (nova aba). `disabled` cancela todo clique, põe `aria-disabled` e `tabIndex={-1}`.
  ```ts
  // src/components/filters/ChipGroup.tsx
  size?: "md" | "sm";   // "md" = o de hoje (h-11, 44); "sm" = 40 em md+ e 44 visuais abaixo de 860 (T7; desvio declarado na §2.4 da spec)
  ```

- [ ] **Step 1: Escrever o teste do `Segmented` em modo link (falha)**

Arquivo novo `src/components/ui/segmented.link.test.tsx` (ferramenta Write):

```tsx
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { List, SquareKanban, Table2 } from "lucide-react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
  translateOf,
} from "../../../test/motion";
import { Segmented, type SegmentedOption } from "./segmented";

// O `Link` real precisa do roteador do app; o mock devolve um <a> e preserva o `onClick` (o que o Segmented decide).
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: ComponentProps<"a">) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const VIEWS: readonly SegmentedOption[] = [
  {
    id: "quadro",
    name: "Quadro",
    label: "Quadro",
    icon: SquareKanban,
    href: "/solicitacoes?visao=quadro",
  },
  {
    id: "lista",
    name: "Lista",
    label: "Lista",
    icon: List,
    href: "/solicitacoes?visao=lista",
  },
  {
    id: "tabela",
    name: "Tabela",
    label: "Tabela",
    icon: Table2,
    href: "/solicitacoes?visao=tabela",
  },
];

function views(
  props: Partial<ComponentProps<typeof Segmented>> = {},
): React.ReactElement {
  return (
    <Segmented
      mode="link"
      options={VIEWS}
      value="quadro"
      onValueChange={vi.fn()}
      label="Visão"
      {...props}
    />
  );
}

/**
 * Dispara o clique e diz se o componente o cancelou. O ouvinte do `document` roda depois do React (o
 * React escuta na raiz) e cancela o clique, para o jsdom nunca tentar navegar.
 */
function click(
  element: Element,
  init: MouseEventInit = {},
): { canceledByComponent: boolean } {
  let canceled = false;
  const spy = (event: Event) => {
    canceled = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", spy);
  try {
    fireEvent.click(element, { button: 0, ...init });
  } finally {
    document.removeEventListener("click", spy);
  }
  return { canceledByComponent: canceled };
}

describe("Segmented mode=link: a semântica", () => {
  it("é um nav nomeado com um link por opção, sem radiogroup nem radio", () => {
    render(views());
    expect(screen.getByRole("navigation", { name: "Visão" })).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/solicitacoes?visao=quadro",
      "/solicitacoes?visao=lista",
      "/solicitacoes?visao=tabela",
    ]);
  });

  it("só a opção atual leva aria-current=page, e acompanha o value", () => {
    const { rerender } = render(views({ value: "lista" }));
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Quadro" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: "Tabela" })).not.toHaveAttribute(
      "aria-current",
    );
    rerender(views({ value: "tabela" }));
    expect(screen.getByRole("link", { name: "Tabela" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Lista" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("valor fora da lista: nenhum aria-current, thumb escondido e nada quebra", () => {
    expect(() => render(views({ value: "outra" }))).not.toThrow();
    for (const link of screen.getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-current");
    }
    expect(
      document.querySelector("[data-slot=sector-picker-thumb]"),
    ).toHaveClass("opacity-0");
  });

  it("o nome acessível é o `name` e o texto visível é o `label`", () => {
    render(
      views({
        options: [
          {
            id: "todos",
            name: "Todos os setores",
            label: "Todos",
            href: "/x",
          },
        ],
        value: "todos",
      }),
    );
    expect(
      screen.getByRole("link", { name: "Todos os setores" }),
    ).toHaveTextContent("Todos");
  });

  it("o thumb e o layout equal são os de sempre; a marcada usa a tinta do thumb e o peso pelo aria-current", () => {
    render(views({ value: "lista" }));
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveAttribute(
      "data-layout",
      "equal",
    );
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveStyle(
      "--n: 3",
    );
    const thumb = document.querySelector("[data-slot=sector-picker-thumb]");
    expect(thumb).toHaveClass(
      "bg-thumb",
      "shadow-thumb",
      "left-[calc(var(--i)*100%/var(--n))]",
    );
    const current = screen.getByRole("link", { name: "Lista" });
    expect(current).toHaveClass(
      "aria-[current=page]:text-thumb-foreground",
      "aria-[current=page]:font-bold",
      "transition-colors",
    );
    expect(current.className).not.toMatch(/aria-checked:/);
    expect(current.className).not.toMatch(/duration-\[|ease-\[/);
  });

  it("a largura e o corpo vêm por className e itemClassName, como no modo radio (o seletor de visão: 390 e 14px)", () => {
    render(
      views({ className: "w-[390px]", itemClassName: "gap-2 text-[14px]" }),
    );
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveClass(
      "w-[390px]",
      "h-12",
      "bg-seg",
    );
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveClass("text-[14px]", "gap-2");
      expect(link).not.toHaveClass("text-[15px]");
    }
  });
});

describe("Segmented mode=link: o clique", () => {
  it("o clique simples cancela a navegação do link e chama onValueChange com o id", () => {
    const onValueChange = vi.fn();
    render(views({ onValueChange }));
    const { canceledByComponent } = click(
      screen.getByRole("link", { name: "Lista" }),
    );
    expect(canceledByComponent).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("lista");
  });

  it("clicar na opção atual cancela o clique e não chama nada (não navega para onde já está)", () => {
    const onValueChange = vi.fn();
    render(views({ onValueChange, value: "quadro" }));
    const { canceledByComponent } = click(
      screen.getByRole("link", { name: "Quadro" }),
    );
    expect(canceledByComponent).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Meta", { metaKey: true }],
    ["Shift", { shiftKey: true }],
    ["Alt", { altKey: true }],
    ["o botão do meio", { button: 1 }],
  ] as const)("com %s o link segue sozinho: nada é cancelado e onValueChange não é chamado", (_name, init) => {
    const onValueChange = vi.fn();
    render(views({ onValueChange }));
    const { canceledByComponent } = click(
      screen.getByRole("link", { name: "Lista" }),
      init,
    );
    expect(canceledByComponent).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("o teclado (Tab e Enter) aciona como o clique simples", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(views({ onValueChange }));
    await user.tab();
    expect(screen.getByRole("link", { name: "Quadro" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Lista" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("lista");
  });

  it("desativado: nenhum clique passa (nem com Ctrl), o nav e os links dizem aria-disabled e saem da ordem de Tab", () => {
    const onValueChange = vi.fn();
    render(views({ onValueChange, disabled: true }));
    expect(screen.getByRole("navigation", { name: "Visão" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveAttribute("aria-disabled", "true");
      expect(link).toHaveAttribute("tabindex", "-1");
      expect(link).toHaveClass("opacity-60");
    }
    const lista = screen.getByRole("link", { name: "Lista" });
    expect(click(lista).canceledByComponent).toBe(true);
    expect(click(lista, { ctrlKey: true }).canceledByComponent).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("habilitado não leva aria-disabled nem tabindex", () => {
    render(views());
    for (const link of screen.getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-disabled");
      expect(link).not.toHaveAttribute("tabindex");
    }
  });
});

describe("Segmented mode=link: erro e limites", () => {
  it("uma opção sem href lança no render, nomeando a opção", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        views({
          options: [
            { id: "quadro", name: "Quadro", label: "Quadro", href: "/a" },
            { id: "lista", name: "Lista", label: "Lista" },
          ],
        }),
      ),
    ).toThrow('Segmented mode="link": a opção "lista" não tem href');
    spy.mockRestore();
  });

  it("uma opção só e nome longo não quebram; o rótulo trunca com o nome inteiro no title", () => {
    const long = "Visão com um nome muito comprido para caber no trilho";
    render(
      views({
        options: [{ id: "a", name: long, label: long, href: "/a" }],
        value: "a",
      }),
    );
    const link = screen.getByRole("link", { name: long });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(screen.getByTitle(long)).toHaveClass("truncate");
  });

  it("sem opções o nav existe e fica sem links", () => {
    render(views({ options: [], value: "" }));
    expect(screen.getByRole("navigation", { name: "Visão" })).toBeInTheDocument();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("o modo padrão continua radiogroup (nenhum nav)", () => {
    render(
      <Segmented
        options={[
          { id: "a", name: "A", label: "A" },
          { id: "b", name: "B", label: "B" },
        ]}
        value="a"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});

describe("Segmented: o ícone da opção (os dois modos)", () => {
  it("modo link: um ícone de 16px por opção, decorativo, antes do rótulo", () => {
    render(views());
    for (const link of screen.getAllByRole("link")) {
      const icon = link.querySelector("svg");
      expect(icon).not.toBeNull();
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).toHaveClass("size-4", "flex-none");
      expect(icon?.nextElementSibling).toHaveClass("truncate");
    }
  });

  it("modo radio: o ícone aparece também e o nome acessível continua sendo o `name`", () => {
    render(
      <Segmented
        options={[
          { id: "a", name: "Quadro", label: "Quadro", icon: SquareKanban },
          { id: "b", name: "Lista", label: "Lista" },
        ]}
        value="a"
        onValueChange={vi.fn()}
        label="Visão"
      />,
    );
    const first = screen.getByRole("radio", { name: "Quadro" });
    expect(first.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("radio", { name: "Lista" }).querySelector("svg")).toBeNull();
  });

  it("sem ícone nenhum svg entra (Passagens e Início não mudam)", () => {
    render(
      <Segmented
        options={[{ id: "a", name: "A", label: "A", color: "lilac" }]}
        value="a"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    expect(document.querySelector("svg")).toBeNull();
    expect(document.querySelector("[data-sector-dot]")).not.toBeNull();
  });
});

// O `fit` do modo link mede o link marcado ([aria-current="page"]) contra o trilho, como o radio marcado.
describe("Segmented mode=link com layout fit: o thumb", () => {
  const TRACK_LEFT = 10;
  type Span = { left: number; width: number };
  const SPANS: Record<string, Span> = {
    Quadro: { left: 0, width: 90 },
    Lista: { left: 90, width: 100 },
    Tabela: { left: 190, width: 110 },
  };
  const realRect = Element.prototype.getBoundingClientRect;
  let restoreMedia: () => void = () => {};

  function rect(left: number, width: number): DOMRect {
    return {
      x: left,
      y: 0,
      left,
      top: 0,
      right: left + width,
      bottom: 44,
      width,
      height: 44,
      toJSON: () => ({}),
    };
  }

  beforeEach(() => {
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute("data-slot") === "segmented-track") {
        return rect(TRACK_LEFT, 600);
      }
      const span = SPANS[this.getAttribute("aria-label") ?? ""];
      return span ? rect(TRACK_LEFT + span.left, span.width) : rect(0, 0);
    };
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    restoreMedia();
    restoreMedia = () => {};
  });

  function fitViews(value: string) {
    return <MotionTree>{views({ layout: "fit", value })}</MotionTree>;
  }

  function thumb(): HTMLElement {
    const element = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    if (!element) throw new Error("thumb ausente");
    return element;
  }

  it("mede o link atual contra o trilho, na carga, sem animar", () => {
    restoreMedia = stubReducedMotion(false);
    render(fitViews("lista"));
    expect(thumb().style.left).toBe("90px");
    expect(thumb().style.width).toBe("100px");
    expect(thumb()).not.toHaveClass("opacity-0");
    expect(thumb().style.transform).toBe("none");
  });

  it("trocar de visão: o thumb parte de onde estava e a mola o leva ao repouso", async () => {
    restoreMedia = stubReducedMotion(false);
    const { rerender } = render(fitViews("lista"));
    const seen = await recordStyle(thumb(), "transform", 700, () =>
      rerender(fitViews("tabela")),
    );
    expect(thumb().style.left).toBe("190px");
    expect(thumb().style.width).toBe("110px");
    // antes: left 90; depois: left 190 => x inicial = -100.
    expect(translateOf(seen[1] ?? "none", "X")?.value).toBeCloseTo(-100, 0);
    await waitFor(() => expect(thumb().style.transform).toBe("none"));
  });

  it("com movimento reduzido o thumb vai direto: nunca ganha deslocamento", async () => {
    restoreMedia = stubReducedMotion(true);
    const { rerender } = render(fitViews("quadro"));
    const seen = await recordStyle(thumb(), "transform", 300, () =>
      rerender(fitViews("tabela")),
    );
    expect(seen).toEqual(["none"]);
    expect(thumb().style.left).toBe("190px");
  });

  it("antes da medida (trilho sem largura) o thumb fica escondido e o rótulo atual usa foreground", () => {
    Element.prototype.getBoundingClientRect = () => rect(0, 0);
    render(fitViews("lista"));
    expect(thumb()).toHaveClass("opacity-0");
    expect(screen.getByRole("link", { name: "Lista" })).toHaveClass(
      "aria-[current=page]:text-foreground",
    );
    expect(screen.getByRole("link", { name: "Lista" })).not.toHaveClass(
      "aria-[current=page]:text-thumb-foreground",
    );
  });
});
```

- [ ] **Step 2: Escrever o teste do `ChipGroup size` (falha)**

Arquivo novo `src/components/filters/ChipGroup.size.test.tsx` (ferramenta Write):

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChipGroup } from "./ChipGroup";

const OPTIONS = [
  { value: "all", label: "Todos os status" },
  { value: "open", label: "Abertas" },
  { value: "stale", label: "Não canceladas" },
];

function group(size?: "md" | "sm", onChange = vi.fn()) {
  return render(
    <ChipGroup
      label="Status"
      value="open"
      options={OPTIONS}
      onChange={onChange}
      size={size}
    />,
  );
}

describe("ChipGroup size", () => {
  it("o padrão é md: 44 de altura em todas as larguras e nenhuma área de toque extra", () => {
    group();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("h-11", "min-w-11");
      expect(radio).not.toHaveClass("h-10");
      expect(radio.className).not.toMatch(/after:/);
    }
  });

  it("md explícito é igual ao padrão (Passagens não muda)", () => {
    group("md");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("h-11", "min-w-11");
      expect(radio.className).not.toMatch(/after:/);
    }
  });

  it("sm: 40 em md+ e 44 visuais abaixo de 860 (T7), sem área de toque por ::after", () => {
    group("sm");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass(
        "h-10",
        "min-w-10",
        "max-md:h-11",
        "max-md:min-w-11",
      );
      expect(radio).not.toHaveClass("h-11");
      expect(radio).not.toHaveClass("min-w-11");
      expect(radio.className).not.toMatch(/after:/);
    }
  });

  it("sm mantém a forma, o corpo, o foco e as cores de marcado do md", () => {
    group("sm");
    const checked = screen.getByRole("radio", { name: "Abertas" });
    const other = screen.getByRole("radio", { name: "Todos os status" });
    expect(checked).toBeChecked();
    for (const radio of [checked, other]) {
      expect(radio).toHaveClass(
        "rounded-full",
        "px-4",
        "font-heading",
        "text-sm",
        "font-bold",
        "focus-visible:outline-solid",
        "focus-visible:ring-2",
        "focus-visible:ring-ring",
      );
    }
    expect(checked).toHaveClass("bg-primary", "text-primary-foreground");
    expect(other).toHaveClass("bg-accent", "text-foreground");
  });

  it("sm continua apertando com o PressButton", () => {
    group("sm");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("data-press", "motion");
    }
  });

  it("sm: escolher um chip chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    group("sm", onChange);
    await user.click(screen.getByRole("radio", { name: "Não canceladas" }));
    expect(onChange).toHaveBeenCalledWith("stale");
  });

  it("sm sem opções deixa o grupo vazio; nome longo mantém o chip inteiro e marcado", () => {
    const { rerender } = render(
      <ChipGroup
        label="Quem criou"
        value="todas"
        options={[]}
        onChange={vi.fn()}
        size="sm"
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Quem criou" }),
    ).toBeEmptyDOMElement();

    const long = "Ana Teste Bruno Teste Carla Teste Diego Teste Ana Teste Bruno Teste Carla Teste";
    rerender(
      <ChipGroup
        label="Quem criou"
        value="long"
        options={[{ value: "long", label: long }]}
        onChange={vi.fn()}
        size="sm"
      />,
    );
    expect(screen.getByRole("radio", { name: long })).toBeChecked();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/segmented.link.test.tsx src/components/filters/ChipGroup.size.test.tsx`
Expected: FAIL. No `segmented.link`: `Unable to find an accessible element with the role "navigation" and name "Visão"` (o modo ainda não existe; renderiza o `radiogroup`); no `ChipGroup.size`: `expected … to have class "h-10"`.

- [ ] **Step 4: Implementar o `Segmented` (arquivo inteiro: `src/components/ui/segmented.tsx`)**

Substituir o arquivo (ferramenta Write). O que muda em relação ao de hoje: os imports (`LucideIcon`, `Link`, `MouseEvent`), os dois campos novos de `SegmentedOption`, o seletor do marcado por modo, a prop `mode`, o `OptionContent`, o clique do link e a raiz `nav`. Toda a lógica do thumb (equal e fit), das fontes, do resize e do scroll é a de hoje.

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { LucideIcon } from "lucide-react";
import { type MotionStyle, useSpring } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { SectorColor } from "@/features/sectors/colors";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { MOTION_DURATION, MOTION_SPRING } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SegmentedOption = {
  id: string;
  /** Nome acessível (o `aria-label` continua sendo ele). */
  name: string;
  /** Texto visível; pode ser mais curto que `name`. */
  label: string;
  color?: SectorColor | null;
  /** Ícone de 16px antes do rótulo (decorativo: o nome acessível é o `name`). */
  icon?: LucideIcon;
  /** Destino da opção. Obrigatório em `mode="link"`; ignorado em `mode="radio"`. */
  href?: string;
};

/** A caixa do segmento marcado, em px, contra o trilho (o filho que rola do grupo). */
type FitBox = { left: number; width: number };

/**
 * `radio` (padrão): um `radiogroup` de rádios, o de sempre. `link`: um `nav` com um `Link` por opção
 * (`href`), o atual com `aria-current="page"` e sem `radiogroup`; para quem troca de URL, não de estado.
 */
type SegmentedMode = "radio" | "link";

/** O seletor do segmento marcado em cada modo (o thumb, o `fit` e o scroll medem o mesmo elemento). */
const CHECKED_SELECTOR = {
  radio: '[role="radio"][aria-checked="true"]',
  link: '[aria-current="page"]',
} as const;

// Peso e tinta do segmento marcado em cada modo. Classes inteiras e estáticas (o Tailwind só gera o que
// aparece escrito). `pending` é a tinta antes de o thumb ser medido (PA-08).
const CHECKED_WEIGHT = {
  radio: "aria-checked:font-bold",
  link: "aria-[current=page]:font-bold",
} as const;
const CHECKED_INK = {
  radio: {
    measured: "aria-checked:text-thumb-foreground",
    pending: "aria-checked:text-foreground",
  },
  link: {
    measured: "aria-[current=page]:text-thumb-foreground",
    pending: "aria-[current=page]:text-foreground",
  },
} as const;

// Tamanho do trilho e do alvo de toque. "md" é o de hoje (Início): 48 de trilho e alvo de 44 só no
// celular. "sm" é o do Período: 44 de trilho e alvo de 44 em todas as larguras (cobre o trilho, por
// cima do preenchimento dele).
const TRACK_SIZE = { md: "h-12", sm: "h-11" } as const;
const ITEM_SIZE = {
  md: "max-md:-my-0.5 max-md:h-11",
  sm: "-my-1 h-11",
} as const;

// Foco do item. "item": o anel inset de hoje, no alvo. "pill": o anel só na pílula visível (o
// thumb, 4px para dentro), pelo ::after, com o alvo de 44px sem anel (o `after:` do PR #16).
const ITEM_FOCUS = {
  item: "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
  pill: "focus-visible:ring-0 focus-visible:outline-none after:pointer-events-none after:absolute after:inset-x-0 after:inset-y-1 after:rounded-full focus-visible:after:outline-2 focus-visible:after:outline-solid focus-visible:after:outline-transparent focus-visible:after:ring-2 focus-visible:after:ring-ring",
} as const;

/**
 * A troca de cor do rótulo acompanha o thumb pelo token de duração (nenhum `duration-[…]` em classe: o
 * guarda `motionUsage.test.ts` recusa duração literal em arquivo do Motion).
 */
const LABEL_COLOR_STYLE: CSSProperties = {
  transitionDuration: `${MOTION_DURATION.base}s`,
};

/**
 * Mede o segmento marcado contra o trilho: `left = caixa.left − trilho.left`, `width = caixa.width`. O
 * trilho (e não o grupo) é a referência porque é ele quem rola e o thumb mora dentro dele. Sem
 * marcado ou sem largura (trilho escondido) devolve `null`: o thumb fica escondido até uma medida válida.
 */
function readFitBox(
  track: HTMLElement | null,
  checkedSelector: string,
): FitBox | null {
  const checked = track?.querySelector<HTMLElement>(checkedSelector);
  if (!track || !checked) return null;
  const box = checked.getBoundingClientRect();
  if (box.width <= 0) return null;
  return {
    left: box.left - track.getBoundingClientRect().left,
    width: box.width,
  };
}

function sameBox(a: FitBox | null, b: FitBox | null): boolean {
  if (a === null || b === null) return a === b;
  return a.left === b.left && a.width === b.width;
}

/** O miolo de cada opção, igual nos dois modos: a bolinha do setor, o ícone e o rótulo. */
function OptionContent({ option }: { option: SegmentedOption }) {
  const Icon = option.icon;
  return (
    <>
      {option.color != null && (
        <span
          aria-hidden="true"
          data-sector-dot=""
          className={cn(
            "size-2 flex-none rounded-full",
            SECTOR_COLOR_BG[option.color],
          )}
        />
      )}
      {Icon && (
        <Icon aria-hidden="true" strokeWidth={2.2} className="size-4 flex-none" />
      )}
      <span className="truncate" title={option.name}>
        {option.label}
      </span>
    </>
  );
}

/**
 * Controle segmentado compartilhado. Extraído do `SectorPicker` sem mudar comportamento: o layout
 * `equal` (padrão) é o do Início, com os segmentos dividindo o trilho. O `fit` é o de Passagens: o thumb
 * mede o segmento marcado (`getBoundingClientRect` contra o trilho, num `useLayoutEffect`, antes da
 * pintura) e a troca anima por FLIP, com `x` e `scaleX` em mola (`MOTION_SPRING.thumb`); a primeira medida,
 * o `document.fonts.ready`, o resize e o movimento reduzido pulam sem animar.
 *
 * `mode="link"` (o seletor de visão de Solicitações): as opções são links (`href`), o grupo é um `nav` e o
 * atual leva `aria-current="page"`. O clique simples cancela a navegação do `Link` e chama
 * `onValueChange(id)` (quem usa decide como navegar, ex.: dentro de uma transição); com Ctrl, Meta, Shift,
 * Alt ou o botão do meio o `Link` segue sozinho (nova aba).
 */
export function Segmented({
  options,
  value,
  onValueChange,
  label,
  layout = "equal",
  disabled = false,
  className,
  size = "md",
  itemClassName,
  focusRing = "item",
  mode = "radio",
}: {
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  layout?: "equal" | "fit";
  disabled?: boolean;
  /** A largura vem por aqui (`w-[330px]` ou `w-full`), com o fundo (`bg-accent`) se for o caso. */
  className?: string;
  size?: "md" | "sm";
  /** Corpo, peso e padding de cada opção; vence o padrão (mesclado por último). */
  itemClassName?: string;
  focusRing?: "item" | "pill";
  mode?: SegmentedMode;
}) {
  const count = options.length;
  const index = options.findIndex((option) => option.id === value);
  const thumbIndex = Math.max(index, 0);
  const scrolls = count > 4;
  const checkedSelector = CHECKED_SELECTOR[mode];
  const reduceMotion = usePrefersReducedMotion();
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lastThumbIndex = useRef(thumbIndex);
  const thumbX = useSpring(0, MOTION_SPRING.thumb);
  const trackRef = useRef<HTMLDivElement>(null);
  // `fit`: o thumb não é uma fração do trilho, ele mede o segmento marcado. `boxRef` é a última caixa
  // aplicada (o que o thumb mostra); `fitBox` é o mesmo valor em estado, para o React desenhar `left`/`width`.
  const [fitBox, setFitBox] = useState<FitBox | null>(null);
  const boxRef = useRef<FitBox | null>(null);
  const lastValue = useRef(value);
  const fitX = useSpring(0, MOTION_SPRING.thumb);
  const fitScale = useSpring(1, MOTION_SPRING.thumb);

  // `equal`: a troca vem do CSS (`--i`); o thumb volta ao índice de antes e a mola o leva a 0.
  useLayoutEffect(() => {
    if (layout !== "equal") return;
    const from = lastThumbIndex.current;
    lastThumbIndex.current = thumbIndex;
    if (from === thumbIndex) return;
    const width = thumbRef.current?.offsetWidth ?? 0;
    if (reduceMotion || width === 0) {
      thumbX.jump(0);
      return;
    }
    thumbX.jump(thumbX.get() + (from - thumbIndex) * width);
    thumbX.set(0);
  }, [layout, thumbIndex, reduceMotion, thumbX]);

  // `fit`: mede antes da pintura. Só a troca de valor anima (FLIP); a primeira medida e o resto pulam.
  useLayoutEffect(() => {
    if (layout !== "fit") return;
    const changed = lastValue.current !== value;
    lastValue.current = value;
    const next = readFitBox(trackRef.current, checkedSelector);
    const prev = boxRef.current;
    if (sameBox(prev, next)) return;
    boxRef.current = next;
    if (prev && next && changed && !reduceMotion) {
      // O visual de agora (no meio de um voo também): a caixa de antes mais o que a mola já andou.
      const visualLeft = prev.left + fitX.get();
      const visualWidth = prev.width * fitScale.get();
      fitX.jump(visualLeft - next.left);
      fitScale.jump(visualWidth / next.width);
      fitX.set(0);
      fitScale.set(1);
    } else {
      fitX.jump(0);
      fitScale.jump(1);
    }
    setFitBox(next);
  }, [layout, value, options, reduceMotion, fitX, fitScale, checkedSelector]);

  // `fit`: a fonte que chega e o resize mudam as larguras; remede e pula (nunca anima).
  useEffect(() => {
    if (layout !== "fit") return;
    let alive = true;
    const remeasure = () => {
      if (!alive) return;
      const next = readFitBox(trackRef.current, checkedSelector);
      if (sameBox(boxRef.current, next)) return;
      boxRef.current = next;
      fitX.jump(0);
      fitScale.jump(1);
      setFitBox(next);
    };
    const fonts = document.fonts?.ready;
    if (fonts) void fonts.then(remeasure).catch(() => {});
    window.addEventListener("resize", remeasure);
    return () => {
      alive = false;
      window.removeEventListener("resize", remeasure);
    };
  }, [layout, fitX, fitScale, checkedSelector]);

  useEffect(() => {
    if (!scrolls || index < 0) return;
    const checked =
      trackRef.current?.querySelector<HTMLElement>(checkedSelector);
    // O grupo que rola é o pai do trilho (o `radiogroup` ou o `nav`).
    const group = trackRef.current?.parentElement;
    if (!checked || !group || typeof group.scrollTo !== "function") return;
    if (group.scrollWidth <= group.clientWidth) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const box = checked.getBoundingClientRect();
    const rail = group.getBoundingClientRect();
    const left =
      group.scrollLeft +
      (box.left - rail.left) -
      (group.clientWidth - box.width) / 2;
    group.scrollTo({
      left: Math.max(0, left),
      behavior: reduce ? "auto" : "smooth",
    });
  }, [index, scrolls, checkedSelector]);

  // O thumb só aparece com um marcado e, no `fit`, depois de medido. Enquanto não aparece, o rótulo
  // marcado fica na tinta do trilho (foreground sobre seg): a do thumb some no escuro (PA-08).
  const thumbVisible = index >= 0 && (layout !== "fit" || fitBox !== null);
  const checkedInk =
    layout === "fit" && !thumbVisible
      ? CHECKED_INK[mode].pending
      : CHECKED_INK[mode].measured;

  // Mesmas classes nos dois modos; só o peso e a tinta do marcado mudam de seletor.
  const itemClasses = cn(
    "relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-full px-1.5 font-heading text-[15px] leading-[normal] font-medium text-foreground outline-none transition-colors aria-disabled:cursor-default motion-reduce:transition-none",
    CHECKED_WEIGHT[mode],
    ITEM_FOCUS[focusRing],
    ITEM_SIZE[size],
    checkedInk,
    layout === "fit"
      ? "flex-none px-5 max-md:px-4 max-md:text-[14px]"
      : cn("flex-1 px-1.5", scrolls ? "min-w-[6.5rem]" : "min-w-0"),
    disabled && "opacity-60",
    itemClassName,
  );

  const rootClassName = cn(
    "flex overflow-x-auto rounded-full bg-seg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
    TRACK_SIZE[size],
    layout === "fit"
      ? "w-[max-content] max-w-full"
      : "w-[min(100%,max(30rem,calc(var(--n)*6.5rem+0.5rem)))]",
    className,
  );
  const rootStyle = { "--n": count } as CSSProperties;

  /** Clique simples = o escopo navega; com modificador ou botão do meio, o `Link` abre onde o navegador quiser. */
  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    if (id !== value) onValueChange(id);
  }

  const track = (
    <div
      ref={trackRef}
      data-slot="segmented-track"
      className={cn(
        "relative flex",
        layout === "fit"
          ? "w-max flex-none"
          : cn(
              "flex-1 shrink-0",
              scrolls ? "min-w-[max(100%,calc(var(--n)*6.5rem))]" : "min-w-0",
            ),
      )}
    >
      <m.span
        ref={thumbRef}
        aria-hidden="true"
        data-slot="sector-picker-thumb"
        style={
          layout === "fit"
            ? ({
                left: fitBox?.left ?? 0,
                width: fitBox?.width ?? 0,
                x: fitX,
                scaleX: fitScale,
                originX: 0,
              } as MotionStyle)
            : ({ "--i": thumbIndex, x: thumbX } as MotionStyle)
        }
        className={cn(
          "pointer-events-none absolute inset-y-0 rounded-full bg-thumb shadow-thumb",
          layout === "fit"
            ? ""
            : "left-[calc(var(--i)*100%/var(--n))] w-[calc(100%/var(--n))]",
          thumbVisible ? "" : "opacity-0",
        )}
      />
      {options.map((option) => {
        if (mode === "link") {
          if (option.href === undefined) {
            throw new Error(
              `Segmented mode="link": a opção "${option.id}" não tem href`,
            );
          }
          return (
            <Link
              key={option.id}
              href={option.href}
              aria-label={option.name}
              aria-current={option.id === value ? "page" : undefined}
              aria-disabled={disabled || undefined}
              tabIndex={disabled ? -1 : undefined}
              draggable={false}
              onClick={(event) => handleLinkClick(event, option.id)}
              style={LABEL_COLOR_STYLE}
              className={cn(itemClasses, "no-underline")}
            >
              <OptionContent option={option} />
            </Link>
          );
        }
        return (
          <Radio.Root
            key={option.id}
            value={option.id}
            aria-label={option.name}
            style={LABEL_COLOR_STYLE}
            className={itemClasses}
          >
            <OptionContent option={option} />
          </Radio.Root>
        );
      })}
    </div>
  );

  if (mode === "link") {
    return (
      <nav
        aria-label={label}
        aria-disabled={disabled || undefined}
        data-layout={layout}
        style={rootStyle}
        className={rootClassName}
      >
        {track}
      </nav>
    );
  }

  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      data-layout={layout}
      disabled={disabled}
      style={rootStyle}
      className={rootClassName}
    >
      {track}
    </RadioGroup>
  );
}
```

- [ ] **Step 5: Implementar o `ChipGroup size` (arquivo inteiro: `src/components/filters/ChipGroup.tsx`)**

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { FilterOption } from "@/components/filters/types";
import { PressButton } from "@/components/motion/PressButton";

// "md" é o de hoje (Passagens): 44 em todas as larguras. "sm" é o do sheet de Solicitações (SE-E7): a pílula
// mede 40 em md+ (o protótipo) e 44 visuais abaixo de 860 (T7; o desvio "alvos de 44" da §2.4 da spec cita os
// chips), igual aos chips do sheet de Passagens no celular. Classes inteiras e estáticas.
const CHIP_SIZE = {
  md: "h-11 min-w-11",
  sm: "h-10 min-w-10 max-md:h-11 max-md:min-w-11",
} as const;

/** Chips de escolha única (Turno, Situação, Status): um rádio por opção, pílula de 44px (`sm`: 40, com área de 44 no celular). */
export function ChipGroup({
  label,
  value,
  options,
  onChange,
  size = "md",
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
  size?: "md" | "sm";
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          nativeButton
          render={<PressButton />}
          className={cn(
            "flex items-center justify-center rounded-full px-4 font-heading text-sm font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
            CHIP_SIZE[size],
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground",
          )}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
```

- [ ] **Step 6: Rodar e ver passar (os dois novos e os vizinhos que importam o que mudou)**

Run: `bunx vitest run src/components/ui/segmented.link.test.tsx src/components/filters/ChipGroup.size.test.tsx src/components/ui/segmented.test.tsx src/components/passagens/PeriodSegmented.test.tsx src/components/passagens/SectorPicker.test.tsx src/components/filters/ChipGroup.test.tsx src/components/filters/pressFeedback.test.tsx src/app/motionUsage.test.ts src/app/themeTokens.test.ts`
Expected: PASS (todos). Nenhum teste existente muda de asserção: o modo padrão é o mesmo DOM e as mesmas classes (`aria-checked:font-bold` e a tinta passam a vir de tabelas, o `cn` entrega as mesmas classes).
Run: `bunx vitest run $(grep -rl "HistoryFiltersSheet\|HistoryFilters\b" src --include=*.test.tsx)` · Expected: PASS (usam `ChipGroup` e `Segmented` por Passagens).

- [ ] **Step 7: Registrar no `.context/ui-registry.md`**

Gravar as duas frases com a ferramenta Write (acento: Write, nunca heredoc).

`.git/sdd/visual-solicitacoes/reg-task-5-segmented.txt`:
```
2026-12-01 - Solicitações refeita (Task 5): `mode="link"` (padrão `"radio"`, sem mudança): `nav` com `aria-label`, um `Link` por opção (`href` obrigatório, a opção sem href lança no render) com `aria-current="page"` só na atual e sem `radiogroup`; o thumb, o `fit` e o scroll leem o marcado por `[aria-current="page"]`; o clique simples cancela a navegação e chama `onValueChange(id)` só se o id mudou, com Ctrl, Meta, Shift, Alt ou botão do meio o `Link` segue sozinho, e `disabled` cancela todo clique (`aria-disabled`, `tabIndex` -1). `icon` por opção nos dois modos (16px, `strokeWidth` 2,2, `aria-hidden`, antes do rótulo, `gap` do item). O seletor de visão de Solicitações é `mode="link"` com `className="w-[390px]"` e `itemClassName="gap-2 text-[14px]"`. Passagens e Início não mudam.
```

`.git/sdd/visual-solicitacoes/reg-task-5-chipgroup.txt`:
```
2026-12-01 - Solicitações refeita (Task 5): prop `size` (`"md"` padrão, o de hoje: `h-11 min-w-11`; `"sm"`: `h-10 min-w-10` em md+ e 44 visuais abaixo de 860, `max-md:h-11 max-md:min-w-11`, T7) para os chips do sheet de Solicitações (40 no protótipo). Passagens não passa nada e não muda.
```

Run:
```bash
node scripts/visual/registry.mjs Segmented historico "$(cat .git/sdd/visual-solicitacoes/reg-task-5-segmented.txt)"
node scripts/visual/registry.mjs ChipGroup historico "$(cat .git/sdd/visual-solicitacoes/reg-task-5-chipgroup.txt)"
```
Expected: `ok: Segmented (historico)` e `ok: ChipGroup (historico)`.

- [ ] **Step 8: Verificar tipos, lint e o guarda do registro**

Run: `bun run check-types` · Expected: sem erro (`SegmentedOption` ganhou dois campos opcionais; nenhum chamador muda).
Run: `bun run lint` · Expected: sem achado. Se o Biome reordenar os imports ou quebrar linhas dos testes, rodar `bun run format` e conferir o diff antes de seguir.
Run: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS.

- [ ] **Step 9: Commit**

Gravar a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacoes/msg-task-5.txt`:

```
feat(ui): Segmented em modo link e com ícone, ChipGroup com tamanho

O Segmented ganha mode="link" (nav com um Link por opção, aria-current na
atual, o clique simples entrega ao escopo e o com modificador segue o link) e
icon por opção, nos dois modos; o thumb, o fit e o scroll leem o marcado pelo
seletor do modo. O ChipGroup ganha size="sm" (40 em md+, 44 visuais abaixo de
860). O modo radio e o size md continuam o de hoje, e Passagens não muda.
ui-registry no mesmo commit.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/segmented.tsx src/components/ui/segmented.link.test.tsx src/components/filters/ChipGroup.tsx src/components/filters/ChipGroup.size.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-5.txt`
Expected: o `pre-commit` e o `commit-msg` passam. Registrar no relatório do passe de pixel (controlador) que `Segmented` e `ChipGroup` são peças já verificadas: os pares de Passagens e do Início rodam de novo (global-constraints).

---

### Task 6: `SwitchRow`, `FilterSheet width="wide"` + `confirmLabel: ReactNode`, `FiltersButton variant="pill"`

**Spec:** §4.2, SE-E3, SE-E5 · **Redator:** R3 · **Depende de:** nenhuma

**Files:**
- Create: `src/components/filters/SwitchRow.tsx`
- Create: `src/components/filters/SwitchRow.test.tsx`
- Create: `src/components/filters/FilterSheet.wide.test.tsx`
- Modify: `src/components/filters/FilterSheet.tsx` (prop `width`, `confirmLabel: ReactNode`)
- Modify: `src/components/filters/FiltersButton.tsx` (prop `variant`)
- Modify: `src/components/filters/FiltersButton.test.tsx` (casos da pílula)
- Modify: `src/lib/motion.ts` (`knobTransition`) e `src/lib/motion.test.ts`
- Modify: `src/app/themeContrast.test.ts` (pares do `SwitchRow`)
- Modify: `.context/library-docs.md` (Switch do Base UI, §2), `.context/ui-tokens.md` (linha `knobTransition` do §8), `.context/ui-registry.md` (entrada `SwitchRow`; `Histórico` de `FilterSheet` e `FiltersButton`)

**Interfaces:**
- Consumes: `PressButton` (`@/components/motion/PressButton`), `MOTION_SPRING.knob`, `usePrefersReducedMotion`, `Sheet`/`SheetContent` de `@/components/ui/sheet`, `Tooltip*`, `pluralize`, `PRESS_SCALE_ICON`; `Switch` de `@base-ui/react/switch`.
- Produces (nomes e assinaturas do contrato, mais um campo opcional e um helper):
```ts
// src/components/filters/SwitchRow.tsx ("use client")
export function SwitchRow(props: {
  label: string;
  description?: string;
  icon?: LucideIcon;            // EXTRA opcional (ver "Dúvidas"): o ícone de 17 na tinta de aviso; a Task 13 passa ClockAlert
  checked: boolean;
  onCheckedChange(checked: boolean): void;
  disabled?: boolean;
}): JSX.Element;
// src/components/filters/FilterSheet.tsx
width?: "default" | "wide";     // padrão "default"
confirmLabel: ReactNode;
// src/components/filters/FiltersButton.tsx
variant?: "circle" | "pill";    // padrão "circle"
// src/lib/motion.ts
export function knobTransition(reduce: boolean): Transition;   // reduce ? { duration: 0 } : MOTION_SPRING.knob
```

**Testes existentes que mudam:** nenhum quebra. `FilterSheet.test.tsx`, `FilterSheet.footer.test.tsx`, `FiltersButton.test.tsx` (os 3 casos de hoje) e `pressFeedback.test.tsx` seguem iguais (o padrão de cada prop é o de hoje). `FiltersButton.test.tsx` só ganha casos.

- [ ] **Step 1: Escrever o teste do `knobTransition`**

Em `src/lib/motion.test.ts`, no `import { ... } from "./motion"` acrescente `knobTransition,` (depois de `chevronMotion,`) e acrescente no fim do arquivo:
```ts
describe("knobTransition (o botão do SwitchRow)", () => {
  it("é a mola knob, dentro do teto de movimento", () => {
    expect(knobTransition(false)).toBe(MOTION_SPRING.knob);
    expect(MOTION_SPRING.knob.visualDuration).toBeLessThanOrEqual(
      MOTION_MAX_SECONDS,
    );
  });

  it("com movimento reduzido o botão chega na hora, sem mola", () => {
    expect(knobTransition(true)).toEqual({ duration: 0 });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/lib/motion.test.ts` · Expected: FAIL com "knobTransition is not a function" (ou erro de import).

- [ ] **Step 3: Implementar o `knobTransition`**

Em `src/lib/motion.ts`, logo depois de `pendingTransition` (antes do bloco `/** Os valores que um \`m.*\` recebe ...`):
```ts
/**
 * A troca do botão do `SwitchRow`: a mola `knob` (a do `ThemeSwitch`); com movimento reduzido o botão
 * chega na hora, sem mola. O componente não escreve `duration` nem mola: os números moram aqui
 * (guarda `src/app/motionUsage.test.ts`).
 */
export function knobTransition(reduce: boolean): Transition {
  return reduce ? { duration: 0 } : MOTION_SPRING.knob;
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts` · Expected: PASS.

- [ ] **Step 5: Escrever `SwitchRow.test.tsx` (falha primeiro)**

Crie `src/components/filters/SwitchRow.test.tsx`:
```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ClockAlert } from "lucide-react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
  translateOf,
} from "../../../test/motion";
import { SwitchRow } from "./SwitchRow";

let restoreMedia: () => void = () => {};

afterEach(() => {
  restoreMedia();
  restoreMedia = () => {};
});

// Controlado de verdade: o pai guarda o valor, como o escopo de filtros guarda.
function Harness({
  initial = false,
  disabled = false,
  description,
  onChange = vi.fn(),
}: {
  initial?: boolean;
  disabled?: boolean;
  description?: string;
  onChange?: (checked: boolean) => void;
}) {
  const [checked, setChecked] = useState(initial);
  return (
    <SwitchRow
      label="Só as paradas"
      description={description}
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => {
        setChecked(next);
        onChange(next);
      }}
    />
  );
}

const getSwitch = () => screen.getByRole("switch", { name: "Só as paradas" });

function knob(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    "[data-slot=switch-row-knob]",
  );
  if (!element) throw new Error("faltou o botão do SwitchRow");
  return element;
}

function track(): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    "[data-slot=switch-row-track]",
  );
  if (!element) throw new Error("faltou o trilho do SwitchRow");
  return element;
}

const knobX = () => translateOf(knob().style.transform, "X")?.value ?? 0;

describe("SwitchRow", () => {
  it("é um switch (um <button>) com o nome do rótulo, desligado", () => {
    render(<Harness />);
    const control = getSwitch();
    expect(control.tagName).toBe("BUTTON");
    expect(control).toHaveAttribute("type", "button");
    expect(control).toHaveAttribute("aria-checked", "false");
  });

  it("a descrição é a descrição acessível e não entra no nome", () => {
    render(<Harness description="Mostra só o que está parado" />);
    expect(getSwitch()).toHaveAccessibleDescription(
      "Mostra só o que está parado",
    );
    expect(
      screen.getByRole("switch", { name: "Só as paradas" }),
    ).toBeInTheDocument();
  });

  it("sem descrição não há aria-describedby", () => {
    render(<Harness />);
    expect(getSwitch()).not.toHaveAttribute("aria-describedby");
  });

  it("o ícone é decorativo e opcional", () => {
    const { container, rerender } = render(
      <SwitchRow
        label="Só as paradas"
        icon={ClockAlert}
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    const icon = container.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-[17px]", "text-warning-foreground");

    rerender(
      <SwitchRow
        label="Só as paradas"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("clicar liga e desliga, avisando o novo valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.click(getSwitch());
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(getSwitch()).toHaveAttribute("aria-checked", "true");

    await user.click(getSwitch());
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(getSwitch()).toHaveAttribute("aria-checked", "false");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("o teclado também aciona: Tab, Espaço e Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.tab();
    expect(getSwitch()).toHaveFocus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(true);
    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("controlado: sem o pai trocar `checked`, o switch não vira", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <SwitchRow
        label="Só as paradas"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );

    await user.click(getSwitch());

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(getSwitch()).toHaveAttribute("aria-checked", "false");
  });

  it("desabilitado: não avisa, não aceita foco por Tab e fica a .45", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness disabled onChange={onChange} />);

    expect(getSwitch()).toBeDisabled();
    expect(getSwitch()).toHaveClass("disabled:opacity-45");
    await user.click(getSwitch());
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(getSwitch()).not.toHaveFocus();
  });

  it("as medidas do protótipo: linha de 52, trilho 46×28, botão de 22", () => {
    render(<Harness />);
    expect(getSwitch()).toHaveClass(
      "min-h-13",
      "w-full",
      "rounded-[20px]",
      "bg-accent",
      "pr-3.5",
      "pl-4",
    );
    expect(track()).toHaveClass(
      "h-7",
      "w-[46px]",
      "flex-none",
      "rounded-full",
      "bg-seg",
      "group-data-checked/switch:bg-warning-foreground",
    );
    expect(knob()).toHaveClass(
      "size-[22px]",
      "top-[3px]",
      "left-[3px]",
      "rounded-full",
      "bg-muted-foreground",
      "group-data-checked/switch:bg-card",
      "shadow-thumb",
    );
  });

  it("o foco é por contorno de token e o texto longo não empurra o trilho", () => {
    render(
      <SwitchRow
        label="Um rótulo bem comprido que quebra em duas linhas no celular de 390px"
        checked={false}
        onCheckedChange={vi.fn()}
      />,
    );
    const control = screen.getByRole("switch");
    expect(control).toHaveClass(
      "outline-none",
      "focus-visible:outline-solid",
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
    );
    expect(track()).toHaveClass("flex-none");
  });

  it("só tokens: nenhum hex nem rgb no HTML", () => {
    const { container } = render(<Harness description="d" />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
});

describe("SwitchRow: hidratação e movimento", () => {
  it("o HTML do servidor já traz o botão no lugar: ligado em x=18, desligado sem deslocamento", () => {
    const on = renderToString(
      <SwitchRow label="L" checked onCheckedChange={vi.fn()} />,
    );
    expect(on).toMatch(/translateX\(18px\)/);
    const off = renderToString(
      <SwitchRow label="L" checked={false} onCheckedChange={vi.fn()} />,
    );
    expect(off).not.toMatch(/translateX/);
  });

  it("na montagem o botão não desliza (initial={false}): ligado já nasce em 18", () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Harness initial />
      </MotionTree>,
    );
    expect(knobX()).toBe(18);
  });

  it("ligar desliza o botão pela mola: passa por valores entre 0 e 18 e termina em 18", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Harness />
      </MotionTree>,
    );

    const seen = await recordStyle(knob(), "transform", 900, () =>
      fireEvent.click(getSwitch()),
    );

    const xs = seen.map((value) => translateOf(value, "X")?.value ?? 0);
    expect(xs.some((x) => x > 0 && x < 18)).toBe(true);
    await waitFor(() => expect(knobX()).toBeCloseTo(18, 0));
    expect(getSwitch()).toHaveAttribute("aria-checked", "true");
  });

  it("com movimento reduzido a troca é na hora: nenhum valor no meio, nos dois sentidos", async () => {
    restoreMedia = stubReducedMotion(true);
    render(
      <MotionTree>
        <Harness />
      </MotionTree>,
    );

    const ligar = await recordStyle(knob(), "transform", 400, () =>
      fireEvent.click(getSwitch()),
    );
    const desligar = await recordStyle(knob(), "transform", 400, () =>
      fireEvent.click(getSwitch()),
    );

    const xs = [...ligar, ...desligar].map(
      (value) => translateOf(value, "X")?.value ?? 0,
    );
    expect(xs.every((x) => x === 0 || x === 18)).toBe(true);
    expect(translateOf(ligar.at(-1) ?? "", "X")?.value).toBe(18);
    expect(knobX()).toBe(0);
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/filters/SwitchRow.test.tsx` · Expected: FAIL com "Failed to resolve import \"./SwitchRow\"".

- [ ] **Step 7: Implementar `SwitchRow.tsx`**

Crie `src/components/filters/SwitchRow.tsx`:
```tsx
"use client";

import { Switch } from "@base-ui/react/switch";
import { cn } from "cn";
import type { LucideIcon } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useId } from "react";

import { knobTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// Trilho 46 − botão 22 − 2 × 3 de folga = 18px de curso.
const KNOB_TRAVEL_PX = 18;

/**
 * Uma opção de liga/desliga em linha, para as folhas de filtro ("Só as paradas", handoff #4 README §3).
 * A linha inteira é o switch (`Switch.Root` do Base UI como um `<button>`): linha de 52 em `accent`, ícone
 * opcional de 17 na tinta de aviso, rótulo em Satoshi 700 15, trilho 46×28 e botão de 22. O botão desliza
 * pela mola `knob` (`knobTransition`); com movimento reduzido chega na hora. Nasce no lugar certo
 * (`initial={false}`): na carga e na hidratação nada anima. Controlado: o pai guarda `checked`.
 * O trilho desligado (`seg` sobre `accent`) quase não se separa da linha: o estado é carregado pelo botão
 * (4,8:1) e pelo `aria-checked`, como no protótipo; os pares estão em `themeContrast.test.ts`.
 */
export function SwitchRow({
  label,
  description,
  icon: Icon,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  icon?: LucideIcon;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const labelId = useId();
  const descriptionId = useId();

  return (
    <Switch.Root
      nativeButton
      render={<button type="button" />}
      data-slot="switch-row"
      checked={checked}
      onCheckedChange={(next) => onCheckedChange(next)}
      disabled={disabled}
      aria-labelledby={labelId}
      aria-describedby={description ? descriptionId : undefined}
      className={cn(
        "group/switch flex min-h-13 w-full items-center gap-3 rounded-[20px] bg-accent pr-3.5 pl-4 text-left text-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-default disabled:opacity-45",
      )}
    >
      {Icon && (
        <Icon
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-[17px] shrink-0 text-warning-foreground"
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2.5">
        <span
          id={labelId}
          className="font-heading text-[15px] leading-[normal] font-bold"
        >
          {label}
        </span>
        {description && (
          <span
            id={descriptionId}
            className="font-sans text-[13px] leading-[normal] text-muted-foreground"
          >
            {description}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        data-slot="switch-row-track"
        className="relative h-7 w-[46px] flex-none rounded-full bg-seg transition-colors group-data-checked/switch:bg-warning-foreground motion-reduce:transition-none"
      >
        <Switch.Thumb
          data-slot="switch-row-knob"
          className="absolute top-[3px] left-[3px] size-[22px] rounded-full bg-muted-foreground shadow-thumb group-data-checked/switch:bg-card"
          render={(thumbProps) => (
            <m.span
              {...(thumbProps as HTMLMotionProps<"span">)}
              initial={false}
              animate={{ x: checked ? KNOB_TRAVEL_PX : 0 }}
              transition={knobTransition(reduce)}
            />
          )}
        />
      </span>
    </Switch.Root>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/filters/SwitchRow.test.tsx src/app/motionUsage.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts` · Expected: PASS. Se o `renderToString` escrever o `transform` em outro formato (por exemplo sem `translateX`), ajuste só a regex do teste "o HTML do servidor"; o comportamento (ligado já sai deslocado, desligado não) é o contrato.

- [ ] **Step 9: Guarda de contraste do `SwitchRow`**

No fim de `src/app/themeContrast.test.ts` acrescente (os helpers `THEMES`, `css`, `readToken`, `solid`, `contrast`, `TEXT_MIN` e `NON_TEXT_MIN` já existem no arquivo):
```ts
// ---------------------------------------------------------------- contraste: SwitchRow
/**
 * `SwitchRow` ("Só as paradas", Solicitações refeita, Task 6): o rótulo, a descrição e o ícone são texto
 * sobre a linha `accent` (4,5:1); o botão e o trilho ligado são componente de interface (3:1, WCAG
 * 1.4.11). O trilho desligado (`seg` sobre `accent`, 1,07 claro / 1,18 escuro) é decorativo: o estado
 * é carregado pelo botão desligado sobre a linha e sobre o trilho.
 */
const SWITCH_ROW_PAIRS: readonly (readonly [string, string, number, string])[] =
  [
    ["foreground", "accent", TEXT_MIN, "o rótulo sobre a linha"],
    ["muted-foreground", "accent", TEXT_MIN, "a descrição sobre a linha"],
    ["warning-foreground", "accent", TEXT_MIN, "o ícone sobre a linha"],
    [
      "muted-foreground",
      "accent",
      NON_TEXT_MIN,
      "o botão desligado sobre a linha",
    ],
    [
      "muted-foreground",
      "seg",
      NON_TEXT_MIN,
      "o botão desligado sobre o trilho desligado",
    ],
    [
      "warning-foreground",
      "accent",
      NON_TEXT_MIN,
      "o trilho ligado sobre a linha",
    ],
    [
      "card",
      "warning-foreground",
      NON_TEXT_MIN,
      "o botão ligado sobre o trilho ligado",
    ],
  ];

for (const [theme, selector] of THEMES) {
  describe(`contraste do SwitchRow — tema ${theme}`, () => {
    it.each(SWITCH_ROW_PAIRS)("%s sobre %s (≥%s): %s", (fg, bg, min) => {
      const ratio = contrast(
        solid(readToken(css, selector, fg), fg),
        solid(readToken(css, selector, bg), bg),
      );
      expect(
        ratio,
        `${fg} sobre ${bg}: ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(min);
    });
  });
}
```
Run: `bunx vitest run src/app/themeContrast.test.ts` · Expected: PASS (os tokens já existem; medidos: claro 13,95 / 4,84 / 6,86 / 4,84 / 4,54 / 6,86 / 8,47; escuro 5,10 / 6,99 / 6,02 / 8,25 nos pares equivalentes). Se algum par reprovar, corrija o token, nunca afrouxe o piso.

- [ ] **Step 10: Escrever `FilterSheet.wide.test.tsx` (falha primeiro)**

Crie `src/components/filters/FilterSheet.wide.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterSheet } from "./FilterSheet";

function renderSheet(
  props: Partial<React.ComponentProps<typeof FilterSheet>> = {},
) {
  const onOpenChange = vi.fn();
  const onClear = vi.fn();
  render(
    <FilterSheet
      open
      onOpenChange={onOpenChange}
      title="Filtros"
      ariaLabel="Filtros das solicitações"
      clearLabel="Limpar"
      clearDisabled={false}
      onClear={onClear}
      confirmLabel="Ver 12 solicitações"
      {...props}
    >
      <p>Conteúdo da seção</p>
    </FilterSheet>,
  );
  return { onOpenChange, onClear };
}

const popup = () =>
  screen.getByRole("dialog", { name: "Filtros das solicitações" });

describe("FilterSheet: a largura", () => {
  it("sem `width` é a pele de hoje (Passagens): 86% e nada de 640", () => {
    renderSheet();
    expect(popup()).toHaveClass("max-h-[86%]", "rounded-t-[32px]");
    expect(popup()).not.toHaveClass("md:max-w-[640px]");
    expect(popup()).not.toHaveClass("max-md:max-h-[88%]");
    expect(popup()).toHaveAttribute("data-width", "default");
  });

  it("width=\"default\" explícito é igual a omitir", () => {
    renderSheet({ width: "default" });
    expect(popup()).toHaveClass("max-h-[86%]");
    expect(popup()).not.toHaveClass("md:max-w-[640px]");
  });

  it("wide: largura total e 88% abaixo de 860; 640 centrado na janela e calc(100% - 48px) de md em diante", () => {
    renderSheet({ width: "wide" });
    expect(popup()).toHaveAttribute("data-width", "wide");
    expect(popup()).toHaveClass(
      "max-md:max-h-[88%]",
      "md:max-h-[calc(100%-48px)]",
      "md:max-w-[640px]",
      "md:mx-auto",
    );
    expect(popup()).not.toHaveClass("max-h-[86%]");
  });

  it("wide continua preso embaixo, com o raio de 32 em cima, a sombra do sheet e sem borda", () => {
    renderSheet({ width: "wide" });
    expect(popup()).toHaveAttribute("data-side", "bottom");
    expect(popup()).toHaveClass(
      "rounded-t-[32px]",
      "border-0",
      "bg-card",
      "shadow-sheet",
      "p-0",
      "gap-0",
    );
  });

  it("wide fechado não desenha nada", () => {
    renderSheet({ width: "wide", open: false });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Conteúdo da seção")).not.toBeInTheDocument();
  });
});

describe("FilterSheet wide: o comportamento é o mesmo", () => {
  it("título, corpo e rodapé", () => {
    renderSheet({ width: "wide" });
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo da seção")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 12 solicitações" }),
    ).toBeInTheDocument();
  });

  it("Esc, fechar e o botão de confirmação fecham", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSheet({ width: "wide" });

    await user.keyboard("{Escape}");
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);

    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    await user.click(
      screen.getByRole("button", { name: "Ver 12 solicitações" }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("'Limpar' chama onClear; sem filtro fica aria-disabled e não chama", async () => {
    const user = userEvent.setup();
    const { onClear } = renderSheet({ width: "wide" });
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("clearDisabled: aria-disabled, focável e sem chamar onClear", async () => {
    const user = userEvent.setup();
    const { onClear } = renderSheet({ width: "wide", clearDisabled: true });
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    await user.click(clear);
    expect(onClear).not.toHaveBeenCalled();
  });
});

describe("FilterSheet: confirmLabel aceita nós (SE-E23)", () => {
  it("um nó com marcação vira o nome do botão e continua só fechando", async () => {
    const user = userEvent.setup();
    const { onOpenChange, onClear } = renderSheet({
      width: "wide",
      confirmLabel: (
        <>
          <span>Ver </span>
          <strong>20</strong>
          <span> solicitações</span>
        </>
      ),
    });
    const confirm = screen.getByRole("button", { name: "Ver 20 solicitações" });
    expect(confirm.querySelector("strong")).toHaveTextContent("20");

    await user.click(confirm);

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onClear).not.toHaveBeenCalled();
  });

  it("dois rótulos por largura: os dois ficam no DOM (o CSS esconde um) e o botão é um só", () => {
    renderSheet({
      width: "wide",
      confirmLabel: (
        <>
          <span className="max-md:hidden">Ver 20 solicitações</span>
          <span className="md:hidden">Ver 12 solicitações</span>
        </>
      ),
    });
    const confirm = screen.getAllByRole("button").find((button) =>
      button.textContent?.includes("Ver 20"),
    );
    expect(confirm).toBeDefined();
    expect(confirm?.querySelector(".max-md\\:hidden")).toBeInTheDocument();
    expect(confirm?.querySelector(".md\\:hidden")).toBeInTheDocument();
  });
});
```

- [ ] **Step 11: Rodar e ver falhar** — Run: `bunx vitest run src/components/filters/FilterSheet.wide.test.tsx` · Expected: FAIL (`data-width` ausente / `max-md:max-h-[88%]` ausente; o tipo `width` ainda não existe).

- [ ] **Step 12: Implementar `width` e `confirmLabel: ReactNode` no `FilterSheet`**

Em `src/components/filters/FilterSheet.tsx`:

1) Troque o comentário e a assinatura (do `/** Casco ...` até o fim das props):
```tsx
/**
 * Casco da folha de filtros: `Sheet` do Base UI preso embaixo, alça, título, fechar, corpo que rola
 * (`children`: as seções) e rodapé fixo com "Limpar" e o botão de confirmação (`confirmLabel`, que só
 * fecha: os filtros já foram aplicados a cada escolha; aceita nós, para o "Ver N" ter um rótulo por
 * largura). `width="default"` é a folha do celular de Passagens (`max-height` 86%); `width="wide"` é a
 * das Solicitações: continua ancorada embaixo (entra pela base, com o mesmo `sheetMotion`) e de 860px
 * em diante fica centrada na janela, com 640 de largura e `max-height` de `calc(100% - 48px)`; abaixo de
 * 860, largura total e 88%. Não sabe de histórico nem de URL.
 */
export function FilterSheet({
  open,
  onOpenChange,
  title,
  ariaLabel,
  clearLabel,
  clearDisabled,
  onClear,
  confirmLabel,
  width = "default",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  ariaLabel?: string;
  clearLabel: string;
  clearDisabled: boolean;
  onClear: () => void;
  confirmLabel: ReactNode;
  width?: "default" | "wide";
  children: ReactNode;
}) {
```
2) No `<SheetContent ...>` troque o `className` e acrescente `data-width`:
```tsx
        aria-label={ariaLabel}
        data-width={width}
        className={cn(
          "gap-0 rounded-t-[32px] border-0 bg-card p-0 shadow-sheet data-[side=bottom]:border-t-0",
          width === "wide"
            ? "max-md:max-h-[88%] md:mx-auto md:max-h-[calc(100%-48px)] md:max-w-[640px]"
            : "max-h-[86%]",
        )}
```
(o resto do arquivo não muda; `cn` e `ReactNode` já estão importados).

- [ ] **Step 13: Rodar e ver passar** — Run: `bunx vitest run src/components/filters/FilterSheet.wide.test.tsx src/components/filters/FilterSheet.test.tsx src/components/filters/FilterSheet.footer.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx` · Expected: PASS (Passagens não muda).

- [ ] **Step 14: Escrever os testes da pílula do `FiltersButton` (falha primeiro)**

No fim de `src/components/filters/FiltersButton.test.tsx` acrescente:
```tsx
describe("FiltersButton variant=\"pill\"", () => {
  function renderPill(count: number, onClick = vi.fn()) {
    render(
      <TooltipProvider>
        <FiltersButton count={count} onClick={onClick} variant="pill" />
      </TooltipProvider>,
    );
    return onClick;
  }

  it("sem filtro: pílula de 44 em card, ícone de 16, texto 'Filtros' e nenhum contador", () => {
    renderPill(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    expect(button).toHaveClass(
      "h-11",
      "rounded-full",
      "gap-2",
      "pl-3.5",
      "pr-4",
      "bg-card",
      "text-foreground",
    );
    expect(button).not.toHaveClass("size-12", "bg-primary");
    expect(button).toHaveTextContent("Filtros");
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(button.querySelector("svg")).toHaveClass("size-4");
    expect(button.querySelector("[data-slot=filters-count]")).toBeNull();
  });

  it("com filtros: bg-primary e o contador de 20 dentro; o nome acessível traz a contagem", () => {
    renderPill(3);
    const button = screen.getByRole("button", { name: "Filtros (3 ativos)" });
    expect(button).toHaveClass("bg-primary", "text-primary-foreground");
    expect(button).not.toHaveClass("bg-card");
    const counter = button.querySelector("[data-slot=filters-count]");
    expect(counter).toHaveTextContent("3");
    expect(counter).toHaveAttribute("aria-hidden", "true");
    expect(counter).toHaveClass(
      "h-5",
      "min-w-5",
      "rounded-full",
      "bg-primary-foreground",
      "text-primary",
      "px-1.5",
    );
  });

  it("o singular e o número grande: 'Filtros (1 ativo)' e o contador cresce com o número", () => {
    renderPill(1);
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();
    cleanup();
    renderPill(120);
    expect(
      screen.getByRole("button", { name: "Filtros (120 ativos)" }),
    ).toHaveTextContent("120");
  });

  it("o clique e o teclado chamam onClick", async () => {
    const user = userEvent.setup();
    const onClick = renderPill(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    await user.click(button);
    button.focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("sem `variant` continua o círculo de 48 de Passagens", () => {
    render(
      <TooltipProvider>
        <FiltersButton count={2} onClick={vi.fn()} />
      </TooltipProvider>,
    );
    const button = screen.getByRole("button", { name: "Filtros (2 ativos)" });
    expect(button).toHaveClass("size-12", "rounded-full", "bg-card");
    expect(button.querySelector("[data-slot=filters-count]")).toBeNull();
  });
});
```
E no topo do arquivo troque o import do Testing Library por `import { cleanup, render, screen } from "@testing-library/react";`.

- [ ] **Step 15: Rodar e ver falhar** — Run: `bunx vitest run src/components/filters/FiltersButton.test.tsx` · Expected: FAIL (a pílula não existe: `h-11` ausente, `size-12` presente).

- [ ] **Step 16: Implementar `variant="pill"` no `FiltersButton`**

Substitua `src/components/filters/FiltersButton.tsx` inteiro por:
```tsx
"use client";

import { cn } from "cn";
import { SlidersHorizontal } from "lucide-react";

import { PressButton } from "@/components/motion/PressButton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PRESS_SCALE_ICON } from "@/lib/motion";
import { pluralize } from "@/lib/plural";

/**
 * Botão de filtros, com o selo de filtros ativos. `variant="circle"` (padrão) é o círculo de 48 do
 * celular: aperta a 0,94 (botão só de ícone) e tem tooltip. `variant="pill"` é a pílula do desktop
 * (Solicitações): 44 de altura, ícone de 16 e o texto "Filtros", padding `0 16 0 14`, gap 8; com filtros
 * fica em `primary` e leva o contador de 20 dentro, em cores invertidas; aperta a 0,97 e não tem tooltip
 * (o texto já a nomeia). Nas duas, o nome acessível é "Filtros" ou "Filtros (N ativos)". Nenhuma declara
 * `aria-haspopup`: com ele o `PressButton` não encolhe.
 */
export function FiltersButton({
  count,
  onClick,
  variant = "circle",
}: {
  count: number;
  onClick: () => void;
  variant?: "circle" | "pill";
}) {
  const label =
    count === 0
      ? "Filtros"
      : `Filtros (${pluralize(count, "ativo", "ativos")})`;

  if (variant === "pill") {
    return (
      <PressButton
        type="button"
        aria-label={label}
        onClick={onClick}
        data-variant="pill"
        className={cn(
          "inline-flex h-11 flex-none items-center gap-2 rounded-full pr-4 pl-3.5 font-heading text-[14px] leading-[normal] font-bold whitespace-nowrap outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
          count > 0
            ? "bg-primary text-primary-foreground"
            : "bg-card text-foreground hover:bg-accent",
        )}
      >
        <SlidersHorizontal
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-4"
        />
        Filtros
        {count > 0 && (
          <span
            aria-hidden="true"
            data-slot="filters-count"
            className="h-5 min-w-5 rounded-full bg-primary-foreground px-1.5 text-center font-sans text-[11px] leading-5 font-bold text-primary tabular-nums"
          >
            {count}
          </span>
        )}
      </PressButton>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <PressButton
            type="button"
            aria-label={label}
            onClick={onClick}
            pressScale={PRESS_SCALE_ICON}
            className="relative flex size-12 flex-none items-center justify-center rounded-full bg-card outline-none transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <SlidersHorizontal aria-hidden="true" className="size-5" />
            {count > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 font-sans text-[11px] font-bold text-primary-foreground ring-3 ring-background"
              >
                {count}
              </span>
            )}
          </PressButton>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
```
(o ramo do círculo é o código de hoje, sem mudar uma classe).

- [ ] **Step 17: Rodar e ver passar** — Run: `bunx vitest run src/components/filters/FiltersButton.test.tsx src/components/filters/pressFeedback.test.tsx src/components/passagens/HistoryFiltersMobile.test.tsx` · Expected: PASS.

- [ ] **Step 18: Documentos no mesmo commit**

1) `.context/library-docs.md`, na seção 2, antes da linha que começa com `- **\`table\` (Fase 4).**`, insira (Edit com `old_string` = `- **\`table\` (Fase 4).** A Tabela de` e `new_string` = o bloco + essa mesma linha):
```
- **`Switch` (Base UI) do `SwitchRow` (Solicitações refeita, Task 6).** Doc atual: `node_modules/@base-ui/react/docs/react/components/switch.md`. A linha inteira é o switch: `Switch.Root` com `nativeButton` e `render={<button type="button" />}` (o padrão é um `<span>`); o `<input>` escondido vem ao lado dele e não entra no layout. O estado fica nos atributos `data-checked`/`data-unchecked` do Root: a classe `group/switch` no Root e `group-data-checked/switch:` nos filhos pintam o trilho e o botão. Nome por `aria-labelledby` (o rótulo) e descrição por `aria-describedby`. O botão é o `Switch.Thumb` com `render` de um `m.span` (`initial={false}`, `animate={{ x }}`, `transition={knobTransition(reduce)}`): nada anima na carga nem na hidratação, e o CSS não toca em `transform` (um dono por propriedade). Controlado: `checked` + `onCheckedChange(checked)`; sem o pai trocar o valor, o switch não vira.
```
2) `.context/ui-tokens.md` §8: depois da linha `| \`chevronMotion(open, reduce)\` | ...` acrescente
```
| `knobTransition(reduce)` | a mola `knob`; reduzido: troca na hora (`duration: 0`) | botão do `SwitchRow` |
```
3) `.context/ui-registry.md`: (a) antes de `### FilterSheet` insira a entrada nova:
```
### SwitchRow

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/SwitchRow.tsx`
- **Propósito:** uma opção de liga/desliga em linha, nas folhas de filtro (hoje, "Só as paradas" de Solicitações).
- **Como funciona:** `"use client"`; `Switch.Root` do Base UI como `<button>` (`nativeButton`): `role="switch"`, `aria-checked` controlado, nome pelo rótulo (`aria-labelledby`) e descrição opcional (`aria-describedby`). Linha de 52 (`min-h-13`) em `accent`, raio 20, padding `0 14 0 16`, ícone opcional de 17 na tinta de aviso (`warning-foreground`), rótulo Satoshi 700 15; trilho 46×28 (`seg`; ligado, `warning-foreground`) e botão de 22 (`muted-foreground`; ligado, `card`) com `shadow-thumb`. O botão é um `m.span` com `initial={false}`: x = 0 ou 18 pela mola `MOTION_SPRING.knob` (`knobTransition`); movimento reduzido, na hora; na carga e na hidratação nada desliza. Desabilitado: .45, sem clique nem foco. O trilho desligado (1,07:1 sobre a linha no claro) não carrega o estado sozinho: o botão desligado (4,8:1 sobre a linha) e o `aria-checked` carregam, como no protótipo.
- **Usa:** `Switch` (Base UI), `m` (Motion), `knobTransition`, `usePrefersReducedMotion`, tokens `accent`, `seg`, `warning-foreground`, `muted-foreground`, `card`, `ring`, `shadow-thumb`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 6): componente novo (PF-E2, SE-E5).
```
(b) `Histórico` de `FilterSheet` e de `FiltersButton`: grave cada frase com a ferramenta Write num arquivo UTF-8 e aplique com `registry.mjs`:
- `.git/sdd/visual-solicitacoes/hist-task-6-filtersheet.txt`: `2026-12-01 — Solicitações refeita (Task 6): ganha width="wide" (ancorado embaixo e com o mesmo sheetMotion; de md em diante centrado na janela com 640 de largura e max-height calc(100% - 48px); abaixo de 860, largura total e 88%) e confirmLabel como ReactNode (o "Ver N" com um rótulo por largura); o padrão não muda e Passagens segue igual.`
- `.git/sdd/visual-solicitacoes/hist-task-6-filtersbutton.txt`: `2026-12-01 — Solicitações refeita (Task 6): ganha variant="pill" (pílula de 44 do desktop: ícone de 16 e o texto "Filtros", padding 0 16 0 14, gap 8; com filtros bg-primary e o contador de 20 dentro, em cores invertidas; aperta a 0,97, sem tooltip); o círculo de 48 é o padrão e não muda.`
Run:
```
node scripts/visual/registry.mjs FilterSheet historico "$(cat .git/sdd/visual-solicitacoes/hist-task-6-filtersheet.txt)"
node scripts/visual/registry.mjs FiltersButton historico "$(cat .git/sdd/visual-solicitacoes/hist-task-6-filtersbutton.txt)"
```
Expected: `ok: FilterSheet (historico)` e `ok: FiltersButton (historico)`. Depois, `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS.

- [ ] **Step 19: Verificação da tarefa**

Run, nesta ordem:
```
bun run format
bun run check-types
bun run lint
bunx vitest run src/lib/motion.test.ts src/components/filters src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFiltersMobile.test.tsx src/components/passagens/HistoryScope.test.tsx src/app/themeContrast.test.ts src/app/motionUsage.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts test/uiRegistryDoc.test.ts test/visual/docs.test.ts
```
Expected: tudo verde. `git status` só pode listar os arquivos da seção **Files** (o `bun run format` não pode tocar em outro). Registre no relatório: `FilterSheet` e `FiltersButton` são peças medidas no pixel; os pares de Passagens (filtros-aberto no celular) rodam de novo no passe de pixel (C4), a cargo do controlador.

- [ ] **Step 20: Commit**

Grave com Write `.git/sdd/visual-solicitacoes/msg-task-6.txt`:
```
feat(filters): SwitchRow, FilterSheet largo e a pílula de Filtros

SwitchRow: a linha "liga/desliga" dos filtros (Switch do Base UI como
botão, trilho 46x28, botão de 22 pela mola knob, reduzido na hora, sem
animar na carga). FilterSheet ganha width="wide" (centrado na janela em
640 de md em diante, 88% e largura total no celular) e confirmLabel
como ReactNode. FiltersButton ganha variant="pill" (44 de altura, com o
contador dentro). knobTransition em lib/motion. Passagens não muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
Run: `git add src/components/filters/SwitchRow.tsx src/components/filters/SwitchRow.test.tsx src/components/filters/FilterSheet.tsx src/components/filters/FilterSheet.wide.test.tsx src/components/filters/FiltersButton.tsx src/components/filters/FiltersButton.test.tsx src/lib/motion.ts src/lib/motion.test.ts src/app/themeContrast.test.ts .context/library-docs.md .context/ui-tokens.md .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-6.txt`

---

### Task 7: Dados: `createdById`, `sectorColor`, Tabela com 20, `FilterItem.sectorName`, destino por existência, `SEARCH_DEBOUNCE_MS`

**Spec:** §5, SE-E16, SE-E17, SE-E18 · **Redator:** R3 · **Depende de:** nenhuma (a ordem do plano a põe depois da 6; não há dependência de código)

**Files:**
- Modify: `src/features/requests/types.ts` (`RequestListItem` + `createdById`, `sectorColor`; `FilterItem` + `sectorName`)
- Modify: `src/features/requests/lists.ts` (`listColumns`, `OPERATION_PAGE_SIZE`, `resolvePage` com o tamanho)
- Modify: `src/features/requests/choices.ts` (`listFilterItems` com `sectorName`; `listFilterDestinations(db, selectedDestinationId)`)
- Modify: `src/features/requests/limits.ts` (`SEARCH_DEBOUNCE_MS`)
- Modify: `src/components/solicitacoes/RequestsScreen.tsx` (passa o destino escolhido)
- Modify (testes e fixtures): `src/features/requests/lists.test.ts`, `src/features/requests/choices.test.ts`, `src/features/requests/limits.test.ts`, `test/requestCards.ts`, `test/requestCards.test.ts`, `src/components/solicitacoes/RequestsScreen.test.tsx`, `src/components/solicitacoes/RequestTable.test.tsx`, `src/components/solicitacoes/RequestFiltersForm.test.tsx`, `src/features/dashboard/requests.parity.test.ts` (o espelho da tela chama `listFilterDestinations`)
- Modify: `.context/ui-registry.md` (`Histórico` do `RequestsScreen`)

**Interfaces:**
- Consumes: `OPERATION_PAGE_SIZE`, `resolvePage(total, requested, pageSize)` de `@/features/admin/pagination`; `SectorColor` de `@/features/sectors/colors`; `sector.color` (já no schema).
- Produces (contrato):
```ts
// types.ts
RequestListItem: + createdById: string; + sectorColor: SectorColor;
FilterItem = { id: string; name: string; unit: string; sectorName: string };
// choices.ts
listFilterDestinations(db: Db, selectedDestinationId: string | null): Promise<FilterDestination[]>;
// limits.ts
export const SEARCH_DEBOUNCE_MS = 300;
// lists.ts: listRequestTable devolve pageSize 20 (OPERATION_PAGE_SIZE) e resolvePage com 20
```

**Testes existentes que mudam** (`grep -rln "createdByName\|PAGE_SIZE\|listFilterDestinations\|unit:" src test`): `lists.test.ts` (importa `PAGE_SIZE`; o `toEqual` da linha completa; o teste "50 por página"), `choices.test.ts` (duas chamadas `listFilterDestinations(db)` e o `toEqual` do snapshot do item), `limits.test.ts` (o objeto completo), `RequestTable.test.tsx` (`pageSize: 50` no helper), `RequestsScreen.test.tsx` (o teste da Tabela com 51 linhas), `RequestFiltersForm.test.tsx` (`ITEMS` e o tipo do parâmetro viram `FilterItem` com `sectorName`; o arquivo some na Task 13), `test/requestCards.ts` e `test/requestCards.test.ts` (o construtor ganha os campos). Os demais testes que montam linhas passam pelo `requestListItem()` e não mudam.

- [ ] **Step 1: Escrever os testes que falham**

**1a. `src/features/requests/limits.test.ts`**: no objeto do primeiro `it`, acrescente `SEARCH_DEBOUNCE_MS: 300,` depois de `SEARCH_MAX_LENGTH: 80,` e acrescente ao fim do `describe`:
```ts
  it("o debounce da busca (300 ms) é menor que o das datas e curto o bastante para não atrasar a passagem", () => {
    expect(limits.SEARCH_DEBOUNCE_MS).toBe(300);
    expect(limits.SEARCH_DEBOUNCE_MS).toBeLessThan(DATE_DEBOUNCE_MS);
    expect(limits.SEARCH_DEBOUNCE_MS).toBeGreaterThan(0);
  });
```
e no topo troque o import por `import { DATE_DEBOUNCE_MS, MAX_QUANTITY } from "@/features/handovers/limits";`.

**1b. `test/requestCards.ts`**: acrescente `createdById: "00000000-0000-4000-8000-0000000000b1",` depois de `createdByName: "Ana Teste",` e `sectorColor: "lilac",` depois de `sectorName: "Setor Teste",` (o literal passa a casar o tipo; sem import novo, o `"lilac"` é inferido pelo retorno `RequestListItem`).
**`test/requestCards.test.ts`**: no `toMatchObject` do primeiro `it` acrescente `createdById: "00000000-0000-4000-8000-0000000000b1", sectorColor: "lilac",`; e no segundo `it` troque a segunda chamada por `requestListItem({ status: "delivered", itemCount: 3, sectorColor: "peach" })` com `expect(second).toMatchObject({ status: "delivered", itemCount: 3, sectorColor: "peach" });`.

**1c. `src/components/solicitacoes/RequestFiltersForm.test.tsx`**: no topo acrescente `import type { FilterItem } from "@/features/requests/types";` (depois do import de `requestFilters`), troque `ITEMS` por
```ts
const ITEMS: FilterItem[] = [
  {
    id: ITEM_REDE,
    name: "Rede de proteção",
    unit: "rede",
    sectorName: "Setor Teste",
  },
  { id: ITEM_CINTA, name: "Cinta", unit: "peça", sectorName: "Setor Teste" },
];
```
e `items: readonly { id: string; name: string; unit: string }[] = ITEMS,` por `items: readonly FilterItem[] = ITEMS,`.

**1d. `src/components/solicitacoes/RequestTable.test.tsx`**: acrescente `import { OPERATION_PAGE_SIZE } from "@/features/admin/pagination";` (junto ao `import type { Page }` do mesmo módulo: `import { OPERATION_PAGE_SIZE, type Page } from "@/features/admin/pagination";`) e troque `pageSize: 50,` por `pageSize: OPERATION_PAGE_SIZE,`.

**1e. `src/features/requests/lists.test.ts`**:
- Import: `import { PAGE_SIZE } from "@/features/admin/pagination";` vira `import { OPERATION_PAGE_SIZE } from "@/features/admin/pagination";`.
- No `toEqual` do teste "separa por status e preenche cada linha", acrescente `sectorColor: "lilac",` depois de `sectorName: "Almoxarifado Teste",` e `createdById: w.ana.id,` depois de `createdByName: "Ana Teste",`.
- `expect(page.pageSize).toBe(PAGE_SIZE);` vira `expect(page.pageSize).toBe(OPERATION_PAGE_SIZE);` e, no teste "vazio", `pageSize: PAGE_SIZE,` vira `pageSize: OPERATION_PAGE_SIZE,`.
- Troque o teste "50 por página, com a página clampada ao último valor" inteiro por:
```ts
  it("20 por página (OPERATION_PAGE_SIZE), com a página clampada ao último valor", async () => {
    for (let i = 0; i < OPERATION_PAGE_SIZE + 5; i++) {
      await seed({
        description: `Pedido ${i}`,
        createdAt: ago(HOUR + i * 1000),
        events: false,
      });
    }

    const first = await listRequestTable(
      db,
      w.operator,
      { sectorId: null, filters: filters({ page: 1 }) },
      NOW,
    );
    const beyond = await listRequestTable(
      db,
      w.operator,
      { sectorId: null, filters: filters({ page: 99 }) },
      NOW,
    );

    expect(OPERATION_PAGE_SIZE).toBe(20);
    expect(first.pageSize).toBe(20);
    expect(first.rows).toHaveLength(OPERATION_PAGE_SIZE);
    expect(first.total).toBe(OPERATION_PAGE_SIZE + 5);
    expect(first.pageCount).toBe(2);
    expect(beyond.page).toBe(2);
    expect(beyond.rows).toHaveLength(5);
  });

  it("o limite exato: 20 linhas cabem em uma página e a 21ª abre a segunda", async () => {
    for (let i = 0; i < OPERATION_PAGE_SIZE; i++) {
      await seed({
        description: `Pedido ${i}`,
        createdAt: ago(HOUR + i * 1000),
        events: false,
      });
    }
    const exact = await listRequestTable(
      db,
      w.operator,
      { sectorId: null, filters: filters({ page: 2 }) },
      NOW,
    );
    expect(exact.total).toBe(20);
    expect(exact.pageCount).toBe(1);
    expect(exact.page).toBe(1);
    expect(exact.rows).toHaveLength(20);

    await seed({
      description: "Pedido 20",
      createdAt: ago(HOUR + 20 * 1000),
      events: false,
    });
    const next = await listRequestTable(
      db,
      w.operator,
      { sectorId: null, filters: filters({ page: 2 }) },
      NOW,
    );
    expect(next.pageCount).toBe(2);
    expect(next.rows.map((row) => row.description)).toEqual(["Pedido 20"]);
  });

  it("a página 2 começa onde a 1 termina: sem repetir nem pular linha", async () => {
    for (let i = 0; i < 2 * OPERATION_PAGE_SIZE; i++) {
      await seed({
        description: `Pedido ${i}`,
        createdAt: ago(HOUR + i * 1000),
        events: false,
      });
    }
    const [first, second] = await Promise.all(
      [1, 2].map((page) =>
        listRequestTable(
          db,
          w.operator,
          { sectorId: null, filters: filters({ page }) },
          NOW,
        ),
      ),
    );
    expect(first?.rows[0]?.description).toBe("Pedido 0");
    expect(first?.rows.at(-1)?.description).toBe("Pedido 19");
    expect(second?.rows[0]?.description).toBe("Pedido 20");
    expect(second?.rows.at(-1)?.description).toBe("Pedido 39");
    expect(second?.pageCount).toBe(2);
  });
```
- Acrescente, no fim do `describe("getRequestGroups", ...)` ou como novo `describe` ao fim do arquivo:
```ts
describe("createdById e sectorColor (a linha mostra o avatar de quem criou e a bolinha do setor)", () => {
  it("o Quadro e a Tabela trazem quem criou (id) e a cor do setor de cada linha, com o admin em Todos", async () => {
    const peach = await insertSector(db, "Setor Pêssego", { color: "peach" });
    const diego = await insertUser(db, {
      role: "operator",
      sectorId: peach.id,
      name: "Diego Teste",
    });
    await seed({ description: "do lilás" });
    await insertRequest(db, {
      sectorId: peach.id,
      createdBy: diego.id,
      destinationOther: "Cais 2",
      description: "do pêssego",
      createdAt: ago(2 * HOUR),
    });

    const board = await groups({}, w.admin);
    const byText = Object.fromEntries(
      board.requested.rows.map((row) => [row.description, row]),
    );
    expect(byText["do lilás"]).toMatchObject({
      createdById: w.ana.id,
      sectorColor: "lilac",
    });
    expect(byText["do pêssego"]).toMatchObject({
      createdById: diego.id,
      sectorColor: "peach",
    });

    const table = await listRequestTable(
      db,
      w.admin,
      { sectorId: null, filters: filters({ view: "table" }) },
      NOW,
    );
    expect(
      table.rows.map((row) => [row.description, row.createdById, row.sectorColor]),
    ).toEqual([
      ["do lilás", w.ana.id, "lilac"],
      ["do pêssego", diego.id, "peach"],
    ]);
  });

  it("o operador só recebe o próprio setor, mesmo pedindo outro: nenhum createdById nem cor de fora", async () => {
    const pink = await insertSector(db, "Setor Rosa", { color: "pink" });
    const carla = await insertUser(db, {
      role: "operator",
      sectorId: pink.id,
      name: "Carla Teste",
    });
    await seed({ description: "do meu setor" });
    await insertRequest(db, {
      sectorId: pink.id,
      createdBy: carla.id,
      destinationOther: "Cais 9",
      description: "do setor alheio",
      createdAt: ago(HOUR),
    });

    const board = await groups({}, w.operator, pink.id);
    const table = await listRequestTable(
      db,
      w.operator,
      { sectorId: pink.id, filters: filters({ view: "table" }) },
      NOW,
    );

    for (const rows of [board.requested.rows, table.rows]) {
      expect(rows.map((row) => row.description)).toEqual(["do meu setor"]);
      expect(rows[0]).toMatchObject({
        createdById: w.ana.id,
        sectorColor: "lilac",
      });
    }
  });

  it("sem solicitações não há linha e nenhum campo novo quebra o vazio", async () => {
    const board = await groups();
    expect(board.requested.rows).toEqual([]);
    const table = await listRequestTable(
      db,
      w.operator,
      { sectorId: null, filters: filters({ view: "table" }) },
      NOW,
    );
    expect(table.rows).toEqual([]);
  });
});
```

**1f. `src/features/requests/choices.test.ts`**:
- Em "listFilterDestinations: todos, os ativos primeiro..." troque `listFilterDestinations(db)` por `listFilterDestinations(db, null)`; no teste "as duas listas têm teto" troque `expect(await listFilterDestinations(db)).toHaveLength(CHOICE_LIST_LIMIT);` por `expect(await listFilterDestinations(db, null)).toHaveLength(CHOICE_LIST_LIMIT);`.
- Depois do teste "as duas listas têm teto de CHOICE_LIST_LIMIT" (dentro do mesmo `describe("destinos")`) acrescente:
```ts
  it("listFilterDestinations: o destino escolhido além do teto entra no fim, sem duplicar nem inventar (P56)", async () => {
    for (let i = 0; i < CHOICE_LIST_LIMIT; i++) {
      await insertDestination(db, {
        name: `Destino ${String(i).padStart(4, "0")}`,
      });
    }
    // Inativo ordena depois de todos os ativos: fica além do teto.
    const antigo = await insertDestination(db, {
      name: "Zona Antiga",
      active: false,
    });
    const NIL = "00000000-0000-4000-8000-000000000000";

    const capped = await listFilterDestinations(db, null);
    expect(capped).toHaveLength(CHOICE_LIST_LIMIT);
    expect(capped.some((row) => row.id === antigo.id)).toBe(false);

    const selected = await listFilterDestinations(db, antigo.id);
    expect(selected).toHaveLength(CHOICE_LIST_LIMIT + 1);
    expect(selected.at(-1)).toEqual({
      id: antigo.id,
      name: "Zona Antiga",
      active: false,
    });

    const first = capped[0]?.id ?? "";
    expect(await listFilterDestinations(db, first)).toHaveLength(
      CHOICE_LIST_LIMIT,
    );
    expect(await listFilterDestinations(db, NIL)).toHaveLength(
      CHOICE_LIST_LIMIT,
    );
  }, 60_000);
```
- No `toEqual` do teste "nome e unidade vêm do snapshot...", troque o esperado por `[{ id: cinta.id, name: "Cinta nova", unit: "rolo", sectorName: "Almoxarifado Teste" }]` (formatado em várias linhas).
- No fim do arquivo, depois do teste "admin em todos os setores: uma lista só, ordenada por nome" e ainda dentro de `describe("listFilterItems")`, acrescente:
```ts
  it("cada item traz o nome do setor dele (sectorName), com o admin em Todos", async () => {
    const w = await world();
    const a = await insertItem(db, { sectorId: w.sector.id, name: "Zebra" });
    const b = await insertItem(db, { sectorId: w.other.id, name: "Abelha" });
    await ask(w, a.id, at(0));
    const foreign = await insertRequest(db, {
      sectorId: w.other.id,
      createdBy: w.bia.id,
      destinationOther: "Doca Alheia",
      createdAt: at(1),
    });
    await insertRequestItem(db, { requestId: foreign.id, itemId: b.id });

    const all = await listFilterItems(
      db,
      authzOf({ role: "admin" }),
      null,
      null,
    );

    expect(all).toEqual([
      { id: b.id, name: "Abelha", unit: "unidade", sectorName: "Outro Setor" },
      {
        id: a.id,
        name: "Zebra",
        unit: "unidade",
        sectorName: "Almoxarifado Teste",
      },
    ]);
  });

  it("o mesmo nome em dois setores sai duas vezes, cada um com o seu setor; o operador só vê o dele", async () => {
    const w = await world();
    const mine = await insertItem(db, { sectorId: w.sector.id, name: "Fita" });
    const theirs = await insertItem(db, { sectorId: w.other.id, name: "Fita" });
    await ask(w, mine.id, at(0));
    const foreign = await insertRequest(db, {
      sectorId: w.other.id,
      createdBy: w.bia.id,
      destinationOther: "Doca Alheia",
      createdAt: at(1),
    });
    await insertRequestItem(db, { requestId: foreign.id, itemId: theirs.id });

    const all = await listFilterItems(
      db,
      authzOf({ role: "admin" }),
      null,
      null,
    );
    expect(all.map((row) => row.name)).toEqual(["Fita", "Fita"]);
    expect(all.map((row) => row.sectorName).sort()).toEqual([
      "Almoxarifado Teste",
      "Outro Setor",
    ]);
    expect(new Set(all.map((row) => row.id)).size).toBe(2);

    const operator = authzOf({
      role: "operator",
      userId: w.ana.id,
      sectorId: w.sector.id,
    });
    const own = await listFilterItems(db, operator, null, null);
    expect(own).toEqual([
      {
        id: mine.id,
        name: "Fita",
        unit: "unidade",
        sectorName: "Almoxarifado Teste",
      },
    ]);
  });
```

**1g. `src/components/solicitacoes/RequestsScreen.test.tsx`**:
- Troque o teste da Tabela por (título, 45 linhas, 20 por página):
```tsx
  it("a Tabela não aplica a janela de 30 dias e pagina de 20 em 20", async () => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 45; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Antiga ${String(index).padStart(2, "0")}`,
        status: "delivered",
        createdAt: new Date(NOW.getTime() - (60 + index) * DAY),
        statusChangedAt: new Date(NOW.getTime() - (50 + index) * DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    expect(screen.getByText("45 solicitações")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(21);
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&pagina=2",
    );
    cleanup();

    await renderScreen({ visao: "tabela", pagina: "3" });
    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
  });
```
(mantenha o corpo do teste atual como base: se a asserção da linha de cabeçalho no `getAllByRole("row")` for diferente no arquivo, ajuste o número para "20 linhas + 1 de cabeçalho").
- Depois do teste "?destino=outro filtra só os destinos digitados" acrescente:
```tsx
  it("?destino= de um destino inativo além do teto de escolhas continua aplicado (P56)", async () => {
    const { sector, ana, doca } = await seed();
    for (let index = 0; index < CHOICE_LIST_LIMIT; index += 1) {
      await insertDestination(db, {
        name: `Destino ${String(index).padStart(3, "0")}`,
      });
    }
    // Inativo ordena depois dos 201 ativos: fica fora das 200 opções.
    const antigo = await insertDestination(db, {
      name: "Zona Antiga",
      active: false,
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: antigo.id,
      description: "Pede a zona antiga",
    });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Pede a doca",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", destino: antigo.id });

    expect(screen.getByText("Pede a zona antiga")).toBeInTheDocument();
    expect(screen.queryByText("Pede a doca")).toBeNull();
  }, 60_000);
```
(O teste "?criador= e ?destino= desconhecidos são ignorados", com `destino: NIL_ID`, continua valendo: um uuid que não existe cai em "todos".)

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/features/requests/limits.test.ts src/features/requests/lists.test.ts src/features/requests/choices.test.ts test/requestCards.test.ts src/components/solicitacoes/RequestsScreen.test.tsx` · Expected: FAIL: `SEARCH_DEBOUNCE_MS` indefinido; `createdById`/`sectorColor`/`sectorName` ausentes nos `toEqual`; `pageSize` 50 em vez de 20; `listFilterDestinations` ignora o 2º argumento (o destino inativo some e a Tabela mostra "Página 1 de 1"). Os erros de tipo só aparecem no `check-types` (o Vitest não checa tipos).

- [ ] **Step 3: Implementar**

**3a. `src/features/requests/types.ts`**: acrescente o import `import type { SectorColor } from "@/features/sectors/colors";` (depois do de `requestStatuses`), troque a linha do `FilterItem` e os campos de `RequestListItem`:
```ts
// Item do filtro de itens (nome e unidade do snapshot mais recente) e o setor dele: em "Todos os setores"
// o mesmo nome em setores diferentes se distingue pelo setor.
export type FilterItem = {
  id: string;
  name: string;
  unit: string;
  sectorName: string;
};
```
```ts
export type RequestListItem = {
  id: string;
  sectorId: string;
  sectorName: string;
  sectorColor: SectorColor; // a bolinha do setor na Tabela e o chip no Quadro em "Todos"
  description: string;
  destinationName: string; // destination.name ou o texto do "Outro"
  destinationIsOther: boolean;
  status: RequestStatus;
  createdById: string; // a semente do avatar (avatarUrl) de quem criou
  createdByName: string;
  createdAt: Date;
  statusChangedAt: Date;
  daysInStatus: number;
  stale: boolean;
  itemCount: number;
  commentCount: number; // sem os apagados
};
```

**3b. `src/features/requests/limits.ts`**: depois de `SEARCH_MAX_LENGTH`:
```ts
export const SEARCH_DEBOUNCE_MS = 300; // pausa antes de a busca digitada virar navegação (router.replace)
```

**3c. `src/features/requests/lists.ts`**:
- Import: `import { OPERATION_PAGE_SIZE, type Page, resolvePage } from "@/features/admin/pagination";` (troca `PAGE_SIZE`).
- Em `listColumns`, acrescente depois de `sectorName: sector.name,` a linha `sectorColor: sector.color,` e depois de `status: request.status,` a linha `createdById: request.createdBy,`.
- Em `listRequestTable`: o comentário vira `// novo para o mais antigo, OPERATION_PAGE_SIZE (20) por página.`; a linha do `resolvePage` vira
```ts
  const { page, pageCount, offset } = resolvePage(
    total,
    input.filters.page,
    OPERATION_PAGE_SIZE,
  );
```
`.limit(PAGE_SIZE)` vira `.limit(OPERATION_PAGE_SIZE)` e o `return` vira `return { rows, total, page, pageCount, pageSize: OPERATION_PAGE_SIZE };`. (O `resolvePage` sem o terceiro argumento usaria 50 e a página 2 nunca existiria: é o erro que o teste "20 por página" pega.)

**3d. `src/features/requests/choices.ts`**:
- Import: `import { sector } from "@/db/schema/sectors";` (depois do de `catalog`).
- Troque `listFilterDestinations` por:
```ts
// Destinos para FILTRAR: todos (solicitações antigas usam os inativos), até CHOICE_LIST_LIMIT. O destino
// escolhido na URL entra no fim quando existe e ficou além do teto, como o item: o teto vale só para as
// opções, nunca para validar o filtro aplicado (P56). Destinos são globais: não há escopo de setor.
export async function listFilterDestinations(
  db: Db,
  selectedDestinationId: string | null,
): Promise<FilterDestination[]> {
  const rows = await db
    .select({
      id: destination.id,
      name: destination.name,
      active: destination.active,
    })
    .from(destination)
    .orderBy(
      desc(destination.active),
      sql`lower(${destination.name})`,
      asc(destination.id),
    )
    .limit(CHOICE_LIST_LIMIT);
  if (
    selectedDestinationId === null ||
    rows.some((row) => row.id === selectedDestinationId)
  ) {
    return rows;
  }

  const [selected] = await db
    .select({
      id: destination.id,
      name: destination.name,
      active: destination.active,
    })
    .from(destination)
    .where(eq(destination.id, selectedDestinationId))
    .limit(1);
  return selected ? [...rows, selected] : rows;
}
```
- Em `listFilterItems`: o comentário ganha "e o nome do setor do item"; a subconsulta `latest` vira
```ts
  const latest = db
    .selectDistinctOn([requestItem.itemId], {
      id: requestItem.itemId,
      name: requestItem.itemNameSnapshot,
      unit: requestItem.itemUnitSnapshot,
      sectorName: sector.name,
    })
    .from(requestItem)
    .innerJoin(request, eq(request.id, requestItem.requestId))
    .innerJoin(item, eq(item.id, requestItem.itemId))
    .innerJoin(sector, eq(sector.id, item.sectorId))
    .where(requestScopeSql(actor, sectorId))
    .orderBy(asc(requestItem.itemId), desc(request.createdAt), desc(request.id))
    .as("latest_items");
```
e os dois `select` de fora ganham o campo: `.select({ id: latest.id, name: latest.name, unit: latest.unit, sectorName: latest.sectorName })` (no `rows` e no `selected`). `item` já é importado de `@/db/schema/catalog`. (`requestScopeSql` usa uma subconsulta `exists (select 1 from "sector" ...)` com a tabela por extenso: o `sector` da consulta externa não conflita, como já é em `lists.ts`.)

**3e. `src/components/solicitacoes/RequestsScreen.tsx`**: troque o bloco do `Promise.all` por
```ts
  // O destino da URL (uuid) vai à consulta das escolhas: se existe e ficou além do teto de 200, entra no
  // fim da lista e continua valendo (P56). "Outro" é opção fixa, não é uuid.
  const selectedDestinationId =
    parsed.destination === null || parsed.destination === DESTINATION_OTHER
      ? null
      : parsed.destination;
  const [creators, destinations, items] = await Promise.all([
    listRequestCreators(db, actor, sectorId),
    listFilterDestinations(db, selectedDestinationId),
    listFilterItems(db, actor, sectorId, parsed.itemId),
  ]);
```
(o bloco `const filters: RequestFilters = {...}` seguinte não muda: a validação por existência continua `destinations.some(...)`.)

**3f. `src/features/requests/choices.ts`: o contrato das escolhas em JSDoc (a parte da P50 que cabe aqui, item 3).** Três Edits de comentário, sem mudar código (cada `old_string` aparece uma vez):

`old_string`:
```ts
// (`row_number() over (partition by sector_id …)`).
export async function listRequestStockItems(
```
`new_string`:
```ts
// (`row_number() over (partition by sector_id …)`).
// Contrato (P50): `sectorIds` entra cru, sem checar permissão nem se o setor está ativo; quem chama passa só ids de
// setores ativos e do escopo da pessoa (hoje `RequestsScreen` e `NewHandover`).
export async function listRequestStockItems(
```
`old_string`:
```ts
// mais recente desc, id). Setor sem histórico não entra no mapa.
export async function mostUsedDestinations(
```
`new_string`:
```ts
// mais recente desc, id). Setor sem histórico não entra no mapa.
// Contrato (P50): `sectorIds` entra cru, como em `listRequestStockItems`.
export async function mostUsedDestinations(
```
`old_string`:
```ts
// primeiro ativo; sem ativos, null = "Outro"). Ids vazios: só os destinos.
export async function getRequestFormChoices(
```
`new_string`:
```ts
// primeiro ativo; sem ativos, null = "Outro"). Ids vazios: só os destinos.
// Contrato (P50): `sectorIds` entra cru, como em `listRequestStockItems`: o chamador filtra pelos setores ativos e
// do escopo da pessoa antes.
export async function getRequestFormChoices(
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/features/requests/limits.test.ts src/features/requests/lists.test.ts src/features/requests/choices.test.ts test/requestCards.test.ts src/components/solicitacoes/RequestsScreen.test.tsx src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestFiltersForm.test.tsx` · Expected: PASS (o de `RequestsScreen` com o destino além do teto e o de `choices` levam até 60 s cada).

- [ ] **Step 5: Quem mais lê o que mudou**

Primeiro, o espelho da tela no teste de paridade do dashboard (`src/features/dashboard/requests.parity.test.ts`, função `screenFilters`) chama `listFilterDestinations(db)` com um argumento e quebra o `check-types`. Troque, com Edit, a linha
```ts
  const destinations = await listFilterDestinations(db);
```
por
```ts
  const destinations = await listFilterDestinations(
    db,
    parsed.destination === "outro" ? null : parsed.destination,
  );
```
(é o que o `RequestsScreen` faz depois desta tarefa). Depois:

Run: `grep -rln "listFilterDestinations\|listFilterItems\|RequestListItem\|requestListItem\|FilterItem\|listRequestTable" src test e2e scripts` e rode os testes dos arquivos que aparecerem e ainda não rodaram, no mínimo:
`bunx vitest run src/features/dashboard/requests.parity.test.ts src/features/requests/boardMove.test.ts src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/MoveStatusButton.test.tsx` · Expected: PASS.
Procure também por 50 por página: `grep -rn "pagina=2\|Página 1 de" e2e` (o E2E não percorre a Tabela; a Task 20 cuida dos cenários novos).

- [ ] **Step 6: Registro do `RequestsScreen`**

Grave com Write `.git/sdd/visual-solicitacoes/hist-task-7-requestsscreen.txt`:
`2026-12-01 — Solicitações refeita (Task 7): as escolhas de destino recebem o destino da URL (listFilterDestinations(db, selectedDestinationId)): um destino além do teto de 200 continua aplicado e entra no fim das opções (P56); a Tabela passa a 20 por página (OPERATION_PAGE_SIZE); as linhas ganham createdById e sectorColor e os itens do filtro, o sectorName (o desenho vem nas tarefas do Quadro, da Lista e da Tabela).`
Run: `node scripts/visual/registry.mjs RequestsScreen historico "$(cat .git/sdd/visual-solicitacoes/hist-task-7-requestsscreen.txt)"` · Expected: `ok: RequestsScreen (historico)`.

- [ ] **Step 7: Verificação da tarefa**

Run, nesta ordem: `bun run format`, `bun run check-types`, `bun run lint`, e os testes do Step 4 e do Step 5, mais `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts`. Expected: verde; `git status` só lista os arquivos da seção **Files**. O `check-types` é o que prova que todo `RequestListItem` e todo `FilterItem` montado à mão ganhou os campos (se sobrar um, a correção é o campo, nunca um `?`).

- [ ] **Step 8: Commit**

Grave com Write `.git/sdd/visual-solicitacoes/msg-task-7.txt`:
```
feat(solicitacoes): dados da tela refeita (quem criou, cor do setor, 20 por página)

RequestListItem ganha createdById e sectorColor (os join com user e
sector já existiam); a Tabela pagina de 20 em 20 (OPERATION_PAGE_SIZE,
inclusive no resolvePage); FilterItem ganha sectorName; o destino da URL
é validado por existência e entra nas opções além do teto de 200 (P56);
SEARCH_DEBOUNCE_MS = 300. Sem migração, sem mudança de regra.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
Run: `git add src/features/requests/types.ts src/features/requests/lists.ts src/features/requests/choices.ts src/features/requests/limits.ts src/features/requests/lists.test.ts src/features/requests/choices.test.ts src/features/requests/limits.test.ts test/requestCards.ts test/requestCards.test.ts src/components/solicitacoes/RequestsScreen.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestFiltersForm.test.tsx src/features/dashboard/requests.parity.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-7.txt`

---

### Task 8: Funções puras: opções do filtro, pílulas ativas, resumo da Cancelada e o `applyMove` no fim da coluna aberta

**Spec:** §5, §6.2, §9, SE-E9, SE-E18, SD-D1 · **Redator:** R4 · **Depende de:** T7

**Files:**
- Create: `src/features/requests/filterOptions.ts`
- Create: `src/features/requests/filterOptions.test.ts`
- Create: `src/features/requests/activeFilters.ts`
- Create: `src/features/requests/activeFilters.test.ts`
- Modify: `src/features/requests/text.ts` (acrescenta `cancelledSummary`)
- Modify: `src/features/requests/text.test.ts` (o import e um `describe` novo)
- Modify: `src/features/requests/boardMove.ts` (SD-D1: a coluna aberta truncada também recebe o cartão, no fim)
- Modify: `src/features/requests/boardMove.test.ts` (o teste "truncada" inverte; casos novos)
- Test: os quatro arquivos acima

**Interfaces:**
- Consumes: `FilterDestination`, `FilterItem` (com `sectorName`, Task 7) e `PersonChoice` de `./types`; `RequestFilters`,
  `RequestPeriod`, `RequestStatusFilter`, `RequestDateRange`, `defaultRequestFilters`, `buildRequestsHref`, `resetPaging` de
  `./requestFilters`; `DESTINATION_OTHER`, `CLOSED_WINDOW_DAYS` de `./limits`; `REQUEST_STATUS_LABEL` de `./status`;
  `FilterOption` de `@/components/filters/types`; `formatDateBR`, `isIsoDate` de `@/features/handovers/saoPaulo`; `pluralize`
  de `@/lib/plural`.
- Produces (nomes exatos do contrato):
  - `filterOptions.ts`: `FilterOption` (reexport), `ALL_VALUE`, `STATUS_OPTIONS`, `PeriodOption`, `PERIOD_OPTIONS`,
    `DELIVERY_OPTIONS`, `RequestFilterChoices`, `destinationOptions`, `creatorOptions`, `itemOptions(items, allSectors)`.
  - `activeFilters.ts`: `ActiveFilterKey`, `ActiveFilter`, `activeRequestFilters(filters, choices)`,
    `activeRequestFilterCount(filters)`.
  - `text.ts`: `cancelledSummary(total, closedWindow)`.
  - `boardMove.ts`: `applyMove` com o comportamento novo (mesma assinatura).

Nenhum componente visual muda: não há entrada no `ui-registry.md`. São dois commits: o `feat` (Steps 1 a 13) e o `fix` do SD-D1
(Steps 14 a 19), porque o SD-D1 muda comportamento de uma função que já existe.

- [ ] **Step 1: Escrever o teste de `filterOptions` (falha)**

Write `src/features/requests/filterOptions.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  ALL_VALUE,
  creatorOptions,
  DELIVERY_OPTIONS,
  destinationOptions,
  itemOptions,
  PERIOD_OPTIONS,
  STATUS_OPTIONS,
} from "./filterOptions";
import { DESTINATION_OTHER } from "./limits";

const DEST_A = "11111111-1111-4111-8111-111111111111";
const DEST_B = "22222222-2222-4222-8222-222222222222";
const ITEM_ULD = "44444444-4444-4444-8444-444444444444";
const ITEM_CARGA = "55555555-5555-4555-8555-555555555555";
const ITEM_STRETCH = "66666666-6666-4666-8666-666666666666";

describe("STATUS_OPTIONS", () => {
  it("'Todos os status' primeiro, depois Abertas, Não canceladas e os quatro status, na ordem do formulário de hoje", () => {
    expect(STATUS_OPTIONS).toEqual([
      { value: "all", label: "Todos os status" },
      { value: "open", label: "Abertas" },
      { value: "not_cancelled", label: "Não canceladas" },
      { value: "requested", label: "Solicitada" },
      { value: "in_transit", label: "Em separação / Trânsito" },
      { value: "delivered", label: "Entregue" },
      { value: "cancelled", label: "Cancelada" },
    ]);
  });

  it("o valor 'all' é o ALL_VALUE (o que a URL não carrega)", () => {
    expect(STATUS_OPTIONS[0]?.value).toBe(ALL_VALUE);
  });
});

describe("PERIOD_OPTIONS e DELIVERY_OPTIONS", () => {
  it("Período: Todo o período, 7, 30 e Intervalo, cada um com o rótulo curto do segmented", () => {
    expect(PERIOD_OPTIONS).toEqual([
      { value: "all", label: "Todo o período", short: "Todo" },
      { value: "7", label: "Últimos 7 dias", short: "7 dias" },
      { value: "30", label: "Últimos 30 dias", short: "30 dias" },
      { value: "range", label: "Intervalo", short: "Intervalo" },
    ]);
  });

  it("Entregue em: só o primeiro muda (Qualquer data / Qualquer)", () => {
    expect(DELIVERY_OPTIONS).toEqual([
      { value: "all", label: "Qualquer data", short: "Qualquer" },
      { value: "7", label: "Últimos 7 dias", short: "7 dias" },
      { value: "30", label: "Últimos 30 dias", short: "30 dias" },
      { value: "range", label: "Intervalo", short: "Intervalo" },
    ]);
  });

  it("as duas listas têm quatro partes iguais (o segmented do sheet)", () => {
    expect(PERIOD_OPTIONS).toHaveLength(4);
    expect(DELIVERY_OPTIONS).toHaveLength(4);
  });
});

describe("destinationOptions", () => {
  it("'Todos os destinos' primeiro, os nomes na ordem recebida e 'Outro' por último", () => {
    const options = destinationOptions([
      { id: DEST_A, name: "Doca Norte", active: true },
    ]);
    expect(options).toEqual([
      { value: ALL_VALUE, label: "Todos os destinos" },
      { value: DEST_A, label: "Doca Norte" },
      { value: DESTINATION_OTHER, label: "Outro" },
    ]);
  });

  it("destino inativo ganha ' (inativo)'", () => {
    const options = destinationOptions([
      { id: DEST_A, name: "Doca Norte", active: true },
      { id: DEST_B, name: "Box 7", active: false },
    ]);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os destinos",
      "Doca Norte",
      "Box 7 (inativo)",
      "Outro",
    ]);
  });

  it("sem destinos devolve só 'Todos os destinos' e 'Outro'", () => {
    expect(destinationOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todos os destinos" },
      { value: DESTINATION_OTHER, label: "Outro" },
    ]);
  });
});

describe("creatorOptions", () => {
  it("'Todas as pessoas' primeiro e os nomes, com o id como valor", () => {
    expect(
      creatorOptions([
        { id: "user-ana", name: "Ana Teste" },
        { id: "user-bruno", name: "Bruno Teste" },
      ]),
    ).toEqual([
      { value: ALL_VALUE, label: "Todas as pessoas" },
      { value: "user-ana", label: "Ana Teste" },
      { value: "user-bruno", label: "Bruno Teste" },
    ]);
  });

  it("sem pessoas devolve só 'Todas as pessoas'", () => {
    expect(creatorOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todas as pessoas" },
    ]);
  });
});

describe("itemOptions", () => {
  const uld = {
    id: ITEM_ULD,
    name: "Rede de proteção",
    unit: "unidade",
    sectorName: "ULD",
  };
  const carga = {
    id: ITEM_CARGA,
    name: "Rede de proteção",
    unit: "unidade",
    sectorName: "Carga",
  };
  const stretch = {
    id: ITEM_STRETCH,
    name: "Stretch",
    unit: "rolo",
    sectorName: "ULD",
  };

  it("'Todos os itens' primeiro e 'Nome (unidade)' nos demais, sem o setor quando é um setor só", () => {
    expect(itemOptions([uld, stretch], false)).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
      { value: ITEM_ULD, label: "Rede de proteção (unidade)" },
      { value: ITEM_STRETCH, label: "Stretch (rolo)" },
    ]);
  });

  it("em 'Todos os setores', só o nome repetido ganha ' · {setor}' (o de cada setor)", () => {
    const options = itemOptions([uld, carga, stretch], true);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os itens",
      "Rede de proteção (unidade) · ULD",
      "Rede de proteção (unidade) · Carga",
      "Stretch (rolo)",
    ]);
  });

  it("em 'Todos os setores' sem nome repetido, ninguém ganha o setor", () => {
    const options = itemOptions([uld, stretch], true);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os itens",
      "Rede de proteção (unidade)",
      "Stretch (rolo)",
    ]);
  });

  it("num setor só (allSectors falso) o nome repetido não ganha o setor", () => {
    const options = itemOptions([uld, carga], false);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os itens",
      "Rede de proteção (unidade)",
      "Rede de proteção (unidade)",
    ]);
  });

  it("o valor é sempre o id do item", () => {
    expect(itemOptions([uld, carga], true).map((option) => option.value)).toEqual(
      [ALL_VALUE, ITEM_ULD, ITEM_CARGA],
    );
  });

  it("sem itens devolve só 'Todos os itens' (nos dois modos)", () => {
    expect(itemOptions([], false)).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
    ]);
    expect(itemOptions([], true)).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
    ]);
  });

  it("não muta a entrada", () => {
    const items = [uld, carga];
    const before = structuredClone(items);
    itemOptions(items, true);
    expect(items).toEqual(before);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/features/requests/filterOptions.test.ts`
Expected: FAIL com "Failed to resolve import "./filterOptions"" (o arquivo ainda não existe).

- [ ] **Step 3: Implementar `filterOptions.ts`**

Write `src/features/requests/filterOptions.ts`:

```ts
import type { FilterOption } from "@/components/filters/types";

import { DESTINATION_OTHER } from "./limits";
import type { RequestPeriod, RequestStatusFilter } from "./requestFilters";
import { REQUEST_STATUS_LABEL } from "./status";
import type { FilterDestination, FilterItem, PersonChoice } from "./types";

// Opções do sheet de filtros e das pílulas de /solicitacoes. Puro, no molde do
// `historyOptions.ts` de Passagens: o sheet monta os controles daqui e o
// `activeFilters.ts` lê o rótulo da MESMA lista, então a pílula nunca diz uma
// coisa e o sheet outra.
export type { FilterOption };

/** Valor de "Todos os destinos", "Todas as pessoas" e "Todos os itens": o que a URL não carrega. */
export const ALL_VALUE = "all";

/** Os sete valores do filtro de status, na ordem do sheet ("Todos os status" primeiro). */
export const STATUS_OPTIONS: readonly {
  value: RequestStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos os status" },
  { value: "open", label: "Abertas" },
  { value: "not_cancelled", label: "Não canceladas" },
  { value: "requested", label: REQUEST_STATUS_LABEL.requested },
  { value: "in_transit", label: REQUEST_STATUS_LABEL.in_transit },
  { value: "delivered", label: REQUEST_STATUS_LABEL.delivered },
  { value: "cancelled", label: REQUEST_STATUS_LABEL.cancelled },
];

/** `label` é o texto da pílula e da lista; `short` cabe numa das quatro partes do segmented. */
export type PeriodOption = {
  value: RequestPeriod;
  label: string;
  short: string;
};

/** Período de criação. */
export const PERIOD_OPTIONS: readonly PeriodOption[] = [
  { value: "all", label: "Todo o período", short: "Todo" },
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/** Período da primeira entrega ("Entregue em"). */
export const DELIVERY_OPTIONS: readonly PeriodOption[] = [
  { value: "all", label: "Qualquer data", short: "Qualquer" },
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/**
 * Tudo que o sheet e as pílulas precisam saber além dos filtros. `allSectors`
 * é "Todos os setores" (o administrador sem setor escolhido): só nele o item de
 * mesmo nome em setores diferentes precisa do setor no rótulo.
 */
export type RequestFilterChoices = {
  destinations: readonly FilterDestination[];
  creators: readonly PersonChoice[];
  items: readonly FilterItem[];
  allSectors: boolean;
};

/** "Todos os destinos", os nomes (o inativo leva " (inativo)") e "Outro" por último. */
export function destinationOptions(
  destinations: readonly FilterDestination[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todos os destinos" },
    ...destinations.map((entry) => ({
      value: entry.id,
      label: entry.active ? entry.name : `${entry.name} (inativo)`,
    })),
    { value: DESTINATION_OTHER, label: "Outro" },
  ];
}

/** "Todas as pessoas" primeiro e os nomes (nunca o id: ui-rules §2.5). */
export function creatorOptions(
  creators: readonly PersonChoice[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todas as pessoas" },
    ...creators.map((person) => ({ value: person.id, label: person.name })),
  ];
}

/**
 * "Todos os itens" primeiro; "Nome (unidade)" nos demais. Com `allSectors` e o
 * mesmo nome em mais de um item, "Nome (unidade) · Setor" (o setor do próprio
 * item); sem repetição, ou num setor só, o setor não aparece.
 */
export function itemOptions(
  items: readonly FilterItem[],
  allSectors: boolean,
): FilterOption[] {
  const perName = new Map<string, number>();
  for (const entry of items) {
    perName.set(entry.name, (perName.get(entry.name) ?? 0) + 1);
  }
  return [
    { value: ALL_VALUE, label: "Todos os itens" },
    ...items.map((entry) => {
      const label = `${entry.name} (${entry.unit})`;
      const repeated = allSectors && (perName.get(entry.name) ?? 0) > 1;
      return {
        value: entry.id,
        label: repeated ? `${label} · ${entry.sectorName}` : label,
      };
    }),
  ];
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/features/requests/filterOptions.test.ts`
Expected: PASS (todos os casos).

- [ ] **Step 5: Escrever o teste de `activeFilters` (falha)**

Write `src/features/requests/activeFilters.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  activeRequestFilterCount,
  activeRequestFilters,
} from "./activeFilters";
import type { RequestFilterChoices } from "./filterOptions";
import { DESTINATION_OTHER } from "./limits";
import {
  buildRequestsHref,
  defaultRequestFilters,
  type RequestFilters,
  resetPaging,
} from "./requestFilters";

const DEST_ACTIVE = "11111111-1111-4111-8111-111111111111";
const DEST_INACTIVE = "22222222-2222-4222-8222-222222222222";
const ITEM_ULD = "44444444-4444-4444-8444-444444444444";
const ITEM_CARGA = "55555555-5555-4555-8555-555555555555";
const ITEM_STRETCH = "66666666-6666-4666-8666-666666666666";
const MISSING = "99999999-9999-4999-8999-999999999999";

const choices: RequestFilterChoices = {
  destinations: [
    { id: DEST_ACTIVE, name: "Doca Norte", active: true },
    { id: DEST_INACTIVE, name: "Box 7", active: false },
  ],
  creators: [
    { id: "user-ana", name: "Ana Teste" },
    { id: "user-bruno", name: "Bruno Teste" },
  ],
  items: [
    {
      id: ITEM_ULD,
      name: "Rede de proteção",
      unit: "unidade",
      sectorName: "ULD",
    },
    {
      id: ITEM_CARGA,
      name: "Rede de proteção",
      unit: "unidade",
      sectorName: "Carga",
    },
    { id: ITEM_STRETCH, name: "Stretch", unit: "rolo", sectorName: "ULD" },
  ],
  allSectors: false,
};

function filtersWith(patch: Partial<RequestFilters>): RequestFilters {
  return { ...defaultRequestFilters(), ...patch };
}

// Um filtro de cada tipo, todos ligados.
const EVERYTHING = filtersWith({
  status: "delivered",
  stale: true,
  destination: DEST_ACTIVE,
  period: "7",
  from: "2026-11-21",
  to: "2026-11-27",
  delivery: { period: "30", from: "2026-10-29", to: "2026-11-27" },
  creatorId: "user-ana",
  itemId: ITEM_STRETCH,
});

describe("activeRequestFilters", () => {
  it("sem nenhum filtro: nenhuma pílula", () => {
    expect(activeRequestFilters(defaultRequestFilters(), choices)).toEqual([]);
  });

  it("a visão, a página e os limites não são filtros", () => {
    const filters = filtersWith({
      view: "table",
      page: 4,
      limits: {
        requested: 40,
        in_transit: 20,
        delivered: 60,
        cancelled: 20,
      },
    });
    expect(activeRequestFilters(filters, choices)).toEqual([]);
    expect(activeRequestFilterCount(filters)).toBe(0);
  });

  it("a busca nunca vira pílula nem entra na contagem (SO-D2)", () => {
    const filters = filtersWith({ search: "rede de proteção" });
    expect(activeRequestFilters(filters, choices)).toEqual([]);
    expect(activeRequestFilterCount(filters)).toBe(0);
  });

  it("todos os filtros ligados: sete pílulas na ordem das pílulas do protótipo", () => {
    const pills = activeRequestFilters(EVERYTHING, choices);
    expect(pills.map((pill) => pill.key)).toEqual([
      "status",
      "stale",
      "destination",
      "period",
      "delivery",
      "creator",
      "item",
    ]);
    expect(pills.map((pill) => pill.label)).toEqual([
      "Status",
      "Paradas",
      "Destino",
      "Período",
      "Entregue em",
      "Quem criou",
      "Item",
    ]);
    expect(pills.map((pill) => pill.value)).toEqual([
      "Entregue",
      "Só as paradas",
      "Doca Norte",
      "Últimos 7 dias",
      "Últimos 30 dias",
      "Ana Teste",
      "Stretch (rolo)",
    ]);
    expect(activeRequestFilterCount(EVERYTHING)).toBe(7);
    expect(pills).toHaveLength(activeRequestFilterCount(EVERYTHING));
  });

  it.each([
    ["open", "Abertas"],
    ["not_cancelled", "Não canceladas"],
    ["requested", "Solicitada"],
    ["in_transit", "Em separação / Trânsito"],
    ["delivered", "Entregue"],
    ["cancelled", "Cancelada"],
  ] as const)("status %s vira a pílula '%s'", (status, value) => {
    const [pill] = activeRequestFilters(filtersWith({ status }), choices);
    expect(pill).toMatchObject({ key: "status", label: "Status", value });
    expect(pill?.ariaLabel).toBe(`Remover filtro Status: ${value}`);
  });

  it("'Só as paradas' é a pílula Paradas", () => {
    const [pill] = activeRequestFilters(filtersWith({ stale: true }), choices);
    expect(pill).toMatchObject({
      key: "stale",
      label: "Paradas",
      value: "Só as paradas",
      ariaLabel: "Remover filtro Paradas: Só as paradas",
    });
  });

  it("destino ativo, inativo e 'Outro' mostram o nome que a pessoa reconhece", () => {
    const value = (destination: string) =>
      activeRequestFilters(filtersWith({ destination }), choices)[0]?.value;
    expect(value(DEST_ACTIVE)).toBe("Doca Norte");
    expect(value(DEST_INACTIVE)).toBe("Box 7 (inativo)");
    expect(value(DESTINATION_OTHER)).toBe("Outro");
  });

  it("Período: 7 e 30 dias pelo rótulo longo da opção", () => {
    const value = (filters: RequestFilters) =>
      activeRequestFilters(filters, choices)[0]?.value;
    expect(
      value(filtersWith({ period: "7", from: "2026-11-21", to: "2026-11-27" })),
    ).toBe("Últimos 7 dias");
    expect(
      value(filtersWith({ period: "30", from: "2026-10-29", to: "2026-11-27" })),
    ).toBe("Últimos 30 dias");
  });

  it("Período em intervalo: 'dd/mm/aaaa a dd/mm/aaaa', e conta mesmo cobrindo exatamente 7 dias", () => {
    const filters = filtersWith({
      period: "range",
      from: "2026-11-21",
      to: "2026-11-27",
    });
    const [pill] = activeRequestFilters(filters, choices);
    expect(pill).toMatchObject({
      key: "period",
      label: "Período",
      value: "21/11/2026 a 27/11/2026",
      ariaLabel: "Remover filtro Período: 21/11/2026 a 27/11/2026",
    });
    expect(activeRequestFilterCount(filters)).toBe(1);
  });

  it("Entregue em: o rótulo da opção de entrega e o intervalo próprio", () => {
    const seven = filtersWith({
      delivery: { period: "7", from: "2026-11-21", to: "2026-11-27" },
    });
    expect(activeRequestFilters(seven, choices)[0]).toMatchObject({
      key: "delivery",
      label: "Entregue em",
      value: "Últimos 7 dias",
    });
    const range = filtersWith({
      delivery: { period: "range", from: "2026-11-01", to: "2026-11-15" },
    });
    expect(activeRequestFilters(range, choices)[0]?.value).toBe(
      "01/11/2026 a 15/11/2026",
    );
  });

  it("intervalo sem as duas datas (nunca vem da URL) cai no rótulo 'Intervalo' sem lançar", () => {
    const filters = filtersWith({ period: "range", from: null, to: null });
    expect(activeRequestFilters(filters, choices)[0]?.value).toBe("Intervalo");
    expect(
      activeRequestFilters(
        filtersWith({ period: "range", from: "lixo", to: "2026-11-27" }),
        choices,
      )[0]?.value,
    ).toBe("Intervalo");
  });

  it("Quem criou mostra o nome, nunca o id", () => {
    const [pill] = activeRequestFilters(
      filtersWith({ creatorId: "user-bruno" }),
      choices,
    );
    expect(pill).toMatchObject({
      key: "creator",
      label: "Quem criou",
      value: "Bruno Teste",
      ariaLabel: "Remover filtro Quem criou: Bruno Teste",
    });
  });

  it("Item: 'Nome (unidade)' num setor só, mesmo com nome repetido", () => {
    const [pill] = activeRequestFilters(
      filtersWith({ itemId: ITEM_CARGA }),
      choices,
    );
    expect(pill).toMatchObject({
      key: "item",
      label: "Item",
      value: "Rede de proteção (unidade)",
    });
  });

  it("Item em 'Todos os setores' com nome repetido leva ' · {setor}' do próprio item", () => {
    const all = { ...choices, allSectors: true };
    expect(
      activeRequestFilters(filtersWith({ itemId: ITEM_CARGA }), all)[0]?.value,
    ).toBe("Rede de proteção (unidade) · Carga");
    expect(
      activeRequestFilters(filtersWith({ itemId: ITEM_ULD }), all)[0]?.value,
    ).toBe("Rede de proteção (unidade) · ULD");
    expect(
      activeRequestFilters(filtersWith({ itemId: ITEM_STRETCH }), all)[0]
        ?.value,
    ).toBe("Stretch (rolo)");
  });

  it("valor que as escolhas não conhecem mostra 'Indisponível' (nunca o id) e continua removível e contado", () => {
    const filters = filtersWith({
      destination: MISSING,
      creatorId: "user-sumiu",
      itemId: MISSING,
    });
    const pills = activeRequestFilters(filters, choices);
    expect(pills.map((pill) => pill.value)).toEqual([
      "Indisponível",
      "Indisponível",
      "Indisponível",
    ]);
    expect(pills.map((pill) => pill.ariaLabel)).toEqual([
      "Remover filtro Destino: Indisponível",
      "Remover filtro Quem criou: Indisponível",
      "Remover filtro Item: Indisponível",
    ]);
    expect(activeRequestFilterCount(filters)).toBe(3);
  });

  it("nome muito longo passa inteiro (o corte é do CSS da pílula)", () => {
    const longName = "Bruno Teste ".repeat(12).trim();
    const [pill] = activeRequestFilters(filtersWith({ creatorId: "user-longo" }), {
      ...choices,
      creators: [{ id: "user-longo", name: longName }],
    });
    expect(pill?.value).toBe(longName);
    expect(pill?.ariaLabel).toBe(`Remover filtro Quem criou: ${longName}`);
  });

  it("sem escolhas nenhuma (listas vazias) ainda devolve uma pílula por filtro, sem lançar", () => {
    const empty: RequestFilterChoices = {
      destinations: [],
      creators: [],
      items: [],
      allSectors: true,
    };
    expect(activeRequestFilters(EVERYTHING, empty)).toHaveLength(7);
  });

  it("não muta os filtros nem as escolhas", () => {
    const filters = structuredClone(EVERYTHING);
    const beforeChoices = structuredClone(choices);
    activeRequestFilters(filters, choices);
    expect(filters).toEqual(EVERYTHING);
    expect(choices).toEqual(beforeChoices);
  });
});

describe("o reset de cada pílula", () => {
  it.each([
    "status",
    "stale",
    "destination",
    "period",
    "delivery",
    "creator",
    "item",
  ] as const)("remover %s tira só ela: as outras seis ficam", (key) => {
    const pill = activeRequestFilters(EVERYTHING, choices).find(
      (entry) => entry.key === key,
    );
    expect(pill).toBeDefined();
    const next = { ...EVERYTHING, ...pill?.reset };
    const keys = activeRequestFilters(next, choices).map((entry) => entry.key);
    expect(keys).not.toContain(key);
    expect(keys).toHaveLength(6);
    expect(activeRequestFilterCount(next)).toBe(6);
  });

  it("o período volta com as datas zeradas, e a entrega também", () => {
    const pills = activeRequestFilters(EVERYTHING, choices);
    const period = pills.find((pill) => pill.key === "period");
    const delivery = pills.find((pill) => pill.key === "delivery");
    expect(period?.reset).toEqual({ period: "all", from: null, to: null });
    expect(delivery?.reset).toEqual({
      delivery: { period: "all", from: null, to: null },
    });
  });

  it("o patch só mexe no próprio filtro (visão, busca e limites ficam fora dele)", () => {
    for (const pill of activeRequestFilters(EVERYTHING, choices)) {
      expect(Object.keys(pill.reset)).not.toContain("view");
      expect(Object.keys(pill.reset)).not.toContain("search");
      expect(Object.keys(pill.reset)).not.toContain("page");
      expect(Object.keys(pill.reset)).not.toContain("limits");
    }
  });

  it("na URL: remover mantém a visão, a busca e o setor, tira o filtro e volta à página 1", () => {
    const filters = filtersWith({
      view: "list",
      status: "delivered",
      stale: true,
      search: "rede",
      page: 3,
    });
    const status = activeRequestFilters(filters, choices).find(
      (pill) => pill.key === "status",
    );
    const href = buildRequestsHref(
      resetPaging({ ...filters, ...status?.reset }),
      { sector: "setor-uld" },
    );
    expect(href).toBe(
      "/solicitacoes?visao=lista&parada=1&busca=rede&setor=setor-uld",
    );
  });
});

describe("activeRequestFilterCount", () => {
  it("conta cada filtro uma vez, sem a busca", () => {
    expect(activeRequestFilterCount(filtersWith({ status: "open" }))).toBe(1);
    expect(
      activeRequestFilterCount(
        filtersWith({ status: "open", stale: true, search: "x" }),
      ),
    ).toBe(2);
  });

  it("bate com o número de pílulas", () => {
    const filters = filtersWith({
      status: "cancelled",
      creatorId: "user-ana",
      destination: DESTINATION_OTHER,
    });
    expect(activeRequestFilterCount(filters)).toBe(
      activeRequestFilters(filters, choices).length,
    );
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/features/requests/activeFilters.test.ts`
Expected: FAIL com "Failed to resolve import "./activeFilters"".

- [ ] **Step 7: Implementar `activeFilters.ts`**

Write `src/features/requests/activeFilters.ts`:

```ts
import { formatDateBR, isIsoDate } from "@/features/handovers/saoPaulo";

import {
  creatorOptions,
  DELIVERY_OPTIONS,
  destinationOptions,
  type FilterOption,
  itemOptions,
  PERIOD_OPTIONS,
  type PeriodOption,
  type RequestFilterChoices,
  STATUS_OPTIONS,
} from "./filterOptions";
import type { RequestDateRange, RequestFilters } from "./requestFilters";

// As pílulas dos filtros ativos (só no desktop) e o contador do botão
// "Filtros". Puro: o `ActiveFilterChips` desenha o que sai daqui e o clique
// aplica o `reset` pelo escopo.

export type ActiveFilterKey =
  | "status"
  | "stale"
  | "destination"
  | "period"
  | "delivery"
  | "creator"
  | "item";

export type ActiveFilter = {
  key: ActiveFilterKey;
  /** "Status", "Paradas", "Destino", "Período", "Entregue em", "Quem criou", "Item" (a tela põe em maiúsculas por CSS). */
  label: string;
  /** O rótulo da opção; Paradas = "Só as paradas"; intervalo = "dd/mm/aaaa a dd/mm/aaaa". */
  value: string;
  /** "Remover filtro {label}: {value}". */
  ariaLabel: string;
  /** O patch que volta só esse filtro ao padrão. */
  reset: Partial<RequestFilters>;
};

/** O que a pílula diz quando a URL traz um valor que as escolhas não têm (nunca o id: ui-rules §2.5). */
const UNKNOWN_LABEL = "Indisponível";

const NO_RANGE: RequestDateRange = { period: "all", from: null, to: null };

function optionLabel(options: readonly FilterOption[], value: string): string {
  return (
    options.find((option) => option.value === value)?.label ?? UNKNOWN_LABEL
  );
}

// null = filtro desligado. Intervalo com as duas datas válidas mostra as datas;
// sem elas (nunca vem da URL) cai no rótulo "Intervalo".
function periodValue(
  range: RequestDateRange,
  options: readonly PeriodOption[],
): string | null {
  if (range.period === "all") return null;
  if (
    range.period === "range" &&
    range.from !== null &&
    range.to !== null &&
    isIsoDate(range.from) &&
    isIsoDate(range.to)
  ) {
    return `${formatDateBR(range.from)} a ${formatDateBR(range.to)}`;
  }
  return options.find((option) => option.value === range.period)?.label ?? null;
}

/**
 * Uma pílula por filtro diferente do padrão, na ordem das pílulas do
 * protótipo (Status, Paradas, Destino, Período, Entregue em, Quem criou,
 * Item). A busca, a visão, a página e os limites não são filtros.
 */
export function activeRequestFilters(
  filters: RequestFilters,
  choices: RequestFilterChoices,
): ActiveFilter[] {
  const pills: ActiveFilter[] = [];
  const add = (
    key: ActiveFilterKey,
    label: string,
    value: string,
    reset: Partial<RequestFilters>,
  ) => {
    pills.push({
      key,
      label,
      value,
      ariaLabel: `Remover filtro ${label}: ${value}`,
      reset,
    });
  };

  if (filters.status !== "all") {
    add("status", "Status", optionLabel(STATUS_OPTIONS, filters.status), {
      status: "all",
    });
  }
  if (filters.stale) {
    add("stale", "Paradas", "Só as paradas", { stale: false });
  }
  if (filters.destination !== null) {
    add(
      "destination",
      "Destino",
      optionLabel(destinationOptions(choices.destinations), filters.destination),
      { destination: null },
    );
  }
  const period = periodValue(
    { period: filters.period, from: filters.from, to: filters.to },
    PERIOD_OPTIONS,
  );
  if (period !== null) {
    add("period", "Período", period, { period: "all", from: null, to: null });
  }
  const delivery = periodValue(filters.delivery, DELIVERY_OPTIONS);
  if (delivery !== null) {
    add("delivery", "Entregue em", delivery, { delivery: NO_RANGE });
  }
  if (filters.creatorId !== null) {
    add(
      "creator",
      "Quem criou",
      optionLabel(creatorOptions(choices.creators), filters.creatorId),
      { creatorId: null },
    );
  }
  if (filters.itemId !== null) {
    add(
      "item",
      "Item",
      optionLabel(
        itemOptions(choices.items, choices.allSectors),
        filters.itemId,
      ),
      { itemId: null },
    );
  }
  return pills;
}

/**
 * O número do botão "Filtros": cada filtro diferente do padrão, sem a busca
 * (SO-D2: a busca tem a própria caixa). Um "Intervalo" conta mesmo que cubra
 * exatamente 7 dias.
 */
export function activeRequestFilterCount(filters: RequestFilters): number {
  return (
    (filters.status !== "all" ? 1 : 0) +
    (filters.stale ? 1 : 0) +
    (filters.destination !== null ? 1 : 0) +
    (filters.period !== "all" ? 1 : 0) +
    (filters.delivery.period !== "all" ? 1 : 0) +
    (filters.creatorId !== null ? 1 : 0) +
    (filters.itemId !== null ? 1 : 0)
  );
}
```

Nota para o implementador: o Biome pode reordenar os `import` ou reformatar as quebras de linha; rode `bun run format` só
nestes arquivos se o `lint` reclamar (`bunx biome format --write src/features/requests/activeFilters.ts src/features/requests/filterOptions.ts`).

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/features/requests/activeFilters.test.ts src/features/requests/filterOptions.test.ts`
Expected: PASS (os dois arquivos).

- [ ] **Step 9: Escrever o teste do `cancelledSummary` (falha)**

Edit `src/features/requests/text.test.ts`. No bloco de imports, troque

```ts
import {
  boardSummary,
  commentCountLabel,
```

por

```ts
import {
  boardSummary,
  cancelledSummary,
  commentCountLabel,
```

e acrescente ao **final** do arquivo:

```ts
describe("cancelledSummary", () => {
  it("com a janela: '3 canceladas nos últimos 30 dias'", () => {
    expect(cancelledSummary(3, true)).toBe("3 canceladas nos últimos 30 dias");
  });

  it("sem a janela (período escolhido): só a contagem", () => {
    expect(cancelledSummary(3, false)).toBe("3 canceladas");
  });

  it("singular: '1 cancelada' nos dois casos", () => {
    expect(cancelledSummary(1, true)).toBe("1 cancelada nos últimos 30 dias");
    expect(cancelledSummary(1, false)).toBe("1 cancelada");
  });

  it("zero: '0 canceladas' (plural), nos dois casos", () => {
    expect(cancelledSummary(0, true)).toBe("0 canceladas nos últimos 30 dias");
    expect(cancelledSummary(0, false)).toBe("0 canceladas");
  });

  it("usa a janela do projeto (CLOSED_WINDOW_DAYS), não um 30 solto", () => {
    expect(cancelledSummary(2, true)).toContain(`${CLOSED_WINDOW_DAYS} dias`);
  });
});
```

O `CLOSED_WINDOW_DAYS` precisa do import: troque a linha `import { PREVIEW_LENGTH } from "./limits";` por
`import { CLOSED_WINDOW_DAYS, PREVIEW_LENGTH } from "./limits";`.

- [ ] **Step 10: Rodar e ver falhar**

Run: `bunx vitest run src/features/requests/text.test.ts`
Expected: FAIL com "cancelledSummary is not a function" nos cinco casos novos (os antigos continuam passando).

- [ ] **Step 11: Implementar `cancelledSummary`**

Edit `src/features/requests/text.ts`: depois da função `tableSummary` acrescente

```ts
/**
 * Subtítulo da Lista quando Status = Cancelada (o Quadro vira Lista): "3 canceladas
 * nos últimos 30 dias" (sem período escolhido) ou "3 canceladas". Mesma janela do
 * `boardSummary`.
 */
export function cancelledSummary(
  total: number,
  closedWindow: boolean,
): string {
  const summary = pluralize(total, "cancelada", "canceladas");
  return closedWindow
    ? `${summary} nos últimos ${CLOSED_WINDOW_DAYS} dias`
    : summary;
}
```

(`pluralize` e `CLOSED_WINDOW_DAYS` já estão importados no topo do `text.ts`.)

- [ ] **Step 12: Rodar tudo da tarefa, tipos e lint**

Run: `bunx vitest run src/features/requests/text.test.ts src/features/requests/filterOptions.test.ts src/features/requests/activeFilters.test.ts`
Expected: PASS.
Run: `bun run check-types` · Expected: sem erro.
Run: `bun run lint` · Expected: sem erro (se reclamar de formatação, `bunx biome format --write` nos quatro arquivos e rode de novo).

- [ ] **Step 13: Commit (feat)**

Write `.git/sdd/visual-solicitacoes/msg-task-8.txt`:

```
feat(solicitacoes): opções, pílulas ativas e resumo da Cancelada

Funções puras da tela refeita: filterOptions.ts (status, período, entrega,
destino, pessoa e item, com o setor no item de nome repetido em Todos os
setores), activeFilters.ts (uma pílula por filtro diferente do padrão, o
patch de remoção e a contagem sem a busca) e cancelledSummary (o subtítulo
da Lista com Status = Cancelada). Nenhum componente usa ainda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run:
```bash
git add src/features/requests/filterOptions.ts src/features/requests/filterOptions.test.ts src/features/requests/activeFilters.ts src/features/requests/activeFilters.test.ts src/features/requests/text.ts src/features/requests/text.test.ts && git commit -F .git/sdd/visual-solicitacoes/msg-task-8.txt
```
Expected: o hook `pre-commit` (check-names) passa e o commit entra. Um achado do hook é texto a trocar, nunca hook a contornar.

- [ ] **Step 14: Escrever os testes do SD-D1 (o antigo inverte, os novos falham)**

Edit `src/features/requests/boardMove.test.ts`. Troque o teste inteiro

```ts
  it("coluna aberta truncada: soma a contagem, mas não insere o cartão", () => {
    const moving = requestListItem();
    const shown = requestListItem({ status: "in_transit" });
    // 1 linha mostrada de 5 no servidor: faltam 4 ("Carregar mais").
    const groups = boardOf([moving, shown], { in_transit: 5 });
    const next = applyMove(groups, { id: moving.id, to: "in_transit", at: AT });

    expect(ids(next.in_transit.rows)).toEqual([shown.id]);
    expect(next.in_transit.total).toBe(6);
    expect(next.requested.total).toBe(0);
  });
```

por estes oito testes (SD-D1: a coluna aberta truncada também recebe o cartão, no fim):

```ts
  it("coluna aberta truncada (SD-D1): soma a contagem E põe o cartão no fim, em voo", () => {
    const moving = requestListItem();
    const shown = requestListItem({ status: "in_transit" });
    // 1 linha mostrada de 5 no servidor: faltam 4 ("Carregar mais").
    const groups = boardOf([moving, shown], { in_transit: 5 });
    const next = applyMove(groups, { id: moving.id, to: "in_transit", at: AT });

    expect(ids(next.in_transit.rows)).toEqual([shown.id, moving.id]);
    expect(next.in_transit.rows.at(-1)).toMatchObject({
      id: moving.id,
      pending: true,
    });
    expect(next.in_transit.total).toBe(6);
    expect(next.requested.total).toBe(0);
  });

  it("coluna aberta truncada: o 'Carregar mais' continua (linhas na tela < total)", () => {
    const moving = requestListItem();
    const shown = requestListItem({ status: "in_transit" });
    const groups = boardOf([moving, shown], { in_transit: 5 });
    const next = applyMove(groups, { id: moving.id, to: "in_transit", at: AT });

    expect(next.in_transit.rows.length).toBeLessThan(next.in_transit.total);
  });

  it("coluna aberta truncada sem nenhuma linha na tela: o cartão é a única linha", () => {
    const moving = requestListItem();
    const groups = boardOf([moving], { in_transit: 3 });
    const next = applyMove(groups, { id: moving.id, to: "in_transit", at: AT });

    expect(ids(next.in_transit.rows)).toEqual([moving.id]);
    expect(next.in_transit.total).toBe(4);
  });

  it("Solicitada truncada também recebe, no fim (voltar de Entregue)", () => {
    const done = requestListItem({ status: "delivered" });
    const shown = requestListItem();
    const groups = boardOf([done, shown], { requested: 25 });
    const next = applyMove(groups, { id: done.id, to: "requested", at: AT });

    expect(ids(next.requested.rows)).toEqual([shown.id, done.id]);
    expect(next.requested.total).toBe(26);
    expect(next.delivered.total).toBe(0);
  });

  it("dois cartões seguidos para a mesma coluna truncada entram em ordem de chegada", () => {
    const first = requestListItem();
    const second = requestListItem();
    const shown = requestListItem({ status: "in_transit" });
    const groups = boardOf([first, second, shown], { in_transit: 9 });
    const one = applyMove(groups, { id: first.id, to: "in_transit", at: AT });
    const two = applyMove(one, { id: second.id, to: "in_transit", at: AT });

    expect(ids(two.in_transit.rows)).toEqual([shown.id, first.id, second.id]);
    expect(two.in_transit.total).toBe(11);
  });

  it("na Lista (4 grupos), a coluna aberta truncada também recebe no fim; Cancelada segue no topo", () => {
    const moving = requestListItem();
    const shown = requestListItem({ status: "in_transit" });
    const old = requestListItem({ status: "cancelled" });
    const groups = toGroupView(
      requestGroups([moving, shown, old], { in_transit: 5, cancelled: 8 }),
    );

    const toOpen = applyMove(groups, {
      id: moving.id,
      to: "in_transit",
      at: AT,
    });
    expect(ids(toOpen.in_transit.rows)).toEqual([shown.id, moving.id]);

    const toCancelled = applyMove(groups, {
      id: moving.id,
      to: "cancelled",
      at: AT,
    });
    expect(ids(toCancelled.cancelled.rows)).toEqual([moving.id, old.id]);
    expect(toCancelled.cancelled.total).toBe(9);
  });

  it("origem truncada: o cartão sai da tela e o total cai um (as linhas escondidas não mudam)", () => {
    const moving = requestListItem();
    const groups = boardOf([moving], { requested: 12 });
    const next = applyMove(groups, { id: moving.id, to: "in_transit", at: AT });

    expect(next.requested.rows).toEqual([]);
    expect(next.requested.total).toBe(11);
    expect(next.in_transit.total).toBe(1);
  });

  it("coluna aberta truncada: não muta a entrada", () => {
    const moving = requestListItem();
    const shown = requestListItem({ status: "in_transit" });
    const groups = boardOf([moving, shown], { in_transit: 5 });
    const before = structuredClone(groups);
    applyMove(groups, { id: moving.id, to: "in_transit", at: AT });

    expect(groups).toEqual(before);
  });
```

- [ ] **Step 15: Rodar e ver falhar**

Run: `bunx vitest run src/features/requests/boardMove.test.ts`
Expected: FAIL nos casos "coluna aberta truncada (SD-D1)", "sem nenhuma linha na tela", "Solicitada truncada", "dois cartões seguidos" e "na Lista" (esperam o cartão em `rows` e o código de hoje não o insere; ex.: `expected [ 'id-shown' ] to deeply equal [ 'id-shown', 'id-moving' ]`). Os de "origem truncada" e "não muta" já passam.

- [ ] **Step 16: Implementar o SD-D1 no `applyMove`**

Edit `src/features/requests/boardMove.ts`. Troque o comentário da função e o ramo do destino.

Comentário (de):

```ts
/**
 * Move o cartão de grupo: sai da origem (total − 1, nunca < 0) e entra no
 * destino (total + 1) com `pending`. Entregue e Cancelada entram no topo (a
 * mais recente primeiro); uma coluna aberta só ganha o cartão no fim se
 * mostrava tudo (sem "Carregar mais" pendente). Não achou o cartão ou ele já
 * está em `to` → devolve o MESMO objeto. Destino ausente (Cancelada no
 * Quadro) → só sai da origem.
 */
```

(para):

```ts
/**
 * Move o cartão de grupo: sai da origem (total − 1, nunca < 0) e entra no
 * destino (total + 1) com `pending`. Entregue e Cancelada entram no topo (a
 * mais recente primeiro); uma coluna aberta recebe o cartão no fim, mesmo
 * truncada (SD-D1: o cartão aparece na hora e a resposta do servidor reordena;
 * o "Carregar mais" continua, porque as linhas na tela seguem abaixo do
 * total). Não achou o cartão ou ele já está em `to` → devolve o MESMO objeto.
 * Destino ausente (Cancelada no Quadro) → só sai da origem.
 */
```

Ramo (de):

```ts
    if (key === intent.to) {
      const complete = group.rows.length >= group.total;
      const rows = isOpenStatus(intent.to)
        ? complete
          ? [...group.rows, moved]
          : group.rows
        : [moved, ...group.rows];
      return { ...group, total: group.total + 1, rows };
    }
```

(para):

```ts
    if (key === intent.to) {
      const rows = isOpenStatus(intent.to)
        ? [...group.rows, moved]
        : [moved, ...group.rows];
      return { ...group, total: group.total + 1, rows };
    }
```

- [ ] **Step 17: Rodar e ver passar, e os vizinhos que importam o reducer**

Run: `bunx vitest run src/features/requests/boardMove.test.ts`
Expected: PASS (os 17 casos de antes, com o truncado invertido, mais os novos).
Run: `grep -rl "applyMove\|toGroupView" src test e2e` e rode cada teste de componente que aparecer (hoje: `useRequestMove.ts` é o único chamador; rode `bunx vitest run src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestList.test.tsx`).
Expected: PASS. Se um teste de componente esperava o cartão ausente de uma coluna truncada, ele muda para esperar o cartão no fim (mesmo critério do Step 14).
Run: `bun run check-types` e `bun run lint` · Expected: sem erro.

- [ ] **Step 18: Commit (fix)**

Write `.git/sdd/visual-solicitacoes/msg-task-8-fix.txt`:

```
fix(solicitacoes): o cartão movido aparece no fim da coluna aberta truncada

SD-D1: applyMove passa a inserir o cartão também na coluna aberta que ainda
tem "Carregar mais"; a resposta do servidor reordena. Antes o cartão sumia
até a revalidação. Entregue e Cancelada seguem no topo. Fecha a P46 (a
pendência muda de seção na revisão final).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run:
```bash
git add src/features/requests/boardMove.ts src/features/requests/boardMove.test.ts && git commit -F .git/sdd/visual-solicitacoes/msg-task-8-fix.txt
```
Expected: commit criado.

---

### Task 9: Peças de status: `StatusCircle` em 28 e 30 com neutro `card`, selos `size` e o hover do mover

**Spec:** §4.2, §6.4, SE-E13, SE-E20, SE-E22 · **Redator:** R4 · **Depende de:** T1

**Files:**
- Modify: `src/components/solicitacoes/StatusCircle.tsx` (props `size` e `neutral`; a Task 1 criou o arquivo)
- Create: `src/components/solicitacoes/StatusCircle.size.test.tsx`
- Modify: `src/components/solicitacoes/RequestStatusBadge.tsx` (prop `size`)
- Modify: `src/components/solicitacoes/StaleBadge.tsx` (prop `size`)
- Modify: `src/components/solicitacoes/statusStyle.ts` (o hover do `buttonClass` vira `brightness`)
- Modify: `src/components/solicitacoes/RequestStatusBadge.test.tsx` (o teste do `buttonClass` muda; casos de `size`)
- Modify: `src/components/solicitacoes/StaleBadge.test.tsx` (casos de `size`)
- Modify: `src/components/solicitacoes/MoveStatusButton.test.tsx` (o hover: sem `bg-primary/80`)
- Modify: `src/components/solicitacoes/OpenRequestItem.test.tsx` (prova o 24 do Início e da passagem)
- Modify: `.context/ui-registry.md` (pelo `registry.mjs`: `StatusCircle`, `RequestStatusBadge`, `StaleBadge`, `statusStyle`)
- Test: os arquivos de teste acima

**Interfaces:**
- Consumes: `StatusCircle(props: { status: RequestStatus; className?: string })` da Task 1 (o `<span>` `flex size-6 items-center
  justify-center rounded-full` + `REQUEST_STATUS_STYLE[status].badgeClass`, ícone `size-3.5` com `aria-hidden`);
  `REQUEST_STATUS_STYLE`; `Badge` com `size="md" | "lg"` (`lg` = 26, já existe em `ui/badge.tsx`).
- Produces (nomes exatos do contrato):
  - `StatusCircle(props: { status: RequestStatus; size?: 24 | 28 | 30; neutral?: "accent" | "card"; className?: string })`
    (padrões `24` e `"accent"`: o desenho de hoje não muda para quem já usa).
  - `RequestStatusBadge({ status, showIcon?, size?: "md" | "lg" })` e `StaleBadge({ days, showIcon?, size?: "md" | "lg" })`
    (padrão `"md"`).
  - `REQUEST_STATUS_STYLE[status].buttonClass` com `hover:brightness-[1.08]` (vale Lista, Quadro e preview).

Valores do protótipo (`.git/sdd/visual-solicitacoes/proto/varias-admin-escuro.html`, o cabeçalho da coluna e do grupo): círculo de 28
(coluna do Quadro) e de 30 (grupo da Lista), `border-radius: 999px`, `display: grid; place-items: center`, `flex: none`,
ícone de 15 com traço 2.4; o círculo atual de 24 leva o ícone `size-3.5` (14). O `brightness(1.08)` é o hover do "Mover para…".

Atenção ao hover (armadilha do `Button`): o `MoveStatusButton` usa o `Button` padrão, cuja base traz `hover:bg-primary/80`.
Hoje o `hover:bg-X/80` do `buttonClass` o vence pelo `twMerge`. Ao trocar por `brightness`, o `hover:bg-X` (a MESMA cor do
repouso) tem de ficar na string; senão o botão vira `primary/80` no hover. Por isso o `buttonClass` novo é
`bg-X text-Y border-transparent hover:bg-X hover:brightness-[1.08]`.

- [ ] **Step 1: Escrever os testes que falham**

1a. Write `src/components/solicitacoes/StatusCircle.size.test.tsx` (arquivo próprio, como `FilterSheet.footer.test.tsx`; o
`StatusCircle.test.tsx` da Task 1 não muda):

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { REQUEST_STATUSES } from "@/lib/requestStatuses";

import { StatusCircle } from "./StatusCircle";
import { REQUEST_STATUS_STYLE } from "./statusStyle";

function circleOf(container: HTMLElement): HTMLElement {
  const circle = container.firstElementChild;
  if (!(circle instanceof HTMLElement)) throw new Error("sem círculo");
  return circle;
}

describe("StatusCircle: tamanho", () => {
  it("sem props é o de hoje: 24, ícone de 14, neutro accent", () => {
    const { container } = render(<StatusCircle status="requested" />);
    const circle = circleOf(container);
    expect(circle).toHaveClass("size-6", "rounded-full", "bg-accent");
    expect(circle.querySelector("svg")).toHaveClass("size-3.5");
  });

  it("28 (coluna do Quadro): círculo de 28 que não encolhe, ícone de 15", () => {
    const { container } = render(<StatusCircle status="in_transit" size={28} />);
    const circle = circleOf(container);
    expect(circle).toHaveClass("size-7", "shrink-0", "rounded-full");
    expect(circle).not.toHaveClass("size-6");
    expect(circle.querySelector("svg")).toHaveClass("size-[15px]");
    expect(circle.querySelector("svg")).not.toHaveClass("size-3.5");
  });

  it("30 (grupo da Lista): círculo de 30 que não encolhe, ícone de 15", () => {
    const { container } = render(<StatusCircle status="delivered" size={30} />);
    const circle = circleOf(container);
    expect(circle).toHaveClass("size-[30px]", "shrink-0");
    expect(circle).not.toHaveClass("size-6", "size-7");
    expect(circle.querySelector("svg")).toHaveClass("size-[15px]");
  });

  it("o ícone continua decorativo em todos os tamanhos", () => {
    for (const size of [24, 28, 30] as const) {
      const { container, unmount } = render(
        <StatusCircle status="cancelled" size={size} />,
      );
      expect(circleOf(container).querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      unmount();
    }
  });

  it("className do chamador entra por último e não tira o tamanho", () => {
    const { container } = render(
      <StatusCircle status="requested" size={28} className="mt-0.5" />,
    );
    expect(circleOf(container)).toHaveClass("size-7", "mt-0.5");
  });
});

describe("StatusCircle: neutro", () => {
  it("accent (padrão): a Solicitada fica em bg-accent, nunca em bg-card", () => {
    const { container } = render(<StatusCircle status="requested" size={28} />);
    expect(circleOf(container)).toHaveClass("bg-accent", "text-foreground");
    expect(circleOf(container)).not.toHaveClass("bg-card");
  });

  it("card: a Solicitada troca bg-accent por bg-card e mantém a tinta", () => {
    const { container } = render(
      <StatusCircle status="requested" size={28} neutral="card" />,
    );
    const circle = circleOf(container);
    expect(circle).toHaveClass("bg-card", "text-foreground");
    expect(circle).not.toHaveClass("bg-accent");
  });

  it.each(["in_transit", "delivered", "cancelled"] as const)("card não mexe em %s (só o neutro da Solicitada)", (status) => {
    const plain = render(<StatusCircle status={status} />);
    const plainClass = circleOf(plain.container).className;
    plain.unmount();
    const card = render(<StatusCircle status={status} neutral="card" />);
    expect(circleOf(card.container).className).toBe(plainClass);
    expect(circleOf(card.container)).toHaveClass(
      ...REQUEST_STATUS_STYLE[status].badgeClass.split(" "),
    );
  });

  it("nenhum status, em nenhum neutro, usa cor crua do Tailwind nem hex", () => {
    for (const status of REQUEST_STATUSES) {
      for (const neutral of ["accent", "card"] as const) {
        const { container, unmount } = render(
          <StatusCircle status={status} size={30} neutral={neutral} />,
        );
        expect(container.innerHTML).not.toMatch(
          /\b(?:bg|text|border)-(?:red|green|blue|yellow|amber|orange|gray|slate|zinc)-\d+/,
        );
        expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
        unmount();
      }
    }
  });
});
```

1b. Edit `src/components/solicitacoes/RequestStatusBadge.test.tsx`. Troque o teste do botão (de):

```ts
  it("o botão do status de destino usa a mesma cor do selo, com o hover do token", () => {
    expect(REQUEST_STATUS_STYLE.requested.buttonClass).toBe(
      "bg-accent text-foreground border-transparent hover:bg-accent/80",
    );
    expect(REQUEST_STATUS_STYLE.in_transit.buttonClass).toBe(
      "bg-info text-info-foreground border-transparent hover:bg-info/80",
    );
    expect(REQUEST_STATUS_STYLE.delivered.buttonClass).toBe(
      "bg-success text-success-foreground border-transparent hover:bg-success/80",
    );
    for (const status of REQUEST_STATUSES) {
      expect(
        REQUEST_STATUS_STYLE[status].buttonClass.startsWith(
          REQUEST_STATUS_STYLE[status].badgeClass,
        ),
      ).toBe(true);
    }
  });
```

(para):

```ts
  it("o botão do status de destino usa a mesma cor do selo e o hover é brilho (SE-E20), sem trocar o fundo", () => {
    expect(REQUEST_STATUS_STYLE.requested.buttonClass).toBe(
      "bg-accent text-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
    );
    expect(REQUEST_STATUS_STYLE.in_transit.buttonClass).toBe(
      "bg-info text-info-foreground border-transparent hover:bg-info hover:brightness-[1.08]",
    );
    expect(REQUEST_STATUS_STYLE.delivered.buttonClass).toBe(
      "bg-success text-success-foreground border-transparent hover:bg-success hover:brightness-[1.08]",
    );
    expect(REQUEST_STATUS_STYLE.cancelled.buttonClass).toBe(
      "bg-accent text-muted-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
    );
    for (const status of REQUEST_STATUSES) {
      expect(
        REQUEST_STATUS_STYLE[status].buttonClass.startsWith(
          REQUEST_STATUS_STYLE[status].badgeClass,
        ),
      ).toBe(true);
    }
  });

  it("nenhum buttonClass escurece nem clareia o fundo por opacidade no hover (hover:bg-X/NN)", () => {
    for (const status of REQUEST_STATUSES) {
      const { buttonClass } = REQUEST_STATUS_STYLE[status];
      expect(buttonClass).toContain("hover:brightness-[1.08]");
      expect(buttonClass).not.toMatch(/hover:bg-[a-z-]+\/\d+/);
    }
  });
```

e acrescente, dentro do `describe("RequestStatusBadge", …)` (antes do último `});`), os casos de tamanho:

```ts
  it("sem size é o de hoje: pílula de 24 (md)", () => {
    render(<RequestStatusBadge status="delivered" />);

    const badge = screen.getByText("Entregue");
    expect(badge).toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-[26px]");
  });

  it('size="lg" é a pílula de 26 do Quadro, da Lista e da Tabela, com a mesma cor e o ícone', () => {
    const { container } = render(
      <RequestStatusBadge status="in_transit" size="lg" />,
    );

    const badge = screen.getByText("Em separação / Trânsito");
    expect(badge).toHaveClass(
      "h-[26px]",
      "rounded-full",
      "whitespace-nowrap",
      "bg-info",
      "text-info-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it('size="lg" com showIcon={false} mostra só o texto', () => {
    const { container } = render(
      <RequestStatusBadge status="cancelled" size="lg" showIcon={false} />,
    );

    expect(screen.getByText("Cancelada")).toHaveClass("h-[26px]");
    expect(container.querySelector("svg")).toBeNull();
  });
```

1c. Edit `src/components/solicitacoes/StaleBadge.test.tsx`: acrescente, dentro do `describe("StaleBadge", …)`:

```ts
  it("sem size é o de hoje: pílula de 24 (md)", () => {
    render(<StaleBadge days={5} />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-[26px]");
  });

  it('size="lg" é a pílula de 26, com a mesma cor warning e o ícone', () => {
    const { container } = render(<StaleBadge days={5} size="lg" />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass(
      "h-[26px]",
      "whitespace-nowrap",
      "bg-warning",
      "text-warning-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it('size="lg" mantém o singular e o zero', () => {
    const { unmount } = render(<StaleBadge days={1} size="lg" />);
    expect(screen.getByText("Parada há 1 dia")).toHaveClass("h-[26px]");
    unmount();
    render(<StaleBadge days={0} size="lg" />);
    expect(screen.getByText("Parada há 0 dias")).toHaveClass("h-[26px]");
  });
```

1d. Edit `src/components/solicitacoes/MoveStatusButton.test.tsx`: acrescente, dentro do `describe("MoveStatusButton", …)`:

```ts
  it.each([
    ["in_transit", "bg-info"],
    ["delivered", "bg-success"],
    ["requested", "bg-accent"],
  ] as const)("destino %s: o hover é brilho e o fundo do hover é o do repouso (nunca o primary/80 do Button)", (to, token) => {
    render(<MoveStatusButton to={to} onClick={() => {}} />);

    const button = screen.getByRole("button", { name: /^Mover para/ });
    expect(button).toHaveClass("hover:brightness-[1.08]", `hover:${token}`);
    expect(button.className).not.toContain("hover:bg-primary/80");
    expect(button.className).not.toMatch(/hover:bg-[a-z-]+\/\d+/);
  });
```

1e. Edit `src/components/solicitacoes/OpenRequestItem.test.tsx`: acrescente, dentro do `describe("OpenRequestItem", …)`
(o Início e as duas seções da passagem continuam nos selos de 24):

```ts
  it("os selos de status e de parada continuam em 24 (size md; só Quadro, Lista e Tabela usam o lg)", () => {
    renderItem({
      request: openRequest({
        status: "in_transit",
        stale: true,
        daysInStatus: 4,
      }),
    });

    for (const text of ["Em separação / Trânsito", "Parada há 4 dias"]) {
      const badge = screen.getByText(text);
      expect(badge).toHaveClass("h-6");
      expect(badge).not.toHaveClass("h-[26px]");
    }
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/StatusCircle.size.test.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/StaleBadge.test.tsx src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/OpenRequestItem.test.tsx`
Expected: FAIL: o `StatusCircle` ignora `size`/`neutral` (`expected ... to have class "size-7"`), o `buttonClass` ainda traz `hover:bg-accent/80` (o `toBe` novo e o `not.toMatch(/hover:bg-…\/\d+/)` falham) e os selos ignoram `size="lg"` (`expected ... to have class "h-[26px]"`). O teste do `OpenRequestItem` já passa (prova o estado de hoje e guarda o futuro).

- [ ] **Step 3: Implementar**

3a. `src/components/solicitacoes/StatusCircle.tsx`: substitua o arquivo inteiro (a Task 1 o criou só com `status` e
`className`; aqui entram `size` e `neutral`, e o 24 com neutro `accent` continua idêntico ao de hoje):

```tsx
import type { RequestStatus } from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// O círculo do status com o ícone (cabeçalho da coluna do Quadro, do grupo da
// Lista, da linha do tempo). 24 é o de hoje (linha do tempo e a seção ainda
// não restilizada); 28 e 30 são os do protótipo (coluna e grupo), com o ícone
// de 15 e `shrink-0` (o círculo nunca encolhe ao lado de um título longo).
// Classes sempre inteiras no texto, para o Tailwind enxergá-las.
const SIZE_CLASS = {
  24: "size-6",
  28: "size-7 shrink-0",
  30: "size-[30px] shrink-0",
} as const;

const ICON_CLASS = {
  24: "size-3.5",
  28: "size-[15px]",
  30: "size-[15px]",
} as const;

// O neutro da Solicitada sobre `--column` (Quadro) ou sobre o fundo da página
// (Lista): `bg-accent` some no tema claro (`--accent` = `--column`), então o
// círculo desses dois lugares usa `--card` e o ícone carrega o sentido (T10).
// A linha do tempo do preview fica em `accent` (ela já está sobre `card`).
const NEUTRAL_CARD_CLASS = "bg-card text-foreground";

export type StatusCircleSize = keyof typeof SIZE_CLASS;

export function StatusCircle({
  status,
  size = 24,
  neutral = "accent",
  className,
}: {
  status: RequestStatus;
  size?: StatusCircleSize;
  neutral?: "accent" | "card";
  className?: string;
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  const colorClass =
    neutral === "card" && status === "requested"
      ? NEUTRAL_CARD_CLASS
      : badgeClass;
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full",
        SIZE_CLASS[size],
        colorClass,
        className,
      )}
    >
      <Icon className={ICON_CLASS[size]} aria-hidden="true" />
    </span>
  );
}
```

Conferência com o arquivo da Task 1 antes de gravar: se o `StatusCircle.tsx` que a Task 1 deixou tiver outro import de
`RequestStatus` (por exemplo de `@/lib/requestStatuses`), mantenha o dela; só `size`, `neutral` e as três constantes são novos.
O `StatusCircle.test.tsx` da Task 1 (sem `size`) continua verde: o 24 + `accent` gera `flex items-center justify-center
rounded-full size-6 bg-accent text-foreground` (a mesma lista de classes de hoje, noutra ordem).

3b. `src/components/solicitacoes/RequestStatusBadge.tsx`: substitua o arquivo inteiro:

```tsx
import { Badge } from "@/components/ui/badge";
import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type { RequestStatus } from "@/lib/requestStatuses";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// Status nunca só cor: o texto vem sempre e, por padrão, o ícone junto.
// `showIcon={false}` só nas linhas do cartão do Início (o protótipo não tem
// ícone ali; o texto continua dizendo o status). Pílula que nunca quebra
// linha; a cor vem do `statusStyle`. `size` (SE-E22): `md` (24, o de hoje:
// Início e passagem) ou `lg` (26: Quadro, Lista e Tabela).
export function RequestStatusBadge({
  status,
  showIcon = true,
  size = "md",
}: {
  status: RequestStatus;
  showIcon?: boolean;
  size?: "md" | "lg";
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  return (
    <Badge variant="secondary" size={size} className={badgeClass}>
      {showIcon && <Icon aria-hidden="true" />}
      {REQUEST_STATUS_LABEL[status]}
    </Badge>
  );
}
```

3c. `src/components/solicitacoes/StaleBadge.tsx`: substitua o arquivo inteiro:

```tsx
import { ClockAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { staleLabel } from "@/features/requests/stale";

// "Parada há N dias": o texto sempre, o ícone por padrão (nunca só cor).
// `showIcon={false}` só nas linhas do cartão do Início, como no protótipo.
// `size` (SE-E22): `md` (24, o de hoje) ou `lg` (26: Quadro, Lista e Tabela).
export function StaleBadge({
  days,
  showIcon = true,
  size = "md",
}: {
  days: number;
  showIcon?: boolean;
  size?: "md" | "lg";
}) {
  return (
    <Badge variant="warning" size={size}>
      {showIcon && <ClockAlert aria-hidden="true" />}
      {staleLabel(days)}
    </Badge>
  );
}
```

3d. `src/components/solicitacoes/statusStyle.ts`: troque o comentário do cabeçalho e as quatro `buttonClass`.

Comentário (de):

```ts
// Ícone e cor de cada status (a cor pertence ao status e nunca é ciclada).
// `buttonClass` é a cor do botão que MOVE PARA o status: o mesmo token do selo,
// mais borda transparente e o hover do próprio token. Classes sempre inteiras
// no texto, para o Tailwind enxergá-las. O botão de cancelar usa
// variant="destructive", não este mapa.
```

(para):

```ts
// Ícone e cor de cada status (a cor pertence ao status e nunca é ciclada).
// `buttonClass` é a cor do botão que MOVE PARA o status: o mesmo token do selo,
// mais borda transparente e o hover em brilho (`brightness(1.08)`, SE-E20:
// vale Lista, Quadro e preview). O `hover:bg-<token>` repete o fundo do
// repouso de propósito: o `Button` padrão traz `hover:bg-primary/80` e só um
// `hover:bg-*` do consumidor o vence no twMerge. Classes sempre inteiras no
// texto, para o Tailwind enxergá-las. O botão de cancelar usa
// variant="destructive", não este mapa.
```

Classes (de → para):

```ts
      "bg-accent text-foreground border-transparent hover:bg-accent/80",
→     "bg-accent text-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",

      "bg-info text-info-foreground border-transparent hover:bg-info/80",
→     "bg-info text-info-foreground border-transparent hover:bg-info hover:brightness-[1.08]",

      "bg-success text-success-foreground border-transparent hover:bg-success/80",
→     "bg-success text-success-foreground border-transparent hover:bg-success hover:brightness-[1.08]",

      "bg-accent text-muted-foreground border-transparent hover:bg-accent/80",
→     "bg-accent text-muted-foreground border-transparent hover:bg-accent hover:brightness-[1.08]",
```

(o `Edit` precisa de contexto único: a primeira e a quarta começam igual a `bg-accent …`; use a linha inteira com o
`text-foreground` e o `text-muted-foreground`, que são diferentes.) O formatador pode quebrar a linha longa de outro jeito;
`bunx biome format --write src/components/solicitacoes/statusStyle.ts` resolve.

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/solicitacoes/StatusCircle.size.test.tsx src/components/solicitacoes/StatusCircle.test.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/StaleBadge.test.tsx src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/OpenRequestItem.test.tsx`
Expected: PASS.

- [ ] **Step 5: Testes vizinhos que importam o que mudou**

Run: `grep -rl "StatusCircle\|RequestStatusBadge\|StaleBadge\|REQUEST_STATUS_STYLE\|MoveStatusButton" src test e2e` e rode cada arquivo
`*.test.ts(x)` que aparecer, em um só comando, por exemplo:
`bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestTimeline.test.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx src/components/solicitacoes/OpenRequestsNowSection.test.tsx src/components/solicitacoes/RequestsHomeCard.test.tsx src/app/themeTokens.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts`
Expected: PASS. Nenhum desses testes confere `hover:bg-*/80` (conferido por `grep -rn "/80" src/components/solicitacoes test e2e`:
só o `RequestStatusBadge.test.tsx`, já mudado no Step 1b). Se algum teste de `RequestGroupSection`/`RequestTimeline` conferir a lista de
classes do círculo por igualdade exata, ele passa a conferir pelo `toHaveClass` (a lista de classes é a mesma de hoje, só noutra
ordem).

- [ ] **Step 6: Tipos e lint**

Run: `bun run check-types` · Expected: sem erro (nenhum chamador passa `size` ainda; os de hoje continuam válidos).
Run: `bun run lint` · Expected: sem erro.

- [ ] **Step 7: `ui-registry.md` no mesmo commit**

Confira que a Task 1 criou a entrada `### StatusCircle` (o guarda `test/uiRegistryDoc.test.ts` a exige): `grep -n "^### StatusCircle" .context/ui-registry.md`.
Depois rode, um por vez (o `registry.mjs` só acrescenta ao fim do parágrafo `Histórico` da entrada):

```bash
node scripts/visual/registry.mjs StatusCircle historico "2026-12-01 — Solicitações refeita (Task 9): props \`size\` (24, 28, 30; padrão 24) e \`neutral\` (\`accent\` padrão, \`card\` troca o fundo da Solicitada por \`bg-card\`, T10). 28 é o da coluna do Quadro e 30 o do grupo da Lista, ícone de 15 e \`shrink-0\`; o 24 com \`accent\` é o desenho de antes (linha do tempo)."
node scripts/visual/registry.mjs RequestStatusBadge historico "2026-12-01 — Solicitações refeita (Task 9, SE-E22): prop \`size\` (\`md\` 24, o padrão; \`lg\` 26 para Quadro, Lista e Tabela). O Início e a passagem não passam nada e seguem em 24."
node scripts/visual/registry.mjs StaleBadge historico "2026-12-01 — Solicitações refeita (Task 9, SE-E22): prop \`size\` (\`md\` 24, o padrão; \`lg\` 26 para Quadro, Lista e Tabela). O Início e a passagem seguem em 24."
node scripts/visual/registry.mjs statusStyle historico "2026-12-01 — Solicitações refeita (Task 9, SE-E20): o hover do \`buttonClass\` vira \`hover:brightness-[1.08]\` (Lista, Quadro e preview); o \`hover:bg-<token>\` repete o fundo do repouso para vencer o \`hover:bg-primary/80\` do \`Button\` padrão."
```

Expected: `ok: <Componente> (historico)` quatro vezes. A entrada do `MoveStatusButton` não muda (o componente é o mesmo; o hover mora no
`statusStyle`).
Run: `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS.

- [ ] **Step 8: Commit**

Write `.git/sdd/visual-solicitacoes/msg-task-9.txt`:

```
feat(solicitacoes): círculo do status em 28 e 30, selos lg e hover do mover

StatusCircle ganha size (24, 28, 30) e neutral (accent ou card; o card troca
o fundo da Solicitada por bg-card, que não some no tema claro). Os selos
RequestStatusBadge e StaleBadge ganham size (md 24, o padrão; lg 26) e o
Início e a passagem continuam em 24. O hover do "Mover para…" vira
brightness(1.08), com o hover:bg do próprio token para vencer o
hover:bg-primary/80 do Button. Nenhuma tela usa os tamanhos novos ainda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run:
```bash
git add src/components/solicitacoes/StatusCircle.tsx src/components/solicitacoes/StatusCircle.size.test.tsx src/components/solicitacoes/RequestStatusBadge.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/StaleBadge.tsx src/components/solicitacoes/StaleBadge.test.tsx src/components/solicitacoes/statusStyle.ts src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/OpenRequestItem.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-9.txt
```
Expected: o `pre-commit` (check-names) passa e o commit entra. O passe de pixel de Passagens e do Início não se aplica a esta tarefa
(nenhuma peça compartilhada com a cor ou o tamanho mudou para quem já usa), mas o relatório registra que `RequestStatusBadge`,
`StaleBadge` e o hover do mover do Início (`RequestsHomeCard`) foram tocados só por prop nova e por `brightness`.

---

### C1: E2E completo com build, depois da fundação, dos dados e das peças (controlador)

**Depende de:** Task 9

- [ ] `netstat -ano | grep LISTEN` (nada na 3200 e na 54329; a 3000 é de outro projeto e não se toca).
- [ ] `bun run test:e2e` (build de produção, banco efêmero). Esperado: tudo verde, inclusive `e2e/hydration.spec.ts`,
      `e2e/touch-targets.spec.ts`, `e2e/solicitacoes.spec.ts` (a Tabela agora com 20 por página) e
      `e2e/dashboard.spec.ts:175` (a URL literal da Tabela). Vermelho: `superpowers:systematic-debugging` antes de
      corrigir; a correção volta como tarefa ao implementador da tarefa que quebrou, com revisão.
- [ ] Os pares de Passagens e do Início (o `Segmented`, o `ChipGroup`, o `FilterSheet`, o `FiltersButton`, o
      `DateRangeField`, o `UserAvatar` e os selos mudaram) ficam para o C4; aqui só o E2E.
- [ ] Ledger: `C1: E2E <n> verdes (<data>)`. O build do E2E usa a `.next` do app visual: suba o `visual:app` de novo
      antes de qualquer par.

---

### Task 10: `RequestsScope`, `RequestsPendingArea`, `ClearRequestFiltersButton`; `LoadMoreButton` no escopo; a tela dentro do escopo

**Spec:** §6, SE-E2, SE-E19 · **Redator:** R5 · **Depende de:** Task 8

**Files:**
- Create: `src/components/solicitacoes/RequestsScope.tsx`
- Create: `test/requestsScope.tsx` (o ajudante de teste: `RequestsScopeFor`, no molde do `ScopeFor` de `test/historyScope.tsx`)
- Create: `src/components/solicitacoes/RequestsScope.test.tsx`
- Modify: `src/components/solicitacoes/LoadMoreButton.tsx` (a transição do escopo; só o botão clicado diz "Carregando…")
- Modify: `src/components/solicitacoes/RequestsScreen.tsx` (a tela inteira dentro do `RequestsScope`; as visões dentro do `RequestsPendingArea`)
- Modify: `.context/ui-registry.md` (entrada nova `RequestsScope`; `Histórico` de `LoadMoreButton` e `RequestsScreen`)
- Test: `src/components/solicitacoes/LoadMoreButton.test.tsx` (casos novos), `src/components/solicitacoes/RequestsScreen.test.tsx` (casos novos)

**Interfaces:**
- Consumes: `buildRequestsHref(filters, extras)`, `defaultRequestFilters()`, `resetPaging(filters)`, `viewHrefs(filters, extras)`, tipos `RequestFilters` e `RequestView` (`@/features/requests/requestFilters`); `TransitionScope`, `useScopedTransition` (`@/components/app-shell/TransitionScope`); `PressButton`; `EMPTY_CARD_ACTION_CLASS`; `PENDING_OPACITY`, `pendingTransition` (`@/lib/motion`); `usePrefersReducedMotion`; `createNavigationHold`, `NavigationHolder` (`test/historyScope.tsx`).
- Produces (nomes do contrato): `RequestsScopeValue`, `RequestsScope({ filters, extras, children })`, `useRequestsScope()`, `RequestsPendingArea({ children })`, `ClearRequestFiltersButton({ variant: "text" | "pill" })`; e o ajudante de teste `RequestsScopeFor({ filters, sectorParam?, children })` (mais a reexportação de `createNavigationHold` e `NavigationHolder`).

Decisões da tarefa (todas explicadas no código):
- `apply` e `clear` usam `router.replace(href, { scroll: false })` (a busca e os filtros não rolam a página, README §2); `showView` usa `router.push(href)` sem opção, como um `Link`.
- `apply` parte do filtro **otimista** (dois toques seguidos somam), passa por `resetPaging` e preserva o setor (`extras.sector`).
- `clear` volta ao padrão e preserva a visão (a otimista) e o setor.
- O sheet é **um só**: o estado `sheetOpen` mora no escopo, não numa navegação, então um filtro aplicado com o sheet aberto não o fecha.
- A tela inteira (Header incluso) vai dentro do escopo, para o botão de filtros do celular do `PageHero` (Task 13) já estar dentro; os estados "sem setor ativo" e "setor inativo" ficam de fora (nada a filtrar).
- `LoadMoreButton`: `disabled` com qualquer transição do escopo pendente; o rótulo "Carregando…" só no botão clicado (um `useOptimistic(false)` ligado à transição do clique), para os outros não piscarem a cada filtro.
- O vazio "Limpar filtros" da tela continua o link de hoje até a Task 18; o `ClearRequestFiltersButton` nasce testado e ainda sem uso na tela.

- [ ] **Step 1: Criar o ajudante de teste `test/requestsScope.tsx`**

```tsx
import type { ReactNode } from "react";

import { RequestsScope } from "@/components/solicitacoes/RequestsScope";
import type { RequestFilters } from "@/features/requests/requestFilters";

// O mesmo `createNavigationHold`/`NavigationHolder` de Passagens: a navegação do Next mantém a transição
// pendente até o servidor responder, e o teste simula isso por um filho que suspende.
export { createNavigationHold, NavigationHolder } from "./historyScope";

/** O `RequestsScope` com o `extras` que a tela monta: o setor só quando há. */
export function RequestsScopeFor({
  filters,
  sectorParam = null,
  children,
}: {
  filters: RequestFilters;
  sectorParam?: string | null;
  children: ReactNode;
}) {
  return (
    <RequestsScope
      filters={filters}
      extras={sectorParam === null ? {} : { sector: sectorParam }}
    >
      {children}
    </RequestsScope>
  );
}
```

- [ ] **Step 2: Escrever o teste do escopo (falha)** — `src/components/solicitacoes/RequestsScope.test.tsx`

```tsx
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  parseRequestFilters,
  viewHrefs,
} from "@/features/requests/requestFilters";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import {
  ClearRequestFiltersButton,
  RequestsPendingArea,
  useRequestsScope,
} from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const TODAY = "2026-11-23";

function filtersFor(params: Record<string, string> = {}) {
  return parseRequestFilters(params, TODAY);
}

function Probe() {
  const {
    filters,
    apply,
    clear,
    showView,
    isPending,
    sheetOpen,
    setSheetOpen,
  } = useRequestsScope();
  return (
    <div>
      <span data-testid="status">{filters.status}</span>
      <span data-testid="busca">{filters.search}</span>
      <span data-testid="visao">{filters.view ?? "nenhuma"}</span>
      <span data-testid="pagina">{filters.page}</span>
      <span data-testid="limite">{filters.limits.requested}</span>
      <span data-testid="parada">{String(filters.stale)}</span>
      <span data-testid="pendente">{String(isPending)}</span>
      <span data-testid="sheet">{String(sheetOpen)}</span>
      <button type="button" onClick={() => apply({ status: "open" })}>
        só abertas
      </button>
      <button type="button" onClick={() => apply({ search: "rede" })}>
        buscar rede
      </button>
      <button type="button" onClick={() => apply({ stale: true })}>
        só paradas
      </button>
      <button type="button" onClick={clear}>
        limpar
      </button>
      <button type="button" onClick={() => showView("table")}>
        ver tabela
      </button>
      <button type="button" onClick={() => setSheetOpen(true)}>
        abrir sheet
      </button>
      <button type="button" onClick={() => setSheetOpen(false)}>
        fechar sheet
      </button>
    </div>
  );
}

const text = (id: string) => screen.getByTestId(id);

describe("RequestsScope", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  it("apply: o valor aparece na hora, a URL canônica vai por replace sem rolar a página e a URL vence quando o servidor responde", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor
          filters={filtersFor({ visao: "lista" })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "só abertas" }));

    expect(text("status")).toHaveTextContent("open");
    expect(text("pendente")).toHaveTextContent("true");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&status=abertas&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();

    // O servidor respondeu sem mudar os filtros: a URL (as props) vence o otimista.
    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("status")).toHaveTextContent("all");
  });

  it("apply volta ao começo: limites em 20 e página 1, e leva o setor mas nunca a página ou o limite antigos", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor
          filters={filtersFor({
            visao: "lista",
            mais_solicitada: "40",
            pagina: "3",
          })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    expect(text("pagina")).toHaveTextContent("3");
    expect(text("limite")).toHaveTextContent("40");

    await user.click(screen.getByRole("button", { name: "só abertas" }));

    const href = String(mocks.replace.mock.calls[0]?.[0]);
    expect(href).toBe(
      `/solicitacoes?visao=lista&status=abertas&setor=${SECTOR}`,
    );
    expect(href).not.toContain("pagina");
    expect(href).not.toContain("mais_");
    expect(text("pagina")).toHaveTextContent("1");
    expect(text("limite")).toHaveTextContent("20");
    await act(async () => hold.release());
  });

  it("sem setor na tela (operador) a URL não leva `setor`", async () => {
    const user = userEvent.setup();
    render(
      <MotionTree>
        <RequestsScopeFor filters={filtersFor()}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    await user.click(screen.getByRole("button", { name: "só abertas" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      "/solicitacoes?status=abertas",
      { scroll: false },
    );
    expect(String(mocks.replace.mock.calls[0]?.[0])).not.toContain("setor");
  });

  it("dois apply seguidos antes da resposta somam os dois filtros (o segundo parte do otimista, não das props)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={filtersFor({ visao: "lista" })}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "só abertas" }));
    await user.click(screen.getByRole("button", { name: "buscar rede" }));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?visao=lista&status=abertas&busca=rede",
      { scroll: false },
    );
    expect(text("status")).toHaveTextContent("open");
    expect(text("busca")).toHaveTextContent("rede");
    await act(async () => hold.release());
  });

  it("clear: volta ao padrão, preserva a visão e o setor, zera a busca e usa replace (nunca push)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor
          filters={filtersFor({
            visao: "tabela",
            status: "entregue",
            parada: "1",
            busca: "rolos",
            periodo: "30",
            pagina: "2",
          })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "limpar" }));

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(text("visao")).toHaveTextContent("table");
    expect(text("status")).toHaveTextContent("all");
    expect(text("busca")).toHaveTextContent("");
    expect(text("parada")).toHaveTextContent("false");
    expect(text("pagina")).toHaveTextContent("1");
    await act(async () => hold.release());
  });

  it("clear sem visão na URL (padrão responsivo) não inventa `visao`", async () => {
    const user = userEvent.setup();
    render(
      <MotionTree>
        <RequestsScopeFor
          filters={filtersFor({ busca: "rolos" })}
          sectorParam={SECTOR}
        >
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    await user.click(screen.getByRole("button", { name: "limpar" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?setor=${SECTOR}`,
      { scroll: false },
    );
  });

  it("showView: a visão aparece na hora e a navegação é um push com o mesmo href do seletor, mantendo os filtros e zerando a página", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.push.mockImplementation(() => hold.arm());
    const filters = filtersFor({
      visao: "lista",
      status: "abertas",
      pagina: "2",
    });
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={filters} sectorParam={SECTOR}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "ver tabela" }));

    expect(text("visao")).toHaveTextContent("table");
    expect(text("pendente")).toHaveTextContent("true");
    expect(text("pagina")).toHaveTextContent("1");
    expect(text("status")).toHaveTextContent("open");
    expect(mocks.push).toHaveBeenCalledTimes(1);
    expect(mocks.push).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&status=abertas&setor=${SECTOR}`,
    );
    expect(mocks.push).toHaveBeenCalledWith(
      viewHrefs(filters, { sector: SECTOR }).table,
    );
    expect(mocks.replace).not.toHaveBeenCalled();

    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("visao")).toHaveTextContent("list");
  });

  it("o sheet é um só e a navegação não o fecha: aplicar um filtro com ele aberto o mantém aberto", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={filtersFor({ visao: "lista" })}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    expect(text("sheet")).toHaveTextContent("false");

    await user.click(screen.getByRole("button", { name: "abrir sheet" }));
    expect(text("sheet")).toHaveTextContent("true");

    await user.click(screen.getByRole("button", { name: "só paradas" }));
    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("sheet")).toHaveTextContent("true");

    await user.click(screen.getByRole("button", { name: "fechar sheet" }));
    expect(text("sheet")).toHaveTextContent("false");
  });

  it("começa sem pendência", () => {
    render(
      <MotionTree>
        <RequestsScopeFor filters={filtersFor()}>
          <Probe />
        </RequestsScopeFor>
      </MotionTree>,
    );
    expect(text("pendente")).toHaveTextContent("false");
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("useRequestsScope fora do escopo lança um erro que diz o que faltou", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/RequestsScope/);
    spy.mockRestore();
  });
});

describe("RequestsPendingArea", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });
  afterEach(() => {
    restoreMedia();
  });

  const area = (container: HTMLElement) =>
    container.querySelector<HTMLElement>(
      '[data-slot="requests-pending-area"]',
    );

  function Screen() {
    return (
      <RequestsScopeFor filters={filtersFor({ visao: "lista" })}>
        <Probe />
        <RequestsPendingArea>
          <p>as solicitações</p>
        </RequestsPendingArea>
      </RequestsScopeFor>
    );
  }

  it("no HTML do servidor está opaca, sem data-pending e sem aviso (nada anima na carga)", () => {
    const html = renderToString(<Screen />);
    expect(html).not.toContain("data-pending");
    expect(html).toContain("opacity:1");
    expect(html).toContain("as solicitações");
  });

  it("enquanto a transição está pendente: data-pending, o conteúdo continua na tela, a opacidade vai de 1 a .6 passando por um valor no meio, e volta ao terminar", async () => {
    restoreMedia = stubReducedMotion(false);
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    const { container } = render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <Screen />
      </MotionTree>,
    );
    const node = area(container) as HTMLElement;
    expect(node).not.toHaveAttribute("data-pending");
    expect(node.style.opacity).toBe("1");

    const seen = await recordStyle(node, "opacity", 500, () =>
      fireEvent.click(screen.getByRole("button", { name: "só abertas" })),
    );

    expect(node).toHaveAttribute("data-pending");
    expect(screen.getByText("as solicitações")).toBeInTheDocument();
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    const between = seen.filter((value) => value !== "1" && value !== "0.6");
    expect(between.length).toBeGreaterThan(0);
    expect(
      screen.getByText("Atualizando solicitações", { selector: "span" }),
    ).toBeInTheDocument();

    await act(async () => hold.release());
    await waitFor(() => expect(node).not.toHaveAttribute("data-pending"));
    await waitFor(() => expect(node.style.opacity).toBe("1"));
  });

  it("com movimento reduzido a opacidade troca na hora: só o primeiro e o último valor", async () => {
    restoreMedia = stubReducedMotion(true);
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    const { container } = render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <Screen />
      </MotionTree>,
    );
    const node = area(container) as HTMLElement;

    const seen = await recordStyle(node, "opacity", 300, () =>
      fireEvent.click(screen.getByRole("button", { name: "só abertas" })),
    );

    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    expect(seen.every((value) => value === "1" || value === "0.6")).toBe(true);
    await act(async () => hold.release());
  });

  it("a mudança de visão também deixa a área pendente", async () => {
    restoreMedia = stubReducedMotion(false);
    const hold = createNavigationHold();
    mocks.push.mockImplementation(() => hold.arm());
    const { container } = render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <Screen />
      </MotionTree>,
    );
    fireEvent.click(screen.getByRole("button", { name: "ver tabela" }));
    await waitFor(() =>
      expect(area(container)).toHaveAttribute("data-pending"),
    );
    await act(async () => hold.release());
  });

  it("sem pendência o aviso fica vazio (a região existe antes da mudança)", () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <Screen />
      </MotionTree>,
    );
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect(live).toHaveTextContent("");
  });
});

describe("ClearRequestFiltersButton", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  function withFilters(variant: "text" | "pill") {
    return render(
      <MotionTree>
        <RequestsScopeFor
          filters={filtersFor({ visao: "lista", status: "abertas" })}
          sectorParam={SECTOR}
        >
          <ClearRequestFiltersButton variant={variant} />
        </RequestsScopeFor>
      </MotionTree>,
    );
  }

  it("variante text: botão (não link) de 44px, X de 14px, muted-foreground com hover foreground", () => {
    withFilters("text");
    const button = screen.getByRole("button", { name: "Limpar filtros" });
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
    expect(button).toHaveClass(
      "h-11",
      "gap-1.5",
      "px-3.5",
      "text-muted-foreground",
      "hover:text-foreground",
      "focus-visible:outline-solid",
    );
    const icon = button.querySelector("svg");
    expect(icon).toHaveClass("size-3.5");
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("variante pill: botão primário de 48px do vazio", () => {
    withFilters("pill");
    const button = screen.getByRole("button", { name: "Limpar filtros" });
    expect(button).toHaveClass("h-12", "bg-primary");
    expect(button).toHaveAttribute("type", "button");
  });

  it.each([
    "text",
    "pill",
  ] as const)("%s: clicar chama replace uma vez com o padrão, a visão e o setor", async (variant) => {
    withFilters(variant);
    await userEvent.click(
      screen.getByRole("button", { name: "Limpar filtros" }),
    );
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("funciona pelo teclado (Enter)", async () => {
    const user = userEvent.setup();
    withFilters("text");
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Limpar filtros" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestsScope.test.tsx` · Expected: FAIL com `Failed to resolve import "./RequestsScope"` (o módulo ainda não existe).

- [ ] **Step 4: Implementar `src/components/solicitacoes/RequestsScope.tsx`**

```tsx
"use client";

import { X } from "lucide-react";
import * as m from "motion/react-m";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useOptimistic,
  useState,
} from "react";

import { EMPTY_CARD_ACTION_CLASS } from "@/components/app-shell/EmptyCard";
import {
  TransitionScope,
  useScopedTransition,
} from "@/components/app-shell/TransitionScope";
import { PressButton } from "@/components/motion/PressButton";
import {
  buildRequestsHref,
  defaultRequestFilters,
  type RequestFilters,
  type RequestView,
  resetPaging,
  viewHrefs,
} from "@/features/requests/requestFilters";
import { PENDING_OPACITY, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Extras = { sector?: string };

export type RequestsScopeValue = {
  /** Os filtros que a tela mostra: o otimista enquanto a URL nova não chegou. */
  filters: RequestFilters;
  /** Aplica uma mudança: o valor aparece na hora e a URL (`replace`) vai atrás, de volta à primeira página. */
  apply: (patch: Partial<RequestFilters>) => void;
  /** Volta ao padrão, preservando a visão e o setor. */
  clear: () => void;
  /** Troca a visão: aparece na hora e navega com `push` (é uma página nova, como o link do seletor). */
  showView: (view: RequestView) => void;
  /** Filtro, busca, visão, setor ou "Carregar mais" esperando o servidor. */
  isPending: boolean;
  /** O sheet de filtros: um só, aberto pelo botão do celular ou pela pílula do desktop. */
  sheetOpen: boolean;
  setSheetOpen: (open: boolean) => void;
};

const RequestsScopeContext = createContext<RequestsScopeValue | null>(null);

function RequestsScopeState({
  filters,
  extras,
  children,
}: {
  filters: RequestFilters;
  extras: Extras;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useScopedTransition();
  // O valor otimista dura só até a transição acabar; depois valem as props do servidor (a URL vence).
  const [optimistic, setOptimistic] = useOptimistic(
    filters,
    (_current: RequestFilters, next: RequestFilters) => next,
  );
  // O sheet não é navegação: aplicar um filtro com ele aberto não o fecha.
  const [sheetOpen, setSheetOpen] = useState(false);
  const sector = extras.sector;

  const replaceWith = useCallback(
    (next: RequestFilters) => {
      const href = buildRequestsHref(
        next,
        sector === undefined ? {} : { sector },
      );
      startTransition(() => {
        setOptimistic(next);
        // Filtro e busca não rolam a página (README §2) e não enchem o histórico (T5).
        router.replace(href, { scroll: false });
      });
    },
    [sector, router, startTransition, setOptimistic],
  );

  const apply = useCallback(
    (patch: Partial<RequestFilters>) => {
      // Sobre o otimista, nunca sobre as props: dois toques seguidos somam os dois filtros.
      replaceWith(resetPaging({ ...optimistic, ...patch }));
    },
    [optimistic, replaceWith],
  );

  const clear = useCallback(() => {
    replaceWith({ ...defaultRequestFilters(), view: optimistic.view });
  }, [optimistic.view, replaceWith]);

  const showView = useCallback(
    (view: RequestView) => {
      const next = resetPaging({ ...optimistic, view });
      // Os mesmos hrefs do seletor de visão (links): mantêm os filtros e zeram a paginação.
      const href = viewHrefs(
        optimistic,
        sector === undefined ? {} : { sector },
      )[view];
      startTransition(() => {
        setOptimistic(next);
        router.push(href);
      });
    },
    [optimistic, sector, router, startTransition, setOptimistic],
  );

  const value = useMemo<RequestsScopeValue>(
    () => ({
      filters: optimistic,
      apply,
      clear,
      showView,
      isPending,
      sheetOpen,
      setSheetOpen,
    }),
    [optimistic, apply, clear, showView, isPending, sheetOpen],
  );
  return (
    <RequestsScopeContext value={value}>{children}</RequestsScopeContext>
  );
}

/**
 * O escopo de Solicitações (spec §6, SE-E2), no molde do `HistoryScope` de Passagens: guarda o filtro
 * otimista e a transição que a busca, o sheet, as pílulas, o seletor de setor, o seletor de visão e o
 * "Carregar mais" compartilham. As partes de servidor (o quadro, a lista, a tabela) entram como
 * `children` e continuam Server Components. Não desenha nada.
 */
export function RequestsScope({
  filters,
  extras,
  children,
}: {
  filters: RequestFilters;
  extras: Extras;
  children: ReactNode;
}) {
  return (
    <TransitionScope>
      <RequestsScopeState filters={filters} extras={extras}>
        {children}
      </RequestsScopeState>
    </TransitionScope>
  );
}

export function useRequestsScope(): RequestsScopeValue {
  const value = useContext(RequestsScopeContext);
  if (value === null) {
    throw new Error("useRequestsScope só funciona dentro de um RequestsScope");
  }
  return value;
}

/**
 * Envolve as visões (Quadro, Lista, Tabela e o vazio): enquanto o servidor responde (filtro, busca,
 * setor, visão ou "Carregar mais"), a área fica a .6 (`data-pending`). `initial={false}`: no HTML do
 * servidor e na hidratação ela já está opaca, nada anima na carga. Só a `opacity` é do Motion; com
 * movimento reduzido a troca é na hora. O aviso para leitor de tela mora aqui, sempre montado.
 */
export function RequestsPendingArea({ children }: { children: ReactNode }) {
  const { isPending } = useRequestsScope();
  const reduce = usePrefersReducedMotion();
  return (
    <>
      <m.div
        data-slot="requests-pending-area"
        data-pending={isPending ? "" : undefined}
        initial={false}
        animate={{ opacity: isPending ? PENDING_OPACITY : 1 }}
        transition={pendingTransition(reduce)}
      >
        {children}
      </m.div>
      <span className="sr-only" aria-live="polite">
        {isPending ? "Atualizando solicitações" : ""}
      </span>
    </>
  );
}

/**
 * "Limpar filtros": um botão (não um link) que usa o `clear` do escopo, ou seja, `router.replace`.
 * `text` é o da barra (44px, texto); `pill` é o do vazio (48px, primário).
 */
export function ClearRequestFiltersButton({
  variant,
}: {
  variant: "text" | "pill";
}) {
  const { clear } = useRequestsScope();
  if (variant === "pill") {
    return (
      <PressButton
        type="button"
        onClick={clear}
        className={EMPTY_CARD_ACTION_CLASS}
      >
        Limpar filtros
      </PressButton>
    );
  }
  return (
    <PressButton
      type="button"
      onClick={clear}
      className="inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 font-heading text-sm leading-[normal] font-bold text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
    >
      <X aria-hidden="true" className="size-3.5" />
      Limpar filtros
    </PressButton>
  );
}
```

- [ ] **Step 5: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestsScope.test.tsx` · Expected: PASS (todos os casos; o de "fora do escopo" imprime o erro esperado, silenciado pelo `spyOn`).

- [ ] **Step 6: Casos novos do `LoadMoreButton` (falham)** — em `src/components/solicitacoes/LoadMoreButton.test.tsx`:

Troque o cabeçalho do arquivo (imports e o mock) por:

```tsx
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { parseRequestFilters } from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import { LoadMoreButton } from "./LoadMoreButton";
import { useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));
```

E acrescente, no fim do arquivo (depois do `describe("LoadMoreButton", …)` que já existe), este bloco:

```tsx
describe("LoadMoreButton dentro do RequestsScope", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  function Probe() {
    const { isPending, apply } = useRequestsScope();
    return (
      <div>
        <span data-testid="pendente">{String(isPending)}</span>
        <button type="button" onClick={() => apply({ status: "open" })}>
          só abertas
        </button>
      </div>
    );
  }

  function renderInScope() {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        <RequestsScopeFor filters={parseRequestFilters({}, "2026-11-23")}>
          <Probe />
          <LoadMoreButton
            href="/solicitacoes?mais_solicitada=40"
            shown={20}
            total={45}
          />
          <LoadMoreButton
            href="/solicitacoes?mais_entregue=40"
            shown={20}
            total={30}
          />
        </RequestsScopeFor>
      </>,
    );
    return hold;
  }

  it("o clique usa a transição do escopo: a tela fica pendente, só o botão clicado diz Carregando… e o outro fica desabilitado", async () => {
    const user = userEvent.setup();
    const hold = renderInScope();

    await user.click(screen.getAllByRole("button", { name: "Carregar mais" })[0]);

    expect(screen.getByTestId("pendente")).toHaveTextContent("true");
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?mais_solicitada=40",
      { scroll: false },
    );
    const clicked = screen.getByRole("button", { name: "Carregando…" });
    expect(clicked).toBeDisabled();
    const other = screen.getByRole("button", { name: "Carregar mais" });
    expect(other).toBeDisabled();

    await act(async () => hold.release());
    await waitFor(() =>
      expect(screen.getByTestId("pendente")).toHaveTextContent("false"),
    );
    expect(screen.queryByRole("button", { name: "Carregando…" })).toBeNull();
    for (const button of screen.getAllByRole("button", {
      name: "Carregar mais",
    })) {
      expect(button).toBeEnabled();
    }
  });

  it("um filtro pendente no escopo desabilita os dois botões sem trocar o rótulo de nenhum", async () => {
    const user = userEvent.setup();
    const hold = renderInScope();

    await user.click(screen.getByRole("button", { name: "só abertas" }));

    expect(screen.getByTestId("pendente")).toHaveTextContent("true");
    const buttons = screen.getAllByRole("button", { name: "Carregar mais" });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) expect(button).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Carregando…" })).toBeNull();

    await act(async () => hold.release());
  });
});
```

(Os três casos que já existem no arquivo ficam como estão: eles provam o `LoadMoreButton` fora do escopo, com a transição local.)

- [ ] **Step 7: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/LoadMoreButton.test.tsx` · Expected: FAIL: no primeiro caso novo, `isPending` do escopo fica `"false"` depois do clique (o botão ainda usa o `useTransition` local), e o segundo caso novo vê os botões `enabled`.

- [ ] **Step 8: Implementar o `LoadMoreButton` no escopo** — substitua o arquivo `src/components/solicitacoes/LoadMoreButton.tsx` inteiro:

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useOptimistic } from "react";

import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import { Button } from "@/components/ui/button";

// "Carregar mais" cresce o limite da coluna pela URL (?mais_<status>=N) sem
// rolar a página; `shown de total` vem do servidor. Continua um botão com
// `router.replace` (e não um `Link`, P50 item 2): um `Link` não participaria da
// transição, e a coluna não ficaria a .6. Dentro do `RequestsScope` a
// transição é a da tela inteira (a mesma do filtro, da busca e do setor);
// fora dele (testes, outras telas) é uma transição local, como antes.
export function LoadMoreButton({
  href,
  shown,
  total,
}: {
  href: string;
  shown: number;
  total: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useScopedTransition();
  // `true` só enquanto a transição deste clique dura (o valor otimista volta sozinho): só o botão
  // clicado diz "Carregando…"; os outros, e o de um filtro pendente, só ficam desabilitados.
  const [clicked, setClicked] = useOptimistic(false);

  return (
    <div className="flex flex-col items-center gap-1">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(() => {
            setClicked(true);
            router.replace(href, { scroll: false });
          })
        }
      >
        {clicked ? "Carregando…" : "Carregar mais"}
      </Button>
      <p
        aria-live="polite"
        className="text-xs text-muted-foreground tabular-nums"
      >
        {shown} de {total}
      </p>
    </div>
  );
}
```

- [ ] **Step 9: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestBoard.test.tsx` · Expected: PASS (os quatro últimos importam o `LoadMoreButton` e já mockam `next/navigation`; nenhuma asserção deles muda).

- [ ] **Step 10: Casos novos do `RequestsScreen` (falham)** — em `src/components/solicitacoes/RequestsScreen.test.tsx`, ache o fim do arquivo (o último `it`, "admin: o item vale no escopo escolhido (setor ou todos)") e troque estas três linhas finais:

```tsx
    expect(screen.getByText("Pede o do setor")).toBeInTheDocument();
    expect(screen.getByLabelText("Item")).toHaveValue("all");
  });
});
```

por:

```tsx
    expect(screen.getByText("Pede o do setor")).toBeInTheDocument();
    expect(screen.getByLabelText("Item")).toHaveValue("all");
  });

  it("as visões ficam dentro da área pendente (a .6 enquanto o servidor responde); cabeçalho, filtros e seletor de visão ficam fora, e o aviso mora logo depois", async () => {
    const { sector, ana, doca } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      description: "Rolos para a doca",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    const area = document.querySelector<HTMLElement>(
      '[data-slot="requests-pending-area"]',
    );
    expect(area).not.toBeNull();
    const pending = area as HTMLElement;
    expect(
      within(pending).getByRole("link", { name: "Rolos para a doca" }),
    ).toBeInTheDocument();
    expect(pending).not.toHaveAttribute("data-pending");
    expect(pending.style.opacity).toBe("1");
    for (const outside of [
      screen.getByRole("heading", { level: 1, name: "Solicitações" }),
      screen.getByRole("form", { name: "Filtros das solicitações" }),
      screen.getByRole("navigation", { name: "Visão" }),
    ]) {
      expect(pending.contains(outside)).toBe(false);
    }
    const live = pending.nextElementSibling;
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveTextContent("");
  });

  it("o vazio filtrado também fica dentro da área pendente", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "nada disso" });

    const area = document.querySelector<HTMLElement>(
      '[data-slot="requests-pending-area"]',
    );
    expect(area).not.toBeNull();
    expect(
      within(area as HTMLElement).getByText(
        "Nenhuma solicitação com esses filtros.",
      ),
    ).toBeInTheDocument();
  });

  it("sem setor ativo e com setor inativo não há o que filtrar: nenhuma área pendente", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    admin();
    await renderScreen();
    expect(screen.getByText("Nenhum setor ativo.")).toBeInTheDocument();
    expect(
      document.querySelector('[data-slot="requests-pending-area"]'),
    ).toBeNull();
    cleanup();

    const sector = await insertSector(db, "Setor Inativo", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
    });
    operator(sector.id, ana.id);
    await renderScreen();
    expect(screen.getByText("Seu setor está inativo.")).toBeInTheDocument();
    expect(
      document.querySelector('[data-slot="requests-pending-area"]'),
    ).toBeNull();
  });
});
```

- [ ] **Step 11: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestsScreen.test.tsx -t "área pendente"` · Expected: FAIL (`expect(area).not.toBeNull()`: a tela ainda não tem o `RequestsPendingArea`). O terceiro caso passa já (nada muda nos estados sem setor); ele é a trava de que o escopo não entra neles.

- [ ] **Step 12: Ligar a tela ao escopo** — em `src/components/solicitacoes/RequestsScreen.tsx`:

(a) Acrescente o import depois do de `RequestViewSwitcher`:

```tsx
import { RequestViewSwitcher } from "./RequestViewSwitcher";
import { RequestsPendingArea, RequestsScope } from "./RequestsScope";
```

(b) Troque o `return` final da função `RequestsScreen` (do `return (` que abre `<div className="flex flex-col gap-6">` com `<Header` até o `);` que fecha a função) por:

```tsx
  return (
    <RequestsScope filters={filters} extras={extras}>
      <div className="flex flex-col gap-6">
        <Header
          subtitle={subtitle}
          action={
            <NewRequestDialog
              sectors={formSectors}
              initialSectorId={initialSectorId}
              choices={choices}
              originRef={null}
            />
          }
        />
        {picker}
        <RequestFiltersForm
          key={buildRequestsHref(filters, extras)}
          filters={formFilters}
          destinations={destinations}
          creators={creators}
          items={items}
          sectorParam={sectorParam}
        />
        {shownView === null ? (
          <>
            <RequestViewSwitcher
              current="list"
              hrefs={hrefs}
              className="md:hidden"
            />
            <RequestViewSwitcher
              current="board"
              hrefs={hrefs}
              className="hidden md:flex"
            />
          </>
        ) : (
          <RequestViewSwitcher current={shownView} hrefs={hrefs} />
        )}
        <RequestsPendingArea>{body}</RequestsPendingArea>
      </div>
    </RequestsScope>
  );
```

(O formulário de hoje, o `key` e o `formFilters` ficam até a Task 13; só o invólucro e a área pendente entram agora.)

- [ ] **Step 13: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestsScreen.test.tsx` · Expected: PASS (os 33 casos de hoje, que não olham o invólucro, mais os 3 novos).

- [ ] **Step 14: Registrar no `ui-registry.md`** (mesmo commit)

(a) Entrada nova antes de `### useRequestMove`, com `Edit` em `.context/ui-registry.md`:

`old_string`: `### useRequestMove`

`new_string`:

```
### RequestsScope
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestsScope.tsx` (`"use client"`)
- **Propósito:** o retorno imediato dos filtros de Solicitações (SE-E2): a escolha aparece na hora e as visões ficam a .6 até o servidor responder. É o `HistoryScope` de Passagens para a tela de Solicitações.
- **Como funciona:** `RequestsScope({ filters, extras, children })` envolve a tela inteira (o cabeçalho, o seletor de setor, a busca, o seletor de visão e as visões) dentro de um `TransitionScope` e guarda `useOptimistic(filters, (_, next) => next)`. `useRequestsScope()` devolve `{ filters, apply, clear, showView, isPending, sheetOpen, setSheetOpen }`: `filters` é o otimista (a URL vence quando o servidor devolve outro valor); `apply(patch)` calcula `resetPaging({ ...otimista, ...patch })` (dois toques seguidos somam; volta à página 1 e aos limites de 20) e, numa **única** `startTransition`, faz `setOptimistic` e `router.replace(buildRequestsHref(next, extras), { scroll: false })`; `clear()` é o padrão com a visão otimista preservada (e o setor, por `extras`); `showView(view)` põe a visão na hora e faz `router.push(viewHrefs(...)[view])`, o mesmo href do link do seletor. `sheetOpen` é estado do escopo (um sheet só, aberto pelo botão do celular ou pela pílula do desktop; navegar não o fecha). `RequestsPendingArea` é um `m.div` (`data-slot="requests-pending-area"`, `data-pending` quando pendente) com `initial={false}` e `opacity` 1 ↔ `PENDING_OPACITY` (.6) pelo `pendingTransition` (movimento reduzido: troca na hora); o aviso `aria-live` "Atualizando solicitações" mora ao lado, sempre montado. `ClearRequestFiltersButton` é o "Limpar filtros" como botão com `clear`: `text` (44px, `X` de 14px, `muted-foreground`, hover `foreground`) na barra e `pill` (48px primário, `EMPTY_CARD_ACTION_CLASS`) no vazio. As partes de servidor entram como `children`. "Ver N" e os subtítulos seguem o total do servidor.
- **Usa:** `TransitionScope`, `useOptimistic`, `buildRequestsHref`, `viewHrefs`, `resetPaging`, `m` do Motion, `PENDING_OPACITY`, `pendingTransition`, `usePrefersReducedMotion`, `PressButton`, `EMPTY_CARD_ACTION_CLASS`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 10). A tela ainda usa o formulário de hoje (a Task 13 o troca pela barra e pelo sheet); o vazio ainda usa o link "Limpar filtros" (a Task 18 passa ao `ClearRequestFiltersButton pill`).

### useRequestMove
```

(b) `Histórico` das duas entradas que mudam (o script edita só a entrada nomeada):

```
node scripts/visual/registry.mjs LoadMoreButton troca '`useTransition` + `router.replace(href, { scroll: false })`' '`useScopedTransition` (a transição do `RequestsScope`; fora dele, uma local) + `router.replace(href, { scroll: false })`; `disabled` com qualquer transição do escopo pendente e só o botão clicado diz "Carregando…" (um `useOptimistic(false)` ligado à transição do clique)'
node scripts/visual/registry.mjs LoadMoreButton historico '2026-12-01 — Solicitações refeita (Task 10): usa a transição do RequestsScope (a coluna fica a .6 junto com a tela); continua botão com router.replace (P50 item 2 recusado: um Link não participaria da transição).'
node scripts/visual/registry.mjs RequestsScreen historico '2026-12-01 — Solicitações refeita (Task 10): a tela inteira vai dentro do RequestsScope e as visões dentro do RequestsPendingArea (a .6 enquanto o servidor responde); os estados sem setor ativo e com setor inativo ficam fora. O formulário de hoje continua até a Task 13.'
```

- [ ] **Step 15: Formatar, tipos, lint e os guardas** — Run, nesta ordem:
  1. `bunx biome check --write src/components/solicitacoes/RequestsScope.tsx src/components/solicitacoes/RequestsScope.test.tsx src/components/solicitacoes/LoadMoreButton.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestsScreen.tsx src/components/solicitacoes/RequestsScreen.test.tsx test/requestsScope.tsx` (ordena os imports e quebra linhas; só esses arquivos)
  2. `bun run check-types` · Expected: sem erro.
  3. `bun run lint` · Expected: sem erro.
  4. `bunx vitest run src/components/solicitacoes/RequestsScope.test.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/app/motionUsage.test.ts src/app/rawColors.test.ts test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS (`motionUsage` e `rawColors` provam que o escopo só usa tokens e `m`; `uiRegistryDoc` prova que `RequestsScope` está no catálogo).
  5. `grep -rl "LoadMoreButton\|RequestsScreen" src test e2e` e conferir que nenhum outro arquivo monta `LoadMoreButton` sem mock de `next/navigation` (só os testes acima o montam).

- [ ] **Step 16: Commit** — gravar a mensagem com **Write** em `.git/sdd/visual-solicitacoes/msg-task-10.txt`:

```
feat(solicitacoes): o escopo otimista da tela de Solicitações

RequestsScope (filtros otimistas, apply, clear, showView e um sheet só),
RequestsPendingArea (as visões a .6 enquanto o servidor responde) e
ClearRequestFiltersButton, no molde do HistoryScope de Passagens. O
LoadMoreButton passa a usar a transição do escopo e a tela inteira vai dentro
dele. O formulário de hoje continua até a Task 13.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestsScope.tsx src/components/solicitacoes/RequestsScope.test.tsx src/components/solicitacoes/LoadMoreButton.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestsScreen.tsx src/components/solicitacoes/RequestsScreen.test.tsx test/requestsScope.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-10.txt` (o `pre-commit` roda o `check-names`; um achado é texto a trocar).

---

### Task 11: `RequestSearch` e `ActiveFilterChips` (peças; ainda fora da tela)

**Spec:** §6.2, SE-E8, SE-E9 · **Redator:** R5 · **Depende de:** Task 8, Task 10

**Files:**
- Create: `src/components/solicitacoes/RequestSearch.tsx`
- Create: `src/components/solicitacoes/ActiveFilterChips.tsx`
- Create: `src/components/solicitacoes/RequestSearch.test.tsx`
- Create: `src/components/solicitacoes/ActiveFilterChips.test.tsx`
- Modify: `.context/ui-registry.md` (duas entradas novas)

**Interfaces:**
- Consumes: `useRequestsScope()`, `RequestsScopeFor` e o ajudante de teste (Task 10); `SEARCH_DEBOUNCE_MS` (Task 7), `SEARCH_MAX_LENGTH`; `normalizeSearch`; `useDebouncedCommit`; `activeRequestFilters(filters, choices): ActiveFilter[]` e `RequestFilterChoices` (Task 8); `PressButton`, `PRESS_SCALE_ICON`; `Tooltip`.
- Produces (nomes do contrato): `RequestSearch({ className? })` e `ActiveFilterChips({ choices })` (devolve um fragmento de botões, ou `null` sem filtro ativo; o pai, a barra da Task 13, é a linha `flex-wrap` com gap 10 e esconde as pílulas abaixo de 860).

Decisões da tarefa:
- Texto **local**; o `useDebouncedCommit` (chave = o texto) liga só quando o texto normalizado difere do filtro do escopo (nada a enviar no mount nem depois que a URL já tem o valor). Enter envia na hora; o X limpa na hora (cancela a pausa) e devolve o foco ao campo (o botão some).
- A URL é a fonte: quando `filters.search` muda por fora (Limpar filtros, a pílula, o servidor), o campo o acompanha, **a não ser** que o texto normalizado já seja esse valor (assim "rede " não perde o espaço que a pessoa acabou de digitar quando o otimista chega como "rede").
- Campo cru (`<input type="search">`), não o `Input`: a pílula inteira é o campo (fundo `card`, 300×44; no celular 100%×48, 16px para o iOS não dar zoom). A cruz nativa do WebKit é escondida (a nossa tem tooltip e alvo de 44).
- O X: 28 no desktop; abaixo de 860 o botão é de 44 e o círculo de 28 continua no mesmo lugar (margem negativa). O foco do campo aparece como anel na pílula (`has-[input:focus]`), e o do X é o dele.
- A pílula de filtro ativo é um `PressButton` de 44 sem animação de entrada (nada anima na carga); o `aria-label` é o do puro.

- [ ] **Step 1: Escrever o teste da busca (falha)** — `src/components/solicitacoes/RequestSearch.test.tsx`

```tsx
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_MAX_LENGTH,
} from "@/features/requests/limits";
import { parseRequestFilters } from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import { RequestSearch } from "./RequestSearch";
import { useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const TODAY = "2026-11-23";

function Probe() {
  const { filters, apply } = useRequestsScope();
  return (
    <div>
      <span data-testid="busca">{filters.search}</span>
      <button type="button" onClick={() => apply({ search: "" })}>
        limpar de fora
      </button>
      <button type="button" onClick={() => apply({ search: "fita" })}>
        buscar de fora
      </button>
    </div>
  );
}

function renderSearch(
  params: Record<string, string> = { visao: "lista" },
  sector: string | null = SECTOR,
) {
  const hold = createNavigationHold();
  mocks.replace.mockImplementation(() => hold.arm());
  render(
    <TooltipProvider>
      <NavigationHolder hold={hold} />
      <RequestsScopeFor
        filters={parseRequestFilters(params, TODAY)}
        sectorParam={sector}
      >
        <RequestSearch />
        <Probe />
      </RequestsScopeFor>
    </TooltipProvider>,
  );
  return hold;
}

const input = () => screen.getByRole("searchbox", { name: "Busca" });
const typeText = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const lastBusca = () => {
  const href = String(mocks.replace.mock.calls.at(-1)?.[0]);
  return new URL(href, "http://closery.test").searchParams.get("busca");
};

describe("RequestSearch — estrutura", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("é um campo de busca com nome Busca, o placeholder do protótipo, limite de 80 e sem autocompletar; começa com o valor da URL", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    const field = input();
    expect(field).toHaveAttribute("type", "search");
    expect(field).toHaveAttribute("placeholder", "Descrição ou destino");
    expect(field).toHaveAttribute("maxlength", String(SEARCH_MAX_LENGTH));
    expect(field).toHaveAttribute("autocomplete", "off");
    expect(field).toHaveValue("rolos");
  });

  it("sem busca na URL o campo começa vazio e não há X", () => {
    renderSearch();
    expect(input()).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
  });

  it("a pílula é 300×44 no desktop e 100%×48 no celular, em card; o campo tem 15px e 16px no celular (o iOS não dá zoom)", () => {
    renderSearch();
    const pill = document.querySelector('[data-slot="request-search"]');
    expect(pill).toHaveClass(
      "h-11",
      "w-[300px]",
      "max-md:h-12",
      "max-md:w-full",
      "rounded-full",
      "bg-card",
    );
    expect(input()).toHaveClass("text-[15px]", "max-md:text-base");
    const icon = pill?.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-[17px]", "text-muted-foreground");
  });

  it("className do pai se soma à pílula", () => {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <TooltipProvider>
        <RequestsScopeFor filters={parseRequestFilters({}, TODAY)}>
          <RequestSearch className="mb-2" />
        </RequestsScopeFor>
      </TooltipProvider>,
    );
    expect(document.querySelector('[data-slot="request-search"]')).toHaveClass(
      "mb-2",
      "h-11",
    );
  });

  it("o X de limpar tem 28px no desktop e 44px de área no celular, com o círculo de 28 por dentro e o ícone decorativo", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    const clear = screen.getByRole("button", { name: "Limpar busca" });
    expect(clear).toHaveClass("size-7", "max-md:size-11");
    expect(clear).toHaveAttribute("type", "button");
    const circle = clear.querySelector("span");
    expect(circle).toHaveClass("size-7", "rounded-full", "bg-accent");
    expect(clear.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("o HTML do servidor já traz o valor da URL e não quebra sem navegador (nada de largura nem matchMedia no render)", () => {
    const html = renderToString(
      <TooltipProvider>
        <RequestsScopeFor
          filters={parseRequestFilters({ busca: "rolos" }, TODAY)}
        >
          <RequestSearch />
        </RequestsScopeFor>
      </TooltipProvider>,
    );
    expect(html).toContain('value="rolos"');
    expect(html).not.toContain("autofocus");
  });
});

describe("RequestSearch — digitar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.replace.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("não navega antes da pausa e navega uma vez depois dela, com replace, sem rolar a página e levando a visão e o setor", () => {
    renderSearch();
    typeText("rede");
    wait(SEARCH_DEBOUNCE_MS - 1);
    expect(mocks.replace).not.toHaveBeenCalled();

    wait(1);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&busca=rede&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getByTestId("busca")).toHaveTextContent("rede");
  });

  it("digitar de novo reinicia a pausa: só a última busca vai", () => {
    renderSearch();
    typeText("re");
    wait(200);
    typeText("rede");
    wait(200);
    expect(mocks.replace).not.toHaveBeenCalled();
    wait(100);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(lastBusca()).toBe("rede");
  });

  it("a busca soma com os outros filtros e volta à primeira página", () => {
    renderSearch({
      visao: "lista",
      status: "abertas",
      mais_solicitada: "40",
      pagina: "2",
    });
    typeText("rede");
    wait(SEARCH_DEBOUNCE_MS);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&status=abertas&busca=rede&setor=${SECTOR}`,
      { scroll: false },
    );
  });

  it("normaliza antes de enviar: espaços repetidos e nas pontas", () => {
    renderSearch();
    typeText("  Fita   azul ");
    wait(SEARCH_DEBOUNCE_MS);
    expect(lastBusca()).toBe("Fita azul");
  });

  it("só espaços não navega (a busca normalizada continua vazia)", () => {
    renderSearch();
    typeText("     ");
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("acima do limite, o que vai à URL é cortado em 80 caracteres", () => {
    renderSearch();
    typeText("a".repeat(SEARCH_MAX_LENGTH + 20));
    wait(SEARCH_DEBOUNCE_MS);
    expect(lastBusca()).toHaveLength(SEARCH_MAX_LENGTH);
  });

  it("no mount, com busca na URL, não navega (nada a enviar)", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("voltar ao texto que já está na URL não navega", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    typeText("rolo");
    typeText("rolos");
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("Enter envia na hora e a pausa não envia de novo", () => {
    renderSearch();
    typeText("rede");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(lastBusca()).toBe("rede");

    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });

  it("Enter sem mudança não navega", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("o X aparece com texto, limpa na hora (sem esperar a pausa), esvazia o campo e devolve o foco a ele", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=lista&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
    expect(screen.getByTestId("busca")).toHaveTextContent("");
  });

  it("o X cancela a pausa pendente: quem digitou e desistiu não navega", () => {
    renderSearch();
    typeText("rede");
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(input()).toHaveValue("");
  });

  it("uma busca que mudou por fora (Limpar filtros, a pílula) esvazia ou troca o campo", () => {
    renderSearch({ visao: "lista", busca: "rolos" });
    expect(input()).toHaveValue("rolos");

    fireEvent.click(screen.getByRole("button", { name: "limpar de fora" }));
    expect(input()).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: "buscar de fora" }));
    expect(input()).toHaveValue("fita");
  });

  it("o espaço que acabou de ser digitado não é apagado quando o otimista chega normalizado", () => {
    renderSearch();
    typeText("rede ");
    wait(SEARCH_DEBOUNCE_MS);
    expect(lastBusca()).toBe("rede");
    expect(screen.getByTestId("busca")).toHaveTextContent("rede");
    expect(input()).toHaveValue("rede ");
  });

  it("se a URL volta ao que era (a navegação não pegou), o campo volta junto e não tenta de novo em loop", async () => {
    const hold = renderSearch();
    typeText("rede");
    wait(SEARCH_DEBOUNCE_MS);
    expect(mocks.replace).toHaveBeenCalledTimes(1);

    await act(async () => hold.release());
    wait(SEARCH_DEBOUNCE_MS * 3);
    expect(input()).toHaveValue("");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });
});

describe("RequestSearch — tooltip e teclado do X", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("o X (só ícone) tem tooltip 'Limpar busca' além do aria-label", async () => {
    const user = userEvent.setup();
    renderSearch({ visao: "lista", busca: "rolos" });
    await user.hover(screen.getByRole("button", { name: "Limpar busca" }));
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]"),
      ).toHaveTextContent("Limpar busca"),
    );
  });

  it("Tab vai do campo ao X e Enter no X limpa", async () => {
    const user = userEvent.setup();
    renderSearch({ visao: "lista", busca: "rolos" });
    await user.click(input());
    await user.tab();
    expect(screen.getByRole("button", { name: "Limpar busca" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(input()).toHaveValue("");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestSearch.test.tsx` · Expected: FAIL com `Failed to resolve import "./RequestSearch"`.

- [ ] **Step 3: Implementar `src/components/solicitacoes/RequestSearch.tsx`**

```tsx
"use client";

import { cn } from "cn";
import { Search, X } from "lucide-react";
import { useRef, useState } from "react";

import { PressButton } from "@/components/motion/PressButton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_MAX_LENGTH,
} from "@/features/requests/limits";
import { normalizeSearch } from "@/features/requests/search";
import { useDebouncedCommit } from "@/hooks/useDebouncedCommit";
import { PRESS_SCALE_ICON } from "@/lib/motion";

import { useRequestsScope } from "./RequestsScope";

/**
 * A busca de Solicitações (spec §6.2, SE-E8): uma pílula `card` de 300×44 (100%×48 no celular) que lê e
 * escreve pelo `RequestsScope`. O texto é local; depois de `SEARCH_DEBOUNCE_MS` sem digitar, vai à URL por
 * `apply` (`router.replace`, sem rolar a página, de volta à primeira página). Enter envia na hora; o X
 * limpa na hora e devolve o foco ao campo. A busca não conta no contador de filtros (SO-D2).
 */
export function RequestSearch({ className }: { className?: string }) {
  const { filters, apply } = useRequestsScope();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(filters.search);

  // A URL manda (o padrão do React de ajustar o estado durante o render, sem efeito): quando a busca do
  // escopo muda por fora (Limpar filtros, a pílula, o servidor) o campo a acompanha, a não ser que o
  // texto já normalize para esse valor ("rede " continua "rede ", a pessoa ainda está digitando).
  const [seen, setSeen] = useState(filters.search);
  if (seen !== filters.search) {
    setSeen(filters.search);
    if (normalizeSearch(text) !== filters.search) setText(filters.search);
  }

  const dirty = normalizeSearch(text) !== filters.search;
  const { flush, cancel } = useDebouncedCommit(
    text,
    () => apply({ search: normalizeSearch(text) }),
    SEARCH_DEBOUNCE_MS,
    dirty,
  );

  function clear() {
    cancel();
    setText("");
    if (filters.search !== "") apply({ search: "" });
    // O X some com o texto: sem isto o foco se perderia.
    inputRef.current?.focus();
  }

  return (
    <div
      data-slot="request-search"
      className={cn(
        "flex h-11 w-[300px] items-center gap-2.5 rounded-full bg-card pr-4 pl-4 has-[input:focus]:ring-2 has-[input:focus]:ring-ring max-md:h-12 max-md:w-full",
        className,
      )}
    >
      <label className="flex min-w-0 flex-1 items-center gap-2.5">
        <Search
          aria-hidden="true"
          className="size-[17px] flex-none text-muted-foreground"
        />
        <input
          ref={inputRef}
          type="search"
          aria-label="Busca"
          placeholder="Descrição ou destino"
          maxLength={SEARCH_MAX_LENGTH}
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (dirty) flush();
            else cancel();
          }}
          className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-[15px] text-foreground outline-none placeholder:text-muted-foreground max-md:text-base [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
      </label>
      {text !== "" && (
        <Tooltip>
          <TooltipTrigger
            render={
              <PressButton
                type="button"
                aria-label="Limpar busca"
                onClick={clear}
                pressScale={PRESS_SCALE_ICON}
                className="-mr-1.5 flex size-7 flex-none items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring max-md:-mr-3.5 max-md:size-11"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-accent">
                  <X aria-hidden="true" className="size-3" />
                </span>
              </PressButton>
            }
          />
          <TooltipContent>Limpar busca</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestSearch.test.tsx` · Expected: PASS. Se o caso "se a URL volta ao que era" falhar por `act`, o conserto é no teste (`await act(async () => hold.release())` já embrulha), nunca esperar com `setTimeout` real.

- [ ] **Step 5: Escrever o teste das pílulas (falha)** — `src/components/solicitacoes/ActiveFilterChips.test.tsx`

```tsx
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { activeRequestFilters } from "@/features/requests/activeFilters";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
import { parseRequestFilters } from "@/features/requests/requestFilters";
import { MotionTree } from "../../../test/motion";
import {
  createNavigationHold,
  NavigationHolder,
  RequestsScopeFor,
} from "../../../test/requestsScope";
import { ActiveFilterChips } from "./ActiveFilterChips";
import { useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const DOCA = "55555555-5555-4555-8555-555555555555";
const ITEM = "66666666-6666-4666-8666-666666666666";
const TODAY = "2026-11-23";

const CHOICES: RequestFilterChoices = {
  destinations: [{ id: DOCA, name: "Doca 3", active: true }],
  creators: [{ id: "ana-teste", name: "Ana Teste" }],
  items: [
    { id: ITEM, name: "Rede de proteção", unit: "unidade", sectorName: "ULD" },
  ],
  allSectors: false,
};

const ALL_ACTIVE = {
  visao: "tabela",
  status: "abertas",
  parada: "1",
  destino: DOCA,
  periodo: "30",
  entrega: "7",
  criador: "ana-teste",
  item: ITEM,
  busca: "rolos",
};

function Probe() {
  const { filters } = useRequestsScope();
  return (
    <div>
      <span data-testid="status">{filters.status}</span>
      <span data-testid="busca">{filters.search}</span>
    </div>
  );
}

function renderChips(
  params: Record<string, string>,
  choices: RequestFilterChoices = CHOICES,
  sector: string | null = SECTOR,
) {
  const hold = createNavigationHold();
  mocks.replace.mockImplementation(() => hold.arm());
  const filters = parseRequestFilters(params, TODAY);
  const view = render(
    <MotionTree>
      <NavigationHolder hold={hold} />
      <RequestsScopeFor filters={filters} sectorParam={sector}>
        <div data-testid="barra">
          <ActiveFilterChips choices={choices} />
        </div>
        <Probe />
      </RequestsScopeFor>
    </MotionTree>,
  );
  return { hold, filters, ...view };
}

const chips = () => within(screen.getByTestId("barra")).queryAllByRole("button");

describe("ActiveFilterChips", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.push.mockReset();
  });

  it("sem filtro ativo não desenha nada", () => {
    renderChips({ visao: "lista" });
    expect(screen.getByTestId("barra")).toBeEmptyDOMElement();
  });

  it("a busca sozinha não vira pílula (SO-D2)", () => {
    renderChips({ visao: "lista", busca: "rolos" });
    expect(chips()).toHaveLength(0);
  });

  it("a visão, a página e os limites não viram pílula", () => {
    renderChips({ visao: "tabela", pagina: "2", mais_solicitada: "40" });
    expect(chips()).toHaveLength(0);
  });

  it("uma pílula por filtro ativo, na ordem do puro, cada uma com o aria-label dele", () => {
    const { filters } = renderChips(ALL_ACTIVE);
    const expected = activeRequestFilters(filters, CHOICES);
    expect(expected).toHaveLength(7);
    const buttons = chips();
    expect(buttons).toHaveLength(7);
    expected.forEach((chip, index) => {
      expect(buttons[index]).toHaveAccessibleName(chip.ariaLabel);
      expect(buttons[index]).toHaveAttribute("data-filter", chip.key);
    });
  });

  it("mostra o rótulo em mono maiúsculo e o valor de cada pílula, e o nome acessível é 'Remover filtro {rótulo}: {valor}'", () => {
    renderChips({ visao: "lista", status: "abertas", parada: "1" });
    const status = screen.getByRole("button", {
      name: "Remover filtro Status: Abertas",
    });
    expect(within(status).getByText("Status")).toHaveClass(
      "font-mono",
      "text-[11px]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(within(status).getByText("Abertas")).toHaveClass(
      "font-heading",
      "text-sm",
      "font-bold",
      "truncate",
    );
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    ).toBeInTheDocument();
  });

  it("destino inativo, 'Outro', quem criou e item saem pelo rótulo que a pessoa reconhece, nunca pelo id", () => {
    renderChips(
      { visao: "lista", destino: DOCA, criador: "ana-teste", item: ITEM },
      {
        ...CHOICES,
        destinations: [{ id: DOCA, name: "Doca 3", active: false }],
      },
    );
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Destino: Doca 3 (inativo)",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Quem criou: Ana Teste",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Item: Rede de proteção (unidade)",
      }),
    ).toBeInTheDocument();
    for (const button of chips()) {
      expect(button.textContent).not.toContain(DOCA);
      expect(button.textContent).not.toContain(ITEM);
    }
  });

  it("destino 'Outro' vira a pílula 'Outro'", () => {
    renderChips({ visao: "lista", destino: "outro" });
    expect(
      screen.getByRole("button", { name: "Remover filtro Destino: Outro" }),
    ).toBeInTheDocument();
  });

  it("o intervalo de datas aparece como dd/mm/aaaa a dd/mm/aaaa", () => {
    renderChips({
      visao: "lista",
      periodo: "intervalo",
      de: "2026-11-10",
      ate: "2026-11-20",
    });
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Período: 10/11/2026 a 20/11/2026",
      }),
    ).toBeInTheDocument();
  });

  it("cada pílula é um botão de 44px em card, com hover em accent, máximo de 300px, foco por contorno e o X decorativo de 13px", () => {
    renderChips({ visao: "lista", status: "abertas" });
    const chip = screen.getByRole("button", {
      name: "Remover filtro Status: Abertas",
    });
    expect(chip).toHaveAttribute("type", "button");
    expect(chip).toHaveAttribute("data-press", "motion");
    expect(chip).toHaveClass(
      "h-11",
      "max-w-[300px]",
      "rounded-full",
      "bg-card",
      "pl-4",
      "pr-3",
      "gap-2",
      "hover:bg-accent",
      "focus-visible:outline-solid",
    );
    const icon = chip.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("size-[13px]");
  });

  it("clicar remove só aquele filtro: a URL perde só ele e mantém os outros, a busca, a visão e o setor, e zera a página", async () => {
    const user = userEvent.setup();
    const { hold } = renderChips({ ...ALL_ACTIVE, pagina: "3" });

    await user.click(
      screen.getByRole("button", { name: "Remover filtro Período: Últimos 30 dias" }),
    );

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&destino=${DOCA}&status=abertas&parada=1&entrega=7&item=${ITEM}&criador=ana-teste&busca=rolos&setor=${SECTOR}`,
      { scroll: false },
    );
    expect(mocks.push).not.toHaveBeenCalled();
    await act(async () => hold.release());
  });

  it("a pílula some na hora (o otimista), as outras ficam, e o status e a busca do escopo seguem", async () => {
    const user = userEvent.setup();
    const { hold } = renderChips({
      visao: "lista",
      status: "abertas",
      parada: "1",
      busca: "rolos",
    });
    expect(chips()).toHaveLength(2);

    await user.click(
      screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
    );

    expect(
      screen.queryByRole("button", { name: "Remover filtro Status: Abertas" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("status")).toHaveTextContent("all");
    expect(screen.getByTestId("busca")).toHaveTextContent("rolos");

    // A URL vence: o servidor respondeu sem mudar nada e a pílula volta.
    await act(async () => hold.release());
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
      ).toBeInTheDocument(),
    );
  });

  it("remover o último filtro tira todas as pílulas e o componente some", async () => {
    const user = userEvent.setup();
    const { hold } = renderChips({ visao: "lista", parada: "1" });
    await user.click(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    );
    expect(screen.getByTestId("barra")).toBeEmptyDOMElement();
    await act(async () => hold.release());
  });

  it("sem setor na tela (operador) a URL não leva `setor`", async () => {
    const user = userEvent.setup();
    renderChips({ visao: "lista", status: "abertas" }, CHOICES, null);
    await user.click(
      screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?visao=lista", {
      scroll: false,
    });
  });

  it("funciona pelo teclado: Tab chega na pílula e Enter a remove", async () => {
    const user = userEvent.setup();
    renderChips({ visao: "lista", status: "abertas" });
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Remover filtro Status: Abertas" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });

  it("valor longo é cortado com reticências dentro dos 300px (o nome acessível guarda o valor inteiro)", () => {
    const longName = "Doca de carga internacional do terminal norte, portão 12";
    renderChips(
      { visao: "lista", destino: DOCA },
      {
        ...CHOICES,
        destinations: [{ id: DOCA, name: longName, active: true }],
      },
    );
    const chip = screen.getByRole("button", {
      name: `Remover filtro Destino: ${longName}`,
    });
    expect(chip).toHaveClass("max-w-[300px]");
    expect(within(chip).getByText(longName)).toHaveClass("min-w-0", "truncate");
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/ActiveFilterChips.test.tsx` · Expected: FAIL com `Failed to resolve import "./ActiveFilterChips"`.

- [ ] **Step 7: Implementar `src/components/solicitacoes/ActiveFilterChips.tsx`**

```tsx
"use client";

import { X } from "lucide-react";

import { PressButton } from "@/components/motion/PressButton";
import { activeRequestFilters } from "@/features/requests/activeFilters";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";

import { useRequestsScope } from "./RequestsScope";

/**
 * As pílulas dos filtros ativos (spec §6.2, SE-E9): uma por filtro diferente do padrão, na ordem de
 * `activeRequestFilters`, cada uma com o rótulo em mono maiúsculo, o valor que a pessoa reconhece e um X.
 * Clicar remove só aquele filtro (`apply(reset)`: o escopo volta à primeira página e mantém a visão, o
 * setor e a busca). Devolve os botões soltos, sem invólucro: o pai é a linha `flex-wrap` da barra (gap
 * 10) e decide mostrar só de 860 para cima. A busca não é um filtro aqui (SO-D2). Sem animação de
 * entrada: nada anima na carga, e a pílula que sai some junto com o otimista.
 */
export function ActiveFilterChips({
  choices,
}: {
  choices: RequestFilterChoices;
}) {
  const { filters, apply } = useRequestsScope();
  const chips = activeRequestFilters(filters, choices);
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map((chip) => (
        <PressButton
          key={chip.key}
          type="button"
          data-slot="active-filter-chip"
          data-filter={chip.key}
          aria-label={chip.ariaLabel}
          onClick={() => apply(chip.reset)}
          className="inline-flex h-11 max-w-[300px] items-center gap-2 rounded-full border-0 bg-card pr-3 pl-4 whitespace-nowrap text-foreground outline-none transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex-none font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase">
            {chip.label}
          </span>
          <span className="min-w-0 truncate font-heading text-sm leading-[normal] font-bold">
            {chip.value}
          </span>
          <X aria-hidden="true" className="size-[13px] flex-none" />
        </PressButton>
      ))}
    </>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/ActiveFilterChips.test.tsx` · Expected: PASS. (Os valores literais dos rótulos de Status, Paradas, Destino, Quem criou, Item e do intervalo vêm do contrato da Task 8; se a Task 8 entregou outro texto, o conserto é no teste, e o texto certo é o do puro.)

- [ ] **Step 9: Registrar no `ui-registry.md`** (mesmo commit) — `Edit` em `.context/ui-registry.md`:

`old_string`: `### useRequestMove`

`new_string`:

```
### RequestSearch
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestSearch.tsx` (`"use client"`)
- **Propósito:** a busca sempre visível de Solicitações (README §2, SE-E8): descrição ou destino, aplicada enquanto a pessoa digita, sem botão.
- **Como funciona:** pílula `bg-card` de 300×44 no desktop e 100%×48 abaixo de 860, padding `0 16`, `Search` de 17 em `muted-foreground`, `<input type="search" aria-label="Busca">` sem borda (15px; 16px no celular, para o iOS não dar zoom), `maxLength` 80 (`SEARCH_MAX_LENGTH`), placeholder "Descrição ou destino"; a cruz nativa do WebKit fica escondida. Lê e escreve pelo `useRequestsScope`: o texto é local e, depois de `SEARCH_DEBOUNCE_MS` (300) sem digitar, `apply({ search: normalizeSearch(texto) })` (`router.replace`, sem rolar, de volta à página 1; o `useDebouncedCommit` só liga com o texto normalizado diferente do filtro do escopo). Enter envia na hora. Com texto, o X de limpar (círculo `accent` de 28, ícone de 12; no celular o botão é de 44 e o círculo fica no mesmo lugar) tem tooltip "Limpar busca", limpa na hora, cancela a pausa e devolve o foco ao campo. A URL manda: uma busca que muda por fora (Limpar filtros, a pílula) esvazia ou troca o campo, exceto quando o texto já normaliza para esse valor ("rede " não perde o espaço). Foco: anel na pílula (`has-[input:focus]`). A busca não conta no contador de filtros (SO-D2) mas faz aparecer "Limpar filtros". Sem movimento próprio além do aperto do X (`PressButton`, `PRESS_SCALE_ICON`).
- **Usa:** `useRequestsScope`, `useDebouncedCommit`, `normalizeSearch`, `SEARCH_DEBOUNCE_MS`, `SEARCH_MAX_LENGTH`, `PressButton`, `Tooltip`, tokens `card`, `accent`, `muted-foreground`, `ring`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 11), ainda fora da tela (a barra da Task 13 o monta).

### ActiveFilterChips
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/ActiveFilterChips.tsx` (`"use client"`)
- **Propósito:** as pílulas dos filtros ativos do desktop (README §2, SE-E9), cada uma removível sozinha.
- **Como funciona:** uma `PressButton` por item de `activeRequestFilters(filters, choices)` (puro, na ordem dele): 44 de altura, `max-w-[300px]`, padding `0 12 0 16`, gap 8, `bg-card` com hover `accent`, rótulo em Geist Mono 11 maiúsculo `muted-foreground`, valor em Satoshi 700 14 com reticências e um `X` decorativo de 13. `aria-label` "Remover filtro {rótulo}: {valor}". Clicar chama `apply(chip.reset)` do `RequestsScope`: o filtro some na hora (otimista), a URL perde só ele (`router.replace`), e a visão, o setor e a busca ficam, na página 1. Sem filtro ativo devolve `null`; com filtros devolve os botões soltos (a barra é a linha `flex-wrap` e esconde as pílulas abaixo de 860). A busca nunca vira pílula. Sem animação de entrada (nada anima na carga). Foco por contorno (`focus-visible:outline-solid` + anel).
- **Usa:** `useRequestsScope`, `activeRequestFilters`, `RequestFilterChoices`, `PressButton`, tokens `card`, `accent`, `muted-foreground`, `ring`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 11), ainda fora da tela (a barra da Task 13 o monta).

### useRequestMove
```

- [ ] **Step 10: Formatar, tipos, lint e os guardas** — Run, nesta ordem:
  1. `bunx biome check --write src/components/solicitacoes/RequestSearch.tsx src/components/solicitacoes/RequestSearch.test.tsx src/components/solicitacoes/ActiveFilterChips.tsx src/components/solicitacoes/ActiveFilterChips.test.tsx`
  2. `bun run check-types` · Expected: sem erro.
  3. `bun run lint` · Expected: sem erro.
  4. `bunx vitest run src/components/solicitacoes/RequestSearch.test.tsx src/components/solicitacoes/ActiveFilterChips.test.tsx src/components/solicitacoes/RequestsScope.test.tsx src/app/motionUsage.test.ts src/app/rawColors.test.ts test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS. (Nenhum arquivo existente é importado por estes dois componentes além dos da Task 10; nenhum teste existente muda nesta tarefa.)

- [ ] **Step 11: Commit** — gravar a mensagem com **Write** em `.git/sdd/visual-solicitacoes/msg-task-11.txt`:

```
feat(solicitacoes): a busca e as pílulas dos filtros ativos

RequestSearch (pílula de 300×44, 100%×48 no celular, debounce de 300 ms por
replace, X que limpa na hora) e ActiveFilterChips (uma pílula removível por
filtro ativo, pelo puro activeRequestFilters), os dois lendo o RequestsScope.
Ainda fora da tela: a barra da Task 13 os monta.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestSearch.tsx src/components/solicitacoes/RequestSearch.test.tsx src/components/solicitacoes/ActiveFilterChips.tsx src/components/solicitacoes/ActiveFilterChips.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-11.txt`

---

### Task 12: Cabeçalho (PageHero action, gatilho hero, setor fit) e seletor de visão em Segmented link

**Spec:** §6.1, §6.3, SE-E4, SE-E10, SE-E18 · **Redator:** R6 · **Depende de:** T5, T8, T10

**Files:**
- Create: `src/features/requests/viewNote.ts` (a nota mono do seletor de visão, pura)
- Create: `src/features/requests/viewNote.test.ts`
- Modify: `src/components/solicitacoes/NewRequestDialog.tsx` (prop `trigger?: "button" | "hero"`)
- Modify: `src/components/solicitacoes/RequestViewSwitcher.tsx` (vira `"use client"`, sobre `Segmented mode="link"`, com a nota e a escolha otimista)
- Modify: `src/components/solicitacoes/RequestsScreen.tsx` (arquivo inteiro: `Shell` com `PageHero action`, escopo por fora do cabeçalho, `layout="fit"`, distâncias do protótipo, subtítulo da Cancelada, seletores com a nota)
- Modify: `.context/ui-registry.md` (`NewRequestDialog`, `RequestViewSwitcher`, `RequestsScreen`, `SectorPicker`)
- Test: `src/features/requests/viewNote.test.ts`, `src/components/solicitacoes/NewRequestDialog.test.tsx`, `src/components/solicitacoes/RequestViewSwitcher.test.tsx` (reescrito), `src/components/solicitacoes/RequestsScreen.test.tsx`

**Interfaces:**
- Consumes: `Segmented` (`mode: "radio" | "link"`, `SegmentedOption { id; name; label; color?; icon?: LucideIcon; href? }`, `onValueChange(id)`); `RequestsScope`, `RequestsPendingArea`, `useRequestsScope()` (`filters`, `showView(view)`); `cancelledSummary(total: number, closedWindow: boolean): string`; `SectorPicker layout="fit"` (a prop já existe); `PageHero action`; `Tooltip*`.
- Produces:
  - `viewNote(view: RequestView, closedWindow: boolean): string | null`
  - `NewRequestDialog` ganha `trigger?: "button" | "hero"` (padrão `"button"`, o de hoje)
  - `RequestViewSwitcher(props: { current: RequestView; hrefs: Readonly<Record<RequestView, string>>; note: string | null; className?: string })`, `"use client"`, invólucro `data-slot="request-view-switcher"` que recebe o `className`
  - `RequestsScreen`: o `RequestsScope` envolve **tudo** (o `PageHero` inclusive, para o botão de filtros do celular da Task 13 caber na ação); os blocos levam `data-slot` `requests-picker`, `requests-filters`, `requests-view`, `requests-body`.

Testes existentes que mudam (`grep -rl "RequestViewSwitcher\|NewRequestDialog" src test e2e`): `RequestViewSwitcher.test.tsx` (os 4 casos de hoje viram casos do modo link, com o escopo); `RequestsScreen.test.tsx` (o caso "sem visao renderiza o Quadro e a Lista, dois seletores…": a classe de largura passa do `<nav>` para o invólucro `data-slot="request-view-switcher"`); `NewRequestDialog.test.tsx` só ganha casos (os 8 de hoje ficam como estão); `NewHandover.test.tsx` e `NewHandover.requests.test.tsx` não mudam e entram no portão (a passagem usa o gatilho padrão). Nenhum E2E usa o seletor de visão por nav nem o botão fora do `PageHero`.

- [ ] **Step 1: Escrever os testes que falham**

Arquivo novo `src/features/requests/viewNote.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { viewNote } from "./viewNote";

describe("viewNote", () => {
  it("Quadro: o convite ao arrasto, com ou sem a janela de 30 dias", () => {
    expect(viewNote("board", true)).toBe(
      "Arraste um cartão para outra coluna para mudar o status",
    );
    expect(viewNote("board", false)).toBe(
      "Arraste um cartão para outra coluna para mudar o status",
    );
  });

  it("Lista: a janela das encerradas só quando ela vale; com período ou entrega escolhidos, sem nota", () => {
    expect(viewNote("list", true)).toBe(
      "Abertas + encerradas nos últimos 30 dias",
    );
    expect(viewNote("list", false)).toBeNull();
  });

  it("Tabela: a ordem, independente da janela", () => {
    expect(viewNote("table", true)).toBe(
      "Todas as datas, da mais recente à mais antiga",
    );
    expect(viewNote("table", false)).toBe(
      "Todas as datas, da mais recente à mais antiga",
    );
  });
});
```

Em `src/components/solicitacoes/NewRequestDialog.test.tsx`, ferramenta Edit. Primeiro o import (`fireEvent` entra):

`old_string`:
```tsx
import { render, screen, waitFor, within } from "@testing-library/react";
```
`new_string`:
```tsx
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
```

Depois, acrescentar o bloco do hero ao fim do arquivo. `old_string` (o último caso e o fecha-chaves do `describe`):
```tsx
  it("o gatilho com triggerClassName continua abrindo o diálogo", async () => {
    setup("ghost", "h-11 bg-accent");

    await userEvent.click(trigger());

    expect(dialog()).toBeInTheDocument();
  });
});
```
`new_string` (o mesmo trecho, mais o bloco novo logo depois):
```tsx
  it("o gatilho com triggerClassName continua abrindo o diálogo", async () => {
    setup("ghost", "h-11 bg-accent");

    await userEvent.click(trigger());

    expect(dialog()).toBeInTheDocument();
  });

  it("o gatilho padrão (button) segue igual: h-9, texto visível, sem tooltip e sem classe do hero", () => {
    setup();

    expect(trigger()).toHaveClass("h-9");
    expect(trigger()).not.toHaveClass("max-md:size-12");
    expect(within(trigger()).getByText("Nova solicitação")).not.toHaveClass(
      "max-md:sr-only",
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
  });
});

function setupHero() {
  render(
    <TooltipProvider>
      <NewRequestDialog
        trigger="hero"
        sectors={null}
        initialSectorId={SECTOR}
        choices={CHOICES}
        originRef={null}
      />
    </TooltipProvider>,
  );
}

describe('NewRequestDialog: gatilho "hero" (SE-E10)', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("é um botão só, 'Nova solicitação': pílula de 48 com o texto; no celular, círculo de 48 só com o ícone", () => {
    setupHero();

    expect(
      screen.getAllByRole("button", { name: "Nova solicitação" }),
    ).toHaveLength(1);
    expect(trigger()).toHaveClass(
      "h-12",
      "rounded-full",
      "gap-2",
      "pl-[18px]",
      "max-md:size-12",
      "max-md:p-0",
    );
    expect(trigger().querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // O nome acessível vem do texto; abaixo de 860 ele só some da vista (sr-only).
    expect(within(trigger()).getByText("Nova solicitação")).toHaveClass(
      "max-md:sr-only",
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("abre o diálogo, marca aria-expanded e devolve o foco ao botão ao fechar com 'Voltar'", async () => {
    setupHero();

    await userEvent.click(trigger());
    expect(dialog()).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nova solicitação", hidden: true }),
    ).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Voltar" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(mocks.createRequestAction).not.toHaveBeenCalled();
  });

  it("sucesso pelo hero: fecha o diálogo e mostra o toast (o caminho controlado fecha igual ao do padrão)", async () => {
    mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
    setupHero();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Luvas para a doca");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Solicitação criada.");
  });

  it("erro pelo hero: o diálogo continua aberto com a mensagem e o texto digitado", async () => {
    mocks.createRequestAction.mockResolvedValue(
      fail("SECTOR_INACTIVE", "Este setor está inativo."),
    );
    setupHero();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Luvas para a doca");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    );

    expect(
      await within(dialog()).findByText("Este setor está inativo."),
    ).toBeInTheDocument();
    expect(description()).toHaveValue("Luvas para a doca");
  });

  it("tem tooltip 'Nova solicitação', que só aparece abaixo de 860 (md:hidden)", async () => {
    setupHero();
    const button = trigger();

    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    fireEvent.mouseEnter(button);
    fireEvent.pointerMove(button, { pointerType: "mouse" });
    fireEvent.mouseMove(button);

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).not.toBeNull(),
    );
    const tip = document.querySelector('[data-slot="tooltip-content"]');
    expect(tip).toHaveTextContent("Nova solicitação");
    expect(tip).toHaveClass("md:hidden");
  });
});
```

Arquivo `src/components/solicitacoes/RequestViewSwitcher.test.tsx`, **reescrito por inteiro** (ferramenta Write):

```tsx
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  defaultRequestFilters,
  type RequestFilters,
  type RequestView,
} from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
} from "../../../test/historyScope";
import { RequestsScope } from "./RequestsScope";
import { RequestViewSwitcher } from "./RequestViewSwitcher";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

const HREFS = {
  board: "/solicitacoes?visao=quadro",
  list: "/solicitacoes?visao=lista",
  table: "/solicitacoes?visao=tabela",
};

function tree({
  filters = defaultRequestFilters(),
  extras = {},
  current = "board",
  note = null,
  className,
}: {
  filters?: RequestFilters;
  extras?: { sector?: string };
  current?: RequestView;
  note?: string | null;
  className?: string;
} = {}) {
  return (
    <RequestsScope filters={filters} extras={extras}>
      <RequestViewSwitcher
        current={current}
        hrefs={HREFS}
        note={note}
        className={className}
      />
    </RequestsScope>
  );
}

describe("RequestViewSwitcher", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
  });

  it("é a navegação Visão com três links, na ordem Quadro, Lista, Tabela, e um ícone decorativo em cada", () => {
    render(tree());

    const nav = screen.getByRole("navigation", { name: "Visão" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Quadro", HREFS.board],
      ["Lista", HREFS.list],
      ["Tabela", HREFS.table],
    ]);
    for (const link of links) {
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      // Sem radiogroup: são links (SE-E4).
      expect(link).not.toHaveAttribute("role", "radio");
    }
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it.each([
    ["board", "Quadro"],
    ["list", "Lista"],
    ["table", "Tabela"],
  ] as const)("a visão %s é a única com aria-current", (current, name) => {
    render(tree({ current }));

    expect(screen.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    expect(
      screen.getAllByRole("link").filter((link) => link.hasAttribute("aria-current")),
    ).toHaveLength(1);
  });

  it("o className vai ao invólucro (a tela usa para mostrar um seletor por largura)", () => {
    const { container } = render(tree({ className: "md:hidden" }));

    const box = container.querySelector('[data-slot="request-view-switcher"]');
    expect(box).toHaveClass("md:hidden", "flex");
    expect(box).toContainElement(screen.getByRole("navigation", { name: "Visão" }));
  });

  it("o seletor mede 390 no desktop e ocupa a largura toda no celular; o alvo é o de 44 do Segmented", () => {
    render(tree());

    const nav = screen.getByRole("navigation", { name: "Visão" });
    expect(nav).toHaveClass("w-[390px]", "max-md:w-full");
    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("max-md:h-11");
    }
  });

  it("a nota mono fica à direita e só no desktop; sem nota, nada é desenhado", () => {
    const { rerender } = render(tree({ note: "Todas as datas, da mais recente à mais antiga" }));

    const note = screen.getByText("Todas as datas, da mais recente à mais antiga");
    expect(note).toHaveClass("font-mono", "text-[13px]", "text-muted-foreground", "max-md:hidden");

    rerender(tree({ note: null }));
    expect(
      screen.queryByText("Todas as datas, da mais recente à mais antiga"),
    ).toBeNull();
  });

  it("o clique simples navega pelo escopo (push), sem deixar o navegador seguir o link", () => {
    render(tree());

    const followed = fireEvent.click(screen.getByRole("link", { name: "Tabela" }));

    expect(followed).toBe(false);
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/solicitacoes?visao=tabela");
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("a visão nova mantém os filtros e o setor, e zera a paginação", () => {
    render(
      tree({
        current: "list",
        extras: { sector: "abc" },
        filters: {
          ...defaultRequestFilters(),
          view: "list",
          search: "rede",
          status: "open",
          page: 3,
          limits: { requested: 60, in_transit: 20, delivered: 20, cancelled: 20 },
        },
      }),
    );

    fireEvent.click(screen.getByRole("link", { name: "Quadro" }));

    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=quadro&status=abertas&busca=rede&setor=abc",
    );
  });

  it("a escolha aparece na hora (aria-current muda antes do servidor) e volta ao que o servidor mandou se a navegação não chega", async () => {
    const hold = createNavigationHold();
    mocks.push.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {tree({ current: "board" })}
      </>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Tabela" }));

    expect(screen.getByRole("link", { name: "Tabela" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Quadro" })).not.toHaveAttribute("aria-current");

    await act(async () => hold.release());
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Quadro" })).toHaveAttribute("aria-current", "page"),
    );
  });

  it("com Status = Cancelada o Quadro cede a Lista (o aviso otimista também), e a Tabela continua Tabela", () => {
    const cancelled = { ...defaultRequestFilters(), status: "cancelled" as const };
    const { rerender } = render(tree({ filters: { ...cancelled, view: "board" }, current: "list" }));
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Quadro" })).not.toHaveAttribute("aria-current");

    // Sem `visao` o servidor manda a Lista; o filtro otimista também cai na Lista.
    rerender(tree({ filters: { ...cancelled, view: null }, current: "board" }));
    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute("aria-current", "page");

    rerender(tree({ filters: { ...cancelled, view: "table" }, current: "table" }));
    expect(screen.getByRole("link", { name: "Tabela" })).toHaveAttribute("aria-current", "page");
  });

  it("sem visao na URL cada instância mostra o `current` que a tela mandou", () => {
    render(tree({ filters: { ...defaultRequestFilters(), view: null }, current: "list" }));

    expect(screen.getByRole("link", { name: "Lista" })).toHaveAttribute("aria-current", "page");
  });

  it("fora de um RequestsScope a peça lança (ela não funciona sozinha)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<RequestViewSwitcher current="board" hrefs={HREFS} note={null} />),
    ).toThrow();
    spy.mockRestore();
  });
});
```

Em `src/components/solicitacoes/RequestsScreen.test.tsx`, ferramenta Edit.

(a) O caso dos dois seletores muda a classe de lugar e confere a nota de cada largura. `old_string` (o caso inteiro, linhas 382 a 412 de hoje):

```tsx
  it("sem visao renderiza o Quadro e a Lista, dois seletores com o aria-current certo e nenhum id repetido", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen();

    const navs = screen.getAllByRole("navigation", { name: "Visão" });
    expect(navs).toHaveLength(2);
    const [listNav, boardNav] = navs;
    if (!listNav || !boardNav) throw new Error("faltou um seletor de visão");
    expect(listNav).toHaveClass("md:hidden");
    expect(
      within(listNav).getByRole("link", { name: "Lista" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(listNav).getByRole("link", { name: "Quadro" }),
    ).not.toHaveAttribute("aria-current");
    expect(boardNav).toHaveClass("hidden", "md:flex");
    expect(
      within(boardNav).getByRole("link", { name: "Quadro" }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );

    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
```

`new_string` (o caso reescrito e os casos novos do cabeçalho, logo depois):

```tsx
  it("sem visao renderiza o Quadro e a Lista, dois seletores com o aria-current certo e nenhum id repetido", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen();

    const navs = screen.getAllByRole("navigation", { name: "Visão" });
    expect(navs).toHaveLength(2);
    const [listNav, boardNav] = navs;
    if (!listNav || !boardNav) throw new Error("faltou um seletor de visão");
    // A classe de largura mora no invólucro (o seletor e a nota), não no <nav>.
    const listBox = listNav.closest<HTMLElement>(
      '[data-slot="request-view-switcher"]',
    );
    const boardBox = boardNav.closest<HTMLElement>(
      '[data-slot="request-view-switcher"]',
    );
    if (!listBox || !boardBox) throw new Error("faltou o invólucro do seletor");
    expect(listBox).toHaveClass("md:hidden");
    expect(
      within(listNav).getByRole("link", { name: "Lista" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(listNav).getByRole("link", { name: "Quadro" }),
    ).not.toHaveAttribute("aria-current");
    expect(boardBox).toHaveClass("hidden", "md:flex");
    expect(
      within(boardNav).getByRole("link", { name: "Quadro" }),
    ).toHaveAttribute("aria-current", "page");
    // Cada largura leva a nota da própria visão.
    expect(
      within(boardBox).getByText(
        "Arraste um cartão para outra coluna para mudar o status",
      ),
    ).toBeInTheDocument();
    expect(
      within(listBox).getByText("Abertas + encerradas nos últimos 30 dias"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );

    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("'Nova solicitação' é um botão só e mora na ação do PageHero, na linha do título", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    expect(
      screen.getAllByRole("button", { name: "Nova solicitação" }),
    ).toHaveLength(1);
    const action = document.querySelector<HTMLElement>(
      '[data-slot="page-hero-action"]',
    );
    if (!action) throw new Error("faltou a ação do PageHero");
    expect(
      within(action).getByRole("button", { name: "Nova solicitação" }),
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-slot="page-hero-heading-row"]'),
    ).toContainElement(screen.getByRole("heading", { level: 1 }));
  });

  it("admin vê o seletor de setor no layout `fit`; o operador não vê seletor nenhum", async () => {
    const { sector, ana } = await seed();
    admin();
    await renderScreen({ visao: "quadro", setor: "todos" });

    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "data-layout",
      "fit",
    );
    cleanup();

    operator(sector.id, ana.id);
    await renderScreen({ visao: "quadro" });

    expect(screen.queryByRole("radiogroup", { name: "Setor" })).toBeNull();
  });

  it.each([
    ["Quadro", { visao: "quadro" }, "Arraste um cartão para outra coluna para mudar o status"],
    ["Lista", { visao: "lista" }, "Abertas + encerradas nos últimos 30 dias"],
    ["Tabela", { visao: "tabela" }, "Todas as datas, da mais recente à mais antiga"],
  ])("a nota do %s aparece à direita do seletor de visão", async (_name, params, note) => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen(params);

    expect(screen.getByText(note)).toBeInTheDocument();
  });

  it("o Quadro vazio mantém a nota do arrasto (como o protótipo)", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    expect(screen.getByText("Nenhuma solicitação para mostrar.")).toBeInTheDocument();
    expect(
      screen.getByText("Arraste um cartão para outra coluna para mudar o status"),
    ).toBeInTheDocument();
  });

  it("a Lista com período escolhido não tem a nota da janela de 30 dias", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", periodo: "30" });

    expect(screen.queryByText(/Abertas \+ encerradas/)).toBeNull();
  });

  it("o Quadro que virou Lista (Status = Cancelada) não tem a nota do arrasto", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", status: "cancelada" });

    expect(screen.queryByText(/Arraste um cartão/)).toBeNull();
  });

  it.each([
    [0, "0 canceladas nos últimos 30 dias"],
    [1, "1 cancelada nos últimos 30 dias"],
    [2, "2 canceladas nos últimos 30 dias"],
  ])("Status = Cancelada fora da Tabela: o subtítulo conta as canceladas (%i) e diz a janela", async (count, subtitle) => {
    const { sector, ana } = await seed();
    for (let index = 0; index < count; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Desistida ${index}`,
        status: "cancelled",
        createdAt: new Date(NOW.getTime() - 3 * DAY),
        statusChangedAt: new Date(NOW.getTime() - DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro", status: "cancelada" });

    expect(screen.getByText(subtitle)).toBeInTheDocument();
    expect(screen.queryByText(/solicitadas? ·/)).toBeNull();
  });

  it("Status = Cancelada com período escolhido: o subtítulo sai sem a janela de 30 dias", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "cancelled",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", status: "cancelada", periodo: "30" });

    expect(screen.getByText("1 cancelada")).toBeInTheDocument();
    expect(screen.queryByText(/nos últimos 30 dias/)).toBeNull();
  });

  it("Status = Cancelada na Tabela continua com o subtítulo da Tabela", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "cancelled",
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", status: "cancelada" });

    expect(screen.getByText("1 solicitação")).toBeInTheDocument();
    expect(screen.queryByText(/cancelada/)).toBeNull();
  });
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/features/requests/viewNote.test.ts src/components/solicitacoes/NewRequestDialog.test.tsx src/components/solicitacoes/RequestViewSwitcher.test.tsx` · Expected: FAIL (`viewNote.test.ts`: "Failed to resolve import "./viewNote""; `NewRequestDialog.test.tsx`: os casos do hero falham em "expected element to have class h-12"/"max-md:size-12", porque o gatilho ainda é o padrão; `RequestViewSwitcher.test.tsx`: falha em "Unable to find an element with the text" da nota e no `data-slot="request-view-switcher"`). Depois: `bunx vitest run src/components/solicitacoes/RequestsScreen.test.tsx` · Expected: FAIL nos casos novos do cabeçalho (sem `data-slot="request-view-switcher"`, sem a nota, subtítulo da Cancelada ainda é o `boardSummary`).

- [ ] **Step 3: Implementar `viewNote`** — arquivo novo `src/features/requests/viewNote.ts`:

```ts
import { CLOSED_WINDOW_DAYS } from "./limits";
import type { RequestView } from "./requestFilters";

/**
 * A nota mono à direita do seletor de visão (README §4, spec §6.3). Quadro: o convite ao arrasto, sempre que a visão
 * mostrada é o Quadro (inclusive vazio). Lista: a janela das encerradas, só quando ela vale (`closedWindowApplies`).
 * Tabela: a ordem. `null` = sem nota.
 */
export function viewNote(
  view: RequestView,
  closedWindow: boolean,
): string | null {
  switch (view) {
    case "board":
      return "Arraste um cartão para outra coluna para mudar o status";
    case "table":
      return "Todas as datas, da mais recente à mais antiga";
    case "list":
      return closedWindow
        ? `Abertas + encerradas nos últimos ${CLOSED_WINDOW_DAYS} dias`
        : null;
  }
}
```

- [ ] **Step 4: Implementar o gatilho `hero` do `NewRequestDialog`** — `src/components/solicitacoes/NewRequestDialog.tsx`, arquivo inteiro:

```tsx
"use client";

import { Plus } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SectorChoice } from "@/features/admin/sectors";
import type { HandoverRef } from "@/features/handovers/types";
import type { RequestFormChoices } from "@/features/requests/types";

import { RequestForm } from "./RequestForm";

// O gatilho do cabeçalho de Solicitações (SE-E10, medidas.md §1): pílula de 48 (`size="pill"`: Satoshi 16/700,
// ícone de 18) com padding 0 22 0 18 e gap 8; abaixo de 860, círculo de 48 só com o ícone de 20 (o texto vira
// `sr-only`: o nome acessível continua "Nova solicitação").
const HERO_TRIGGER_CLASS =
  "gap-2 pl-[18px] max-md:size-12 max-md:gap-0 max-md:p-0";

// Gatilho "Nova solicitação" + diálogo com o RequestForm. O conteúdo desmonta
// ao fechar, então cada abertura começa com o estado novo (destino padrão,
// descrição vazia, sem itens). "Voltar" fecha; o X do primitivo fica desligado
// porque um botão só com ícone precisaria de tooltip (padrão do ConfirmDialog).
export function NewRequestDialog({
  sectors,
  initialSectorId,
  choices,
  originRef,
  trigger = "button",
  triggerVariant = "default",
  triggerClassName,
}: {
  sectors: readonly SectorChoice[] | null;
  initialSectorId: string;
  choices: RequestFormChoices;
  originRef: HandoverRef | null;
  // "button" é o de hoje (a passagem usa). "hero" é o do cabeçalho da tela: um botão só, com tooltip, e
  // `triggerVariant` e `triggerClassName` não valem para ele.
  trigger?: "button" | "hero";
  // `ghost` é a base sem fundo sobre a qual o chamador desenha o gatilho (a pílula de 44px em `bg-accent`
  // do cartão "Solicitações abertas" da passagem).
  triggerVariant?: "default" | "outline" | "ghost";
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const heroRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger === "hero" ? (
        // Sem `DialogTrigger`: o Tooltip e o diálogo não aninham gatilhos. O diálogo é controlado e o foco volta
        // ao botão pelo `finalFocus`.
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                ref={heroRef}
                type="button"
                size="pill"
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen(true)}
                className={HERO_TRIGGER_CLASS}
              />
            }
          >
            <Plus aria-hidden="true" className="size-[18px] max-md:size-5" />
            <span className="max-md:sr-only">Nova solicitação</span>
          </TooltipTrigger>
          {/* Com o texto visível (md+) o tooltip repetiria o rótulo: só o círculo do celular o mostra. */}
          <TooltipContent className="md:hidden">Nova solicitação</TooltipContent>
        </Tooltip>
      ) : (
        <DialogTrigger
          render={
            <Button
              type="button"
              variant={triggerVariant}
              className={triggerClassName}
            />
          }
        >
          <Plus aria-hidden="true" />
          Nova solicitação
        </DialogTrigger>
      )}
      <DialogContent
        showCloseButton={false}
        finalFocus={trigger === "hero" ? heroRef : undefined}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Nova solicitação</DialogTitle>
          <DialogDescription>
            Ela entra como Solicitada. A equipe do setor move o status até a
            entrega.
          </DialogDescription>
        </DialogHeader>
        <RequestForm
          sectors={sectors}
          initialSectorId={initialSectorId}
          choices={choices}
          originRef={originRef}
          onCreated={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 5: Implementar o seletor de visão** — `src/components/solicitacoes/RequestViewSwitcher.tsx`, arquivo inteiro:

```tsx
"use client";

import { List, SquareKanban, Table2 } from "lucide-react";

import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type {
  RequestFilters,
  RequestView,
} from "@/features/requests/requestFilters";
import { cn } from "@/lib/utils";

import { useRequestsScope } from "./RequestsScope";

const VIEWS = [
  { view: "board", label: "Quadro", icon: SquareKanban },
  { view: "list", label: "Lista", icon: List },
  { view: "table", label: "Tabela", icon: Table2 },
] as const;

/**
 * A visão que o seletor marca. O filtro otimista do escopo manda (a escolha aparece na hora); sem `visao` na URL vale o
 * `current` que a tela mandou para esta instância. Status = Cancelada fora da Tabela mostra a Lista (o Quadro não tem
 * coluna de canceladas), no servidor e aqui.
 */
function shownView(filters: RequestFilters, current: RequestView): RequestView {
  if (filters.view === "table") return "table";
  if (filters.status === "cancelled") return "list";
  return filters.view ?? current;
}

/**
 * Seletor de visão: o `Segmented` em modo link (SE-E4), 390×48 no desktop e largura total no celular, com a nota mono
 * da visão à direita (só no desktop). Clique simples navega pelo escopo (`showView`, `router.push` com a escolha
 * otimista); com Ctrl, Meta, Shift, Alt ou botão do meio o link segue sozinho. Sem `visao` na URL a tela renderiza
 * este seletor duas vezes (um por largura, só CSS, pela classe do invólucro) para o `aria-current` dizer a verdade.
 */
export function RequestViewSwitcher({
  current,
  hrefs,
  note,
  className,
}: {
  current: RequestView;
  hrefs: Readonly<Record<RequestView, string>>;
  note: string | null;
  className?: string;
}) {
  const { filters, showView } = useRequestsScope();
  const options: SegmentedOption[] = VIEWS.map(({ view, label, icon }) => ({
    id: view,
    name: label,
    label,
    icon,
    href: hrefs[view],
  }));
  return (
    <div
      data-slot="request-view-switcher"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3",
        className,
      )}
    >
      <Segmented
        mode="link"
        options={options}
        value={shownView(filters, current)}
        onValueChange={(id) => showView(id as RequestView)}
        label="Visão"
        layout="equal"
        className="w-[390px] max-md:w-full"
        itemClassName="gap-2 text-sm leading-[normal]"
      />
      {note !== null && (
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground max-md:hidden">
          {note}
        </span>
      )}
    </div>
  );
}
```

- [ ] **Step 6: Reescrever o `RequestsScreen`** — `src/components/solicitacoes/RequestsScreen.tsx`, arquivo inteiro (ferramenta Write). Conserva as regras de hoje (setor, validação por existência, janela de 30 dias, vazios, `moreHrefs`); muda o cabeçalho, o escopo por fora, as distâncias (`mt-7`/`mt-8`/`mt-4`/`mt-5` no lugar do `gap-6`, as de Passagens e do protótipo), o `layout="fit"`, o subtítulo e os seletores. Confira, ao colar, que as mudanças das Tasks 7 e 10 continuam aqui: `listFilterDestinations(db, selectedDestination)` e o `RequestsScope`/`RequestsPendingArea`.

```tsx
import type { ReactNode } from "react";

import { EmptyState } from "@/components/admin/EmptyState";
import { PageHero } from "@/components/app-shell/PageHero";
import { SectorPicker } from "@/components/passagens/SectorPicker";
import { db } from "@/db";
import { isAdmin } from "@/features/authz/authz";
import { addDays, todayInSaoPaulo } from "@/features/handovers/saoPaulo";
import { resolveScreenSector } from "@/features/handovers/screenSector";
import { resolveHandoverSector } from "@/features/handovers/sectorChoice";
import {
  getRequestFormChoices,
  listFilterDestinations,
  listFilterItems,
  listRequestCreators,
} from "@/features/requests/choices";
import { BOARD_MAX_LIMIT, DESTINATION_OTHER } from "@/features/requests/limits";
import { getRequestGroups, listRequestTable } from "@/features/requests/lists";
import {
  buildRequestsHref,
  clearFiltersHref,
  closedWindowApplies,
  filtersActive,
  moreHref,
  parseRequestFilters,
  type RequestFilters,
  viewHrefs,
} from "@/features/requests/requestFilters";
import {
  boardSummary,
  cancelledSummary,
  tableSummary,
} from "@/features/requests/text";
import type { RequestGroups, RequestStatus } from "@/features/requests/types";
import { viewNote } from "@/features/requests/viewNote";
import { requireUser } from "@/lib/auth/session";
import { REQUEST_STATUSES } from "@/lib/requestStatuses";
import {
  hrefQuery,
  paginationParams,
  type SearchParams,
} from "@/lib/searchParams";

import { NewRequestDialog } from "./NewRequestDialog";
import { RequestBoard } from "./RequestBoard";
import { RequestFiltersForm } from "./RequestFiltersForm";
import { RequestList } from "./RequestList";
import { RequestsPendingArea, RequestsScope } from "./RequestsScope";
import { RequestTable } from "./RequestTable";
import { RequestViewSwitcher } from "./RequestViewSwitcher";

type RequestsScreenProps = {
  searchParams: Promise<SearchParams>;
};

const TITLE = "Solicitações";

// Distâncias do protótipo (medidas.md §1; as mesmas de Passagens). A tela é uma coluna sem `gap`: cada bloco leva a
// margem de topo, e um bloco ausente (operador sem seletor) não deixa gap fantasma. O topo (28; 12 no celular) é o
// `pt-7` do hero.
const AFTER_HERO = "mt-7 max-md:mt-5"; // descrição → seletor de setor (28; 20 no celular)
const BEFORE_FILTERS = "mt-8 max-md:mt-6"; // seletor (ou descrição) → busca (32; 24 no celular)

/**
 * O invólucro de todos os estados da tela (com lista, sem setor, setor inativo, nenhum setor): o mesmo hero com o mesmo
 * padding, para a tela não pular ao trocar de estado. A ação (Nova solicitação) fica à direita do título.
 */
function Shell({
  subtitle,
  action,
  children,
}: {
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={subtitle}
        action={action}
        className="pt-7"
      />
      {children}
    </div>
  );
}

function moreHrefs(
  groups: RequestGroups,
  filters: RequestFilters,
  extras: { sector?: string },
): Record<RequestStatus, string | null> {
  const result: Record<RequestStatus, string | null> = {
    requested: null,
    in_transit: null,
    delivered: null,
    cancelled: null,
  };
  for (const status of REQUEST_STATUSES) {
    const group = groups[status];
    result[status] =
      group.rows.length < group.total && group.limit < BOARD_MAX_LIMIT
        ? moreHref(filters, status, extras)
        : null;
  }
  return result;
}

export async function RequestsScreen({ searchParams }: RequestsScreenProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const today = todayInSaoPaulo(now);
  const parsed = parseRequestFilters(params, today);
  const admin = isAdmin(actor);

  // Admin escolhe o setor (ou "Todos os setores", sem cookie); operador usa o
  // próprio setor e nunca vê o seletor.
  const screen = await resolveScreenSector(db, actor, {
    url: params.setor,
    allowAll: true,
  });
  if (screen.kind === "none") {
    return (
      <Shell>
        <div data-slot="requests-empty" className={AFTER_HERO}>
          <EmptyState
            title="Nenhum setor ativo."
            description="Cadastre ou reative um setor para usar as solicitações."
            action={{ label: "Ir para Setores", href: "/admin/setores" }}
          />
        </div>
      </Shell>
    );
  }
  if (screen.kind === "missing" || screen.kind === "inactive") {
    return (
      <Shell>
        <div data-slot="requests-empty" className={AFTER_HERO}>
          <EmptyState
            title="Seu setor está inativo."
            description="Peça a um administrador para reativá-lo."
          />
        </div>
      </Shell>
    );
  }

  const { sectorId, sectorParam, sectors, cookie } = screen;

  // O destino escolhido entra na lista mesmo além do teto de escolhas (P56); "outro" não é um destino da lista.
  const selectedDestination =
    parsed.destination === DESTINATION_OTHER ? null : parsed.destination;
  const [creators, destinations, items] = await Promise.all([
    listRequestCreators(db, actor, sectorId),
    listFilterDestinations(db, selectedDestination),
    listFilterItems(db, actor, sectorId, parsed.itemId),
  ]);

  // Quem criou, destino e item que o seletor não sabe mostrar viram "todos"
  // antes da consulta ("outro" é uma opção fixa, sempre vale; o item vale se
  // existe no escopo, mesmo além do teto de escolhas).
  const filters: RequestFilters = {
    ...parsed,
    creatorId: creators.some((person) => person.id === parsed.creatorId)
      ? parsed.creatorId
      : null,
    destination:
      parsed.destination === DESTINATION_OTHER ||
      destinations.some((entry) => entry.id === parsed.destination)
        ? parsed.destination
        : null,
    itemId: items.some((entry) => entry.id === parsed.itemId)
      ? parsed.itemId
      : null,
  };
  const extras = sectorParam === null ? {} : { sector: sectorParam };
  // O seletor leva o query dos filtros já validados (sem o setor): o servidor
  // o reinterpreta ao trocar de setor (P45).
  const picker: ReactNode =
    sectorParam === null ? null : (
      <SectorPicker
        sectors={sectors}
        selectedId={sectorParam}
        path="/solicitacoes"
        allowAll
        query={hrefQuery(buildRequestsHref(filters))}
        layout="fit"
      />
    );
  const showSector = admin && sectorId === null;

  const formSectors = showSector ? sectors : null;
  const initialSectorId =
    sectorId ??
    (() => {
      const first = resolveHandoverSector(sectors, { url: undefined, cookie });
      return first.kind === "sector" ? first.sector.id : "";
    })();
  const choices = await getRequestFormChoices(
    db,
    showSector ? sectors.map((entry) => entry.id) : [initialSectorId],
  );

  const input = { sectorId, filters };
  const table =
    filters.view === "table"
      ? await listRequestTable(db, actor, input, now)
      : null;
  const groups =
    table === null ? await getRequestGroups(db, actor, input, now) : null;

  const closedWindow = closedWindowApplies(filters);
  // A visão que aparece: o Quadro não tem coluna de Canceladas, então com
  // Status = Cancelada a Lista ocupa o lugar dele (corpo e seletor concordam).
  const shownView =
    table === null && filters.status === "cancelled" ? "list" : filters.view;
  // Com Status = Cancelada fora da Tabela os três primeiros totais são zero: o subtítulo conta só as canceladas.
  const subtitle =
    table !== null
      ? tableSummary(table.total)
      : groups === null
        ? undefined
        : filters.status === "cancelled"
          ? cancelledSummary(groups.cancelled.total, closedWindow)
          : boardSummary(
              {
                requested: groups.requested.total,
                in_transit: groups.in_transit.total,
                delivered: groups.delivered.total,
              },
              closedWindow,
            );
  const empty =
    table !== null
      ? table.total === 0
      : groups !== null &&
        REQUEST_STATUSES.every((status) => groups[status].total === 0);

  // Os filtros do formulário nunca começam em branco: o intervalo abre com a
  // última semana quando o período ainda é "Todo o período".
  const formFilters: RequestFilters = {
    ...filters,
    from: filters.from ?? addDays(today, -6),
    to: filters.to ?? today,
    delivery: {
      ...filters.delivery,
      from: filters.delivery.from ?? addDays(today, -6),
      to: filters.delivery.to ?? today,
    },
  };
  const hrefs = viewHrefs(filters, extras);

  let body: ReactNode;
  if (empty) {
    body = filtersActive(filters) ? (
      <EmptyState
        title="Nenhuma solicitação com esses filtros."
        description="Mude ou limpe os filtros para ver mais."
        action={{
          label: "Limpar filtros",
          href: clearFiltersHref(filters.view, extras),
        }}
      />
    ) : (
      <EmptyState
        title="Nenhuma solicitação para mostrar."
        description={
          table !== null
            ? "Use “Nova solicitação” para criar uma."
            : "Aparecem aqui as abertas e as entregues ou canceladas nos últimos 30 dias. Use “Nova solicitação” para criar uma."
        }
      />
    );
  } else if (table !== null) {
    body = (
      <RequestTable
        page={table}
        showSector={showSector}
        pageParams={paginationParams(buildRequestsHref(filters, extras))}
      />
    );
  } else if (groups !== null) {
    const more = moreHrefs(groups, filters, extras);
    const board = (
      <RequestBoard
        groups={groups}
        moreHrefs={more}
        showSector={showSector}
        closedWindow={closedWindow}
      />
    );
    const list = (
      <RequestList
        groups={groups}
        moreHrefs={more}
        showSector={showSector}
        closedWindow={closedWindow}
      />
    );
    // Sem `visao` o servidor não sabe a largura: as duas visões vão no DOM e o
    // CSS mostra a Lista abaixo de md e o Quadro de md em diante.
    body =
      shownView === "board" ? (
        board
      ) : shownView === "list" ? (
        list
      ) : (
        <>
          <div className="hidden md:block">{board}</div>
          <div className="md:hidden">{list}</div>
        </>
      );
  }

  // Sem `visao` o servidor não sabe a largura: dois seletores, um por largura (só CSS, pela classe do invólucro), cada
  // um com a nota da própria visão.
  const switchers =
    shownView === null ? (
      <>
        <RequestViewSwitcher
          current="list"
          hrefs={hrefs}
          note={viewNote("list", closedWindow)}
          className="md:hidden"
        />
        <RequestViewSwitcher
          current="board"
          hrefs={hrefs}
          note={viewNote("board", closedWindow)}
          className="hidden md:flex"
        />
      </>
    ) : (
      <RequestViewSwitcher
        current={shownView}
        hrefs={hrefs}
        note={viewNote(shownView, closedWindow)}
      />
    );

  return (
    <RequestsScope filters={filters} extras={extras}>
      <Shell
        subtitle={subtitle}
        action={
          <NewRequestDialog
            trigger="hero"
            sectors={formSectors}
            initialSectorId={initialSectorId}
            choices={choices}
            originRef={null}
          />
        }
      >
        {picker && (
          <div data-slot="requests-picker" className={AFTER_HERO}>
            {picker}
          </div>
        )}
        <div data-slot="requests-filters" className={BEFORE_FILTERS}>
          <RequestFiltersForm
            key={buildRequestsHref(filters, extras)}
            filters={formFilters}
            destinations={destinations}
            creators={creators}
            items={items}
            sectorParam={sectorParam}
          />
        </div>
        <div data-slot="requests-view" className="mt-4">
          {switchers}
        </div>
        <div data-slot="requests-body" className="mt-5">
          <RequestsPendingArea>{body}</RequestsPendingArea>
        </div>
      </Shell>
    </RequestsScope>
  );
}
```

- [ ] **Step 7: Rodar e ver passar** — Run: `bunx vitest run src/features/requests/viewNote.test.ts src/components/solicitacoes/NewRequestDialog.test.tsx src/components/solicitacoes/RequestViewSwitcher.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx` · Expected: PASS (todos). Se o Biome reclamar de formatação ou da ordem dos imports no passo do portão, `bunx biome check --write <os arquivos>` resolve (nunca mude o conteúdo à mão por isso).

- [ ] **Step 8: Registrar no `ui-registry.md`** (no mesmo commit). Rode no PowerShell (o texto tem acento: não use o Bash para isto):

```powershell
node scripts/visual/registry.mjs NewRequestDialog troca '✅ pronto (2026-11-24)' '✏️ estendido (2026-12-01)'
node scripts/visual/registry.mjs NewRequestDialog historico '2026-12-01 — Solicitações refeita (Task 12, SE-E10): prop `trigger` ("button", o padrão e o de hoje; "hero", o do cabeçalho de Solicitações). O hero é um botão só (nome acessível "Nova solicitação"): pílula de 48 com `Plus` de 18 e o texto (`gap-2`, `pl-[18px]`) e, abaixo de 860, círculo de 48 só com o ícone de 20 (`max-md:size-12`, texto em `max-md:sr-only`), com tooltip que só aparece no celular (`md:hidden`). Sem `DialogTrigger` (Tooltip e diálogo não aninham gatilhos): o diálogo é controlado, o botão leva `aria-haspopup="dialog"` e `aria-expanded`, e o `finalFocus` do `DialogContent` devolve o foco a ele. `triggerVariant` e `triggerClassName` valem só para o "button"; a passagem (`NewHandover`) não muda.'
node scripts/visual/registry.mjs RequestViewSwitcher troca '✅ pronto (2026-11-24)' '✏️ estendido (2026-12-01)'
node scripts/visual/registry.mjs RequestViewSwitcher troca '`<nav aria-label="Visão">` com três `<Link className={buttonVariants(...)}>` (ícones `SquareKanban`, `List`, `Table2`); o da visão atual é `default` e tem `aria-current="page"`. Aceita `className` (a tela usa `md:hidden` / `hidden md:flex`).' '`"use client"`. Invólucro `data-slot="request-view-switcher"` (leva o `className`: a tela usa `md:hidden` / `hidden md:flex` sem `visao`) com o `Segmented mode="link"` (`<nav aria-label="Visão">`, um `<Link>` por visão com `SquareKanban`, `List`, `Table2`, `aria-current="page"`, sem `radiogroup`), 390×48 no desktop e `max-md:w-full`, Satoshi 14 com gap 8, e a nota mono 13 à direita (`note`, `max-md:hidden`; `viewNote` decide o texto). O clique simples chama `showView` do `RequestsScope` (`router.push` com a escolha otimista: o `aria-current` muda antes do servidor); com modificador o link segue sozinho. A visão marcada é a do filtro otimista; sem `visao` vale o `current` da instância; Status = Cancelada fora da Tabela marca a Lista.'
node scripts/visual/registry.mjs RequestViewSwitcher troca '`buttonVariants`, `Link`.' '`Segmented` (modo link), `useRequestsScope`, `viewNote`.'
node scripts/visual/registry.mjs RequestViewSwitcher historico '2026-12-01 — Solicitações refeita (Task 12, SE-E4): vira o `Segmented` em modo link, com a nota da visão e a escolha otimista pelo escopo; a assinatura ganha `note`. Os links, o `aria-current` e os dois seletores sem `visao` seguem.'
node scripts/visual/registry.mjs RequestsScreen historico '2026-12-01 — Solicitações refeita (Task 12): o `RequestsScope` envolve o cabeçalho inteiro; "Nova solicitação" é a `action` do `PageHero` (`NewRequestDialog trigger="hero"`), sem `div` por fora; o seletor de setor é `layout="fit"`; a coluna sai do `gap-6` para as distâncias do protótipo (hero `pt-7`; seletor `mt-7`/`max-md:mt-5`; busca `mt-8`/`max-md:mt-6`; visão `mt-4`; corpo `mt-5`); o corpo fica no `RequestsPendingArea`; cada seletor de visão leva a nota (`viewNote`); com Status = Cancelada fora da Tabela o subtítulo é `cancelledSummary` ("N canceladas nos últimos 30 dias", sem a janela com período ou entrega escolhidos).'
node scripts/visual/registry.mjs SectorPicker historico '2026-12-01 — Solicitações refeita (Task 12): a tela de Solicitações passa `layout="fit"` (como Passagens); a peça não muda.'
```

Expected: oito linhas `ok: <Componente> (historico|troca)`. Mexeu em peça já verificada no pixel (`SectorPicker` só mudou de uso; o `PageHero` ganha uso de `action`): registrar para o controlador rerodar os pares da tela dona no passe de pixel.

- [ ] **Step 9: Portão da tarefa** — Run: `bun run check-types` · `bun run lint` · `bunx vitest run src/features/requests/viewNote.test.ts src/components/solicitacoes/NewRequestDialog.test.tsx src/components/solicitacoes/RequestViewSwitcher.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx src/components/app-shell/PageHero.test.tsx src/components/passagens/SectorPicker.test.tsx test/uiRegistryDoc.test.ts` · Expected: tudo verde, 0 erros. Os testes de movimento não mudam (a tarefa não cria animação própria: o thumb do seletor é do `Segmented`, o aperto é do `PressButton`).

- [ ] **Step 10: Commit** — gravar a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacoes/msg-task-12.txt`:

```text
feat(solicitacoes): cabeçalho com PageHero action, gatilho hero e visão em Segmented link

"Nova solicitação" vira a ação do PageHero: pílula de 48 no desktop e círculo de 48
com tooltip abaixo de 860 (NewRequestDialog trigger="hero", um botão só; a passagem
segue com o gatilho padrão). O seletor de setor usa layout fit. O seletor de visão
vira Segmented em modo link (390x48, largura total no celular) com a nota mono da
visão e a escolha otimista pelo RequestsScope. Com Status = Cancelada o subtítulo
conta as canceladas. A coluna sai do gap-6 para as distâncias do protótipo.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/requests/viewNote.ts src/features/requests/viewNote.test.ts src/components/solicitacoes/NewRequestDialog.tsx src/components/solicitacoes/NewRequestDialog.test.tsx src/components/solicitacoes/RequestViewSwitcher.tsx src/components/solicitacoes/RequestViewSwitcher.test.tsx src/components/solicitacoes/RequestsScreen.tsx src/components/solicitacoes/RequestsScreen.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-12.txt`

---

### Task 13: Sheet de filtros, barra de busca e pílulas, botão do celular; saem o formulário e o `key`

**Spec:** §6.2, SE-E2, SE-E3, SE-E5, SE-E7, SE-E23 · **Redator:** R6 · **Depende de:** T3, T5, T6, T8, T10, T11, T12

**Files:**
- Create: `src/components/filters/SheetSection.tsx` e `SheetSection.test.tsx` (Step 0, `refactor` próprio); Modify: `src/components/passagens/HistoryFiltersSheet.tsx` (importa o `SheetSection`)
- Create: `src/components/solicitacoes/RequestFiltersSheet.tsx`
- Create: `src/components/solicitacoes/RequestFiltersBar.tsx` (`RequestFiltersBar` e `RequestFiltersMobileButton`)
- Modify: `src/components/solicitacoes/RequestsScreen.tsx` (sai o `RequestFiltersForm`, o `key` e o `formFilters`; entram a barra, o sheet e o botão do celular na ação do hero; o `seeTotal`)
- Delete: `src/components/solicitacoes/RequestFiltersForm.tsx`, `src/components/solicitacoes/RequestFiltersForm.test.tsx`
- Modify: `.context/ui-registry.md` (entradas novas `RequestFiltersSheet` e `RequestFiltersBar`; `RequestFiltersForm` removido; `RequestsScreen`)
- Test: `src/components/solicitacoes/RequestFiltersSheet.test.tsx` (novo), `src/components/solicitacoes/RequestFiltersBar.test.tsx` (novo), `src/components/solicitacoes/RequestsScreen.test.tsx` (muda e ganha casos)

**Interfaces:**
- Consumes: `useRequestsScope()` (`filters`, `apply`, `clear`, `sheetOpen`, `setSheetOpen`); `ClearRequestFiltersButton variant="text"`; `RequestSearch`, `ActiveFilterChips`; `FilterSheet width="wide"`, `confirmLabel: ReactNode`, `clearDisabled`; `FiltersButton variant="circle" | "pill"` (`count`, `onClick`); `SwitchRow`; `Segmented` (modo radio, `size="sm"`, `focusRing="pill"`); `ChipGroup size="sm"`; `CheckList`; `DateRangeField maxDays={null} labels`; `STATUS_OPTIONS`, `PERIOD_OPTIONS`, `DELIVERY_OPTIONS`, `ALL_VALUE`, `destinationOptions`, `creatorOptions`, `itemOptions(items, allSectors)`, `RequestFilterChoices`; `activeRequestFilterCount(filters)`.
- Produces:
  - `export type SeeTotal = number | { board: number; list: number }` e `RequestFiltersSheet(props: { choices: RequestFilterChoices; seeTotal: SeeTotal; today: string })`
  - `RequestFiltersBar(props: { choices: RequestFilterChoices })` e `RequestFiltersMobileButton()`
  - `RequestsScreen` sem o formulário: a barra no bloco `data-slot="requests-filters"`, o sheet no fim do `Shell`, o botão do celular na ação do hero.

Testes existentes que mudam (`grep -rl "RequestFiltersForm\|Aplicar filtros\|getByLabelText(\"Status\")" src test e2e`): `RequestFiltersForm.test.tsx` é apagado e os casos que valem migram assim: valores da URL e "nunca em branco" → `RequestFiltersSheet.test.tsx` (marcados na abertura); opções de destino, pessoas, período, status e item → `RequestFiltersSheet.test.tsx`; "De/Até só no Intervalo, já preenchidos", Intervalo na URL e os dois intervalos → `RequestFiltersSheet.test.tsx`; "Outro vai para a URL" → `RequestFiltersSheet.test.tsx`; "Limpar filtros mantém visão e setor" → `RequestFiltersBar.test.tsx` e o "Limpar" do sheet; busca de 80 e 16px → `RequestSearch.test.tsx` (Task 11); "Aplicar filtros" não existe mais (a barra prova a ausência). `RequestsScreen.test.tsx`: os casos que liam `getByLabelText("Quem criou" | "Destino" | "Status" | "Paradas" | "Entregue em" | "Entregue de/até" | "Item")` passam a conferir as pílulas (`Remover filtro …`) ou o sheet aberto; os dois casos com o link "Limpar filtros" do vazio continuam (o vazio vira botão na Task 18). Nenhum E2E de hoje usa o formulário.

- [ ] **Step 0: `refactor(filters)`: o título de seção do sheet vira peça compartilhada** (commit próprio, antes dos testes
  da tarefa; nenhum valor visual muda). O `SheetSection` de `src/components/passagens/HistoryFiltersSheet.tsx` é o mesmo que o
  sheet de Solicitações precisa: extrair em vez de duplicar (Global Constraints, "acrescente variante em vez de duplicar").

  (a) Arquivo novo `src/components/filters/SheetSection.tsx` (ferramenta Write), com o markup de hoje, sem mudar uma classe:

```tsx
import type { ReactNode } from "react";

/**
 * Título de seção de um sheet de filtros: eyebrow mono 12 em caixa alta pela CSS e gap de 10 até o controle. Passagens e
 * Solicitações usam o mesmo.
 */
export function SheetSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <span className="font-mono text-[12px] leading-none font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {title}
      </span>
      {children}
    </section>
  );
}
```

  (b) Teste novo `src/components/filters/SheetSection.test.tsx` (Write):

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SheetSection } from "./SheetSection";

describe("SheetSection", () => {
  it("desenha a seção com o título e o conteúdo, na ordem", () => {
    const { container } = render(
      <SheetSection title="Status">
        <button type="button">Abertas</button>
      </SheetSection>,
    );
    const section = container.querySelector("section");
    expect(section).not.toBeNull();
    expect(section).toHaveClass("flex", "flex-col", "gap-2.5");
    const title = screen.getByText("Status");
    expect(title.tagName).toBe("SPAN");
    expect(title).toHaveClass("font-mono", "text-[12px]", "uppercase", "text-muted-foreground");
    expect(section?.firstElementChild).toBe(title);
    expect(screen.getByRole("button", { name: "Abertas" })).toBeInTheDocument();
  });

  it("título longo e conteúdo vazio não quebram", () => {
    const long = "Entregue em um intervalo muito longo de dias";
    const { container } = render(<SheetSection title={long}>{null}</SheetSection>);
    expect(screen.getByText(long)).toBeInTheDocument();
    expect(container.querySelector("section")?.children).toHaveLength(1);
  });
});
```

  (c) `src/components/passagens/HistoryFiltersSheet.tsx` (Edit): apague a função local `SheetSection` inteira (o bloco
  `function SheetSection({ … }) { … }` logo depois dos imports) e acrescente `import { SheetSection } from "@/components/filters/SheetSection";`
  junto dos outros imports de `@/components/filters/`. Se o `ReactNode` ficar sem uso, tire-o do import.

  (d) `.context/ui-registry.md` (Edit): entrada nova logo antes de `### FiltersButton`:

```markdown
### SheetSection

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/SheetSection.tsx`
- **Propósito:** o título de seção de um sheet de filtros (Passagens e Solicitações).
- **Como funciona:** `<section>` em coluna com gap de 10; eyebrow mono 12, `leading-none`, 500, caixa alta pela CSS,
  `tracking-[0.06em]`, `--muted-foreground`; depois o controle (`children`).
- **Usa:** tokens `muted-foreground`.
- **Histórico:** 2026-12-01 - Solicitações refeita (Task 13): extraído do `HistoryFiltersSheet`, sem mudar um valor visual.
```

  e, no `Histórico` do `HistoryFiltersSheet`, acrescente: `2026-12-01 - Solicitações refeita (Task 13): o título de seção passa a vir do `SheetSection` compartilhado (mesmo markup).`

  (e) Rode: `bunx vitest run src/components/filters/SheetSection.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFiltersMobile.test.tsx test/uiRegistryDoc.test.ts`
  · Expected: PASS (os testes de Passagens sem mudar asserção). Depois `bun run check-types` e `bun run lint`.

  (f) Commit: grave com Write `.git/sdd/visual-solicitacoes/msg-task-13-refactor.txt`:

```
refactor(filters): SheetSection compartilhado entre os sheets de filtros

O título de seção do sheet de Passagens sai do HistoryFiltersSheet para
components/filters, para o sheet de Solicitações usar o mesmo, sem
duplicar. Nenhum valor visual muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

  Run: `git add src/components/filters/SheetSection.tsx src/components/filters/SheetSection.test.tsx src/components/passagens/HistoryFiltersSheet.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-13-refactor.txt`

- [ ] **Step 1: Escrever os testes que falham**

Arquivo novo `src/components/solicitacoes/RequestFiltersSheet.test.tsx`:

```tsx
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { addDays } from "@/features/handovers/saoPaulo";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
import {
  defaultRequestFilters,
  parseRequestFilters,
  type RequestFilters,
} from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
} from "../../../test/historyScope";
import { RequestFiltersSheet, type SeeTotal } from "./RequestFiltersSheet";
import { RequestsScope, useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

const TODAY = "2026-11-23";
const DOCA = "11111111-1111-4111-8111-111111111111";
const ANTIGO = "22222222-2222-4222-8222-222222222222";
const REDE = "33333333-3333-4333-8333-333333333333";
const CINTA = "44444444-4444-4444-8444-444444444444";
const FITA_ULD = "55555555-5555-4555-8555-555555555555";
const FITA_RAMPA = "66666666-6666-4666-8666-666666666666";

const CHOICES: RequestFilterChoices = {
  destinations: [
    { id: DOCA, name: "Doca 3", active: true },
    { id: ANTIGO, name: "Galpão Velho", active: false },
  ],
  creators: [
    { id: "ana", name: "Ana Teste" },
    { id: "bruno", name: "Bruno Teste" },
  ],
  items: [
    { id: REDE, name: "Rede de proteção", unit: "rede", sectorName: "ULD" },
    { id: CINTA, name: "Cinta", unit: "peça", sectorName: "ULD" },
  ],
  allSectors: false,
};

type Setup = {
  filters?: RequestFilters;
  choices?: RequestFilterChoices;
  seeTotal?: SeeTotal;
  extras?: { sector?: string };
};

function OpenButton() {
  const { setSheetOpen } = useRequestsScope();
  return (
    <button type="button" onClick={() => setSheetOpen(true)}>
      Abrir filtros
    </button>
  );
}

function tree({
  filters = defaultRequestFilters(),
  choices = CHOICES,
  seeTotal = 17,
  extras = {},
}: Setup = {}) {
  return (
    <TooltipProvider>
      <RequestsScope filters={filters} extras={extras}>
        <OpenButton />
        <RequestFiltersSheet
          choices={choices}
          seeTotal={seeTotal}
          today={TODAY}
        />
      </RequestsScope>
    </TooltipProvider>
  );
}

async function openSheet(setup: Setup = {}) {
  const view = render(tree(setup));
  await userEvent.click(screen.getByRole("button", { name: "Abrir filtros" }));
  await screen.findByRole("dialog", { name: "Filtros das solicitações" });
  return {
    ...view,
    showUrl: (filters: RequestFilters) =>
      view.rerender(tree({ ...setup, filters })),
  };
}

const group = (name: string) => screen.getByRole("radiogroup", { name });
const radiosOf = (name: string) =>
  within(group(name)).getAllByRole("radio");
const radio = (groupName: string, name: string) =>
  within(group(groupName)).getByRole("radio", { name });
const checked = (element: HTMLElement) =>
  element.getAttribute("aria-checked") === "true";

describe("RequestFiltersSheet", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
  });

  it("começa fechado; o escopo abre com o título 'Filtros', as seis seções e o 'Ver N'", async () => {
    render(tree());
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Abrir filtros" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Filtros das solicitações",
    });
    expect(within(dialog).getByText("Filtros")).toBeInTheDocument();
    for (const name of ["Status", "Período", "Entregue em", "Destino", "Quem criou", "Item"]) {
      expect(within(dialog).getByRole("radiogroup", { name })).toBeInTheDocument();
    }
    expect(within(dialog).getByRole("switch", { name: "Só as paradas" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Ver 17 solicitações" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aplicar filtros" })).toBeNull();
  });

  it("os rótulos de seção são mono de 12px, em caixa alta pela CSS, na ordem do protótipo", async () => {
    await openSheet();

    const titles = [...document.querySelectorAll("span.font-mono")].map((node) => node.textContent);
    expect(titles).toEqual(["Status", "Período", "Entregue em", "Destino", "Quem criou", "Item"]);
    for (const node of document.querySelectorAll("span.font-mono")) {
      expect(node).toHaveClass("text-[12px]", "leading-none", "uppercase");
    }
  });

  it("nunca começa em branco: cada seção abre no padrão marcado", async () => {
    await openSheet();

    expect(checked(radio("Status", "Todos os status"))).toBe(true);
    expect(screen.getByRole("switch", { name: "Só as paradas" })).toHaveAttribute("aria-checked", "false");
    expect(checked(radio("Período", "Todo o período"))).toBe(true);
    expect(checked(radio("Entregue em", "Qualquer data"))).toBe(true);
    expect(checked(radio("Destino", "Todos os destinos"))).toBe(true);
    expect(checked(radio("Quem criou", "Todas as pessoas"))).toBe(true);
    expect(checked(radio("Item", "Todos os itens"))).toBe(true);
    expect(screen.queryByLabelText("De")).toBeNull();
    expect(screen.queryByLabelText("Entregue de")).toBeNull();
  });

  it("os valores da URL chegam marcados", async () => {
    await openSheet({
      filters: parseRequestFilters(
        {
          status: "nao-canceladas",
          parada: "1",
          periodo: "30",
          entrega: "7",
          destino: DOCA,
          criador: "ana",
          item: REDE,
        },
        TODAY,
      ),
    });

    expect(checked(radio("Status", "Não canceladas"))).toBe(true);
    expect(screen.getByRole("switch", { name: "Só as paradas" })).toHaveAttribute("aria-checked", "true");
    expect(checked(radio("Período", "Últimos 30 dias"))).toBe(true);
    expect(checked(radio("Entregue em", "Últimos 7 dias"))).toBe(true);
    expect(checked(radio("Destino", "Doca 3"))).toBe(true);
    expect(checked(radio("Quem criou", "Ana Teste"))).toBe(true);
    expect(checked(radio("Item", "Rede de proteção (rede)"))).toBe(true);
  });

  it("as opções são escolhas fechadas, com os rótulos do contrato", async () => {
    await openSheet();

    const texts = (name: string) => radiosOf(name).map((node) => node.textContent);
    expect(texts("Status")).toEqual([
      "Todos os status",
      "Abertas",
      "Não canceladas",
      "Solicitada",
      "Em separação / Trânsito",
      "Entregue",
      "Cancelada",
    ]);
    expect(texts("Período")).toEqual(["Todo", "7 dias", "30 dias", "Intervalo"]);
    expect(texts("Entregue em")).toEqual(["Qualquer", "7 dias", "30 dias", "Intervalo"]);
    expect(texts("Destino")).toEqual([
      "Todos os destinos",
      "Doca 3",
      "Galpão Velho (inativo)",
      "Outro",
    ]);
    expect(texts("Quem criou")).toEqual(["Todas as pessoas", "Ana Teste", "Bruno Teste"]);
    expect(texts("Item")).toEqual(["Todos os itens", "Rede de proteção (rede)", "Cinta (peça)"]);
  });

  it("escolher um status aplica na hora com replace (nunca push, nunca 'Aplicar')", async () => {
    await openSheet();

    await userEvent.click(radio("Status", "Entregue"));

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/solicitacoes?status=entregue", { scroll: false });
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("'Só as paradas' liga e desliga o filtro na URL", async () => {
    const view = await openSheet();

    await userEvent.click(screen.getByRole("switch", { name: "Só as paradas" }));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?parada=1", { scroll: false });

    view.showUrl(parseRequestFilters({ parada: "1" }, TODAY));
    await userEvent.click(screen.getByRole("switch", { name: "Só as paradas" }));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", { scroll: false });
  });

  it("Período: 7 dias vai para a URL e 'Todo' a limpa", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Período", "Últimos 7 dias"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?periodo=7", { scroll: false });

    view.showUrl(parseRequestFilters({ periodo: "7" }, TODAY));
    await userEvent.click(radio("Período", "Todo o período"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", { scroll: false });
  });

  it("Período em Intervalo aplica a última semana e abre os cartões De e Até já preenchidos", async () => {
    const view = await openSheet();
    expect(screen.queryByLabelText("De")).toBeNull();

    await userEvent.click(radio("Período", "Intervalo"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?periodo=intervalo&de=2026-11-17&ate=2026-11-23",
      { scroll: false },
    );

    view.showUrl(parseRequestFilters({ periodo: "intervalo", de: "2026-11-17", ate: "2026-11-23" }, TODAY));
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-17");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-23");
  });

  it("o Intervalo não tem teto de 93 dias (200 dias vão para a URL)", async () => {
    await openSheet({
      filters: parseRequestFilters({ periodo: "intervalo", de: "2026-11-17", ate: TODAY }, TODAY),
    });
    const from = addDays(TODAY, -200);

    fireEvent.change(screen.getByLabelText("De"), { target: { value: from } });
    fireEvent.blur(screen.getByLabelText("De"));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/solicitacoes?periodo=intervalo&de=${from}&ate=${TODAY}`,
      { scroll: false },
    );
  });

  it("Entregue em: 7 dias e Intervalo (com os rótulos Entregue de e Entregue até)", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Entregue em", "Últimos 7 dias"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?entrega=7", { scroll: false });

    await userEvent.click(radio("Entregue em", "Intervalo"));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/solicitacoes?entrega=intervalo&entrega_de=2026-11-17&entrega_ate=2026-11-23",
      { scroll: false },
    );

    view.showUrl(
      parseRequestFilters(
        { entrega: "intervalo", entrega_de: "2026-11-17", entrega_ate: "2026-11-23" },
        TODAY,
      ),
    );
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-17");
    expect(screen.getByLabelText("Entregue até")).toHaveValue("2026-11-23");
    // Os cartões do período de criação continuam fechados.
    expect(screen.queryByLabelText("De")).toBeNull();
  });

  it("os dois intervalos convivem, cada um com os próprios campos", async () => {
    await openSheet({
      filters: parseRequestFilters(
        {
          periodo: "intervalo",
          de: "2026-11-01",
          ate: "2026-11-05",
          entrega: "intervalo",
          entrega_de: "2026-11-10",
          entrega_ate: "2026-11-12",
        },
        TODAY,
      ),
    });

    expect(screen.getByLabelText("De")).toHaveValue("2026-11-01");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-05");
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Entregue até")).toHaveValue("2026-11-12");
  });

  it("Destino: escolhe a lista, o inativo e 'Outro'; 'Todos os destinos' tira o filtro", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Destino", "Doca 3"));
    expect(mocks.replace).toHaveBeenLastCalledWith(`/solicitacoes?destino=${DOCA}`, { scroll: false });
    await userEvent.click(radio("Destino", "Galpão Velho (inativo)"));
    expect(mocks.replace).toHaveBeenLastCalledWith(`/solicitacoes?destino=${ANTIGO}`, { scroll: false });
    await userEvent.click(radio("Destino", "Outro"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?destino=outro", { scroll: false });

    view.showUrl(parseRequestFilters({ destino: "outro" }, TODAY));
    await userEvent.click(radio("Destino", "Todos os destinos"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", { scroll: false });
  });

  it("Quem criou: o chip aplica o criador; 'Todas as pessoas' tira", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Quem criou", "Bruno Teste"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes?criador=bruno", { scroll: false });

    view.showUrl(parseRequestFilters({ criador: "bruno" }, TODAY));
    await userEvent.click(radio("Quem criou", "Todas as pessoas"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", { scroll: false });
  });

  it("Item: escolhe e tira; sem itens a seção não existe", async () => {
    const view = await openSheet();

    await userEvent.click(radio("Item", "Cinta (peça)"));
    expect(mocks.replace).toHaveBeenLastCalledWith(`/solicitacoes?item=${CINTA}`, { scroll: false });

    view.showUrl(parseRequestFilters({ item: CINTA }, TODAY));
    await userEvent.click(radio("Item", "Todos os itens"));
    expect(mocks.replace).toHaveBeenLastCalledWith("/solicitacoes", { scroll: false });
    view.unmount();

    await openSheet({ choices: { ...CHOICES, items: [] } });
    expect(screen.queryByRole("radiogroup", { name: "Item" })).toBeNull();
    expect(screen.getByRole("radiogroup", { name: "Status" })).toBeInTheDocument();
  });

  it("em 'Todos os setores' o item de mesmo nome em dois setores ganha o setor; num setor só, não", async () => {
    const twins = [
      { id: FITA_ULD, name: "Fita", unit: "rolo", sectorName: "ULD" },
      { id: FITA_RAMPA, name: "Fita", unit: "rolo", sectorName: "Rampa" },
      { id: CINTA, name: "Cinta", unit: "peça", sectorName: "ULD" },
    ];
    const view = await openSheet({ choices: { ...CHOICES, items: twins, allSectors: true } });

    expect(radiosOf("Item").map((node) => node.textContent)).toEqual([
      "Todos os itens",
      "Fita (rolo) · ULD",
      "Fita (rolo) · Rampa",
      "Cinta (peça)",
    ]);
    view.unmount();

    await openSheet({ choices: { ...CHOICES, items: twins, allSectors: false } });
    expect(radiosOf("Item").map((node) => node.textContent)).toEqual([
      "Todos os itens",
      "Fita (rolo)",
      "Fita (rolo)",
      "Cinta (peça)",
    ]);
  });

  it("'Limpar' fica desativado sem filtro (focável, não navega) e a busca não conta (SO-D2)", async () => {
    await openSheet({ filters: { ...defaultRequestFilters(), search: "rede" } });

    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(clear);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("'Limpar' com filtro volta ao padrão por replace e preserva visão e setor", async () => {
    await openSheet({
      filters: parseRequestFilters({ visao: "lista", status: "abertas", parada: "1" }, TODAY),
      extras: { sector: "abc" },
    });

    await userEvent.click(screen.getByRole("button", { name: "Limpar" }));

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/solicitacoes?visao=lista&setor=abc", { scroll: false });
  });

  it("'Ver N' diz o total do servidor: plural, singular e vazio", async () => {
    const view = await openSheet({ seeTotal: 1 });
    expect(screen.getByRole("button", { name: "Ver 1 solicitação" })).toBeInTheDocument();
    view.unmount();

    const zero = await openSheet({ seeTotal: 0 });
    expect(screen.getByRole("button", { name: "Nenhuma solicitação" })).toBeInTheDocument();
    zero.unmount();

    await openSheet({ seeTotal: 17 });
    expect(screen.getByRole("button", { name: "Ver 17 solicitações" })).toBeInTheDocument();
  });

  it("sem `visao` o rodapé traz os dois totais, um por largura (Quadro some no celular; Lista, no desktop)", async () => {
    await openSheet({ seeTotal: { board: 4, list: 5 } });

    const confirm = screen.getByRole("button", { name: /Ver 4 solicitações/ });
    expect(within(confirm).getByText("Ver 4 solicitações")).toHaveClass("max-md:hidden");
    expect(within(confirm).getByText("Ver 5 solicitações")).toHaveClass("md:hidden");
  });

  it("sem `visao` e sem solicitações, os dois rótulos dizem 'Nenhuma solicitação'", async () => {
    await openSheet({ seeTotal: { board: 0, list: 0 } });

    const confirm = screen.getByRole("button", { name: /Nenhuma solicitação/ });
    expect(within(confirm).getAllByText("Nenhuma solicitação")).toHaveLength(2);
  });

  it("'Ver N' fecha o sheet, o Esc também, e o foco volta ao gatilho", async () => {
    await openSheet();

    await userEvent.click(screen.getByRole("button", { name: "Ver 17 solicitações" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Abrir filtros" })).toHaveFocus(),
    );

    await userEvent.click(screen.getByRole("button", { name: "Abrir filtros" }));
    await screen.findByRole("dialog", { name: "Filtros das solicitações" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("a escolha aparece na hora, o 'Ver N' continua o do servidor e o chip volta se a URL não mudou", async () => {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {tree()}
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Abrir filtros" }));
    await screen.findByRole("dialog", { name: "Filtros das solicitações" });

    await userEvent.click(radio("Status", "Entregue"));

    expect(checked(radio("Status", "Entregue"))).toBe(true);
    expect(screen.getByRole("button", { name: "Ver 17 solicitações" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar" })).not.toHaveAttribute("aria-disabled");

    await act(async () => hold.release());
    await waitFor(() =>
      expect(checked(radio("Status", "Todos os status"))).toBe(true),
    );
  });
});
```

Arquivo novo `src/components/solicitacoes/RequestFiltersBar.test.tsx`:

```tsx
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
import {
  defaultRequestFilters,
  parseRequestFilters,
  type RequestFilters,
} from "@/features/requests/requestFilters";
import {
  createNavigationHold,
  NavigationHolder,
} from "../../../test/historyScope";
import {
  RequestFiltersBar,
  RequestFiltersMobileButton,
} from "./RequestFiltersBar";
import { RequestsScope, useRequestsScope } from "./RequestsScope";

const mocks = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

const TODAY = "2026-11-23";
const DOCA = "11111111-1111-4111-8111-111111111111";

const CHOICES: RequestFilterChoices = {
  destinations: [{ id: DOCA, name: "Doca 3", active: true }],
  creators: [
    { id: "ana", name: "Ana Teste" },
    { id: "bruno", name: "Bruno Teste" },
  ],
  items: [],
  allSectors: false,
};

function SheetProbe() {
  const { sheetOpen } = useRequestsScope();
  return <output data-testid="sheet">{sheetOpen ? "aberto" : "fechado"}</output>;
}

function tree(filters: RequestFilters = defaultRequestFilters(), extras: { sector?: string } = {}) {
  return (
    <TooltipProvider>
      <RequestsScope filters={filters} extras={extras}>
        <SheetProbe />
        <RequestFiltersMobileButton />
        <RequestFiltersBar choices={CHOICES} />
      </RequestsScope>
    </TooltipProvider>
  );
}

const pills = () => screen.queryAllByRole("button", { name: /^Remover filtro/ });

describe("RequestFiltersBar", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.replace.mockReset();
  });

  it("sem filtro: a busca, a pílula 'Filtros' sem contador, nenhuma pílula ativa e nenhum 'Limpar filtros'", () => {
    render(tree());

    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);
    expect(pills()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Aplicar filtros" })).toBeNull();
  });

  it("a pílula 'Filtros' e o botão do celular abrem o mesmo sheet (um estado só)", async () => {
    render(tree());
    const [mobile, desktop] = screen.getAllByRole("button", { name: "Filtros" });
    if (!mobile || !desktop) throw new Error("faltou um botão de filtros");
    expect(screen.getByTestId("sheet")).toHaveTextContent("fechado");

    await userEvent.click(desktop);
    expect(screen.getByTestId("sheet")).toHaveTextContent("aberto");
  });

  it("o botão do celular abre o sheet e vive num invólucro md:hidden; a pílula do desktop, num grupo max-md:hidden", async () => {
    const { container } = render(tree());
    const mobileBox = container.querySelector(".md\\:hidden");
    expect(mobileBox).toContainElement(screen.getAllByRole("button", { name: "Filtros" })[0] as HTMLElement);

    await userEvent.click(within(mobileBox as HTMLElement).getByRole("button", { name: "Filtros" }));
    expect(screen.getByTestId("sheet")).toHaveTextContent("aberto");

    const desktopGroup = container.querySelector(".max-md\\:hidden");
    expect(desktopGroup).toContainElement(screen.getAllByRole("button", { name: "Filtros" })[1] as HTMLElement);
  });

  it("filtros ativos: o contador de cada botão e uma pílula removível por filtro", () => {
    render(tree(parseRequestFilters({ status: "entregue", parada: "1", periodo: "7" }, TODAY)));

    expect(screen.getAllByRole("button", { name: "Filtros (3 ativos)" })).toHaveLength(2);
    expect(pills().map((pill) => pill.getAttribute("aria-label"))).toEqual([
      "Remover filtro Status: Entregue",
      "Remover filtro Paradas: Só as paradas",
      "Remover filtro Período: Últimos 7 dias",
    ]);
    expect(screen.getByRole("button", { name: "Limpar filtros" })).toBeInTheDocument();
  });

  it("a busca não entra no contador (SO-D2), mas faz aparecer 'Limpar filtros'", () => {
    render(tree({ ...defaultRequestFilters(), search: "rede" }));

    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /Filtros \(/ })).toBeNull();
    expect(pills()).toHaveLength(0);
    expect(screen.getByRole("searchbox")).toHaveValue("rede");
    expect(screen.getByRole("button", { name: "Limpar filtros" })).toBeInTheDocument();
  });

  it("a pílula remove só o seu filtro, por replace, mantendo visão e setor e voltando à primeira página", async () => {
    render(
      tree(
        {
          ...parseRequestFilters({ visao: "lista", status: "entregue", parada: "1" }, TODAY),
          page: 3,
        },
        { sector: "abc" },
      ),
    );

    await userEvent.click(screen.getByRole("button", { name: "Remover filtro Status: Entregue" }));

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/solicitacoes?visao=lista&parada=1&setor=abc", { scroll: false });
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("'Limpar filtros' zera tudo (a busca também), mantém visão e setor e usa replace", async () => {
    render(
      tree(parseRequestFilters({ visao: "tabela", status: "abertas", busca: "rede" }, TODAY), {
        sector: "abc",
      }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/solicitacoes?visao=tabela&setor=abc", { scroll: false });
  });

  it("a pílula some na hora (escopo otimista) e o contador acompanha, antes do servidor responder", async () => {
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {tree(parseRequestFilters({ status: "entregue" }, TODAY))}
      </>,
    );
    expect(screen.getAllByRole("button", { name: "Filtros (1 ativo)" })).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "Remover filtro Status: Entregue" }));

    expect(pills()).toHaveLength(0);
    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);

    await act(async () => hold.release());
    await waitFor(() => expect(pills()).toHaveLength(1));
  });

  it("o destino inativo e o 'Outro' viram pílulas com o rótulo da opção", () => {
    render(tree(parseRequestFilters({ destino: "outro", criador: "ana" }, TODAY)));

    expect(pills().map((pill) => pill.getAttribute("aria-label"))).toEqual([
      "Remover filtro Destino: Outro",
      "Remover filtro Quem criou: Ana Teste",
    ]);
  });
});
```

Em `src/components/solicitacoes/RequestsScreen.test.tsx`, ferramenta Edit (cada `old_string` aparece uma vez; se algum bloco já tiver mudado nas tarefas anteriores, aplique o mesmo efeito no que estiver lá).

(a) O roteador do teste passa a ser inspecionável. `old_string`:
```tsx
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  unstable_rethrow: () => {},
}));
```
`new_string`:
```tsx
const nav = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    refresh: nav.refresh,
    replace: nav.replace,
  }),
  unstable_rethrow: () => {},
}));
```

(b) Os dois `beforeEach` zeram os espiões (`replace_all: true`). `old_string`:
```tsx
    mocks.readRememberedSector.mockResolvedValue(undefined);
  });
```
`new_string`:
```tsx
    mocks.readRememberedSector.mockResolvedValue(undefined);
    nav.push.mockReset();
    nav.replace.mockReset();
  });
```

(c) O ajudante que abre o sheet. `old_string`:
```tsx
const column = (name: string) => screen.getByRole("region", { name });
```
`new_string`:
```tsx
const column = (name: string) => screen.getByRole("region", { name });

// O sheet abre pelo botão "Filtros" (há dois no DOM: o do celular e a pílula do desktop; qualquer um serve).
async function openFilters() {
  const [button] = screen.getAllByRole("button", { name: /^Filtros/ });
  if (!button) throw new Error("faltou o botão de filtros");
  await userEvent.click(button);
  return screen.findByRole("dialog", { name: "Filtros das solicitações" });
}

const removePills = () =>
  screen.queryAllByRole("button", { name: /^Remover filtro/ });
```

(d) `?criador=`/`?destino=` desconhecidos. `old_string`:
```tsx
    expect(screen.getByLabelText("Quem criou")).toHaveValue("all");
    expect(screen.getByLabelText("Destino")).toHaveValue("all");
  });
```
`new_string`:
```tsx
    // Valores que o sheet não sabe mostrar viram "todos": nenhuma pílula de filtro ativo.
    expect(removePills()).toHaveLength(0);
  });
```

(e) `?destino=outro`. `old_string`:
```tsx
    expect(screen.getByLabelText("Destino")).toHaveValue("outro");
```
`new_string`:
```tsx
    expect(
      screen.getByRole("button", { name: "Remover filtro Destino: Outro" }),
    ).toBeInTheDocument();
```

(f) `?status=entregue`. `old_string`:
```tsx
    expect(screen.getByLabelText("Status")).toHaveValue("delivered");
```
`new_string`:
```tsx
    expect(
      screen.getByRole("button", { name: "Remover filtro Status: Entregue" }),
    ).toBeInTheDocument();
```

(g) `?status=nao-canceladas`. `old_string`:
```tsx
    expect(screen.getByLabelText("Status")).toHaveValue("not_cancelled");
```
`new_string`:
```tsx
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Status: Não canceladas",
      }),
    ).toBeInTheDocument();
```

(h) `?status=` desconhecido. `old_string`:
```tsx
    expect(screen.getByLabelText("Status")).toHaveValue("all");
```
`new_string`:
```tsx
    expect(removePills()).toHaveLength(0);
```

(i) `?parada=1`. `old_string`:
```tsx
    expect(screen.getByLabelText("Paradas")).toHaveValue("stale");
```
`new_string`:
```tsx
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Paradas: Só as paradas",
      }),
    ).toBeInTheDocument();
```

(j) `?entrega=` no Quadro. `old_string`:
```tsx
    expect(screen.getByLabelText("Entregue em")).toHaveValue("range");
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-10-01");
    expect(screen.getByLabelText("Entregue até")).toHaveValue("2026-11-23");
  });
```
`new_string`:
```tsx
    expect(
      screen.getByRole("button", {
        name: "Remover filtro Entregue em: 01/10/2026 a 23/11/2026",
      }),
    ).toBeInTheDocument();
    const dialog = await openFilters();
    expect(within(dialog).getByLabelText("Entregue de")).toHaveValue(
      "2026-10-01",
    );
    expect(within(dialog).getByLabelText("Entregue até")).toHaveValue(
      "2026-11-23",
    );
  });
```

(k) "Entregue em nunca abre em branco" vira o clique que aplica a última semana. `old_string`:
```tsx
    await renderScreen({ visao: "tabela" });

    expect(screen.getByLabelText("Entregue em")).toHaveValue("all");
    await userEvent.selectOptions(
      screen.getByLabelText("Entregue em"),
      "range",
    );

    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-17");
    expect(screen.getByLabelText("Entregue até")).toHaveValue("2026-11-23");
  });
```
`new_string`:
```tsx
    await renderScreen({ visao: "tabela" });

    const dialog = await openFilters();
    await userEvent.click(
      within(
        within(dialog).getByRole("radiogroup", { name: "Entregue em" }),
      ).getByRole("radio", { name: "Intervalo" }),
    );

    // Nunca em branco: o Intervalo aplica na hora a última semana (a URL é a fonte; o replace é do escopo).
    expect(nav.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?visao=tabela&entrega=intervalo&entrega_de=2026-11-17&entrega_ate=2026-11-23",
      { scroll: false },
    );
  });
```
(O teste continua se chamando "Entregue em nunca abre em branco: Intervalo começa na última semana".)

(l) `?item=` conhecido: as opções agora são as do sheet. `old_string`:
```tsx
    expect(screen.getByLabelText("Item")).toHaveValue(rede.id);
    expect(
      within(screen.getByLabelText("Item"))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Todos os itens", "Rede de proteção (rede)"]);
    cleanup();
```
`new_string`:
```tsx
    const dialog = await openFilters();
    const itemRadios = within(
      within(dialog).getByRole("radiogroup", { name: "Item" }),
    ).getAllByRole("radio");
    expect(itemRadios.map((radio) => radio.textContent)).toEqual([
      "Todos os itens",
      "Rede de proteção (rede)",
    ]);
    expect(itemRadios[1]).toHaveAttribute("aria-checked", "true");
    cleanup();
```

(m) item de outro setor ignorado. `old_string`:
```tsx
    expect(screen.queryByText("Pede item alheio")).toBeNull();
    expect(screen.getByLabelText("Item")).toHaveValue("all");
```
`new_string`:
```tsx
    expect(screen.queryByText("Pede item alheio")).toBeNull();
    expect(removePills()).toHaveLength(0);
```

(n) item desconhecido. `old_string`:
```tsx
    expect(screen.getByText("Sem item")).toBeInTheDocument();
    expect(screen.getByLabelText("Item")).toHaveValue("all");
  });

  it("sem nenhum item pedido no escopo não há seletor de Item", async () => {
```
`new_string`:
```tsx
    expect(screen.getByText("Sem item")).toBeInTheDocument();
    expect(removePills()).toHaveLength(0);
  });

  it("sem nenhum item pedido no escopo não há seletor de Item", async () => {
```

(o) sem itens. `old_string`:
```tsx
    expect(screen.queryByLabelText("Item")).toBeNull();
```
`new_string`:
```tsx
    const dialog = await openFilters();
    expect(
      within(dialog).queryByRole("radiogroup", { name: "Item" }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("radiogroup", { name: "Status" }),
    ).toBeInTheDocument();
```

(p) item além do teto. `old_string`:
```tsx
    expect(screen.getByLabelText("Item")).toHaveValue(lastId);
```
`new_string`:
```tsx
    expect(
      screen.getByRole("button", { name: /^Remover filtro Item: Item 200 / }),
    ).toBeInTheDocument();
```

(q) o item do outro setor no escopo do admin. `old_string`:
```tsx
    expect(screen.getByText("Pede o do setor")).toBeInTheDocument();
    expect(screen.getByLabelText("Item")).toHaveValue("all");
```
`new_string`:
```tsx
    expect(screen.getByText("Pede o do setor")).toBeInTheDocument();
    expect(removePills()).toHaveLength(0);
```

(q2) O caso que a Task 10 acrescentou ("as visões ficam dentro da área pendente…") usava o formulário que sai agora como elemento "fora da área pendente". Troque-o pela busca da barra. `old_string`:
```tsx
      screen.getByRole("form", { name: "Filtros das solicitações" }),
      screen.getByRole("navigation", { name: "Visão" }),
```
`new_string`:
```tsx
      screen.getByRole("searchbox"),
      screen.getByRole("navigation", { name: "Visão" }),
```
(e, no título do mesmo caso, "cabeçalho, filtros e seletor de visão ficam fora" continua verdadeiro: a busca é o filtro que está sempre na tela.)

(r) Descrições novas: a barra, as pílulas, o sheet e o "Ver N". Inserir um bloco entre os dois `describe`. `old_string` (a linha de comentário que abre o segundo `describe`):
```tsx
// Os filtros que os números do dashboard abrem: status, parada, entrega e item.
```
`new_string` (o bloco novo, depois a mesma linha):
```tsx
describe("RequestsScreen: busca, pílulas e sheet de filtros", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    nav.push.mockReset();
    nav.replace.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("a barra tem a busca e a pílula 'Filtros'; sem 'Aplicar filtros' e sem o formulário antigo", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "rede" });

    expect(screen.getByRole("searchbox")).toHaveValue("rede");
    expect(screen.queryByRole("button", { name: "Aplicar filtros" })).toBeNull();
    expect(
      screen.queryByRole("form", { name: "Filtros das solicitações" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Período")).toBeNull();
  });

  it("sem filtro e sem busca: nenhuma pílula e nenhum 'Limpar filtros' na barra", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista" });

    expect(removePills()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).toBeNull();
  });

  it("a busca não conta no botão, mas 'Limpar filtros' aparece (e é um botão do escopo)", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "rede" });

    expect(screen.getAllByRole("button", { name: "Filtros" })).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(nav.replace).toHaveBeenCalledExactlyOnceWith("/solicitacoes?visao=lista", { scroll: false });
  });

  it("filtros ativos viram pílulas e o contador; remover uma mantém visão e setor do admin", async () => {
    const { sector } = await seed();
    admin();

    await renderScreen({
      visao: "lista",
      setor: sector.id,
      status: "entregue",
      parada: "1",
      periodo: "7",
    });

    expect(screen.getAllByRole("button", { name: "Filtros (3 ativos)" })).toHaveLength(2);
    expect(removePills().map((pill) => pill.getAttribute("aria-label"))).toEqual([
      "Remover filtro Status: Entregue",
      "Remover filtro Paradas: Só as paradas",
      "Remover filtro Período: Últimos 7 dias",
    ]);

    await userEvent.click(screen.getByRole("button", { name: "Remover filtro Status: Entregue" }));

    expect(nav.replace).toHaveBeenCalledExactlyOnceWith(
      `/solicitacoes?visao=lista&periodo=7&parada=1&setor=${sector.id}`,
      { scroll: false },
    );
  });

  it("o destino inativo escolhido pela URL vira pílula com '(inativo)' (P56)", async () => {
    const { sector, ana } = await seed();
    const velho = await insertDestination(db, { name: "Galpão Velho", active: false });
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: velho.id,
      description: "Para o galpão velho",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", destino: velho.id });

    expect(screen.getByText("Para o galpão velho")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover filtro Destino: Galpão Velho (inativo)" }),
    ).toBeInTheDocument();
  });

  it("o sheet abre pelo botão com os valores da URL marcados", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", status: "entregue", parada: "1", periodo: "7" });
    const dialog = await openFilters();

    const status = within(dialog).getByRole("radiogroup", { name: "Status" });
    expect(within(status).getByRole("radio", { name: "Entregue" })).toHaveAttribute("aria-checked", "true");
    expect(within(dialog).getByRole("switch", { name: "Só as paradas" })).toHaveAttribute("aria-checked", "true");
    const period = within(dialog).getByRole("radiogroup", { name: "Período" });
    expect(within(period).getByRole("radio", { name: "Últimos 7 dias" })).toHaveAttribute("aria-checked", "true");
  });

  it("escolher no sheet aplica na hora, pela URL (replace, visão mantida), sem 'Aplicar filtros'", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);
    await renderScreen({ visao: "quadro" });
    const dialog = await openFilters();

    await userEvent.click(
      within(within(dialog).getByRole("radiogroup", { name: "Status" })).getByRole("radio", {
        name: "Abertas",
      }),
    );

    expect(nav.replace).toHaveBeenCalledExactlyOnceWith("/solicitacoes?visao=quadro&status=abertas", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });

  async function seedForTotals() {
    const { sector, ana } = await seed();
    const recent = {
      sectorId: sector.id,
      createdBy: ana.id,
      createdAt: new Date(NOW.getTime() - 3 * DAY),
      statusChangedAt: new Date(NOW.getTime() - DAY),
    };
    await insertRequest(db, { ...recent, description: "Solicitada 1" });
    await insertRequest(db, { ...recent, description: "Solicitada 2" });
    await insertRequest(db, { ...recent, description: "Em trânsito", status: "in_transit" });
    await insertRequest(db, { ...recent, description: "Entregue", status: "delivered" });
    await insertRequest(db, { ...recent, description: "Cancelada", status: "cancelled" });
    operator(sector.id, ana.id);
  }

  it.each([
    ["a Tabela soma os cinco", { visao: "tabela" }, "Ver 5 solicitações"],
    ["a Lista soma os quatro grupos", { visao: "lista" }, "Ver 5 solicitações"],
    ["o Quadro soma só as três colunas", { visao: "quadro" }, "Ver 4 solicitações"],
  ])("'Ver N': %s (totais do servidor)", async (_name, params, label) => {
    await seedForTotals();

    await renderScreen(params);
    const dialog = await openFilters();

    expect(within(dialog).getByRole("button", { name: label })).toBeInTheDocument();
  });

  it("'Ver N' sem `visao`: o rodapé traz os dois totais, um por largura (SE-E23)", async () => {
    await seedForTotals();

    await renderScreen();
    const dialog = await openFilters();

    expect(within(dialog).getByText("Ver 4 solicitações")).toHaveClass("max-md:hidden");
    expect(within(dialog).getByText("Ver 5 solicitações")).toHaveClass("md:hidden");
  });

  it("'Ver N' vazio: 'Nenhuma solicitação' no rodapé", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });
    const dialog = await openFilters();

    expect(within(dialog).getByRole("button", { name: "Nenhuma solicitação" })).toBeInTheDocument();
  });

  it("admin em 'Todos os setores': o item de mesmo nome em dois setores ganha o setor; num setor só, não", async () => {
    const { sector, other, ana, bia } = await seed();
    const fitaUld = await insertItem(db, { sectorId: sector.id, name: "Fita", unit: "rolo", kind: "stock" });
    const fitaOutro = await insertItem(db, { sectorId: other.id, name: "Fita", unit: "rolo", kind: "stock" });
    const first = await insertRequest(db, { sectorId: sector.id, createdBy: ana.id, description: "Pede fita daqui" });
    await insertRequestItem(db, { requestId: first.id, itemId: fitaUld.id });
    const second = await insertRequest(db, { sectorId: other.id, createdBy: bia.id, description: "Pede fita de lá" });
    await insertRequestItem(db, { requestId: second.id, itemId: fitaOutro.id });
    admin();

    await renderScreen({ visao: "tabela", setor: "todos" });
    let dialog = await openFilters();
    let items = within(within(dialog).getByRole("radiogroup", { name: "Item" })).getAllByRole("radio");
    expect(items.map((radio) => radio.textContent).sort()).toEqual(
      ["Fita (rolo) · Setor Outro", "Fita (rolo) · Setor Teste", "Todos os itens"].sort(),
    );
    cleanup();

    await renderScreen({ visao: "tabela", setor: sector.id });
    dialog = await openFilters();
    items = within(within(dialog).getByRole("radiogroup", { name: "Item" })).getAllByRole("radio");
    expect(items.map((radio) => radio.textContent)).toEqual(["Todos os itens", "Fita (rolo)"]);
  });

  it("operador: o sheet não oferece item de outro setor", async () => {
    const { sector, other, ana, bia } = await seed();
    const mine = await insertItem(db, { sectorId: sector.id, name: "Item do setor", kind: "stock" });
    const theirs = await insertItem(db, { sectorId: other.id, name: "Item do outro", kind: "stock" });
    const own = await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    await insertRequestItem(db, { requestId: own.id, itemId: mine.id });
    const foreign = await insertRequest(db, { sectorId: other.id, createdBy: bia.id });
    await insertRequestItem(db, { requestId: foreign.id, itemId: theirs.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });
    const dialog = await openFilters();

    const labels = within(within(dialog).getByRole("radiogroup", { name: "Item" }))
      .getAllByRole("radio")
      .map((radio) => radio.textContent);
    expect(labels).toEqual(["Todos os itens", "Item do setor (unidade)"]);
  });
});

// Os filtros que os números do dashboard abrem: status, parada, entrega e item.
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestFiltersSheet.test.tsx src/components/solicitacoes/RequestFiltersBar.test.tsx` · Expected: FAIL com "Failed to resolve import "./RequestFiltersSheet"" e "./RequestFiltersBar". Depois: `bunx vitest run src/components/solicitacoes/RequestsScreen.test.tsx` · Expected: FAIL nos casos novos e nos reescritos (`Unable to find an accessible element with the role "button" and name "Remover filtro …"`, `Unable to find role="searchbox"`: a tela ainda desenha o formulário).

- [ ] **Step 3: Implementar o sheet** — arquivo novo `src/components/solicitacoes/RequestFiltersSheet.tsx`:

```tsx
"use client";

import { ClockAlert } from "lucide-react";
import type { ReactNode } from "react";

import { CheckList } from "@/components/filters/CheckList";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { DateRangeField } from "@/components/filters/DateRangeField";
import { FilterSheet } from "@/components/filters/FilterSheet";
import { SheetSection } from "@/components/filters/SheetSection";
import { SwitchRow } from "@/components/filters/SwitchRow";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import { addDays } from "@/features/handovers/saoPaulo";
import { activeRequestFilterCount } from "@/features/requests/activeFilters";
import {
  ALL_VALUE,
  creatorOptions,
  DELIVERY_OPTIONS,
  destinationOptions,
  itemOptions,
  PERIOD_OPTIONS,
  type PeriodOption,
  type RequestFilterChoices,
  STATUS_OPTIONS,
} from "@/features/requests/filterOptions";
import type {
  RequestDateRange,
  RequestPeriod,
  RequestStatusFilter,
} from "@/features/requests/requestFilters";
import { pluralize } from "@/lib/plural";

import { useRequestsScope } from "./RequestsScope";

/** O total do "Ver N": um número, ou os dois (Quadro e Lista) quando a URL não tem `visao` (SE-E23). */
export type SeeTotal = number | { board: number; list: number };

function seeText(total: number): string {
  return total === 0
    ? "Nenhuma solicitação"
    : `Ver ${pluralize(total, "solicitação", "solicitações")}`;
}

// Sem `visao` o render não sabe a largura (PD-E3): os dois rótulos vão no botão e a CSS esconde um (o `display: none`
// também o tira do nome acessível no navegador).
function seeLabel(total: SeeTotal): ReactNode {
  if (typeof total === "number") return seeText(total);
  return (
    <>
      <span className="max-md:hidden">{seeText(total.board)}</span>
      <span className="md:hidden">{seeText(total.list)}</span>
    </>
  );
}

// Período e Entregue em: o Segmented de 4 partes (rótulos curtos) e, no Intervalo, os cartões De/Até sem teto de dias.
// "Intervalo" aplica na hora a última semana (a pessoa nunca vê um campo em branco).
function PeriodSection({
  title,
  options,
  range,
  labels,
  today,
  onChange,
}: {
  title: string;
  options: readonly PeriodOption[];
  range: RequestDateRange;
  labels: { from: string; to: string };
  today: string;
  onChange: (next: RequestDateRange) => void;
}) {
  const lastWeek = addDays(today, -6);
  const segments: SegmentedOption[] = options.map((option) => ({
    id: option.value,
    name: option.label,
    label: option.short,
  }));
  return (
    <SheetSection title={title}>
      <div className="flex flex-col gap-2.5">
        <Segmented
          options={segments}
          value={range.period}
          onValueChange={(id) => {
            const period = id as RequestPeriod;
            onChange(
              period === "range"
                ? { period, from: lastWeek, to: today }
                : { period, from: null, to: null },
            );
          }}
          label={title}
          layout="equal"
          size="sm"
          focusRing="pill"
          className="w-full bg-accent"
          itemClassName="text-[13px] leading-[normal]"
        />
        {range.period === "range" && (
          <DateRangeField
            from={range.from ?? lastWeek}
            to={range.to ?? today}
            today={today}
            skin="card"
            maxDays={null}
            labels={labels}
            onRange={(from, to) => onChange({ period: "range", from, to })}
          />
        )}
      </div>
    </SheetSection>
  );
}

/**
 * Os filtros de Solicitações, num sheet só para todas as larguras (SE-E3: `width="wide"`, 640 centrado no desktop,
 * largura total no celular). Aplica na hora: cada escolha aparece antes da resposta (o escopo otimista) e vai à URL por
 * `router.replace`. "Ver N" é sempre o total que o servidor mandou, nunca o estado otimista. O estado de aberto é do
 * escopo (a pílula do desktop e o botão do celular abrem o mesmo sheet).
 */
export function RequestFiltersSheet({
  choices,
  seeTotal,
  today,
}: {
  choices: RequestFilterChoices;
  seeTotal: SeeTotal;
  today: string;
}) {
  const { filters, apply, clear, sheetOpen, setSheetOpen } = useRequestsScope();
  const count = activeRequestFilterCount(filters);

  return (
    <FilterSheet
      open={sheetOpen}
      onOpenChange={setSheetOpen}
      width="wide"
      title="Filtros"
      ariaLabel="Filtros das solicitações"
      clearLabel="Limpar"
      clearDisabled={count === 0}
      onClear={clear}
      confirmLabel={seeLabel(seeTotal)}
    >
      <SheetSection title="Status">
        <ChipGroup
          label="Status"
          size="sm"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(value) => apply({ status: value as RequestStatusFilter })}
        />
        <SwitchRow
          label="Só as paradas"
          icon={ClockAlert}
          checked={filters.stale}
          onCheckedChange={(stale) => apply({ stale })}
        />
      </SheetSection>

      <PeriodSection
        title="Período"
        options={PERIOD_OPTIONS}
        range={{ period: filters.period, from: filters.from, to: filters.to }}
        labels={{ from: "De", to: "Até" }}
        today={today}
        onChange={(next) =>
          apply({ period: next.period, from: next.from, to: next.to })
        }
      />

      <PeriodSection
        title="Entregue em"
        options={DELIVERY_OPTIONS}
        range={filters.delivery}
        labels={{ from: "Entregue de", to: "Entregue até" }}
        today={today}
        onChange={(next) => apply({ delivery: next })}
      />

      <SheetSection title="Destino">
        <CheckList
          label="Destino"
          value={filters.destination ?? ALL_VALUE}
          options={destinationOptions(choices.destinations)}
          onChange={(value) =>
            apply({ destination: value === ALL_VALUE ? null : value })
          }
        />
      </SheetSection>

      <SheetSection title="Quem criou">
        <ChipGroup
          label="Quem criou"
          size="sm"
          value={filters.creatorId ?? ALL_VALUE}
          options={creatorOptions(choices.creators)}
          onChange={(value) =>
            apply({ creatorId: value === ALL_VALUE ? null : value })
          }
        />
      </SheetSection>

      {choices.items.length > 0 && (
        <SheetSection title="Item">
          <CheckList
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemOptions(choices.items, choices.allSectors)}
            onChange={(value) =>
              apply({ itemId: value === ALL_VALUE ? null : value })
            }
          />
        </SheetSection>
      )}
    </FilterSheet>
  );
}
```

- [ ] **Step 4: Implementar a barra e o botão do celular** — arquivo novo `src/components/solicitacoes/RequestFiltersBar.tsx`:

```tsx
"use client";

import { FiltersButton } from "@/components/filters/FiltersButton";
import { activeRequestFilterCount } from "@/features/requests/activeFilters";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";

import { ActiveFilterChips } from "./ActiveFilterChips";
import { RequestSearch } from "./RequestSearch";
import { ClearRequestFiltersButton, useRequestsScope } from "./RequestsScope";

/**
 * A barra de busca e filtros (README §2): a busca sempre visível e, no desktop, a pílula "Filtros" (abre o sheet), as
 * pílulas dos filtros ativos (removíveis uma a uma) e "Limpar filtros" (com filtro ou busca). No celular só a busca: o
 * botão de filtros mora no cabeçalho (`RequestFiltersMobileButton`). O contador não conta a busca (SO-D2) e é o do
 * filtro otimista, o que a pessoa acabou de escolher.
 */
export function RequestFiltersBar({
  choices,
}: {
  choices: RequestFilterChoices;
}) {
  const { filters, setSheetOpen } = useRequestsScope();
  const count = activeRequestFilterCount(filters);
  const anyFilter = count > 0 || filters.search !== "";

  return (
    <div
      role="group"
      aria-label="Busca e filtros"
      className="flex flex-wrap items-center gap-2.5"
    >
      <RequestSearch />
      <div className="contents max-md:hidden">
        <FiltersButton
          variant="pill"
          count={count}
          onClick={() => setSheetOpen(true)}
        />
        <ActiveFilterChips choices={choices} />
        {anyFilter && <ClearRequestFiltersButton variant="text" />}
      </div>
    </div>
  );
}

/**
 * O botão de filtros do celular (círculo de 48, selo da contagem): vai na `action` do `PageHero`, ao lado de "Nova
 * solicitação", e só existe abaixo de 860 (`md:hidden`). Abre o mesmo sheet da pílula do desktop.
 */
export function RequestFiltersMobileButton() {
  const { filters, setSheetOpen } = useRequestsScope();
  return (
    <div className="md:hidden">
      <FiltersButton
        variant="circle"
        count={activeRequestFilterCount(filters)}
        onClick={() => setSheetOpen(true)}
      />
    </div>
  );
}
```

- [ ] **Step 5: Ligar na tela e tirar o formulário** — `src/components/solicitacoes/RequestsScreen.tsx`, ferramenta Edit (cada `old_string` aparece uma vez).

(a) `old_string`:
```tsx
import { addDays, todayInSaoPaulo } from "@/features/handovers/saoPaulo";
```
`new_string`:
```tsx
import { todayInSaoPaulo } from "@/features/handovers/saoPaulo";
```

(b) `old_string`:
```tsx
} from "@/features/requests/choices";
```
`new_string`:
```tsx
} from "@/features/requests/choices";
import type { RequestFilterChoices } from "@/features/requests/filterOptions";
```

(c) `old_string`:
```tsx
} from "@/features/requests/requestFilters";
```
`new_string`:
```tsx
} from "@/features/requests/requestFilters";
import { BOARD_STATUSES } from "@/features/requests/status";
```

(d) `old_string`:
```tsx
import { RequestFiltersForm } from "./RequestFiltersForm";
```
`new_string`:
```tsx
import {
  RequestFiltersBar,
  RequestFiltersMobileButton,
} from "./RequestFiltersBar";
import { RequestFiltersSheet, type SeeTotal } from "./RequestFiltersSheet";
```

(e) O somador dos totais. `old_string`:
```tsx
export async function RequestsScreen({ searchParams }: RequestsScreenProps) {
```
`new_string`:
```tsx
// O total do "Ver N" vem dos totais do servidor (agregados no SQL), nunca de `rows.length`.
function sumTotals(
  groups: RequestGroups,
  statuses: readonly RequestStatus[],
): number {
  return statuses.reduce((sum, status) => sum + groups[status].total, 0);
}

export async function RequestsScreen({ searchParams }: RequestsScreenProps) {
```

(f) Sai o `formFilters`; entram as escolhas e o `seeTotal`. `old_string`:
```tsx
  // Os filtros do formulário nunca começam em branco: o intervalo abre com a
  // última semana quando o período ainda é "Todo o período".
  const formFilters: RequestFilters = {
    ...filters,
    from: filters.from ?? addDays(today, -6),
    to: filters.to ?? today,
    delivery: {
      ...filters.delivery,
      from: filters.delivery.from ?? addDays(today, -6),
      to: filters.delivery.to ?? today,
    },
  };
  const hrefs = viewHrefs(filters, extras);
```
`new_string`:
```tsx
  const hrefs = viewHrefs(filters, extras);

  // As escolhas do sheet e das pílulas. Em "Todos os setores" o item de nome repetido leva o setor no rótulo.
  const filterChoices: RequestFilterChoices = {
    destinations,
    creators,
    items,
    allSectors: showSector,
  };
  // "Ver N solicitações": o total da visão que aparece. Sem `visao` as duas visões vão no DOM, então os dois totais
  // (Quadro: as três colunas; Lista: os quatro grupos) e a CSS escolhe (SE-E23).
  let seeTotal: SeeTotal = 0;
  if (table !== null) {
    seeTotal = table.total;
  } else if (groups !== null) {
    const board = sumTotals(groups, BOARD_STATUSES);
    const list = sumTotals(groups, REQUEST_STATUSES);
    seeTotal =
      shownView === null
        ? { board, list }
        : shownView === "board"
          ? board
          : list;
  }
```

(g) O `return`: o botão do celular na ação, a barra no lugar do formulário (sem `key`) e o sheet no fim. `old_string`:
```tsx
  return (
    <RequestsScope filters={filters} extras={extras}>
      <Shell
        subtitle={subtitle}
        action={
          <NewRequestDialog
            trigger="hero"
            sectors={formSectors}
            initialSectorId={initialSectorId}
            choices={choices}
            originRef={null}
          />
        }
      >
        {picker && (
          <div data-slot="requests-picker" className={AFTER_HERO}>
            {picker}
          </div>
        )}
        <div data-slot="requests-filters" className={BEFORE_FILTERS}>
          <RequestFiltersForm
            key={buildRequestsHref(filters, extras)}
            filters={formFilters}
            destinations={destinations}
            creators={creators}
            items={items}
            sectorParam={sectorParam}
          />
        </div>
        <div data-slot="requests-view" className="mt-4">
          {switchers}
        </div>
        <div data-slot="requests-body" className="mt-5">
          <RequestsPendingArea>{body}</RequestsPendingArea>
        </div>
      </Shell>
    </RequestsScope>
  );
```
`new_string`:
```tsx
  return (
    <RequestsScope filters={filters} extras={extras}>
      <Shell
        subtitle={subtitle}
        action={
          <div className="flex items-center gap-2">
            <RequestFiltersMobileButton />
            <NewRequestDialog
              trigger="hero"
              sectors={formSectors}
              initialSectorId={initialSectorId}
              choices={choices}
              originRef={null}
            />
          </div>
        }
      >
        {picker && (
          <div data-slot="requests-picker" className={AFTER_HERO}>
            {picker}
          </div>
        )}
        <div data-slot="requests-filters" className={BEFORE_FILTERS}>
          <RequestFiltersBar choices={filterChoices} />
        </div>
        <div data-slot="requests-view" className="mt-4">
          {switchers}
        </div>
        <div data-slot="requests-body" className="mt-5">
          <RequestsPendingArea>{body}</RequestsPendingArea>
        </div>
        <RequestFiltersSheet
          choices={filterChoices}
          seeTotal={seeTotal}
          today={today}
        />
      </Shell>
    </RequestsScope>
  );
```

Depois, apagar o formulário e o teste dele: `git rm src/components/solicitacoes/RequestFiltersForm.tsx src/components/solicitacoes/RequestFiltersForm.test.tsx`. Confira que nada mais o importa: `grep -rn "RequestFiltersForm" src test e2e` (só o `ui-registry.md` e a doc podem citar o nome).

- [ ] **Step 6: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestFiltersSheet.test.tsx src/components/solicitacoes/RequestFiltersBar.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx` · Expected: PASS (todos). Se o Biome reclamar de formatação ou da ordem dos imports, `bunx biome check --write` nos arquivos da tarefa.

- [ ] **Step 7: Registrar no `ui-registry.md`** (no mesmo commit). Primeiro, as entradas novas e a baixa do formulário, com a ferramenta Edit (o texto tem acento: não use o shell). `old_string`:

```markdown
### RequestFiltersForm
- **Status:** ✅ pronto (2026-11-24)
```
`new_string`:

```markdown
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
- **Como funciona:** `"use client"`. `RequestFiltersBar`: grupo "Busca e filtros" (`flex-wrap`, gap 10) com `RequestSearch` sempre visível e, só no desktop (`contents max-md:hidden`), a pílula `FiltersButton variant="pill"` (contador de `activeRequestFilterCount`, sem a busca), as pílulas `ActiveFilterChips` (uma por filtro ativo, removível) e `ClearRequestFiltersButton variant="text"` (com filtro ou busca). `RequestFiltersMobileButton`: o `FiltersButton` círculo num invólucro `md:hidden`, para a `action` do `PageHero` ao lado de "Nova solicitação". Os dois abrem o sheet por `setSheetOpen` do escopo; o contador usa o filtro otimista.
- **Usa:** `FiltersButton`, `RequestSearch`, `ActiveFilterChips`, `ClearRequestFiltersButton`, `useRequestsScope`.
- **Histórico:** 2026-12-01 — Solicitações refeita (Task 13, SE-E8, SE-E9): componente novo.

### RequestFiltersForm
- **Status:** 🗑 removido (2026-12-01)
```

Depois, no PowerShell:

```powershell
node scripts/visual/registry.mjs RequestFiltersForm historico '2026-12-01 — Solicitações refeita (Task 13): removido; o formulário com "Aplicar filtros" (`router.push`, `key` da URL) dá lugar à barra (`RequestFiltersBar`), ao sheet (`RequestFiltersSheet`) e ao escopo otimista (`RequestsScope`, `router.replace`). Os casos de teste migraram para `RequestFiltersSheet.test.tsx`, `RequestFiltersBar.test.tsx` e `RequestSearch.test.tsx`.'
node scripts/visual/registry.mjs RequestsScreen historico '2026-12-01 — Solicitações refeita (Task 13): sai o `RequestFiltersForm` (e o `key` e o `formFilters`); entram a `RequestFiltersBar` (busca, pílula "Filtros", pílulas ativas e "Limpar filtros"), o `RequestFiltersSheet` (no fim do `Shell`, com as escolhas `RequestFilterChoices` e o `seeTotal` dos totais do servidor: Tabela `table.total`, Quadro a soma das três colunas, Lista dos quatro grupos, os dois sem `visao`) e o `RequestFiltersMobileButton` na ação do hero, ao lado de "Nova solicitação". Em "Todos os setores" as escolhas levam `allSectors`.'
```

Expected: duas linhas `ok: <Componente> (historico)`. Registrar para o controlador: mexeu em `FilterSheet`/`FiltersButton`/`ChipGroup`/`DateRangeField`/`Segmented`/`SwitchRow` só por uso (as variantes nasceram nas Tasks 3, 5 e 6); os pares de Passagens rodam de novo no passe de pixel.

- [ ] **Step 8: Portão da tarefa** — Run: `bun run check-types` · `bun run lint` · `bunx vitest run src/components/solicitacoes/RequestFiltersSheet.test.tsx src/components/solicitacoes/RequestFiltersBar.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/solicitacoes/RequestViewSwitcher.test.tsx src/components/solicitacoes/NewRequestDialog.test.tsx src/components/filters src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFilters.test.tsx test/uiRegistryDoc.test.ts` · Expected: tudo verde, 0 erros. Conferir com `grep -rln "RequestFiltersForm\|Aplicar filtros" src test e2e` que só restam os testes de Passagens que afirmam a ausência. Esta tarefa não cria animação própria (o thumb é do `Segmented`, a mola do knob é do `SwitchRow`, o sheet entra pelo `sheetMotion` do `FilterSheet`): os dois ramos de movimento já são testados nas Tasks 5 e 6.

- [ ] **Step 9: Commit** — gravar a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacoes/msg-task-13.txt`:

```text
feat(solicitacoes): filtros no sheet, barra com busca e pílulas, aplicados na hora

Sai o formulário com "Aplicar filtros" e o key que o remontava. Os filtros viram o
RequestFiltersSheet (FilterSheet wide: Status e "Só as paradas", Período e Entregue
em com Intervalo sem teto, Destino, Quem criou, Item) e aplicam na hora pelo
RequestsScope (router.replace). A RequestFiltersBar traz a busca, a pílula Filtros,
as pílulas ativas removíveis e "Limpar filtros" no desktop; o botão de filtros do
celular vai na ação do hero. "Ver N solicitações" vem dos totais do servidor, com os
dois rótulos por CSS quando a URL não tem visao. Remove RequestFiltersForm e o teste.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestFiltersSheet.tsx src/components/solicitacoes/RequestFiltersSheet.test.tsx src/components/solicitacoes/RequestFiltersBar.tsx src/components/solicitacoes/RequestFiltersBar.test.tsx src/components/solicitacoes/RequestsScreen.tsx src/components/solicitacoes/RequestsScreen.test.tsx .context/ui-registry.md && git add -u src/components/solicitacoes/RequestFiltersForm.tsx src/components/solicitacoes/RequestFiltersForm.test.tsx && git commit -F .git/sdd/visual-solicitacoes/msg-task-13.txt`

> **Nota da montagem:** o Step 0 é um `refactor(filters)` próprio, antes dos testes da tarefa: o `SheetSection` sai do `HistoryFiltersSheet` para `src/components/filters/SheetSection.tsx` e o sheet novo o importa (sem duplicar).

---

### Task 14: Quadro: trilho, coluna e cartão novos

**Spec:** §6.4, SE-E11 · **Redator:** R7 · **Depende de:** Tasks 2, 4, 7, 9, 10

**Files:**
- Modify: `src/lib/motion.ts` (token `CARD_PENDING`)
- Modify: `src/components/solicitacoes/MoveStatusButton.tsx` (o rótulo num `<span class="truncate">`)
- Modify: `src/components/solicitacoes/LoadMoreButton.tsx` (prop `variant`)
- Modify: `src/components/solicitacoes/RequestGroupSection.tsx` (pele `column` por `PRESENTATION`)
- Modify: `src/components/solicitacoes/RequestColumn.tsx` (coluna `bg-column`, raio 30; o cartão já é o `<li>`)
- Modify: `src/components/solicitacoes/RequestCard.tsx` (`<li>` + `<m.article>`, avatar, chip do setor, "Criada por **nome**")
- Modify: `src/components/solicitacoes/RequestBoard.tsx` (trilho em CSS puro; saem os botões "Coluna")
- Modify: `src/app/mutedBackground.test.ts` (sai a exceção `bg-muted/30` do `RequestColumn`)
- Modify: `.context/ui-registry.md` (RequestBoard, RequestColumn, RequestCard, RequestGroupSection, MoveStatusButton, LoadMoreButton)
- Test: `src/lib/motion.test.ts`, `MoveStatusButton.test.tsx`, `LoadMoreButton.test.tsx`, `RequestGroupSection.test.tsx`,
  `RequestCard.test.tsx`, `RequestColumn.test.tsx`, `RequestBoard.test.tsx`, `src/app/mutedBackground.test.ts`

Testes existentes que mudam (`grep -rl "RequestCard\|RequestColumn\|RequestBoard\|RequestGroupSection\|LoadMoreButton\|MoveStatusButton" src test e2e`):
`RequestBoard.test.tsx` (morrem os dois casos do grupo "Coluna"; entram os do trilho), `RequestCard.test.tsx` (o "Criada por" ganha o nome em
destaque; entram avatar, `<li>`, pendente), `RequestColumn.test.tsx`, `RequestGroupSection.test.tsx` (agora com `variant`, as duas peles),
`LoadMoreButton.test.tsx` (acrescenta), `MoveStatusButton.test.tsx` (acrescenta), `src/app/mutedBackground.test.ts` (a exceção do
`RequestColumn` sai). Não mudam, mas rodam: `RequestsScreen.test.tsx`, `RequestList.test.tsx`, `RequestStatusActions.test.tsx`,
`motionUsage.test.ts`, `rawColors.test.ts`, `test/uiRegistryDoc.test.ts`. No E2E, `columnOf` (`section:visible` + `h2`) e o `article` por
descrição (`e2e/solicitacoes.spec.ts:105-126`) continuam valendo; o E2E novo é da Task 20.

**Interfaces:**
- Consumes: `StatusCircle({ status, size?: 24 | 28 | 30, neutral?: "accent" | "card", className? })` (Tasks 1 e 9);
  `RequestGroupSection` com `variant: "column" | "list"` obrigatória e `data-variant` na `<section>` (Task 2);
  `RequestStatusBadge`/`StaleBadge` com `size?: "md" | "lg"` (Task 9); `REQUEST_STATUS_STYLE[x].buttonClass` com `hover:brightness-[1.08]` (Task 9);
  `UserAvatar size={26}` (Task 4); tokens `bg-column` e `shadow-card` (Task 4); `RequestListItem.createdById: string` e
  `sectorColor: SectorColor` e a fábrica `requestListItem` com os dois campos (Task 7); `LoadMoreButton` com `useScopedTransition` (Task 10);
  `avatarUrl(id)` (`@/lib/avatarUrl`), `avatarTilt(key): string` (`@/features/handovers/historyPresentation`), `SectorChip({ name, color })`.
- Produces: `CARD_PENDING: { readonly opacity: 0.55; readonly scale: 0.98 }` (`src/lib/motion.ts`);
  `RequestCard` como `<li>` (props `request: RequestCardView`, `showSector: boolean`, `onMove?(to: BoardStatus)`; a Task 15 acrescenta `dragProps` e `dragging`);
  `RequestColumn` sem mudar props (a Task 15 acrescenta `drag?`); `RequestBoard` sem mudar props; `LoadMoreButton` com `variant?: "column" | "list"`
  (padrão `"list"`); `data-slot="request-board"` no trilho; o `RequestGroupSection` com o registro `PRESENTATION` (Task 16 edita a entrada `list`).

- [ ] **Step 1: Escrever o teste do token `CARD_PENDING`**

Em `src/lib/motion.test.ts`, acrescente `CARD_PENDING,` à lista do `import { … } from "./motion"` (antes de `COLOR_FADE,`) e este bloco ao fim do arquivo:

```ts
describe("CARD_PENDING", () => {
  it("o cartão em voo fica mais apagado que a lista pendente e encolhe pouco", () => {
    expect(CARD_PENDING.opacity).toBeGreaterThan(0.5);
    expect(CARD_PENDING.opacity).toBeLessThan(PENDING_OPACITY);
    expect(CARD_PENDING.scale).toBeGreaterThanOrEqual(0.95);
    expect(CARD_PENDING.scale).toBeLessThan(1);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/lib/motion.test.ts` · Expected: FAIL com "Cannot read properties of undefined (reading 'opacity')"

- [ ] **Step 3: Implementar o token** — em `src/lib/motion.ts`, logo abaixo de `export const PENDING_OPACITY = 0.6;`:

```ts
export const PENDING_OPACITY = 0.6;

/**
 * O cartão do Quadro com o movimento em voo (spec §6.4): fica a .55 e encolhe para .98, um pouco mais apagado
 * que a lista pendente (`PENDING_OPACITY`): o cartão é pequeno e o botão desativado já diz o resto. Com
 * movimento reduzido só a opacidade muda, na hora (`pendingTransition`).
 */
export const CARD_PENDING = { opacity: 0.55, scale: 0.98 } as const;
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts` · Expected: PASS

- [ ] **Step 5: Escrever o teste do rótulo que corta** — acrescente ao `describe("MoveStatusButton", …)` de `MoveStatusButton.test.tsx`, antes do `});` final:

```tsx
  it("o rótulo fica num trecho que corta com reticências quando falta espaço (o cartão do Quadro)", () => {
    render(<MoveStatusButton to="in_transit" onClick={() => {}} />);

    const label = screen.getByText("Mover para Em separação / Trânsito");
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveClass("min-w-0", "truncate");
    expect(
      screen.getByRole("button", { name: "Mover para Em separação / Trânsito" }),
    ).toBeInTheDocument();
  });
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/MoveStatusButton.test.tsx` · Expected: FAIL com "expected 'BUTTON' to be 'SPAN'"

- [ ] **Step 7: Implementar** — em `MoveStatusButton.tsx`, troque a linha do rótulo:

```tsx
      <Icon aria-hidden="true" />
      <span className="min-w-0 truncate">{moveLabel(to)}</span>
    </Button>
```
(era `{moveLabel(to)}` solto). O nome acessível não muda; a Lista e o preview (`RequestStatusActions`) só ganham o corte quando faltar espaço.

Run: `bunx vitest run src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx` · Expected: PASS

- [ ] **Step 8: Escrever os testes das duas peles do "Carregar mais"** — acrescente ao fim de `LoadMoreButton.test.tsx`:

```tsx
describe("LoadMoreButton: variantes", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  it("na coluna do Quadro: botão de 44 no fundo do cartão, sem borda, e contador mono", () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_solicitada=40"
        shown={20}
        total={45}
        variant="column"
      />,
    );

    const button = screen.getByRole("button", { name: "Carregar mais" });
    expect(button).toHaveClass("h-11", "bg-card", "border-0", "font-bold");
    expect(button.className).not.toContain("border-input");
    const counter = screen.getByText("20 de 45");
    expect(counter).toHaveClass("font-mono", "tabular-nums");
    expect(counter).toHaveAttribute("aria-live", "polite");
  });

  it("na lista (o padrão) continua o botão de contorno de hoje", () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_solicitada=40"
        shown={20}
        total={45}
      />,
    );

    const button = screen.getByRole("button", { name: "Carregar mais" });
    expect(button).toHaveClass("border-input");
    expect(button.className).not.toContain("bg-card");
    expect(screen.getByText("20 de 45")).toHaveClass("text-xs");
  });

  it("na coluna clicar também troca a URL sem rolar a página", async () => {
    render(
      <LoadMoreButton
        href="/solicitacoes?mais_entregue=40"
        shown={20}
        total={45}
        variant="column"
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Carregar mais" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/solicitacoes?mais_entregue=40",
      { scroll: false },
    );
  });
});
```

- [ ] **Step 9: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/LoadMoreButton.test.tsx` · Expected: FAIL com "Expected the element to have class: h-11 bg-card border-0 font-bold"

- [ ] **Step 10: Implementar** — `LoadMoreButton.tsx` inteiro (o `useScopedTransition`, o `useOptimistic` do "Carregando…" só do botão clicado e o `replace` são os da Task 10, mantidos como a Task 10 deixou; só a prop `variant` e a pele são novas):

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useOptimistic } from "react";

import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import { Button } from "@/components/ui/button";

type Variant = "column" | "list";

// A pele de cada variante, com as classes inteiras (o Tailwind só gera o que aparece escrito). `list` é
// a de hoje (a Task 16 a refaz); `column` é a do Quadro: botão de 44 no fundo do cartão (sem a borda
// transparente, que encolheria o fundo para 42) e o contador mono de 12.
const LOOK = {
  list: {
    wrapper: "flex flex-col items-center gap-1",
    variant: "outline",
    button: "",
    counter: "text-xs text-muted-foreground tabular-nums",
  },
  column: {
    wrapper: "flex flex-col items-center gap-1.5 pt-1 pb-1.5",
    variant: "surface",
    button:
      "h-11 border-0 px-5 font-heading text-[14px] leading-[normal] font-bold hover:bg-card hover:brightness-110",
    counter:
      "font-mono text-xs leading-[normal] font-medium text-muted-foreground tabular-nums",
  },
} as const;

// "Carregar mais" cresce o limite da coluna pela URL (?mais_<status>=N) sem
// rolar a página; `shown de total` vem do servidor.
export function LoadMoreButton({
  href,
  shown,
  total,
  variant = "list",
}: {
  href: string;
  shown: number;
  total: number;
  variant?: Variant;
}) {
  const router = useRouter();
  const [pending, startTransition] = useScopedTransition();
  // `true` só enquanto a transição deste clique dura (o valor otimista volta sozinho): só o botão
  // clicado diz "Carregando…"; os outros, e o de um filtro pendente, só ficam desabilitados (Task 10).
  const [clicked, setClicked] = useOptimistic(false);
  const look = LOOK[variant];

  return (
    <div className={look.wrapper}>
      <Button
        type="button"
        variant={look.variant}
        disabled={pending}
        className={look.button}
        onClick={() =>
          startTransition(() => {
            setClicked(true);
            router.replace(href, { scroll: false });
          })
        }
      >
        {clicked ? "Carregando…" : "Carregar mais"}
      </Button>
      <p aria-live="polite" className={look.counter}>
        {shown} de {total}
      </p>
    </div>
  );
}
```

Run: `bunx vitest run src/components/solicitacoes/LoadMoreButton.test.tsx` · Expected: PASS (os três casos de hoje seguem verdes: o padrão é `list`).

- [ ] **Step 11: Escrever o teste da `RequestGroupSection` (as duas peles)** — `RequestGroupSection.test.tsx` inteiro:

```tsx
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toGroupView } from "@/features/requests/boardMove";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestGroupSection } from "./RequestGroupSection";

const circle = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
// O desenho do círculo é do StatusCircle (teste próprio): aqui só se confere o que a seção pede a ele.
vi.mock("./StatusCircle", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./StatusCircle")>();
  return {
    StatusCircle: (props: Parameters<typeof actual.StatusCircle>[0]) => {
      circle(props);
      return <actual.StatusCircle {...props} />;
    },
  };
});

function groupOf(rowCount: number, total = rowCount) {
  const rows = Array.from({ length: rowCount }, () => requestListItem());
  return toGroupView(requestGroups(rows, { requested: total })).requested;
}

function setup(
  props: Partial<Parameters<typeof RequestGroupSection>[0]> = {},
  group = groupOf(2),
) {
  const renderRow = vi.fn((row: (typeof group.rows)[number]) => (
    <li key={row.id} data-testid="linha">
      {row.description}
    </li>
  ));
  render(
    <RequestGroupSection
      variant="column"
      group={group}
      moreHref={null}
      note={null}
      className="flex flex-col gap-2"
      renderRow={renderRow}
      {...props}
    />,
  );
  return { renderRow, group };
}

describe.each([
  "column",
  "list",
] as const)("RequestGroupSection (%s): o que as duas peles têm em comum", (variant) => {
  beforeEach(() => {
    circle.mockClear();
  });

  it("é uma região com o nome do status, o ícone e a contagem do servidor", () => {
    setup({ variant }, groupOf(2, 7));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-variant", variant);
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Solicitada",
    );
    expect(region.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const total = within(region).getByText("7");
    expect(total).toHaveClass("tabular-nums");
    expect(within(region).getByText("solicitações")).toHaveClass("sr-only");
  });

  it("a contagem lida em voz alta é só `7 solicitações`, sem outro dígito no meio", () => {
    setup({ variant }, groupOf(1, 7));

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region.querySelector("header")).toHaveTextContent(
      /^Solicitada7 solicitações$/,
    );
  });

  it("chama renderRow uma vez por linha, na ordem, e põe o resultado numa lista", () => {
    const { renderRow, group } = setup({ variant }, groupOf(3));

    expect(renderRow).toHaveBeenCalledTimes(3);
    expect(renderRow.mock.calls.map(([row]) => row.id)).toEqual(
      group.rows.map((row) => row.id),
    );
    const list = screen.getByRole("list");
    expect(within(list).getAllByTestId("linha")).toHaveLength(3);
  });

  it("grupo vazio diz uma linha, sem lista e sem chamar renderRow", () => {
    const { renderRow } = setup({ variant }, groupOf(0));

    expect(screen.getByText("Nenhuma solicitação.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
    expect(renderRow).not.toHaveBeenCalled();
  });

  it("mostra a nota quando há e some sem ela", () => {
    setup({ variant, note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toHaveClass("text-xs");
  });

  it("sem nota não desenha parágrafo", () => {
    setup({ variant, note: null });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region.querySelector("p")).toBeNull();
  });

  it("Carregar mais só com moreHref, com quantas linhas aparecem", () => {
    setup({ variant, moreHref: null }, groupOf(2, 45));
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref mostra Carregar mais e `2 de 45`", () => {
    setup(
      { variant, moreHref: "/solicitacoes?mais_solicitada=40" },
      groupOf(2, 45),
    );

    expect(
      screen.getByRole("button", { name: "Carregar mais" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("className vai para a <section>", () => {
    setup({ variant, className: "flex flex-col gap-2 classe-do-chamador" });

    expect(screen.getByRole("region", { name: "Solicitada" })).toHaveClass(
      "classe-do-chamador",
    );
  });

  it("duas seções no mesmo documento não repetem o id do título", () => {
    render(
      <>
        <RequestGroupSection
          variant={variant}
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="a"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
        <RequestGroupSection
          variant={variant}
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="b"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
      </>,
    );

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings).toHaveLength(2);
    expect(headings[0]?.id).not.toBe("");
    expect(headings[0]?.id).not.toBe(headings[1]?.id);
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );
  });
});

describe("RequestGroupSection: a pele da coluna do Quadro", () => {
  beforeEach(() => {
    circle.mockClear();
  });

  it("pede ao StatusCircle o tamanho 28 e o neutro da Solicitada em --card", () => {
    setup({ variant: "column" });

    expect(circle).toHaveBeenCalledWith(
      expect.objectContaining({ status: "requested", size: 28, neutral: "card" }),
    );
  });

  it("o total é uma pílula --card de 26, mono, e o `sr-only` continua", () => {
    setup({ variant: "column" }, groupOf(2, 7));

    const total = screen.getByText("7");
    expect(total).toHaveClass(
      "h-[26px]",
      "rounded-full",
      "bg-card",
      "font-mono",
      "tabular-nums",
    );
    expect(within(total).getByText("solicitações")).toHaveClass("sr-only");
  });

  it("o título é Satoshi 700 de 17 com o tracking de -0.01em", () => {
    setup({ variant: "column" });

    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "font-heading",
      "text-[17px]",
      "font-bold",
      "tracking-[-0.01em]",
    );
  });

  it("a nota alinha com o texto do título: mono 12 e 46 de padding à esquerda", () => {
    setup({ variant: "column", note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toHaveClass(
      "font-mono",
      "text-xs",
      "pl-[46px]",
    );
  });

  it("a coluna vazia é o bloco tracejado (1,5px, raio 22), não uma linha solta", () => {
    setup({ variant: "column" }, groupOf(0));

    expect(screen.getByText("Nenhuma solicitação.")).toHaveClass(
      "border-dashed",
      "border-[1.5px]",
      "rounded-[22px]",
      "text-center",
    );
  });

  it("Carregar mais usa a pele da coluna (botão no cartão, contador mono)", () => {
    setup(
      { variant: "column", moreHref: "/solicitacoes?mais_solicitada=40" },
      groupOf(2, 45),
    );

    expect(screen.getByRole("button", { name: "Carregar mais" })).toHaveClass(
      "h-11",
      "bg-card",
    );
    expect(screen.getByText("2 de 45")).toHaveClass("font-mono");
  });
});

describe("RequestGroupSection: a pele da lista (não muda até a Task 16)", () => {
  beforeEach(() => {
    circle.mockClear();
  });

  it("o círculo continua de 24 e neutro em accent", () => {
    setup({ variant: "list" });

    expect(circle).toHaveBeenCalledWith(
      expect.objectContaining({ status: "requested", size: 24, neutral: "accent" }),
    );
  });

  it("total em text-sm, vazio sem bloco tracejado e Carregar mais de contorno", () => {
    setup(
      { variant: "list", moreHref: "/solicitacoes?mais_solicitada=40" },
      groupOf(0, 45),
    );

    expect(screen.getByText("45")).toHaveClass("text-sm");
    expect(screen.getByText("Nenhuma solicitação.").className).not.toContain(
      "border-dashed",
    );
    expect(screen.getByRole("button", { name: "Carregar mais" })).toHaveClass(
      "border-input",
    );
  });
});
```

- [ ] **Step 12: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx` · Expected: FAIL com `Expected: ObjectContaining {"neutral": "card", "size": 28, "status": "requested"}` (a seção de hoje chama o `StatusCircle` sem tamanho)

- [ ] **Step 13: Implementar** — `RequestGroupSection.tsx` inteiro. Mantém o contrato da Task 1 (usa `StatusCircle`) e da Task 2 (`variant` obrigatória, `data-variant`); a pele `list` repete as classes de hoje:

```tsx
import { type ReactNode, useId } from "react";

import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type {
  RequestCardView,
  RequestGroupView,
} from "@/features/requests/types";

import { LoadMoreButton } from "./LoadMoreButton";
import { StatusCircle } from "./StatusCircle";

export type RequestGroupVariant = "column" | "list";

// A pele de cada variante, com as classes inteiras (o Tailwind só gera o que aparece escrito). `column` é a do
// Quadro (spec §6.4: cabeçalho de 28, total em pílula --card de 26, nota mono, vazio tracejado); `list` é a de
// hoje e a Task 16 a refaz (círculo 30, título 22). O `leading-[normal]` vem depois de todo `text-*`.
const PRESENTATION = {
  column: {
    header: "flex items-center justify-between gap-2.5 px-2 pt-1.5 pb-0.5",
    title:
      "flex min-w-0 items-center gap-2.5 font-heading text-[17px] leading-[normal] font-bold tracking-[-0.01em]",
    circle: { size: 28, neutral: "card", className: "shrink-0" },
    total:
      "h-[26px] min-w-7 flex-none rounded-full bg-card px-[9px] text-center font-mono text-[12.5px] leading-[26px] font-medium text-foreground tabular-nums",
    note: "-mt-1 pr-2 pl-[46px] font-mono text-xs leading-[normal] font-medium text-muted-foreground",
    empty:
      "rounded-[22px] border-[1.5px] border-dashed border-border px-4 py-[22px] text-center text-sm text-muted-foreground",
  },
  list: {
    header: "flex items-center justify-between gap-2",
    title: "flex items-center gap-2 text-base font-medium",
    circle: { size: 24, neutral: "accent" },
    total: "text-sm text-muted-foreground tabular-nums",
    note: "text-xs text-muted-foreground",
    empty: "text-sm text-muted-foreground",
  },
} as const;

// Seção de um status: cabeçalho (ícone, nome, total do servidor), nota, linhas
// e "Carregar mais". É o miolo que o Quadro (RequestColumn) e a Lista
// (RequestList) compartilham; cada um diz as classes da <section>, a `variant`
// (a pele do cabeçalho, da nota e do vazio) e como desenhar uma linha
// (`renderRow` devolve o <li> já com key).
// O id do título vem de useId: sem `visao` o Quadro e a Lista estão os dois no
// DOM e um id derivado do status se repetiria.
export function RequestGroupSection({
  variant,
  group,
  moreHref,
  note,
  className,
  renderRow,
}: {
  variant: RequestGroupVariant;
  group: RequestGroupView;
  moreHref: string | null;
  note: string | null;
  className: string;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  const headingId = useId();
  const look = PRESENTATION[variant];
  return (
    <section
      aria-labelledby={headingId}
      data-variant={variant}
      className={className}
    >
      <header className={look.header}>
        <h2 id={headingId} className={look.title}>
          <StatusCircle status={group.status} {...look.circle} />
          {REQUEST_STATUS_LABEL[group.status]}
        </h2>
        <span className={look.total}>
          {group.total}
          <span className="sr-only"> solicitações</span>
        </span>
      </header>
      {note && <p className={look.note}>{note}</p>}
      {group.rows.length === 0 ? (
        <p className={look.empty}>Nenhuma solicitação.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {group.rows.map((row) => renderRow(row))}
        </ul>
      )}
      {moreHref && (
        <LoadMoreButton
          variant={variant}
          href={moreHref}
          shown={group.rows.length}
          total={group.total}
        />
      )}
    </section>
  );
}
```

Run: `bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/LoadMoreButton.test.tsx` · Expected: PASS

- [ ] **Step 14: Escrever o teste do `RequestCard`** — `RequestCard.test.tsx` inteiro:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import {
  MotionTree,
  recordStyle,
  scaleOf,
  stubReducedMotion,
} from "../../../test/motion";
import { requestListItem } from "../../../test/requestCards";
import { RequestCard } from "./RequestCard";

vi.mock("next/link", () => ({
  default: ({
    href,
    scroll,
    children,
    ...rest
  }: {
    href: string;
    scroll?: boolean;
    children: ReactNode;
  }) => (
    <a href={href} data-scroll={String(scroll)} {...rest}>
      {children}
    </a>
  ),
}));

const ANA_ID = "11111111-1111-4111-8111-111111111111";

function card(overrides = {}) {
  return { ...requestListItem(overrides), pending: false };
}

function tree(
  request: ReturnType<typeof card>,
  props: Partial<Parameters<typeof RequestCard>[0]> = {},
) {
  return (
    <MotionTree>
      <TooltipProvider>
        <RequestCard request={request} showSector={false} {...props} />
      </TooltipProvider>
    </MotionTree>
  );
}

function setup(
  props: Partial<Parameters<typeof RequestCard>[0]> = {},
  request = card(),
) {
  const view = render(tree(request, props));
  return {
    request,
    container: view.container,
    rerender: (next: ReturnType<typeof card>) =>
      view.rerender(tree(next, props)),
    // A Task 15 usa este para ligar e desligar `dragging` no mesmo cartão.
    rerenderWith: (next: Partial<Parameters<typeof RequestCard>[0]>) =>
      view.rerender(tree(request, { ...props, ...next })),
  };
}

let restoreMedia: () => void;

beforeEach(() => {
  restoreMedia = stubReducedMotion(false);
});
afterEach(() => {
  restoreMedia();
});

describe("RequestCard", () => {
  it("é um item de lista com o <article> dentro", () => {
    setup();

    const item = screen.getByRole("listitem");
    expect(item.querySelector("article")).toBe(screen.getByRole("article"));
  });

  it("o cartão é o --card de raio 22, com a sombra do token e sem a borda de antes", () => {
    setup();

    const article = screen.getByRole("article");
    expect(article).toHaveClass(
      "rounded-[22px]",
      "bg-card",
      "p-4",
      "shadow-card",
      "gap-2.5",
    );
    expect(article.className).not.toMatch(/(^|\s)border(\s|$)/);
    expect(article.className).toContain("hover:shadow-[0_0_0_2px_var(--border)]");
  });

  it("a descrição é um link para o detalhe rápido (sem rolar)", () => {
    const request = setup({}, card({ description: "Rolos para a doca" })).request;

    const link = screen.getByRole("link", { name: "Rolos para a doca" });
    expect(link).toHaveAttribute("href", `/solicitacoes/${request.id}`);
    expect(link).toHaveAttribute("data-scroll", "false");
  });

  it("os dois links levam draggable=false (o clique abre o preview; o arrasto é do cartão)", () => {
    setup({}, card({ description: "Rolos para a doca" }));

    expect(
      screen.getByRole("link", { name: "Rolos para a doca" }),
    ).toHaveAttribute("draggable", "false");
    expect(
      screen.getByRole("link", {
        name: "Abrir página completa de Rolos para a doca",
      }),
    ).toHaveAttribute("draggable", "false");
  });

  it("o ↗ é um <a> para a página completa, com nome e tooltip", async () => {
    const request = setup({}, card({ description: "Rolos para a doca" })).request;

    const open = screen.getByRole("link", {
      name: "Abrir página completa de Rolos para a doca",
    });
    expect(open).toHaveAttribute("href", `/solicitacoes/${request.id}`);
    expect(open).not.toHaveAttribute("data-scroll");

    fireEvent.pointerEnter(open, { pointerType: "mouse" });
    fireEvent.mouseEnter(open);
    fireEvent.pointerMove(open, { pointerType: "mouse" });
    fireEvent.mouseMove(open);
    await waitFor(() =>
      expect(screen.getByText("Abrir página completa")).toBeInTheDocument(),
    );
  });

  it("o ↗ tem 32 de lado e, abaixo de 860, uma área de toque de 44 por um pseudo-elemento", () => {
    setup({}, card({ description: "Rolos" }));

    const open = screen.getByRole("link", {
      name: "Abrir página completa de Rolos",
    });
    expect(open).toHaveClass(
      "size-8",
      "max-md:before:absolute",
      "max-md:before:-inset-1.5",
    );
    expect(open.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("descrição longa corta em duas linhas e quebra em qualquer ponto", () => {
    setup({}, card({ description: "x".repeat(400) }));

    expect(screen.getByRole("link", { name: "x".repeat(400) })).toHaveClass(
      "line-clamp-2",
      "[overflow-wrap:anywhere]",
    );
  });

  it("mostra o destino em destaque e, numa linha à parte, quem criou com o nome em destaque e a data em São Paulo", () => {
    setup({}, card({ destinationName: "Doca 3", createdByName: "Ana Teste" }));

    expect(screen.getByText("Para Doca 3")).toHaveClass(
      "font-medium",
      "text-foreground",
    );
    const name = screen.getByText("Ana Teste");
    expect(name).toHaveClass("font-medium", "text-foreground");
    expect(name.parentElement).toHaveTextContent(
      "Criada por Ana Teste em 20/11/2026",
    );
  });

  it("destino de 80 caracteres corta com reticências (o texto inteiro fica no DOM)", () => {
    const destinationName = "d".repeat(80);
    setup({}, card({ destinationName }));

    const destination = screen.getByText(`Para ${destinationName}`);
    expect(destination).toHaveClass("truncate", "max-w-full");
  });

  it("o avatar de quem criou é o de 26 pela rota, com a inclinação estável da solicitação", () => {
    const request = card({ createdById: ANA_ID });
    const { container } = setup({}, request);

    const frame = container.querySelector<HTMLElement>(
      '[data-slot="user-avatar"]',
    );
    expect(frame).not.toBeNull();
    expect(frame).toHaveClass("size-[26px]");
    expect(frame?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${ANA_ID}`,
    );
    const tilt = Number.parseFloat(avatarTilt(request.id));
    expect(frame?.style.transform ?? "").toBe(
      tilt === 0 ? "" : `rotate(${tilt}deg)`,
    );
  });

  it("o setor aparece como chip só com showSector, na cor do setor", () => {
    const { container } = setup(
      { showSector: true },
      card({ sectorName: "Setor Teste", sectorColor: "peach" }),
    );

    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
    expect(container.querySelector(".bg-sector-peach")).not.toBeNull();
  });

  it("sem showSector o setor não aparece", () => {
    setup({}, card({ sectorName: "Setor Teste" }));

    expect(screen.queryByText("Setor Teste")).not.toBeInTheDocument();
  });

  it.each([
    [0, null],
    [1, "1 item"],
    [3, "3 itens"],
  ] as const)("%i itens → %s", (itemCount, text) => {
    setup({}, card({ itemCount }));

    if (text === null) expect(screen.queryByText(/itens?$/)).toBeNull();
    else expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("comentários só aparecem acima de zero, com o número para leitor de tela", () => {
    setup({}, card({ commentCount: 3 }));

    expect(screen.getByText("3 comentários")).toHaveClass("sr-only");
  });

  it("um comentário só diz no singular e 120 mostram o número inteiro", () => {
    const first = setup({}, card({ commentCount: 1 }));
    expect(screen.getByText("1 comentário")).toHaveClass("sr-only");
    first.container.remove();

    setup({}, card({ commentCount: 120 }));
    expect(screen.getByText("120 comentários")).toHaveClass("sr-only");
  });

  it("sem comentários nada é mostrado", () => {
    setup({}, card({ commentCount: 0 }));

    expect(screen.queryByText(/comentários?$/)).toBeNull();
  });

  it("parada mostra o selo grande (26) com os dias", () => {
    setup({}, card({ stale: true, daysInStatus: 5 }));

    expect(screen.getByText("Parada há 5 dias")).toHaveClass("h-[26px]");
  });

  it("sem parada não há selo", () => {
    setup({}, card({ stale: false }));

    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("Solicitada oferece só o próximo passo e chama onMove com o destino", async () => {
    const onMove = vi.fn();
    setup({ onMove }, card({ status: "requested" }));

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    expect(onMove).toHaveBeenCalledExactlyOnceWith("in_transit");
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("o botão do próximo passo é o de 40 (44 abaixo de 860), Satoshi 700 de 13,5, e o ícone de 15", () => {
    setup({ onMove: vi.fn() }, card({ status: "requested" }));

    const button = screen.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect(button).toHaveClass(
      "h-10",
      "max-md:h-11",
      "font-heading",
      "text-[13.5px]",
      "font-bold",
      "pl-3",
      "pr-4",
      "w-fit",
    );
    expect(button.className).toContain("size-[15px]");
  });

  it("Em separação / Trânsito oferece Entregue", () => {
    setup({ onMove: vi.fn() }, card({ status: "in_transit" }));

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeEnabled();
  });

  it.each([
    "delivered",
    "cancelled",
  ] as const)("%s não oferece botão de mover", (status) => {
    setup({ onMove: vi.fn() }, card({ status }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sem onMove não há botão", () => {
    setup({}, card({ status: "requested" }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("em voo (pending) o botão fica desativado", () => {
    setup(
      { onMove: vi.fn() },
      { ...card({ status: "in_transit" }), pending: true },
    );

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeDisabled();
  });
});

describe("RequestCard: o movimento em voo", () => {
  it("em repouso o cartão está a 1, sem transformação e sem data-pending", () => {
    setup();

    const article = screen.getByRole("article");
    expect(article.style.opacity).toBe("1");
    expect(article.style.transform).toBe("none");
    expect(article).not.toHaveAttribute("data-pending");
  });

  it("em voo: a .55, encolhido para .98 e marcado com data-pending (nada anima na carga)", () => {
    setup({}, { ...card(), pending: true });

    const article = screen.getByRole("article");
    expect(article.style.opacity).toBe("0.55");
    expect(scaleOf(article.style.transform)).toBe(0.98);
    expect(article).toHaveAttribute("data-pending");
  });

  it("de repouso para em voo anima: valores no meio da opacidade e da escala até .55 e .98", async () => {
    const { request, rerender } = setup();
    const article = screen.getByRole("article");

    const opacity = await recordStyle(article, "opacity", 500, () =>
      rerender({ ...request, pending: true }),
    );

    expect(opacity[0]).toBe("1");
    expect(opacity.at(-1)).toBe("0.55");
    expect(
      opacity.filter((value) => value !== "1" && value !== "0.55").length,
    ).toBeGreaterThan(0);
    expect(scaleOf(article.style.transform)).toBe(0.98);
  });

  it("com movimento reduzido a opacidade troca na hora e nada encolhe", async () => {
    restoreMedia();
    restoreMedia = stubReducedMotion(true);
    const { request, rerender } = setup();
    const article = screen.getByRole("article");

    const opacity = await recordStyle(article, "opacity", 300, () =>
      rerender({ ...request, pending: true }),
    );

    expect(opacity[0]).toBe("1");
    expect(opacity.at(-1)).toBe("0.55");
    expect(opacity.every((value) => value === "1" || value === "0.55")).toBe(
      true,
    );
    expect(article.style.transform).toBe("none");
  });
});
```

- [ ] **Step 15: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestCard.test.tsx` · Expected: FAIL com `Unable to find an accessible element with the role "listitem"`

- [ ] **Step 16: Implementar** — `RequestCard.tsx` inteiro. `RequestHeadline` e `RequestMeta` ficam **idênticos** (a `RequestListRow` os usa até a Task 16); o cartão tem peças próprias:

```tsx
"use client";

import { MessageSquare, SquareArrowOutUpRight } from "lucide-react";
import * as m from "motion/react-m";
import Link from "next/link";

import { SectorChip } from "@/components/app-shell/SectorChip";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { buttonVariants } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, saoPauloParts } from "@/features/handovers/saoPaulo";
import { nextStep } from "@/features/requests/status";
import {
  commentCountLabel,
  itemCountLabel,
  requestPreview,
} from "@/features/requests/text";
import type { BoardStatus, RequestCardView } from "@/features/requests/types";
import { requestHref } from "@/features/requests/urls";
import { avatarUrl } from "@/lib/avatarUrl";
import { CARD_PENDING, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

import { MoveStatusButton } from "./MoveStatusButton";
import { StaleBadge } from "./StaleBadge";

// A descrição abre o detalhe rápido (Link: a navegação no cliente é
// interceptada pelo slot @detalhe); o ↗ é um <a> comum, que abre a página
// completa (uma navegação no cliente para a mesma URL seria interceptada de novo).
// Daqui até a Task 16 a linha da Lista ainda usa `RequestHeadline` e `RequestMeta`.
export function RequestHeadline({ request }: { request: RequestCardView }) {
  return (
    <div className="flex items-start gap-2">
      <Link
        href={requestHref(request.id)}
        scroll={false}
        className="line-clamp-2 min-w-0 flex-1 break-words font-medium outline-none after:absolute after:inset-0 focus-visible:underline"
      >
        {request.description}
      </Link>
      <Tooltip>
        <TooltipTrigger
          render={(triggerProps) => (
            <a
              {...triggerProps}
              href={requestHref(request.id)}
              aria-label={`Abrir página completa de ${requestPreview(request.description)}`}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" }),
                "relative z-10 shrink-0",
              )}
            >
              <SquareArrowOutUpRight aria-hidden="true" />
            </a>
          )}
        />
        <TooltipContent>Abrir página completa</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function RequestMeta({
  request,
  showSector,
}: {
  request: RequestCardView;
  showSector: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>Para {request.destinationName}</span>
      {showSector && <span>{request.sectorName}</span>}
      {request.itemCount > 0 && (
        <span>{itemCountLabel(request.itemCount)}</span>
      )}
      {request.commentCount > 0 && (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <MessageSquare className="size-3" aria-hidden="true" />
          <span aria-hidden="true">{request.commentCount}</span>
          <span className="sr-only">
            {commentCountLabel(request.commentCount)}
          </span>
        </span>
      )}
      <span>
        Criada por {request.createdByName} em{" "}
        {formatDateBR(saoPauloParts(request.createdAt).date)}
      </span>
    </div>
  );
}

// O link esticado cobre o cartão (after:absolute, relativo ao <article>); o ↗ e o botão ficam acima (z-10).
// Os dois links levam draggable={false}: o navegador arrastaria a URL em vez do cartão.
function CardHeadline({ request }: { request: RequestCardView }) {
  return (
    <div className="flex items-start gap-2.5">
      <Link
        href={requestHref(request.id)}
        scroll={false}
        draggable={false}
        data-slot="request-card-link"
        className="line-clamp-2 min-w-0 flex-1 font-heading text-[16px] leading-[1.3] font-bold [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 focus-visible:underline"
      >
        {request.description}
      </Link>
      <Tooltip>
        <TooltipTrigger
          render={(triggerProps) => (
            <a
              {...triggerProps}
              href={requestHref(request.id)}
              draggable={false}
              aria-label={`Abrir página completa de ${requestPreview(request.description)}`}
              className="relative z-10 -mt-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring max-md:before:absolute max-md:before:-inset-1.5"
            >
              <SquareArrowOutUpRight
                className="size-[15px]"
                aria-hidden="true"
              />
            </a>
          )}
        />
        <TooltipContent>Abrir página completa</TooltipContent>
      </Tooltip>
    </div>
  );
}

function CardMeta({
  request,
  showSector,
}: {
  request: RequestCardView;
  showSector: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-[normal] text-muted-foreground">
      <span className="max-w-full truncate font-medium text-foreground">
        Para {request.destinationName}
      </span>
      {showSector && (
        <SectorChip name={request.sectorName} color={request.sectorColor} />
      )}
      {request.itemCount > 0 && (
        <span>{itemCountLabel(request.itemCount)}</span>
      )}
      {request.commentCount > 0 && (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <MessageSquare className="size-[13px]" aria-hidden="true" />
          <span aria-hidden="true">{request.commentCount}</span>
          <span className="sr-only">
            {commentCountLabel(request.commentCount)}
          </span>
        </span>
      )}
    </div>
  );
}

// "Criada por **{nome}** em dd/mm/aaaa" com o avatar de 26 (pela rota; a inclinação é estável por solicitação).
function CardCreatedBy({ request }: { request: RequestCardView }) {
  return (
    <div className="flex items-center gap-2 text-[13px] leading-[normal] text-muted-foreground">
      <UserAvatar
        src={avatarUrl(request.createdById)}
        size={26}
        tilt={Number.parseFloat(avatarTilt(request.id))}
      />
      <span className="min-w-0">
        Criada por{" "}
        <span className="font-medium text-foreground">
          {request.createdByName}
        </span>{" "}
        em {formatDateBR(saoPauloParts(request.createdAt).date)}
      </span>
    </div>
  );
}

// Cartão do Quadro. O <li> é só o casco (a Task 15 pendura nele o arrasto nativo: o `m.*` do Motion tem os
// próprios onDrag*); o cartão é o <article> do Motion. Em voo (movimento otimista) ele fica a .55 e encolhe
// para .98; com movimento reduzido só a opacidade muda, na hora. `initial={false}`: nada anima na carga.
export function RequestCard({
  request,
  showSector,
  onMove,
}: {
  request: RequestCardView;
  showSector: boolean;
  onMove?: (to: BoardStatus) => void;
}) {
  const next = nextStep(request.status);
  const reduce = usePrefersReducedMotion();
  const pending = request.pending;
  return (
    <li>
      <m.article
        initial={false}
        animate={{
          opacity: pending ? CARD_PENDING.opacity : 1,
          scale: pending && !reduce ? CARD_PENDING.scale : 1,
        }}
        transition={pendingTransition(reduce)}
        data-pending={pending ? "" : undefined}
        className="relative flex flex-col gap-2.5 rounded-[22px] bg-card p-4 text-card-foreground shadow-card transition-shadow hover:shadow-[0_0_0_2px_var(--border)] has-[[data-slot=request-card-link]:focus-visible]:shadow-[0_0_0_2px_var(--ring)]"
      >
        <CardHeadline request={request} />
        <CardMeta request={request} showSector={showSector} />
        <CardCreatedBy request={request} />
        {request.stale && (
          <StaleBadge days={request.daysInStatus} size="lg" />
        )}
        {onMove && next !== null && (
          <MoveStatusButton
            to={next}
            disabled={request.pending}
            className="relative z-10 h-10 w-fit max-w-full gap-2 pr-4 pl-3 font-heading text-[13.5px] leading-[normal] font-bold [&_svg:not([class*='size-'])]:size-[15px]"
            onClick={() => onMove(next)}
          />
        )}
      </m.article>
    </li>
  );
}
```

Run: `bunx vitest run src/components/solicitacoes/RequestCard.test.tsx` · Expected: PASS

- [ ] **Step 17: Escrever os testes da coluna e do trilho** — `RequestColumn.test.tsx` inteiro:

```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { toGroupView } from "@/features/requests/boardMove";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestColumn } from "./RequestColumn";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

function setup(
  props: Partial<Parameters<typeof RequestColumn>[0]> = {},
  groups = requestGroups([requestListItem(), requestListItem()]),
) {
  const view = toGroupView(groups);
  const onMove = vi.fn();
  render(
    <TooltipProvider>
      <RequestColumn
        group={view.requested}
        moreHref={null}
        showSector={false}
        note={null}
        onMove={onMove}
        {...props}
      />
    </TooltipProvider>,
  );
  return { onMove };
}

describe("RequestColumn", () => {
  it("é uma região com o nome do status e a contagem do servidor", () => {
    setup(
      {},
      requestGroups([requestListItem(), requestListItem()], { requested: 7 }),
    );

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Solicitada",
    );
    expect(within(region).getByText("7")).toBeInTheDocument();
    expect(within(region).getByText("solicitações")).toHaveClass("sr-only");
    expect(within(region).getAllByRole("article")).toHaveLength(2);
  });

  it("a coluna é o --column de raio 30, com 10 de padding e encaixe no snap; sem borda nem bg-muted", () => {
    setup();

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-variant", "column");
    expect(region).toHaveClass(
      "bg-column",
      "rounded-[30px]",
      "p-2.5",
      "gap-2.5",
      "snap-start",
      "min-w-0",
    );
    expect(region.className).not.toMatch(/(^|\s)border(\s|$)/);
    expect(region.className).not.toContain("bg-muted");
  });

  it("cada cartão é um item da lista da coluna (o <li> é do cartão)", () => {
    setup();

    const region = screen.getByRole("region", { name: "Solicitada" });
    const list = within(region).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("coluna vazia é o bloco tracejado de uma linha", () => {
    setup({}, requestGroups([]));

    expect(screen.getByText("Nenhuma solicitação.")).toHaveClass(
      "border-dashed",
    );
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("mostra a nota quando há", () => {
    setup({ note: "Últimos 30 dias" });

    expect(screen.getByText("Últimos 30 dias")).toBeInTheDocument();
  });

  it("sem moreHref não há Carregar mais", () => {
    setup({ moreHref: null });

    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref mostra Carregar mais (o da coluna) e quantas linhas aparecem", () => {
    setup(
      { moreHref: "/solicitacoes?mais_solicitada=40" },
      requestGroups([requestListItem(), requestListItem()], { requested: 45 }),
    );

    expect(screen.getByRole("button", { name: "Carregar mais" })).toHaveClass(
      "h-11",
      "bg-card",
    );
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("o botão do cartão chama onMove com a solicitação e o destino", async () => {
    const item = requestListItem({ description: "Fita adesiva" });
    const { onMove } = setup({}, requestGroups([item]));

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    expect(onMove).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: item.id }),
      "in_transit",
    );
  });

  it("com showSector o chip do setor aparece no cartão", () => {
    setup(
      { showSector: true },
      requestGroups([requestListItem({ sectorName: "Setor Teste" })]),
    );

    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });

  it("duas colunas na mesma tela têm ids de título diferentes", () => {
    const view = toGroupView(requestGroups([requestListItem()]));
    render(
      <TooltipProvider>
        <RequestColumn
          group={view.requested}
          moreHref={null}
          showSector={false}
          note={null}
          onMove={vi.fn()}
        />
        <RequestColumn
          group={view.requested}
          moreHref={null}
          showSector={false}
          note={null}
          onMove={vi.fn()}
        />
      </TooltipProvider>,
    );

    const ids = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.id);
    expect(new Set(ids).size).toBe(2);
  });
});
```

`RequestBoard.test.tsx` inteiro (saem os dois casos do grupo "Coluna"; entram os do trilho):

```tsx
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import type { BoardStatus } from "@/features/requests/types";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestBoard } from "./RequestBoard";

const mocks = vi.hoisted(() => ({
  moveRequestAction: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  moveRequestAction: mocks.moveRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh, replace: mocks.replace }),
  unstable_rethrow: () => {},
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const NO_MORE: Record<BoardStatus, string | null> = {
  requested: null,
  in_transit: null,
  delivered: null,
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup(
  groups = requestGroups([
    requestListItem({ description: "Rolos" }),
    requestListItem({ description: "Fita", status: "in_transit" }),
  ]),
  props: Partial<Parameters<typeof RequestBoard>[0]> = {},
) {
  return render(
    <RequestBoard
      groups={groups}
      moreHrefs={NO_MORE}
      showSector={false}
      closedWindow={false}
      {...props}
    />,
  );
}

const column = (name: string) => screen.getByRole("region", { name });

describe("RequestBoard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("três colunas na ordem do fluxo, com a contagem do servidor", () => {
    setup(requestGroups([requestListItem()], { requested: 7 }));

    const names = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(names).toEqual([
      "Solicitada",
      "Em separação / Trânsito",
      "Entregue",
    ]);
    expect(within(column("Solicitada")).getByText("7")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Cancelada" })).toBeNull();
  });

  it("o cartão muda de coluna e as duas contagens mudam antes da resposta", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    const transit = column("Em separação / Trânsito");
    expect(within(transit).getByText("Rolos")).toBeInTheDocument();
    expect(within(transit).getByText("2")).toBeInTheDocument();
    expect(within(column("Solicitada")).getByText("0")).toBeInTheDocument();
    const deliver = within(transit).getAllByRole("button", {
      name: "Mover para Entregue",
    });
    expect(deliver).toHaveLength(2);
    expect(
      deliver.filter((button) => button.hasAttribute("disabled")),
    ).toHaveLength(1);

    await act(async () => {
      pending.resolve(ok());
    });
  });

  it("ok:false devolve o cartão e avisa pelo nome", async () => {
    const pending = deferred<ReturnType<typeof fail>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );
    await act(async () => {
      pending.resolve(fail("STATUS_CONFLICT", "Mudou."));
    });

    expect(within(column("Solicitada")).getByText("Rolos")).toBeInTheDocument();
    expect(within(column("Solicitada")).getByText("1")).toBeInTheDocument();
    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos”. Mudou.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("Entregue só mostra a nota dos 30 dias quando não há período", () => {
    setup(undefined, { closedWindow: true });
    expect(
      within(column("Entregue")).getByText("Últimos 30 dias"),
    ).toBeInTheDocument();
    expect(
      within(column("Solicitada")).queryByText("Últimos 30 dias"),
    ).toBeNull();
  });

  it("com período escolhido não há nota", () => {
    setup(undefined, { closedWindow: false });

    expect(screen.queryByText("Últimos 30 dias")).toBeNull();
  });

  it("o trilho é CSS puro: grade em coluna com snap, sem barra, 340 de coluna (1fr com 1020 de área útil, 86% no celular)", () => {
    const { container } = setup();

    const rail = container.querySelector('[data-slot="request-board"]');
    expect(rail).not.toBeNull();
    expect(rail).toHaveClass(
      "grid",
      "grid-flow-col",
      "items-start",
      "gap-3.5",
      "max-md:gap-2.5",
      "snap-x",
      "snap-mandatory",
      "overflow-x-auto",
      "overscroll-x-contain",
      "[scrollbar-width:none]",
      "auto-cols-[340px]",
      "max-md:auto-cols-[86%]",
      "@min-[1020px]/main:auto-cols-[minmax(0,1fr)]",
    );
  });

  it("a sangria até a borda (--pad: 40, 16 no celular) e o crescimento até 1480 saem do 100cqw, sem medir nada em JS", () => {
    const { container } = setup();

    const rail = container.querySelector('[data-slot="request-board"]');
    expect(rail).toHaveClass(
      "[--pad:40px]",
      "max-md:[--pad:16px]",
      "px-(--pad)",
      "scroll-px-(--pad)",
      "pb-1",
    );
    expect(rail?.className).toContain("min(1240px,100cqw)");
    expect(rail?.className).toContain("min(1480px,100cqw)");
  });

  it("as três colunas ficam sempre montadas e visíveis: sem os botões Coluna, sem aria-pressed e sem max-md:hidden", () => {
    setup(requestGroups([requestListItem()], { in_transit: 4, delivered: 9 }));

    expect(screen.queryByRole("group", { name: "Coluna" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Solicitada \(/ })).toBeNull();
    expect(document.querySelector("[aria-pressed]")).toBeNull();
    for (const name of ["Solicitada", "Em separação / Trânsito", "Entregue"]) {
      expect(column(name).className).not.toContain("max-md:hidden");
      expect(column(name)).toHaveClass("snap-start");
    }
  });

  it("o botão de uma coluna mostra Carregar mais com a contagem do servidor", () => {
    setup(
      requestGroups([requestListItem(), requestListItem()], { requested: 45 }),
      {
        moreHrefs: {
          ...NO_MORE,
          requested: "/solicitacoes?mais_solicitada=40",
        },
      },
    );

    expect(
      within(column("Solicitada")).getByRole("button", {
        name: "Carregar mais",
      }),
    ).toBeInTheDocument();
    expect(
      within(column("Solicitada")).getByText("2 de 45"),
    ).toBeInTheDocument();
    expect(
      within(column("Entregue")).queryByRole("button", {
        name: "Carregar mais",
      }),
    ).toBeNull();
  });

  it("colunas vazias dizem uma linha", () => {
    setup(requestGroups([]));

    expect(screen.getAllByText("Nenhuma solicitação.")).toHaveLength(3);
  });
});
```

- [ ] **Step 18: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestBoard.test.tsx` · Expected: FAIL com `Expected the element to have class: bg-column rounded-[30px] …` (coluna) e `expected <fieldset …> to be null` (o grupo "Coluna" ainda existe)

- [ ] **Step 19: Implementar** — `RequestColumn.tsx` inteiro:

```tsx
import type {
  BoardStatus,
  RequestGroupView,
  RequestListItem,
} from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { RequestCard } from "./RequestCard";
import { RequestGroupSection } from "./RequestGroupSection";

// Coluna do Quadro: a seção do status (RequestGroupSection, pele `column`) sobre o fundo --column, com um
// cartão por linha (o RequestCard já é o <li>). Encaixa no snap do trilho pelo início.
export function RequestColumn({
  group,
  moreHref,
  showSector,
  note,
  onMove,
  className,
}: {
  group: RequestGroupView;
  moreHref: string | null;
  showSector: boolean;
  note: string | null;
  onMove: (request: RequestListItem, to: BoardStatus) => void;
  className?: string;
}) {
  return (
    <RequestGroupSection
      variant="column"
      group={group}
      moreHref={moreHref}
      note={note}
      className={cn(
        "flex min-w-0 snap-start flex-col gap-2.5 rounded-[30px] bg-column p-2.5",
        className,
      )}
      renderRow={(row) => (
        <RequestCard
          key={row.id}
          request={row}
          showSector={showSector}
          onMove={(to) => onMove(row, to)}
        />
      )}
    />
  );
}
```

`RequestBoard.tsx` inteiro:

```tsx
"use client";

import { CLOSED_WINDOW_DAYS } from "@/features/requests/limits";
import { BOARD_STATUSES } from "@/features/requests/status";
import type { BoardStatus, RequestGroup } from "@/features/requests/types";

import { RequestColumn } from "./RequestColumn";
import { useRequestMove } from "./useRequestMove";

// O trilho do Quadro (spec §6.4, SE-E11), tudo em CSS: o servidor não sabe a largura da tela, então nada aqui
// usa matchMedia nem mede em JS (a hidratação divergiria). Grade em coluna com snap horizontal e sem barra;
// colunas de 340, `minmax(0,1fr)` quando a ÁREA ÚTIL (o `@container/main`, que inclui o padding) tem 1020 ou
// mais, e 86% no celular (a próxima coluna aparece na borda); gap de 14 (10 no celular). `--pad` é o padding
// do layout (40, 16 no celular): a sangria até a borda é `margin-inline` negativa com o mesmo `padding` e o
// `scroll-padding` iguais. O trilho cresce até 1480 por margem negativa local: a largura do conteúdo é
// min(1240, área útil) - 2·pad, o trilho quer min(1480, área útil), e a margem é a metade da diferença
// (com área útil até 1240 dá exatamente -pad). As três colunas sempre lado a lado e montadas.
const RAIL_CLASS = [
  "grid grid-flow-col items-start gap-3.5 max-md:gap-2.5",
  "auto-cols-[340px] max-md:auto-cols-[86%] @min-[1020px]/main:auto-cols-[minmax(0,1fr)]",
  "snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  "[--pad:40px] max-md:[--pad:16px] px-(--pad) scroll-px-(--pad) pb-1",
  "mx-[calc((min(1240px,100cqw)_-_2*var(--pad)_-_min(1480px,100cqw))/2)]",
].join(" ");

export function RequestBoard({
  groups,
  moreHrefs,
  showSector,
  closedWindow,
}: {
  groups: Readonly<Record<BoardStatus, RequestGroup>>;
  moreHrefs: Readonly<Record<BoardStatus, string | null>>;
  showSector: boolean;
  closedWindow: boolean;
}) {
  const view = useRequestMove(groups);

  return (
    <div data-slot="request-board" className={RAIL_CLASS}>
      {BOARD_STATUSES.map((status) => (
        <RequestColumn
          key={status}
          group={view.groups[status]}
          moreHref={moreHrefs[status]}
          showSector={showSector}
          note={
            status === "delivered" && closedWindow
              ? `Últimos ${CLOSED_WINDOW_DAYS} dias`
              : null
          }
          onMove={view.move}
        />
      ))}
    </div>
  );
}
```

`src/app/mutedBackground.test.ts`: a exceção do `RequestColumn` deixa de existir (a coluna usa `bg-column`). Troque o objeto de exceções e o último caso do guarda:

```ts
export const MUTED_BG_EXCEPTIONS: Record<
  string,
  readonly { snippet: string; reason: string }[]
> = {};
```
e o teste "a exceção vale só no arquivo dela e só para a classe exata" vira:

```ts
  it("sem exceções: o bg-muted/30 reprova em qualquer arquivo, também no RequestColumn (a coluna usa o --column)", () => {
    const column = "components/solicitacoes/RequestColumn.tsx";
    expect(
      mutedBackgroundViolations('className="bg-muted/30"', column),
    ).toEqual(["bg-muted/30"]);
    expect(
      mutedBackgroundViolations(
        'className="bg-muted/30"',
        "components/x/Outro.tsx",
      ),
    ).toEqual(["bg-muted/30"]);
    expect(
      mutedBackgroundViolations(
        'className="hover:bg-muted/30 bg-muted"',
        column,
      ),
    ).toEqual(["hover:bg-muted/30", "bg-muted"]);
  });
```
(o caso "cada exceção está viva" fica como está: com o mapa vazio o laço é vazio e o teste continua passando.)

- [ ] **Step 20: Rodar tudo o que a tarefa toca e os vizinhos** — Run:
`bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts src/app/mutedBackground.test.ts src/app/rawColors.test.ts src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx`
· Expected: PASS (o `RequestsScreen.test.tsx` não muda: conta `article` e `region`, que seguem valendo)

- [ ] **Step 21: Formatar, tipos e lint** — Run: `bunx biome check --write src/lib/motion.ts src/lib/motion.test.ts src/app/mutedBackground.test.ts src/components/solicitacoes/MoveStatusButton.tsx src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/LoadMoreButton.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestCard.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestColumn.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestBoard.tsx src/components/solicitacoes/RequestBoard.test.tsx`, depois `bun run check-types` e `bun run lint` · Expected: sem erro (o Biome só reordena imports e quebra linhas; confira o diff).

- [ ] **Step 22: Atualizar o `ui-registry.md`** (no mesmo commit). Run, na raiz:

```bash
node scripts/visual/registry.mjs RequestBoard troca 'Lado a lado a partir de `lg`, empilhadas entre `md` e `lg`; abaixo de `md` o grupo "Coluna" (botões `aria-pressed` com a contagem) escolhe uma coluna e as outras ganham `max-md:hidden` (só CSS: as três ficam montadas; nada de `matchMedia`).' 'Um trilho de CSS puro (`data-slot="request-board"`: `grid-flow-col`, `snap-x snap-mandatory`, sem barra): colunas de 340, `minmax(0,1fr)` com área útil de 1020 ou mais (`@min-[1020px]/main`) e 86% no celular; gap 14 (10 no celular); a sangria até a borda e o crescimento até 1480 vêm de `--pad` e `100cqw` por margem negativa local. As três colunas ficam sempre lado a lado e montadas; nada de `matchMedia` e nenhum botão "Coluna".'
node scripts/visual/registry.mjs RequestBoard troca '`useRequestMove`, `RequestColumn`, `FieldSet`.' '`useRequestMove`, `RequestColumn`.'
node scripts/visual/registry.mjs RequestBoard historico '2026-12-01 — E (Task 14, SE-E11): trilho com snap no lugar dos botões "Coluna" e do empilhamento entre `md` e `lg`.'
node scripts/visual/registry.mjs RequestColumn troca 'desde a Fase 5 é só a `className` da coluna (`min-w-0`, borda, `bg-muted/30`, `p-3`) e um `<li><RequestCard/></li>` por linha, sobre `RequestGroupSection`;' 'é só a `className` da coluna (`bg-column`, raio 30, `p-2.5`, `gap-2.5`, `snap-start`) e um `RequestCard` (que já é o `<li>`) por linha, sobre `RequestGroupSection variant="column"`;'
node scripts/visual/registry.mjs RequestColumn historico '2026-12-01 — E (Task 14): coluna `--column` de raio 30 sem borda; sai a exceção `bg-muted/30` do guarda `mutedBackground`.'
node scripts/visual/registry.mjs RequestCard troca '`MoveStatusButton`, `StaleBadge`, `Tooltip`, `buttonVariants`.' '`MoveStatusButton`, `StaleBadge`, `Tooltip`, `buttonVariants`, `UserAvatar`, `SectorChip`, `m` (Motion).'
node scripts/visual/registry.mjs RequestCard historico '2026-12-01 — E (Task 14, SE-E11): vira `<li>` (casco) + `<m.article>` (raio 22, `bg-card`, `shadow-card`, hover com contorno de 2px); avatar de 26 pela rota (`avatarUrl(createdById)`, `avatarTilt(id)`), chip do setor só com `showSector`, "Criada por **nome** em data", selo `lg`, botão de 40; em voo a .55 e `scale(.98)` (`CARD_PENDING`; reduzido: só a opacidade, na hora); os dois links com `draggable={false}`. `RequestHeadline` e `RequestMeta` seguem exportados para a linha da Lista.'
node scripts/visual/registry.mjs RequestGroupSection historico '2026-12-01 — E (Task 14): a pele da `column` (`PRESENTATION`: cabeçalho de 28 com `StatusCircle` `neutral="card"`, total em pílula `bg-card` de 26, nota mono, vazio tracejado); a pele `list` não mudou (Task 16).'
node scripts/visual/registry.mjs MoveStatusButton historico '2026-12-01 — E (Task 14): o rótulo vai num `<span class="min-w-0 truncate">` (reticências quando falta espaço no cartão).'
node scripts/visual/registry.mjs LoadMoreButton historico '2026-12-01 — E (Task 14): prop `variant` `"list"` (a de hoje, padrão) ou `"column"` (botão de 44 em `bg-card` sem borda, contador mono de 12).'
```
Expected: dez linhas `ok: <Componente> (…)`; `bunx vitest run test/uiRegistryDoc.test.ts` · PASS.

- [ ] **Step 23: Commit** — grave `.git/sdd/visual-solicitacoes/msg-task-14.txt` com a ferramenta Write:

```
feat(solicitacoes): Quadro com trilho, coluna e cartão novos

O Quadro vira um trilho de CSS puro com snap (as três colunas sempre lado a
lado, sem os botões "Coluna"), a coluna usa o fundo --column de raio 30 e o
cartão ganha avatar de quem criou, chip do setor, "Criada por nome", selo
grande e o botão de 40. Em voo o cartão fica a .55 e encolhe (Motion, com o
ramo reduzido). O "Carregar mais" da coluna e o rótulo que corta do mover
completam a pele. A Lista não muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
Run: `git add src/lib/motion.ts src/lib/motion.test.ts src/app/mutedBackground.test.ts src/components/solicitacoes/MoveStatusButton.tsx src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/LoadMoreButton.tsx src/components/solicitacoes/LoadMoreButton.test.tsx src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestCard.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestColumn.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestBoard.tsx src/components/solicitacoes/RequestBoard.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-14.txt`
· Expected: o `pre-commit` (`visual:names --staged`) passa; um achado é texto a trocar, nunca hook a contornar.

---

### Task 15: Arrastar (`useBoardDrag`) e o "Desfazer" do mover

**Spec:** §6.4, §8, SE-E12 · **Redator:** R7 · **Depende de:** Task 14

**Files:**
- Create: `src/components/solicitacoes/useBoardDrag.ts`
- Create: `src/components/solicitacoes/useBoardDrag.test.tsx`
- Create: `src/components/solicitacoes/statusStyle.test.ts`
- Modify: `src/lib/motion.ts` (token `CARD_DRAG_OPACITY`) e `src/lib/motion.test.ts`
- Modify: `src/components/solicitacoes/statusStyle.ts` (`dropClass` por status)
- Modify: `src/components/solicitacoes/RequestGroupSection.tsx` (prop `sectionProps`)
- Modify: `src/components/solicitacoes/RequestColumn.tsx` (prop `drag?`)
- Modify: `src/components/solicitacoes/RequestCard.tsx` (props `dragProps` e `dragging`)
- Modify: `src/components/solicitacoes/RequestBoard.tsx` (liga o hook)
- Modify: `src/components/solicitacoes/useRequestMove.ts` (`move(request, to, options?)` e o "Desfazer")
- Modify: `.context/library-docs.md` (§25, o drag nativo) e `.context/ui-registry.md`
- Test: `useBoardDrag.test.tsx`, `statusStyle.test.ts`, `useRequestMove.test.tsx`, `RequestBoard.test.tsx`, `RequestColumn.test.tsx`, `RequestCard.test.tsx`, `RequestGroupSection.test.tsx`

Testes existentes que mudam: `useRequestMove.test.tsx` (o sucesso deixa de ser `toast.success` e vira `showUndoToast`: o primeiro caso e o da
prévia longa mudam; entram o "Desfazer" e o limite do status fora do Quadro), `RequestBoard.test.tsx` (acrescenta o arrasto; mocka
`@/components/ui/toast-undo`). Não mudam, mas rodam: `RequestList.test.tsx` e `RequestsScreen.test.tsx` (mockam só `sonner` com `success` e `error`:
o `showUndoToast` de verdade só chama `toast.success`, que existe no mock). `grep -rn "movida para" e2e` não acha nada: nenhum E2E depende do texto do toast.

**Interfaces:**
- Consumes: `RequestCard`, `RequestColumn`, `RequestBoard`, `RequestGroupSection` da Task 14 (e o `data-slot="request-board"`); `moveTargets(status): BoardStatus[]` e
  `isBoardStatus` (`@/features/requests/status`); `showUndoToast({ message, onUndo, undoLabel? })` (`@/components/ui/toast-undo`); `movedToastMessage`;
  `pendingTransition` e `CARD_PENDING` (`@/lib/motion`).
- Produces: o contrato abaixo, exato.

```ts
// src/components/solicitacoes/useBoardDrag.ts ("use client")
export type BoardDrag = {
  draggingId: string | null;
  overStatus: BoardStatus | null;
  cardProps(request: RequestListItem): {
    draggable: true; onDragStart(event: React.DragEvent): void; onDragEnd(): void;
  };
  columnProps(status: BoardStatus): {
    onDragEnter(event: React.DragEvent): void; onDragOver(event: React.DragEvent): void;
    onDragLeave(event: React.DragEvent): void; onDrop(event: React.DragEvent): void;
    "data-drop"?: "valid" | "over";
  };
  isValidTarget(status: BoardStatus): boolean;
};
export function useBoardDrag(onDrop: (request: RequestListItem, to: BoardStatus) => void): BoardDrag;
// statusStyle.ts: REQUEST_STATUS_STYLE[status].dropClass: string
// useRequestMove: move(request: RequestListItem, to: BoardStatus, options?: { undo?: boolean }): void
// RequestColumn: nova prop opcional  drag?: BoardDrag
// RequestCard: novas props opcionais  dragProps?: ReturnType<BoardDrag["cardProps"]>  e  dragging?: boolean
// RequestGroupSection: nova prop opcional  sectionProps?: SectionDropProps
```

- [ ] **Step 1: Escrever o teste do token `CARD_DRAG_OPACITY`** — em `src/lib/motion.test.ts`, acrescente `CARD_DRAG_OPACITY,` ao import (antes de `CARD_PENDING,`) e, dentro do `describe("CARD_PENDING", …)` da Task 14, depois do `it` existente:

```ts
  it("o cartão arrastado fica mais apagado que o em voo (.4), para o arrasto se ver", () => {
    expect(CARD_DRAG_OPACITY).toBeGreaterThan(0.3);
    expect(CARD_DRAG_OPACITY).toBeLessThan(CARD_PENDING.opacity);
  });
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/lib/motion.test.ts` · Expected: FAIL com "expected undefined to be greater than 0.3"

- [ ] **Step 3: Implementar o token** — em `src/lib/motion.ts`, abaixo do `CARD_PENDING`:

```ts
/** O cartão do Quadro enquanto se arrasta (README §5): a .4, mais apagado que o cartão em voo. */
export const CARD_DRAG_OPACITY = 0.4;
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts` · Expected: PASS

- [ ] **Step 5: Escrever o teste do `dropClass`** — crie `src/components/solicitacoes/statusStyle.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// O realce da coluna sob o arrasto (spec §6.4, T10): o fundo na cor do status e o contorno `inset 0 0 0 2px`
// na tinta dele (o contorno também carrega o sentido quando o fundo some: a Solicitada é `accent`, igual ao
// `--column` no tema claro). Só reage a `data-drop=over`, que o `useBoardDrag` grava na coluna válida.
describe("statusStyle: dropClass", () => {
  it.each([
    ["requested", "bg-accent", "--foreground"],
    ["in_transit", "bg-info", "--info-foreground"],
    ["delivered", "bg-success", "--success-foreground"],
  ] as const)("%s: fundo na cor do status e contorno de 2px na tinta dele", (status, background, ink) => {
    const classes = REQUEST_STATUS_STYLE[status].dropClass.split(" ");

    expect(classes).toContain(`data-[drop=over]:${background}`);
    expect(classes).toContain(
      `data-[drop=over]:shadow-[inset_0_0_0_2px_var(${ink})]`,
    );
  });

  it("todo status tem a classe e só com a variante data-drop=over (nunca solta)", () => {
    for (const style of Object.values(REQUEST_STATUS_STYLE)) {
      expect(style.dropClass.length).toBeGreaterThan(0);
      for (const klass of style.dropClass.split(" ")) {
        expect(klass.startsWith("data-[drop=over]:")).toBe(true);
      }
    }
  });

  it("nenhuma cor crua: o tema claro e o escuro vêm dos tokens", () => {
    for (const style of Object.values(REQUEST_STATUS_STYLE)) {
      expect(style.dropClass).not.toMatch(/#[0-9a-f]{3,8}|rgba?\(|hsla?\(/i);
    }
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/statusStyle.test.ts` · Expected: FAIL com "Cannot read properties of undefined (reading 'split')"

- [ ] **Step 7: Implementar o `dropClass`** — em `statusStyle.ts` (cinco trocas; os `badgeClass` são os de hoje e o `buttonClass` de cada status fica como está):

1. O tipo: `{ icon: LucideIcon; badgeClass: string; buttonClass: string }` vira
   `{ icon: LucideIcon; badgeClass: string; buttonClass: string; dropClass: string }`.
2. Acima de `export const REQUEST_STATUS_STYLE: Readonly<` acrescente o comentário:
```ts
// `dropClass` é o realce da COLUNA quando o cartão arrastado está sobre ela (`data-drop="over"`, gravado pelo
// `useBoardDrag`): o fundo na cor do status e o contorno `inset 0 0 0 2px` na tinta dele. Só as colunas do
// Quadro são alvo; a de Cancelada existe para o mapa ficar completo.
```
3. Logo abaixo de cada `badgeClass: "…",` acrescente a linha do status:
```ts
    badgeClass: "bg-accent text-foreground",
    dropClass:
      "data-[drop=over]:bg-accent data-[drop=over]:shadow-[inset_0_0_0_2px_var(--foreground)]",
```
```ts
    badgeClass: "bg-info text-info-foreground",
    dropClass:
      "data-[drop=over]:bg-info data-[drop=over]:shadow-[inset_0_0_0_2px_var(--info-foreground)]",
```
```ts
    badgeClass: "bg-success text-success-foreground",
    dropClass:
      "data-[drop=over]:bg-success data-[drop=over]:shadow-[inset_0_0_0_2px_var(--success-foreground)]",
```
```ts
    badgeClass: "bg-accent text-muted-foreground",
    dropClass:
      "data-[drop=over]:bg-accent data-[drop=over]:shadow-[inset_0_0_0_2px_var(--muted-foreground)]",
```
(na ordem `requested`, `in_transit`, `delivered`, `cancelled`).

Run: `bunx vitest run src/components/solicitacoes/statusStyle.test.ts src/components/solicitacoes/RequestStatusBadge.test.tsx` · Expected: PASS

- [ ] **Step 8: Escrever o teste do hook** — crie `src/components/solicitacoes/useBoardDrag.test.tsx`:

```tsx
import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BOARD_STATUSES } from "@/features/requests/status";
import type { BoardStatus, RequestListItem } from "@/features/requests/types";
import { requestListItem } from "../../../test/requestCards";
import { useBoardDrag } from "./useBoardDrag";

// O jsdom não tem DataTransfer nem DragEvent: o `fireEvent` recebe um objeto simples em `dataTransfer` e
// um evento genérico (sem `relatedTarget` no init: o dragleave é montado à mão). O arrasto de verdade, com o
// Chromium, é do E2E (Task 20).
function transfer() {
  return { setData: vi.fn(), effectAllowed: "uninitialized", dropEffect: "none" };
}

// O realce entra num setTimeout(0) depois do dragstart (mudar o DOM dentro do dragstart pode cancelar o
// arrasto): os testes esperam esse tick.
const tick = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

function Harness({
  rows,
  onDrop,
}: {
  rows: RequestListItem[];
  onDrop: (request: RequestListItem, to: BoardStatus) => void;
}) {
  const drag = useBoardDrag(onDrop);
  return (
    <div>
      <span data-testid="dragging">{drag.draggingId ?? "nenhum"}</span>
      <span data-testid="over">{drag.overStatus ?? "nenhuma"}</span>
      {BOARD_STATUSES.map((status) => (
        <section key={status} aria-label={status} {...drag.columnProps(status)}>
          <span data-testid={`valid-${status}`}>
            {String(drag.isValidTarget(status))}
          </span>
          {rows
            .filter((row) => row.status === status)
            .map((row) => (
              <p
                key={row.id}
                data-testid={`card-${row.description}`}
                {...drag.cardProps(row)}
              >
                {row.description}
                <span data-testid={`dentro-${row.description}`}>dentro</span>
              </p>
            ))}
        </section>
      ))}
    </div>
  );
}

const column = (status: BoardStatus) =>
  screen.getByRole("region", { name: status });
const card = (name: string) => screen.getByTestId(`card-${name}`);
const valid = (status: BoardStatus) =>
  screen.getByTestId(`valid-${status}`).textContent;

function setup(rows: RequestListItem[]) {
  const onDrop = vi.fn();
  const view = render(<Harness rows={rows} onDrop={onDrop} />);
  return { onDrop, ...view };
}

let consoleError: ReturnType<typeof vi.spyOn>;
let restoreMatchMedia: () => void;

beforeEach(() => {
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const original = window.matchMedia;
  restoreMatchMedia = () => {
    window.matchMedia = original;
  };
});
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  consoleError.mockRestore();
  restoreMatchMedia();
});

describe("useBoardDrag", () => {
  it("começar: grava o id, marca o arrasto no tick seguinte e só as outras colunas viram válidas", async () => {
    const item = requestListItem({ description: "Rolos" });
    setup([item]);
    const data = transfer();

    fireEvent.dragStart(card("Rolos"), { dataTransfer: data });

    expect(data.setData).toHaveBeenCalledExactlyOnceWith("text/plain", item.id);
    expect(data.effectAllowed).toBe("move");
    // O realce é adiado: o dragstart não mexe no DOM.
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    await tick();
    expect(screen.getByTestId("dragging")).toHaveTextContent(item.id);
    expect(valid("requested")).toBe("false");
    expect(valid("in_transit")).toBe("true");
    expect(valid("delivered")).toBe("true");
    expect(column("requested")).not.toHaveAttribute("data-drop");
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");
    expect(column("delivered")).toHaveAttribute("data-drop", "valid");
  });

  it("de Entregue dá para voltar a Solicitada e a Em separação, nunca para Entregue", async () => {
    setup([requestListItem({ description: "Cabo", status: "delivered" })]);

    fireEvent.dragStart(card("Cabo"), { dataTransfer: transfer() });
    await tick();

    expect(valid("requested")).toBe("true");
    expect(valid("in_transit")).toBe("true");
    expect(valid("delivered")).toBe("false");
  });

  it("sem arrasto nenhuma coluna é válida e o dragover não aceita nada", () => {
    setup([requestListItem({ description: "Rolos" })]);

    expect(valid("in_transit")).toBe("false");
    const accepted = fireEvent.dragOver(column("in_transit"), {
      dataTransfer: transfer(),
    });
    expect(accepted).toBe(true); // true = ninguém chamou preventDefault
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
  });

  it("entrar: a coluna válida aceita o drop (preventDefault, dropEffect move) e fica 'over'", async () => {
    setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();

    const data = transfer();
    expect(fireEvent.dragEnter(column("in_transit"), { dataTransfer: data })).toBe(
      false,
    );
    expect(fireEvent.dragOver(column("in_transit"), { dataTransfer: data })).toBe(
      false,
    );

    expect(data.dropEffect).toBe("move");
    expect(screen.getByTestId("over")).toHaveTextContent("in_transit");
    expect(column("in_transit")).toHaveAttribute("data-drop", "over");
    expect(column("delivered")).toHaveAttribute("data-drop", "valid");
  });

  it("sair da coluna volta a 'valid'; passar para um filho dela mantém 'over'", async () => {
    setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    fireEvent.dragOver(column("in_transit"), { dataTransfer: transfer() });
    expect(column("in_transit")).toHaveAttribute("data-drop", "over");

    // Para um filho da própria coluna: nada muda.
    const inside = screen.getByTestId("valid-in_transit");
    const stay = createEvent.dragLeave(column("in_transit"));
    Object.defineProperty(stay, "relatedTarget", { value: inside });
    fireEvent(column("in_transit"), stay);
    expect(column("in_transit")).toHaveAttribute("data-drop", "over");

    // Para fora (outra coluna): volta ao realce de válida.
    const leave = createEvent.dragLeave(column("in_transit"));
    Object.defineProperty(leave, "relatedTarget", { value: column("delivered") });
    fireEvent(column("in_transit"), leave);
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
  });

  it("soltar numa coluna válida chama onDrop com a solicitação e o status, e limpa tudo", async () => {
    const item = requestListItem({ description: "Rolos" });
    const { onDrop } = setup([item]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    fireEvent.dragOver(column("delivered"), { dataTransfer: transfer() });

    const accepted = fireEvent.drop(column("delivered"), {
      dataTransfer: transfer(),
    });

    expect(accepted).toBe(false); // preventDefault: o navegador não faz nada com o texto solto
    expect(onDrop).toHaveBeenCalledExactlyOnceWith(item, "delivered");
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(screen.getByTestId("over")).toHaveTextContent("nenhuma");
    for (const status of BOARD_STATUSES) {
      expect(column(status)).not.toHaveAttribute("data-drop");
    }
  });

  it("soltar na própria coluna não faz nada: nem aceita o dragover nem chama onDrop", async () => {
    const { onDrop } = setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();

    const accepted = fireEvent.dragOver(column("requested"), {
      dataTransfer: transfer(),
    });
    fireEvent.drop(column("requested"), { dataTransfer: transfer() });

    expect(accepted).toBe(true);
    expect(onDrop).not.toHaveBeenCalled();
    expect(column("requested")).not.toHaveAttribute("data-drop");
  });

  it("soltar com o drop antes do tick do dragstart também vale (a lógica usa a ref, não o estado)", () => {
    const item = requestListItem({ description: "Rolos" });
    const { onDrop } = setup([item]);

    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    fireEvent.drop(column("in_transit"), { dataTransfer: transfer() });

    expect(onDrop).toHaveBeenCalledExactlyOnceWith(item, "in_transit");
  });

  it("ponteiro grosso bloqueia: o dragstart é cancelado e nada fica marcado", async () => {
    window.matchMedia = (query: string): MediaQueryList => ({
      matches: query === "(pointer: coarse)",
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    });
    const { onDrop } = setup([requestListItem({ description: "Rolos" })]);
    const data = transfer();

    const accepted = fireEvent.dragStart(card("Rolos"), { dataTransfer: data });
    await tick();

    expect(accepted).toBe(false);
    expect(data.setData).not.toHaveBeenCalled();
    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(valid("in_transit")).toBe("false");
    fireEvent.drop(column("in_transit"), { dataTransfer: transfer() });
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("o ponteiro só é lido dentro do dragstart, nunca no render (hidratação)", async () => {
    const spy = vi.spyOn(window, "matchMedia");
    setup([requestListItem({ description: "Rolos" })]);

    expect(spy).not.toHaveBeenCalledWith("(pointer: coarse)");

    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    expect(spy).toHaveBeenCalledWith("(pointer: coarse)");
    await tick(); // o realce adiado entra dentro de um act
    spy.mockRestore();
  });

  it("dragend sem soltar limpa o arrasto", async () => {
    setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    await tick();
    expect(column("in_transit")).toHaveAttribute("data-drop", "valid");

    fireEvent.dragEnd(card("Rolos"));

    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(column("in_transit")).not.toHaveAttribute("data-drop");
  });

  it("um arrasto curtíssimo (dragend antes do tick) não deixa o realce agendado", async () => {
    setup([requestListItem({ description: "Rolos" })]);

    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });
    fireEvent.dragEnd(card("Rolos"));
    await tick();

    expect(screen.getByTestId("dragging")).toHaveTextContent("nenhum");
    expect(column("in_transit")).not.toHaveAttribute("data-drop");
  });

  it("desmontar no meio do arrasto não deixa o tick agendado mexer em estado (nenhum aviso)", async () => {
    const { unmount } = setup([requestListItem({ description: "Rolos" })]);
    fireEvent.dragStart(card("Rolos"), { dataTransfer: transfer() });

    unmount();
    await tick();

    expect(consoleError).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 9: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/useBoardDrag.test.tsx` · Expected: FAIL com `Failed to resolve import "./useBoardDrag"`

- [ ] **Step 10: Implementar o hook** — crie `src/components/solicitacoes/useBoardDrag.ts`:

```ts
"use client";

import { type DragEvent, useEffect, useRef, useState } from "react";

import { moveTargets } from "@/features/requests/status";
import type {
  BoardStatus,
  RequestListItem,
  RequestStatus,
} from "@/features/requests/types";

export type BoardDrag = {
  /** O cartão que se arrasta (marcado no tick seguinte ao dragstart). */
  draggingId: string | null;
  /** A coluna válida sob o cursor. */
  overStatus: BoardStatus | null;
  /** Vai no <li> do cartão: `draggable` e os dois eventos do cartão. */
  cardProps(request: RequestListItem): {
    draggable: true;
    onDragStart(event: DragEvent): void;
    onDragEnd(): void;
  };
  /** Vai na <section> da coluna: os eventos do alvo e o realce em `data-drop`. */
  columnProps(status: BoardStatus): {
    onDragEnter(event: DragEvent): void;
    onDragOver(event: DragEvent): void;
    onDragLeave(event: DragEvent): void;
    onDrop(event: DragEvent): void;
    "data-drop"?: "valid" | "over";
  };
  /** `moveTargets(status do cartão arrastado).includes(status)`; falso sem arrasto. */
  isValidTarget(status: BoardStatus): boolean;
};

const COARSE_POINTER = "(pointer: coarse)";

// Só dentro do dragstart (nunca no render: o servidor não sabe o ponteiro e a hidratação divergiria).
function pointerIsCoarse(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia(COARSE_POINTER).matches
  );
}

// Coluna válida = a de um status em `moveTargets` do status do cartão: as outras duas do Quadro (de Entregue
// dá para voltar a Solicitada ou a Em separação); Cancelada não é coluna, então nunca é alvo.
function accepts(from: RequestStatus, to: BoardStatus): boolean {
  return moveTargets(from).includes(to);
}

/**
 * Arrastar e soltar nativo do Quadro (SO-D1, SE-E12). É só um atalho: "Mover para…" continua o caminho de teclado
 * e de toque (WCAG 2.5.7). `onDrop` é o mesmo `move` do `useRequestMove`.
 *
 * A lógica usa uma ref (o cartão que começou o arrasto) e o estado só serve ao realce: o `dragenter` e o
 * `dragover` chegam antes de qualquer renderização. O realce entra num `setTimeout(0)` depois do `dragstart`:
 * mexer no DOM dentro do `dragstart` pode cancelar o arrasto e o navegador fotografaria o cartão já apagado.
 * O cartão sai do DOM no drop otimista (muda de coluna) e o `dragend` pode nunca chegar: o `drop` limpa também.
 */
export function useBoardDrag(
  onDrop: (request: RequestListItem, to: BoardStatus) => void,
): BoardDrag {
  const source = useRef<RequestListItem | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [drag, setDrag] = useState<{ id: string; status: RequestStatus } | null>(
    null,
  );
  const [over, setOver] = useState<BoardStatus | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  function clearTimer() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }

  function finish() {
    clearTimer();
    source.current = null;
    setDrag(null);
    setOver(null);
  }

  function isValidTarget(status: BoardStatus): boolean {
    return drag !== null && accepts(drag.status, status);
  }

  function dropState(status: BoardStatus): "valid" | "over" | undefined {
    if (over === status) return "over";
    return isValidTarget(status) ? "valid" : undefined;
  }

  return {
    draggingId: drag === null ? null : drag.id,
    overStatus: over,
    isValidTarget,
    cardProps(request) {
      return {
        draggable: true,
        onDragStart(event) {
          if (pointerIsCoarse()) {
            event.preventDefault();
            return;
          }
          // O Firefox só arrasta com um dado gravado.
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", request.id);
          clearTimer();
          source.current = request;
          timer.current = setTimeout(() => {
            timer.current = null;
            setDrag({ id: request.id, status: request.status });
          }, 0);
        },
        onDragEnd() {
          finish();
        },
      };
    },
    columnProps(status) {
      const accepting = () =>
        source.current !== null && accepts(source.current.status, status);
      return {
        // `preventDefault` no dragenter e no dragover é o que torna a coluna um alvo; a inválida não o chama
        // (o cursor mostra "proibido" e o drop nem é disparado).
        onDragEnter(event) {
          if (accepting()) event.preventDefault();
        },
        onDragOver(event) {
          if (!accepting()) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setOver(status);
        },
        // O dragleave também sobe dos filhos: só vale quando o cursor saiu da coluna.
        onDragLeave(event) {
          const next = event.relatedTarget;
          if (next instanceof Node && event.currentTarget.contains(next)) return;
          setOver((current) => (current === status ? null : current));
        },
        onDrop(event) {
          const request = source.current;
          if (request === null || !accepts(request.status, status)) return;
          event.preventDefault();
          finish();
          onDrop(request, status);
        },
        "data-drop": dropState(status),
      };
    },
  };
}
```

Run: `bunx vitest run src/components/solicitacoes/useBoardDrag.test.tsx` · Expected: PASS

- [ ] **Step 11: Escrever os testes da seção, da coluna e do cartão com arrasto**

`RequestGroupSection.test.tsx`: acrescente ao fim:

```tsx
describe("RequestGroupSection: sectionProps (o alvo do arrasto)", () => {
  it("espalha na <section> os eventos e o data-drop que o chamador manda", () => {
    const onDragOver = vi.fn();
    setup({
      variant: "column",
      sectionProps: { onDragOver, "data-drop": "valid" },
    });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveAttribute("data-drop", "valid");
    fireEvent.dragOver(region);
    expect(onDragOver).toHaveBeenCalledTimes(1);
  });

  it("sem sectionProps a <section> não ganha data-drop", () => {
    setup({ variant: "column" });

    expect(screen.getByRole("region", { name: "Solicitada" })).not.toHaveAttribute(
      "data-drop",
    );
  });
});
```
e troque a primeira linha do arquivo para importar `fireEvent`: `import { fireEvent, render, screen, within } from "@testing-library/react";`.

`RequestColumn.test.tsx`: troque a primeira linha por `import { fireEvent, render, screen, within } from "@testing-library/react";`, acrescente `import type { BoardDrag } from "./useBoardDrag";` aos imports e este bloco ao fim:

```tsx
function fakeDrag(overrides: Partial<BoardDrag> = {}): BoardDrag {
  return {
    draggingId: null,
    overStatus: null,
    cardProps: vi.fn(() => ({
      draggable: true as const,
      onDragStart: vi.fn(),
      onDragEnd: vi.fn(),
    })),
    columnProps: vi.fn(() => ({
      onDragEnter: vi.fn(),
      onDragOver: vi.fn(),
      onDragLeave: vi.fn(),
      onDrop: vi.fn(),
      "data-drop": "valid" as const,
    })),
    isValidTarget: () => true,
    ...overrides,
  };
}

describe("RequestColumn: arrasto", () => {
  it("com drag, a coluna recebe os eventos e o data-drop do hook", () => {
    const onDragOver = vi.fn();
    const drag = fakeDrag({
      columnProps: vi.fn(() => ({
        onDragEnter: vi.fn(),
        onDragOver,
        onDragLeave: vi.fn(),
        onDrop: vi.fn(),
        "data-drop": "over" as const,
      })),
    });
    setup({ drag });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(drag.columnProps).toHaveBeenCalledWith("requested");
    expect(region).toHaveAttribute("data-drop", "over");
    fireEvent.dragOver(region);
    expect(onDragOver).toHaveBeenCalledTimes(1);
  });

  it("cada cartão fica arrastável (o <li> ganha draggable) e o arrastado vai a .4", () => {
    const item = requestListItem({ description: "Rolos" });
    const drag = fakeDrag({ draggingId: item.id });
    setup({ drag }, requestGroups([item]));

    expect(screen.getByRole("listitem")).toHaveAttribute("draggable", "true");
    expect(drag.cardProps).toHaveBeenCalledWith(
      expect.objectContaining({ id: item.id }),
    );
    expect(screen.getByRole("article").style.opacity).toBe("0.4");
  });

  it("um cartão em voo (pending) não é arrastável", () => {
    const item = requestListItem({ description: "Rolos" });
    const drag = fakeDrag();
    const view = toGroupView(requestGroups([item]));
    const group = {
      ...view.requested,
      rows: view.requested.rows.map((row) => ({ ...row, pending: true })),
    };
    setup({ drag, group });

    expect(screen.getByRole("listitem")).not.toHaveAttribute("draggable");
    expect(drag.cardProps).not.toHaveBeenCalled();
  });

  it("sem drag (os testes antigos, a Lista) nada é arrastável e a coluna não ganha data-drop", () => {
    setup();

    for (const item of screen.getAllByRole("listitem")) {
      expect(item).not.toHaveAttribute("draggable");
    }
    expect(screen.getByRole("region", { name: "Solicitada" })).not.toHaveAttribute(
      "data-drop",
    );
  });

  it("a coluna leva o realce de cada status só sob data-drop=over, mais o contorno das válidas", () => {
    setup({ drag: fakeDrag() });

    const region = screen.getByRole("region", { name: "Solicitada" });
    expect(region).toHaveClass(
      "data-[drop=over]:bg-accent",
      "data-[drop=valid]:shadow-[inset_0_0_0_2px_var(--border)]",
      "transition-[background-color,box-shadow]",
    );
  });
});
```
(O `setup` do arquivo já espalha `{...props}` depois de `group={view.requested}`, então os testes novos passam `drag` e `group` por `props` sem mudar o `setup`.)

`RequestCard.test.tsx`: acrescente ao fim:

```tsx
describe("RequestCard: arrasto", () => {
  function dragProps() {
    return {
      draggable: true as const,
      onDragStart: vi.fn(),
      onDragEnd: vi.fn(),
    };
  }

  it("com dragProps o <li> é arrastável, ganha o cursor de mão aberta só com ponteiro fino e repassa os eventos", () => {
    const props = dragProps();
    setup({ dragProps: props });

    const item = screen.getByRole("listitem");
    expect(item).toHaveAttribute("draggable", "true");
    expect(item).toHaveClass("pointer-fine:cursor-grab");
    expect(
      screen.getByRole("link", { name: "Solicitação de teste" }),
    ).toHaveClass("pointer-fine:cursor-grab");
    fireEvent.dragStart(item);
    fireEvent.dragEnd(item);
    expect(props.onDragStart).toHaveBeenCalledTimes(1);
    expect(props.onDragEnd).toHaveBeenCalledTimes(1);
  });

  it("sem dragProps o <li> não é arrastável nem tem cursor de mão", () => {
    setup();

    const item = screen.getByRole("listitem");
    expect(item).not.toHaveAttribute("draggable");
    expect(item.className).not.toContain("cursor-grab");
  });

  it("arrastando o cartão fica a .4 (um arrastado não está em voo)", () => {
    setup({ dragProps: dragProps(), dragging: true });

    expect(screen.getByRole("article").style.opacity).toBe("0.4");
  });

  it("em voo vale o .55 mesmo que o cartão ainda conste como arrastado", () => {
    setup({ dragging: true }, { ...card(), pending: true });

    expect(screen.getByRole("article").style.opacity).toBe("0.55");
  });

  it("o arrastado anima de 1 a .4 passando por valores no meio e, com movimento reduzido, troca na hora", async () => {
    const normal = setup({ dragging: false });
    const article = screen.getByRole("article");
    const seen = await recordStyle(article, "opacity", 500, () =>
      normal.rerenderWith({ dragging: true }),
    );
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.4");
    expect(
      seen.filter((value) => value !== "1" && value !== "0.4").length,
    ).toBeGreaterThan(0);
    normal.container.remove();

    restoreMedia();
    restoreMedia = stubReducedMotion(true);
    const reduced = setup({ dragging: false });
    const node = reduced.container.querySelector("article") as HTMLElement;
    const instant = await recordStyle(node, "opacity", 300, () =>
      reduced.rerenderWith({ dragging: true }),
    );
    expect(instant[0]).toBe("1");
    expect(instant.at(-1)).toBe("0.4");
    expect(instant.every((value) => value === "1" || value === "0.4")).toBe(
      true,
    );
  });
});
```
O caso usa `rerenderWith`, que o `setup` do arquivo (o da Task 14) já devolve (ver o passo 14 da Task 14).

- [ ] **Step 12: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestCard.test.tsx` · Expected: FAIL com `Expected the element to have attribute: data-drop="valid"` e `Expected the element to have attribute: draggable="true"`

- [ ] **Step 13: Implementar a seção, a coluna e o cartão**

`RequestGroupSection.tsx` (três trocas sobre o arquivo da Task 14):

1. O import: `import { type ReactNode, useId } from "react";` vira
```tsx
import { type DragEventHandler, type ReactNode, useId } from "react";
```
2. Acima do comentário `// Seção de um status:` acrescente o tipo:
```tsx
// O que o Quadro pendura na <section> para ela ser alvo do arrasto (vem do `useBoardDrag.columnProps`).
export type SectionDropProps = {
  onDragEnter?: DragEventHandler<HTMLElement>;
  onDragOver?: DragEventHandler<HTMLElement>;
  onDragLeave?: DragEventHandler<HTMLElement>;
  onDrop?: DragEventHandler<HTMLElement>;
  "data-drop"?: "valid" | "over";
};
```
3. A assinatura e a `<section>`:
```tsx
export function RequestGroupSection({
  variant,
  group,
  moreHref,
  note,
  className,
  sectionProps,
  renderRow,
}: {
  variant: RequestGroupVariant;
  group: RequestGroupView;
  moreHref: string | null;
  note: string | null;
  className: string;
  sectionProps?: SectionDropProps;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  const headingId = useId();
  const look = PRESENTATION[variant];
  return (
    <section
      aria-labelledby={headingId}
      data-variant={variant}
      className={className}
      {...sectionProps}
    >
```

`RequestColumn.tsx` inteiro:

```tsx
import { isBoardStatus } from "@/features/requests/status";
import type {
  BoardStatus,
  RequestGroupView,
  RequestListItem,
} from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { RequestCard } from "./RequestCard";
import { RequestGroupSection } from "./RequestGroupSection";
import { REQUEST_STATUS_STYLE } from "./statusStyle";
import type { BoardDrag } from "./useBoardDrag";

// Coluna do Quadro: a seção do status (RequestGroupSection, pele `column`) sobre o fundo --column, com um
// cartão por linha (o RequestCard já é o <li>). Encaixa no snap do trilho pelo início. Com `drag` (o do
// `RequestBoard`) a coluna é alvo do arrasto: `data-drop="valid"` desenha o contorno de 2px em --border e
// `data-drop="over"` pinta o fundo e o contorno na cor do status (`dropClass`); a transição é de CSS, só de
// fundo e sombra (o Motion é dos cartões).
export function RequestColumn({
  group,
  moreHref,
  showSector,
  note,
  onMove,
  drag,
  className,
}: {
  group: RequestGroupView;
  moreHref: string | null;
  showSector: boolean;
  note: string | null;
  onMove: (request: RequestListItem, to: BoardStatus) => void;
  drag?: BoardDrag;
  className?: string;
}) {
  const dropProps =
    drag !== undefined && isBoardStatus(group.status)
      ? drag.columnProps(group.status)
      : undefined;
  return (
    <RequestGroupSection
      variant="column"
      group={group}
      moreHref={moreHref}
      note={note}
      sectionProps={dropProps}
      className={cn(
        "flex min-w-0 snap-start flex-col gap-2.5 rounded-[30px] bg-column p-2.5 transition-[background-color,box-shadow] data-[drop=valid]:shadow-[inset_0_0_0_2px_var(--border)]",
        REQUEST_STATUS_STYLE[group.status].dropClass,
        className,
      )}
      renderRow={(row) => (
        <RequestCard
          key={row.id}
          request={row}
          showSector={showSector}
          onMove={(to) => onMove(row, to)}
          dragProps={
            drag !== undefined && !row.pending ? drag.cardProps(row) : undefined
          }
          dragging={drag !== undefined && drag.draggingId === row.id}
        />
      )}
    />
  );
}
```

`RequestCard.tsx` (cinco trocas sobre o arquivo da Task 14):

1. Importe o token e o tipo: `import { CARD_PENDING, pendingTransition } from "@/lib/motion";` vira
```tsx
import { CARD_DRAG_OPACITY, CARD_PENDING, pendingTransition } from "@/lib/motion";
```
e, junto dos imports locais, `import type { BoardDrag } from "./useBoardDrag";` (depois de `import { StaleBadge } from "./StaleBadge";`).
2. Acima de `CardHeadline` acrescente:
```tsx
// O que o Quadro pendura no <li> para o cartão ser arrastado (o `cardProps` do `useBoardDrag`).
type CardDragProps = ReturnType<BoardDrag["cardProps"]>;

// Em voo vale o .55 (o cartão já mudou de coluna); arrastado, o .4.
function cardOpacity(pending: boolean, dragging: boolean): number {
  if (pending) return CARD_PENDING.opacity;
  return dragging ? CARD_DRAG_OPACITY : 1;
}
```
3. `CardHeadline` ganha `grab`: a assinatura vira `function CardHeadline({ request, grab }: { request: RequestCardView; grab: boolean })` e a `className` do `Link` passa a
```tsx
        className={cn(
          "line-clamp-2 min-w-0 flex-1 font-heading text-[16px] leading-[1.3] font-bold [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 focus-visible:underline",
          grab && "pointer-fine:cursor-grab",
        )}
```
(o link esticado cobre o cartão: sem a classe nele o cursor de mão nunca apareceria).
4. O componente:
```tsx
export function RequestCard({
  request,
  showSector,
  onMove,
  dragProps,
  dragging = false,
}: {
  request: RequestCardView;
  showSector: boolean;
  onMove?: (to: BoardStatus) => void;
  dragProps?: CardDragProps;
  dragging?: boolean;
}) {
  const next = nextStep(request.status);
  const reduce = usePrefersReducedMotion();
  const pending = request.pending;
  return (
    <li
      {...dragProps}
      className={cn(dragProps !== undefined && "pointer-fine:cursor-grab")}
    >
      <m.article
        initial={false}
        animate={{
          opacity: cardOpacity(pending, dragging),
          scale: pending && !reduce ? CARD_PENDING.scale : 1,
        }}
```
5. E dentro do `<m.article>`: `<CardHeadline request={request} grab={dragProps !== undefined} />`. O resto do arquivo não muda. O comentário do componente perde a parte "(a Task 15 pendura nele o arrasto nativo…)" e passa a dizer: "O <li> é o casco do arrasto nativo (o `m.*` do Motion tem os próprios onDrag*); em arrasto o cartão fica a .4".

Run: `bunx vitest run src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestCard.test.tsx` · Expected: PASS

- [ ] **Step 14: Escrever os testes do "Desfazer"** — `useRequestMove.test.tsx`, quatro trocas e um acréscimo:

1. No `vi.hoisted`, acrescente o mock tipado:
```tsx
const mocks = vi.hoisted(() => ({
  moveRequestAction: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  showUndoToast: vi.fn<(args: { message: string; onUndo: () => void }) => void>(),
}));
```
2. Logo abaixo do `vi.mock("sonner", …)`:
```tsx
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
}));
```
3. No primeiro caso (`"move o cartão e as duas contagens antes da resposta, e mantém com as props novas"`), troque o bloco do toast:
```tsx
    expect(mocks.showUndoToast).toHaveBeenCalledExactlyOnceWith({
      message: "“Rolos” movida para Em separação / Trânsito.",
      onUndo: expect.any(Function),
    });
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
```
(no lugar de `expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith("“Rolos” movida para Em separação / Trânsito.")` e do `expect(mocks.toastError).not…`).
4. No caso `"a prévia do toast corta a descrição longa"`, troque a asserção por
```tsx
    expect(mocks.showUndoToast).toHaveBeenCalledExactlyOnceWith({
      message: `“${"a".repeat(59)}…” movida para Entregue.`,
      onUndo: expect.any(Function),
    });
```
5. Antes do `});` final do `describe("useRequestMove", …)` acrescente (o trecho que fecha o último caso, `await act(async () => {\n      pending.resolve(ok());\n    });\n  });`, é a âncora):

```tsx
  it("o Desfazer move de volta ao status anterior e o movimento dele só mostra o toast simples, sem outro Desfazer", async () => {
    mocks.moveRequestAction.mockResolvedValue(ok());
    const item = requestListItem({ description: "Rolos" });
    render(<Harness groups={requestGroups([item])} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Para em separação Rolos" }),
    );
    const undo = mocks.showUndoToast.mock.calls[0]?.[0].onUndo;
    expect(undo).toBeDefined();

    await act(async () => {
      undo?.();
    });

    expect(mocks.moveRequestAction).toHaveBeenCalledTimes(2);
    expect(mocks.moveRequestAction).toHaveBeenLastCalledWith({
      id: item.id,
      from: "in_transit",
      to: "requested",
    });
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "“Rolos” movida para Solicitada.",
    );
  });

  it("o Desfazer de um movimento que já mudou no servidor cai no conflito de hoje: toast de erro e a tela atualiza", async () => {
    mocks.moveRequestAction
      .mockResolvedValueOnce(ok())
      .mockResolvedValueOnce(fail("STATUS_CONFLICT", "Mudou."));
    render(
      <Harness
        groups={requestGroups([requestListItem({ description: "Rolos" })])}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Para em separação Rolos" }),
    );
    const undo = mocks.showUndoToast.mock.calls[0]?.[0].onUndo;

    await act(async () => {
      undo?.();
    });

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos”. Mudou.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
  });

  it("falha ao mover não oferece o Desfazer (só o toast de erro)", async () => {
    mocks.moveRequestAction.mockResolvedValue(fail("SECTOR_INACTIVE", "Setor inativo."));
    render(
      <Harness
        groups={requestGroups([requestListItem({ description: "Fita" })])}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Para em separação Fita" }),
    );

    expect(mocks.showUndoToast).not.toHaveBeenCalled();
    expect(mocks.toastError).toHaveBeenCalledTimes(1);
  });

  it("uma solicitação fora do Quadro (Cancelada) mostra o toast simples: não há como desfazer para uma coluna que não existe", async () => {
    mocks.moveRequestAction.mockResolvedValue(ok());
    const item = requestListItem({ description: "Cabo", status: "cancelled" });
    function Cancelled() {
      const view = useRequestMove(requestGroups([item]));
      return (
        <button type="button" onClick={() => view.move(item, "requested")}>
          reabrir
        </button>
      );
    }
    render(<Cancelled />);

    await userEvent.click(screen.getByRole("button", { name: "reabrir" }));

    expect(mocks.showUndoToast).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "“Cabo” movida para Solicitada.",
    );
  });
```

`RequestBoard.test.tsx`: troque o import da primeira linha por `import { act, fireEvent, render, screen, within } from "@testing-library/react";`, acrescente `showUndoToast: vi.fn<(args: { message: string; onUndo: () => void }) => void>(),` ao `vi.hoisted`, o mock
```tsx
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
}));
```
abaixo do `vi.mock("sonner", …)`, e antes do `});` final (âncora: o caso `"colunas vazias dizem uma linha"`):

```tsx
  describe("arrastar e soltar", () => {
    function transfer() {
      return { setData: vi.fn(), effectAllowed: "uninitialized", dropEffect: "none" };
    }
    const tick = () =>
      act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    const cardOf = (description: string) =>
      screen.getByText(description).closest("li") as HTMLElement;

    it("arrastar o cartão para outra coluna faz o mesmo movimento do botão, na hora, e oferece Desfazer", async () => {
      const pending = deferred<ReturnType<typeof ok>>();
      mocks.moveRequestAction.mockReturnValue(pending.promise);
      const item = requestListItem({ description: "Rolos" });
      setup(requestGroups([item]));

      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();
      expect(column("Solicitada")).not.toHaveAttribute("data-drop");
      expect(column("Em separação / Trânsito")).toHaveAttribute("data-drop", "valid");
      expect(column("Entregue")).toHaveAttribute("data-drop", "valid");

      fireEvent.dragOver(column("Em separação / Trânsito"), { dataTransfer: transfer() });
      expect(column("Em separação / Trânsito")).toHaveAttribute("data-drop", "over");
      fireEvent.drop(column("Em separação / Trânsito"), { dataTransfer: transfer() });

      expect(mocks.moveRequestAction).toHaveBeenCalledExactlyOnceWith({
        id: item.id,
        from: "requested",
        to: "in_transit",
      });
      expect(
        within(column("Em separação / Trânsito")).getByText("Rolos"),
      ).toBeInTheDocument();
      for (const name of ["Solicitada", "Em separação / Trânsito", "Entregue"]) {
        expect(column(name)).not.toHaveAttribute("data-drop");
      }

      await act(async () => {
        pending.resolve(ok());
      });
      expect(mocks.showUndoToast).toHaveBeenCalledExactlyOnceWith({
        message: "“Rolos” movida para Em separação / Trânsito.",
        onUndo: expect.any(Function),
      });
    });

    it("o Desfazer do toast move o cartão de volta", async () => {
      mocks.moveRequestAction.mockResolvedValue(ok());
      const item = requestListItem({ description: "Rolos" });
      setup(requestGroups([item]));
      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();
      fireEvent.drop(column("Entregue"), { dataTransfer: transfer() });
      await tick();

      await act(async () => {
        mocks.showUndoToast.mock.calls[0]?.[0].onUndo();
      });

      expect(mocks.moveRequestAction).toHaveBeenLastCalledWith({
        id: item.id,
        from: "delivered",
        to: "requested",
      });
    });

    it("soltar na própria coluna não move nada", async () => {
      setup(requestGroups([requestListItem({ description: "Rolos" })]));
      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();

      fireEvent.drop(column("Solicitada"), { dataTransfer: transfer() });

      expect(mocks.moveRequestAction).not.toHaveBeenCalled();
    });

    it("o cartão de Entregue também é arrastável (volta a Solicitada ou Em separação) e não tem botão de mover", () => {
      setup(
        requestGroups([
          requestListItem({ description: "Cabo", status: "delivered" }),
        ]),
      );

      expect(
        within(column("Entregue")).queryByRole("button", { name: /^Mover para/ }),
      ).toBeNull();
      expect(cardOf("Cabo")).toHaveAttribute("draggable", "true");
    });

    it("um conflito no servidor devolve o cartão e atualiza a tela, igual ao botão", async () => {
      const pending = deferred<ReturnType<typeof fail>>();
      mocks.moveRequestAction.mockReturnValue(pending.promise);
      setup(requestGroups([requestListItem({ description: "Rolos" })]));
      fireEvent.dragStart(cardOf("Rolos"), { dataTransfer: transfer() });
      await tick();
      fireEvent.drop(column("Em separação / Trânsito"), { dataTransfer: transfer() });

      await act(async () => {
        pending.resolve(fail("STATUS_CONFLICT", "Mudou."));
      });

      expect(within(column("Solicitada")).getByText("Rolos")).toBeInTheDocument();
      expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
        "Não foi possível mover “Rolos”. Mudou.",
      );
      expect(mocks.refresh).toHaveBeenCalledTimes(1);
      expect(mocks.showUndoToast).not.toHaveBeenCalled();
    });
  });
```
(O caso "de Entregue…" prova só o que é verdade na tela: o cartão de Entregue continua arrastável para as duas colunas de trás, e não tem botão. A prova das colunas válidas de Entregue é a do hook, no passo 8.)

- [ ] **Step 15: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/RequestBoard.test.tsx` · Expected: FAIL com `expected "spy" to be called once, but got 0 times` (o `showUndoToast` ainda não é chamado) e `Expected the element to have attribute: data-drop="valid"` (o Quadro ainda não liga o hook)

- [ ] **Step 16: Implementar o "Desfazer" e ligar o Quadro**

`useRequestMove.ts` inteiro:

```ts
"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { moveRequestAction } from "@/app/(app)/solicitacoes/actions";
import { showUndoToast } from "@/components/ui/toast-undo";
import {
  type AdminResult,
  fail,
  INTERNAL_ERROR_MESSAGE,
} from "@/features/admin/result";
import { applyMove, toGroupView } from "@/features/requests/boardMove";
import {
  movedToastMessage,
  moveFailedToastMessage,
} from "@/features/requests/messages";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import { isBoardStatus } from "@/features/requests/status";
import { requestPreview } from "@/features/requests/text";
import type {
  BoardStatus,
  RequestGroup,
  RequestGroupView,
  RequestListItem,
  RequestStatus,
} from "@/features/requests/types";

// Mover pelo Quadro (botão ou arrasto) e pela Lista: o cartão muda de coluna antes da resposta
// (useOptimistic) e volta sozinho quando a transição termina sem sucesso.
// O setOptimistic roda DENTRO da transição, antes do primeiro await.
// Com sucesso o toast tem "Desfazer" (SO-D15): ele move de volta ao status de onde saiu, pelo mesmo caminho
// (a checagem de conflito é a de hoje: se o servidor já mudou de novo, cai no toast de erro e na atualização
// da tela). O movimento do próprio "Desfazer" (`options.undo`) mostra o toast simples, sem outro "Desfazer".
// Uma solicitação fora do Quadro (Cancelada) também fica no toast simples: não há coluna para voltar.
export function useRequestMove<K extends RequestStatus>(
  groups: Readonly<Record<K, RequestGroup>>,
): {
  groups: Record<K, RequestGroupView>;
  move: (
    request: RequestListItem,
    to: BoardStatus,
    options?: { undo?: boolean },
  ) => void;
} {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(
    toGroupView(groups),
    (
      current: Record<K, RequestGroupView>,
      intent: Parameters<typeof applyMove>[1],
    ) => applyMove(current, intent),
  );

  function move(
    request: RequestListItem,
    to: BoardStatus,
    options: { undo?: boolean } = {},
  ) {
    const preview = requestPreview(request.description);
    const from = request.status;
    startTransition(async () => {
      setOptimistic({ id: request.id, to, at: new Date() });
      let result: AdminResult<{ status: RequestStatus }>;
      try {
        result = await moveRequestAction({
          id: request.id,
          from,
          to,
        });
      } catch (error) {
        // redirect() e notFound() são exceções do Next: têm de seguir adiante.
        unstable_rethrow(error);
        result = fail("INTERNAL", INTERNAL_ERROR_MESSAGE);
      }
      if (result.ok) {
        const message = movedToastMessage(preview, to);
        if (options.undo === true || !isBoardStatus(from)) {
          toast.success(message);
          return;
        }
        showUndoToast({
          message,
          onUndo: () => move({ ...request, status: to }, from, { undo: true }),
        });
        return;
      }
      toast.error(moveFailedToastMessage(preview, result.message));
      if (isStaleScreenCode(result.code)) router.refresh();
    });
  }

  return { groups: optimistic, move };
}
```

`RequestBoard.tsx` (três trocas sobre o arquivo da Task 14): o import `import { useRequestMove } from "./useRequestMove";` ganha, abaixo, `import { useBoardDrag } from "./useBoardDrag";`; o corpo do componente passa a

```tsx
  const view = useRequestMove(groups);
  // Arrastar é só um atalho (WCAG 2.5.7): soltar chama o mesmo `move` do botão "Mover para…".
  const drag = useBoardDrag((request, to) => view.move(request, to));
```
e a coluna recebe `drag={drag}` (logo depois de `onMove={view.move}`).

Run: `bunx vitest run src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/RequestBoard.test.tsx` · Expected: PASS

- [ ] **Step 17: Documentar o drag nativo** — em `.context/library-docs.md`, acima de `## Como adicionar uma biblioteca nova`, acrescente a seção (Edit com essa linha como âncora):

```markdown
## 25. Arrastar e soltar nativo (HTML5) · Quadro de Solicitações (E)

Sem biblioteca: o Quadro usa os eventos nativos (`dragstart`, `dragenter`, `dragover`, `dragleave`, `drop`, `dragend`) num hook,
`useBoardDrag` (`src/components/solicitacoes/useBoardDrag.ts`; SO-D1, SE-E12). O `@dnd-kit` ficou de fora: três colunas fixas não
pedem o peso e o arrasto nunca é o único caminho.

- **Só atalho (WCAG 2.5.7).** Tudo que o arrasto faz o botão "Mover para…" também faz (teclado e toque). Arrastar chama o mesmo
  `move` do `useRequestMove`, e depois de mover (arrasto ou botão) o toast leva "Desfazer" (`showUndoToast`).
- **Links `draggable={false}`.** O link esticado do cartão e o ↗ levam `draggable={false}`: sem isso o navegador arrasta a URL em
  vez do cartão. O `draggable` fica no `<li>` (o `m.*` do Motion redefine `onDragStart`/`onDragEnd`; por isso o `<li>` é o casco e o
  `<article>` é o cartão). O clique sem arrasto continua abrindo o preview.
- **Ponteiro.** `matchMedia("(pointer: coarse)")` só é lido dentro do `dragstart` (nunca no render: o servidor não sabe o ponteiro e a
  hidratação divergiria); ponteiro grosso cancela o arrasto (`preventDefault`) e o "Mover para…" fica. `cursor-grab` só com
  `pointer-fine:`.
- **Alvo.** Só `preventDefault` no `dragenter` e no `dragover` torna a coluna um alvo, e só a coluna válida o chama
  (`moveTargets(status do cartão)`: as outras duas do Quadro; de Entregue volta a Solicitada ou Em separação; Cancelada não é
  coluna). A inválida mostra o cursor de "proibido" e o `drop` nem dispara. `dropEffect = "move"` e, no cartão,
  `effectAllowed = "move"` e `setData("text/plain", id)` (o Firefox só arrasta com um dado gravado).
- **Realce adiado.** O cartão a .4 e o contorno das colunas entram num `setTimeout(0)` depois do `dragstart`: mexer no DOM dentro do
  `dragstart` pode cancelar o arrasto e o navegador fotografaria o cartão já apagado. A lógica dos handlers usa uma ref (o `dragenter`
  chega antes de qualquer renderização); o estado só serve ao realce.
- **`dragleave` sobe dos filhos.** Só vale se `currentTarget.contains(relatedTarget)` for falso.
- **O cartão some no drop.** O movimento otimista o tira da coluna de origem: o `dragend` pode nunca chegar a um nó removido, então o
  `drop` também limpa o estado.
- **Testes.** O jsdom não tem `DataTransfer` nem `DragEvent`: `fireEvent.dragStart(el, { dataTransfer: { setData, effectAllowed } })`
  com objeto simples; o `dragleave` com `relatedTarget` se monta com `createEvent` e `Object.defineProperty`; `fireEvent` devolve
  `false` quando o handler chamou `preventDefault`. O arrasto de verdade (Chromium, `dragTo`) e o estilo computado do contorno ficam
  no E2E.
```

- [ ] **Step 18: Atualizar o `ui-registry.md`** — entrada nova antes de `### RequestBoard` (Edit com a linha `### RequestBoard` como âncora) e os históricos:

```markdown
### useBoardDrag
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/useBoardDrag.ts`
- **Propósito:** o arrasto do Quadro entre colunas (nativo, só com ponteiro fino): um atalho, nunca o único caminho (o "Mover para…" fica).
- **Como funciona:** `"use client"`; `useBoardDrag(onDrop)` devolve `{ draggingId, overStatus, cardProps(request), columnProps(status), isValidTarget(status) }`. `cardProps` vai no `<li>` do cartão (`draggable`, `onDragStart`, `onDragEnd`; o ponteiro grosso cancela o arrasto, lido só no `dragstart`); `columnProps` vai na `<section>` (`onDragEnter/Over/Leave/Drop` e `data-drop="valid" | "over"`). Coluna válida = `moveTargets(status do cartão)`; soltar na própria coluna não faz nada; o realce entra num `setTimeout(0)`; o `drop` limpa o estado (o cartão some da origem). `onDrop` é o `move` do `useRequestMove`. Ver `library-docs.md §25`.
- **Usa:** `moveTargets`.
- **Histórico:** 2026-12-01 — criado na E (Task 15, SE-E12).
```
```bash
node scripts/visual/registry.mjs RequestBoard historico '2026-12-01 — E (Task 15): liga o `useBoardDrag` (as colunas válidas realçam e aceitam o drop; soltar chama o `move`).'
node scripts/visual/registry.mjs RequestColumn historico '2026-12-01 — E (Task 15): prop `drag?` (`BoardDrag`): a `<section>` vira alvo (`data-drop`, `dropClass` do status) e cada cartão (fora os em voo) ganha o arrasto.'
node scripts/visual/registry.mjs RequestCard historico '2026-12-01 — E (Task 15): props `dragProps` (no `<li>`, com `pointer-fine:cursor-grab` também no link esticado) e `dragging` (cartão a .4, `CARD_DRAG_OPACITY`).'
node scripts/visual/registry.mjs RequestGroupSection historico '2026-12-01 — E (Task 15): prop `sectionProps` (eventos de arrasto e `data-drop`) espalhada na `<section>`.'
node scripts/visual/registry.mjs statusStyle historico '2026-12-01 — E (Task 15): `dropClass` por status (o fundo na cor do status e o contorno de 2px na tinta, só sob `data-drop=over`).'
node scripts/visual/registry.mjs useRequestMove troca '`useRequestMove(groups)` devolve `{ groups, move(request, to) }`.' '`useRequestMove(groups)` devolve `{ groups, move(request, to, options?) }`.'
node scripts/visual/registry.mjs useRequestMove troca '`ok` → `toast.success`;' '`ok` → `showUndoToast` com "Desfazer" (que move de volta ao status anterior; o movimento do desfazer, `options.undo`, e o de uma solicitação fora do Quadro mostram `toast.success`);'
node scripts/visual/registry.mjs useRequestMove historico '2026-12-01 — E (Task 15, SO-D15): o toast de sucesso passa a ter "Desfazer".'
```
Expected: uma linha `ok:` por comando; `bunx vitest run test/uiRegistryDoc.test.ts` · PASS (o `UseBoardDrag` agora consta do catálogo).

- [ ] **Step 19: Rodar tudo o que a tarefa toca, formatar, tipos e lint** — Run:
`bunx biome check --write src/lib/motion.ts src/lib/motion.test.ts src/components/solicitacoes/useBoardDrag.ts src/components/solicitacoes/useBoardDrag.test.tsx src/components/solicitacoes/statusStyle.ts src/components/solicitacoes/statusStyle.test.ts src/components/solicitacoes/useRequestMove.ts src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestCard.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestBoard.tsx src/components/solicitacoes/RequestBoard.test.tsx`;
`bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts src/components/solicitacoes/useBoardDrag.test.tsx src/components/solicitacoes/statusStyle.test.ts src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx test/uiRegistryDoc.test.ts`;
`bun run check-types`; `bun run lint` · Expected: tudo verde.

- [ ] **Step 20: Commit** — grave `.git/sdd/visual-solicitacoes/msg-task-15.txt` com a ferramenta Write:

```
feat(solicitacoes): arrastar entre colunas e Desfazer ao mover

O Quadro aceita arrastar o cartão para outra coluna (drag nativo, só com
ponteiro fino, com o link esticado e o ↗ em draggable=false): só as colunas
de moveTargets realçam e aceitam o drop, soltar na própria coluna não faz
nada e soltar chama o mesmo move do botão. Arrastar é só um atalho: o
"Mover para…" segue como caminho de teclado e toque (WCAG 2.5.7). Depois de
mover (arrasto ou botão) o toast ganha "Desfazer", que move de volta pelo
mesmo caminho e cai no conflito de hoje se o servidor já mudou.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
Run: `git add src/lib/motion.ts src/lib/motion.test.ts src/components/solicitacoes/useBoardDrag.ts src/components/solicitacoes/useBoardDrag.test.tsx src/components/solicitacoes/statusStyle.ts src/components/solicitacoes/statusStyle.test.ts src/components/solicitacoes/useRequestMove.ts src/components/solicitacoes/useRequestMove.test.tsx src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestColumn.tsx src/components/solicitacoes/RequestColumn.test.tsx src/components/solicitacoes/RequestCard.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestBoard.tsx src/components/solicitacoes/RequestBoard.test.tsx .context/library-docs.md .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-15.txt`
· Expected: o `pre-commit` e o `commit-msg` passam.

---

### C2: E2E completo com build, na metade do plano (controlador)

**Depende de:** Task 15

- [ ] Igual ao C1. Atenção ao `e2e/solicitacoes.spec.ts` (o formulário saiu na Task 13: os cenários antigos usam só
      rótulos mantidos; o Quadro novo e o "Mover para"), ao `e2e/hydration.spec.ts` (o `RequestsScope` envolve o
      cabeçalho; o `Segmented` em modo link; nenhum erro #418 e nada de ids `_r_` onde deveria haver `_R_`) e ao
      `e2e/touch-targets.spec.ts` (a Lista a 390 com a busca e as pílulas).

---

### Task 16: Lista (grupo `list`, `RequestListRow`, grupo vazio tracejado)

**Spec:** §6.5, SE-E1, SE-E13, SE-E14, SE-E20, SE-E22 · **Redator:** R8 · **Depende de:** T2, T4, T7, T9, T10, T14 (o registro `LOOK`, o `PRESENTATION`, o `CARD_PENDING` e o `variant` do `LoadMoreButton` nascem na 14)

**Files:**
- Create: `src/components/solicitacoes/RequestListGroup.tsx` (o ramo `list` do `RequestGroupSection`: cabeçalho com `StatusCircle` 30, cartão de linhas, grupo vazio tracejado, "Carregar mais" à esquerda)
- Create: `src/components/solicitacoes/RequestListGroup.test.tsx`
- Create: `src/components/solicitacoes/RequestListRow.test.tsx` (a linha não tinha teste próprio)
- Modify: `src/components/solicitacoes/RequestListRow.tsx` (reescrita: avatar 44, meta nova, ↗ com tooltip, selos `lg`, "Mover para…" de 42, pendente a .55 pelo Motion)
- Modify: `src/components/solicitacoes/RequestGroupSection.tsx` (retorno antecipado para `variant === "list"`)
- Modify: `src/components/solicitacoes/RequestList.tsx` (gap 28 entre grupos, gap 12 dentro do grupo)
- Modify: `src/components/solicitacoes/LoadMoreButton.tsx` (só a entrada `list` do registro `LOOK` que a Task 14 criou: botão e contador na mesma linha, à esquerda; nenhuma prop nova)
- Modify: `src/components/solicitacoes/RequestGroupSection.test.tsx` (sai o `describe` "a pele da lista (não muda até a Task 16)" que a Task 14 deixou; a lista passa a ser provada no `RequestListGroup.test.tsx`)
- Modify: `src/components/solicitacoes/RequestList.test.tsx` (casos novos; nenhum existente muda)
- Modify: `.context/ui-registry.md` (`RequestListRow`, `RequestList`, `RequestGroupSection`, `LoadMoreButton`; entrada nova `RequestListGroup`)
- Test: os cinco `*.test.tsx` acima e `test/uiRegistryDoc.test.ts`

**Interfaces:**
- Consumes: `RequestGroupSection({ variant: "column" | "list", group, moreHref, note, className, renderRow })` (T2);
  `StatusCircle({ status, size?: 24 | 28 | 30, neutral?: "accent" | "card", className? })` (T1 e T9);
  `RequestStatusBadge`/`StaleBadge` com `size?: "md" | "lg"` (T9); `UserAvatar` tamanho 44 (existe);
  `RequestListItem.createdById: string` e `.sectorColor: SectorColor` (T7); `LoadMoreButton({ href, shown, total, variant?: "column" | "list" })` dentro do
  `TransitionScope` (T10 e T14); `avatarUrl(seed)`, `avatarTilt(key)`, `moveLabel`, `nextStep`, `MoveStatusButton`.
- Produces: `RequestListGroup({ headingId: string; group: RequestGroupView; moreHref: string | null; note: string | null;
  className: string; renderRow: (row: RequestCardView) => ReactNode })`; `LoadMoreButton` sem prop nova (a Task 14 já criou o
  `variant: "column" | "list"`; esta tarefa só muda a pele `list`: botão e contador na mesma linha, à esquerda); `RequestListRow` mantém a assinatura `{ request: RequestCardView; showSector: boolean;
  onMove?: (to: BoardStatus) => void }`.

Notas de desenho (valores do protótipo, `medidas.md` §3 e o `<li>` da Lista nas cópias de `proto/`):
grupo com gap 12; cabeçalho `gap-3 px-1`, círculo 30, título Satoshi 900/22 com `-0.02em`, total mono 13, nota mono 12 à
direita; cartão `bg-card` raio 28 padding 6; linha com `mx-3.5`, separador `border-t border-border` (não no primeiro),
`py-4`, `gap-x-4 gap-y-3`; bloco do texto `basis-[340px]`, avatar 44 + gap 14, coluna de texto com gap 6; descrição
Satoshi 700/16,5 (altura de linha 1,3, corte de 2); meta Geist 13,5 com gap 4/12; "Mover para…" 42, padding `0 16 0 12`,
Satoshi 700/14, ícone 15. Na Lista o nome de quem criou **não** destaca (400 muted): o protótipo manda sobre o README.

- [ ] **Step 1: Escrever o teste da linha (arquivo novo)**

Write `src/components/solicitacoes/RequestListRow.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { RequestListItem } from "@/features/requests/types";
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import { requestListItem } from "../../../test/requestCards";
import { RequestListRow } from "./RequestListRow";

vi.mock("next/link", () => ({
  default: ({
    href,
    scroll,
    children,
    ...rest
  }: {
    href: string;
    scroll?: boolean;
    children: ReactNode;
  }) => (
    <a href={href} data-scroll={String(scroll)} {...rest}>
      {children}
    </a>
  ),
}));

// avatarTilt(ROW_ID) = "3.9deg" (a inclinação vem do id da solicitação, nunca do acaso).
const ROW_ID = "33333333-3333-4333-8333-333333333333";
const CREATOR_ID = "11111111-1111-4111-8111-111111111111";

type Row = RequestListItem & { pending: boolean };

function row(overrides: Partial<RequestListItem> = {}, pending = false): Row {
  return {
    ...requestListItem({ id: ROW_ID, createdById: CREATOR_ID, ...overrides }),
    pending,
  };
}

function tree(
  request: Row,
  props: Partial<Parameters<typeof RequestListRow>[0]> = {},
): ReactNode {
  return (
    <MotionTree>
      <TooltipProvider>
        <ul>
          <RequestListRow request={request} showSector={false} {...props} />
        </ul>
      </TooltipProvider>
    </MotionTree>
  );
}

function setup(
  request: Row = row(),
  props: Partial<Parameters<typeof RequestListRow>[0]> = {},
) {
  return { request, ...render(tree(request, props)) };
}

describe("RequestListRow", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("a descrição é um link para o detalhe rápido, sem rolar e sem arrastar a URL", () => {
    setup(row({ description: "Rolos para a doca" }));

    const link = screen.getByRole("link", { name: "Rolos para a doca" });
    expect(link).toHaveAttribute("href", `/solicitacoes/${ROW_ID}`);
    expect(link).toHaveAttribute("data-scroll", "false");
    expect(link).toHaveAttribute("draggable", "false");
    expect(link.className).toContain("after:absolute");
    expect(link.className).toContain("after:inset-0");
  });

  it("o ↗ é um <a> para a página completa, com nome, tooltip e sem arrastar", async () => {
    setup(row({ description: "Rolos para a doca" }));

    const open = screen.getByRole("link", {
      name: "Abrir página completa de Rolos para a doca",
    });
    expect(open).toHaveAttribute("href", `/solicitacoes/${ROW_ID}`);
    expect(open).not.toHaveAttribute("data-scroll");
    expect(open).toHaveAttribute("draggable", "false");
    expect(open.className).toContain("max-md:size-11");

    fireEvent.pointerEnter(open, { pointerType: "mouse" });
    fireEvent.mouseEnter(open);
    fireEvent.pointerMove(open, { pointerType: "mouse" });
    fireEvent.mouseMove(open);
    await waitFor(() =>
      expect(screen.getByText("Abrir página completa")).toBeInTheDocument(),
    );
  });

  it("descrição de 500 caracteres corta em duas linhas e quebra em qualquer ponto", () => {
    setup(row({ description: "x".repeat(500) }));

    const link = screen.getByRole("link", { name: "x".repeat(500) });
    expect(link.className).toContain("line-clamp-2");
    expect(link.className).toContain("break-words");
  });

  it("o avatar é o de quem criou, pela rota de avatares, com a inclinação do id da solicitação", () => {
    setup(row());

    const frame = document.querySelector<HTMLElement>(
      '[data-slot="user-avatar"]',
    );
    const image = frame?.querySelector("img");
    expect(image).toHaveAttribute("src", `/api/avatar/v1/${CREATOR_ID}`);
    expect(image).toHaveAttribute("alt", "");
    expect(frame?.className).toContain("size-[44px]");
    expect(frame?.style.transform).toBe("rotate(3.9deg)");
  });

  it("a meta diz o destino, quem criou e a data em São Paulo, sem destacar o nome", () => {
    setup(row({ destinationName: "Doca 3", createdByName: "Ana Teste" }));

    expect(screen.getByText("Para Doca 3")).toHaveClass("font-medium");
    const created = screen.getByText("Criada por Ana Teste em 20/11/2026");
    expect(created.children).toHaveLength(0);
  });

  it("destino de 80 caracteres quebra dentro da linha, sem estourar", () => {
    const name = "d".repeat(80);
    setup(row({ destinationName: name }));

    expect(screen.getByText(`Para ${name}`).className).toContain("break-words");
  });

  it("o setor só aparece com showSector, e o chip leva o nome inteiro", () => {
    const { rerender } = setup(row({ sectorName: "Setor Teste" }));
    expect(screen.queryByText("Setor Teste")).toBeNull();

    rerender(tree(row({ sectorName: "Setor Teste" }), { showSector: true }));
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });

  it.each(
    SECTOR_COLORS,
  )("com showSector, a bolinha do chip tem a cor do setor (%s)", (color) => {
    setup(row({ sectorName: "Setor Teste", sectorColor: color }), {
      showSector: true,
    });

    expect(screen.getByText("Setor Teste").previousElementSibling).toHaveClass(
      SECTOR_COLOR_BG[color],
    );
  });

  it("itens: 0 some, 1 é singular e 99 é plural", () => {
    const { rerender } = setup(row({ itemCount: 0 }));
    expect(screen.queryByText(/item/)).toBeNull();

    rerender(tree(row({ itemCount: 1 })));
    expect(screen.getByText("1 item")).toBeInTheDocument();

    rerender(tree(row({ itemCount: 99 })));
    expect(screen.getByText("99 itens")).toBeInTheDocument();
  });

  it("comentários: 0 some e, com algum, o número é visual e o texto é para leitor de tela", () => {
    const { rerender } = setup(row({ commentCount: 0 }));
    expect(screen.queryByText(/comentário/)).toBeNull();

    rerender(tree(row({ commentCount: 1 })));
    expect(screen.getByText("1 comentário")).toHaveClass("sr-only");

    rerender(tree(row({ commentCount: 99 })));
    expect(screen.getByText("99 comentários")).toHaveClass("sr-only");
    expect(screen.getByText("99")).toHaveAttribute("aria-hidden", "true");
  });

  it("parada ganha o selo de 26px abaixo da meta; sem parada, nada", () => {
    const { rerender } = setup(row({ stale: true, daysInStatus: 5 }));
    expect(screen.getByText("Parada há 5 dias")).toHaveClass("h-[26px]");

    rerender(tree(row({ stale: false, daysInStatus: 5 })));
    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("Mover para…: só o próximo passo, de 42px (44 no celular), e chama onMove com o destino", async () => {
    const onMove = vi.fn();
    setup(row({ status: "requested" }), { onMove });

    const button = screen.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect(button).toHaveClass("h-[42px]", "max-md:h-11");
    await userEvent.click(button);

    expect(onMove).toHaveBeenCalledExactlyOnceWith("in_transit");
  });

  it.each([
    "delivered",
    "cancelled",
  ] as const)("%s não tem próximo passo: sem botão", (status) => {
    setup(row({ status }), { onMove: vi.fn() });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sem onMove (quem não pode mover) não há botão nenhum", () => {
    setup(row({ status: "requested" }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("com o movimento em voo o botão fica desativado e não dispara", async () => {
    const onMove = vi.fn();
    setup(row({ status: "requested" }, true), { onMove });

    const button = screen.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("no HTML do servidor a linha está opaca e sem marca de pendente (nada anima na carga)", () => {
    const html = renderToString(tree(row()));

    expect(html).toContain("opacity:1");
    expect(html).not.toContain("data-pending");
  });

  it("pendente: a linha vai de 1 a .55 passando por um valor no meio e volta ao terminar", async () => {
    restoreMedia = stubReducedMotion(false);
    const { rerender } = setup(row());
    const item = screen.getByRole("listitem");
    expect(item.style.opacity).toBe("1");
    expect(item).not.toHaveAttribute("data-pending");

    const seen = await recordStyle(item, "opacity", 500, () =>
      rerender(tree(row({}, true))),
    );

    expect(item).toHaveAttribute("data-pending");
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.55");
    expect(
      seen.filter((value) => value !== "1" && value !== "0.55").length,
    ).toBeGreaterThan(0);

    rerender(tree(row()));
    await waitFor(() => expect(item.style.opacity).toBe("1"));
  });

  it("com movimento reduzido a opacidade troca na hora: só o primeiro e o último valor", async () => {
    restoreMedia = stubReducedMotion(true);
    const { rerender } = setup(row());
    const item = screen.getByRole("listitem");

    const seen = await recordStyle(item, "opacity", 300, () =>
      rerender(tree(row({}, true))),
    );

    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.55");
    expect(seen.every((value) => value === "1" || value === "0.55")).toBe(true);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestListRow.test.tsx` · Expected: FAIL (o avatar
  `[data-slot="user-avatar"]` não existe na linha de hoje; `data-pending`, `h-[42px]` e `max-md:size-11` também faltam).

- [ ] **Step 3: Reescrever a linha**

Write `src/components/solicitacoes/RequestListRow.tsx` (arquivo inteiro; `"use client"` porque agora usa o hook de movimento
reduzido e o `m`):

```tsx
"use client";

import { MessageSquare, SquareArrowOutUpRight } from "lucide-react";
import * as m from "motion/react-m";
import Link from "next/link";

import { SectorChip } from "@/components/app-shell/SectorChip";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { buttonVariants } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, saoPauloParts } from "@/features/handovers/saoPaulo";
import { nextStep } from "@/features/requests/status";
import {
  commentCountLabel,
  itemCountLabel,
  requestPreview,
} from "@/features/requests/text";
import type { BoardStatus, RequestCardView } from "@/features/requests/types";
import { requestHref } from "@/features/requests/urls";
import { avatarUrl } from "@/lib/avatarUrl";
import { CARD_PENDING, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { cn } from "@/lib/utils";

import { MoveStatusButton } from "./MoveStatusButton";
import { StaleBadge } from "./StaleBadge";

// A linha com o movimento em voo fica a .55 (README §6): o token CARD_PENDING da Task 14.

// Linha da Lista (padrão no celular, e o caminho de teclado e de toque do mover: arrastar só existe no Quadro).
// O link da descrição estica pela linha (after:absolute, a <li> é `relative`); o ↗ e o botão ficam acima (z-10).
// Os dois links levam `draggable={false}`: nada aqui arrasta a URL. A cor, o foco e o hover do botão são do
// `MoveStatusButton`; a linha só diz a altura (42; 44 no celular).
export function RequestListRow({
  request,
  showSector,
  onMove,
}: {
  request: RequestCardView;
  showSector: boolean;
  onMove?: (to: BoardStatus) => void;
}) {
  const reduce = usePrefersReducedMotion();
  const next = nextStep(request.status);
  return (
    <m.li
      data-slot="request-list-row"
      data-pending={request.pending ? "" : undefined}
      initial={false}
      animate={{ opacity: request.pending ? CARD_PENDING.opacity : 1 }}
      transition={pendingTransition(reduce)}
      className="relative mx-3.5 border-t border-border first:border-t-0"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
        <div className="flex min-w-0 flex-1 basis-[340px] items-start gap-3.5">
          <UserAvatar
            src={avatarUrl(request.createdById)}
            size={44}
            tilt={Number.parseFloat(avatarTilt(request.id))}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <Link
                href={requestHref(request.id)}
                scroll={false}
                draggable={false}
                className="line-clamp-2 min-w-0 flex-1 font-heading text-[16.5px] leading-[1.3] font-bold break-words outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
              >
                {request.description}
              </Link>
              <Tooltip>
                <TooltipTrigger
                  render={(triggerProps) => (
                    <a
                      {...triggerProps}
                      href={requestHref(request.id)}
                      draggable={false}
                      aria-label={`Abrir página completa de ${requestPreview(request.description)}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "icon-sm" }),
                        "relative z-10 -mt-[5px] size-8 shrink-0 text-muted-foreground max-md:-mt-1.5 max-md:size-11",
                      )}
                    >
                      <SquareArrowOutUpRight
                        aria-hidden="true"
                        className="size-[15px]"
                      />
                    </a>
                  )}
                />
                <TooltipContent>Abrir página completa</TooltipContent>
              </Tooltip>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] leading-[normal] text-muted-foreground">
              <span className="min-w-0 font-medium break-words text-foreground">
                Para {request.destinationName}
              </span>
              {showSector && (
                <SectorChip
                  name={request.sectorName}
                  color={request.sectorColor}
                />
              )}
              {request.itemCount > 0 && (
                <span>{itemCountLabel(request.itemCount)}</span>
              )}
              {request.commentCount > 0 && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <MessageSquare
                    className="size-[13px]"
                    aria-hidden="true"
                  />
                  <span aria-hidden="true">{request.commentCount}</span>
                  <span className="sr-only">
                    {commentCountLabel(request.commentCount)}
                  </span>
                </span>
              )}
              <span>
                Criada por {request.createdByName} em{" "}
                {formatDateBR(saoPauloParts(request.createdAt).date)}
              </span>
            </div>
            {request.stale && (
              <div className="pt-0.5">
                <StaleBadge days={request.daysInStatus} size="lg" />
              </div>
            )}
          </div>
        </div>
        {onMove && next !== null && (
          <MoveStatusButton
            to={next}
            disabled={request.pending}
            className="relative z-10 h-[42px] max-w-full shrink-0 gap-2 pr-4 pl-3 font-heading text-[14px] leading-[normal] font-bold max-md:h-11 [&_svg:not([class*='size-'])]:size-[15px]"
            onClick={() => onMove(next)}
          />
        )}
      </div>
    </m.li>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestListRow.test.tsx` · Expected: PASS
  (19 casos). Se o Biome reclamar da ordem das classes no passo de lint, `bun run format` arruma; o conjunto de classes não muda.

- [ ] **Step 5: Escrever os testes do grupo e os casos novos da Lista**

Write `src/components/solicitacoes/RequestListGroup.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { toGroupView } from "@/features/requests/boardMove";
import type { RequestStatus } from "@/features/requests/types";
import { requestGroups, requestListItem } from "../../../test/requestCards";
import { RequestGroupSection } from "./RequestGroupSection";
import { RequestListGroup } from "./RequestListGroup";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));
// O desenho do círculo é da Task 9; aqui só importa o que o grupo pede dele.
vi.mock("./StatusCircle", () => ({
  StatusCircle: (props: {
    status: string;
    size?: number;
    neutral?: string;
  }) => (
    <span
      data-testid="status-circle"
      data-status={props.status}
      data-size={props.size}
      data-neutral={props.neutral}
    />
  ),
}));

function groupOf(rowCount: number, total = rowCount, status: RequestStatus = "requested") {
  const rows = Array.from({ length: rowCount }, () =>
    requestListItem({ status }),
  );
  return toGroupView(requestGroups(rows, { [status]: total }))[status];
}

function setup(
  props: Partial<Parameters<typeof RequestGroupSection>[0]> = {},
  group = groupOf(2),
) {
  const renderRow = vi.fn((row: (typeof group.rows)[number]) => (
    <li key={row.id} data-testid="linha">
      {row.description}
    </li>
  ));
  render(
    <RequestGroupSection
      variant="list"
      group={group}
      moreHref={null}
      note={null}
      className="flex flex-col gap-3"
      renderRow={renderRow}
      {...props}
    />,
  );
  return { renderRow, group };
}

const region = (name = "Solicitada") => screen.getByRole("region", { name });

describe("RequestListGroup (RequestGroupSection variant list)", () => {
  it("é uma região com o nome do status, marcada como variante da Lista", () => {
    setup();

    expect(region()).toHaveAttribute("data-variant", "list");
    expect(
      within(region()).getByRole("heading", { level: 2 }),
    ).toHaveTextContent("Solicitada");
  });

  it("a variante column continua a de antes: sem o desenho da Lista", () => {
    render(
      <RequestGroupSection
        variant="column"
        group={groupOf(1)}
        moreHref={null}
        note={null}
        className="flex flex-col gap-2"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );

    expect(region()).toHaveAttribute("data-variant", "column");
    expect(screen.getByTestId("status-circle")).toHaveAttribute("data-size", "28");
    expect(within(region()).getByRole("list")).not.toHaveClass("rounded-[28px]");
  });

  it("o círculo do status é o de 30 com o neutro em --card", () => {
    setup({}, groupOf(1, 1, "cancelled"));

    const circle = screen.getByTestId("status-circle");
    expect(circle).toHaveAttribute("data-status", "cancelled");
    expect(circle).toHaveAttribute("data-size", "30");
    expect(circle).toHaveAttribute("data-neutral", "card");
  });

  it("o total do servidor é mono com tabular-nums e só leitor de tela ouve `solicitações`", () => {
    setup({}, groupOf(2, 7));

    const total = within(region()).getByText("7");
    expect(total).toHaveClass("font-mono", "tabular-nums");
    expect(within(region()).getByText("solicitações")).toHaveClass("sr-only");
    expect(region().querySelector("header")).toHaveTextContent(
      /^Solicitada7 solicitações$/,
    );
  });

  it("total zero aparece como 0, nunca em branco", () => {
    setup({}, groupOf(0));

    expect(region().querySelector("header")).toHaveTextContent(
      /^Solicitada0 solicitações$/,
    );
  });

  it("a nota vai no cabeçalho, à direita; sem nota o cabeçalho não ganha nada", () => {
    const { rerender } = render(
      <RequestGroupSection
        variant="list"
        group={groupOf(1)}
        moreHref={null}
        note="Últimos 30 dias"
        className="flex flex-col gap-3"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );
    const note = within(region()).getByText("Últimos 30 dias");
    expect(note.closest("header")).not.toBeNull();
    expect(note).toHaveClass("ml-auto", "font-mono");

    rerender(
      <RequestGroupSection
        variant="list"
        group={groupOf(1)}
        moreHref={null}
        note={null}
        className="flex flex-col gap-3"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );
    expect(screen.queryByText("Últimos 30 dias")).toBeNull();
  });

  it("as linhas vão num cartão: uma lista com raio de 28 sobre --card", () => {
    const { renderRow, group } = setup({}, groupOf(3));

    expect(renderRow).toHaveBeenCalledTimes(3);
    expect(renderRow.mock.calls.map(([row]) => row.id)).toEqual(
      group.rows.map((row) => row.id),
    );
    const list = within(region()).getByRole("list");
    expect(list).toHaveClass("bg-card", "rounded-[28px]");
    expect(within(list).getAllByTestId("linha")).toHaveLength(3);
  });

  it("grupo vazio: bloco tracejado com uma frase, sem lista e sem chamar renderRow", () => {
    const { renderRow } = setup({}, groupOf(0));

    const empty = screen.getByText("Nenhuma solicitação.");
    expect(empty).toHaveClass("border-dashed", "rounded-[24px]");
    expect(screen.queryByRole("list")).toBeNull();
    expect(renderRow).not.toHaveBeenCalled();
  });

  it("Carregar mais só com moreHref, à esquerda e com `2 de 45` ao lado", () => {
    setup({ moreHref: null }, groupOf(2, 45));
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("com moreHref o botão e o contador ficam numa linha, à esquerda", () => {
    setup({ moreHref: "/solicitacoes?mais_solicitada=40" }, groupOf(2, 45));

    const button = screen.getByRole("button", { name: "Carregar mais" });
    expect(button.closest("div")).toHaveClass("flex-row");
    expect(screen.getByText("2 de 45")).toBeInTheDocument();
  });

  it("className vai para a <section>", () => {
    setup({ className: "flex flex-col gap-3 classe-do-chamador" });

    expect(region()).toHaveClass("classe-do-chamador");
  });

  it("duas seções no mesmo documento não repetem o id do título", () => {
    render(
      <>
        <RequestGroupSection
          variant="list"
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="a"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
        <RequestGroupSection
          variant="list"
          group={groupOf(1)}
          moreHref={null}
          note={null}
          className="b"
          renderRow={(row) => <li key={row.id}>{row.description}</li>}
        />
      </>,
    );

    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings[0]?.id).not.toBe("");
    expect(headings[0]?.id).not.toBe(headings[1]?.id);
    expect(screen.getAllByRole("region", { name: "Solicitada" })).toHaveLength(
      2,
    );
  });

  it("usado direto, o headingId que vem de fora nomeia a região", () => {
    render(
      <RequestListGroup
        headingId="titulo-fixo"
        group={groupOf(1)}
        moreHref={null}
        note={null}
        className="flex flex-col gap-3"
        renderRow={(row) => <li key={row.id}>{row.description}</li>}
      />,
    );

    expect(region()).toHaveAttribute("aria-labelledby", "titulo-fixo");
    expect(screen.getByRole("heading", { level: 2 })).toHaveAttribute(
      "id",
      "titulo-fixo",
    );
  });
});
```

Edit `src/components/solicitacoes/RequestList.test.tsx`. Primeiro o import (depois da linha do tipo `RequestStatus`):

```tsx
// old_string
import type { RequestStatus } from "@/features/requests/types";
// new_string
import type { RequestStatus } from "@/features/requests/types";
import { SECTOR_COLORS } from "@/features/sectors/colors";
```

Depois, no fim do arquivo, troque o último caso (o "as quatro seções são da variante list" que a Task 2 acrescentou no fim do `describe`) e o fecho do `describe`:

```tsx
// old_string
      expect(group(name)).toHaveAttribute("data-variant", "list");
    }
  });
});
// new_string
      expect(group(name)).toHaveAttribute("data-variant", "list");
    }
  });

  it("a linha traz o avatar de quem criou, pela rota de avatares", () => {
    const creator = "55555555-5555-4555-8555-555555555555";
    setup(requestGroups([requestListItem({ createdById: creator })]));

    const image = document.querySelector('[data-slot="user-avatar"] img');
    expect(image).toHaveAttribute("src", `/api/avatar/v1/${creator}`);
  });

  it("cada grupo é um cartão de linhas e o vazio é um bloco tracejado", () => {
    setup(requestGroups([requestListItem()]));

    expect(within(group("Solicitada")).getByRole("list")).toHaveClass(
      "rounded-[28px]",
      "bg-card",
    );
    expect(
      within(group("Cancelada")).getByText("Nenhuma solicitação."),
    ).toHaveClass("border-dashed");
  });

  it("Todos os setores: cinco setores, cada chip com o seu nome e a sua cor", () => {
    const rows = SECTOR_COLORS.map((color, index) =>
      requestListItem({
        description: `Linha ${index}`,
        sectorName: `Setor ${index}`,
        sectorColor: color,
      }),
    );
    setup(requestGroups(rows), { showSector: true });

    for (const [index] of SECTOR_COLORS.entries()) {
      expect(screen.getByText(`Setor ${index}`)).toBeInTheDocument();
    }
  });

  it("Carregar mais fica à esquerda, ao lado do `2 de 30`", () => {
    setup(
      requestGroups([requestListItem(), requestListItem()], { requested: 30 }),
      {
        moreHrefs: {
          ...NO_MORE,
          requested: "/solicitacoes?mais_solicitada=40",
        },
      },
    );

    const more = within(group("Solicitada")).getByRole("button", {
      name: "Carregar mais",
    });
    expect(more.closest("div")).toHaveClass("flex-row");
    expect(within(group("Solicitada")).getByText("2 de 30")).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestListGroup.test.tsx src/components/solicitacoes/RequestList.test.tsx`
  · Expected: FAIL com `Failed to resolve import "./RequestListGroup"` no primeiro arquivo e, no segundo, `Unable to find an element` do
  `[data-slot="user-avatar"] img`/`rounded-[28px]`.

- [ ] **Step 7: Implementar o grupo, a pele `list` do "Carregar mais" e a fiação**

(a) `LoadMoreButton.tsx`: nenhuma prop nova. A Task 14 deixou o registro `LOOK` com as entradas `list` (a de hoje) e `column`; só a entrada
`list` muda (o wrapper vira linha, à esquerda). Edit com este `old_string` (existe uma vez):

```tsx
// old_string
  list: {
    wrapper: "flex flex-col items-center gap-1",
// new_string
  list: {
    wrapper: "flex flex-row items-center gap-3.5 px-1",
```

e, no comentário acima do registro, troque "`list` é a de hoje (a Task 16 a refaz)" por "`list` é a da Lista (botão de contorno e contador na mesma linha, à esquerda)".

(b) Write `src/components/solicitacoes/RequestListGroup.tsx`:

```tsx
import type { ReactNode } from "react";

import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type {
  RequestCardView,
  RequestGroupView,
} from "@/features/requests/types";

import { LoadMoreButton } from "./LoadMoreButton";
import { StatusCircle } from "./StatusCircle";

// O ramo `list` do RequestGroupSection (README §6): cabeçalho com o círculo de 30, o nome (Satoshi 900/22), o total
// em mono e a nota à direita; as linhas num cartão de raio 28; o grupo vazio num bloco tracejado; "Carregar mais"
// à esquerda. O id do título vem de fora (useId do RequestGroupSection): sem `visao` o Quadro e a Lista estão os dois
// no DOM. Sem hooks e sem "use client": roda dentro do componente de cliente que o chama.
export function RequestListGroup({
  headingId,
  group,
  moreHref,
  note,
  className,
  renderRow,
}: {
  headingId: string;
  group: RequestGroupView;
  moreHref: string | null;
  note: string | null;
  className: string;
  renderRow: (row: RequestCardView) => ReactNode;
}) {
  return (
    <section
      aria-labelledby={headingId}
      data-variant="list"
      className={className}
    >
      <header className="flex items-center gap-3 px-1">
        <StatusCircle status={group.status} size={30} neutral="card" />
        <h2
          id={headingId}
          className="min-w-0 font-heading text-[22px] leading-[normal] font-black tracking-[-0.02em]"
        >
          {REQUEST_STATUS_LABEL[group.status]}
        </h2>
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground tabular-nums">
          {group.total}
          <span className="sr-only"> solicitações</span>
        </span>
        {note && (
          <span className="ml-auto font-mono text-xs leading-[normal] font-medium whitespace-nowrap text-muted-foreground">
            {note}
          </span>
        )}
      </header>
      {group.rows.length === 0 ? (
        <p className="rounded-[24px] border-[1.5px] border-dashed border-border px-5 py-[18px] text-sm leading-[normal] text-muted-foreground">
          Nenhuma solicitação.
        </p>
      ) : (
        <ul className="flex flex-col rounded-[28px] bg-card p-1.5">
          {group.rows.map((row) => renderRow(row))}
        </ul>
      )}
      {moreHref && (
        <LoadMoreButton
          href={moreHref}
          shown={group.rows.length}
          total={group.total}
          variant="list"
        />
      )}
    </section>
  );
}
```

(c) `RequestGroupSection.tsx` (o arquivo que a Task 14 criou e a Task 15 estendeu com `sectionProps`): o retorno antecipado e a saída da pele `list`
do registro `PRESENTATION` (ela ficaria sem uso). Três Edits:

```tsx
// 1) old_string
import { LoadMoreButton } from "./LoadMoreButton";
// new_string
import { LoadMoreButton } from "./LoadMoreButton";
import { RequestListGroup } from "./RequestListGroup";
```

```tsx
// 2) old_string
  list: {
    header: "flex items-center justify-between gap-2",
    title: "flex items-center gap-2 text-base font-medium",
    circle: { size: 24, neutral: "accent" },
    total: "text-sm text-muted-foreground tabular-nums",
    note: "text-xs text-muted-foreground",
    empty: "text-sm text-muted-foreground",
  },
} as const;
// new_string
} as const;
```

(no comentário do registro, troque "`list` é a de hoje e a Task 16 a refaz (círculo 30, título 22)" por "a Lista tem o `RequestListGroup`".)

```tsx
// 3) old_string
  const headingId = useId();
  const look = PRESENTATION[variant];
// new_string
  const headingId = useId();
  if (variant === "list") {
    return (
      <RequestListGroup
        headingId={headingId}
        group={group}
        moreHref={moreHref}
        note={note}
        className={className}
        renderRow={renderRow}
      />
    );
  }
  const look = PRESENTATION.column;
```

Depois do primeiro `if`, o TypeScript estreita `variant` para `"column"`; o `data-variant={variant}` e o `LoadMoreButton variant={variant}` da coluna continuam como estão.

(c2) `RequestGroupSection.test.tsx`: apague o `describe("RequestGroupSection: a pele da lista (não muda até a Task 16)", …)` inteiro que a Task 14 deixou
no fim do arquivo (os dois casos conferem o círculo de 24, o `text-sm` e o botão sem o desenho novo; o desenho novo da Lista é provado
pelo `RequestListGroup.test.tsx`). O `describe.each(["column", "list"])` dos casos comuns continua verde com a Lista: região, contagem,
`renderRow`, nota (`text-xs`), "Carregar mais" e id do título valem para as duas.

(d) `RequestList.tsx`: a Task 2 já passa `variant="list"`; mudam só as duas folgas. Em `ListGroup`:

```tsx
    <RequestGroupSection
      variant="list"
      group={group}
      moreHref={moreHref}
      note={note}
      className="flex flex-col gap-3"
      renderRow={(row) => (
        <RequestListRow
          key={row.id}
          request={row}
          showSector={showSector}
          onMove={(to) => onMove(row, to)}
        />
      )}
    />
```

e em `RequestList`, a raiz do `return`:

```tsx
    <div className="flex flex-col gap-7">
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestListRow.test.tsx src/components/solicitacoes/RequestListGroup.test.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/LoadMoreButton.test.tsx`
  · Expected: PASS (o `describe` da pele antiga da Lista saiu do `RequestGroupSection.test.tsx`; os casos comuns e os do `LoadMoreButton.test.tsx` seguem verdes: o teste de `LoadMoreButton` da Task 14 que confere a pele `list` só olha `border-input` e `text-xs`).

- [ ] **Step 9: Conferir quem mais importa o que mudou** — Run: `grep -rl "RequestListRow\|RequestList\b\|RequestGroupSection\|LoadMoreButton" src test e2e`
  · Expected: `RequestsScreen.tsx`/`RequestsScreen.test.tsx` (a Lista dentro do corpo), `RequestColumn.tsx`, `RequestBoard.tsx` e os testes do Quadro; rode
  `bunx vitest run src/components/solicitacoes/RequestsScreen.test.tsx src/components/solicitacoes/RequestBoard.test.tsx src/components/solicitacoes/RequestColumn.test.tsx`
  · Expected: PASS. Se um caso do `RequestsScreen.test.tsx` que renderiza a Lista quebrar por texto ou papel (por exemplo, o total do grupo), a causa é
  o cabeçalho novo: corrija a consulta do teste (por papel e por nome), nunca a classe.

- [ ] **Step 10: Registrar no `ui-registry.md` (mesmo commit)**

Com o Edit, na entrada `### RequestListRow`:

```markdown
// old_string
- **Propósito:** a linha da Lista: o conteúdo do cartão em linha, com o mesmo próximo passo (no celular é onde se avança).
- **Usa:** `RequestHeadline`, `RequestMeta`, `MoveStatusButton`, `StaleBadge`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11).

### RequestTable
// new_string
- **Propósito:** a linha da Lista: avatar de quem criou, descrição, meta e o próximo passo; no celular é onde se avança (arrastar só existe no Quadro).
- **Como funciona:** `"use client"`; `m.li` `relative` com `data-slot="request-list-row"`; avatar `UserAvatar` 44 (`avatarUrl(createdById)`, inclinação `avatarTilt(id)`); descrição Satoshi 700/16,5 em link esticado (`after:absolute after:inset-0`, `draggable={false}`, corte de 2 linhas) e o ↗ (32; 44 no celular) com tooltip; meta 13,5 (Para {destino} em 500, `SectorChip` só com `showSector`, itens, comentários, "Criada por {nome} em {data}" sem destaque no nome); `StaleBadge size="lg"`; `MoveStatusButton` de 42 (44 no celular). Pendente: a linha vai a .55 pelo `pendingTransition` (Motion, `initial={false}`; com movimento reduzido troca na hora).
- **Usa:** `UserAvatar`, `SectorChip`, `StaleBadge`, `MoveStatusButton`, `Tooltip`, `buttonVariants`, `avatarUrl`, `avatarTilt`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 11). 2026-12-01 — Solicitações refeita (Task 16): reescrita no desenho do handoff #4 (avatar, meta nova, selos `lg`, mover de 42, pendente pelo Motion); ganhou `RequestListRow.test.tsx`.

### RequestListGroup
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/solicitacoes/RequestListGroup.tsx` (client-safe: sem `"use client"` próprio)
- **Propósito:** o ramo `variant="list"` do `RequestGroupSection`: o grupo de um status na Lista.
- **Como funciona:** `<section data-variant="list" aria-labelledby>`; cabeçalho `gap-3 px-1` com `StatusCircle size={30} neutral="card"`, `<h2>` Satoshi 900/22 (`-0.02em`), total mono 13 com " solicitações" só para leitor de tela e a nota mono 12 à direita; as linhas num `<ul>` `bg-card` de raio 28 com padding 6; grupo vazio num `<p>` tracejado (raio 24, borda de 1,5); `LoadMoreButton variant="list"` (botão e contador na mesma linha, à esquerda). O `headingId` vem do `useId` do `RequestGroupSection`.
- **Usa:** `StatusCircle`, `LoadMoreButton`, `REQUEST_STATUS_LABEL`.
- **Histórico:** 2026-12-01 — criado na Solicitações refeita (Task 16).

### RequestTable
```

(A frase "### RequestTable" no fim do `old_string` e do `new_string` só ancora o trecho; o cabeçalho continua o mesmo.)

Na entrada `### RequestList`, troque a linha do `Como funciona` e acrescente ao `Histórico` (leia a entrada antes: a Task 2 pode ter acrescentado uma frase a ele):

```markdown
// old_string
cada grupo com `className="flex flex-col gap-2"` e uma `RequestListRow` por linha
// new_string
cada grupo com `variant="list"`, `className="flex flex-col gap-3"` e uma `RequestListRow` por linha; 28 de folga entre os grupos
```

e ao fim da linha `- **Histórico:**` de `RequestList`, `RequestGroupSection` e `LoadMoreButton` (um Edit em cada, no fim do parágrafo que lá estiver):
- `RequestList`: ` 2026-12-01 — Solicitações refeita (Task 16): grupos com 28 de folga e o grupo em cartão (RequestListGroup).`
- `RequestGroupSection`: ` 2026-12-01 — Solicitações refeita (Task 16): \`variant="list"\` devolve o \`RequestListGroup\` e a pele \`list\` do registro \`PRESENTATION\` sai; a coluna não muda.`
- `LoadMoreButton`: ` 2026-12-01 — Solicitações refeita (Task 16): a pele \`list\` põe o botão e o contador na mesma linha, à esquerda.`

- [ ] **Step 11: Portão da tarefa** — Run, nesta ordem:
  `bun run check-types` · `bun run lint` (se acusar ordem de classes ou formato, `bun run format` e rode o lint de novo) ·
  `bunx vitest run test/uiRegistryDoc.test.ts src/app/rawColors.test.ts src/app/motionUsage.test.ts src/app/mutedBackground.test.ts src/components/solicitacoes` ·
  Expected: tudo verde (os guardas provam: nenhuma cor crua, nenhum número de movimento fora de `src/lib/motion.ts`, o `RequestListGroup` no catálogo).
  Registre no relatório da tarefa: peças já medidas que esta tarefa tocou: nenhuma (`UserAvatar` 44, `SectorChip`, `Badge` lg usados como estão).

- [ ] **Step 12: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacoes/msg-task-16.txt`:

```
feat(solicitacoes): Lista com grupo em cartão, avatar na linha e vazio tracejado

O grupo da Lista vira um cartão de raio 28 com o círculo de status de 30, o
total em mono e a nota à direita; a linha traz o avatar de quem criou (rota de
avatares, inclinação estável), o ↗ com tooltip, os selos de 26 e o "Mover
para…" de 42 (44 no celular). O grupo vazio ganha o bloco tracejado e o
"Carregar mais" fica à esquerda, ao lado do contador. A linha com o movimento
em voo vai a .55 pelo Motion, com o ramo de movimento reduzido.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestListGroup.tsx src/components/solicitacoes/RequestListGroup.test.tsx src/components/solicitacoes/RequestListRow.tsx src/components/solicitacoes/RequestListRow.test.tsx src/components/solicitacoes/RequestGroupSection.tsx src/components/solicitacoes/RequestGroupSection.test.tsx src/components/solicitacoes/RequestList.tsx src/components/solicitacoes/RequestList.test.tsx src/components/solicitacoes/LoadMoreButton.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-16.txt`

> **Nota da montagem:** depois desta tarefa, `RequestHeadline` e `RequestMeta` (`RequestCard.tsx`) podem ficar sem uso. Rode `grep -rn "RequestHeadline\|RequestMeta" src --include=*.tsx | grep -v test`: se só sobrar a própria definição, apague as duas funções e os testes que só as cobrem, no mesmo commit (código morto não fica).

---

### Task 17: Tabela (grade com papéis de tabela, 20 por página, numerada)

**Spec:** §6.6, SE-E15, SE-E16, SE-E17, SE-E22 · **Redator:** R8 · **Depende de:** T4, T7, T9, T10

**Files:**
- Modify: `src/components/solicitacoes/RequestTable.tsx` (reescrita: grade de `div` com `role="table"`, `rowgroup`, `row`, `columnheader`, `cell`; avatar 26; bolinha do setor; selos `lg`; paginação numerada)
- Modify: `src/components/solicitacoes/RequestTable.test.tsx` (reescrita por papel e por comportamento)
- Modify: `src/components/solicitacoes/RequestsScreen.test.tsx` (a Tabela passa a 20 por página e numerada; avatar na célula de quem criou)
- Modify: `.context/ui-registry.md` (`RequestTable`)
- Test: `RequestTable.test.tsx`, `RequestsScreen.test.tsx`, `test/uiRegistryDoc.test.ts`

**Interfaces:**
- Consumes: `RequestListItem.createdById`, `.sectorColor` (T7); `Page<RequestListItem>` com `pageSize` 20 (T7); `OPERATION_PAGE_SIZE`
  (`src/features/admin/pagination.ts`); `Pagination variant="numbered" total pageSize` e a ilha `PaginationControls`, que já usa
  `useScopedTransition` (a página entra na transição do `RequestsScope`, T10); `UserAvatar` 26 (T4); `RequestStatusBadge size="lg"`
  e `StaleBadge size="lg"` (T9); `SECTOR_COLOR_BG`; `avatarUrl`, `avatarTilt`.
- Produces: `RequestTable({ page: Page<RequestListItem>; showSector: boolean; pageParams: Record<string, string> })` (props iguais).
  O elemento com `role="table"` e `aria-label="Solicitações"` é o contêiner que rola na horizontal (`data-slot="request-table"`).

Notas de desenho (README §7, `medidas.md` §4 e o markup da Tabela nas cópias de `proto/`): contêiner `bg-card` raio 28 que
corta; dentro, o `role="table"` com `overflow-x-auto`; largura mínima 980 (1080 com Setor); grade de 16 de folga; cabeçalho
mono 11 maiúsculo (`0.06em`) com `px-5 py-3`; linhas `mx-1.5`, `min-h-16`, raio 18, `px-3.5 py-2.5`, Geist 14, hover
`--accent`, separador `inset 0 1px 0` na cor da borda a partir da segunda; descrição Satoshi 700/15 (altura 1,3, corte
de 2); Itens 600; Criada em e Dias no status mono 13 em 500; Setor com bolinha de 7; Quem criou com avatar 26.
Colunas: com Setor `minmax(220px,2.4fr) 100px minmax(150px,1.3fr) 48px 128px 100px minmax(190px,1.5fr) 92px`; sem Setor
`minmax(240px,2.6fr) minmax(160px,1.3fr) 48px 128px 100px minmax(190px,1.5fr) 92px`.

- [ ] **Step 1: Reescrever o teste da Tabela**

Write `src/components/solicitacoes/RequestTable.test.tsx` (arquivo inteiro; os casos antigos que valem foram por papel e por
comportamento: a legenda `sr-only` virou o `aria-label`, o contêiner `[data-slot='table-container']` virou o `role="table"` que rola,
e a paginação compacta virou a numerada):

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OPERATION_PAGE_SIZE, type Page } from "@/features/admin/pagination";
import type { RequestListItem } from "@/features/requests/types";
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { requestListItem } from "../../../test/requestCards";
import { RequestTable } from "./RequestTable";

// A paginação numerada é uma ilha de cliente: usa o roteador para trocar de página.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

// avatarTilt(ROW_ID) = "3.9deg".
const ROW_ID = "33333333-3333-4333-8333-333333333333";
const CREATOR_ID = "11111111-1111-4111-8111-111111111111";

function item(overrides: Partial<RequestListItem> = {}): RequestListItem {
  return requestListItem({ createdById: CREATOR_ID, ...overrides });
}

function page(
  rows: RequestListItem[],
  overrides: Partial<Page<RequestListItem>> = {},
): Page<RequestListItem> {
  return {
    rows,
    total: rows.length,
    page: 1,
    pageCount: 1,
    pageSize: OPERATION_PAGE_SIZE,
    ...overrides,
  };
}

function setup(
  data: Page<RequestListItem>,
  props: Partial<Parameters<typeof RequestTable>[0]> = {},
) {
  render(
    <RequestTable page={data} showSector={false} pageParams={{}} {...props} />,
  );
}

const HEADERS = [
  "Descrição",
  "Destino",
  "Itens",
  "Quem criou",
  "Criada em",
  "Status",
  "Dias no status",
];

describe("RequestTable", () => {
  it("é uma tabela por papel, com nome, dois grupos de linhas e as colunas da spec", () => {
    setup(page([item()]));

    const table = screen.getByRole("table", { name: "Solicitações" });
    expect(within(table).getAllByRole("rowgroup")).toHaveLength(2);
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(HEADERS);
  });

  it("admin em Todos os setores ganha a coluna Setor depois da descrição", () => {
    setup(page([item({ sectorName: "Setor Teste" })]), { showSector: true });

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([HEADERS[0], "Setor", ...HEADERS.slice(1)]);
    expect(
      screen.getByRole("cell", { name: "Setor Teste" }),
    ).toBeInTheDocument();
  });

  it.each(
    SECTOR_COLORS,
  )("a célula do setor leva a bolinha de 7px na cor %s", (color) => {
    setup(page([item({ sectorName: "Setor Teste", sectorColor: color })]), {
      showSector: true,
    });

    const dot = screen.getByRole("cell", { name: "Setor Teste" })
      .firstElementChild;
    expect(dot).toHaveClass(SECTOR_COLOR_BG[color], "size-[7px]");
    expect(dot).toHaveAttribute("aria-hidden", "true");
  });

  it("cinco setores na mesma página: cada linha com o nome e a cor do seu setor", () => {
    const rows = SECTOR_COLORS.map((color, index) =>
      item({
        description: `Linha ${index}`,
        sectorName: `Setor ${index}`,
        sectorColor: color,
      }),
    );
    setup(page(rows), { showSector: true });

    for (const [index, color] of SECTOR_COLORS.entries()) {
      const line = screen.getByRole("row", { name: new RegExp(`Linha ${index}`) });
      const cell = within(line).getByRole("cell", { name: `Setor ${index}` });
      expect(cell.firstElementChild).toHaveClass(SECTOR_COLOR_BG[color]);
    }
  });

  it("a linha mostra descrição (link), destino, quem criou, data, status e dias", () => {
    const row = item({
      description: "Rolos para a doca",
      destinationName: "Doca 3",
      createdByName: "Ana Teste",
      status: "in_transit",
      itemCount: 2,
      daysInStatus: 4,
    });
    setup(page([row]));

    const line = screen.getByRole("row", { name: /Rolos para a doca/ });
    const link = within(line).getByRole("link", { name: "Rolos para a doca" });
    expect(link).toHaveAttribute("href", `/solicitacoes/${row.id}`);
    expect(link).toHaveAttribute("draggable", "false");
    expect(within(line).getByText("Doca 3")).toBeInTheDocument();
    expect(within(line).getByText("Ana Teste")).toBeInTheDocument();
    expect(within(line).getByText("20/11/2026")).toBeInTheDocument();
    expect(
      within(line).getByText("Em separação / Trânsito"),
    ).toBeInTheDocument();
    expect(within(line).getByText("2")).toBeInTheDocument();
    expect(within(line).getByText("4")).toBeInTheDocument();
  });

  it("a linha inteira abre o preview: o link da descrição estica pela linha, e no celular tem 44px", () => {
    setup(page([item({ description: "Rolos para a doca" })]));

    const line = screen.getByRole("row", { name: /Rolos para a doca/ });
    const link = within(line).getByRole("link", { name: "Rolos para a doca" });
    expect(line).toHaveClass("relative", "rounded-[18px]", "hover:bg-accent");
    expect(link.className).toContain("after:absolute");
    expect(link.className).toContain("after:inset-0");
    expect(link.className).toContain("max-md:min-h-11");
  });

  it("o corte de linhas da descrição fica no elemento que contém o texto", () => {
    const row = item({ description: "x".repeat(500) });
    setup(page([row]));

    const link = screen.getByRole("link", { name: "x".repeat(500) });
    const text = within(link).getByText("x".repeat(500));
    expect(text).toHaveClass("line-clamp-2");
    expect(link).not.toHaveClass("line-clamp-2");
  });

  it("quem criou: avatar de 26 pela rota de avatares, com a inclinação do id, e o nome", () => {
    setup(page([item({ id: ROW_ID, createdByName: "Ana Teste" })]));

    const line = screen.getByRole("row", { name: /Solicitação de teste/ });
    const cell = within(line).getAllByRole("cell")[3];
    const frame = cell?.querySelector<HTMLElement>('[data-slot="user-avatar"]');
    expect(frame?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${CREATOR_ID}`,
    );
    expect(frame?.className).toContain("26px");
    expect(frame?.style.transform).toBe("rotate(3.9deg)");
    expect(cell).toHaveTextContent("Ana Teste");
  });

  it("nome longo de quem criou é cortado com reticências, sem empurrar a grade", () => {
    const name = "n".repeat(120);
    setup(page([item({ createdByName: name })]));

    expect(screen.getByText(name)).toHaveClass("truncate");
  });

  it("Itens, Criada em e Dias no status ficam à direita com tabular-nums", () => {
    setup(
      page([item({ description: "Linha única", itemCount: 0, daysInStatus: 0 })]),
    );

    for (const name of ["Itens", "Criada em", "Dias no status"]) {
      expect(screen.getByRole("columnheader", { name }).className).toContain(
        "text-right",
      );
    }
    const line = screen.getByRole("row", { name: /Linha única/ });
    const cells = within(line).getAllByRole("cell");
    for (const index of [2, 4, 6]) {
      expect(cells[index]?.className).toContain("text-right");
      expect(cells[index]?.className).toContain("tabular-nums");
    }
  });

  it("com a coluna Setor os números continuam alinhados à direita (uma célula a mais)", () => {
    setup(
      page([item({ description: "Linha única", itemCount: 3, daysInStatus: 8 })]),
      { showSector: true },
    );

    const line = screen.getByRole("row", { name: /Linha única/ });
    const cells = within(line).getAllByRole("cell");
    expect(cells).toHaveLength(8);
    for (const index of [3, 5, 7]) {
      expect(cells[index]?.className).toContain("text-right");
      expect(cells[index]?.className).toContain("tabular-nums");
    }
  });

  it("zero itens e zero dias aparecem como 0, nunca em branco", () => {
    setup(
      page([item({ description: "Linha zerada", itemCount: 0, daysInStatus: 0 })]),
    );

    const line = screen.getByRole("row", { name: /Linha zerada/ });
    const cells = within(line).getAllByRole("cell");
    expect(cells[2]).toHaveTextContent("0");
    expect(cells[6]).toHaveTextContent("0");
  });

  it("o status e a parada usam o selo de 26px, na mesma célula", () => {
    setup(
      page([item({ status: "in_transit", stale: true, daysInStatus: 5 })]),
    );

    const line = screen.getByRole("row", { name: /Solicitação de teste/ });
    const cell = within(line).getAllByRole("cell")[5];
    expect(within(cell as HTMLElement).getByText("Em separação / Trânsito")).toHaveClass(
      "h-[26px]",
    );
    expect(within(cell as HTMLElement).getByText("Parada há 5 dias")).toHaveClass(
      "h-[26px]",
    );
  });

  it("sem parada não há selo de parada", () => {
    setup(page([item({ stale: false, daysInStatus: 9 })]));

    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("destino digitado ('Outro') aparece com o rótulo de outro destino", () => {
    setup(
      page([item({ destinationName: "Galpão Anexo", destinationIsOther: true })]),
    );

    expect(
      screen.getByText("Galpão Anexo (outro destino)"),
    ).toBeInTheDocument();
  });

  it("a tabela rola na horizontal sozinha, com largura mínima de 980 (1080 com Setor)", () => {
    const { unmount } = render(
      <RequestTable page={page([item()])} showSector={false} pageParams={{}} />,
    );
    const table = screen.getByRole("table", { name: "Solicitações" });
    expect(table).toHaveAttribute("data-slot", "request-table");
    expect(table).toHaveClass("overflow-x-auto");
    expect(table.firstElementChild).toHaveClass("min-w-[980px]");
    unmount();

    render(
      <RequestTable page={page([item()])} showSector pageParams={{}} />,
    );
    expect(
      screen.getByRole("table", { name: "Solicitações" }).firstElementChild,
    ).toHaveClass("min-w-[1080px]");
  });

  it("o separador entre linhas é um inset de 1px na cor da borda, a partir da segunda", () => {
    setup(
      page([
        item({ description: "Primeira" }),
        item({ description: "Segunda" }),
      ]),
    );

    expect(
      screen.getByRole("row", { name: /Primeira/ }).className,
    ).not.toContain("shadow-[inset_0_1px_0_var(--border)]");
    expect(screen.getByRole("row", { name: /Segunda/ }).className).toContain(
      "shadow-[inset_0_1px_0_var(--border)]",
    );
  });

  it("uma página cheia (20 linhas) são 20 linhas mais o cabeçalho", () => {
    const rows = Array.from({ length: OPERATION_PAGE_SIZE }, (_, index) =>
      item({ description: `Linha ${index}` }),
    );
    setup(page(rows, { total: 45, pageCount: 3 }));

    expect(screen.getAllByRole("row")).toHaveLength(OPERATION_PAGE_SIZE + 1);
  });

  it("uma página só não tem paginação", () => {
    setup(page([item()]));

    expect(screen.queryByRole("navigation", { name: "Paginação" })).toBeNull();
  });

  it("a paginação é numerada, diz o intervalo e preserva os filtros", () => {
    setup(page([item()], { total: 120, pageCount: 6, page: 1 }), {
      pageParams: { visao: "tabela", busca: "rolos" },
    });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(within(nav).getByText("Mostrando 1–20 de 120")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&busca=rolos&pagina=2",
    );
    expect(within(nav).getByRole("link", { name: "Página 6" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&busca=rolos&pagina=6",
    );
    expect(within(nav).getByRole("link", { name: "Página 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("no meio: o intervalo muda e voltar à página 1 tira o parâmetro", () => {
    setup(page([item()], { total: 120, pageCount: 6, page: 2 }), {
      pageParams: { visao: "tabela" },
    });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(within(nav).getByText("Mostrando 21–40 de 120")).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela",
    );
  });

  it("na última página o intervalo fecha no total e 'Próxima' não é link", () => {
    setup(page([item()], { total: 41, pageCount: 3, page: 3 }), {
      pageParams: { visao: "tabela" },
    });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(within(nav).getByText("Mostrando 41–41 de 41")).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Próxima" })).toBeNull();
    expect(within(nav).getByRole("button", { name: "Próxima" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("sem linhas só mostra o cabeçalho", () => {
    setup(page([], { total: 0 }));

    expect(screen.getAllByRole("row")).toHaveLength(1);
    expect(screen.queryByRole("navigation", { name: "Paginação" })).toBeNull();
  });
});
```

- [ ] **Step 2: Atualizar o teste da tela (a Tabela com 20 por página, numerada)**

Em `src/components/solicitacoes/RequestsScreen.test.tsx`, três edições:

```tsx
// 1) import
// old_string
import { CHOICE_LIST_LIMIT } from "@/features/admin/pagination";
// new_string
import {
  CHOICE_LIST_LIMIT,
  OPERATION_PAGE_SIZE,
} from "@/features/admin/pagination";
```

```tsx
// 2) o primeiro caso da Tabela ganha o avatar de quem criou (a linha existe uma vez no arquivo)
// old_string
    expect(cells[3]).toHaveTextContent("Ana Teste");
// new_string
    expect(cells[3]).toHaveTextContent("Ana Teste");
    expect(cells[3]?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${ana.id}`,
    );
```

```tsx
// 3) o caso da Tabela que a Task 7 deixou (45 linhas, 20 por página, paginação compacta) vira o da numerada
// old_string
  it("a Tabela não aplica a janela de 30 dias e pagina de 20 em 20", async () => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 45; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Antiga ${String(index).padStart(2, "0")}`,
        status: "delivered",
        createdAt: new Date(NOW.getTime() - (60 + index) * DAY),
        statusChangedAt: new Date(NOW.getTime() - (50 + index) * DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    expect(screen.getByText("45 solicitações")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(21);
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&pagina=2",
    );
    cleanup();

    await renderScreen({ visao: "tabela", pagina: "3" });
    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
  });
// new_string
  it("a Tabela não aplica a janela de 30 dias e pagina de 20 em 20, numerada", async () => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 45; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Antiga ${String(index).padStart(2, "0")}`,
        status: "delivered",
        createdAt: new Date(NOW.getTime() - (60 + index) * DAY),
        statusChangedAt: new Date(NOW.getTime() - (50 + index) * DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    expect(screen.getByText("45 solicitações")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(OPERATION_PAGE_SIZE + 1);
    expect(screen.getByText("Mostrando 1–20 de 45")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Próxima" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&pagina=2",
    );
    expect(screen.getByRole("link", { name: "Página 3" })).toHaveAttribute(
      "href",
      "/solicitacoes?visao=tabela&pagina=3",
    );
  });

  it.each([
    ["3", "última página"],
    ["99", "página além do fim (cai na última)"],
  ])("a Tabela na página %s (%s) mostra as 5 últimas, com o intervalo fechando no total", async (pagina) => {
    const { sector, ana } = await seed();
    for (let index = 0; index < 45; index += 1) {
      await insertRequest(db, {
        sectorId: sector.id,
        createdBy: ana.id,
        description: `Antiga ${String(index).padStart(2, "0")}`,
        status: "delivered",
        createdAt: new Date(NOW.getTime() - (60 + index) * DAY),
        statusChangedAt: new Date(NOW.getTime() - (50 + index) * DAY),
      });
    }
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela", pagina });

    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(screen.getByText("Mostrando 41–45 de 45")).toBeInTheDocument();
    expect(screen.getByText("Antiga 44")).toBeInTheDocument();
    expect(screen.queryByText("Antiga 00")).toBeNull();
    expect(screen.queryByRole("link", { name: "Próxima" })).toBeNull();
  });
```

Os casos "vazio na Tabela tem texto próprio" e o subtítulo `45 solicitações` não mudam.

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx`
  · Expected: FAIL (`Unable to find an element` do avatar em `[data-slot="user-avatar"]`, de `Mostrando 1–20 de 45`, de `size-[7px]`; e o `getAllByRole("row")`
  com 21 linhas, mas sem o texto numerado "Mostrando", porque a tabela de hoje tem a paginação compacta).

- [ ] **Step 4: Implementar a grade**

Write `src/components/solicitacoes/RequestTable.tsx` (arquivo inteiro):

```tsx
import Link from "next/link";

import { Pagination } from "@/components/admin/Pagination";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { OPERATION_PAGE_SIZE, type Page } from "@/features/admin/pagination";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, saoPauloParts } from "@/features/handovers/saoPaulo";
import { destinationLabel } from "@/features/requests/text";
import type { RequestListItem } from "@/features/requests/types";
import { REQUESTS_PATH, requestHref } from "@/features/requests/urls";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { avatarUrl } from "@/lib/avatarUrl";
import { cn } from "@/lib/utils";

import { RequestStatusBadge } from "./RequestStatusBadge";
import { StaleBadge } from "./StaleBadge";

// As colunas do protótipo, escritas por extenso (o Tailwind só gera o que encontra como texto no código).
// Com Setor: Descrição, Setor, Destino, Itens, Quem criou, Criada em, Status, Dias no status.
const COLUMNS_WITH_SECTOR =
  "grid-cols-[minmax(220px,2.4fr)_100px_minmax(150px,1.3fr)_48px_128px_100px_minmax(190px,1.5fr)_92px]";
const COLUMNS_PLAIN =
  "grid-cols-[minmax(240px,2.6fr)_minmax(160px,1.3fr)_48px_128px_100px_minmax(190px,1.5fr)_92px]";

const HEAD_CLASS =
  "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function Head({ children, right }: { children: string; right?: boolean }) {
  return (
    <span role="columnheader" className={cn(HEAD_CLASS, right && "text-right")}>
      {children}
    </span>
  );
}

// Tabela: lista plana paginada (a Tabela é o arquivo, sem a janela de 30 dias), 20 por página e numerada.
// É uma grade de <div> com os papéis de tabela (SE-E15): `border-radius` não funciona em <tr>, e o raio 18 da
// linha e o 28 do contêiner são do desenho. O elemento `role="table"` rola na horizontal sozinho: a página nunca rola.
// A linha inteira abre o preview pelo link esticado da descrição (`after:absolute`, a linha é `relative`), que é
// também o alvo de toque (44px no celular). Sem JavaScript: Server Component; só a paginação traz uma ilha.
export function RequestTable({
  page,
  showSector,
  pageParams,
}: {
  page: Page<RequestListItem>;
  showSector: boolean;
  pageParams: Record<string, string>;
}) {
  const columns = showSector ? COLUMNS_WITH_SECTOR : COLUMNS_PLAIN;
  return (
    <div>
      <div className="overflow-hidden rounded-[28px] bg-card">
        <div
          role="table"
          aria-label="Solicitações"
          data-slot="request-table"
          className="overflow-x-auto overflow-y-hidden overscroll-x-contain"
        >
          <div
            className={cn(
              "py-1.5",
              showSector ? "min-w-[1080px]" : "min-w-[980px]",
            )}
          >
            <div role="rowgroup">
              <div
                role="row"
                className={cn(
                  "grid items-center gap-x-4 px-5 py-3",
                  columns,
                )}
              >
                <Head>Descrição</Head>
                {showSector && <Head>Setor</Head>}
                <Head>Destino</Head>
                <Head right>Itens</Head>
                <Head>Quem criou</Head>
                <Head right>Criada em</Head>
                <Head>Status</Head>
                <Head right>Dias no status</Head>
              </div>
            </div>
            <div role="rowgroup">
              {page.rows.map((row, index) => (
                <div
                  key={row.id}
                  role="row"
                  className={cn(
                    "relative mx-1.5 grid min-h-16 items-center gap-x-4 rounded-[18px] px-3.5 py-2.5 text-sm leading-[normal] transition-colors hover:bg-accent motion-reduce:transition-none",
                    columns,
                    index > 0 && "shadow-[inset_0_1px_0_var(--border)]",
                  )}
                >
                  <div role="cell" className="min-w-0">
                    <Link
                      href={requestHref(row.id)}
                      scroll={false}
                      draggable={false}
                      className="inline-flex min-h-9 max-w-full items-center font-heading text-[15px] leading-[1.3] font-bold outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-3 focus-visible:after:ring-ring/50 max-md:min-h-11"
                    >
                      <span className="line-clamp-2 break-words">
                        {row.description}
                      </span>
                    </Link>
                  </div>
                  {showSector && (
                    <div role="cell" className="flex min-w-0 items-center gap-[7px]">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-[7px] flex-none rounded-full",
                          SECTOR_COLOR_BG[row.sectorColor],
                        )}
                      />
                      <span className="min-w-0 truncate">{row.sectorName}</span>
                    </div>
                  )}
                  <div role="cell" className="min-w-0 leading-[1.35] break-words">
                    {destinationLabel(
                      row.destinationName,
                      row.destinationIsOther,
                    )}
                  </div>
                  <div
                    role="cell"
                    className="text-right font-semibold tabular-nums"
                  >
                    {row.itemCount}
                  </div>
                  <div role="cell" className="flex min-w-0 items-center gap-2">
                    <UserAvatar
                      src={avatarUrl(row.createdById)}
                      size={26}
                      tilt={Number.parseFloat(avatarTilt(row.id))}
                    />
                    <span className="min-w-0 truncate">{row.createdByName}</span>
                  </div>
                  <div
                    role="cell"
                    className="text-right font-mono text-[13px] leading-[normal] font-medium tabular-nums"
                  >
                    {formatDateBR(saoPauloParts(row.createdAt).date)}
                  </div>
                  <div role="cell" className="flex flex-wrap gap-1">
                    <RequestStatusBadge status={row.status} size="lg" />
                    {row.stale && (
                      <StaleBadge days={row.daysInStatus} size="lg" />
                    )}
                  </div>
                  <div
                    role="cell"
                    className="text-right font-mono text-[13px] leading-[normal] font-medium tabular-nums"
                  >
                    {row.daysInStatus}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Pagination
        page={page.page}
        pageCount={page.pageCount}
        pathname={REQUESTS_PATH}
        params={pageParams}
        variant="numbered"
        total={page.total}
        pageSize={OPERATION_PAGE_SIZE}
      />
    </div>
  );
}
```

- [ ] **Step 5: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx`
  · Expected: PASS (RequestTable: 26 casos com os `it.each`; RequestsScreen: o caso dos 20 por página e os dois da última página e da página além do fim).
  Se o `RequestsScreen.test.tsx` acusar outro caso que lia a Tabela por `<table>` ou pela paginação compacta ("Página 1 de 2"), reescreva a consulta por
  papel (`row`, `cell`, `navigation` "Paginação"), nunca apague o caso.

- [ ] **Step 6: Conferir quem mais importa o que mudou** — Run: `grep -rl "RequestTable\|requestTable\|Página 1 de\|data-slot='table-container'" src test e2e`
  · Expected: só `RequestsScreen.tsx` (a fiação não muda: as props são as mesmas), os dois testes acima e `src/components/admin/Pagination.tsx` (comentário).
  Nenhum E2E de hoje lê a tabela (o `e2e/dashboard.spec.ts:175` só confere a URL `?visao=tabela&entrega=7`, que não muda); a Task 20 cobre a Tabela no navegador.
  Rode também `bunx vitest run src/features/dashboard/requests.parity.test.ts src/features/requests/lists.test.ts` · Expected: PASS (já ajustados pela Task 7).

- [ ] **Step 7: Registrar no `ui-registry.md` (mesmo commit)**

Com o Edit, na entrada `### RequestTable` (as três linhas ficam juntas na entrada de hoje; o `Histórico` termina em "`inline-flex`."):

```markdown
// old_string
- **Propósito:** a Tabela: lista plana paginada (50 por página), sem a janela de 30 dias.
- **Como funciona:** server-safe; `TableCaption` "Solicitações" só para leitor de tela; colunas Descrição (link com `scroll={false}`) · Setor (admin em Todos os setores) · Destino · Itens · Quem criou · Criada em · Status (selo, mais o de parada) · Dias no status; as numéricas à direita com `tabular-nums`; o contêiner do primitivo rola na horizontal. Paginação que preserva os filtros.
- **Usa:** `Table`, `Pagination`, `RequestStatusBadge`, `StaleBadge`.
// new_string
- **Propósito:** a Tabela: lista plana paginada (20 por página, numerada), sem a janela de 30 dias.
- **Como funciona:** server-safe; uma grade de `div` com os papéis de tabela (`role="table"` com o nome "Solicitações" e `data-slot="request-table"`, `rowgroup`, `row`, `columnheader`, `cell`) num contêiner `bg-card` de raio 28; o `role="table"` rola na horizontal (largura mínima 980, 1080 com Setor); cabeçalho mono 11 maiúsculo; linhas de 64 (`min-h-16`), raio 18, hover `--accent`, separador `inset 0 1px 0` na cor da borda; colunas Descrição (link esticado pela linha, `draggable={false}`, 44px no celular) · Setor (admin em Todos os setores, com a bolinha de 7 `SECTOR_COLOR_BG`) · Destino · Itens · Quem criou (`UserAvatar` 26 pela rota de avatares) · Criada em · Status (`RequestStatusBadge size="lg"` mais o de parada) · Dias no status; as numéricas à direita com `tabular-nums`. `Pagination variant="numbered"` com `total` e `OPERATION_PAGE_SIZE`, que preserva os filtros.
- **Usa:** `Pagination`, `UserAvatar`, `RequestStatusBadge`, `StaleBadge`, `SECTOR_COLOR_BG`, `avatarUrl`, `avatarTilt`.
```

e ao fim do `Histórico` de `RequestTable`, com o Edit:

```markdown
// old_string
fica num `span` dentro do Link `inline-flex`.
// new_string
fica num `span` dentro do Link `inline-flex`. 2026-12-01 — Solicitações refeita (Task 17): vira grade de `div` com papéis de tabela (o `Table` do shadcn sai daqui; o primitivo segue nos cadastros do admin), 20 por página e paginação numerada, avatar 26, bolinha do setor e selos `lg`.
```

- [ ] **Step 8: Portão da tarefa** — Run, nesta ordem:
  `bun run check-types` · `bun run lint` (se acusar a ordem das classes ou o formato, `bun run format` e rode o lint de novo) ·
  `bunx vitest run test/uiRegistryDoc.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/admin/Pagination.test.tsx`
  · Expected: tudo verde. Registre no relatório da tarefa: a `Pagination numbered` (peça já verificada no pixel, de Passagens) foi usada sem mudar uma linha; a tela dona (Passagens) não precisa rodar de novo por causa desta tarefa.

- [ ] **Step 9: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacoes/msg-task-17.txt`:

```
feat(solicitacoes): Tabela em grade com papéis de tabela, 20 por página e numerada

A Tabela vira uma grade de div (role="table", rowgroup, row, columnheader e
cell) num cartão de raio 28 que rola na horizontal sozinho; as linhas têm raio
18, hover e separador, e a descrição estica o link pela linha inteira. Setor
ganha a bolinha da cor, Quem criou o avatar de 26 pela rota de avatares, e o
status e a parada usam o selo de 26. A paginação passa à numerada de Passagens,
com 20 linhas por página.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestTable.tsx src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-17.txt`

---

### Task 18: Vazios da tela em `EmptyCard` e o esqueleto

**Spec:** §6.7, SE-E2, SE-E19 · **Redator:** R9 · **Depende de:** T10, T12, T13, T14

**Files:**
- Modify: `src/components/app-shell/EmptyCard.tsx` (prop `copy?: "default" | "relaxed"`: o texto de Solicitações, 560 no máximo e descrição em 1,5; o padrão de Passagens não muda)
- Modify: `src/components/solicitacoes/RequestsScreen.tsx` (os quatro `EmptyState` viram `EmptyCard`; com filtros a ação é o `ClearRequestFiltersButton variant="pill"`; saem os imports de `EmptyState` e `clearFiltersHref`)
- Modify: `src/app/(app)/solicitacoes/page.tsx` (o `PageSkeleton` no layout novo)
- Modify: `.context/ui-registry.md` (`EmptyCard` e `RequestsScreen`, pelo `node scripts/visual/registry.mjs`)
- Modify (teste): `src/components/app-shell/EmptyCard.test.tsx` (os casos de `copy`)
- Modify (teste): `src/components/solicitacoes/RequestsScreen.test.tsx` (os dois casos que conferiam o `href` do link "Limpar filtros" viram botão)
- Create (teste): `src/components/solicitacoes/RequestsScreen.empty.test.tsx` (os quatro vazios, o botão do escopo, setor e limite de busca; arquivo próprio, no molde de `HandoverFields.empty.test.tsx`)
- Create (teste): `src/app/(app)/solicitacoes/page.test.tsx` (o esqueleto, no molde de `src/app/(app)/passagens/page.test.tsx`)

**Interfaces:**
- Consumes: `ClearRequestFiltersButton(props: { variant: "text" | "pill" })` e `RequestsScope`, `RequestsPendingArea` de `./RequestsScope` (T10); o `Shell` com `PageHero action` (T12; o `Header` de hoje sai); a barra e o sheet (T13) que ficam no `RequestsScreen` ao lado dos vazios; `avatarUrl(seed: string): string` (`@/lib/avatarUrl`, pronto); `EMPTY_CARD_ACTION_CLASS` e `EmptyCard` (`@/components/app-shell/EmptyCard`, prontos).
- Produces: `EmptyCard` ganha `copy?: "default" | "relaxed"` (padrão `"default"`; só vale no cartão de avatar 84, o `tone="sector"` e o avatar 64 o ignoram). Os `data-slot` do esqueleto, que a T20 pode medir: `skeleton-title`, `skeleton-new-request`, `skeleton-actions`, `skeleton-description`, `skeleton-search-row`, `skeleton-search`, `skeleton-filters`, `skeleton-view-row`, `skeleton-view`, `skeleton-view-note`, `skeleton-board`, `skeleton-column`.

Valores do protótipo (`medidas.md` §1 e §6): vazio = cartão `--card` raio 32, padding 32 (22 no celular), gap 16, avatar 84 inclinado -5°, título Satoshi 900 28/30,8, `-0.02em`; texto Geist 15/22,5 em coluna de 560 no máximo, gap 6 entre título e texto; botão "Limpar filtros" de 48 com padding 0 20 (`EMPTY_CARD_ACTION_CLASS`). Hero: padding superior 28 (12 no celular), gap 14; título 68,4; "Nova solicitação" 188×48 (pílula) e dois círculos de 48 no celular; busca 300×44 (100%×48 no celular); pílula "Filtros" 94×44; seletor de visão 390×48 (largura total no celular); a 32 do subtítulo (24 no celular) até a busca, 16 até a visão, 20 até as colunas; colunas de raio 30.

Testes existentes que mudam (`grep -rln "EmptyState" src/components/solicitacoes "src/app/(app)/solicitacoes"` hoje só acha o `RequestsScreen.tsx`):
- `RequestsScreen.test.tsx`, `it("vazio com filtro: texto de filtro e link para limpar")` e `it("vazio com os filtros novos: texto de filtro e link para limpar que mantém a visão")`: conferiam `getAllByRole("link", { name: "Limpar filtros" })` com `href`. Passam a conferir o botão do cartão (não é link). O clique e o `replace` ficam no arquivo novo `RequestsScreen.empty.test.tsx`, que tem o `replace` mockado e hoistado.
- Os outros casos de vazio do `RequestsScreen.test.tsx` (`"operador de setor inativo vê o estado vazio e nada mais"`, `"admin sem setor ativo vê o caminho para Setores"`, `"vazio sem filtro: texto novo, com o convite para criar"`, `"vazio na Tabela tem texto próprio"`) seguem verdes sem mudar asserção (`getByText` acha o `h2`/`p` do `EmptyCard`; o link "Ir para Setores" continua um `<a>`).
- E2E `e2e/solicitacoes.spec.ts:219-222` espera o `h2` do vazio: o `EmptyCard` tem `h2`. Nenhum E2E usa o "Limpar filtros" de Solicitações (a T20 acrescenta).

- [ ] **Step 1: Escrever os testes do `copy` do `EmptyCard` (falham)**

Acrescente no fim do `describe("EmptyCard", …)` de `src/components/app-shell/EmptyCard.test.tsx` (antes do `});` que o fecha; o arquivo já importa `render`, `screen`, `EmptyCard` e tem a constante `SRC`):

```tsx
  it('copy="relaxed": a coluna de texto tem 560 no máximo e a descrição, leading 1,5 e text-pretty (o vazio de Solicitações)', () => {
    const { container } = render(
      <EmptyCard
        title="Vazio."
        description="Explica."
        avatarSrc={SRC}
        copy="relaxed"
      />,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.parentElement).toHaveClass(
      "flex",
      "flex-col",
      "gap-1.5",
      "max-w-[560px]",
    );
    const description = screen.getByText("Explica.");
    expect(description).toHaveClass(
      "text-[15px]",
      "leading-[1.5]",
      "text-pretty",
      "text-muted-foreground",
    );
    expect(description).not.toHaveClass("leading-[normal]");
    // O cartão e o título são os de hoje: só o texto muda.
    expect(container.firstElementChild).toHaveClass(
      "gap-4",
      "rounded-[32px]",
      "bg-card",
      "p-8",
      "max-md:p-5.5",
    );
    expect(heading).toHaveClass("text-[28px]", "leading-[1.1]");
    expect(
      container.querySelector('[data-slot="user-avatar"]'),
    ).toHaveClass("size-[84px]");
  });

  it('sem copy, ou com copy="default", o cartão de hoje não muda (sem 560, descrição em leading normal)', () => {
    for (const props of [{}, { copy: "default" as const }]) {
      const { unmount } = render(
        <EmptyCard
          title="Vazio."
          description="Explica."
          avatarSrc={SRC}
          {...props}
        />,
      );
      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading.parentElement).not.toHaveClass("max-w-[560px]");
      expect(screen.getByText("Explica.")).toHaveClass("leading-[normal]");
      expect(screen.getByText("Explica.")).not.toHaveClass("text-pretty");
      unmount();
    }
  });

  it('copy="relaxed" é ignorado no tom sector e no avatar de 64 (cada um tem a sua medida)', () => {
    const { rerender } = render(
      <EmptyCard
        title="Vazio."
        description="Explica."
        avatarSrc={SRC}
        tone="sector"
        color="lilac"
        copy="relaxed"
      />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "text-[32px]",
      "leading-[1.05]",
    );
    expect(screen.getByRole("heading", { level: 2 }).parentElement).not.toHaveClass(
      "max-w-[560px]",
    );
    rerender(
      <EmptyCard
        title="Vazio."
        description="Explica."
        avatarSrc={SRC}
        avatarSize={64}
        copy="relaxed"
      />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass(
      "text-[26px]",
    );
    expect(screen.getByText("Explica.")).toHaveClass(
      "max-w-[520px]",
      "leading-[1.5]",
    );
  });
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/app-shell/EmptyCard.test.tsx` · Expected: FAIL nos dois primeiros casos novos ("expected … to have class max-w-[560px]" e "leading-[1.5]"); o terceiro e o "sem copy" já passam (o `copy` ainda é ignorado), o que prova que o padrão não muda.

- [ ] **Step 3: Implementar o `copy` no `EmptyCard`**

Em `src/components/app-shell/EmptyCard.tsx` são quatro edições.

(a) Acrescente o desenho `relaxed` ao `LAYOUT`, entre `card` e `compact`:

```tsx
  card: {
    outer: "gap-4 p-8 max-md:p-5.5",
    text: "gap-1.5",
    title: "text-[28px] leading-[1.1]",
    description: "leading-[normal]",
  },
  // O vazio de Solicitações (README §9, medido no protótipo): o mesmo cartão, com a coluna de texto de
  // 560 no máximo e a descrição em 1,5 (22,5px), não em `normal`.
  relaxed: {
    outer: "gap-4 p-8 max-md:p-5.5",
    text: "max-w-[560px] gap-1.5",
    title: "text-[28px] leading-[1.1]",
    description: "leading-[1.5] text-pretty",
  },
  compact: {
```

(b) O tipo das props:

```tsx
type EmptyCardProps = {
  title: string;
  description?: string;
  avatarSrc: string;
  avatarSize?: UserAvatarSize;
  /**
   * `relaxed` é o texto do vazio de Solicitações (coluna de 560, descrição em 1,5). Só vale no cartão de
   * avatar 84: o `tone="sector"` e o avatar de 64 têm a medida deles e o ignoram.
   */
  copy?: "default" | "relaxed";
  action?: ReactNode;
} & ({ tone?: "card"; color?: never } | { tone: "sector"; color: SectorColor });
```

(c) A leitura das props:

```tsx
  const {
    title,
    description,
    avatarSrc,
    avatarSize = 84,
    copy = "default",
    action,
  } = props;
```

(d) A escolha do desenho:

```tsx
  const layout =
    sectorColor !== null
      ? LAYOUT.sector
      : avatarSize === 64
        ? LAYOUT.compact
        : copy === "relaxed"
          ? LAYOUT.relaxed
          : LAYOUT.card;
```

E acrescente uma linha ao JSDoc do componente: ``` * `copy="relaxed"` (só no cartão de avatar 84) é o texto do vazio de Solicitações: coluna de 560 no máximo e descrição em leading 1,5. ```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/app-shell/EmptyCard.test.tsx` · Expected: PASS (os 19 casos antigos e os 3 novos).

- [ ] **Step 5: Escrever o teste do esqueleto (falha)**

Crie `src/app/(app)/solicitacoes/page.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import RequestsPage, * as pageModule from "./page";

// O conteúdo real é async (sessão e banco); aqui nunca resolve, então o Suspense mantém o esqueleto.
vi.mock("@/components/solicitacoes/RequestsScreen", () => ({
  RequestsScreen: () => {
    throw new Promise(() => {});
  },
}));

function renderPage() {
  return render(<RequestsPage searchParams={Promise.resolve({})} />);
}

const slot = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-slot="${name}"]`);
const slots = (root: ParentNode, name: string) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`));

describe("/solicitacoes (esqueleto)", () => {
  it("a raiz é a coluna da tela, sem gap, e o hero tem o pt-7 (pt-3 no celular) e o gap de 14 da tela real", () => {
    const { container } = renderPage();
    const root = container.firstElementChild;
    expect(root).toHaveClass("flex", "flex-col");
    expect(root?.className).not.toMatch(/\bgap-/);
    expect(container.querySelector("section")).toHaveClass(
      "flex",
      "flex-col",
      "gap-3.5",
      "pt-7",
      "max-md:pt-3",
    );
  });

  it("o título tem a altura do h1 nos três cortes (68, 57 e 42), na mesma linha da ação, e a descrição vem logo abaixo", () => {
    const { container } = renderPage();
    const title = slot(container, "skeleton-title");
    expect(title).toHaveClass(
      "h-[68px]",
      "md:@max-[899px]/main:h-[57px]",
      "max-md:h-[42px]",
      "rounded-2xl",
    );
    expect(slot(container, "skeleton-new-request")?.parentElement).toBe(
      title?.parentElement,
    );
    expect(slot(container, "skeleton-actions")?.parentElement).toBe(
      title?.parentElement,
    );
    const description = slot(container, "skeleton-description");
    expect(description).toHaveClass("h-[26px]");
    expect(title?.closest("section")).toContainElement(description);
  });

  it('"Nova solicitação" é uma pílula de 188×48 só do desktop; no celular são dois círculos de 48 (filtros e nova)', () => {
    const { container } = renderPage();
    expect(slot(container, "skeleton-new-request")).toHaveClass(
      "h-12",
      "w-[188px]",
      "rounded-full",
      "max-md:hidden",
    );
    const actions = slot(container, "skeleton-actions");
    expect(actions).toHaveClass("md:hidden", "gap-2");
    const circles = slots(actions as HTMLElement, "skeleton");
    expect(circles).toHaveLength(2);
    for (const circle of circles) {
      expect(circle).toHaveClass("size-12", "rounded-full");
    }
  });

  it("não desenha o seletor de setor (o fallback não sabe o papel) nem o botão de voltar", () => {
    const { container } = renderPage();
    expect(slot(container, "skeleton-picker")).toBeNull();
    expect(container.querySelector("a, button")).toBeNull();
  });

  it("a busca é 300×44 (100%×48 no celular), com a pílula Filtros de 94×44 só no desktop, a 32 da descrição (24 no celular)", () => {
    const { container } = renderPage();
    const row = slot(container, "skeleton-search-row");
    expect(row).toHaveClass(
      "mt-8",
      "max-md:mt-6",
      "flex",
      "flex-wrap",
      "items-center",
      "gap-2.5",
    );
    expect(slot(container, "skeleton-search")).toHaveClass(
      "h-11",
      "w-[300px]",
      "rounded-full",
      "max-md:h-12",
      "max-md:w-full",
    );
    expect(slot(container, "skeleton-filters")).toHaveClass(
      "h-11",
      "w-[94px]",
      "rounded-full",
      "max-md:hidden",
    );
  });

  it("o seletor de visão é 390×48 (largura total no celular), a 16 da busca, com a nota à direita só no desktop", () => {
    const { container } = renderPage();
    const row = slot(container, "skeleton-view-row");
    expect(row).toHaveClass(
      "mt-4",
      "flex",
      "items-center",
      "justify-between",
    );
    expect(slot(container, "skeleton-view")).toHaveClass(
      "h-12",
      "w-[390px]",
      "max-w-full",
      "rounded-full",
      "max-md:w-full",
    );
    expect(slot(container, "skeleton-view-note")).toHaveClass(
      "h-[17px]",
      "max-md:hidden",
    );
    expect(row).toContainElement(slot(container, "skeleton-view"));
    expect(row).toContainElement(slot(container, "skeleton-view-note"));
  });

  it("o quadro tem três colunas de raio 30, a 20 da visão; no celular só a primeira aparece, em uma coluna", () => {
    const { container } = renderPage();
    const board = slot(container, "skeleton-board");
    expect(board).toHaveClass(
      "mt-5",
      "grid",
      "grid-cols-3",
      "gap-3.5",
      "max-md:grid-cols-1",
    );
    const columns = slots(board as HTMLElement, "skeleton-column");
    expect(columns).toHaveLength(3);
    for (const column of columns) {
      expect(column).toHaveClass("h-64", "rounded-[30px]");
    }
    expect(columns[0]).not.toHaveClass("max-md:hidden");
    expect(columns[1]).toHaveClass("max-md:hidden");
    expect(columns[2]).toHaveClass("max-md:hidden");
  });

  it("exporta só o componente e o título 'Solicitações'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Solicitações" });
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run "src/app/(app)/solicitacoes/page.test.tsx"` · Expected: FAIL ("expected … to have class pt-7": o esqueleto de hoje tem `gap-6`, `h-8` e blocos `h-32`/`h-64`; nenhum `data-slot`).

- [ ] **Step 7: Implementar o esqueleto**

Em `src/app/(app)/solicitacoes/page.tsx` troque o `PageSkeleton` inteiro (o resto do arquivo não muda: `metadata`, o `Suspense` e a importação do `Skeleton` ficam):

```tsx
// A mesma grade da tela real (RequestsScreen), para o título não pular quando a tela chega: coluna sem `gap`,
// hero com pt-7 (12 no celular) e gap de 14, e a margem de cada bloco no lugar das mesmas classes (busca
// a 32 do subtítulo, 24 no celular; visão a 16 da busca; colunas a 20 da visão). Sem o seletor de setor
// (PF-E6): o fallback do Suspense não sabe o papel, e o operador, que mais usa a tela, nunca o vê; o admin
// o vê entrar. A altura do título segue o h1 (72, 60 com área útil abaixo de 900 e 44 no celular, vezes
// 0,95). "Nova solicitação" é a pílula de 188×48 do desktop e, no celular, os dois círculos de 48 (filtros
// e nova); a pílula "Filtros" é só do desktop. Mobile: só a primeira coluna (a tela abre na Lista).
function PageSkeleton() {
  return (
    <div className="flex flex-col">
      <section className="flex flex-col gap-3.5 pt-7 max-md:pt-3">
        <div className="flex items-center justify-between gap-3">
          <Skeleton
            data-slot="skeleton-title"
            className="h-[68px] w-72 max-w-full rounded-2xl md:@max-[899px]/main:h-[57px] max-md:h-[42px] max-md:w-52"
          />
          <Skeleton
            data-slot="skeleton-new-request"
            className="h-12 w-[188px] flex-none rounded-full max-md:hidden"
          />
          <div
            data-slot="skeleton-actions"
            className="flex flex-none gap-2 md:hidden"
          >
            <Skeleton className="size-12 rounded-full" />
            <Skeleton className="size-12 rounded-full" />
          </div>
        </div>
        <Skeleton
          data-slot="skeleton-description"
          className="h-[26px] w-full max-w-lg max-md:h-[52px]"
        />
      </section>
      <div
        data-slot="skeleton-search-row"
        className="mt-8 flex flex-wrap items-center gap-2.5 max-md:mt-6"
      >
        <Skeleton
          data-slot="skeleton-search"
          className="h-11 w-[300px] rounded-full max-md:h-12 max-md:w-full"
        />
        <Skeleton
          data-slot="skeleton-filters"
          className="h-11 w-[94px] rounded-full max-md:hidden"
        />
      </div>
      <div
        data-slot="skeleton-view-row"
        className="mt-4 flex items-center justify-between gap-3"
      >
        <Skeleton
          data-slot="skeleton-view"
          className="h-12 w-[390px] max-w-full rounded-full max-md:w-full"
        />
        <Skeleton
          data-slot="skeleton-view-note"
          className="h-[17px] w-72 max-md:hidden"
        />
      </div>
      <div
        data-slot="skeleton-board"
        className="mt-5 grid grid-cols-3 gap-3.5 max-md:grid-cols-1"
      >
        <Skeleton
          data-slot="skeleton-column"
          className="h-64 rounded-[30px]"
        />
        <Skeleton
          data-slot="skeleton-column"
          className="h-64 rounded-[30px] max-md:hidden"
        />
        <Skeleton
          data-slot="skeleton-column"
          className="h-64 rounded-[30px] max-md:hidden"
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run "src/app/(app)/solicitacoes/page.test.tsx"` · Expected: PASS (8 casos).

- [ ] **Step 9: Escrever o teste dos vazios da tela (falha)**

Crie `src/components/solicitacoes/RequestsScreen.empty.test.tsx`:

```tsx
import type { PGlite } from "@electric-sql/pglite";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/db";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  insertRequest,
  insertSector,
  insertUser,
} from "../../../test/fixtures";
import { RequestsScreen } from "./RequestsScreen";

// Os vazios da tela (spec §6.7): o `EmptyCard` com a arte `vazio-lilac`, nos quatro casos, e o "Limpar
// filtros" do vazio como botão do escopo (replace). Arquivo próprio: o `replace` é hoistado aqui.

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  readRememberedSector: vi.fn(),
  replace: vi.fn(),
  client: undefined as PGlite | undefined,
}));

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/features/handovers/sectorCookie", () => ({
  readRememberedSector: mocks.readRememberedSector,
}));
vi.mock("@/db", async () => {
  const { createTestDb } = await import("../../../test/db");
  const { client, db } = await createTestDb();
  mocks.client = client;
  return { db };
});
vi.mock("@/app/(app)/actions", () => ({ chooseSectorAction: vi.fn() }));
vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  createRequestAction: vi.fn(),
  moveRequestAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: mocks.replace,
  }),
  unstable_rethrow: () => {},
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// 23/11/2026 14:30 em São Paulo. Só o Date é falso: o PGlite continua real.
const NOW = spDate("2026-11-23", "14:30");
const AVATAR = "/api/avatar/v1/vazio-lilac";

async function renderScreen(search: Record<string, string> = {}) {
  render(await RequestsScreen({ searchParams: Promise.resolve(search) }));
}

async function seed() {
  const sector = await insertSector(db, "Setor Teste");
  const other = await insertSector(db, "Setor Outro");
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: sector.id,
    name: "Ana Teste",
  });
  return { sector, other, ana };
}

function operator(sectorId: string, userId: string) {
  mocks.requireUser.mockResolvedValue(
    authzOf({ role: "operator", sectorId, userId, name: "Ana Teste" }),
  );
}

function admin() {
  mocks.requireUser.mockResolvedValue(
    authzOf({ role: "admin", userId: "admin-1", name: "Admin Teste" }),
  );
}

function emptyCard(): HTMLElement {
  const card = document.querySelector<HTMLElement>(
    '[data-slot="empty-card"]',
  );
  if (!card) throw new Error("o cartão do vazio não está na tela");
  return card;
}

describe("RequestsScreen: os vazios em EmptyCard", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    mocks.replace.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sem filtro: cartão do EmptyCard com h2, arte vazio-lilac, texto de 560 em leading 1,5 e sem ação", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "quadro" });

    const card = emptyCard();
    expect(card).toHaveAttribute("data-tone", "card");
    expect(card).toHaveClass("bg-card", "rounded-[32px]");
    expect(card).not.toHaveClass("border-dashed");
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhuma solicitação para mostrar.",
      }),
    ).toBeInTheDocument();
    const description = within(card).getByText(
      "Aparecem aqui as abertas e as entregues ou canceladas nos últimos 30 dias. Use “Nova solicitação” para criar uma.",
    );
    expect(description).toHaveClass("leading-[1.5]", "text-pretty");
    expect(description.parentElement).toHaveClass("max-w-[560px]");
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
    expect(within(card).queryByRole("button")).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
  });

  it("sem filtro na Tabela: só a segunda frase", async () => {
    const { sector, ana } = await seed();
    operator(sector.id, ana.id);

    await renderScreen({ visao: "tabela" });

    const card = emptyCard();
    expect(
      within(card).getByText("Use “Nova solicitação” para criar uma."),
    ).toBeInTheDocument();
    expect(within(card).queryByText(/Aparecem aqui/)).toBeNull();
  });

  it("com filtro: o Limpar filtros do cartão é um botão (h-12, primário), nunca um link, e limpa por replace mantendo a visão", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "nada disso" });

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhuma solicitação com esses filtros.",
      }),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("Mude ou limpe os filtros para ver mais."),
    ).toBeInTheDocument();
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
    const clear = within(card).getByRole("button", { name: "Limpar filtros" });
    expect(clear).toHaveAttribute("type", "button");
    expect(clear).toHaveClass("h-12", "rounded-full", "bg-primary");
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();

    await userEvent.click(clear);

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?visao=lista", { scroll: false });
  });

  it("admin com setor escolhido: limpar mantém a visão e o setor", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    admin();

    await renderScreen({
      setor: sector.id,
      visao: "tabela",
      status: "cancelada",
    });

    await userEvent.click(
      within(emptyCard()).getByRole("button", { name: "Limpar filtros" }),
    );

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/solicitacoes?visao=tabela&setor=${sector.id}`,
      { scroll: false },
    );
  });

  it("operador com ?setor= de outro setor: o vazio é o do próprio setor e limpar nunca escreve setor", async () => {
    const { sector, other, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({
      setor: other.id,
      visao: "lista",
      busca: "nada disso",
    });

    await userEvent.click(
      within(emptyCard()).getByRole("button", { name: "Limpar filtros" }),
    );

    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes?visao=lista", { scroll: false });
    expect(mocks.replace.mock.calls[0]?.[0]).not.toContain("setor=");
  });

  it("busca acima do limite (200 caracteres) corta em 80 e ainda é um filtro: o vazio é o de filtros, e limpar zera a busca", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ busca: "a".repeat(200) });

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhuma solicitação com esses filtros.",
      }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(card).getByRole("button", { name: "Limpar filtros" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith("/solicitacoes", { scroll: false });
  });

  it("setor inativo (operador): cartão com h2, texto e a arte, sem ação", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
    });
    operator(sector.id, ana.id);

    await renderScreen();

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Seu setor está inativo.",
      }),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("Peça a um administrador para reativá-lo."),
    ).toBeInTheDocument();
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
    expect(within(card).queryByRole("button")).toBeNull();
    expect(within(card).queryByRole("link")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Nova solicitação" }),
    ).toBeNull();
  });

  it("admin sem setor ativo: cartão com h2 e o link Ir para Setores no botão primário de 48", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    admin();

    await renderScreen();

    const card = emptyCard();
    expect(
      within(card).getByRole("heading", {
        level: 2,
        name: "Nenhum setor ativo.",
      }),
    ).toBeInTheDocument();
    const link = within(card).getByRole("link", { name: "Ir para Setores" });
    expect(link).toHaveAttribute("href", "/admin/setores");
    expect(link).toHaveClass("h-12", "rounded-full", "bg-primary");
    expect(card.querySelector("img")).toHaveAttribute("src", AVATAR);
  });
});
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestsScreen.empty.test.tsx` · Expected: FAIL nos oito casos com "o cartão do vazio não está na tela" (o `EmptyState` de hoje não tem `data-slot="empty-card"`).

- [ ] **Step 11: Trocar os `EmptyState` do `RequestsScreen` por `EmptyCard`**

As Tasks 10, 12 e 13 já mexeram neste arquivo (escopo, `Shell` com `PageHero action`, barra e sheet no lugar do formulário): as edições abaixo tocam só os quatro `EmptyState`, os imports e o `clearFiltersHref`, e as âncoras são os trechos que essas tarefas não mudam. Se uma âncora não bater, ache o ponto com `grep -n "EmptyState\|clearFiltersHref" src/components/solicitacoes/RequestsScreen.tsx` e troque o elemento inteiro pelo código novo.

Imports (`src/components/solicitacoes/RequestsScreen.tsx`):

```tsx
// 1) no topo, antes de `import type { ReactNode } from "react";`
import Link from "next/link";
import type { ReactNode } from "react";

// 2) no lugar de `import { EmptyState } from "@/components/admin/EmptyState";`
import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";

// 3) depois de `import { requireUser } from "@/lib/auth/session";`
import { avatarUrl } from "@/lib/avatarUrl";

// 4) na importação de "@/features/requests/requestFilters": sai `clearFiltersHref,`
//    (a função continua exportada e testada em requestFilters.test.ts; a tela não a usa mais)

// 5) a importação de "./RequestsScope" (a T10 criou sem este nome) passa a ser
import {
  ClearRequestFiltersButton,
  RequestsPendingArea,
  RequestsScope,
} from "./RequestsScope";
```

Os dois vazios de antes do escopo (sem setor ativo e setor inativo) — troque cada elemento, o `<Shell>` (Task 12) e o `<div data-slot="requests-empty" className={AFTER_HERO}>` que o envolve ficam como estão:

```tsx
        <EmptyCard
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar as solicitações."
          avatarSrc={avatarUrl("vazio-lilac")}
          copy="relaxed"
          action={
            <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
              Ir para Setores
            </Link>
          }
        />
```

```tsx
        <EmptyCard
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
          avatarSrc={avatarUrl("vazio-lilac")}
          copy="relaxed"
        />
```

Os dois vazios do corpo (dentro do `if (empty)`; o `RequestsPendingArea` da T10 envolve o `body` por fora, então o cartão escurece a .6 junto com as visões enquanto o servidor responde):

```tsx
  if (empty) {
    body = filtersActive(filters) ? (
      <EmptyCard
        title="Nenhuma solicitação com esses filtros."
        description="Mude ou limpe os filtros para ver mais."
        avatarSrc={avatarUrl("vazio-lilac")}
        copy="relaxed"
        action={<ClearRequestFiltersButton variant="pill" />}
      />
    ) : (
      <EmptyCard
        title="Nenhuma solicitação para mostrar."
        description={
          table !== null
            ? "Use “Nova solicitação” para criar uma."
            : "Aparecem aqui as abertas e as entregues ou canceladas nos últimos 30 dias. Use “Nova solicitação” para criar uma."
        }
        avatarSrc={avatarUrl("vazio-lilac")}
        copy="relaxed"
      />
    );
  } else if (table !== null) {
```

(O `else if (table !== null)` é só a âncora do fim do bloco; o resto da cadeia não muda.) O "Limpar filtros" do cartão é o `clear` do escopo (`{ ...defaultRequestFilters(), view: filters.view }` mais o `extras.sector`, por `router.replace`): mantém a visão e o setor, como o link de antes, e não escreve `setor=` para o operador.

- [ ] **Step 12: Reescrever os dois casos antigos do `RequestsScreen.test.tsx`**

Em `src/components/solicitacoes/RequestsScreen.test.tsx`, troque o bloco inteiro de cada `it`, do `it(` ao `});` do caso. Os títulos de hoje (os blocos abaixo são o texto novo) são `vazio com filtro: texto de filtro e link para limpar` e `vazio com os filtros novos: texto de filtro e link para limpar que mantém a visão`; o corpo antigo do segundo é o `for (const link of screen.getAllByRole("link", { name: "Limpar filtros" }))` com o `href` `/solicitacoes?visao=lista`:

```tsx
  it("vazio com filtro: texto de filtro e botão para limpar (não link)", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, { sectorId: sector.id, createdBy: ana.id });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", busca: "nada disso" });

    expect(
      screen.getByText("Nenhuma solicitação com esses filtros."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mude ou limpe os filtros para ver mais."),
    ).toBeInTheDocument();
    const card = document.querySelector<HTMLElement>(
      '[data-slot="empty-card"]',
    );
    if (!card) throw new Error("o cartão do vazio não está na tela");
    expect(
      within(card).getByRole("button", { name: "Limpar filtros" }),
    ).toHaveAttribute("type", "button");
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
  });
```

```tsx
  it("vazio com os filtros novos: texto de filtro e botão para limpar, sem link", async () => {
    const { sector, ana } = await seed();
    await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Solicitada",
    });
    operator(sector.id, ana.id);

    await renderScreen({ visao: "lista", status: "cancelada" });

    expect(
      screen.getByText("Nenhuma solicitação com esses filtros."),
    ).toBeInTheDocument();
    const card = document.querySelector<HTMLElement>(
      '[data-slot="empty-card"]',
    );
    if (!card) throw new Error("o cartão do vazio não está na tela");
    expect(
      within(card).getByRole("button", { name: "Limpar filtros" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
  });
```

(Que o clique chama `replace` com a URL que mantém a visão e o setor é provado em `RequestsScreen.empty.test.tsx`, onde o `replace` é hoistado.)

- [ ] **Step 13: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestsScreen.empty.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/app-shell/EmptyCard.test.tsx "src/app/(app)/solicitacoes/page.test.tsx" src/components/passagens/HandoverHistory.test.tsx src/components/passagens/HandoverFields.empty.test.tsx` · Expected: PASS (os dois últimos provam que Passagens, a outra consumidora do `EmptyCard`, não mudou). Se algum teste do `RequestsScreen.test.tsx` fora dos dois reescritos falhar, a causa é o `EmptyCard` (ex.: `getByText` do título duplicado): confira antes de mexer na asserção.

- [ ] **Step 14: Atualizar o `ui-registry.md` (no mesmo commit)**

Run, na raiz (cada comando edita só a sua entrada; uma recusa sai com código 1 e nada é gravado, então leia a mensagem e use só o `historico`):

```bash
node scripts/visual/registry.mjs EmptyCard troca 'avatarSize? (padrão 84; aceita 64), action?,' 'avatarSize? (padrão 84; aceita 64), copy? (default ou relaxed), action?,'
node scripts/visual/registry.mjs EmptyCard historico '2026-12-01 — Solicitações refeita (Task 18): prop `copy` ("default" padrão, "relaxed"): o vazio de Solicitações usa a coluna de texto com 560 no máximo e a descrição em leading 1,5 com `text-pretty` (o protótipo mede 22,5px, não `normal`); só vale no cartão de avatar 84, o `tone` sector e o avatar de 64 a ignoram; o padrão de Passagens não muda.'
node scripts/visual/registry.mjs RequestsScreen historico '2026-12-01 — Solicitações refeita (Task 18): os quatro vazios (sem setor ativo, setor inativo, sem filtros e com filtros) saem do `EmptyState` e usam o `EmptyCard` com a arte `vazio-lilac` e `copy="relaxed"`; com filtros a ação é o `ClearRequestFiltersButton` pill do escopo (botão, `router.replace`, mantém visão e setor; antes era um link); o esqueleto de `page.tsx` repete a grade nova (título, "Nova solicitação" e os dois círculos do celular, busca, pílula Filtros, seletor de visão e três colunas de raio 30), sem o seletor de setor (PF-E6).'
node scripts/visual/registry.mjs RequestsScreen troca '`SectorPicker`, `EmptyState`,' '`SectorPicker`, `EmptyCard`,'
```

(Se a entrada do `RequestsScreen` já foi reescrita pelas Tasks 10 a 13 e o último `troca` for recusado por não achar o trecho, deixe só o `historico`.)

- [ ] **Step 15: Tipos e lint** — Run: `bun run check-types && bun run lint` · Expected: sem erro. Se o Biome só reclamar de formatação ou da ordem dos imports, rode `bun run format` e confira o `git diff`. Confira que nada sobrou: `grep -rn "EmptyState\|clearFiltersHref" src/components/solicitacoes/RequestsScreen.tsx` não devolve nada.

- [ ] **Step 16: Commit** — Mensagem gravada com a ferramenta Write em `.git/sdd/visual-solicitacoes/msg-task-18.txt`:

```text
feat(solicitacoes): vazios da tela em EmptyCard e o esqueleto novo

Os quatro vazios de /solicitacoes (sem setor ativo, setor inativo, sem
filtros e com filtros) saem do EmptyState e viram EmptyCard com a arte
vazio-lilac. Com filtros, a ação é o Limpar filtros do escopo: botão,
router.replace, mantém visão e setor (antes era um link).

O EmptyCard ganha copy="relaxed" (texto de 560 e descrição em 1,5, como
o protótipo mede); o padrão de Passagens não muda. O esqueleto de
page.tsx repete a grade nova (título, ações, busca, Filtros, seletor de
visão e três colunas de raio 30), sem o seletor de setor.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/app-shell/EmptyCard.tsx src/components/app-shell/EmptyCard.test.tsx "src/app/(app)/solicitacoes/page.tsx" "src/app/(app)/solicitacoes/page.test.tsx" src/components/solicitacoes/RequestsScreen.tsx src/components/solicitacoes/RequestsScreen.test.tsx src/components/solicitacoes/RequestsScreen.empty.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacoes/msg-task-18.txt`

> **Nota da montagem:** com os vazios no `ClearRequestFiltersButton`, confira `grep -rn "clearFiltersHref" src --include=*.ts* | grep -v test`: se a tela não o usa mais, apague a função e os testes dela de `requestFilters.ts`/`requestFilters.test.ts` no mesmo commit (nenhum nome de parâmetro muda).

---

### Task 19: Seed visual (o gerador do protótipo, Box 7 inativo, `resetVariable` reativa destinos) e a configuração de tela

**Spec:** §10.1, §10.2 · **Redator:** R9 · **Depende de:** T7, T11, T12, T13 (os nomes acessíveis que a configuração clica: "Busca", "Filtros", os links da visão; o primeiro uso real da configuração é no C4)

**Files:**
- Modify: `scripts/visual/vocabulary.mjs` (`REQUEST_DESCRIPTIONS`, `REQUEST_COMMENTS`, `REQUEST_OTHER_DESTINATIONS`, `REQUEST_REASONS`)
- Modify: `scripts/visual/seed/world.ts` (`resetVariable` reativa os destinos)
- Rewrite: `scripts/visual/seed/states/solicitacoes.ts` (o gerador portado, `varias` 76, `poucas` 16, `vazio`; o Box 7 inativo depois de inserir; o `STATES` já registra o arquivo com o prefixo `solicitacoes:` em `states/index.ts`, que não muda)
- Rewrite: `scripts/visual/screens/solicitacoes.mjs` (promovido do rascunho `.git/sdd/visual-solicitacoes/screen.mjs`, com os estados da spec §10.2)
- Test: `test/visual/vocabulary.test.ts` (os textos novos)
- Test: `test/visual/seed.test.ts` (a lista de `STATES`, o `resetVariable` com destinos e o gerador no banco)
- Create (teste): `test/visual/solicitacoesProto.test.ts` (o gerador puro, sem banco)
- Test: `test/visual/screens.test.ts` (a configuração de tela)

**Interfaces:**
- Consumes: `insertRequest`, `insertRequestEvent`, `insertRequestComment`, `insertRequestItem` (`test/fixtures.ts`, prontos); `seedState`, `StateSeeder`, `StateContext` (`states/index.ts`); `saoPauloDate`, `sectorIdByName`, `userIdByEmail`, `SeedDb`, `PersonKey` (`seed/world.ts`); `daysInStatus`, `isStale` (`@/features/requests/stale`, só nos testes). A T7 já deu ao app `createdById` e `sectorColor`: o seed não precisa deles, mas os pares sim.
- Produces:
  - vocabulário: `REQUEST_DESCRIPTIONS: readonly string[]` (18), `REQUEST_COMMENTS: readonly string[]` (6), `REQUEST_OTHER_DESTINATIONS: readonly string[]` (`["Hangar 9", "Portão 4"]`), `REQUEST_REASONS: readonly string[]` (`[VISUAL_TEXTS.cancelReason, "O material apareceu no próprio setor."]`), todos congelados;
  - `scripts/visual/seed/states/solicitacoes.ts`: `PROTO_REQUESTS = 76`, `FEW_REQUESTS = 16`, `type ProtoRequest`, `protoRequests(count: number): ProtoRequest[]` (o gerador, puro) e `SOLICITACOES_STATES = { varias, poucas, vazio }` (nomes `solicitacoes:varias`, `solicitacoes:poucas`, `solicitacoes:vazio`; os antigos `quadro-varias`, `quadro-poucas` e `quadro-vazio` deixam de existir);
  - `resetVariable`: também `destination.active = true`;
  - `scripts/visual/screens/solicitacoes.mjs`: 32 estados (a lista está no Step 10), que os passes C4 (pixel) e C5 (legibilidade) usam.

**Decisões do seed (o porquê, para a revisão):**
- O gerador é o do protótipo, linha a linha (`rnd`, os limiares .34/.5/.92, o `dis` de 0 a 6 nas abertas e 0 a 45 nas fechadas, o `created` somando 0 a 1 ou 0 a 4 dias, o destino por `dr/.9`, os itens com `rnd(i*5+j+3) > .64` e a quantidade pelo índice **depois do filtro**, os comentários, a pessoa por `rnd(i+23)`, o horário `hm(i+29)`). Os números de controle (76: 20 solicitadas, 16 em trânsito, 33 entregues, 7 canceladas; 19 por setor; 16: 2/4/10/0; 11 com "Outro"; 11 no Box 7; 60 itens; 42 comentários fora os 7 motivos) vêm de rodar as mesmas fórmulas à parte.
- O instante da mudança de status é 12:00 de São Paulo do dia `dis` antes de hoje: com o relógio visual às 18:00, "dias no status" (`floor` de 24 h) e "parada" (mais de 72 h) dão exatamente o `dis` e o `dis >= 3` do protótipo, e a deriva do relógio (até 18 h) não muda nenhum dos dois. A criação é no dia `created` no horário `hm(i+29)` do gerador (a lista mostra só a data); quando `created === dis` e o horário passa de 11:59, o seed usa 11:59 para o `status_changed_at` (12:00) nunca ficar antes do `created_at` (`request_status_changed_after_created`). Todo instante é no máximo `now − 1 min`.
- Sem `events` da fixture (`events: false`): ela exige `status_changed_at = created_at` para `requested`, e o protótipo tem solicitadas com `dis < created`. O seed grava a linha do tempo à mão: criação, em trânsito (no meio, quando já entregue), entrega ou cancelamento (com o motivo ligado ao evento). A origem (passagem) fica de fora: é do preview (F).
- "Poucas" são as 16 primeiras do gerador (`ALL.slice(0, 16)`); "vazio" não semeia. O Box 7 (o quinto destino do vocabulário) fica inativo depois de inserir em `varias` e `poucas`; o `resetVariable` o reativa no estado seguinte.
- O gerador distribui pelos quatro setores (`i % 4`), então o `--setor` do `visual:seed` só muda o `sector` do `state.json`: o admin escolhe o setor na tela. O operador (Carla, ULD) vê as 19 do ULD.

- [ ] **Step 1: Escrever os testes do vocabulário (falham)**

Em `test/visual/vocabulary.test.ts`: (a) acrescente ao import de `../../scripts/visual/vocabulary.mjs` os quatro nomes novos, em ordem alfabética (`REQUEST_COMMENTS`, `REQUEST_DESCRIPTIONS`, `REQUEST_OTHER_DESTINATIONS`, `REQUEST_REASONS`, antes de `VISUAL_DESTINATIONS`); (b) importe os limites do app: `import { COMMENT_MAX_LENGTH, DESCRIPTION_MAX_LENGTH, DESTINATION_OTHER_MAX_LENGTH, CANCEL_REASON_MAX_LENGTH } from "@/features/requests/limits";` (no grupo dos imports `@/…`); (c) acrescente as quatro listas ao objeto `VOCABULARY` (para os guardas de "nenhum texto vazio" e da lista de nomes proibidos passarem a cobri-las); (d) acrescente o bloco abaixo depois do `describe("textos", …)`:

```ts
describe("textos das solicitações do gerador (Solicitações)", () => {
  it("18 descrições, 6 comentários, 2 destinos de texto livre e 2 motivos, sem repetir dentro de cada lista", () => {
    expect(REQUEST_DESCRIPTIONS).toHaveLength(18);
    expect(REQUEST_COMMENTS).toHaveLength(6);
    expect(REQUEST_OTHER_DESTINATIONS).toHaveLength(2);
    expect(REQUEST_REASONS).toHaveLength(2);
    for (const list of [
      REQUEST_DESCRIPTIONS,
      REQUEST_COMMENTS,
      REQUEST_OTHER_DESTINATIONS,
      REQUEST_REASONS,
    ]) {
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it("cada texto cabe no limite do app e não é só espaço", () => {
    for (const text of REQUEST_DESCRIPTIONS) {
      expect(text.trim()).not.toBe("");
      expect(text.length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH);
    }
    for (const text of REQUEST_COMMENTS) {
      expect(text.trim()).not.toBe("");
      expect(text.length).toBeLessThanOrEqual(COMMENT_MAX_LENGTH);
    }
    for (const text of REQUEST_OTHER_DESTINATIONS) {
      expect(text.trim()).not.toBe("");
      expect(text.length).toBeLessThanOrEqual(DESTINATION_OTHER_MAX_LENGTH);
    }
    for (const text of REQUEST_REASONS) {
      expect(text.trim()).not.toBe("");
      expect(text.length).toBeLessThanOrEqual(CANCEL_REASON_MAX_LENGTH);
    }
  });

  it("o primeiro motivo é o cancelReason do mundo; o destino de texto livre nunca repete um destino da lista", () => {
    expect(REQUEST_REASONS[0]).toBe(VISUAL_TEXTS.cancelReason);
    for (const other of REQUEST_OTHER_DESTINATIONS) {
      expect(VISUAL_DESTINATIONS).not.toContain(other);
    }
  });

  it("as quatro listas são imutáveis", () => {
    for (const list of [
      REQUEST_DESCRIPTIONS,
      REQUEST_COMMENTS,
      REQUEST_OTHER_DESTINATIONS,
      REQUEST_REASONS,
    ]) {
      expect(Object.isFrozen(list)).toBe(true);
    }
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run test/visual/vocabulary.test.ts` · Expected: FAIL (`REQUEST_DESCRIPTIONS` é `undefined`: "Cannot read properties of undefined (reading 'length')").

- [ ] **Step 3: Implementar o vocabulário**

No fim de `scripts/visual/vocabulary.mjs` (depois do `VISUAL_TEXTS`), são os textos inventados que as cópias do protótipo já recebem (`proto.config.mjs`); a ordem é a do gerador (`DESCS[(i * 7) % 18]`, `COMMENTS[(i + j) % 6]`, `OTHER[i % 2]`, `REASONS[i % 2]`):

```js
/**
 * As 18 descrições do gerador das solicitações de Solicitações (handoff #4): `(i * 7) % 18`. A ordem é a
 * das cópias do protótipo; trocar uma frase aqui obriga a regerar as cópias.
 * @type {readonly string[]}
 */
export const REQUEST_DESCRIPTIONS = freeze([
  "Repor capas plásticas da doca norte",
  "Levar cintas azuis para o terminal B",
  "Separar 20 calços para o turno da noite",
  "Trocar a rede de proteção da posição 6",
  "Etiquetas novas para os paletes do box 7",
  "Buscar ULDs vazias no armazém 3",
  "Luvas novas para a equipe da rampa",
  "Devolver o stretch emprestado pela doca sul",
  "Rádios carregados para o início do turno",
  "Produtos de limpeza para a doca sul",
  "Cones extras para a área de manobra",
  "Recolher capas usadas do terminal B",
  "Conferir o estoque de cintas antes do fechamento",
  "Enviar 12 redes de proteção para o box 2",
  "Recolher stretch solto perto da doca norte",
  "Substituir etiquetas rasgadas dos contêineres",
  "Separar material para a vistoria de sexta",
  "Levar calços extras para o armazém 3",
]);

/**
 * Os 6 comentários do gerador (`(i + j) % 6`).
 * @type {readonly string[]}
 */
export const REQUEST_COMMENTS = freeze([
  "Separado, esperando o carrinho.",
  "Pode deixar no box 2, por favor.",
  "Faltou uma unidade, completo amanhã.",
  "Chegou tudo certo, obrigado.",
  "Alguém confere a quantidade?",
  "Passo na doca às 15h para buscar.",
]);

/**
 * O texto livre do "Outro" destino (`i % 2`): nunca repete um destino da lista.
 * @type {readonly string[]}
 */
export const REQUEST_OTHER_DESTINATIONS = freeze(["Hangar 9", "Portão 4"]);

/**
 * Os motivos do cancelamento (`i % 2`); o primeiro é o do mundo (`VISUAL_TEXTS.cancelReason`).
 * @type {readonly string[]}
 */
export const REQUEST_REASONS = freeze([
  VISUAL_TEXTS.cancelReason,
  "O material apareceu no próprio setor.",
]);
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run test/visual/vocabulary.test.ts` · Expected: PASS (o caso "contra a lista de nomes proibidos" é pulado onde a lista não existe; na máquina do controlador roda e deve passar).

- [ ] **Step 5: Escrever os testes do seed (falham)**

**5a. `test/visual/solicitacoesProto.test.ts` (novo; o gerador puro, sem banco):**

```ts
import { describe, expect, it } from "vitest";

import {
  FEW_REQUESTS,
  PROTO_REQUESTS,
  protoRequests,
} from "../../scripts/visual/seed/states/solicitacoes";
import {
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  VISUAL_DESTINATIONS,
} from "../../scripts/visual/vocabulary.mjs";

// O gerador do protótipo (o `ALL` do <script> das cópias), portado: o mesmo `rnd`, as mesmas contas. Os números
// literais abaixo saem de rodar as mesmas fórmulas à parte; se um deles mudar, o porte saiu do protótipo.

const count = <T>(rows: readonly T[], key: (row: T) => string) => {
  const out: Record<string, number> = {};
  for (const row of rows) out[key(row)] = (out[key(row)] ?? 0) + 1;
  return out;
};

describe("protoRequests: o gerador do protótipo", () => {
  const many = protoRequests(PROTO_REQUESTS);

  it("são 76 (as 16 de 'poucas' são as 16 primeiras) e o resultado é sempre o mesmo", () => {
    expect(PROTO_REQUESTS).toBe(76);
    expect(FEW_REQUESTS).toBe(16);
    expect(many).toHaveLength(76);
    expect(protoRequests(76)).toEqual(many);
    expect(protoRequests(16)).toEqual(many.slice(0, 16));
  });

  it("sem nenhuma, a lista é vazia; com uma, é a primeira", () => {
    expect(protoRequests(0)).toEqual([]);
    expect(protoRequests(1)).toEqual(many.slice(0, 1));
  });

  it("76 por status e por setor", () => {
    expect(count(many, (row) => row.status)).toEqual({
      requested: 20,
      in_transit: 16,
      delivered: 33,
      cancelled: 7,
    });
    expect(count(many, (row) => String(row.sectorIndex))).toEqual({
      "0": 19,
      "1": 19,
      "2": 19,
      "3": 19,
    });
    expect(many.map((row) => row.sectorIndex)).toEqual(
      many.map((_, index) => index % 4),
    );
  });

  it("as 16 primeiras: 2 solicitadas, 4 em trânsito, 10 entregues e nenhuma cancelada", () => {
    expect(count(protoRequests(16), (row) => row.status)).toEqual({
      requested: 2,
      in_transit: 4,
      delivered: 10,
    });
  });

  it("os totais de controle: 60 itens e 42 comentários (fora os motivos), 11 'Outro' e 11 no Box 7", () => {
    expect(many.reduce((sum, row) => sum + row.items.length, 0)).toBe(60);
    expect(many.reduce((sum, row) => sum + row.commentCount, 0)).toBe(42);
    expect(many.filter((row) => row.destinationIndex === null)).toHaveLength(
      11,
    );
    expect(many.filter((row) => row.destinationIndex === 4)).toHaveLength(11);
    const few = protoRequests(16);
    expect(few.reduce((sum, row) => sum + row.items.length, 0)).toBe(12);
    expect(few.reduce((sum, row) => sum + row.commentCount, 0)).toBe(15);
    expect(few.filter((row) => row.destinationIndex === 4)).toHaveLength(4);
  });

  it("quem criou: 15 da Ana, 22 do Bruno, 20 da Carla e 19 do Diego", () => {
    expect(count(many, (row) => row.creator)).toEqual({
      ana: 15,
      bruno: 22,
      carla: 20,
      diego: 19,
    });
  });

  it("as primeiras linhas batem com o protótipo (índice 0, 1, 2 e 3)", () => {
    expect(many[0]).toEqual({
      index: 0,
      sectorIndex: 0,
      status: "delivered",
      daysInStatus: 23,
      daysSinceCreated: 25,
      destinationIndex: 2,
      destinationOther: null,
      items: [{ position: 2, quantity: 6 }],
      commentCount: 0,
      description: REQUEST_DESCRIPTIONS[0],
      creator: "carla",
      mover: "carla",
      closer: "ana",
      createdTime: "08:20",
    });
    expect(many[1]).toMatchObject({
      status: "delivered",
      daysInStatus: 24,
      daysSinceCreated: 24,
      destinationIndex: 4,
      items: [],
      commentCount: 3,
      creator: "diego",
      createdTime: "10:33",
      description: REQUEST_DESCRIPTIONS[7],
    });
    expect(many[2]).toMatchObject({
      status: "in_transit",
      daysInStatus: 3,
      daysSinceCreated: 4,
      destinationIndex: 1,
      items: [{ position: 1, quantity: 23 }],
      commentCount: 2,
      creator: "ana",
      createdTime: "13:22",
      description: REQUEST_DESCRIPTIONS[14],
    });
    expect(many[3]).toMatchObject({
      status: "requested",
      daysInStatus: 0,
      daysSinceCreated: 1,
      destinationIndex: 2,
      items: [
        { position: 0, quantity: 16 },
        { position: 1, quantity: 1 },
      ],
      commentCount: 0,
      creator: "diego",
      createdTime: "11:24",
      description: REQUEST_DESCRIPTIONS[3],
    });
  });

  it("limites por linha: dias, quantidade, itens do setor, destino, horário, comentários", () => {
    for (const row of many) {
      const open = row.status === "requested" || row.status === "in_transit";
      expect(row.daysSinceCreated).toBeGreaterThanOrEqual(row.daysInStatus);
      expect(row.daysInStatus).toBeGreaterThanOrEqual(0);
      expect(row.daysInStatus).toBeLessThan(open ? 7 : 46);
      expect(row.daysSinceCreated - row.daysInStatus).toBeLessThan(
        open ? 2 : 5,
      );
      expect(row.createdTime).toMatch(/^(0[6-9]|1\d):[0-5]\d$/);
      expect(row.commentCount).toBeGreaterThanOrEqual(0);
      expect(row.commentCount).toBeLessThanOrEqual(3);
      if (row.status === "cancelled") expect(row.commentCount).toBe(0);
      // O ULD (setor 0) tem 3 itens; nos outros, os dois primeiros.
      const positions = row.items.map((line) => line.position);
      expect(positions).toEqual([...positions].sort());
      for (const position of positions) {
        expect(position).toBeLessThan(row.sectorIndex === 0 ? 3 : 2);
      }
      for (const line of row.items) {
        expect(line.quantity).toBeGreaterThanOrEqual(1);
        expect(line.quantity).toBeLessThanOrEqual(30);
      }
      // O destino é exatamente um: o da lista (0 a 4) ou o texto do "Outro".
      if (row.destinationIndex === null) {
        expect(REQUEST_OTHER_DESTINATIONS).toContain(row.destinationOther);
      } else {
        expect(row.destinationOther).toBeNull();
        expect(row.destinationIndex).toBeGreaterThanOrEqual(0);
        expect(row.destinationIndex).toBeLessThan(VISUAL_DESTINATIONS.length);
      }
      expect(REQUEST_DESCRIPTIONS).toContain(row.description);
    }
  });

  it("o 'Outro' alterna os dois textos pelo índice (i % 2)", () => {
    for (const row of many) {
      if (row.destinationIndex === null) {
        expect(row.destinationOther).toBe(
          REQUEST_OTHER_DESTINATIONS[row.index % 2],
        );
      }
    }
  });
});
```

**5b. `test/visual/seed.test.ts` (o banco).** Edições, nesta ordem:

(1) Imports. Troque a linha de `@/db/schema/requests` por

```ts
import {
  request,
  requestComment,
  requestItem,
  requestStatusEvent,
} from "@/db/schema/requests";
```

e a de `stale` por `import { daysInStatus, isStale } from "@/features/requests/stale";`. Depois do import de `../../scripts/visual/seed/states/passagens` acrescente

```ts
import {
  FEW_REQUESTS,
  PROTO_REQUESTS,
  type ProtoRequest,
  protoRequests,
} from "../../scripts/visual/seed/states/solicitacoes";
```

e troque o import do vocabulário por

```ts
import {
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  VISUAL_DESTINATIONS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_TEXTS,
} from "../../scripts/visual/vocabulary.mjs";
```

(2) Na lista do `it("STATES tem …")` troque as três linhas `"solicitacoes:quadro-poucas"`, `"solicitacoes:quadro-varias"`, `"solicitacoes:quadro-vazio"` por:

```ts
      "solicitacoes:poucas",
      "solicitacoes:varias",
      "solicitacoes:vazio",
```

(3) No `describe("resetVariable — itens e setores desligados por um estado voltam", …)`, depois do `it` que já existe, acrescente:

```ts
  it("reativa todos os destinos (o Box 7 inativo de um estado não vaza para o seguinte)", async () => {
    await db.update(destination).set({ active: false });
    expect(await db.$count(destination, eq(destination.active, true))).toBe(0);

    await seedState(db, "inicio:primeiro", { now: NOW });

    expect(await db.$count(destination, eq(destination.active, false))).toBe(0);
    expect(await db.$count(destination)).toBe(5);
  });
```

(4) No fim do arquivo (depois do `saoPauloAtTime`), o bloco do gerador no banco:

```ts
// Solicitações (handoff #4, refeita): o gerador do protótipo no mundo do seed. 18:00 de uma sexta em São Paulo
// (o relógio visual): o seed põe a mudança de status às 12:00 do dia `dis`, então os dias no status e a parada
// (mais de 72 h) dão o `dis` e o `dis >= 3` do protótipo, e o relógio pode correr horas sem mudar nenhum dos dois.
const SOL_NOW = new Date("2026-11-27T21:00:00Z");
const OPEN_STATUSES = ["requested", "in_transit"];

/** Uma assinatura por solicitação: setor, status, dias no status, dia da criação e parada. */
async function requestSignatures(now: Date): Promise<string[]> {
  const sectorIndex = new Map(
    VISUAL_SECTORS.map(
      (entry, index) => [sectorOf(entry.name), index] as const,
    ),
  );
  const rows = await db
    .select({
      sectorId: request.sectorId,
      status: request.status,
      createdAt: request.createdAt,
      statusChangedAt: request.statusChangedAt,
    })
    .from(request);
  return rows
    .map((row) =>
      [
        sectorIndex.get(row.sectorId),
        row.status,
        daysInStatus(row.statusChangedAt, now),
        saoPauloDate(row.createdAt),
        isStale(row.status, row.statusChangedAt, now),
      ].join("|"),
    )
    .sort();
}

function expectedSignatures(rows: readonly ProtoRequest[], now: Date) {
  return rows
    .map((row) =>
      [
        row.sectorIndex,
        row.status,
        row.daysInStatus,
        saoPauloDate(now, -row.daysSinceCreated),
        OPEN_STATUSES.includes(row.status) && row.daysInStatus >= 3,
      ].join("|"),
    )
    .sort();
}

async function destinationStates() {
  return db
    .select({ name: destination.name, active: destination.active })
    .from(destination)
    .orderBy(destination.name);
}

describe("solicitacoes — o gerador do protótipo no mundo do seed", () => {
  it("varias: as 76 do gerador, com dias no status, dia da criação e parada do protótipo, 19 por setor", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });

    expect(await requestSignatures(SOL_NOW)).toEqual(
      expectedSignatures(protoRequests(PROTO_REQUESTS), SOL_NOW),
    );
    expect(await db.$count(request)).toBe(76);
    for (const [status, total] of [
      ["requested", 20],
      ["in_transit", 16],
      ["delivered", 33],
      ["cancelled", 7],
    ] as const) {
      expect(await db.$count(request, eq(request.status, status)), status).toBe(
        total,
      );
    }
    for (const { name } of VISUAL_SECTORS) {
      expect(
        await db.$count(request, eq(request.sectorId, sectorOf(name))),
        name,
      ).toBe(19);
    }
  }, 60_000);

  it("nenhuma solicitação nasce no futuro e o status nunca muda antes da criação", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const rows = await db
      .select({
        createdAt: request.createdAt,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request);
    expect(rows).toHaveLength(76);
    for (const row of rows) {
      expect(row.statusChangedAt.getTime()).toBeGreaterThanOrEqual(
        row.createdAt.getTime(),
      );
      expect(row.statusChangedAt.getTime()).toBeLessThan(SOL_NOW.getTime());
    }
  }, 60_000);

  it("a primeira e a quarta do gerador gravam o dia, a hora, o item e o status do protótipo", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const carla = await userIdByEmail(db, VISUAL_PEOPLE.carla.email);
    const diego = await userIdByEmail(db, VISUAL_PEOPLE.diego.email);

    // Índice 0: ULD, entregue, criada há 25 dias às 08:20 e entregue há 23 dias, a Carla; a Cinta azul (3º item), 6.
    const first = await db
      .select({
        id: request.id,
        status: request.status,
        sectorId: request.sectorId,
        createdBy: request.createdBy,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request)
      .where(
        and(
          eq(request.description, REQUEST_DESCRIPTIONS[0] ?? ""),
          eq(request.createdAt, new Date("2026-11-02T08:20:00-03:00")),
        ),
      );
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({
      status: "delivered",
      sectorId: sectorOf("ULD"),
      createdBy: carla,
      statusChangedAt: new Date("2026-11-04T12:00:00-03:00"),
    });
    expect(
      await db
        .select({
          name: requestItem.itemNameSnapshot,
          quantity: requestItem.quantity,
        })
        .from(requestItem)
        .where(eq(requestItem.requestId, first[0]?.id ?? "")),
    ).toEqual([{ name: "Cinta azul", quantity: 6 }]);

    // Índice 3: Rampa, solicitada, criada ontem às 11:24 pelo Diego; a mudança de status é de hoje às 12:00.
    const fourth = await db
      .select({
        id: request.id,
        status: request.status,
        sectorId: request.sectorId,
        createdBy: request.createdBy,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request)
      .where(
        and(
          eq(request.description, REQUEST_DESCRIPTIONS[3] ?? ""),
          eq(request.createdAt, new Date("2026-11-26T11:24:00-03:00")),
        ),
      );
    expect(fourth).toHaveLength(1);
    expect(fourth[0]).toMatchObject({
      status: "requested",
      sectorId: sectorOf("Rampa"),
      createdBy: diego,
      statusChangedAt: new Date("2026-11-27T12:00:00-03:00"),
    });
  }, 60_000);

  it("a linha do tempo fecha com o status, e cada cancelada leva o motivo ligado ao evento", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const requests = await db
      .select({ id: request.id, status: request.status })
      .from(request);
    const events = await db
      .select({
        requestId: requestStatusEvent.requestId,
        from: requestStatusEvent.fromStatus,
        to: requestStatusEvent.toStatus,
      })
      .from(requestStatusEvent)
      .orderBy(requestStatusEvent.changedAt, requestStatusEvent.seq);
    const byRequest = new Map<string, typeof events>();
    for (const event of events) {
      byRequest.set(event.requestId, [
        ...(byRequest.get(event.requestId) ?? []),
        event,
      ]);
    }
    const lengths = {
      requested: 1,
      in_transit: 2,
      delivered: 3,
      cancelled: 2,
    } as const;
    for (const row of requests) {
      const chain = byRequest.get(row.id) ?? [];
      expect(chain, row.status).toHaveLength(lengths[row.status]);
      expect(chain[0]?.from).toBeNull();
      expect(chain[0]?.to).toBe("requested");
      expect(chain.at(-1)?.to).toBe(row.status);
      for (const [index, event] of chain.entries()) {
        if (index > 0) expect(event.from).toBe(chain[index - 1]?.to);
      }
    }

    const reasons = await db
      .select({
        body: requestComment.body,
        authorId: requestComment.authorId,
        statusEventId: requestComment.statusEventId,
        deletedAt: requestComment.deletedAt,
      })
      .from(requestComment)
      .where(sql`${requestComment.statusEventId} is not null`);
    expect(reasons).toHaveLength(7);
    for (const reason of reasons) {
      expect(REQUEST_REASONS).toContain(reason.body);
      expect(reason.deletedAt).toBeNull();
    }
  }, 60_000);

  it("itens do próprio setor com 1 a 30 unidades; comentários do gerador; destino da lista ou 'Outro'", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    const lines = await db
      .select({
        requestSector: request.sectorId,
        itemSector: item.sectorId,
        quantity: requestItem.quantity,
      })
      .from(requestItem)
      .innerJoin(request, eq(request.id, requestItem.requestId))
      .innerJoin(item, eq(item.id, requestItem.itemId));
    expect(lines).toHaveLength(60);
    for (const line of lines) {
      expect(line.itemSector).toBe(line.requestSector);
      expect(line.quantity).toBeGreaterThanOrEqual(1);
      expect(line.quantity).toBeLessThanOrEqual(30);
    }

    const plain = await db
      .select({ body: requestComment.body })
      .from(requestComment)
      .where(isNull(requestComment.statusEventId));
    expect(plain).toHaveLength(42);
    for (const comment of plain) {
      expect(REQUEST_COMMENTS).toContain(comment.body);
    }

    const others = await db
      .select({ other: request.destinationOther })
      .from(request)
      .where(isNull(request.destinationId));
    expect(others).toHaveLength(11);
    for (const row of others) {
      expect(REQUEST_OTHER_DESTINATIONS).toContain(row.other);
    }
    expect(
      await db.$count(
        request,
        sql`${request.destinationId} is not null and ${request.destinationOther} is null`,
      ),
    ).toBe(65);
    for (const row of await db
      .selectDistinct({ description: request.description })
      .from(request)) {
      expect(REQUEST_DESCRIPTIONS).toContain(row.description);
    }
  }, 60_000);

  it("quem criou segue o gerador (15, 22, 20 e 19) e nenhuma tem passagem de origem", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    for (const [key, total] of [
      ["ana", 15],
      ["bruno", 22],
      ["carla", 20],
      ["diego", 19],
    ] as const) {
      const id = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
      expect(await db.$count(request, eq(request.createdBy, id)), key).toBe(
        total,
      );
    }
    expect(await db.$count(request, isNull(request.originHandoverId))).toBe(76);
  }, 60_000);

  it("o --setor só muda o state.json: as 76 continuam nos quatro setores", async () => {
    const file = await seedState(db, "solicitacoes:varias", {
      sector: "Carga",
      now: SOL_NOW,
    });
    expect(file).toMatchObject({ sector: "Carga", sectorId: sectorOf("Carga") });
    expect(await requestSignatures(SOL_NOW)).toEqual(
      expectedSignatures(protoRequests(PROTO_REQUESTS), SOL_NOW),
    );
  }, 60_000);

  it("poucas: as 16 primeiras do gerador (2 solicitadas, 4 em trânsito, 10 entregues)", async () => {
    await seedState(db, "solicitacoes:poucas", { now: SOL_NOW });
    expect(await requestSignatures(SOL_NOW)).toEqual(
      expectedSignatures(protoRequests(FEW_REQUESTS), SOL_NOW),
    );
    expect(await db.$count(request)).toBe(16);
    expect(await db.$count(request, eq(request.status, "requested"))).toBe(2);
    expect(await db.$count(request, eq(request.status, "in_transit"))).toBe(4);
    expect(await db.$count(request, eq(request.status, "delivered"))).toBe(10);
    expect(await db.$count(request, eq(request.status, "cancelled"))).toBe(0);
    expect(await db.$count(requestItem)).toBe(12);
    expect(await db.$count(requestComment)).toBe(15);
  }, 60_000);

  it("vazio: nenhuma solicitação, evento, item nem comentário, e todos os destinos ativos", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    await seedState(db, "solicitacoes:vazio", { now: SOL_NOW });
    expect(await db.$count(request)).toBe(0);
    expect(await db.$count(requestStatusEvent)).toBe(0);
    expect(await db.$count(requestItem)).toBe(0);
    expect(await db.$count(requestComment)).toBe(0);
    expect((await destinationStates()).every((row) => row.active)).toBe(true);
  }, 60_000);

  it("o Box 7 (o quinto destino) fica inativo depois de inserir, em varias e em poucas, e o estado seguinte o reativa", async () => {
    expect(VISUAL_DESTINATIONS[4]).toBe("Box 7");
    for (const state of ["solicitacoes:varias", "solicitacoes:poucas"]) {
      await seedState(db, state, { now: SOL_NOW });
      const rows = await destinationStates();
      expect(rows).toHaveLength(5);
      expect(rows.filter((row) => !row.active).map((row) => row.name)).toEqual([
        "Box 7",
      ]);
    }
    await seedState(db, "inicio:primeiro", { now: SOL_NOW });
    expect((await destinationStates()).every((row) => row.active)).toBe(true);
  }, 60_000);

  it("semear de novo troca tudo: nada do estado anterior sobra", async () => {
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    await seedState(db, "solicitacoes:varias", { now: SOL_NOW });
    expect(await db.$count(request)).toBe(76);
    expect(await db.$count(requestItem)).toBe(60);
  }, 60_000);
});
```

Esse bloco usa `sql` (de `drizzle-orm`) e `isNull`, `and`, `eq`: acrescente `sql` ao import `import { and, eq, inArray, isNull } from "drizzle-orm";` (vira `import { and, eq, inArray, isNull, sql } from "drizzle-orm";`).

**5c. `test/visual/screens.test.ts`** fica para o Step 10 (o arquivo de configuração ainda não existe na forma nova; o bloco genérico da pasta já a valida).

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run test/visual/solicitacoesProto.test.ts test/visual/seed.test.ts` · Expected: FAIL: `solicitacoesProto.test.ts` com "protoRequests is not a function" (o módulo ainda exporta só `SOLICITACOES_STATES` com `quadro-*`); `seed.test.ts` com a lista de `STATES` diferente, "estado desconhecido: solicitacoes:varias" e, no `resetVariable`, "expected 1 to be 0" (o Box 7 segue inativo).

- [ ] **Step 7: `resetVariable` reativa os destinos**

Em `scripts/visual/seed/world.ts`, no JSDoc de `resetVariable` troque o trecho "os itens de volta a `control` em `unidade`;" por "todos os destinos ativos (`solicitacoes:varias` e `:poucas` desativam o Box 7); os itens de volta a `control` em `unidade`;" e acrescente a linha, junto das outras reativações:

```ts
  await db.update(shift).set({ active: true, createdAt: SHIFTS_CREATED_AT });
  await db.update(sector).set({ active: true });
  await db.update(destination).set({ active: true });
  await db.update(user).set({ deactivatedAt: null });
```

(`destination` já é importado de `@/db/schema/catalog` nesse arquivo.)

- [ ] **Step 8: Reescrever `scripts/visual/seed/states/solicitacoes.ts`**

Substitua o arquivo inteiro:

```ts
// Estados visuais de Solicitações (handoff #4, refeita). O protótipo gera as 76 solicitações com um aleatório
// determinístico (`rnd`) e datas relativas a 27/11/2026; o seed reproduz o mesmo gerador, portado abaixo
// (`protoRequests`), no mundo do seed: as quatro pessoas, os quatro setores (`i % 4`), os destinos do
// vocabulário (o Box 7 fica inativo depois de inserir), dois "outro destino" inventados e os itens de cada setor
// (os três do ULD; nos outros, os dois primeiros). "Poucas" são as 16 primeiras; "vazio" não semeia nada. A
// origem (passagem) fica de fora: só o preview a mostra (F). Datas relativas a `ctx.now` (o relógio visual).
import { eq } from "drizzle-orm";

import { destination, item } from "@/db/schema/catalog";
import type { RequestStatus } from "@/lib/requestStatuses";
import {
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertRequestItem,
} from "../../../../test/fixtures";
import {
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  VISUAL_DESTINATIONS,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
} from "../../vocabulary.mjs";
import {
  type PersonKey,
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

/** As solicitações do estado "varias" e as do "poucas" (as primeiras). */
export const PROTO_REQUESTS = 76;
export const FEW_REQUESTS = 16;

// As quatro pessoas do protótipo, na ordem dele (o índice faz parte do sorteio).
const PEOPLE: readonly PersonKey[] = ["ana", "bruno", "carla", "diego"];
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
// A mudança de status é sempre ao meio-dia: com o relógio às 18:00, os dias no status e a parada (mais de 72 h)
// dão o `dis` e o `dis >= 3` do protótipo, e a deriva do relógio (até 18 h) não muda nenhum dos dois.
const STATUS_CLOCK = "12:00";
// Quando a criação cai no mesmo dia da mudança de status, o horário do gerador é cortado aqui para nunca ficar
// depois do meio-dia (`request_status_changed_after_created`).
const LATEST_CREATED_CLOCK = "11:59";

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const pad = (n: number) => String(n).padStart(2, "0");

/** O item da lista na posição `index` (volta ao começo se passar do fim). Lança se a lista é vazia. */
function pick<T>(list: readonly T[], index: number): T {
  const value = list[index % list.length];
  if (value === undefined) throw new Error("lista de vocabulário vazia");
  return value;
}

const personAt = (index: number): PersonKey => pick(PEOPLE, index);

/** O `hm(seed, min)` do protótipo: "HH:MM" com a hora entre `min` e `min + 13`. */
const clockAt = (seed: number, min: number) =>
  `${pad(min + Math.floor(rnd(seed) * 14))}:${pad(Math.floor(rnd(seed + 1) * 60))}`;

export type ProtoRequest = {
  /** O `i` do gerador (0 a 75). */
  index: number;
  /** O índice do setor em VISUAL_SECTORS (`i % 4`: ULD 0, Carga 1, Operações 2, Rampa 3). */
  sectorIndex: number;
  status: RequestStatus;
  /** Os dias no status (`dis`). */
  daysInStatus: number;
  /** Os dias desde a criação (`created`), nunca menos que os dias no status. */
  daysSinceCreated: number;
  /** O destino da lista (índice em VISUAL_DESTINATIONS), ou null quando é o "Outro". */
  destinationIndex: number | null;
  destinationOther: string | null;
  /** `position` é o lugar do item entre os do setor; `quantity` vai de 1 a 30. */
  items: readonly { position: number; quantity: number }[];
  /** Comentários comuns (o motivo da cancelada não entra aqui). */
  commentCount: number;
  description: string;
  creator: PersonKey;
  /** Quem moveu para "em trânsito" (e quem cancelou). */
  mover: PersonKey;
  /** Quem entregou. */
  closer: PersonKey;
  /** "HH:MM" da criação, de 06:00 a 19:59. */
  createdTime: string;
};

/**
 * As `count` primeiras solicitações do gerador do protótipo (o `ALL` do <script> das cópias), na ordem em que
 * ele as gera: a mesma semente dá a mesma solicitação nos dois lados. Puro.
 */
export function protoRequests(count: number): ProtoRequest[] {
  return Array.from({ length: count }, (_, i): ProtoRequest => {
    const draw = rnd(i + 1);
    const status: RequestStatus =
      draw < 0.34
        ? "requested"
        : draw < 0.5
          ? "in_transit"
          : draw < 0.92
            ? "delivered"
            : "cancelled";
    const open = status === "requested" || status === "in_transit";
    const daysInStatus = Math.floor(rnd(i + 7) * (open ? 7 : 46));
    const daysSinceCreated =
      daysInStatus + Math.floor(rnd(i + 9) * (open ? 2 : 5));
    const roll = rnd(i + 13);
    const listed = roll <= 0.9;
    const sectorIndex = i % 4;
    const positions = Array.from(
      { length: sectorIndex === 0 ? 3 : 2 },
      (_, position) => position,
    ).filter((position) => rnd(i * 5 + position + 3) > 0.64);
    return {
      index: i,
      sectorIndex,
      status,
      daysInStatus,
      daysSinceCreated,
      destinationIndex: listed
        ? Math.min(
            Math.floor((roll / 0.9) * VISUAL_DESTINATIONS.length),
            VISUAL_DESTINATIONS.length - 1,
          )
        : null,
      destinationOther: listed ? null : pick(REQUEST_OTHER_DESTINATIONS, i),
      // A quantidade usa o índice da linha DEPOIS do filtro, como o `.filter().map((it, j) => …)` do protótipo.
      items: positions.map((position, line) => ({
        position,
        quantity: 1 + Math.floor(rnd(i * 3 + line) * 30),
      })),
      commentCount:
        status === "cancelled"
          ? 0
          : Math.floor(rnd(i + 17) * 4) * (rnd(i + 19) > 0.5 ? 1 : 0),
      description: pick(REQUEST_DESCRIPTIONS, i * 7),
      creator: personAt(Math.floor(rnd(i + 23) * 4)),
      mover: personAt(i + 2),
      closer: personAt(i + 4),
      createdTime: clockAt(i + 29, 6),
    };
  });
}

/** O instante "HH:MM" (São Paulo) de `daysAgo` dias antes de hoje, nunca depois de `now` menos um minuto. */
function instant(now: Date, daysAgo: number, hhmm: string): Date {
  const at = new Date(`${saoPauloDate(now, -daysAgo)}T${hhmm}:00-03:00`);
  return at.getTime() >= now.getTime()
    ? new Date(now.getTime() - MINUTE_MS)
    : at;
}

async function seedRequests(
  db: SeedDb,
  ctx: StateContext,
  count: number,
): Promise<void> {
  const users = {} as Record<PersonKey, string>;
  for (const key of PEOPLE) {
    users[key] = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
  }
  // Os itens de cada setor, na ordem do cadastro: a `position` do gerador indexa esta lista.
  const sectors: { id: string; items: string[] }[] = [];
  for (const { name } of VISUAL_SECTORS) {
    const id = await sectorIdByName(db, name);
    const rows = await db
      .select({ id: item.id })
      .from(item)
      .where(eq(item.sectorId, id))
      .orderBy(item.sortOrder, item.id);
    sectors.push({ id, items: rows.map((row) => row.id) });
  }
  const destinationIds = new Map(
    (
      await db
        .select({ id: destination.id, name: destination.name })
        .from(destination)
    ).map((row) => [row.name, row.id]),
  );

  for (const row of protoRequests(count)) {
    const sector = pick(sectors, row.sectorIndex);
    const createdClock =
      row.daysSinceCreated === row.daysInStatus &&
      row.createdTime > LATEST_CREATED_CLOCK
        ? LATEST_CREATED_CLOCK
        : row.createdTime;
    const createdAt = instant(ctx.now, row.daysSinceCreated, createdClock);
    const changed = instant(ctx.now, row.daysInStatus, STATUS_CLOCK);
    const statusChangedAt =
      changed.getTime() < createdAt.getTime() ? createdAt : changed;

    const destinationName =
      row.destinationIndex === null
        ? null
        : pick(VISUAL_DESTINATIONS, row.destinationIndex);
    const destinationId =
      destinationName === null ? undefined : destinationIds.get(destinationName);
    if (destinationName !== null && destinationId === undefined) {
      throw new Error(`destino ${destinationName} não existe`);
    }
    // Sem `events`: a fixture exige status_changed_at = created_at para "requested", e o protótipo tem
    // solicitadas com `dis` menor que `created`. A linha do tempo é gravada abaixo, à mão.
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: users[row.creator],
      ...(destinationId === undefined
        ? { destinationOther: row.destinationOther ?? "" }
        : { destinationId }),
      description: row.description,
      status: row.status,
      createdAt,
      statusChangedAt,
      events: false,
    });

    const move = (
      from: RequestStatus | null,
      to: RequestStatus,
      by: PersonKey,
      at: Date,
    ) =>
      insertRequestEvent(db, {
        requestId: created.id,
        fromStatus: from,
        toStatus: to,
        changedBy: users[by],
        changedAt: at,
      });
    await move(null, "requested", row.creator, createdAt);
    if (row.status === "in_transit") {
      await move("requested", "in_transit", row.mover, statusChangedAt);
    }
    if (row.status === "delivered") {
      const middle = new Date(
        createdAt.getTime() +
          Math.floor((statusChangedAt.getTime() - createdAt.getTime()) / 2),
      );
      await move("requested", "in_transit", row.mover, middle);
      await move("in_transit", "delivered", row.closer, statusChangedAt);
    }
    if (row.status === "cancelled") {
      const cancelled = await move(
        "requested",
        "cancelled",
        row.mover,
        statusChangedAt,
      );
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: users[row.mover],
        body: pick(REQUEST_REASONS, row.index),
        createdAt: statusChangedAt,
        statusEventId: cancelled.id,
      });
    }

    for (const line of row.items) {
      const itemId = sector.items[line.position];
      if (itemId === undefined) {
        throw new Error(
          `o setor ${pick(VISUAL_SECTORS, row.sectorIndex).name} não tem o item ${line.position + 1}`,
        );
      }
      await insertRequestItem(db, {
        requestId: created.id,
        itemId,
        quantity: line.quantity,
      });
    }

    for (let j = 0; j < row.commentCount; j++) {
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: users[personAt(row.index + j * 2 + 1)],
        body: pick(REQUEST_COMMENTS, row.index + j),
        createdAt: new Date(
          Math.min(
            createdAt.getTime() + (j + 1) * HOUR_MS,
            ctx.now.getTime() - MINUTE_MS,
          ),
        ),
      });
    }
  }

  // O Box 7 (o quinto destino do vocabulário) é o inativo do protótipo: o "(inativo)" da lista de Destino.
  if (count > 0) {
    await db
      .update(destination)
      .set({ active: false })
      .where(eq(destination.name, pick(VISUAL_DESTINATIONS, 4)));
  }
}

const many: StateSeeder = (db, ctx) =>
  seedRequests(db, ctx, PROTO_REQUESTS);
const few: StateSeeder = (db, ctx) => seedRequests(db, ctx, FEW_REQUESTS);
const empty: StateSeeder = async () => {};

export const SOLICITACOES_STATES: Record<string, StateSeeder> = {
  varias: many,
  poucas: few,
  vazio: empty,
};
```

(`states/index.ts` não muda: o `prefixed("solicitacoes", SOLICITACOES_STATES)` que já existe passa a registrar `solicitacoes:varias`, `solicitacoes:poucas` e `solicitacoes:vazio`.)

- [ ] **Step 9: Rodar e ver passar** — Run: `bunx vitest run test/visual/vocabulary.test.ts test/visual/solicitacoesProto.test.ts test/visual/seed.test.ts` · Expected: PASS. Se o `seed.test.ts` falhar só num caso do bloco "solicitacoes", leia a assinatura que difere (`requestSignatures`/`expectedSignatures`) antes de mexer: a assinatura junta setor, status, dias no status, dia da criação e parada, então aponta o campo errado.

- [ ] **Step 10: Escrever o teste da configuração de tela (falha)**

Em `test/visual/screens.test.ts`: acrescente o import (junto dos outros `screens/*.mjs`, em ordem alfabética, depois de `provas`):

```ts
import solicitacoes from "../../scripts/visual/screens/solicitacoes.mjs";
```

e este bloco no fim do arquivo (o `parses` e o `SCREENS_DIR` já existem lá em cima):

```ts
describe("screens/solicitacoes.mjs", () => {
  const states = Object.entries(solicitacoes.states);
  type Step = {
    kind: string;
    target?: { role?: string; name?: string; css?: string };
    value?: string;
  };
  const appSteps = (name: string) =>
    (solicitacoes.states[name]?.steps?.app ?? []) as Step[];
  const protoSteps = (name: string) =>
    (solicitacoes.states[name]?.steps?.proto ?? []) as Step[];

  // 14 telas por tema, mais os três de 1280 e a sidebar recolhida.
  const SCREENS = [
    "quadro-varias-admin",
    "quadro-poucas-admin",
    "quadro-varias-colega",
    "quadro-celular",
    "quadro-poucas-celular",
    "lista-varias-admin",
    "tabela-varias-admin",
    "tabela-pagina-2",
    "todos-admin",
    "filtros-aberto",
    "filtros-ativos",
    "busca",
    "vazio-admin",
    "vazio-filtros",
  ];

  it("é válida e tem os 32 estados: 14 por tema, os três de 1280 e a sidebar recolhida", () => {
    expect(validateScreen(solicitacoes)).toEqual([]);
    expect(Object.keys(solicitacoes.states).sort()).toEqual(
      [
        ...SCREENS.flatMap((screen) => [
          `${screen}-escuro`,
          `${screen}-claro`,
        ]),
        "quadro-varias-admin-escuro-1280",
        "quadro-varias-admin-claro-1280",
        "quadro-poucas-admin-escuro-1280",
        "sidebar-recolhida-quadro-escuro",
      ].sort(),
    );
  });

  it("cada semente é varias, poucas ou vazio e existe em STATES", () => {
    for (const [name, state] of states) {
      expect(state.seed, name).toMatch(
        /^solicitacoes:(varias|poucas|vazio)$/,
      );
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
    expect(solicitacoes.states["quadro-poucas-admin-claro"]?.seed).toBe(
      "solicitacoes:poucas",
    );
    expect(solicitacoes.states["vazio-filtros-escuro"]?.seed).toBe(
      "solicitacoes:vazio",
    );
    expect(solicitacoes.states["tabela-pagina-2-claro"]?.seed).toBe(
      "solicitacoes:varias",
    );
  });

  it("o tema do estado é o do sufixo, e a cópia do protótipo é a do mesmo tema", () => {
    for (const [name, state] of states) {
      const dark = name.includes("-escuro");
      expect(state.theme, name).toBe(dark ? "dark" : "light");
      expect(state.proto, name).toMatch(
        dark ? /-escuro$/ : /-claro$/,
      );
    }
  });

  it("usa só oito das dez cópias do protótipo (não há par de poucas-colega)", () => {
    expect(new Set(states.map(([, state]) => state.proto))).toEqual(
      new Set([
        "varias-admin-escuro",
        "varias-admin-claro",
        "poucas-admin-escuro",
        "poucas-admin-claro",
        "varias-colega-escuro",
        "varias-colega-claro",
        "vazio-admin-escuro",
        "vazio-admin-claro",
      ]),
    );
  });

  it("o admin é a Ana, em /solicitacoes?setor={setor}; o colega é a Carla, em /solicitacoes sem setor", () => {
    for (const [name, state] of states) {
      if (name.startsWith("quadro-varias-colega")) {
        expect(state.person, name).toBe("carla");
        expect(state.path, name).toBe("/solicitacoes");
      } else {
        expect(state.person, name).toBe("ana");
        expect(state.path, name).toMatch(/^\/solicitacoes\?setor=/);
      }
    }
  });

  it("1280 só no Quadro de várias e de poucas; 390 só nos dois do celular; a paginação numerada só a 1440", () => {
    expect(
      states.filter(([, state]) => state.sizes?.includes(1280)).map(([n]) => n),
    ).toEqual([
      "quadro-varias-admin-escuro-1280",
      "quadro-varias-admin-claro-1280",
      "quadro-poucas-admin-escuro-1280",
    ]);
    for (const name of [
      "quadro-varias-admin-escuro-1280",
      "quadro-varias-admin-claro-1280",
      "quadro-poucas-admin-escuro-1280",
    ]) {
      expect(solicitacoes.states[name]?.sizes, name).toEqual([1280]);
    }
    for (const theme of ["escuro", "claro"]) {
      expect(solicitacoes.states[`quadro-celular-${theme}`]?.sizes).toEqual([
        390,
      ]);
      expect(
        solicitacoes.states[`quadro-poucas-celular-${theme}`]?.sizes,
      ).toEqual([390]);
      expect(solicitacoes.states[`tabela-pagina-2-${theme}`]?.sizes).toEqual([
        1440,
      ]);
    }
  });

  it("quadro-celular: os dois lados clicam em Quadro (link no app, botão no protótipo), sem equivalence", () => {
    for (const name of [
      "quadro-celular-escuro",
      "quadro-poucas-celular-claro",
    ]) {
      expect(appSteps(name)[0]).toEqual({
        kind: "click",
        target: { role: "link", name: "Quadro", exact: true },
      });
      expect(protoSteps(name)[0]).toEqual({
        kind: "click",
        target: { role: "button", name: "Quadro", exact: true },
      });
      expect(solicitacoes.states[name]?.equivalence).toBeUndefined();
    }
  });

  it("lista e tabela: o app chega pela URL, o protótipo clica a visão, e a equivalência está declarada", () => {
    expect(solicitacoes.states["lista-varias-admin-escuro"]?.path).toContain(
      "visao=lista",
    );
    expect(solicitacoes.states["tabela-varias-admin-claro"]?.path).toContain(
      "visao=tabela",
    );
    for (const [name, label] of [
      ["lista-varias-admin-escuro", "Lista"],
      ["tabela-varias-admin-claro", "Tabela"],
    ] as const) {
      expect(appSteps(name)).toEqual([]);
      expect(protoSteps(name)[0]?.target).toEqual({
        role: "button",
        name: label,
        exact: true,
      });
      expect(solicitacoes.states[name]?.equivalence).toBeTruthy();
    }
  });

  it("tabela-pagina-2 usa 'Todos os setores' (76 linhas: o ULD sozinho tem 19 e não passa de 20) e a URL traz a página 2", () => {
    const state = solicitacoes.states["tabela-pagina-2-escuro"];
    expect(state?.path).toBe(
      "/solicitacoes?setor=todos&visao=tabela&pagina=2",
    );
    expect(appSteps("tabela-pagina-2-escuro")).toEqual([]);
    const names = protoSteps("tabela-pagina-2-escuro")
      .filter((step) => step.kind === "click")
      .map((step) => step.target?.name);
    expect(names).toEqual(["Todos", "Tabela", "2"]);
    expect(state?.equivalence).toBeTruthy();
  });

  it("todos-admin: o app clica em 'Todos os setores' (o nome acessível) e o protótipo em 'Todos', nos dois lados", () => {
    for (const theme of ["escuro", "claro"]) {
      const name = `todos-admin-${theme}`;
      expect(appSteps(name)[0]?.target).toEqual({
        role: "radio",
        name: "Todos os setores",
        exact: true,
      });
      expect(protoSteps(name)[0]?.target).toEqual({
        role: "radio",
        name: "Todos",
        exact: true,
      });
      expect(solicitacoes.states[name]?.equivalence).toBeUndefined();
    }
  });

  it("filtros-aberto: os dois lados clicam em Filtros; filtros-ativos: a URL traz status, período e destino e o protótipo escolhe os três e fecha", () => {
    for (const theme of ["escuro", "claro"]) {
      const open = `filtros-aberto-${theme}`;
      expect(appSteps(open)[0]?.target).toEqual({
        role: "button",
        name: "Filtros",
        exact: true,
      });
      expect(protoSteps(open)[0]?.target).toEqual({
        role: "button",
        name: "Filtros",
        exact: true,
      });
      const active = `filtros-ativos-${theme}`;
      const url = new URL(
        solicitacoes.states[active]?.path ?? "",
        "http://app.local",
      );
      expect(url.searchParams.get("status")).toBe("entregue");
      expect(url.searchParams.get("periodo")).toBe("30");
      expect(url.searchParams.get("destino")).toBe("outro");
      expect(appSteps(active)).toEqual([]);
      expect(
        protoSteps(active)
          .filter((step) => step.kind === "click")
          .map((step) => step.target?.name),
      ).toEqual(["Filtros", "Entregue", "30 dias", "Outro", "Fechar filtros"]);
      expect(solicitacoes.states[active]?.equivalence).toBeTruthy();
    }
  });

  it("busca e vazio-filtros: os dois lados digitam o mesmo termo do vocabulário e confirmam com Enter", () => {
    for (const name of [
      "busca-escuro",
      "busca-claro",
      "vazio-filtros-escuro",
      "vazio-filtros-claro",
    ]) {
      const fill = (steps: Step[]) => steps.find((step) => step.kind === "fill");
      expect(fill(appSteps(name))).toEqual(fill(protoSteps(name)));
      expect(fill(appSteps(name))?.value).toBe("doca");
      expect(
        appSteps(name).some(
          (step) => step.kind === "press" && step.key === "Enter",
        ),
      ).toBe(true);
      expect(solicitacoes.states[name]?.equivalence).toBeUndefined();
    }
  });

  it("a sidebar recolhida: o botão tem um nome em cada lado", () => {
    const name = "sidebar-recolhida-quadro-escuro";
    expect(appSteps(name)[0]?.target).toEqual({
      role: "button",
      name: "Alternar menu",
    });
    expect(protoSteps(name)[0]?.target).toEqual({
      role: "button",
      name: "Alternar barra lateral",
    });
    expect(solicitacoes.states[name]?.sizes).toEqual([1440]);
  });

  it("as máscaras são JavaScript que o navegador lê e a tela espera o <main>", () => {
    expect(parses(solicitacoes.masks ?? "")).toBe(true);
    expect(solicitacoes.ready).toBe("main");
  });
});
```

O `Step` desse bloco precisa do campo `key` (o passo `press`): declare `key?: string;` no tipo `Step` do bloco.

- [ ] **Step 11: Rodar e ver falhar** — Run: `bunx vitest run test/visual/screens.test.ts` · Expected: FAIL (os estados de hoje são os 4 antigos `quadro-admin-escuro` etc., com sementes `solicitacoes:quadro-*` que não existem mais em `STATES`).

- [ ] **Step 12: Promover a configuração de tela**

Substitua `scripts/visual/screens/solicitacoes.mjs` inteiro (as máscaras são as do rascunho `.git/sdd/visual-solicitacoes/screen.mjs`, da Etapa 0.6; os estados são os da spec §10.2). Nada de nome de pessoa aqui: as cópias do protótipo já vêm com o vocabulário trocado.

```js
// Configuração da tela Solicitações (handoff #4, refeita): pares do protótipo com pessoas e textos inventados.
// As cópias `proto/<lista>-<perfil>-<tema>.html` (fora do git, feitas pelo proto.mjs com o proto.config.mjs da
// branch) têm as 76 solicitações do mesmo gerador do seed (`solicitacoes:varias`; `poucas` são as 16
// primeiras). O relógio visual (`bun run visual:app`) parte de 27/11/2026 18:00, o dia que o protótipo congela.
//
// Os dois lados falam com nomes diferentes: o seletor de visão é link no app e botão no protótipo; o setor
// "Todos" é "Todos os setores" no app (o nome acessível) e "Todos" no protótipo. Onde só um lado clica, a
// `equivalence` diz como o outro chega ao mesmo estado (o app, pela URL).
//
// A simulação de medida de 40px do celular (como em Passagens) não entra: o passe de pixel (C4) decide por
// estado se precisa, e o desvio T7 (alvos de 44) fica declarado no pixel.md.

/** @typedef {{ suffix: "escuro" | "claro", theme: "dark" | "light" }} Look */

/** @type {readonly Look[]} */
const LOOKS = [
  { suffix: "escuro", theme: "dark" },
  { suffix: "claro", theme: "light" },
];

const SCOPED = "/solicitacoes?setor={setor}";
const OPERATOR = "/solicitacoes";

/** @param {number} ms */
const wait = (ms) => ({ kind: "wait", ms });
/** @param {import("../screen.mjs").Target} target */
const click = (target) => ({ kind: "click", target });
/** A visão no app é um link (Segmented em modo link); no protótipo, um botão. */
const appView = (name) => click({ role: "link", name, exact: true });
const protoView = (name) => click({ role: "button", name, exact: true });
/** O nome acessível do Segmented de setor: "Todos os setores" no app, "Todos" no protótipo. */
const APP_ALL_SECTORS = click({
  role: "radio",
  name: "Todos os setores",
  exact: true,
});
const PROTO_ALL_SECTORS = click({ role: "radio", name: "Todos", exact: true });
const FILTERS = click({ role: "button", name: "Filtros", exact: true });
const SEARCH = { css: 'input[aria-label="Busca"]' };
// Os dois lados digitam o mesmo termo (do vocabulário: está nas descrições e nos destinos) e confirmam com
// Enter (o protótipo filtra no `change`; o app, no debounce).
const TYPE_SEARCH = [
  { kind: "fill", target: SEARCH, value: "doca" },
  { kind: "press", key: "Enter" },
  wait(1500),
];

/**
 * @param {"varias" | "poucas" | "vazio"} list  a semente `solicitacoes:<list>` e a lista da cópia
 * @param {"admin" | "colega"} profile
 * @param {Look} look
 * @param {string} path
 * @param {Partial<import("../screen.mjs").StateConfig>} [extra]
 * @returns {import("../screen.mjs").StateConfig}
 */
function state(list, profile, look, path, extra = {}) {
  return {
    seed: `solicitacoes:${list}`,
    person: profile === "colega" ? "carla" : "ana",
    theme: look.theme,
    path,
    proto: `${list}-${profile}-${look.suffix}`,
    ...extra,
  };
}

// As máscaras (nos dois lados, a união): a sidebar do shell, as imagens (os avatares são por rota no app e
// data URI no protótipo) e o cabeçalho do shell (76px). O `aside` só conta se encosta na borda esquerda.
function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  document.querySelectorAll('[data-slot="sidebar"], img').forEach(add);
  document.querySelectorAll("aside").forEach((el) => {
    if (el.getBoundingClientRect().x < 8) add(el);
  });
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  return out;
}

/** @type {Record<string, import("../screen.mjs").StateConfig>} */
const states = {};

for (const look of LOOKS) {
  /**
   * @param {string} name
   * @param {import("../screen.mjs").StateConfig} config
   */
  const add = (name, config) => {
    states[`${name}-${look.suffix}`] = config;
  };

  // O app abre no Quadro no desktop e na Lista no celular (a URL sem `visao`); o protótipo faz o mesmo.
  add("quadro-varias-admin", state("varias", "admin", look, SCOPED));
  add("quadro-poucas-admin", state("poucas", "admin", look, SCOPED));
  add("quadro-varias-colega", state("varias", "colega", look, OPERATOR));

  // O Quadro no celular (86%, snap): os dois lados clicam em "Quadro". A referência é uma rodada nova do
  // protótipo com o clique (`ref/` não a tem).
  add(
    "quadro-celular",
    state("varias", "admin", look, SCOPED, {
      sizes: [390],
      steps: {
        app: [appView("Quadro"), wait(900)],
        proto: [protoView("Quadro"), wait(600)],
      },
    }),
  );
  add(
    "quadro-poucas-celular",
    state("poucas", "admin", look, SCOPED, {
      sizes: [390],
      steps: {
        app: [appView("Quadro"), wait(900)],
        proto: [protoView("Quadro"), wait(600)],
      },
    }),
  );

  // Lista e Tabela: o app abre pela URL; o protótipo clica a visão.
  add(
    "lista-varias-admin",
    state("varias", "admin", look, `${SCOPED}&visao=lista`, {
      steps: { proto: [protoView("Lista"), wait(600)] },
      equivalence: "o app abre na Lista pela URL (visao=lista); o protótipo clica em Lista",
    }),
  );
  add(
    "tabela-varias-admin",
    state("varias", "admin", look, `${SCOPED}&visao=tabela`, {
      steps: { proto: [protoView("Tabela"), wait(600)] },
      equivalence: "o app abre na Tabela pela URL (visao=tabela); o protótipo clica em Tabela",
    }),
  );
  // O ULD sozinho tem 19 solicitações (cabem na página de 20): a página 2 existe em "Todos os setores" (76).
  // A paginação numerada só aparece a 1440 (no celular o protótipo mostra "Página 2 de 4", sem botão "2").
  add(
    "tabela-pagina-2",
    state(
      "varias",
      "admin",
      look,
      "/solicitacoes?setor=todos&visao=tabela&pagina=2",
      {
        sizes: [1440],
        steps: {
          proto: [
            PROTO_ALL_SECTORS,
            wait(900),
            protoView("Tabela"),
            wait(600),
            protoView("2"),
            wait(900),
          ],
        },
        equivalence:
          "o app abre em Todos os setores, na Tabela, página 2, pela URL; o protótipo clica Todos, Tabela e 2",
      },
    ),
  );

  // "Todos os setores": os dois lados clicam (o chip do setor aparece nos cartões e nas linhas).
  add(
    "todos-admin",
    state("varias", "admin", look, SCOPED, {
      steps: {
        app: [APP_ALL_SECTORS, wait(1500)],
        proto: [PROTO_ALL_SECTORS, wait(900)],
      },
    }),
  );

  // O sheet de filtros aberto: os dois lados clicam em "Filtros" (a pílula no desktop, o círculo no celular).
  add(
    "filtros-aberto",
    state("varias", "admin", look, SCOPED, {
      steps: { app: [FILTERS, wait(1000)], proto: [FILTERS, wait(900)] },
    }),
  );
  // Filtros ativos (pílulas no desktop, selo no círculo do celular): o app abre pela URL; o protótipo escolhe
  // os três no sheet e fecha. `destino=outro` é o "Outro" (a URL não tem como citar um destino da lista).
  add(
    "filtros-ativos",
    state(
      "varias",
      "admin",
      look,
      `${SCOPED}&status=entregue&periodo=30&destino=outro`,
      {
        steps: {
          proto: [
            FILTERS,
            wait(900),
            click({ role: "radio", name: "Entregue", exact: true }),
            wait(500),
            click({ role: "radio", name: "30 dias", exact: true }),
            wait(500),
            click({ role: "radio", name: "Outro", exact: true }),
            wait(500),
            click({ role: "button", name: "Fechar filtros" }),
            wait(900),
          ],
        },
        equivalence:
          "o app abre com status=entregue, periodo=30 e destino=outro na URL; o protótipo escolhe os três no sheet e fecha",
      },
    ),
  );

  // A busca: os dois lados digitam o mesmo termo do vocabulário.
  add(
    "busca",
    state("varias", "admin", look, SCOPED, {
      steps: { app: TYPE_SEARCH, proto: TYPE_SEARCH },
    }),
  );

  // Os vazios: sem nenhuma solicitação, e um filtro sem resultado (a busca num banco vazio).
  add("vazio-admin", state("vazio", "admin", look, SCOPED));
  add(
    "vazio-filtros",
    state("vazio", "admin", look, SCOPED, {
      steps: { app: TYPE_SEARCH, proto: TYPE_SEARCH },
    }),
  );
}

// 1280 (SE-E21): a área útil é 1000 e as colunas do Quadro passam a 340 e rolam.
states["quadro-varias-admin-escuro-1280"] = state(
  "varias",
  "admin",
  LOOKS[0],
  SCOPED,
  { sizes: [1280] },
);
states["quadro-varias-admin-claro-1280"] = state(
  "varias",
  "admin",
  LOOKS[1],
  SCOPED,
  { sizes: [1280] },
);
states["quadro-poucas-admin-escuro-1280"] = state(
  "poucas",
  "admin",
  LOOKS[0],
  SCOPED,
  { sizes: [1280] },
);

// A sidebar recolhida: o conteúdo ocupa a largura toda e o Quadro muda de corte; o botão tem um nome em cada lado.
states["sidebar-recolhida-quadro-escuro"] = state(
  "varias",
  "admin",
  LOOKS[0],
  SCOPED,
  {
    sizes: [1440],
    steps: {
      app: [
        click({ role: "button", name: "Alternar menu" }),
        wait(900),
      ],
      proto: [
        click({ role: "button", name: "Alternar barra lateral" }),
        wait(900),
      ],
    },
  },
);

/** @type {import("../screen.mjs").ScreenConfig} */
const solicitacoes = {
  name: "solicitacoes",
  ready: "main",
  masks: `(${masks})()`,
  states,
};

export default solicitacoes;
```

Notas para quem revisa (o `validateScreen` confere o resto): `lista-varias-admin`, `tabela-varias-admin`, `tabela-pagina-2` e `filtros-ativos` têm passos só no protótipo, por isso levam `equivalence`; os demais com passos têm nos dois lados (nenhum leva `equivalence`). `vazio-filtros` e `busca` clicam e digitam nos dois lados.

- [ ] **Step 13: Rodar e ver passar** — Run: `bunx vitest run test/visual/screens.test.ts` · Expected: PASS (o bloco que lê a pasta inteira valida o `solicitacoes.mjs` pelo nome do arquivo e confere cada semente em `STATES`; o bloco novo confere os 32 estados).

- [ ] **Step 14: Tipos, lint e os cinco arquivos** — Run: `bun run check-types && bun run lint && bunx vitest run test/visual/vocabulary.test.ts test/visual/solicitacoesProto.test.ts test/visual/seed.test.ts test/visual/screens.test.ts test/visual/screen.test.ts` · Expected: verde. Se o Biome reclamar de formatação (as linhas longas do `equivalence` no `.mjs`, a ordem dos imports), rode `bun run format` e confira o `git diff`. Confira que nada ficou apontando para os nomes antigos: `grep -rn "quadro-varias\|quadro-poucas\|quadro-vazio" scripts test src e2e` não devolve nada (a spec e o plano citam `quadro-varias-admin` etc., que são estados de tela, não sementes).

- [ ] **Step 15: Commit** — Mensagem gravada com a ferramenta Write em `.git/sdd/visual-solicitacoes/msg-task-19.txt`:

```text
chore(visual): seed do gerador do protótipo e a configuração de Solicitações

O estado solicitacoes:* passa a reproduzir o gerador do protótipo (76
solicitações com setor i % 4, status, dias no status e desde a criação,
destino, itens, comentários e quem criou), em vez das três de antes:
varias (76), poucas (as 16 primeiras) e vazio. A mudança de status é
sempre ao meio-dia, para os dias no status e a parada darem o valor do
protótipo mesmo com o relógio correndo; o Box 7 fica inativo depois de
inserir, e o resetVariable passa a reativar os destinos.

O vocabulário ganha as 18 descrições, os 6 comentários, os 2 destinos de
texto livre e os 2 motivos (todos inventados). A configuração de tela
sai do rascunho: 32 estados (Quadro, Lista, Tabela, Todos, filtros,
busca e vazios, nos dois temas, mais 1280 e a sidebar recolhida).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add scripts/visual/vocabulary.mjs scripts/visual/seed/world.ts scripts/visual/seed/states/solicitacoes.ts scripts/visual/screens/solicitacoes.mjs test/visual/vocabulary.test.ts test/visual/seed.test.ts test/visual/solicitacoesProto.test.ts test/visual/screens.test.ts && git commit -F .git/sdd/visual-solicitacoes/msg-task-19.txt`

---

### Task 20: E2E da tela refeita (solicitacoes, toque, hidratação e provas de estilo)

**Spec:** §9 (E2E), §7 (interação e acessibilidade), §6.2 a §6.7 (o que as provas conferem), SE-E2, SE-E3, SE-E7, SE-E11, SE-E12, SE-E20, SE-E23 · **Redator:** R10 · **Depende de:** T15, T16, T17, T18, T19

Esta tarefa só escreve testes (Vitest de um helper e Playwright). Nenhum componente muda; por isso **não há entrada nova no
`ui-registry.md`**. Os testes são de caracterização da tela que as Tasks 10 a 19 entregam: devem **passar** na primeira rodada. Se
um falhar, o defeito é da tarefa que o motivou (ou de um seletor documentado em "Dúvidas"); nunca se afrouxa a asserção para o
teste passar: registre o achado e corrija a tarefa dona.

**Files:**
- Modify: `e2e/db.ts` (`forceRequestStatus`)
- Modify: `test/e2eDb.test.ts` (teste do `forceRequestStatus`)
- Modify: `e2e/helpers.ts` (`seedRequestBatch`)
- Modify: `e2e/estilo.ts` (`focusRingVisible`)
- Modify: `e2e/solicitacoes.spec.ts` (imports, constantes e helpers locais, cenários novos (j) a (y); (a) a (i) ficam como estão)
- Modify: `e2e/touch-targets.spec.ts` (um teste novo: Quadro, Tabela e a folha de filtros com os dois Intervalos, a 390)
- Modify: `e2e/hydration.spec.ts` (dois testes novos: (h) Quadro, Lista e Tabela no celular; (i) a folha de filtros aberta no celular)
- Test: os três arquivos Playwright acima e `test/e2eDb.test.ts`

**Interfaces:**
- Consumes (nomes que as tarefas anteriores deixam na tela; ver "Dúvidas" para os que o contrato não fixa):
  - T10 `RequestsPendingArea` (`data-slot="requests-pending-area"`, opacidade `PENDING_OPACITY` = .6 enquanto o servidor responde),
    `ClearRequestFiltersButton` ("Limpar filtros": texto na barra, pílula no vazio), `router.replace` nos filtros.
  - T11 `RequestSearch` (campo com `aria-label="Busca"`, botão "Limpar busca", `maxLength` 80, 15px no desktop e 16px no celular) e
    `ActiveFilterChips` (botões com `aria-label` "Remover filtro {label}: {valor}").
  - T12 `NewRequestDialog trigger="hero"` (um só botão "Nova solicitação"), `Segmented mode="link"` em `<nav aria-label="Visão">` com os
    links "Quadro", "Lista", "Tabela", as notas mono, `cancelledSummary`.
  - T13 `RequestFiltersSheet` (diálogo com o botão "Fechar filtros"; grupos de rádio "Status", "Período", "Entregue em", "Destino",
    "Quem criou", "Item"; `role="switch"` "Só as paradas"; rodapé "Limpar" e "Ver N solicitações"), `RequestFiltersBar` (pílula
    "Filtros" no desktop, círculo "Filtros" no celular, contador "Filtros (N ativos)").
  - T14 trilho do Quadro (`scroll-snap-type: x mandatory`), `RequestColumn` com `bg-column` (a `<section>` com `<h2>` de hoje), o
    `<article>` do cartão, `StatusCircle`, "Carregar mais".
  - T15 `useBoardDrag` (`draggable="true"` no elemento do cartão, `data-drop="valid" | "over"` na coluna, `cursor-grab` só com
    ponteiro fino, `dropClass`), `showUndoToast` com o botão "Desfazer" em `useRequestMove`.
  - T16 `RequestListRow` (link com a descrição como nome acessível), grupos da Lista.
  - T17 `RequestTable` com `role="table"`, `rowgroup`, `row`, `columnheader`, `cell`; 20 por página; `Pagination variant="numbered"`.
  - T18 `EmptyCard` nos vazios (`data-slot="empty-card"`, `<h2>` do título) e o esqueleto.
  - T19 só pelo seed visual; os E2E criam os próprios dados (`e2e/db.ts`).
- Produces (usados só dentro desta tarefa):
  - `forceRequestStatus(db: Db, id: string, status: RequestStatus, now?: Date): Promise<void>` em `e2e/db.ts`.
  - `seedRequestBatch(db: Db, world: { sector: { id: string }; destination: { id: string } }, input: { createdBy: string; count: number; prefix: string; status?: RequestStatus }): Promise<string[]>` em `e2e/helpers.ts`.
  - `focusRingVisible(target: Locator): Promise<boolean>` em `e2e/estilo.ts`.

**Testes existentes que mudam** (levantados com `grep -rln "solicitacoes" e2e` e lendo cada um):
- `e2e/solicitacoes.spec.ts` (a) a (i): **nenhuma asserção muda**. Eles dependem dos rótulos que o contrato manda manter ("Solicitações" `h1`,
  um só "Nova solicitação", `h2` dos vazios e das colunas, `article` por cartão, "Mover para …", o `sr-only` "N solicitações", a URL
  `?visao=quadro`). Se algum quebrar, é regressão das Tasks 12, 14, 16 ou 18.
- `e2e/dashboard.spec.ts:149-175` (Mover pelos botões do Quadro e a URL literal `/solicitacoes?visao=tabela&entrega=7`): não muda; entra na
  rodada de regressão do Step 16.
- `e2e/touch-targets.spec.ts` (o teste "operador…", `?visao=lista` e o diálogo `.first()`): não muda; ganha um teste novo ao lado.
- `e2e/hydration.spec.ts` (b) (`?visao=lista`, `h1: 1`): não muda; ganha (h) e (i).

- [ ] **Step 1: Escrever o teste que falha do helper `forceRequestStatus`**

Em `test/e2eDb.test.ts`, no import de `../e2e/db` acrescente `forceRequestStatus` (ordem alfabética: depois de `countSessionsByEmail`):

```ts
import {
  commentsOf,
  countCorrections,
  countRequestEvents,
  countSessionsByEmail,
  forceRequestStatus,
  handoverItemsOf,
  handoverOf,
  requestByDescription,
  requestOf,
  userIdByEmail,
} from "../e2e/db";
```

E dentro do `describe("helpers das solicitações no E2E", …)`, depois do teste `commentsOf …` (o último do bloco), acrescente:

```ts
  it("forceRequestStatus muda só aquela solicitação, sem criar evento, e lança para um id que não existe", async () => {
    const { sector, ana } = await seed();
    const target = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Alvo",
    });
    const bystander = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Vizinha",
    });

    await forceRequestStatus(db, target.id, "delivered");

    expect((await requestOf(db, target.id))?.status).toBe("delivered");
    expect((await requestOf(db, bystander.id))?.status).toBe("requested");
    // Mexe por fora da tela: nenhum evento novo (só o da criação).
    expect(await countRequestEvents(db, target.id)).toBe(1);

    await expect(
      forceRequestStatus(
        db,
        "00000000-0000-4000-8000-000000000000",
        "cancelled",
      ),
    ).rejects.toThrow("não encontrada");
  });

  it("forceRequestStatus recusa uma data anterior à criação (o banco guarda a regra)", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      createdAt: new Date("2026-11-20T12:00:00Z"),
    });
    await expect(
      forceRequestStatus(
        db,
        created.id,
        "in_transit",
        new Date("2026-11-19T12:00:00Z"),
      ),
    ).rejects.toThrow();
    expect((await requestOf(db, created.id))?.status).toBe("requested");
  });
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run test/e2eDb.test.ts` · Expected: FAIL com "forceRequestStatus is not a function" (ou erro de tipo/import: o nome ainda não é exportado por `e2e/db.ts`).

- [ ] **Step 3: Implementar o helper no `e2e/db.ts`**

Acrescente depois de `countRequestEvents` (e antes de `commentsOf`). O `eq` e o `request` já estão importados no arquivo:

```ts
// Muda o status direto na tabela, sem evento nem autor: simula alguém que mexeu na solicitação por fora da tela que está
// aberta (o conflito do "Desfazer", spec §8). Lança se o id não existe; o banco recusa uma data anterior à criação.
export async function forceRequestStatus(
  db: Db,
  id: string,
  status: RequestStatus,
  now: Date = new Date(),
): Promise<void> {
  const rows = await db
    .update(request)
    .set({ status, statusChangedAt: now })
    .where(eq(request.id, id))
    .returning({ id: request.id });
  if (rows.length !== 1) {
    throw new Error(`Solicitação ${id} não encontrada para mudar o status.`);
  }
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run test/e2eDb.test.ts` · Expected: PASS (os testes novos e os de antes).

- [ ] **Step 5: Helpers de E2E: `seedRequestBatch` e `focusRingVisible`**

`e2e/helpers.ts`: no import de `./db` acrescente `insertRequest` (entre `insertItem` e `insertSector`) e, depois do import de `@/features/handovers/saoPaulo`, o tipo:

```ts
import type { RequestStatus } from "@/lib/requestStatuses";
```

Acrescente no fim do arquivo:

```ts
// Um lote de solicitações do mesmo status (a Tabela paginada e o "Carregar mais" do Quadro): a descrição é "{prefixo} 01",
// "{prefixo} 02"…, a 01 é a mais nova (criada há 1 h) e a última tem `count` horas: nunca passa de 72 h, então não vira "parada".
export async function seedRequestBatch(
  db: Db,
  world: { sector: { id: string }; destination: { id: string } },
  input: {
    createdBy: string;
    count: number;
    prefix: string;
    status?: RequestStatus;
  },
): Promise<string[]> {
  const descriptions: string[] = [];
  for (let index = 1; index <= input.count; index++) {
    const description = `${input.prefix} ${String(index).padStart(2, "0")}`;
    await insertRequest(db, {
      sectorId: world.sector.id,
      createdBy: input.createdBy,
      destinationId: world.destination.id,
      description,
      status: input.status ?? "requested",
      createdAt: ago(index * 3_600_000),
    });
    descriptions.push(description);
  }
  return descriptions;
}
```

`e2e/estilo.ts`: acrescente no fim:

```ts
/**
 * O anel de foco aparece: um `box-shadow` visível (do elemento ou do `::after`) ou um contorno com largura. Sem foco devolve
 * `false`. É a prova genérica (qualquer anel conta); a cor e a largura de cada peça são do `themeContrast` e do `hasRing`.
 */
export async function focusRingVisible(target: Locator): Promise<boolean> {
  return target.evaluate((element) => {
    const visibleShadow = (shadow: string) =>
      shadow !== "none" &&
      shadow
        .replaceAll("rgba(0, 0, 0, 0) 0px 0px 0px 0px", "")
        .replace(/[,\s]/g, "") !== "";
    const own = getComputedStyle(element);
    const after = getComputedStyle(element, "::after");
    return (
      visibleShadow(own.boxShadow) ||
      visibleShadow(after.boxShadow) ||
      (own.outlineStyle !== "none" && Number.parseFloat(own.outlineWidth) > 0)
    );
  });
}
```

Run: `bun run check-types` · Expected: sem erros.

- [ ] **Step 6: `e2e/solicitacoes.spec.ts`: imports, constantes e helpers locais**

Troque o bloco de imports de `./db` e acrescente os dois novos (o resto do cabeçalho do arquivo fica):

```ts
import {
  buildInviteUrl,
  commentsOf,
  countRequestEvents,
  E2E_BASE_URL,
  forceRequestStatus,
  handoverOf,
  insertDestination,
  insertHandover,
  insertInvite,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertRequestItem,
  insertSector,
  insertShift,
  insertUser,
  openE2eDb,
  requestByDescription,
  requestOf,
} from "./db";
import {
  contrastOf,
  focusRingVisible,
  setStoredTheme,
  tokenColor,
} from "./estilo";
import { seedRequestBatch, signUpAdmin } from "./helpers";
```

No fim do arquivo (depois do teste (i)), acrescente o bloco de apoio dos cenários novos:

```ts
// ------------------------------------------------------------------ apoio dos cenários da tela refeita (j) a (y)

const DESKTOP = { width: 1440, height: 900 } as const;
const MID = { width: 1280, height: 900 } as const;
const PHONE = { width: 390, height: 844 } as const;

const FILTERS_BUTTON = /^Filtros/;

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("o elemento não tem caixa na página");
  return box;
}

/** A caixa depois que a animação de entrada acaba (duas medidas iguais seguidas). */
async function settledBox(locator: Locator) {
  let previous = await boxOf(locator);
  for (let attempt = 0; attempt < 30; attempt++) {
    await locator.page().waitForTimeout(100);
    const current = await boxOf(locator);
    if (
      Math.abs(current.x - previous.x) < 0.1 &&
      Math.abs(current.y - previous.y) < 0.1 &&
      Math.abs(current.width - previous.width) < 0.1 &&
      Math.abs(current.height - previous.height) < 0.1
    ) {
      return current;
    }
    previous = current;
  }
  return previous;
}

function near(actual: number, expected: number, label: string, tolerance = 1) {
  expect
    .soft(
      Math.abs(actual - expected),
      `${label}: ${actual.toFixed(1)} (esperado ${expected} ±${tolerance})`,
    )
    .toBeLessThanOrEqual(tolerance);
}

/** O sheet de filtros: o diálogo que tem o "Fechar filtros" (o diálogo "Nova solicitação" nunca tem). */
function filtersSheet(page: Page): Locator {
  return page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Fechar filtros" }),
  });
}

/** Uma opção de um grupo do sheet (Status, Período, Entregue em, Destino, Quem criou, Item). */
function optionOf(sheet: Locator, group: string, name: string): Locator {
  return sheet
    .getByRole("radiogroup", { name: group })
    .getByRole("radio", { name, exact: true });
}

/** O elemento arrastável do cartão: o que leva `draggable="true"` e contém o link com a descrição. */
function draggableOf(page: Page, description: string): Locator {
  return page.locator('[draggable="true"]', {
    has: page.getByRole("link", { name: description, exact: true }),
  });
}

/** Sem foco: sem anel. Com foco pelo teclado: anel (`:focus-visible` só vale depois de uma tecla). */
async function expectFocusRing(
  page: Page,
  focusable: Locator,
  what: string,
) {
  await page.keyboard.press("Tab");
  await focusable.evaluate((element) => (element as HTMLElement).blur());
  await expect
    .poll(() => focusRingVisible(focusable), { message: `${what}: sem foco` })
    .toBe(false);
  await focusable.focus();
  await expect
    .poll(() => focusRingVisible(focusable), { message: `${what}: com foco` })
    .toBe(true);
}

// Uma solicitação em cada status (a Cancelada fica de fora do Quadro, mas entra na Lista), todas do mesmo autor e destino.
// As descrições levam o mesmo `tag`: buscar por ele acha o grupo todo, e cada descrição sozinha é única.
async function seedOnePerStatus(world: World, author: { id: string }) {
  const tag = unique();
  const descriptions = {
    requested: `Repor fita ${tag}`,
    in_transit: `Levar redes ${tag}`,
    delivered: `Trocar lacres ${tag}`,
    cancelled: `Pedido repetido ${tag}`,
  };
  const common = {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
  };
  const requested = await insertRequest(db, {
    ...common,
    description: descriptions.requested,
    createdAt: ago(2 * HOUR_MS),
  });
  const inTransit = await insertRequest(db, {
    ...common,
    description: descriptions.in_transit,
    status: "in_transit",
    createdAt: ago(5 * HOUR_MS),
    statusChangedAt: ago(HOUR_MS),
  });
  const delivered = await insertRequest(db, {
    ...common,
    description: descriptions.delivered,
    status: "delivered",
    createdAt: ago(6 * HOUR_MS),
    statusChangedAt: ago(2 * HOUR_MS),
  });
  const cancelled = await insertRequest(db, {
    ...common,
    description: descriptions.cancelled,
    status: "cancelled",
    cancelReason: "Pedido duplicado",
    createdAt: ago(7 * HOUR_MS),
    statusChangedAt: ago(3 * HOUR_MS),
  });
  return {
    tag,
    descriptions,
    ids: {
      requested: requested.id,
      in_transit: inTransit.id,
      delivered: delivered.id,
      cancelled: cancelled.id,
    },
  };
}

// O Quadro vazio de dados mais o operador já dentro: o começo de quase todo cenário.
async function openBoardAsOperator(page: Page, viewport: { width: number; height: number }) {
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await seedOnePerStatus(world, bruno);
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(viewport);
  return { world, bruno, seeded };
}
```

Run: `bun run check-types` · Expected: sem erros (o `HOUR_MS`, `ago`, `unique`, `seedSector`, `signUpOperator` e `World` já existem no arquivo; as funções e constantes novas ainda não são usadas, e o Biome só avisa `noUnusedVariables` até o Step 12; faça o `lint` só no Step 17).

- [ ] **Step 7: Cenários (j), (k), (l): o filtro vale na hora, a lista a .6, a pílula remove só o seu**

Acrescente depois do bloco de apoio:

```ts
test("(j) o filtro vale na hora, sem 'Aplicar filtros': o sheet escolhe, a URL segue, o contador aparece e 'Ver N' é o total do servidor", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await expect(trigger).toHaveAccessibleName("Filtros");
  await trigger.click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();

  // Nenhum botão "Aplicar" em lugar nenhum, e "Limpar" começa desligado (sem filtro).
  await expect(page.getByRole("button", { name: /Aplicar/ })).toHaveCount(0);
  const clear = sheet.getByRole("button", { name: "Limpar", exact: true });
  await expect(clear).toHaveAttribute("aria-disabled", "true");
  // Sem `visao=` o rodapé traria os dois rótulos; com `visao=quadro` há um só: a soma das três colunas.
  await expect(
    sheet.getByRole("button", { name: "Ver 3 solicitações" }),
  ).toBeVisible();

  await optionOf(sheet, "Status", "Em separação / Trânsito").click();
  await expect(page).toHaveURL(/status=transito/);
  expect(new URL(page.url()).searchParams.get("visao")).toBe("quadro");
  // O sheet continua aberto, "Limpar" liga e o "Ver N" é o do servidor para o filtro novo.
  await expect(sheet).toBeVisible();
  await expect(clear).not.toHaveAttribute("aria-disabled", "true");
  await expect(
    sheet.getByRole("button", { name: "Ver 1 solicitação" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toHaveAccessibleName("Filtros (1 ativo)");
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole("button", {
      name: "Remover filtro Status: Em separação / Trânsito",
    }),
  ).toBeVisible();
  await expect
    .poll(() => columnTotal(columnOf(page, "Em separação / Trânsito")))
    .toBe(1);
  await expect.poll(() => columnTotal(columnOf(page, "Solicitada"))).toBe(0);
  await expect(
    cardOf(columnOf(page, "Em separação / Trânsito"), seeded.descriptions.in_transit),
  ).toBeVisible();

  // "Limpar" do sheet volta ao padrão e mantém a visão.
  await trigger.click();
  await sheet.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("status"))
    .toBeNull();
  expect(new URL(page.url()).searchParams.get("visao")).toBe("quadro");
  await expect(trigger).toHaveAccessibleName("Filtros");
});

test("(k) a escolha aparece na hora e a lista fica a .6 até a resposta; o 'Ver N' só muda quando o servidor responde", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  // O servidor "demora": só a resposta RSC de /solicitacoes espera o teste soltar.
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === "/solicitacoes",
    async (route) => {
      if (route.request().headers().rsc === "1") await gate;
      await route.continue();
    },
  );

  await page.getByRole("button", { name: FILTERS_BUTTON }).click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();
  const delivered = optionOf(sheet, "Status", "Entregue");
  await delivered.click();

  // Na hora: o chip já está marcado, a URL ainda é a de antes, a lista está a .6 e o "Ver N" ainda é o do filtro antigo.
  await expect(delivered).toBeChecked();
  expect(page.url()).not.toContain("status=");
  const pending = page.locator('[data-slot="requests-pending-area"]');
  await expect(pending).toHaveCount(1);
  await expect(pending).toHaveCSS("opacity", "0.6");
  await expect(
    sheet.getByRole("button", { name: "Ver 3 solicitações" }),
  ).toBeVisible();

  release();
  await expect(page).toHaveURL(/status=entregue/);
  await expect(pending).toHaveCSS("opacity", "1");
  await expect(
    sheet.getByRole("button", { name: "Ver 1 solicitação" }),
  ).toBeVisible();
});

test("(l) a pílula remove só o seu filtro; 'Limpar filtros' mantém visão e setor; nenhum dos dois cresce o histórico", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  await seedSector(); // um segundo setor ativo: o seletor aparece
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await seedOnePerStatus(world, bruno);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);

  const base = `/solicitacoes?visao=lista&setor=${world.sector.id}`;
  await page.goto(
    `${base}&status=abertas&periodo=30&destino=${world.destination.id}`,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await expect(trigger).toHaveAccessibleName("Filtros (3 ativos)");
  const statusPill = page.getByRole("button", {
    name: "Remover filtro Status: Abertas",
  });
  const periodPill = page.getByRole("button", {
    name: "Remover filtro Período: Últimos 30 dias",
  });
  const destinationPill = page.getByRole("button", {
    name: `Remover filtro Destino: ${world.destination.name}`,
  });
  for (const pill of [statusPill, periodPill, destinationPill]) {
    await expect(pill).toBeVisible();
  }

  // Remover o Período: sobram Status e Destino, a visão e o setor ficam, e o histórico do navegador não cresce.
  const historyBefore = await page.evaluate(() => history.length);
  await periodPill.click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("periodo"))
    .toBeNull();
  const params = new URL(page.url()).searchParams;
  expect(params.get("status")).toBe("abertas");
  expect(params.get("destino")).toBe(world.destination.id);
  expect(params.get("visao")).toBe("lista");
  expect(params.get("setor")).toBe(world.sector.id);
  await expect(periodPill).toHaveCount(0);
  await expect(trigger).toHaveAccessibleName("Filtros (2 ativos)");
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);

  // Foco visível na pílula que sobrou (foco por contorno).
  await expectFocusRing(page, statusPill, "pílula de filtro ativo");

  // "Limpar filtros": replace, a visão e o setor ficam, e a Lista volta a ter os quatro grupos.
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page).toHaveURL(
    `/solicitacoes?visao=lista&setor=${world.sector.id}`,
  );
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);
  await expect(
    columnOf(page, "Cancelada").getByRole("link", {
      name: seeded.descriptions.cancelled,
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Setor" })).toBeVisible();
});
```

- [ ] **Step 8: Cenários (m), (n), (o): busca, sheet no desktop e sheet no celular**

```ts
test("(m) busca: um commit só depois da digitação, o X limpa na hora, o teto é 80, não conta como filtro e faz aparecer 'Limpar filtros'", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  const rscSearches: string[] = [];
  page.on("request", (request) => {
    if (request.headers().rsc === "1" && request.url().includes("busca=")) {
      rscSearches.push(decodeURIComponent(request.url()));
    }
  });
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const search = page.getByLabel("Busca", { exact: true });
  await expect(search).toHaveCSS("font-size", "15px");
  const needle = `fita ${seeded.tag}`;
  // Digita devagar (menos que o debounce entre as teclas): nenhuma consulta com a palavra pela metade.
  await search.pressSequentially(needle, { delay: 25 });
  await expect(search).toHaveValue(needle);
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBe(needle);
  expect(
    rscSearches.every((url) => url.includes(needle)),
    "nenhuma consulta com o termo incompleto",
  ).toBe(true);
  await expect.poll(() => columnTotal(columnOf(page, "Solicitada"))).toBe(1);
  await expect
    .poll(() => columnTotal(columnOf(page, "Em separação / Trânsito")))
    .toBe(0);

  // A busca não conta no contador (o botão segue "Filtros"), mas "Limpar filtros" aparece.
  await expect(
    page.getByRole("button", { name: FILTERS_BUTTON }),
  ).toHaveAccessibleName("Filtros");
  const clearAll = page.getByRole("button", { name: "Limpar filtros" });
  await expect(clearAll).toBeVisible();

  // O X zera o campo na hora e a URL logo depois, sem empilhar histórico.
  const historyBefore = await page.evaluate(() => history.length);
  await page.getByRole("button", { name: "Limpar busca" }).click();
  await expect(search).toHaveValue("");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBeNull();
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);
  await expect(clearAll).toHaveCount(0);

  // O teto de 80: digitar mais do que isso para no 80.
  await expect(search).toHaveAttribute("maxlength", "80");
  await search.pressSequentially("x".repeat(90));
  expect((await search.inputValue()).length).toBe(80);

  // "Limpar filtros" (a busca vale) zera o campo e a URL.
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(search).toHaveValue("");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("busca"))
    .toBeNull();
});

test("(n) desktop: o sheet ancora embaixo, centrado e com 640; Intervalo abre a última semana e não corta em 93 dias; 'Só as paradas' liga na hora", async ({
  page,
}) => {
  test.slow();
  const { world } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await trigger.click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();

  // Pele larga (SE-E3): 640, centrada na janela, encostada embaixo, nunca mais alta que a janela menos 48.
  const box = await settledBox(sheet);
  near(box.width, 640, "largura do sheet");
  near(box.x + box.width / 2, DESKTOP.width / 2, "centrado na janela");
  near(box.y + box.height, DESKTOP.height, "encostado embaixo");
  expect(box.height).toBeLessThanOrEqual(DESKTOP.height - 48 + 1);

  // Período: Intervalo aplica a última semana e mostra os cartões De e Até.
  await optionOf(sheet, "Período", "Intervalo").click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  const params = new URL(page.url()).searchParams;
  expect(params.get("de")).toBe(addDays(world.today, -6));
  expect(params.get("ate")).toBe(world.today);
  const from = sheet.getByLabel("De", { exact: true });
  await expect(from).toBeVisible();
  await expect(sheet.getByLabel("Até", { exact: true })).toBeVisible();

  // Sem o teto de 93 dias de Passagens: 200 dias atrás vai para a URL como foi digitado.
  const farBack = addDays(world.today, -200);
  await from.fill(farBack);
  await expect(page).toHaveURL(new RegExp(`de=${farBack}`));

  // Entregue em: o mesmo, com os rótulos próprios.
  await optionOf(sheet, "Entregue em", "Intervalo").click();
  await expect(page).toHaveURL(/entrega=intervalo/);
  const delivery = new URL(page.url()).searchParams;
  expect(delivery.get("entrega_de")).toBe(addDays(world.today, -6));
  expect(delivery.get("entrega_ate")).toBe(world.today);
  await expect(sheet.getByLabel("Entregue de", { exact: true })).toBeVisible();
  await expect(sheet.getByLabel("Entregue até", { exact: true })).toBeVisible();

  // "Só as paradas": o interruptor marca na hora e a URL leva `parada=1`.
  const stale = sheet.getByRole("switch", { name: "Só as paradas" });
  await stale.click();
  await expect(stale).toBeChecked();
  await expect(page).toHaveURL(/parada=1/);

  // Foco visível nos chips do sheet.
  await expectFocusRing(
    page,
    optionOf(sheet, "Status", "Entregue"),
    "chip de status do sheet",
  );

  // Esc fecha e o foco volta ao gatilho; os filtros somados não deixam resultado, e o vazio oferece "Limpar filtros".
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Nenhuma solicitação com esses filtros.",
    }),
  ).toBeVisible();
  await page
    .locator('[data-slot="empty-card"]')
    .getByRole("button", { name: "Limpar filtros" })
    .click();
  await expect(page).toHaveURL(BOARD_URL);
});

test("(o) celular (390): o sheet ocupa a largura toda até 88% da altura, o véu e o Esc fecham, a busca e as datas têm 16px e o 'Ver N' é o da Lista", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, PHONE);
  // Sem `visao`: o celular abre na Lista, mas Quadro e Lista estão os dois no DOM (rótulos de "Ver N" por CSS).
  await page.goto("/solicitacoes");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const search = page.getByLabel("Busca", { exact: true });
  await expect(search).toHaveCSS("font-size", "16px");
  await search.focus();
  await expect(search).toHaveCSS("font-size", "16px");
  await search.blur();

  // No celular só o círculo "Filtros" é visível (a pílula do desktop é `max-md:hidden`).
  const trigger = page.getByRole("button", { name: FILTERS_BUTTON });
  await expect(trigger).toHaveCount(1);
  await trigger.click();
  const sheet = filtersSheet(page);
  await expect(sheet).toBeVisible();

  const box = await settledBox(sheet);
  near(box.width, PHONE.width, "largura do sheet no celular");
  near(box.y + box.height, PHONE.height, "encostado embaixo");
  expect(box.height).toBeLessThanOrEqual(PHONE.height * 0.88 + 1);
  const close = await boxOf(
    sheet.getByRole("button", { name: "Fechar filtros" }),
  );
  expect(Math.round(close.width)).toBeGreaterThanOrEqual(44);
  expect(Math.round(close.height)).toBeGreaterThanOrEqual(44);

  // "Limpar" desligado sem filtro (.45, não navega); "Ver N" é o da Lista (quatro totais), não o do Quadro.
  const clear = sheet.getByRole("button", { name: "Limpar", exact: true });
  await expect(clear).toHaveAttribute("aria-disabled", "true");
  await expect(clear).toHaveCSS("opacity", "0.45");
  const urlBefore = page.url();
  await clear.click({ force: true });
  await page.waitForTimeout(400);
  expect(page.url(), "'Limpar' sem filtro não navega").toBe(urlBefore);
  await expect(
    sheet.getByRole("button", { name: "Ver 4 solicitações" }),
  ).toBeVisible();

  // Intervalo: os dois campos de data, de 16px (o iOS não dá zoom).
  await optionOf(sheet, "Período", "Intervalo").click();
  const dates = sheet.locator('input[type="date"]:visible');
  await expect(dates).toHaveCount(2);
  for (const field of await dates.all()) {
    await expect(field).toHaveCSS("font-size", "16px");
  }

  // Esc fecha e devolve o foco; o véu acima do sheet também fecha.
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(195, 24);
  await expect(sheet).toBeHidden();

  // Largo, o mesmo HTML mostra o rótulo do Quadro (a soma dos três totais): a escolha é CSS, o render não lê largura.
  await page.setViewportSize(DESKTOP);
  await page.getByRole("button", { name: FILTERS_BUTTON }).click();
  await expect(
    filtersSheet(page).getByRole("button", { name: "Ver 3 solicitações" }),
  ).toBeVisible();
});
```

Nota de formatação: o `bun run format` do Step 17 reflui as linhas longas (por exemplo a de `rscSearches.every(…)`); não é preciso quebrá-las à mão agora.

- [ ] **Step 9: Cenários (p), (q), (r), (s): arrastar, "Desfazer", conflito, ponteiro grosso e o contorno**

```ts
test("(p) desktop: arrastar o cartão para outra coluna muda o status na hora, com 'Desfazer'; a mesma coluna não faz nada; de Entregue volta a Solicitada", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const description = seeded.descriptions.requested;
  const statusOf = async (id: string) => (await requestOf(db, id))?.status;

  // O link esticado e o ↗ nunca são arrastáveis sozinhos (o clique sem arrasto continua abrindo o preview).
  const card = cardOf(requested, description);
  await expect(
    card.getByRole("link", { name: description, exact: true }),
  ).toHaveAttribute("draggable", "false");
  await expect(
    card.getByRole("link", { name: /^Abrir página completa de / }),
  ).toHaveAttribute("draggable", "false");

  // Soltar na própria coluna não faz nada (nem evento, nem toast de "movida").
  await draggableOf(page, description).dragTo(requested);
  await page.waitForTimeout(700);
  expect(await statusOf(seeded.ids.requested)).toBe("requested");
  expect(await countRequestEvents(db, seeded.ids.requested)).toBe(1);
  await expect(text(page, /movida para/)).toHaveCount(0);

  // Solicitada -> Em separação: o cartão muda de coluna antes da resposta e o toast oferece "Desfazer".
  await draggableOf(page, description).dragTo(transit);
  await expect(cardOf(transit, description)).toBeVisible();
  await expect(cardOf(requested, description)).toHaveCount(0);
  await expect(
    text(page, `“${description}” movida para Em separação / Trânsito.`),
  ).toBeVisible();
  await expect
    .poll(() => statusOf(seeded.ids.requested))
    .toBe("in_transit");

  // "Desfazer" move de volta ao status anterior, e o movimento de desfazer não oferece outro "Desfazer".
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(cardOf(requested, description)).toBeVisible();
  await expect(cardOf(transit, description)).toHaveCount(0);
  await expect
    .poll(() => statusOf(seeded.ids.requested))
    .toBe("requested");
  await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);
  // Criada + movida + desfeita: três eventos (a linha do tempo guarda as duas mudanças).
  await expect
    .poll(() => countRequestEvents(db, seeded.ids.requested))
    .toBe(3);

  // De Entregue pode voltar a Solicitada (moveTargets): o cartão arrastado reabre.
  const done = seeded.descriptions.delivered;
  await draggableOf(page, done).dragTo(requested);
  await expect(cardOf(requested, done)).toBeVisible();
  await expect.poll(() => statusOf(seeded.ids.delivered)).toBe("requested");
});

test("(q) o 'Desfazer' de um movimento por botão e o conflito: se o status mudou de novo no servidor, cai na mensagem de sempre", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const delivered = columnOf(page, "Entregue");
  const description = seeded.descriptions.requested;
  const statusOf = async () =>
    (await requestOf(db, seeded.ids.requested))?.status;

  // Pelo botão também há "Desfazer" (SO-D15).
  await cardOf(requested, description)
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect(cardOf(transit, description)).toBeVisible();
  await expect.poll(statusOf).toBe("in_transit");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(cardOf(requested, description)).toBeVisible();
  await expect.poll(statusOf).toBe("requested");

  // Outra pessoa leva a solicitação a Entregue por fora da tela; o "Desfazer" do movimento seguinte vira conflito.
  await cardOf(requested, description)
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect.poll(statusOf).toBe("in_transit");
  await forceRequestStatus(db, seeded.ids.requested, "delivered");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(
    text(page, /Não foi possível mover .*Esta solicitação mudou para Entregue/),
  ).toBeVisible();
  // O banco não foi tocado pelo desfazer, e a tela se corrige: o cartão aparece em Entregue.
  expect(await statusOf()).toBe("delivered");
  await expect(cardOf(delivered, description)).toBeVisible();
  await expect(cardOf(requested, description)).toHaveCount(0);
});

test("(r) ponteiro grosso não arrasta: o cartão fica onde está e 'Mover para…' continua o caminho", async ({
  page,
}) => {
  test.slow();
  // A mídia do ponteiro só se lê dentro do `onDragStart`: aqui a tela diz que o ponteiro é grosso.
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query: string) => {
      if (!query.includes("pointer: coarse")) return original(query);
      const stub = {
        matches: true,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      };
      return stub as unknown as MediaQueryList;
    };
  });
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const description = seeded.descriptions.requested;

  await draggableOf(page, description).dragTo(transit);
  await page.waitForTimeout(700);
  expect((await requestOf(db, seeded.ids.requested))?.status).toBe(
    "requested",
  );
  await expect(cardOf(requested, description)).toBeVisible();
  await expect(cardOf(transit, description)).toHaveCount(0);

  // O botão continua funcionando (WCAG 2.5.7: arrastar é só um atalho).
  await cardOf(requested, description)
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect(cardOf(transit, description)).toBeVisible();
  await expect
    .poll(async () => (await requestOf(db, seeded.ids.requested))?.status)
    .toBe("in_transit");
});

test("(s) durante o arrasto só as colunas válidas realçam; a que está embaixo do cartão ganha o fundo e o contorno do status", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requested = columnOf(page, "Solicitada");
  const transit = columnOf(page, "Em separação / Trânsito");
  const delivered = columnOf(page, "Entregue");
  const description = seeded.descriptions.requested;
  const resting = await transit.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );

  const source = draggableOf(page, description);
  const from = await boxOf(source);
  const to = await boxOf(transit);
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    from.x + from.width / 2 + 12,
    from.y + from.height / 2 + 12,
    { steps: 4 },
  );
  await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 10 });

  // Só as duas colunas que o cartão aceita; a de origem não realça.
  await expect(transit).toHaveAttribute("data-drop", "over");
  await expect(delivered).toHaveAttribute("data-drop", "valid");
  await expect(requested).not.toHaveAttribute("data-drop", /.+/);
  await expect(source).toHaveCSS("opacity", "0.4");

  const over = await transit.evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, shadow: style.boxShadow };
  });
  expect(over.background, "o fundo muda na cor do status").not.toBe(resting);
  expect(over.shadow).toContain("inset");
  expect(over.shadow).toContain("0px 0px 0px 2px");
  // A coluna válida sem o cartão em cima traz só o contorno da borda; a de origem, nada.
  const valid = await delivered.evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(valid).toContain("inset");
  expect(valid).toContain("0px 0px 0px 2px");
  const own = await requested.evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(own).not.toContain("inset");

  // Soltar conclui o movimento e limpa o realce.
  await page.mouse.up();
  await expect(cardOf(transit, description)).toBeVisible();
  await expect(page.locator("[data-drop]")).toHaveCount(0);
  await expect
    .poll(async () => (await requestOf(db, seeded.ids.requested))?.status)
    .toBe("in_transit");
});
```

- [ ] **Step 10: Cenários (t) e (u): o operador não vê o seletor de setor; o admin vê, com "Todos" por último**

```ts
test("(t) o operador não vê o seletor de setor, nem com a URL de outro setor", async ({
  page,
}) => {
  test.slow();
  const mine = await seedSector();
  const theirs = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: mine.sector.id,
    name: "Bruno Teste",
  });
  await seedOnePerStatus(mine, bruno);
  await signUpOperator(page, mine.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  for (const path of [
    BOARD_PATH,
    `/solicitacoes?visao=lista&setor=${theirs.sector.id}`,
    "/solicitacoes?visao=tabela&setor=todos",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitações" }),
    ).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Setor" })).toHaveCount(
      0,
    );
  }
  // O setor dele continua sendo o que a tela mostra (a Tabela, mesmo com `setor=todos` na URL, traz só o dele).
  await expect(
    page.getByRole("columnheader", { name: "Setor", exact: true }),
  ).toHaveCount(0);
});

test("(u) o admin vê o seletor com 'Todos' por último; em 'Todos' o cartão mostra o setor e a Tabela ganha a coluna Setor", async ({
  page,
}) => {
  test.slow();
  const a = await seedSector();
  const b = await seedSector();
  const tag = unique();
  const authorA = await insertUser(db, {
    role: "operator",
    sectorId: a.sector.id,
    name: "Bruno Teste",
  });
  const authorB = await insertUser(db, {
    role: "operator",
    sectorId: b.sector.id,
    name: "Carla Teste",
  });
  const descriptionA = `Fita comum ${tag} A`;
  const descriptionB = `Fita comum ${tag} B`;
  await insertRequest(db, {
    sectorId: a.sector.id,
    createdBy: authorA.id,
    destinationId: a.destination.id,
    description: descriptionA,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequest(db, {
    sectorId: b.sector.id,
    createdBy: authorB.id,
    destinationId: b.destination.id,
    description: descriptionB,
    createdAt: ago(3 * HOUR_MS),
  });
  await signUpAdmin(page, db, "Diego Teste");
  await page.setViewportSize(DESKTOP);

  // Num setor só: o seletor aparece, "Todos" é o último, e o cartão não repete o setor.
  await page.goto(
    `/solicitacoes?visao=quadro&setor=${a.sector.id}&busca=${tag}`,
  );
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  const picker = page.getByRole("radiogroup", { name: "Setor" });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("radio").last()).toHaveAccessibleName(
    "Todos os setores",
  );
  const requested = columnOf(page, "Solicitada");
  const cardA = cardOf(requested, descriptionA);
  await expect(cardA).toBeVisible();
  await expect(cardOf(requested, descriptionB)).toHaveCount(0);
  await expect(cardA.getByText(a.sector.name, { exact: true })).toHaveCount(0);

  // Em "Todos" (pelo seletor): a busca fica na URL, os dois cartões aparecem e cada um mostra o próprio setor.
  await picker.getByRole("radio", { name: "Todos os setores" }).click();
  await expect(page).toHaveURL(/setor=todos/);
  expect(new URL(page.url()).searchParams.get("busca")).toBe(tag);
  const cardB = cardOf(columnOf(page, "Solicitada"), descriptionB);
  await expect(cardOf(columnOf(page, "Solicitada"), descriptionA)).toBeVisible();
  await expect(cardB).toBeVisible();
  await expect(
    cardOf(columnOf(page, "Solicitada"), descriptionA).getByText(a.sector.name, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(cardB.getByText(b.sector.name, { exact: true })).toBeVisible();

  // Tabela em "Todos": a coluna Setor existe e cada linha traz o setor.
  await page.goto(`/solicitacoes?visao=tabela&setor=todos&busca=${tag}`);
  await expect(
    page.getByRole("columnheader", { name: "Setor", exact: true }),
  ).toBeVisible();
  const rows = page
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(2);
  await expect(
    rows.filter({ hasText: descriptionA }).getByText(a.sector.name, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    rows.filter({ hasText: descriptionB }).getByText(b.sector.name, {
      exact: true,
    }),
  ).toBeVisible();
});
```

- [ ] **Step 11: Cenários (v), (w), (x): Tabela com 20 numerada, trilho do Quadro e seletor de visão**

```ts
test("(v) a Tabela mostra 20 por página, com os papéis de tabela e a paginação numerada", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const prefix = `Lote ${unique()}`;
  const descriptions = await seedRequestBatch(db, world, {
    createdBy: bruno.id,
    count: 25,
    prefix,
    status: "delivered",
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  await page.goto("/solicitacoes?visao=tabela");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  for (const name of [
    "Descrição",
    "Destino",
    "Itens",
    "Quem criou",
    "Criada em",
    "Status",
    "Dias no status",
  ]) {
    await expect(
      page.getByRole("columnheader", { name, exact: true }),
    ).toBeVisible();
  }
  // O operador não tem a coluna Setor.
  await expect(
    page.getByRole("columnheader", { name: "Setor", exact: true }),
  ).toHaveCount(0);

  const rows = page.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(20);
  const newest = descriptions[0] ?? "";
  const oldest = descriptions[24] ?? "";
  const fiftheenth = descriptions[19] ?? "";
  const twentyFirst = descriptions[20] ?? "";
  await expect(
    rows.first().getByRole("link", { name: newest, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: fiftheenth, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: twentyFirst, exact: true }),
  ).toHaveCount(0);

  // Paginação numerada: o resumo do servidor e as setas.
  const nav = page.getByRole("navigation", { name: "Paginação" });
  await expect(nav.getByText("Mostrando 1–20 de 25")).toBeVisible();
  await expect(nav.locator('[aria-label="Anterior"]')).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await nav.getByRole("link", { name: "Próxima" }).click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByText("Mostrando 21–25 de 25")).toBeVisible();
  await expect(rows).toHaveCount(5);
  await expect(
    page.getByRole("link", { name: oldest, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: newest, exact: true }),
  ).toHaveCount(0);

  // Limites: página além do fim vira a última; lixo vira a primeira.
  await page.goto("/solicitacoes?visao=tabela&pagina=9");
  await expect(page.getByText("Mostrando 21–25 de 25")).toBeVisible();
  await page.goto("/solicitacoes?visao=tabela&pagina=abc");
  await expect(page.getByText("Mostrando 1–20 de 25")).toBeVisible();

  // A linha inteira abre o preview pelo link da descrição (a URL vira a da solicitação).
  await page.getByRole("link", { name: newest, exact: true }).click();
  await expect(page).toHaveURL(/\/solicitacoes\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("(w) o trilho do Quadro: colunas iguais e sem rolagem no 1440, 340 com rolagem no 1280 e uma coluna quase inteira no celular, sempre com snap", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, DESKTOP);

  async function measure() {
    const rail = await columnOf(page, "Solicitada")
      .first()
      .evaluate((section) => {
        let node: HTMLElement | null = section.parentElement;
        while (node && getComputedStyle(node).scrollSnapType === "none") {
          node = node.parentElement;
        }
        if (!node) return null;
        const style = getComputedStyle(node);
        return {
          snapType: style.scrollSnapType,
          scrollbarWidth: style.scrollbarWidth,
          overscrollX: style.overscrollBehaviorX,
          scrollWidth: node.scrollWidth,
          clientWidth: node.clientWidth,
        };
      });
    if (!rail) throw new Error("o trilho com scroll-snap não foi encontrado");
    return {
      rail,
      first: await boxOf(columnOf(page, "Solicitada")),
      second: await boxOf(columnOf(page, "Em separação / Trânsito")),
      third: await boxOf(columnOf(page, "Entregue")),
    };
  }

  // 1440: área útil de 1080, as três colunas dividem o trilho por igual e não há rolagem.
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const wide = await measure();
  near(wide.second.width, wide.first.width, "coluna 2 = coluna 1 (1440)");
  near(wide.third.width, wide.first.width, "coluna 3 = coluna 1 (1440)");
  expect(wide.rail.scrollWidth).toBeLessThanOrEqual(wide.rail.clientWidth + 1);
  expect(wide.rail.snapType).toMatch(/^x mandatory/);
  expect(wide.rail.scrollbarWidth).toBe("none");
  expect(wide.rail.overscrollX).toBe("contain");

  // 1280: área útil de 920 (< 1020): colunas de 340 e o trilho rola.
  await page.setViewportSize(MID);
  await expect.poll(async () => (await measure()).first.width).toBeCloseTo(340, 0);
  const mid = await measure();
  near(mid.second.width, 340, "coluna 2 (1280)");
  near(mid.third.width, 340, "coluna 3 (1280)");
  expect(mid.rail.scrollWidth).toBeGreaterThan(mid.rail.clientWidth);

  // 390: uma coluna quase inteira, a seguinte espiando pela direita, a terceira fora da tela.
  await page.setViewportSize(PHONE);
  await expect
    .poll(async () => (await measure()).first.width)
    .toBeLessThan(330);
  const phone = await measure();
  expect(phone.first.width).toBeGreaterThan(290);
  expect(phone.second.x).toBeLessThan(PHONE.width);
  expect(phone.third.x).toBeGreaterThanOrEqual(PHONE.width);
  expect(phone.rail.snapType).toMatch(/^x mandatory/);
});

test("(x) o seletor de visão por links (390 no desktop, largura toda no celular), as notas, o botão de criar e o Quadro que vira Lista na Cancelada", async ({
  page,
}) => {
  test.slow();
  await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const nav = page.getByRole("navigation", { name: "Visão" });
  await expect(nav.getByRole("link", { name: "Quadro" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const navBox = await boxOf(nav);
  near(navBox.width, 390, "seletor de visão no desktop");
  near(navBox.height, 48, "altura do seletor de visão");
  const note = text(
    page,
    "Arraste um cartão para outra coluna para mudar o status",
    { exact: true },
  );
  await expect(note).toBeVisible();

  // "Nova solicitação" é um botão só: pílula de 48 no desktop, com o texto.
  const create = page.getByRole("button", { name: "Nova solicitação" });
  await expect(create).toHaveCount(1);
  const createBox = await boxOf(create);
  near(createBox.height, 48, "altura do botão de criar");
  expect(createBox.width).toBeGreaterThan(120);

  // Trocar de visão navega por link (push) e troca a nota.
  const historyBefore = await page.evaluate(() => history.length);
  await nav.getByRole("link", { name: "Lista" }).click();
  await expect(page).toHaveURL(/visao=lista/);
  await expect(nav.getByRole("link", { name: "Lista" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(await page.evaluate(() => history.length)).toBeGreaterThan(
    historyBefore,
  );
  await expect(
    text(page, "Abertas + encerradas nos últimos 30 dias", { exact: true }),
  ).toBeVisible();
  await expect(note).toHaveCount(0);
  await nav.getByRole("link", { name: "Tabela" }).click();
  await expect(page).toHaveURL(/visao=tabela/);
  await expect(
    text(page, "Todas as datas, da mais recente à mais antiga", {
      exact: true,
    }),
  ).toBeVisible();

  // Status = Cancelada: o Quadro vira Lista, o seletor diz Lista, a nota do Quadro some e o subtítulo diz a janela.
  await page.goto("/solicitacoes?visao=quadro&status=cancelada");
  await expect(
    page.getByRole("navigation", { name: "Visão" }).getByRole("link", {
      name: "Lista",
    }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    text(page, "1 cancelada nos últimos 30 dias", { exact: true }),
  ).toBeVisible();
  await expect(note).toHaveCount(0);
  // Com período escolhido não há janela de 30 dias: o subtítulo só conta.
  await page.goto("/solicitacoes?visao=quadro&status=cancelada&periodo=30");
  await expect(text(page, "1 cancelada", { exact: true })).toBeVisible();

  // No celular: o seletor ocupa a largura toda, o botão é um círculo de 48 com o mesmo nome e a nota some.
  await page.setViewportSize(PHONE);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  const phoneNav = await boxOf(
    page.getByRole("navigation", { name: "Visão" }),
  );
  near(phoneNav.width, PHONE.width - 32, "seletor de visão no celular");
  near(phoneNav.height, 48, "altura no celular");
  const phoneCreate = await boxOf(
    page.getByRole("button", { name: "Nova solicitação" }),
  );
  near(phoneCreate.width, 48, "botão de criar no celular (largura)");
  near(phoneCreate.height, 48, "botão de criar no celular (altura)");
  await expect(
    text(page, "Arraste um cartão para outra coluna para mudar o status", {
      exact: true,
    }),
  ).toHaveCount(0);
});
```

- [ ] **Step 12: Cenário (y): provas por estilo computado nos dois temas**

```ts
test("(y) estilo computado: o Quadro tem contraste sobre a coluna nos dois temas, o 'Mover para' escurece no hover, o cartão é 'grab' e a coluna usa --column", async ({
  page,
}) => {
  test.slow();
  const { seeded } = await openBoardAsOperator(page, DESKTOP);
  await page.goto(BOARD_PATH);
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.reload();
    await expect(
      page.getByRole("heading", { level: 1, name: "Solicitações" }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const column = columnOf(page, "Solicitada");
    // A coluna é do token --column (escuro #222120, claro #ebe7de).
    await expect(column).toHaveCSS(
      "background-color",
      await tokenColor(page, "--column"),
    );
    // Texto sobre o fundo real da coluna: o título (foreground) e a meta (muted-foreground) passam de 4,5.
    const heading = column.locator("h2").first();
    expect(
      await contrastOf(heading),
      `título da coluna (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    const meta = cardOf(column, seeded.descriptions.requested)
      .getByText(/^Criada por/)
      .first();
    expect(
      await contrastOf(meta),
      `"Criada por" sobre a coluna (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
  }

  // Hover do "Mover para…": brilho 1,08 (SE-E20), no Quadro; a mesma classe vale na Lista e no preview.
  const move = cardOf(
    columnOf(page, "Solicitada"),
    seeded.descriptions.requested,
  ).getByRole("button", { name: "Mover para Em separação / Trânsito" });
  await expect(move).toHaveCSS("filter", "none");
  await move.hover();
  await expect(move).toHaveCSS("filter", "brightness(1.08)");

  // Cursor de arrastar só com ponteiro fino (o Chromium desktop é fino): "grab" no elemento arrastável.
  await expect(
    draggableOf(page, seeded.descriptions.requested),
  ).toHaveCSS("cursor", "grab");

  // Foco por contorno nas pílulas dos filtros ativos e nos chips: já provado em (l) e (n); aqui o botão do contador.
  await page.goto(`${BOARD_PATH}&status=abertas`);
  await expect(
    page.getByRole("button", { name: "Remover filtro Status: Abertas" }),
  ).toBeVisible();
  await expectFocusRing(
    page,
    page.getByRole("button", { name: FILTERS_BUTTON }),
    "pílula Filtros",
  );
});
```

Observação: o `BOARD_PATH` é `/solicitacoes?visao=quadro`; a última URL (`${BOARD_PATH}&status=abertas`) mantém a ordem dos parâmetros que o app aceita (a ordem não importa para `parse`).

- [ ] **Step 13: Rodar o `solicitacoes.spec.ts` inteiro** — Run: `bunx playwright test e2e/solicitacoes.spec.ts` (sobe o banco efêmero e faz o build de produção; cerca de 2 a 3 minutos; um servidor só) · Expected: PASS em (a) a (y). Falha em (a) a (i) = regressão das Tasks 12, 14, 16 ou 18. Falha só nos novos = confira primeiro a seção "Dúvidas" (seletor que o contrato não fixa) e, se o seletor está certo, o defeito é da tarefa dona do comportamento (10 a 18): corrija lá, nunca afrouxe o teste.

- [ ] **Step 14: `e2e/touch-targets.spec.ts`: o Quadro, a Tabela e a folha de filtros com os dois Intervalos a 390**

No import de `./db` acrescente `insertRequestComment` (depois de `insertRequest`); no import de `./helpers` acrescente `seedRequestBatch` (depois de `seedSector`). Depois do teste `"admin: a folha com o Intervalo aberto (os dois campos de data) tem alvos de toque de 44px"` (o último do arquivo), acrescente:

```ts
test("operador: o Quadro, a Lista, a Tabela (com paginação) e a folha de filtros (com os dois Intervalos) em /solicitacoes têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const diego = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Diego Teste",
  });
  // Descrição longa (clamp de 2 linhas), item, comentário e uma parada há 5 dias: todos os controles do cartão aparecem.
  const first = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: diego.id,
    destinationId: world.destination.id,
    description:
      "Repor stretch do ULD 12 e conferir o lacre da doca com a equipe da noite antes da saída",
    createdAt: ago(2 * 3_600_000),
  });
  await insertRequestItem(db, {
    requestId: first.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await insertRequestComment(db, {
    requestId: first.id,
    authorId: diego.id,
    body: "Já separei metade",
    createdAt: ago(3_600_000),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: diego.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * 24 * 3_600_000),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: diego.id,
    destinationId: world.destination.id,
    description: "Levar redes à doca",
    status: "in_transit",
    createdAt: ago(5 * 3_600_000),
    statusChangedAt: ago(3_600_000),
  });
  // 21 entregues: o "Carregar mais" do Quadro (20 por coluna) e a segunda página da Tabela aparecem.
  await seedRequestBatch(db, world, {
    createdBy: diego.id,
    count: 21,
    prefix: "Lote",
    status: "delivered",
  });
  await signUpOperator(page, db, world.sector.id, "Ana Teste");

  for (const path of [
    "/solicitacoes?visao=quadro",
    "/solicitacoes?visao=quadro&busca=Repor",
    "/solicitacoes?visao=lista&busca=Repor",
    "/solicitacoes?visao=tabela",
    "/solicitacoes?visao=tabela&pagina=2",
    "/solicitacoes?visao=quadro&status=entregue&parada=1",
  ]) {
    await expectTouchSized(page, path);
  }

  // A folha de filtros aberta, depois com os dois Intervalos (quatro campos de data): o guarda mede o diálogo todo.
  await page.goto("/solicitacoes?visao=quadro");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Fechar filtros" }),
  });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("switch", { name: "Só as paradas" })).toBeVisible();
  expect.soft(await smallTargets(page), "folha de filtros em /solicitacoes").toEqual([]);

  await sheet
    .getByRole("radiogroup", { name: "Período" })
    .getByRole("radio", { name: "Intervalo", exact: true })
    .click();
  await sheet
    .getByRole("radiogroup", { name: "Entregue em" })
    .getByRole("radio", { name: "Intervalo", exact: true })
    .click();
  await expect(sheet.locator('input[type="date"]:visible')).toHaveCount(4);
  expect
    .soft(
      await smallTargets(page),
      "folha de filtros com os dois Intervalos em /solicitacoes",
    )
    .toEqual([]);
});
```

- [ ] **Step 15: `e2e/hydration.spec.ts`: o Quadro, a Lista e a Tabela no celular e a folha aberta**

No import de `./db` acrescente `insertRequest` e `insertRequestComment` (ordem: `insertHandoverItem`, `insertInvite`, `insertRequest`, `insertRequestComment`, `insertUser`); no de `./helpers`, `seedRequestBatch`. No fim do arquivo acrescente:

```ts
// Solicitações refeita (E): o Quadro e a Lista estão os dois no DOM sem `visao`, e o trilho, as colunas e o seletor são CSS puro
// (PD-E3); com `visao` explícita a hidratação confere uma visão por vez. O sheet de filtros só existe no cliente depois do clique.
async function seedSolicitacoesPages() {
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const author = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const commented = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Repor stretch do ULD 12",
    createdAt: ago(2 * 3_600_000),
  });
  await insertRequestComment(db, {
    requestId: commented.id,
    authorId: author.id,
    body: "Já separei metade",
    createdAt: ago(3_600_000),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * DAY_MS),
  });
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Levar redes à doca",
    status: "in_transit",
    createdAt: ago(5 * 3_600_000),
    statusChangedAt: ago(3_600_000),
  });
  await seedRequestBatch(db, world, {
    createdBy: author.id,
    count: 22,
    prefix: "Lote",
    status: "delivered",
  });
  return world;
}

test("(h) celular: o Quadro, a Lista e a Tabela de Solicitações, com a sessão aberta na janela larga", async ({
  page,
}) => {
  test.slow();
  const world = await seedSolicitacoesPages();
  await signUpAdmin(page, db, "Ana Teste");
  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });

  const base = `/solicitacoes?setor=${world.sector.id}`;
  await expectHydrated(page, [
    {
      label: "/solicitacoes?visao=quadro (390)",
      url: `${base}&visao=quadro`,
      h1: 1,
    },
    {
      label: "/solicitacoes?visao=lista (390)",
      url: `${base}&visao=lista`,
      h1: 1,
    },
    {
      label: "/solicitacoes?visao=tabela (390)",
      url: `${base}&visao=tabela`,
      h1: 1,
    },
    {
      label: "/solicitacoes?visao=tabela&pagina=2 (390)",
      url: `${base}&visao=tabela&pagina=2`,
      h1: 1,
    },
    // Com filtro, busca e Status = Cancelada (o Quadro vira Lista): a pílula e o subtítulo também hidratam.
    {
      label: "/solicitacoes com filtros (390)",
      url: `${base}&visao=quadro&status=abertas&busca=Repor`,
      h1: 1,
    },
  ]);
});

test("(i) celular: Solicitações com a folha de filtros aberta não deixa id do cliente na página nem erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const world = await seedSolicitacoesPages();
  await signUpAdmin(page, db, "Ana Teste");
  await page.setViewportSize({ width: 390, height: 844 });

  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) =>
    errors.push(`${error.name}: ${error.message}`),
  );

  await page.goto(`/solicitacoes?setor=${world.sector.id}&visao=quadro`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
  const closedSnapshot = await page.evaluate(snapshotDom);
  expect
    .soft(hydrationProblems(closedSnapshot, 1, errors), "folha fechada")
    .toEqual([]);

  // Aberta: o sheet monta no cliente, depois da hidratação, então os ids `_r_` dele são legítimos (a lista fechada é o próprio
  // portal). Qualquer outro id `_r_` na página, ou uma mensagem de hidratação, reprova.
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const dialog = page.getByRole("dialog").filter({
    has: page.getByRole("button", { name: "Fechar filtros" }),
  });
  await expect(dialog).toBeVisible();
  const serverIds = new Set(closedSnapshot.ids);
  const dialogIds = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "[data-base-ui-portal], [data-base-ui-portal] [id]",
      ),
    )
      .map((node) => node.id)
      .filter((id) => id !== ""),
  );
  const open = withoutIds(await page.evaluate(snapshotDom), dialogIds);
  expect.soft(hydrationProblems(open, 1, errors), "folha aberta").toEqual([]);
  expect(
    dialogIds.filter((id) => serverIds.has(id)),
    "nenhum id do sheet aparece no HTML do servidor (o sheet só existe no cliente)",
  ).toEqual([]);
});
```

- [ ] **Step 16: Rodar os três arquivos Playwright e as vizinhas de regressão** — Run (um de cada vez, o servidor sobe a cada execução): `bunx playwright test e2e/touch-targets.spec.ts`, depois `bunx playwright test e2e/hydration.spec.ts`, depois `bunx playwright test e2e/dashboard.spec.ts e2e/passagens.spec.ts` · Expected: PASS nos quatro. Falha em `touch-targets` aponta o controle (`tag "nome" LxA`) e a tela: o conserto é na tarefa que o desenhou (T11 a T17), não no guarda. Falha em `dashboard.spec.ts`/`passagens.spec.ts` é regressão das peças compartilhadas (T3, T5, T6): registre no relatório do passe de pixel.

- [ ] **Step 17: Formatar, tipos e lint** — Run: `bun run format`, depois `bun run check-types`, depois `bun run lint`, depois `bunx vitest run test/e2eDb.test.ts` · Expected: tudo verde. Se o `lint` reclamar de variável sem uso, é um helper do Step 6 que ficou sem cenário: use-o ou apague-o (o `MID`, o `PHONE`, o `near` e o `settledBox` são usados em (n), (o), (w) e (x)).

- [ ] **Step 18: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacoes/msg-task-20.txt`:

```
test(e2e): Solicitações refeita — filtro na hora, sheet, arrasto, Tabela e provas de estilo

Cenários novos em e2e/solicitacoes.spec.ts: o filtro vale na hora e a lista fica a .6 até
a resposta, a pílula remove só o seu filtro, a busca (debounce, X, teto de 80), o sheet no
desktop (640 centrado) e no celular (88%), o Intervalo sem teto de 93 dias, o arrasto com
"Desfazer", o conflito do desfazer, o ponteiro grosso, o contorno do arrasto, o operador
sem seletor de setor, a Tabela com 20 numerada, o trilho do Quadro e o seletor de visão.
O touch-targets mede o Quadro, a Tabela e o sheet com os dois Intervalos a 390; o
hydration cobre as três visões no celular e o sheet aberto. Helpers: forceRequestStatus
(com teste), seedRequestBatch e focusRingVisible.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add e2e/db.ts e2e/helpers.ts e2e/estilo.ts e2e/solicitacoes.spec.ts e2e/touch-targets.spec.ts e2e/hydration.spec.ts test/e2eDb.test.ts && git commit -F .git/sdd/visual-solicitacoes/msg-task-20.txt`

> **Nota da montagem:** acrescente às provas por estilo computado: (1) o foco do cartão do Quadro (`has-[:focus-visible]`: Tab até o link esticado e o anel aparece no cartão; sem foco, nenhum anel), com o `expectFocusRing` do arquivo; (2) a 390, cada chip do sheet mede pelo menos 44 de altura (`boundingBox`; a Task 5 fez 44 visuais abaixo de 860); (3) no tema escuro, o `box-shadow` do cartão não tem cor visível (o `--shadow-card` escuro é `0 0 #0000`, não `none`): confira alfa 0, não a palavra `none`.

---

### C3: E2E completo com build, antes dos passes visuais (controlador)

**Depende de:** Task 20

- [ ] Igual ao C1, agora com os cenários novos da Task 20 (o arrasto com `dragTo`, o sheet nas duas larguras, a Tabela
      numerada, as provas por estilo computado).
- [ ] Conferir a 1280 e a 1024 que o sheet largo mede 640 (`md:max-w-[640px]` com `mx-auto`, dúvida 5 da R3).

---

### C4: Pixel perfect (controlador; Etapa 5 da skill, `templates/pixel-brief.md`)

**Depende de:** C3

- [ ] Cópias do protótipo: o `proto.config.mjs` passa a ler `REQUEST_*` do vocabulário (Task 19);
      `bun run visual:proto --config=visual-solicitacoes/proto.config.mjs` sem sobra; refs novas do protótipo para os
      estados com passo (o `quadro-celular`, o `quadro-poucas-celular`, a Lista e a Tabela pelo clique, a página 2,
      "Todos", o sheet aberto, os filtros ativos e a busca).
- [ ] `bun run visual:db` e `bun run visual:app` em segundo plano; `bun run visual:seed avatars`.
- [ ] `bun run visual:pairs --screen=solicitacoes --out=visual-solicitacoes --sufixo=-antes`; `measure.mjs` nas
      diferenças; correções como `fix(visual): …`; meta de 0,1 a 0,2% por par, resíduos explicados em `pixel.md` (os
      desvios da §2.4 da spec, com as cores de status e os alvos de 44 no celular). Larguras 1440, 390 e 1280 (SE-E21), a
      sidebar recolhida num estado, e os pares de Passagens (`--screen=passagens`) e do Início (`--screen=inicio`), que a E
      toca (`Segmented`, `FilterSheet`, `FiltersButton`, `ChipGroup`, `DateRangeField`, `SheetSection`, `EmptyCard`,
      `Pagination`, `SectorPicker`, `Badge`, `UserAvatar`).
- [ ] Valores finos levados ao pixel pela montagem: linha da Tabela (`min-h-16` e as larguras 980/1080 contra as medidas),
      a fórmula `cqw` do trilho, o hover do "Carregar mais" da coluna, a sombra do botão do `SwitchRow` (`shadow-thumb`), o
      `mt-8` da `Pagination` contra os 24 do protótipo.
- [ ] Derrubar os servidores pelo PID no fim.

---

### C5: Legibilidade (controlador; Etapa 6, `templates/legibilidade-brief.md`)

**Depende de:** C4

- [ ] `bun run visual:audit --screen=legibilidade --out=visual-solicitacoes --only=<Quadro, Lista, Tabela, o sheet aberto,
      os vazios, e as vizinhas: Passagens (o `FilterSheet`, o `Segmented`, o `DateRangeField`) e o Início (as linhas de
      solicitação)>` a 1440, 820 e 390, nos dois temas; correções como `fix(visual)`; `legibilidade.md`. O trilho desligado
      do `SwitchRow` (1,07:1 no claro) é o primeiro suspeito.

---

### C6: Revisão final em 3 lentes e rodada de correções (controlador; Etapas 7 e 8)

**Depende de:** C5

- [ ] `review-final.diff` (`7a37154..HEAD`, sem `docs/superpowers` e sem `bun.lock`); lentes A (dados, servidor e
      segurança: as escolhas com o destino e o item além do teto, o escopo do operador, o mover e o "Desfazer" com
      conflito), B (interface, acessibilidade, movimento, hidratação, arrastar como atalho e regras de UI) e C (testes,
      documentação, aderência ao plano e a triagem dos Minor do ledger), com verificação adversarial;
      `final-fixes-brief.md` com F1 a Fn (RED por estilo computado onde for foco, contraste ou tamanho) e a re-revisão do
      delta.

---

### C7: Documentos e portão (controlador; Etapas 9 e 10)

**Depende de:** C6

- [ ] Documentos da spec §11: `ui-registry.md`, `ui-tokens.md` (`--column`, `--shadow-card` como ponte para
      `--card-shadow`, a escala do `UserAvatar`), `ui-rules.md` (o arrasto como atalho, nunca o único caminho),
      `library-docs.md`, `architecture.md` (registro com SE-E1 a SE-E23 e as decisões da montagem), `pendencias.md` (P46,
      P56 e P50 resolvidas, a P50 com o item 2 recusado e o motivo; P61 com `Atualização` dos itens 1 e 2; P122 com
      `Atualização` corrigindo o texto de 2026-12-01 sobre o `SwitchRow` e o modo link), `progress-tracker.md`,
      `memory.md`; `node scripts/visual/registry-diff.mjs 7a37154` com 0; guardas `uiRegistryDoc` e `pendenciasDoc`
      verdes.
- [ ] Portão: `check-types`, `lint`, Vitest em seis partes, contagem de arquivos de teste, `test:e2e`, `build`,
      `visual:names --range=main...HEAD`, nenhum arquivo do handoff no git, árvore limpa.
- [ ] Walkthrough didático no chat (`code-standards.md §9`); PR com `templates/pr-body.md`; o dono faz o merge. Depois
      do merge: o roteiro §2 e §3.

---
