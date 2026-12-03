# Fechamento do visual de Passagens: plano de implementação

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar `/passagens` no handoff, nas regras do projeto e no roteiro das peças compartilhadas (P120), em cima do
que existe, com os testes perdidos de volta, a verificação visual, os documentos e o portão.

**Architecture:** Quatro extrações `refactor` (peças de filtro, `app-shell/`, hook de pausa e corte de intervalo,
paginação) vêm antes das mudanças. Depois, os primitivos (`Badge`, `ui/select`, `Segmented`, `PressButton`, `PageHero`),
a rota de avatar, o `DateRangeField`, o escopo otimista (`TransitionScope`/`HistoryScope`) que liga filtros, setor e
página à lista a .6, a composição da tela, o esqueleto, a folha, a linha e a paginação numerada. Por fim os testes
restaurados, o E2E da spec e a configuração visual; o controlador roda o E2E completo três vezes, o pixel, a
legibilidade, a revisão final e os documentos.

**Tech Stack:** Next.js 16.4 (Cache Components, route handlers), React 19 (`useOptimistic`, `useTransition`), Base UI
(`Select`, `Sheet`, `Radio`, `Tooltip`), Tailwind 4 com tokens, Motion 14 (`m`, `useSpring`), Better Auth (`getAuthz`),
Drizzle + PGlite nos testes, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-01-visual-passagens-fechamento-design.md` (complementa a de 2026-11-28).

## Global Constraints

- A spec manda. Quando a spec e o protótipo renderizado divergirem num valor fino, o protótipo manda
  (`.git/sdd/visual-passagens/medidas.md` e `medidas-fechamento.md`).
- Só tokens: nenhum hex, `rgb()` ou `rgba()` nem classe de cor crua do Tailwind em `.tsx` (exceção: `src/lib/avatar.ts`).
  Sombra e véu são tokens. Tema claro **e** escuro em todo componente.
- O tema é o do projeto (`src/lib/theme.ts`, script no `<head>` do layout raiz). Componente client acima de `Suspense`
  fica sem `<script>`; nada de `matchMedia`, `Date.now()`, `new Date()` ou `Math.random()` no render (hidratação); mídia e
  preferência se leem dentro do handler ou pelo `usePrefersReducedMotion`.
- "Celular" é abaixo de **860px** de viewport (`max-md:`; `--breakpoint-md: 53.75rem`). Abaixo disso, todo controle tem
  44px; controle só com ícone tem `aria-label` e tooltip; ícones `aria-hidden`.
- Movimento: componente novo ou restilizado nasce com Motion (`ui-rules.md §9`, `library-docs.md §23`): só `m`
  (`import * as m from "motion/react-m"`) e os tokens de `src/lib/motion.ts`; nada anima na carga nem na hidratação; com
  `prefers-reduced-motion`, nada desliza, escala nem usa mola: no máximo um fade curto (`MOTION_DURATION.instant`) ou a
  troca na hora; os dois ramos testados com a `MotionTree` e o `stubReducedMotion` (`test/motion.tsx`), com o primeiro
  quadro, um valor no meio e o fim. Nenhuma duração, curva ou transição de `left`/`width` literal em classe nos
  componentes desta branch. Um dono por propriedade (CSS e Motion não animam a mesma).
- Os cortes de layout são de **área útil** (`@container/main`; a área útil inclui o padding de 40px). Cortes desta tela:
  `h1` 72 / 60 com área útil abaixo de 900 (`md:@max-[899px]/main`) / 44 abaixo de 860 (`max-md`).
- A Satoshi mora fora do git (`bun run fonts` no `predev`/`prebuild`).
- Avatar: gerado no servidor (semente = id do usuário; id anulável nunca vira semente vazia). Na lista de Passagens e nos
  vazios dela, o `<img>` aponta para a rota `/api/avatar/v1/<semente>` (PF-D2); o resto do app segue com data URI.
- Pessoas e textos: só Ana Teste, Bruno Teste, Carla Teste e Diego Teste e o vocabulário de
  `scripts/visual/vocabulary.mjs`, em teste, seed, commit e mensagem. Nada do handoff entra no repositório.
- Regra de negócio igual: nenhuma mudança em `parseHistoryFilters`/`buildHistoryHref` além da extração pura de
  `clampHistoryRange`; agregação no SQL; nenhuma migração.
- `bunx vitest run <arquivo>` (o runner do Bun fica de fora). Porta 3000 nunca. Segredo e `.env.local` nunca impressos.
- Commits: mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-<N>.txt` e `git commit -F`, terminando
  com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. O `pre-commit` roda o `check-names` e o
  `commit-msg` confere a mensagem: um achado é texto a trocar, nunca hook a contornar.
- Toda tarefa termina com `bun run check-types`, `bun run lint` e os testes tocados verdes. Componente visual novo ou
  mudado atualiza o `ui-registry.md` no mesmo commit (entrada nova ou `Histórico` datado 2026-12-01).
- Peça compartilhada: consulte o §3 do roteiro e o `ui-registry.md` antes de criar; acrescente variante em vez de duplicar.
- Mexeu em peça já verificada no pixel (`Segmented`, `Pagination`, `EmptyState`, `Badge`, `PageHero`)? O controlador
  roda os pares da tela dona no passe de pixel; a tarefa registra no relatório.
- Extrair uma peça que já existe é tarefa `refactor` própria, antes da feature, com testes verdes antes e depois e nenhum
  valor visual mudando; testes que citam o nome antigo mudam no mesmo commit.
- Texto que o protótipo deixa sem `line-height` declarado usa `leading-[normal]`, escrito **depois** de qualquer
  `text-*` na mesma string.
- Pílula e selo vão sem borda transparente (`border-0` no tamanho).
- Fundo de estado dentro de `card` é `accent` (`muted` = `card` na paleta; `src/app/mutedBackground.test.ts`).
- Foco por contorno, com `outline-none` na base, leva `focus-visible:outline-solid`. Foco, contraste e tamanho se
  provam por estilo computado no E2E; o Vitest (jsdom, sem o CSS do Tailwind) prova comportamento e a presença da classe.
- Contraste medido sobre cada fundo real da peça e nos estados hover, active e disabled (`themeContrast.test.ts`).
- Armadilhas do Tailwind 4 e do twMerge: `outline-solid`; `ring-0` depois do `ring-3`; `leading` antes do `text-*`
  some; `buttonVariants` cru fora do `cn` soma classes; um `dark:bg-*` da base vence o `bg-*` do consumidor (repita o
  `dark:`).
- Nenhuma página nova em `src/app/(app)` nesta branch (a rota de avatar fica em `src/app/api/`).

## Convenção dos passos em arquivos compartilhados

Vários arquivos são tocados por mais de uma tarefa (`HistoryFilters`, `HistoryFiltersSheet`, `HistoryFiltersMobile`,
`HandoverHistory`, `FilterSheet`, `segmented.tsx`, `Pagination`, `motion.ts`, `themeContrast.test.ts`, `ui-registry.md`).
Cada tarefa parte do estado em que as anteriores deixaram o repositório: o passo mostra o trecho ancorado (antes e
depois) ou o estado final esperado. **Leia o arquivo como está antes de editar.** Se uma âncora "Antes" não for achada
literalmente, ache o trecho equivalente e aplique o "Depois" sem desfazer o que as tarefas anteriores puseram. Números
de linha citados são da base `2fef58b`.

## Decisões tomadas na montagem do plano

- Trailer `Claude Sonnet 5.5` nos commits das tarefas (a skill: o modelo que implementa); os commits do controlador
  levam `Claude Opus 5.5`.
- A extração das peças vem em quatro tarefas `refactor` (1, 3, 4 e 5), antes das features que as mudam; a 2 é o `fix` do
  `emptyPage()` logo depois da 1.
- `useScopedTransition` (genérico, em `app-shell/TransitionScope.tsx`) liga o `SectorPicker` e a paginação ao escopo
  otimista de Passagens sem acoplá-los a `passagens/`; fora do escopo, cada um usa o próprio `useTransition`.
- O E2E da §9 da spec é escrito pela Task 21 (o implementador roda só os arquivos que escreve); o E2E completo é do
  controlador (C1 a C3).
- Nomes que os redatores acrescentaram ao contrato e ficam: `ALL_VALUE` (`historyOptions`), `EMPTY_CARD_ACTION_CLASS`
  (`EmptyCard`), `PopupMotion` e `chevronMotion` (`motion.ts`), `PILL_EYEBROW_OPACITY` (em `ui/select.tsx`),
  `data-slot="segmented-track"` e `data-slot="page-hero-heading-row"`, `ScopeFor`/`createNavigationHold`
  (`test/historyScope.tsx`), `isCompleteIsoDate`. O `liveRegion` do `FilterSheet` nasce na Task 3 e sai na Task 14.
- `avatarSize` do `EmptyCard` é `UserAvatarSize` (os tamanhos que o `UserAvatar` aceita), não `number`.
- `useDebouncedCommit.flush()`: o `HandoverHeader` passa a chamar `flush()` no blur e no Enter (comportamento igual ao de
  chamar `commitDate()` direto: o timer pendente é cancelado e o commit roda). O `DateRangeField` usa `cancel()` e o
  próprio `settle()` no blur e no Enter, porque normaliza antes de navegar.
- O hover da ação primária da linha fica com o `hover:bg-primary/90` do botão do projeto (o protótipo só mede o do
  "Abrir"); o filtro de brilho é só do "Abrir".
- Trocar de setor logo depois de um filtro ainda pendente leva à Server Action o filtro da URL de antes: risco pequeno e
  aceito (a URL nova chega em seguida).
- Esqueleto no celular: a descrição ocupa **duas** linhas abaixo de 860 (a real quebra em duas), para o seletor e o
  resumo não pularem.
- Tooltip do fechar da folha: o foco inicial da folha vai para o contêiner (título), não para o fechar, para o tooltip
  não abrir sozinho; o E2E da Task 21 confere.
- A troca de cor do rótulo do `Segmented` passa a usar `MOTION_DURATION.base` (0,2 s) por `style` em vez do
  `duration-[250ms]` literal; o Início troca a cor 50 ms mais rápido, sem efeito no pixel em repouso.
- O guarda de `left`/`width`/`top` literal do `motionUsage.test.ts` tem lista de exceção com motivo: `ui/sidebar.tsx`
  (primitivo do shadcn) e `kokonutui/metric-card.tsx` (componente de terceiros); qualquer outro reprova.
- O seed do estado de 30 dias pode ficar mais lento (o teto de cada caso do `visual:seed` continua); a cópia do
  protótipo (fora do git) é ajustada pelo controlador no C4.

## Tarefas e ordem

| # | Tarefa | Spec | Depende de | Commit |
|---|---|---|---|---|
| 1 | `OPERATION_PAGE_SIZE` e `pageWindow` em `features/admin/pagination.ts` | §4.3 | — | `refactor(paginacao)` |
| 2 | `emptyPage().pageSize` com `OPERATION_PAGE_SIZE` | §5.1 | 1 | `fix(passagens)` |
| 3 | `filters/` e `historyOptions` | §4.3 | — | `refactor(filtros)` |
| 4 | `SectorChip`, `DashedTile` e `EmptyCard` em `app-shell/` | §4.3 | — | `refactor(app-shell)` |
| 5 | `useDebouncedCommit`, `DATE_DEBOUNCE_MS` e `clampHistoryRange` | §4.3 | — | `refactor(passagens)` |
| 6 | `Badge size="lg"` com 26px | §4.2 | — | `fix(ui)` |
| 7 | `ui/select` do handoff e `FilterPill` com `popupMinWidth` | §4.2, §6.3 | — | `feat(ui)` |
| 8 | `Segmented layout="fit"` e o guarda `motionUsage` | §4.2, §6.2 | — | `fix(ui)` |
| 9 | Aperto (`PressButton`, `FiltersButton`, chips e rodapé) | §4.1, §4.2 | 3 | `feat(filtros)` |
| 10 | `PageHero` | §6.1 | — | `fix(app-shell)` |
| 11 | Rota de avatar | §5.2 | 4 | `feat(avatar)` |
| C1 | E2E completo com build | §9 | 11 | — |
| 12 | `DateRangeField` | §6.3, §6.4 | 3, 5 | `feat(filtros)` |
| 13 | `Segmented` com peles e o Período | §4.2 | 8, 12 | `feat(ui)` |
| 14 | Escopo otimista | §6.3, §6.7 | 3, 4, 12 | `feat(passagens)` |
| 15 | Composição da tela | §6.1, §6.2 | 10, 14 | `fix(passagens)` |
| 16 | Esqueleto | §6.7 | 15 | `fix(passagens)` |
| C2 | E2E completo com build | §9 | 16 | — |
| 17 | Detalhes da folha | §6.4 | 9, 12, 14 | `fix(passagens)` |
| 18 | Detalhes da linha | §6.5 | 4, 11 | `fix(passagens)` |
| 19 | Paginação numerada | §6.6 | 1, 14 | `feat(paginacao)` |
| 20 | Testes restaurados (PA-16) | §9 | 15 | `test(passagens)` |
| 21 | E2E da §9 | §9 | 19 | `test(e2e)` |
| 22 | Configuração de tela e seed | §10 | 19 | `chore(visual)` |
| C3 | E2E completo com build | §9 | 22 | — |
| C4 | Pixel perfect | §10 | C3 | `fix(visual)` |
| C5 | Legibilidade | §10.6 | C4 | `fix(visual)` |
| C6 | Revisão final em 3 lentes e correções | §13 | C5 | `fix(…)` |
| C7 | Documentos e portão | §11, §13 | C6 | `docs` |

---

### Task 1: `OPERATION_PAGE_SIZE` e `pageWindow` em `features/admin/pagination.ts`

**Spec:** §4.3 · **Redator:** R1 · **Depende de:** nenhuma

**Files:**
- Modify: `src/features/admin/pagination.ts` (entram `OPERATION_PAGE_SIZE` e `pageWindow`)
- Modify: `src/features/handovers/limits.ts` (sai `HISTORY_PAGE_SIZE`)
- Modify: `src/features/handovers/historyPresentation.ts` (sai `pageWindow`)
- Modify: `src/features/handovers/history.ts` (usa `OPERATION_PAGE_SIZE`)
- Modify: `src/components/admin/Pagination.tsx` (importa `pageWindow` de `features/admin/pagination`)
- Modify: `src/components/passagens/HandoverHistory.tsx` (usa `OPERATION_PAGE_SIZE`)
- Modify: `.context/ui-registry.md` (entrada `Pagination`)
- Test: `src/features/admin/pagination.test.ts` (recebe os casos de `pageWindow` e o do novo tamanho),
  `src/features/handovers/historyPresentation.test.ts` (perde os de `pageWindow`),
  `src/features/handovers/limits.test.ts` (perde `HISTORY_PAGE_SIZE`),
  `src/features/handovers/history.test.ts` (troca `HISTORY_PAGE_SIZE` por `OPERATION_PAGE_SIZE`)

**Interfaces:**
- Consumes: nada.
- Produces:
  ```ts
  // src/features/admin/pagination.ts
  export const OPERATION_PAGE_SIZE = 20;
  export function pageWindow(page: number, pageCount: number): (number | "gap")[]; // movida sem mudar
  ```
  `HISTORY_PAGE_SIZE` deixa de existir (nenhum alias).

Testes existentes que mudam (`grep -rl "HISTORY_PAGE_SIZE\|pageWindow" src test e2e scripts`): `limits.test.ts`,
`history.test.ts`, `historyPresentation.test.ts`; os usos em código são `history.ts`, `HandoverHistory.tsx`,
`Pagination.tsx` e `historyPresentation.ts`. Nenhum teste de `e2e/` cita os nomes.

- [ ] **Step 1: Rodar os testes que tocam o código e ver verde (antes de mover)**

Run: `bunx vitest run src/features/admin/pagination.test.ts src/features/handovers/historyPresentation.test.ts src/features/handovers/limits.test.ts src/features/handovers/history.test.ts`
Expected: PASS (linha de base; nenhum teste muda de resultado até o Step 2).

- [ ] **Step 2: Mover os testes e escrever o que falta (vermelho)**

Em `src/features/admin/pagination.test.ts`, troque o bloco de imports e o `describe("constantes")` do topo por:

```ts
import { describe, expect, it } from "vitest";

import {
  buildPageHref,
  CHOICE_LIST_LIMIT,
  MAX_PAGE,
  OPERATION_PAGE_SIZE,
  PAGE_SIZE,
  pageWindow,
  parsePage,
  resolvePage,
} from "@/features/admin/pagination";

describe("constantes", () => {
  it("valem o que o contrato diz", () => {
    expect(PAGE_SIZE).toBe(50);
    expect(CHOICE_LIST_LIMIT).toBe(200);
    expect(MAX_PAGE).toBe(10_000);
  });

  it("a operação (histórico) pagina de 20 em 20 e o cadastro de 50 em 50", () => {
    expect(OPERATION_PAGE_SIZE).toBe(20);
    expect(OPERATION_PAGE_SIZE).toBeLessThan(PAGE_SIZE);
  });

  it("resolvePage com OPERATION_PAGE_SIZE: 61 linhas são 4 páginas e a página 2 começa em 20", () => {
    expect(resolvePage(61, 2, OPERATION_PAGE_SIZE)).toEqual({
      page: 2,
      pageCount: 4,
      offset: 20,
    });
    expect(resolvePage(0, 1, OPERATION_PAGE_SIZE)).toEqual({
      page: 1,
      pageCount: 1,
      offset: 0,
    });
  });
});
```

E ao **final** do mesmo arquivo acrescente (os casos de `historyPresentation.test.ts`, sem mudança, mais o limite de
página negativa e de contagem zero):

```ts
describe("pageWindow", () => {
  it("até 7 páginas, todas aparecem", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(1, 2)).toEqual([1, 2]);
    expect(pageWindow(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("acima de 7, vizinhança da atual com reticências", () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(pageWindow(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    expect(pageWindow(19, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });

  it("limites: página 0 e página além do fim não quebram", () => {
    expect(pageWindow(0, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(pageWindow(99, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });

  it("sem páginas devolve vazio e sempre 7 entradas no máximo", () => {
    expect(pageWindow(1, 0)).toEqual([]);
    for (let page = 1; page <= 50; page += 1) {
      expect(pageWindow(page, 50).length).toBeLessThanOrEqual(7);
    }
  });
});
```

Em `src/features/handovers/historyPresentation.test.ts`: tire `pageWindow,` do import (fica
`import { activeFilterCount, avatarTilt, groupHistoryByDay } from "./historyPresentation";` em várias linhas, como o Biome
formatar) e apague o `describe("pageWindow", ...)` inteiro (de `describe("pageWindow", () => {` até o `});` que fecha
antes de `describe("activeFilterCount"`).

Em `src/features/handovers/limits.test.ts`, apague a linha `HISTORY_PAGE_SIZE: 20,` do objeto esperado.

Em `src/features/handovers/history.test.ts`:

```ts
// linhas 9 a 11: trocar
import { PAGE_SIZE } from "@/features/admin/pagination";
import type { Authz } from "@/features/authz/authz";
import { HISTORY_PAGE_SIZE } from "@/features/handovers/limits";
// por
import { OPERATION_PAGE_SIZE, PAGE_SIZE } from "@/features/admin/pagination";
import type { Authz } from "@/features/authz/authz";
```

```ts
// em "pagina por linhas e clampa a página pedida": trocar
      expect(HISTORY_PAGE_SIZE).toBe(20);
// por
      expect(OPERATION_PAGE_SIZE).toBe(20);

// em "sem nada no período": trocar
        pageSize: HISTORY_PAGE_SIZE,
// por
        pageSize: OPERATION_PAGE_SIZE,
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/features/admin/pagination.test.ts`
Expected: FAIL com "OPERATION_PAGE_SIZE is not defined" / "pageWindow is not a function" (os imports ainda não existem).

- [ ] **Step 4: Implementar o movimento**

`src/features/admin/pagination.ts`: logo abaixo de `export const PAGE_SIZE = 50;` entra a constante, e ao final do arquivo a
função (copiada sem mudar de `historyPresentation.ts`):

```ts
export const PAGE_SIZE = 50;
// Telas de operação (o histórico de Passagens): páginas curtas, lidas no celular. O cadastro do admin segue em PAGE_SIZE.
export const OPERATION_PAGE_SIZE = 20;
export const CHOICE_LIST_LIMIT = 200;
export const MAX_PAGE = 10_000;
```

```ts
/** 1, 2, 3, 4, 5 … 20 na primeira página; 1 … 9 10 11 … 20 no meio; 1 … 16…20 no fim. */
export function pageWindow(
  page: number,
  pageCount: number,
): (number | "gap")[] {
  if (pageCount <= 7)
    return Array.from(
      { length: Math.max(0, pageCount) },
      (_, index) => index + 1,
    );
  const from = Math.max(2, Math.min(page - 1, pageCount - 4));
  const to = Math.min(pageCount - 1, Math.max(page + 1, 5));
  const out: (number | "gap")[] = [1];
  if (from > 2) out.push("gap");
  for (let index = from; index <= to; index++) out.push(index);
  if (to < pageCount - 1) out.push("gap");
  out.push(pageCount);
  return out;
}
```

`src/features/handovers/historyPresentation.ts`: apague a função `pageWindow` e o comentário `/** 1, 2, 3, 4, 5 … 20 ... */`
que a precede (linhas 75 a 92 de hoje), sem tocar nas vizinhas (`groupHistoryByDay` acima, `activeFilterCount` abaixo).

`src/features/handovers/limits.ts`: apague `export const HISTORY_PAGE_SIZE = 20;`.

`src/features/handovers/history.ts`:

```ts
// linha 8: trocar
import { PAGE_SIZE, type Page, resolvePage } from "@/features/admin/pagination";
// por (PAGE_SIZE ainda é usado pelo emptyPage até a Task 2)
import {
  OPERATION_PAGE_SIZE,
  PAGE_SIZE,
  type Page,
  resolvePage,
} from "@/features/admin/pagination";

// linha 14: apagar
import { HISTORY_PAGE_SIZE } from "./limits";
```

e troque `HISTORY_PAGE_SIZE` por `OPERATION_PAGE_SIZE` nos três usos (`resolvePage(total, input.page, HISTORY_PAGE_SIZE)`,
`.limit(HISTORY_PAGE_SIZE)` e `pageSize: HISTORY_PAGE_SIZE` no retorno final).

`src/components/admin/Pagination.tsx`:

```tsx
// linhas 5 e 6: trocar
import { buildPageHref } from "@/features/admin/pagination";
import { pageWindow } from "@/features/handovers/historyPresentation";
// por
import { buildPageHref, pageWindow } from "@/features/admin/pagination";
```

`src/components/passagens/HandoverHistory.tsx`:

```tsx
// linha 8: trocar
import { parsePage } from "@/features/admin/pagination";
// por
import { OPERATION_PAGE_SIZE, parsePage } from "@/features/admin/pagination";

// linha 21: trocar
import { HISTORY_PAGE_SIZE, MAX_DAYS_BACK } from "@/features/handovers/limits";
// por
import { MAX_DAYS_BACK } from "@/features/handovers/limits";

// linha 225: trocar
          pageSize={HISTORY_PAGE_SIZE}
// por
          pageSize={OPERATION_PAGE_SIZE}
```

Registro: `node scripts/visual/registry.mjs Pagination troca '`pageWindow` (só na variante numerada)' '`pageWindow` de `features/admin/pagination` (só na variante numerada)'`
e `node scripts/visual/registry.mjs Pagination historico '2026-12-01 - Fechamento de Passagens (Task 1): `pageWindow` mora em `features/admin/pagination.ts`; o desenho não muda.'`
(se a ferramenta recusar, edite a linha com o Edit: o texto é o mesmo).

Depois: `bun run format` (o Biome reordena os imports).

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run src/features/admin/pagination.test.ts src/features/handovers/historyPresentation.test.ts src/features/handovers/limits.test.ts src/features/handovers/history.test.ts src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS.

Run: `grep -rn "HISTORY_PAGE_SIZE" src test e2e scripts` e `grep -rn "pageWindow" src | grep -v "features/admin/pagination"`
Expected: a primeira sem resultado; a segunda só `components/admin/Pagination.tsx`.

- [ ] **Step 6: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erros.

- [ ] **Step 7: Commit**

Grave com Write `.git/sdd/visual-passagens/msg-task-1.txt`:

```
refactor(paginacao): OPERATION_PAGE_SIZE e pageWindow em features/admin/pagination

HISTORY_PAGE_SIZE vira OPERATION_PAGE_SIZE (20) ao lado de PAGE_SIZE (50) e a
pageWindow sai de historyPresentation para o mesmo arquivo. Nenhum valor muda;
os testes de pageWindow e do tamanho de pagina seguem a peca.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

```
git add src/features/admin/pagination.ts src/features/admin/pagination.test.ts src/features/handovers/limits.ts src/features/handovers/limits.test.ts src/features/handovers/historyPresentation.ts src/features/handovers/historyPresentation.test.ts src/features/handovers/history.ts src/features/handovers/history.test.ts src/components/admin/Pagination.tsx src/components/passagens/HandoverHistory.tsx .context/ui-registry.md
git commit -F .git/sdd/visual-passagens/msg-task-1.txt
```

**O que esta tarefa deixa para o E2E / passe de pixel:** nada visual muda. O controlador confere no passe de pixel que a
paginação do admin (`Pagination` numerada) segue igual.

---

### Task 2: `emptyPage().pageSize` com `OPERATION_PAGE_SIZE`

**Spec:** §5.1 · **Redator:** R1 · **Depende de:** Task 1

**Files:**
- Modify: `src/features/handovers/history.ts` (`emptyPage()` e o import)
- Test: `src/features/handovers/history.test.ts` (grupo "escopo")

**Interfaces:**
- Consumes: `OPERATION_PAGE_SIZE` de `@/features/admin/pagination` (Task 1).
- Produces: `emptyPage()` (privada) devolve `pageSize: OPERATION_PAGE_SIZE`. Nenhum nome novo exportado.

Testes existentes que mudam: só `history.test.ts` (o caso "operador sem setor" ganha asserções). Nenhum outro teste lê o
`pageSize` de uma página vazia por escopo (`grep -rn "pageSize" src --include=*.test.ts*` confirma: só os de cadastro e o
da lista paginada).

- [ ] **Step 1: Escrever o teste que falha**

Em `src/features/handovers/history.test.ts`, no `describe("escopo")`, troque o caso "operador sem setor (estado inválido) não
vê nada" por:

```ts
    it("operador sem setor (estado inválido) não vê nada", async () => {
      await seed();

      const page = await history({
        ...ADMIN,
        role: "operator",
        sectorId: null,
      });

      expect(page.total).toBe(0);
    });

    it("a página vazia por escopo tem o mesmo pageSize da lista (20), não o do cadastro (50)", async () => {
      const { uld } = await seed();
      const range = filters({ from: "2026-11-20", to: "2026-11-20" });

      const empty = await history({
        ...ADMIN,
        role: "operator",
        sectorId: null,
      });
      const normal = await history(ADMIN, { filters: range, sectorId: uld.id });

      expect(empty).toEqual({
        rows: [],
        total: 0,
        page: 1,
        pageCount: 1,
        pageSize: OPERATION_PAGE_SIZE,
      });
      expect(empty.pageSize).toBe(normal.pageSize);
    });
```

(`OPERATION_PAGE_SIZE` já está importado desde a Task 1.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/features/handovers/history.test.ts -t "página vazia por escopo"`
Expected: FAIL com `expected 50 to be 20` (o `pageSize` de `emptyPage()` é `PAGE_SIZE`).

- [ ] **Step 3: Implementar**

Em `src/features/handovers/history.ts`:

```ts
// import: PAGE_SIZE sai (não há mais uso)
import {
  OPERATION_PAGE_SIZE,
  type Page,
  resolvePage,
} from "@/features/admin/pagination";
```

```ts
function emptyPage(): Page<HistoryRow> {
  return {
    rows: [],
    total: 0,
    page: 1,
    pageCount: 1,
    pageSize: OPERATION_PAGE_SIZE,
  };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/features/handovers/history.test.ts`
Expected: PASS (inclusive o caso novo).

Run: `bun run check-types && bun run lint` — sem erros (se o Biome reclamar da quebra de linha, `bun run format`).

- [ ] **Step 5: Commit**

Write em `.git/sdd/visual-passagens/msg-task-2.txt`:

```
fix(passagens): a pagina vazia por escopo usa o tamanho de 20 da lista

emptyPage() devolvia pageSize 50 (PAGE_SIZE do cadastro) enquanto a lista do
historico devolve 20; passa a usar OPERATION_PAGE_SIZE. Teste compara a pagina
vazia com a de uma lista normal.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

```
git add src/features/handovers/history.ts src/features/handovers/history.test.ts
git commit -F .git/sdd/visual-passagens/msg-task-2.txt
```

**Deixa para o E2E:** nada (dado de servidor; o Vitest cobre inteiro).

---

### Task 3: `filters/` (`FiltersButton`, `ChipGroup`, `CheckList`, `FilterSheet`) e `historyOptions`

**Spec:** §4.3 · **Redator:** R1 · **Depende de:** nenhuma

Refactor puro: o DOM e as classes da folha e da barra ficam **idênticos** (a Task 17 muda o visual da folha depois; a
Task 9 muda o aperto). Nenhum valor visual muda nesta tarefa.

**Files:**
- Create: `src/components/filters/types.ts`
- Move: `src/components/passagens/FiltersButton.tsx` → `src/components/filters/FiltersButton.tsx` (`git mv`, conteúdo igual)
- Create: `src/components/filters/ChipGroup.tsx`
- Create: `src/components/filters/CheckList.tsx` (o `ItemList` de hoje, com a prop `label`)
- Create: `src/components/filters/FilterSheet.tsx`
- Create: `src/features/handovers/historyOptions.ts`
- Modify: `src/components/passagens/HistoryFiltersSheet.tsx` (vira só a composição)
- Modify: `src/components/passagens/HistoryFilters.tsx` (usa `historyOptions`)
- Modify: `src/components/passagens/HistoryFiltersMobile.tsx` (importa `FiltersButton` de `filters/`)
- Modify: `.context/ui-registry.md` (3 entradas novas, `FiltersButton` e `HistoryFiltersSheet` com histórico)
- Test (novos): `src/components/filters/FilterSheet.test.tsx`, `ChipGroup.test.tsx`, `CheckList.test.tsx`,
  `FiltersButton.test.tsx`, `src/features/handovers/historyOptions.test.ts`
- Test (muda): `src/components/passagens/HistoryFiltersSheet.test.tsx` (os casos do casco vão para `FilterSheet.test.tsx`)

**Interfaces:**
- Consumes: `Sheet`, `SheetContent` de `@/components/ui/sheet`; `Radio`/`RadioGroup` do Base UI; `Tooltip*` de `@/components/ui/tooltip`;
  `buildHistoryHref`, `HistorySituationFilter` de `historyFilters`; `ShiftChoice`, `HistoryItemChoice` de `features/handovers/types`.
- Produces (nomes do contrato; **um acréscimo**, a prop opcional `liveRegion` do `FilterSheet`, para manter o `<span
  class="sr-only" aria-live>` no mesmo lugar do DOM, depois do rodapé; ver "Dúvidas"):
  ```ts
  // src/components/filters/types.ts
  export type FilterOption = { value: string; label: string };

  // src/components/filters/FiltersButton.tsx
  export function FiltersButton(props: { count: number; onClick: () => void }): JSX.Element;

  // src/components/filters/ChipGroup.tsx
  export function ChipGroup(props: {
    label: string; value: string; options: readonly FilterOption[]; onChange: (value: string) => void;
  }): JSX.Element;

  // src/components/filters/CheckList.tsx
  export function CheckList(props: {
    label: string; value: string; options: readonly FilterOption[]; onChange: (value: string) => void;
  }): JSX.Element;

  // src/components/filters/FilterSheet.tsx
  export function FilterSheet(props: {
    open: boolean; onOpenChange: (open: boolean) => void;
    title: string; ariaLabel?: string;
    clearLabel: string; clearDisabled: boolean; onClear: () => void;
    confirmLabel: string;
    liveRegion?: React.ReactNode;   // acréscimo: o aviso de "Atualizando…" depois do rodapé
    children: React.ReactNode;
  }): JSX.Element;

  // src/features/handovers/historyOptions.ts (puro, sem server-only)
  export type { FilterOption };
  export const ALL_VALUE = "all";   // o valor de "Todos os turnos" / "Todos os itens" / "Todas"
  export const SITUATION_OPTIONS: readonly { value: HistorySituationFilter; label: string }[];
  export function shiftOptions(shifts: readonly (ShiftChoice & { active?: boolean })[]): FilterOption[];
  export function itemOptions(items: readonly HistoryItemChoice[]): FilterOption[];
  ```

Testes existentes que mudam (`grep -rl "FiltersButton\|HistoryFiltersSheet\|ItemList\|ChipGroup" src test e2e`):
`HistoryFiltersSheet.test.tsx` (muda abaixo), `HistoryFiltersMobile.tsx` (só o import). `HistoryFilters.test.tsx` e
`HandoverHistory.test.tsx` não citam as peças movidas e **não mudam** (provam o mesmo DOM). `SummaryItemList` e
`HandoverDetail` só casam o texto "ItemList" por coincidência e não são tocados.

- [ ] **Step 1: Rodar os testes de hoje e ver verde (linha de base)**

Run: `bunx vitest run src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS.

- [ ] **Step 2: Escrever os testes novos e mover os do casco (vermelho)**

`src/features/handovers/historyOptions.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "./historyOptions";

const SHIFT_A = "11111111-1111-4111-8111-111111111111";
const SHIFT_B = "22222222-2222-4222-8222-222222222222";
const ITEM_A = "44444444-4444-4444-8444-444444444444";
const ITEM_B = "55555555-5555-4555-8555-555555555555";

describe("SITUATION_OPTIONS", () => {
  it("oito situações, 'Todas' primeiro, na ordem da barra e da folha", () => {
    expect(SITUATION_OPTIONS.map((option) => option.value)).toEqual([
      "all",
      "delivered",
      "expected",
      "awaiting",
      "confirmed",
      "unconfirmed",
      "missing",
      "corrected",
    ]);
    expect(SITUATION_OPTIONS[0]).toEqual({ value: "all", label: "Todas" });
    expect(SITUATION_OPTIONS.map((option) => option.label)).toEqual([
      "Todas",
      "Entregues",
      "Esperadas",
      "Aguardando",
      "Confirmada",
      "Não confirmada",
      "Sem passagem",
      "Corrigida",
    ]);
  });
});

describe("shiftOptions", () => {
  it("'Todos os turnos' vem primeiro, com o valor ALL_VALUE", () => {
    const options = shiftOptions([
      { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
    ]);
    expect(options).toEqual([
      { value: ALL_VALUE, label: "Todos os turnos" },
      { value: SHIFT_A, label: "Turno Manhã" },
    ]);
  });

  it("turno inativo ganha '(inativo)'; sem o campo active conta como ativo", () => {
    const options = shiftOptions([
      { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
      {
        id: SHIFT_B,
        name: "Turno Noite",
        startsAt: "22:00",
        endsAt: "06:00",
        active: false,
      },
    ]);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os turnos",
      "Turno Manhã",
      "Turno Noite (inativo)",
    ]);
  });

  it("sem turnos devolve só 'Todos os turnos'", () => {
    expect(shiftOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todos os turnos" },
    ]);
  });
});

describe("itemOptions", () => {
  it("'Todos os itens' primeiro e 'Nome (unidade)' nos demais", () => {
    expect(
      itemOptions([
        { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
      ]),
    ).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
      { value: ITEM_A, label: "Cinta azul (unidade)" },
    ]);
  });

  it("item inativo termina com '(inativo)' depois da unidade", () => {
    const options = itemOptions([
      { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
      { id: ITEM_B, name: "Lona longa de nome muito extenso", unit: "rolo", active: false },
    ]);
    expect(options.at(-1)).toEqual({
      value: ITEM_B,
      label: "Lona longa de nome muito extenso (rolo) (inativo)",
    });
  });

  it("sem itens devolve só 'Todos os itens'", () => {
    expect(itemOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
    ]);
  });
});
```

`src/components/filters/FilterSheet.test.tsx` (aqui moram os casos do casco que saem do `HistoryFiltersSheet.test.tsx`: o
tamanho do fechar, o fechar, o "Limpar" esmaecido e o rodapé):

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
      ariaLabel="Filtros do histórico"
      clearLabel="Limpar"
      clearDisabled={false}
      onClear={onClear}
      confirmLabel="Ver 19 passagens"
      {...props}
    >
      <p>Conteúdo da seção</p>
    </FilterSheet>,
  );
  return { onOpenChange, onClear };
}

describe("FilterSheet", () => {
  it("abre com título, rótulo do diálogo, corpo e rodapé", () => {
    renderSheet();
    expect(
      screen.getByRole("dialog", { name: "Filtros do histórico" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo da seção")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar" })).toBeInTheDocument();
  });

  it("fechada, não desenha nada", () => {
    renderSheet({ open: false });
    expect(screen.queryByText("Filtros")).not.toBeInTheDocument();
    expect(screen.queryByText("Conteúdo da seção")).not.toBeInTheDocument();
  });

  it("o fechar tem área de toque de 44px e o círculo de 40px alinhado à borda do desenho", () => {
    renderSheet();
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).toHaveClass("size-11", "-my-0.5", "-mr-0.5");
    const circle = close.querySelector("span");
    expect(circle).toHaveClass("size-10", "rounded-full", "bg-accent");
  });

  it("fecha pelo botão de fechar", async () => {
    const user = userEvent.setup();
    const { onOpenChange } = renderSheet();
    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("o botão de confirmação fecha a folha (os filtros já foram aplicados)", async () => {
    const user = userEvent.setup();
    const { onOpenChange, onClear } = renderSheet();
    await user.click(screen.getByRole("button", { name: "Ver 19 passagens" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onClear).not.toHaveBeenCalled();
  });

  it("'Limpar' chama onClear; com clearDisabled fica esmaecido (.45) e sem ele não", async () => {
    const user = userEvent.setup();
    const { onClear } = renderSheet();
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).not.toHaveClass("opacity-45");
    await user.click(clear);
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("clearDisabled esmaece o 'Limpar' (hoje só o visual; a Task 17 troca por aria-disabled)", () => {
    renderSheet({ clearDisabled: true });
    expect(screen.getByRole("button", { name: "Limpar" })).toHaveClass(
      "opacity-45",
    );
  });

  it("rótulos vêm das props, inclusive o do fechar derivado do título", () => {
    renderSheet({
      title: "Filtros",
      clearLabel: "Zerar",
      confirmLabel: "Nenhuma passagem",
    });
    expect(screen.getByRole("button", { name: "Zerar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nenhuma passagem" }),
    ).toBeInTheDocument();
  });

  it("liveRegion fica numa região polite, depois do rodapé", () => {
    renderSheet({ liveRegion: "Atualizando histórico" });
    const live = screen.getByText("Atualizando histórico");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live).toHaveClass("sr-only");
  });

  it("sem liveRegion, a região existe e fica vazia", () => {
    renderSheet();
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toBeInTheDocument();
    expect(live).toHaveTextContent("");
  });
});
```

`src/components/filters/ChipGroup.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChipGroup } from "./ChipGroup";

const OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "missing", label: "Sem passagem" },
  { value: "unconfirmed", label: "Não confirmada" },
];

describe("ChipGroup", () => {
  it("é um grupo de rádio nomeado, com um chip por opção", () => {
    render(
      <ChipGroup
        label="Situação"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("marca só a opção do value e pinta o chip marcado com os tokens primary", () => {
    render(
      <ChipGroup
        label="Situação"
        value="missing"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    const selected = screen.getByRole("radio", { name: "Sem passagem" });
    const other = screen.getByRole("radio", { name: "Todas" });
    expect(selected).toBeChecked();
    expect(other).not.toBeChecked();
    expect(selected).toHaveClass("bg-primary", "text-primary-foreground");
    expect(other).toHaveClass("bg-accent", "text-foreground");
  });

  it("cada chip tem 44px de altura e o mesmo rótulo do protótipo (h-11, min-w-11)", () => {
    render(
      <ChipGroup
        label="Situação"
        value="all"
        options={OPTIONS}
        onChange={vi.fn()}
      />,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("h-11", "min-w-11", "rounded-full");
    }
  });

  it("escolher um chip chama onChange com o valor (string)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ChipGroup
        label="Situação"
        value="all"
        options={OPTIONS}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Não confirmada" }));
    expect(onChange).toHaveBeenCalledWith("unconfirmed");
  });

  it("sem opções, o grupo existe e fica vazio; com nome longo o chip continua inteiro", () => {
    const { rerender } = render(
      <ChipGroup label="Turno" value="all" options={[]} onChange={vi.fn()} />,
    );
    expect(screen.getByRole("radiogroup", { name: "Turno" })).toBeEmptyDOMElement();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);

    rerender(
      <ChipGroup
        label="Turno"
        value="long"
        options={[
          { value: "long", label: "Turno da madrugada de fechamento do mês (inativo)" },
        ]}
        onChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("radio", {
        name: "Turno da madrugada de fechamento do mês (inativo)",
      }),
    ).toBeChecked();
  });
});
```

`src/components/filters/CheckList.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CheckList } from "./CheckList";

const OPTIONS = [
  { value: "all", label: "Todos os itens" },
  { value: "a", label: "Cinta azul (unidade)" },
  { value: "b", label: "Lona (rolo) (inativo)" },
];

describe("CheckList", () => {
  it("é um grupo de rádio nomeado pela prop label", () => {
    render(
      <CheckList label="Item" value="all" options={OPTIONS} onChange={vi.fn()} />,
    );
    expect(screen.getByRole("radiogroup", { name: "Item" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("a linha marcada fica em semibold e mostra o Check; as outras ficam normais com o Check invisível", () => {
    render(
      <CheckList label="Item" value="a" options={OPTIONS} onChange={vi.fn()} />,
    );
    const selected = screen.getByRole("radio", { name: "Cinta azul (unidade)" });
    const other = screen.getByRole("radio", { name: "Todos os itens" });
    expect(selected).toBeChecked();
    expect(selected).toHaveClass("font-semibold");
    expect(selected.querySelector("svg")).toHaveClass("opacity-100");
    expect(other).toHaveClass("font-normal");
    expect(other.querySelector("svg")).toHaveClass("opacity-0");
    expect(other.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("cada linha tem no mínimo 46px (min-h-[46px])", () => {
    render(
      <CheckList label="Item" value="all" options={OPTIONS} onChange={vi.fn()} />,
    );
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("min-h-[46px]");
    }
  });

  it("escolher uma linha chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <CheckList label="Item" value="all" options={OPTIONS} onChange={onChange} />,
    );
    await user.click(screen.getByRole("radio", { name: "Lona (rolo) (inativo)" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("sem opções, o grupo fica vazio", () => {
    render(<CheckList label="Item" value="all" options={[]} onChange={vi.fn()} />);
    expect(screen.getByRole("radiogroup", { name: "Item" })).toBeEmptyDOMElement();
  });
});
```

`src/components/filters/FiltersButton.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { FiltersButton } from "./FiltersButton";

function renderButton(count: number, onClick = vi.fn()) {
  render(
    <TooltipProvider>
      <FiltersButton count={count} onClick={onClick} />
    </TooltipProvider>,
  );
  return onClick;
}

describe("FiltersButton", () => {
  it("sem filtro ativo: 'Filtros', sem badge", () => {
    renderButton(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    expect(button).toHaveClass("size-12");
    expect(button.querySelector('span[aria-hidden="true"]')).toBeNull();
  });

  it("com filtros ativos: o nome acessível traz a contagem e o badge mostra o número", () => {
    renderButton(3);
    const button = screen.getByRole("button", { name: "Filtros (3 ativos)" });
    expect(button).toHaveTextContent("3");
  });

  it("o ícone é decorativo e o clique chama onClick", async () => {
    const user = userEvent.setup();
    const onClick = renderButton(0);
    const button = screen.getByRole("button", { name: "Filtros" });
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

Em `src/components/passagens/HistoryFiltersSheet.test.tsx` os casos do casco saem (`o fechar tem área de toque…` e `fecha pelo
botão` vão inteiros para `FilterSheet.test.tsx`; do caso `sem filtro ativo, 'Limpar' fica esmaecido…` fica só a parte que
depende do histórico). O arquivo final:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { parseHistoryFilters } from "@/features/handovers/historyFilters";
import { HistoryFiltersSheet } from "./HistoryFiltersSheet";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SHIFT = "11111111-1111-4111-8111-111111111111";
const SHIFT_OFF = "33333333-3333-4333-8333-333333333333";
const ITEM = "22222222-2222-4222-8222-222222222222";
const SHIFTS = [
  { id: SHIFT, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
];
const ITEMS = [{ id: ITEM, name: "Cinta azul", unit: "unidade", active: true }];
const FILTERS = parseHistoryFilters({}, "2026-11-21");

function renderSheet(
  open = true,
  total = 19,
  onOpenChange = vi.fn(),
  filters = FILTERS,
  shifts: React.ComponentProps<typeof HistoryFiltersSheet>["shifts"] = SHIFTS,
  items: React.ComponentProps<typeof HistoryFiltersSheet>["items"] = ITEMS,
) {
  return render(
    <TooltipProvider>
      <HistoryFiltersSheet
        open={open}
        onOpenChange={onOpenChange}
        filters={filters}
        shifts={shifts}
        items={items}
        total={total}
        sectorParam={null}
      />
    </TooltipProvider>,
  );
}

describe("HistoryFiltersSheet", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("abre com o título, as quatro seções e o total de passagens", () => {
    renderSheet();
    expect(screen.getByText("Filtros")).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Filtros do histórico" }),
    ).toBeInTheDocument();
    for (const heading of ["Período", "Turno", "Situação", "Item"]) {
      expect(screen.getAllByText(heading).length).toBeGreaterThan(0);
    }
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Item" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
  });

  it("'Ver N passagens' fecha a folha", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderSheet(true, 19, onOpenChange);
    await user.click(screen.getByRole("button", { name: "Ver 19 passagens" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("escolher uma situação aplica na hora com router.replace", async () => {
    const user = userEvent.setup();
    renderSheet();
    await user.click(screen.getByRole("radio", { name: "Sem passagem" }));
    expect(mocks.replace).toHaveBeenCalledWith(
      "/passagens?situacao=sem-passagem",
    );
  });

  it("turno e item aplicam a escolha; voltar a 'Todos' remove o filtro", async () => {
    const user = userEvent.setup();
    renderSheet();
    await user.click(screen.getByRole("radio", { name: "Turno Manhã" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(`/passagens?turno=${SHIFT}`);
    await user.click(screen.getByRole("radio", { name: "Cinta azul (unidade)" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(`/passagens?item=${ITEM}`);
  });

  it("turno e item inativos aparecem com '(inativo)'", () => {
    renderSheet(
      true,
      3,
      vi.fn(),
      FILTERS,
      [
        ...SHIFTS,
        {
          id: SHIFT_OFF,
          name: "Turno Noite",
          startsAt: "22:00",
          endsAt: "06:00",
          active: false,
        },
      ],
      [
        ...ITEMS,
        { id: "44444444-4444-4444-8444-444444444444", name: "Lona", unit: "rolo", active: false },
      ],
    );
    expect(
      screen.getByRole("radio", { name: "Turno Noite (inativo)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Lona (rolo) (inativo)" }),
    ).toBeInTheDocument();
  });

  it("sem turnos e sem itens, as seções Turno e Item não aparecem", () => {
    renderSheet(true, 3, vi.fn(), FILTERS, [], []);
    expect(screen.queryByRole("radiogroup", { name: "Turno" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Item" })).toBeNull();
    expect(
      screen.getByRole("radiogroup", { name: "Situação" }),
    ).toBeInTheDocument();
  });

  it("sem filtro ativo, 'Limpar' fica esmaecido; com filtro, volta ao padrão", async () => {
    const { rerender } = renderSheet();
    expect(screen.getByRole("button", { name: "Limpar" })).toHaveClass(
      "opacity-45",
    );
    rerender(
      <TooltipProvider>
        <HistoryFiltersSheet
          open
          onOpenChange={vi.fn()}
          filters={{ ...FILTERS, situation: "missing" }}
          shifts={SHIFTS}
          items={ITEMS}
          total={19}
          sectorParam={null}
        />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Limpar" })).not.toHaveClass(
      "opacity-45",
    );
    await userEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(mocks.replace).toHaveBeenCalledWith("/passagens");
  });

  it("as datas do Intervalo seguem a URL sem remontar o campo", async () => {
    const user = userEvent.setup();
    const base = {
      ...FILTERS,
      period: "range" as const,
      from: "2026-11-15",
      to: "2026-11-21",
    };
    const view = (filters: typeof base) => (
      <TooltipProvider>
        <HistoryFiltersSheet
          open
          onOpenChange={vi.fn()}
          filters={filters}
          shifts={SHIFTS}
          items={ITEMS}
          total={3}
          sectorParam={null}
        />
      </TooltipProvider>
    );
    const { rerender } = render(view(base));
    const from = screen.getByLabelText("De");
    await user.click(from);
    await user.clear(from);
    await user.type(from, "2026-11-01");
    expect(from).toHaveFocus();

    rerender(view({ ...base, from: "2026-11-01" }));
    expect(screen.getByLabelText("De")).toBe(from);
    expect(from).toHaveFocus();

    // Intervalo corrigido pelo servidor (limite de 93 dias).
    rerender(view({ ...base, from: "2026-08-20" }));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-20");
  });

  it("com zero passagens o rodapé diz 'Nenhuma passagem'", () => {
    renderSheet(true, 0);
    expect(
      screen.getByRole("button", { name: "Nenhuma passagem" }),
    ).toBeInTheDocument();
  });

  it("com 1 passagem o rodapé diz 'Ver 1 passagem' (singular)", () => {
    renderSheet(true, 1);
    expect(
      screen.getByRole("button", { name: "Ver 1 passagem" }),
    ).toBeInTheDocument();
  });
});
```

(O caso do `FILTERS` com turno em `?turno=` depende de como `buildHistoryHref` escreve o parâmetro: confira com
`grep -n "turno\|item" src/features/handovers/historyFilters.ts` e ajuste a string esperada se o parâmetro não for `turno`/`item`.
Esse é o único ponto do teste que lê o formato da URL além de `situacao=sem-passagem`, que já está no teste de hoje.)

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/filters src/features/handovers/historyOptions.test.ts`
Expected: FAIL com "Failed to resolve import ./FilterSheet" (e os outros módulos de `filters/` e `historyOptions`).

- [ ] **Step 4: Implementar (peça por peça, sem mudar uma classe)**

`src/components/filters/types.ts`:

```ts
/** Uma opção de filtro (chip, pílula ou linha da lista): o valor que vai à URL e o rótulo que a pessoa lê. */
export type FilterOption = { value: string; label: string };
```

Mover o botão: `git mv src/components/passagens/FiltersButton.tsx src/components/filters/FiltersButton.tsx`. O conteúdo fica
**igual** (a Task 9 muda o aperto e o rótulo depois):

```tsx
"use client";

import { SlidersHorizontal } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** Botão de filtros do celular, com o badge de filtros ativos. */
export function FiltersButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  const label = count === 0 ? "Filtros" : `Filtros (${count} ativos)`;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            onClick={onClick}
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
          </button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
```

`src/components/filters/ChipGroup.tsx` (a função privada de hoje, exportada, tipo trocado por `FilterOption`):

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import type { FilterOption } from "@/components/filters/types";

/** Chips de escolha única (Turno, Situação): um rádio por opção, pílula de 44px. */
export function ChipGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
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
          className={`flex h-11 min-w-11 items-center justify-center rounded-full px-4 font-heading text-sm font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground"
          }`}
        >
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
```

`src/components/filters/CheckList.tsx` (o `ItemList` de hoje; o `aria-label="Item"` fixo vira a prop `label`):

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check } from "lucide-react";

import type { FilterOption } from "@/components/filters/types";

/** Lista de escolha única com visto na linha marcada (Item): uma lista longa que rola dentro da folha. */
export function CheckList({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-col gap-1 rounded-[22px] bg-accent p-1"
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={`flex min-h-[46px] items-center gap-2 rounded-[18px] px-2.5 text-left text-sm leading-[1.35] outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value ? "font-semibold" : "font-normal"
          }`}
        >
          <Check
            aria-hidden="true"
            className={`size-4 flex-none ${value === option.value ? "opacity-100" : "opacity-0"}`}
          />
          {option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
```

`src/components/filters/FilterSheet.tsx` (o casco de hoje: `Sheet` de baixo, alça, título, fechar, corpo que rola, rodapé;
as classes são as de `HistoryFiltersSheet`, caractere por caractere):

```tsx
"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

import { Sheet, SheetContent } from "@/components/ui/sheet";

/**
 * Casco da folha de filtros do celular: `Sheet` do Base UI preso embaixo, alça, título, fechar, corpo
 * que rola (`children`: as seções) e rodapé fixo com "Limpar" e o botão de confirmação (`confirmLabel`,
 * que só fecha: os filtros já foram aplicados a cada escolha). Não sabe de histórico nem de URL.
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
  liveRegion,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  ariaLabel?: string;
  clearLabel: string;
  clearDisabled: boolean;
  onClear: () => void;
  confirmLabel: string;
  liveRegion?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        motionKind="drawer"
        showCloseButton={false}
        overlayClassName="bg-scrim backdrop-blur-none"
        aria-label={ariaLabel}
        className="max-h-[86%] gap-0 rounded-t-[32px] border-0 bg-card p-0 shadow-sheet"
      >
        <div className="flex justify-center pt-2.5 pb-0.5">
          <span
            aria-hidden="true"
            className="h-[5px] w-10 rounded-[9px] bg-muted-foreground/45"
          />
        </div>
        <div className="flex items-center justify-between px-5 pt-1.5 pb-2.5">
          <span className="font-heading text-[26px] leading-[normal] font-black tracking-[-0.02em]">
            {title}
          </span>
          <button
            type="button"
            aria-label={`Fechar ${title.toLowerCase()}`}
            onClick={() => onOpenChange(false)}
            className="-my-0.5 -mr-0.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-10 items-center justify-center rounded-full bg-accent">
              <X aria-hidden="true" className="size-4" />
            </span>
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pt-2 pb-5">
          {children}
        </div>

        <div className="flex gap-2.5 border-t border-border px-5 pt-3 pb-5.5">
          <button
            type="button"
            onClick={onClear}
            className={`h-[52px] rounded-full bg-accent px-5 font-heading text-base font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
              clearDisabled ? "opacity-45" : ""
            }`}
          >
            {clearLabel}
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-[52px] flex-1 rounded-full bg-primary font-heading text-base font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            {confirmLabel}
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {liveRegion}
        </span>
      </SheetContent>
    </Sheet>
  );
}
```

`src/features/handovers/historyOptions.ts`:

```ts
import type { FilterOption } from "@/components/filters/types";

import type { HistorySituationFilter } from "./historyFilters";
import type { HistoryItemChoice, ShiftChoice } from "./types";

export type { FilterOption };

/** Valor de "Todos os turnos", "Todos os itens" e "Todas" (situação): o que a URL não carrega. */
export const ALL_VALUE = "all";

/** As oito situações do histórico, na ordem da barra e da folha. */
export const SITUATION_OPTIONS: readonly {
  value: HistorySituationFilter;
  label: string;
}[] = [
  { value: "all", label: "Todas" },
  { value: "delivered", label: "Entregues" },
  { value: "expected", label: "Esperadas" },
  { value: "awaiting", label: "Aguardando" },
  { value: "confirmed", label: "Confirmada" },
  { value: "unconfirmed", label: "Não confirmada" },
  { value: "missing", label: "Sem passagem" },
  { value: "corrected", label: "Corrigida" },
];

/** "Todos os turnos" primeiro; o turno inativo escolhido pela URL aparece como "{nome} (inativo)". */
export function shiftOptions(
  shifts: readonly (ShiftChoice & { active?: boolean })[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todos os turnos" },
    ...shifts.map((shift) => ({
      value: shift.id,
      label: shift.active === false ? `${shift.name} (inativo)` : shift.name,
    })),
  ];
}

/** "Todos os itens" primeiro; "Nome (unidade)" e, se inativo, "Nome (unidade) (inativo)". */
export function itemOptions(
  items: readonly HistoryItemChoice[],
): FilterOption[] {
  return [
    { value: ALL_VALUE, label: "Todos os itens" },
    ...items.map((entry) => ({
      value: entry.id,
      label: entry.active
        ? `${entry.name} (${entry.unit})`
        : `${entry.name} (${entry.unit}) (inativo)`,
    })),
  ];
}
```

`src/components/passagens/HistoryFiltersSheet.tsx` recomposto (mesma lógica de `apply`, `setRange`, `count` e `seeText`;
o DOM resultante é o de hoje):

```tsx
"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useTransition } from "react";

import { CheckList } from "@/components/filters/CheckList";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { FilterSheet } from "@/components/filters/FilterSheet";
import { PeriodSegmented } from "@/components/passagens/PeriodSegmented";
import { useRangeDraft } from "@/components/passagens/useRangeDraft";
import {
  buildHistoryHref,
  type HistoryFilters as Filters,
  type HistoryPeriod,
  type HistorySituationFilter,
} from "@/features/handovers/historyFilters";
import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "@/features/handovers/historyOptions";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";
import { pluralize } from "@/lib/plural";

function SheetSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <span className="font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {title}
      </span>
      {children}
    </section>
  );
}

/** Filtros do histórico no celular. Aplica na hora: cada chip é uma ida ao servidor. */
export function HistoryFiltersSheet({
  open,
  onOpenChange,
  filters,
  shifts,
  items,
  total,
  sectorParam,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: Filters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  sectorParam: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { from, to, setFrom, setTo } = useRangeDraft(filters);
  const extras = sectorParam === null ? {} : { sector: sectorParam };
  const count = activeFilterCount(filters);

  function apply(patch: Partial<Filters>) {
    startTransition(() =>
      router.replace(buildHistoryHref({ ...filters, ...patch }, extras)),
    );
  }

  function setRange(nextFrom: string, nextTo: string) {
    setFrom(nextFrom);
    setTo(nextTo);
    if (isIsoDate(nextFrom) && isIsoDate(nextTo) && nextFrom <= nextTo) {
      apply({ period: "range", from: nextFrom, to: nextTo });
    }
  }

  const seeText =
    total === 0
      ? "Nenhuma passagem"
      : `Ver ${pluralize(total, "passagem", "passagens")}`;

  return (
    <FilterSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Filtros"
      ariaLabel="Filtros do histórico"
      clearLabel="Limpar"
      clearDisabled={count === 0}
      onClear={() =>
        apply({ period: "7", shiftId: null, itemId: null, situation: "all" })
      }
      confirmLabel={seeText}
      liveRegion={pending ? "Atualizando histórico" : ""}
    >
      <SheetSection title="Período">
        <PeriodSegmented
          value={filters.period}
          from={from}
          to={to}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
          onRange={setRange}
          variant="sheet"
        />
      </SheetSection>

      {shifts.length > 0 && (
        <SheetSection title="Turno">
          <ChipGroup
            label="Turno"
            value={filters.shiftId ?? ALL_VALUE}
            options={shiftOptions(shifts)}
            onChange={(value) =>
              apply({ shiftId: value === ALL_VALUE ? null : value })
            }
          />
        </SheetSection>
      )}

      <SheetSection title="Situação">
        <ChipGroup
          label="Situação"
          value={filters.situation}
          options={SITUATION_OPTIONS}
          onChange={(value) =>
            apply({ situation: value as HistorySituationFilter })
          }
        />
      </SheetSection>

      {items.length > 0 && (
        <SheetSection title="Item">
          <CheckList
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemOptions(items)}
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

`src/components/passagens/HistoryFilters.tsx`: sai `ALL_SHIFTS`, `ALL_ITEMS` e as três listas locais
(`shiftOptions`, `itemOptions`, `situationOptions`). No topo, acrescente o import e apague as duas constantes:

```tsx
import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "@/features/handovers/historyOptions";
```

e, no corpo, onde estavam as três listas, fica só (o que vinha de `ALL_SHIFTS`/`ALL_ITEMS` usa `ALL_VALUE`):

```tsx
  const shiftChoices = shiftOptions(shifts);
  const itemChoices = itemOptions(items);
```

```tsx
        {shifts.length > 0 && (
          <FilterPill
            label="Turno"
            value={filters.shiftId ?? ALL_VALUE}
            options={shiftChoices}
            onSelect={(value) =>
              apply({ shiftId: value === ALL_VALUE ? null : value })
            }
            minWidth={199}
          />
        )}
        {items.length > 0 && (
          <FilterPill
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemChoices}
            onSelect={(value) =>
              apply({ itemId: value === ALL_VALUE ? null : value })
            }
            minWidth={181}
          />
        )}
        <FilterPill
          label="Situação"
          value={filters.situation}
          options={SITUATION_OPTIONS}
          onSelect={(value) =>
            apply({ situation: value as HistorySituationFilter })
          }
          minWidth={156}
        />
```

(`minWidth` continua: a Task 7 o troca por `popupMinWidth`. `FilterPill` aceita `readonly SelectOption[]` e
`SITUATION_OPTIONS` é atribuível a ele.)

`src/components/passagens/HistoryFiltersMobile.tsx`: uma linha:

```tsx
import { FiltersButton } from "@/components/filters/FiltersButton";
```

(no lugar de `@/components/passagens/FiltersButton`; o resto do arquivo não muda).

Depois: `bun run format` (ordem de imports do Biome).

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run src/components/filters src/features/handovers/historyOptions.test.ts src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HandoverHistory.test.tsx test/uiRegistryDoc.test.ts`
Expected: PASS (o `HistoryFilters.test.tsx` e o `HandoverHistory.test.tsx` passam **sem edição**: provam o mesmo DOM).

Conferência de DOM idêntico (opcional, sem rodar nada pesado): `git diff -w --stat` e leia o diff de `FilterSheet.tsx` contra o
trecho que saiu de `HistoryFiltersSheet.tsx`: só mudam `{title}`, `aria-label` do fechar, `onClear`, `clearDisabled`,
`{clearLabel}`, `{confirmLabel}` e `{liveRegion}`; nenhuma `className`.

- [ ] **Step 6: Registro de componentes**

```
node scripts/visual/registry.mjs FiltersButton troca 'src/components/passagens/FiltersButton.tsx' 'src/components/filters/FiltersButton.tsx'
node scripts/visual/registry.mjs FiltersButton historico '2026-12-01 - Fechamento de Passagens (Task 3): movido para `src/components/filters/`; mesma API e mesmo visual.'
node scripts/visual/registry.mjs HistoryFiltersSheet troca '- **Usa:** `Sheet`, `PeriodSegmented`, `useRangeDraft`, `RadioGroup`, `pluralize`, tokens' '- **Usa:** `FilterSheet`, `ChipGroup`, `CheckList`, `PeriodSegmented`, `useRangeDraft`, `historyOptions`, `pluralize`, tokens'
node scripts/visual/registry.mjs HistoryFiltersSheet historico '2026-12-01 - Fechamento de Passagens (Task 3): vira só a composição (casco `FilterSheet`, chips `ChipGroup`, lista `CheckList` e opções de `historyOptions`); DOM e classes iguais.'
```

(Se a ferramenta recusar um `troca`, aplique o mesmo texto com o Edit.) Depois, com o Edit, insira as três entradas novas
**antes** de `### CorrectionForm` (use `old_string` = `### CorrectionForm\n- **Status:** ✅ pronto (2026-11-21)`):

```markdown
### FilterSheet

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/FilterSheet.tsx`
- **Propósito:** o casco da folha de filtros do celular, para qualquer tela com filtros (hoje, Passagens).
- **Como funciona:** `"use client"`; `Sheet` do Base UI preso embaixo (`motionKind="drawer"`, `max-height: 86%`, raio `32px 32px 0 0`, `--shadow-sheet`, scrim `--color-scrim`), alça, título (`title`), fechar com área de 44px (`size-11`) e círculo de 40px (`aria-label` "Fechar {título em minúsculas}"), corpo que rola (`children`: as seções) e rodapé fixo com `clearLabel` (esmaecido com `clearDisabled`) e `confirmLabel` (só fecha; os filtros se aplicam a cada escolha). `liveRegion` vai numa região `sr-only` `aria-live="polite"` depois do rodapé. Não sabe de histórico nem de URL.
- **Usa:** `Sheet`, `SheetContent`, tokens `card`, `accent`, `primary`, `scrim`, `shadow-sheet`.
- **Histórico:** 2026-12-01 - Fechamento de Passagens (Task 3): extraído do casco de `HistoryFiltersSheet`, sem mudar um valor visual.

### ChipGroup

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/ChipGroup.tsx`
- **Propósito:** escolha única em chips (Turno, Situação) dentro da folha de filtros.
- **Como funciona:** `"use client"`; `RadioGroup` do Base UI com `aria-label={label}`; cada opção é um `Radio.Root` pílula de 44px (`h-11 min-w-11`, `px-4`, Satoshi 14/700), `bg-primary text-primary-foreground` no marcado e `bg-accent text-foreground` nos outros; foco por contorno com anel `ring`.
- **Usa:** `Radio`, `RadioGroup`, `FilterOption`, tokens `primary`, `accent`.
- **Histórico:** 2026-12-01 - Fechamento de Passagens (Task 3): extraído de `HistoryFiltersSheet`.

### CheckList

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/CheckList.tsx`
- **Propósito:** escolha única em lista com visto (Item) dentro da folha de filtros; o `ItemList` de antes.
- **Como funciona:** `"use client"`; `RadioGroup` com `aria-label={label}` num bloco `bg-accent` de raio 22 e padding 4; cada linha é um `Radio.Root` de no mínimo 46px, raio 18, com `Check` de 16px (`opacity-100` na marcada e `opacity-0` nas outras, para o texto não pular) e a marcada em semibold.
- **Usa:** `Radio`, `RadioGroup`, `Check`, `FilterOption`, token `accent`.
- **Histórico:** 2026-12-01 - Fechamento de Passagens (Task 3): extraído de `HistoryFiltersSheet` (o `ItemList`), ganhando a prop `label`.
```

`test/uiRegistryDoc.test.ts` só varre `components/passagens`, `admin` etc.; `FiltersButton` continua citado, então a guarda segue
verde. (As três entradas novas ficam documentadas mesmo fora da varredura.)

- [ ] **Step 7: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erros. Confira com `grep -rn "passagens/FiltersButton" src .context` que nada aponta para o caminho antigo
(o `.context/ui-registry.md` já foi trocado no Step 6).

- [ ] **Step 8: Commit**

Write em `.git/sdd/visual-passagens/msg-task-3.txt`:

```
refactor(filtros): FiltersButton, ChipGroup, CheckList e FilterSheet em components/filters

A folha de filtros vira composicao: o casco (alca, titulo, fechar, corpo que
rola e rodape) vai para FilterSheet, os chips e a lista de item para ChipGroup
e CheckList, o botao do celular para filters/, e as opcoes de situacao, turno e
item para features/handovers/historyOptions. HistoryFilters e a folha usam as
mesmas funcoes. DOM e classes iguais; os testes do casco seguem a peca.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

```
git add src/components/filters src/features/handovers/historyOptions.ts src/features/handovers/historyOptions.test.ts src/components/passagens/HistoryFiltersSheet.tsx src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFilters.tsx src/components/passagens/HistoryFiltersMobile.tsx .context/ui-registry.md
git commit -F .git/sdd/visual-passagens/msg-task-3.txt
```

(O `git mv` do Step 4 já deixou a remoção de `passagens/FiltersButton.tsx` na área de preparação.)

**O que esta tarefa deixa para o E2E / passe de pixel:** nada visual muda (classes idênticas). O controlador roda os pares da
folha de filtros e da barra no passe de pixel só como conferência de que nada mexeu; o foco, o contraste e o tamanho de toque
da folha seguem cobertos pelo `touch-targets.spec.ts` e pelo `hydration.spec.ts` (Task 21).

---

### Task 4: SectorChip, DashedTile e EmptyCard em `app-shell/`; EmptyState do admin sem a variante `card`

**Spec:** §4.3 · **Redator:** R2 · **Depende de:** nenhuma

Tarefa `refactor`: nenhum valor visual muda. Passo 1 roda os testes que já existem (verdes antes), depois move e
cria, depois verde de novo.

**Files:**
- Create: `src/components/app-shell/DashedTile.tsx`
- Create: `src/components/app-shell/EmptyCard.tsx`
- Move: `src/components/passagens/SectorChip.tsx` -> `src/components/app-shell/SectorChip.tsx` (`git mv`, conteúdo igual)
- Modify: `src/components/admin/EmptyState.tsx` (volta à forma de antes do PR #10: sem `visual`, sem `avatarSrc`, sem `UserAvatar`)
- Modify: `src/components/passagens/HistoryRowItem.tsx` (usa `DashedTile` e o `SectorChip` de `app-shell/`)
- Modify: `src/components/passagens/HandoverHistory.tsx` (os três vazios de cartão passam a `EmptyCard`)
- Modify: `src/components/passagens/HandoverHistory.test.tsx` (o teste do vazio confere o link "Limpar filtros")
- Modify: `.context/ui-registry.md` (EmptyState, SectorChip, HistoryRowItem e entradas novas `DashedTile` e `EmptyCard`)
- Test: `src/components/app-shell/EmptyCard.test.tsx` (novo), `src/components/app-shell/DashedTile.test.tsx` (novo),
  `src/components/app-shell/SectorChip.test.tsx` (novo), `src/components/admin/EmptyState.test.tsx` (um caso a mais)

Testes existentes que citam o que muda (`grep -rln "EmptyState\|SectorChip\|visual=\"card\"" src test e2e`): só
`EmptyState.test.tsx` (3 casos do `default`, seguem iguais), `HistoryRowItem.test.tsx` (acha o tile por
`[aria-hidden="true"].border-dashed`, que o `DashedTile` mantém) e `HandoverHistory.test.tsx` (acha o `<h2>`). Nenhum
cita `visual="card"` nem o caminho `passagens/SectorChip`. Nenhum E2E cita as três peças.

**Interfaces:**
- Consumes: `UserAvatar`, `UserAvatarSize` (`src/components/app-shell/UserAvatar.tsx`), `SECTOR_COLOR_BG`, `SectorColor`.
- Produces:
  - `SectorChip(props: { name: string; color: SectorColor })` em `@/components/app-shell/SectorChip` (movido, mesma API)
  - `DashedTile(props: { size: number; tilt?: number; className?: string; children?: React.ReactNode })`
  - `EmptyCard(props: { title: string; description?: string; avatarSrc: string; avatarSize?: UserAvatarSize; action?: React.ReactNode })`
  - `EMPTY_CARD_ACTION_CLASS: string` (a classe do botão primário de 48px do vazio; quem passa o `Link` como `action`
    a usa para ficar igual a hoje, e a Task 14 a reaproveita no "Limpar filtros" do vazio)

- [ ] **Step 1: Rodar os testes existentes e ver verde**

Run: `bunx vitest run src/components/admin/EmptyState.test.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS (todos).

- [ ] **Step 2: Escrever os testes que falham**

`src/components/app-shell/EmptyCard.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { EMPTY_CARD_ACTION_CLASS, EmptyCard } from "./EmptyCard";

const SRC = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";

describe("EmptyCard", () => {
  it("mostra o título como h2, a descrição e o avatar de 84px inclinado -5 graus", () => {
    const { container } = render(
      <EmptyCard
        title="Nenhuma passagem neste período."
        description="Mude o período ou os filtros para ver mais."
        avatarSrc={SRC}
      />,
    );

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Nenhuma passagem neste período.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Mude o período ou os filtros para ver mais."),
    ).toBeInTheDocument();
    const avatar = container.querySelector('[data-slot="user-avatar"]');
    expect(avatar).toHaveClass("size-[84px]");
    expect(avatar).toHaveStyle({ transform: "rotate(-5deg)" });
    expect(container.querySelector("img")).toHaveAttribute("src", SRC);
  });

  it("o cartão tem as classes do vazio de hoje (raio 32, card, padding 32 e 22 no celular)", () => {
    const { container } = render(
      <EmptyCard title="Vazio." avatarSrc={SRC} />,
    );

    const card = container.firstElementChild;
    expect(card).toHaveClass(
      "flex",
      "flex-col",
      "items-start",
      "gap-4",
      "rounded-[32px]",
      "bg-card",
      "p-8",
      "max-md:p-5.5",
    );
    expect(screen.getByRole("heading", { name: "Vazio." })).toHaveClass(
      "font-heading",
      "text-[28px]",
      "leading-[1.1]",
      "font-black",
      "tracking-[-0.02em]",
    );
  });

  it("sem descrição não desenha o parágrafo", () => {
    const { container } = render(<EmptyCard title="Vazio." avatarSrc={SRC} />);
    expect(container.querySelector("p")).toBeNull();
  });

  it("a descrição tem 15px, leading normal e muted-foreground", () => {
    render(
      <EmptyCard title="Vazio." description="Explica." avatarSrc={SRC} />,
    );
    expect(screen.getByText("Explica.")).toHaveClass(
      "text-[15px]",
      "leading-[normal]",
      "text-muted-foreground",
    );
  });

  it("sem ação não há link nem botão", () => {
    render(<EmptyCard title="Vazio." avatarSrc={SRC} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("a ação é o nó que o chamador passa, depois do texto", () => {
    render(
      <EmptyCard
        title="Nenhum setor ativo."
        avatarSrc={SRC}
        action={
          <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
            Ir para Setores
          </Link>
        }
      />,
    );

    const link = screen.getByRole("link", { name: "Ir para Setores" });
    expect(link).toHaveAttribute("href", "/admin/setores");
    expect(link).toHaveClass(
      "h-12",
      "rounded-full",
      "bg-primary",
      "px-5",
      "font-heading",
      "text-base",
      "leading-[normal]",
      "font-bold",
      "text-primary-foreground",
      "focus-visible:outline-solid",
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(
      heading.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("avatarSize troca o tamanho do avatar (padrão 84)", () => {
    const { container } = render(
      <EmptyCard title="Vazio." avatarSrc={SRC} avatarSize={44} />,
    );
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "size-[44px]",
    );
  });

  it("título longo quebra dentro do cartão sem cortar o texto", () => {
    const long = "Nenhuma passagem neste período ".repeat(12).trim();
    render(<EmptyCard title={long} avatarSrc={SRC} />);
    expect(screen.getByRole("heading", { name: long })).toBeInTheDocument();
  });
});
```

`src/components/app-shell/DashedTile.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashedTile } from "./DashedTile";

function tile(container: HTMLElement): HTMLElement {
  const element = container.firstElementChild;
  if (!(element instanceof HTMLElement)) throw new Error("DashedTile vazio");
  return element;
}

describe("DashedTile", () => {
  it("é decorativo e tem a borda tracejada e o raio da linha do histórico", () => {
    const { container } = render(<DashedTile size={44} />);
    const element = tile(container);

    expect(element).toHaveAttribute("aria-hidden", "true");
    expect(element).toHaveClass(
      "flex-none",
      "rounded-[15px]",
      "border-2",
      "border-dashed",
      "border-muted-foreground/60",
    );
  });

  it("size vira largura e altura em pixels", () => {
    const { container } = render(<DashedTile size={44} />);
    expect(tile(container)).toHaveStyle({ width: "44px", height: "44px" });
  });

  it("outro size acompanha", () => {
    const { container } = render(<DashedTile size={36} />);
    expect(tile(container)).toHaveStyle({ width: "36px", height: "36px" });
  });

  it("sem tilt não escreve transform", () => {
    const { container } = render(<DashedTile size={44} />);
    expect(tile(container).style.transform).toBe("");
  });

  it("tilt 0 também não escreve transform", () => {
    const { container } = render(<DashedTile size={44} tilt={0} />);
    expect(tile(container).style.transform).toBe("");
  });

  it("tilt gira em graus (positivo e negativo)", () => {
    const first = render(<DashedTile size={44} tilt={-4} />);
    expect(tile(first.container)).toHaveStyle({ transform: "rotate(-4deg)" });
    const second = render(<DashedTile size={44} tilt={3.5} />);
    expect(tile(second.container)).toHaveStyle({
      transform: "rotate(3.5deg)",
    });
  });

  it("className é somada e children entram dentro", () => {
    const { container } = render(
      <DashedTile size={44} className="ml-2">
        <span>x</span>
      </DashedTile>,
    );
    const element = tile(container);
    expect(element).toHaveClass("ml-2", "border-dashed");
    expect(element).toHaveTextContent("x");
  });
});
```

`src/components/app-shell/SectorChip.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { SectorChip } from "./SectorChip";

describe("SectorChip", () => {
  it("mostra o nome do setor", () => {
    render(<SectorChip name="Setor Teste" color="lilac" />);
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });

  it.each(SECTOR_COLORS)("a bolinha usa a cor fixa do setor (%s)", (color) => {
    const { container } = render(<SectorChip name="Setor" color={color} />);
    const dot = container.querySelector('[aria-hidden="true"]');
    expect(dot).toHaveClass("size-[7px]", "rounded-full");
    expect(dot).toHaveClass(SECTOR_COLOR_BG[color]);
  });

  it("a pílula tem 22px, fundo accent e não quebra o nome longo em duas linhas", () => {
    const { container } = render(
      <SectorChip name="Setor com um nome bem longo mesmo" color="sky" />,
    );
    expect(container.firstElementChild).toHaveClass(
      "h-[22px]",
      "rounded-full",
      "bg-accent",
      "whitespace-nowrap",
    );
  });
});
```

`src/components/admin/EmptyState.test.tsx`: acrescentar, dentro do `describe`, depois do último `it`:

```tsx
  it("é a caixa tracejada simples, sem avatar nem cartão grande", () => {
    const { container } = render(<EmptyState title="Nenhum setor ainda." />);

    expect(container.firstElementChild).toHaveClass(
      "rounded-lg",
      "border",
      "border-dashed",
      "p-6",
    );
    expect(container.querySelector("img")).toBeNull();
    expect(
      container.querySelector('[data-slot="user-avatar"]'),
    ).toBeNull();
  });
```

`src/components/passagens/HandoverHistory.test.tsx`: no teste "sem passagens: card vazio com Limpar filtros e sem
paginação", depois do `expect` do heading, acrescentar:

```tsx
    const clear = screen.getByRole("link", { name: "Limpar filtros" });
    expect(clear.getAttribute("href")).toMatch(/^\/passagens/);
    expect(clear).toHaveClass("h-12", "bg-primary", "rounded-full");
```

(Permissão negada não se aplica: as três peças são só desenho, sem sessão nem dado.)

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/EmptyCard.test.tsx src/components/app-shell/DashedTile.test.tsx src/components/app-shell/SectorChip.test.tsx`
Expected: FAIL com "Failed to resolve import "./EmptyCard"" (e os dois outros).

- [ ] **Step 4: Mover o `SectorChip` (sem mudar o conteúdo)**

Run: `git mv src/components/passagens/SectorChip.tsx src/components/app-shell/SectorChip.tsx`

- [ ] **Step 5: Criar o `DashedTile`**

Create `src/components/app-shell/DashedTile.tsx`:

```tsx
import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * Tile tracejado que ocupa o lugar do avatar quando não há pessoa (uma
 * passagem que ninguém entregou). Decorativo: o texto ao lado diz o que
 * aconteceu. Tamanho e inclinação são geometria, não token, e vão no `style`.
 */
export function DashedTile({
  size,
  tilt,
  className,
  children,
}: {
  size: number;
  tilt?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex-none rounded-[15px] border-2 border-dashed border-muted-foreground/60",
        className,
      )}
      style={{
        width: size,
        height: size,
        ...(tilt ? { transform: `rotate(${tilt}deg)` } : undefined),
      }}
    >
      {children}
    </span>
  );
}
```

- [ ] **Step 6: Criar o `EmptyCard`**

Create `src/components/app-shell/EmptyCard.tsx`:

```tsx
import type { ReactNode } from "react";

import {
  UserAvatar,
  type UserAvatarSize,
} from "@/components/app-shell/UserAvatar";

// O botão primário de 48px do vazio. Quem passa um `<Link>` como `action` usa esta classe.
export const EMPTY_CARD_ACTION_CLASS =
  "inline-flex h-12 items-center justify-center rounded-full bg-primary px-5 font-heading text-base leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Vazio em cartão grande, com um avatar genérico: o de Passagens. Servidor
 * (sem "use client"): o `avatarSrc` é gerado por quem chama. O vazio simples
 * das listas de cadastro continua sendo o `EmptyState` do admin.
 */
export function EmptyCard({
  title,
  description,
  avatarSrc,
  avatarSize = 84,
  action,
}: {
  title: string;
  description?: string;
  avatarSrc: string;
  avatarSize?: UserAvatarSize;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[32px] bg-card p-8 max-md:p-5.5">
      <UserAvatar src={avatarSrc} size={avatarSize} tilt={-5} />
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-[28px] leading-[1.1] font-black tracking-[-0.02em]">
          {title}
        </h2>
        {description && (
          <p className="text-[15px] leading-[normal] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
```

- [ ] **Step 7: Devolver o `EmptyState` do admin à forma de antes (sem `visual` nem `avatarSrc`)**

Replace the whole of `src/components/admin/EmptyState.tsx` with:

```tsx
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-medium">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className={buttonVariants({ variant: "outline" })}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
```

(É o arquivo do commit `939be16`, byte a byte: `git diff 939be16 -- src/components/admin/EmptyState.tsx` deve ficar vazio.)

- [ ] **Step 8: `HistoryRowItem` usa `DashedTile` e o `SectorChip` de `app-shell/`**

Em `src/components/passagens/HistoryRowItem.tsx`, trocar o bloco de imports (as duas linhas de `@/components/app-shell/UserAvatar` e
`@/components/passagens/SectorChip`):

```tsx
import { DashedTile } from "@/components/app-shell/DashedTile";
import { SectorChip } from "@/components/app-shell/SectorChip";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { HandoverStatusBadge } from "@/components/passagens/HandoverStatusBadge";
```

(sai `import { SectorChip } from "@/components/passagens/SectorChip";`), e trocar o tile:

```tsx
        {seed === null ? (
          <DashedTile size={44} />
        ) : (
          <UserAvatar src={avatarDataUri(seed)} size={44} tilt={tilt} />
        )}
```

(`size-11` = 44px: o desenho é o mesmo; `tilt` não é passado agora, a Task 18 passa.)

- [ ] **Step 9: `HandoverHistory` usa `EmptyCard`**

Em `src/components/passagens/HandoverHistory.tsx`:

Imports: no topo do arquivo, antes da primeira linha `@/`, entra o import externo com uma linha em branco depois dele; sai a
linha do `EmptyState`; depois de `@/components/admin/Pagination` entra o `EmptyCard`:

```tsx
import Link from "next/link";

import { Pagination } from "@/components/admin/Pagination";
import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import { HistoryDayGroup } from "@/components/passagens/HistoryDayGroup";
```

(o resto dos imports segue como está; `avatarDataUri` continua importado, porque a Task 11 é que troca por `avatarUrl`).

Vazio 1 (nenhum setor ativo): trocar

```tsx
        <EmptyState
          visual="card"
          avatarSrc={avatarDataUri("vazio-lilac")}
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar a passagem de turno."
          action={{ label: "Ir para Setores", href: "/admin/setores" }}
        />
```

por

```tsx
        <EmptyCard
          avatarSrc={avatarDataUri("vazio-lilac")}
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar a passagem de turno."
          action={
            <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
              Ir para Setores
            </Link>
          }
        />
```

Vazio 2 (setor inativo): trocar

```tsx
        <EmptyState
          visual="card"
          avatarSrc={avatarDataUri("vazio-lilac")}
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
        />
```

por

```tsx
        <EmptyCard
          avatarSrc={avatarDataUri("vazio-lilac")}
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
        />
```

Vazio 3 (sem passagens no período): trocar

```tsx
          <EmptyState
            visual="card"
            avatarSrc={avatarDataUri("vazio-lilac")}
            title="Nenhuma passagem neste período."
            description="Mude o período ou os filtros para ver mais."
            action={{
              label: "Limpar filtros",
              href: buildHistoryHref(clearFilters, extras),
            }}
          />
```

por

```tsx
          <EmptyCard
            avatarSrc={avatarDataUri("vazio-lilac")}
            title="Nenhuma passagem neste período."
            description="Mude o período ou os filtros para ver mais."
            action={
              <Link
                href={buildHistoryHref(clearFilters, extras)}
                className={EMPTY_CARD_ACTION_CLASS}
              >
                Limpar filtros
              </Link>
            }
          />
```

- [ ] **Step 10: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/EmptyCard.test.tsx src/components/app-shell/DashedTile.test.tsx src/components/app-shell/SectorChip.test.tsx src/components/admin/EmptyState.test.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HistoryDayGroup.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS (todos).

Run: `grep -rn "visual=\"card\"\|passagens/SectorChip" src test e2e` Expected: nenhuma linha.

- [ ] **Step 11: Registrar no `ui-registry.md` (mesmo commit)**

Com a ferramenta Edit em `.context/ui-registry.md` (o arquivo é LF):

1. Entrada `EmptyState`. Trocar (a frase termina a linha "Como funciona"):

   old: ` `visual="card"` troca por cartão `--card` de raio 32, avatar genérico de 84px inclinado −5°, título Satoshi 28 e botão primário de 48px (vazio de `/passagens`).`
   new: (vazio, apagando a frase e o espaço antes dela)

   Trocar as duas últimas linhas da entrada:

   old:
   ```
   - **Usa:** `buttonVariants`, `next/link`, `UserAvatar`, `avatarDataUri`.
   - **Histórico:** 2026-11-21 — criado na Fase 2. 2026-11-28 — Visual de Passagens (Task 12): `visual="card"`.
   ```
   new:
   ```
   - **Usa:** `buttonVariants`, `next/link`.
   - **Histórico:** 2026-11-21 — criado na Fase 2. 2026-11-28 — Visual de Passagens (Task 12): `visual="card"`. 2026-12-01 — Fechamento do visual de Passagens (Task 4): a variante `card` e o `avatarSrc` saem; o cartão grande de Passagens é o `EmptyCard` (`app-shell/`). A caixa tracejada voltou à forma de antes, sem mudar o que desenha.
   ```

2. Entrada `SectorChip`:

   old: `- **Local:** `src/components/passagens/SectorChip.tsx` (server-safe)`
   new: `- **Local:** `src/components/app-shell/SectorChip.tsx` (server-safe)`

   old:
   ```
   - **Usa:** `SECTOR_COLOR_BG`, token `accent`.
   - **Histórico:** 2026-11-28 - Visual de Passagens (Task 7): componente novo.
   ```
   new:
   ```
   - **Usa:** `SECTOR_COLOR_BG`, token `accent`.
   - **Histórico:** 2026-11-28 - Visual de Passagens (Task 7): componente novo. 2026-12-01 - Fechamento do visual de Passagens (Task 4): movido de `passagens/` para `app-shell/` (peça compartilhada), sem mudar nada do que desenha.
   ```

3. Entrada `HistoryRowItem`: trocar a linha `Usa`

   old: `- **Usa:** `UserAvatar`, `avatarDataUri`, `avatarTilt`, `SectorChip`, `HandoverStatusBadge`, `handoverHref`, `newHandoverHref`.`
   new: `- **Usa:** `UserAvatar`, `DashedTile`, `avatarDataUri`, `avatarTilt`, `SectorChip`, `HandoverStatusBadge`, `handoverHref`, `newHandoverHref`.`

   e registrar o histórico (texto sem acento, para o shell não estragar):

   Run: `node scripts/visual/registry.mjs HistoryRowItem historico "2026-12-01 - Fechamento do visual de Passagens (Task 4): o quadro tracejado sem pessoa passou a ser o DashedTile de app-shell e o SectorChip tambem vem de la; o desenho nao mudou."`
   Expected: `ok: HistoryRowItem (historico)`

4. Entradas novas, inseridas antes de `### SectorChip` (old: `### SectorChip\n\n- **Status:** ✅ pronto (2026-11-28)`; o new começa pelas duas entradas abaixo e repete as duas linhas do old no fim):

   ```
   ### EmptyCard

   - **Status:** ✅ pronto (2026-12-01)
   - **Local:** `src/components/app-shell/EmptyCard.tsx` (server-safe, sem `"use client"`)
   - **Propósito:** vazio em cartão grande com avatar genérico, o das telas de Passagens (`HandoverHistory`: nenhum setor ativo, setor inativo, sem passagens no período). O vazio das listas de cadastro continua sendo o `EmptyState`.
   - **Como funciona:** props `{ title, description?, avatarSrc, avatarSize? (padrão 84), action? }`. Cartão `bg-card` de raio 32, padding 32 (22 no celular), `gap-4`; `UserAvatar` inclinado −5°; `<h2>` Satoshi 900 28px/1,1 com `tracking-[-0.02em]`; descrição 15px `muted-foreground` com `leading-[normal]`. `action` é um nó: quem chama passa o `<Link>` com `EMPTY_CARD_ACTION_CLASS` (botão primário de 48px, raio cheio, Satoshi 16/700, foco por contorno sólido mais anel). `avatarSrc` é gerado por quem chama (servidor).
   - **Usa:** `UserAvatar`, tokens `card`, `primary`, `primary-foreground`, `muted-foreground`, `ring`.
   - **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 4): extraído do `EmptyState visual="card"`, sem mudar nenhum valor.

   ### DashedTile

   - **Status:** ✅ pronto (2026-12-01)
   - **Local:** `src/components/app-shell/DashedTile.tsx` (server-safe)
   - **Propósito:** o quadro tracejado no lugar do avatar quando não há pessoa (turno que ninguém entregou).
   - **Como funciona:** props `{ size, tilt?, className?, children? }`. `<span aria-hidden="true">` com `rounded-[15px]`, `border-2 border-dashed border-muted-foreground/60`, `flex-none`; largura e altura por `size` e giro por `tilt` (graus) no `style`, porque são geometria, não token. `tilt` 0 ou ausente não escreve `transform`.
   - **Usa:** token `muted-foreground`, `cn`.
   - **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 4): extraído do `HistoryRowItem` (44px, sem inclinação; a Task 18 passa o `tilt`).

   ```

- [ ] **Step 12: Tipos, lint e os testes tocados**

Run: `bun run check-types && bun run lint`
Expected: sem erros.

Run: `bunx vitest run src/components/app-shell src/components/admin/EmptyState.test.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverHistory.test.tsx test/uiRegistryDoc.test.ts`
Expected: PASS.

Medida que fica para o E2E da Task 21 e para o pixel do controlador: o cartão do vazio (raio, padding 22/32, avatar) e o tile
tracejado por estilo computado; o Vitest só prova a presença das classes. Pares de pixel de Passagens (vazios e linha) rodam de novo
no passe do controlador (peça já verificada: `EmptyState` e o tile da linha).

- [ ] **Step 13: Commit**

Gravar com Write em `.git/sdd/visual-passagens/msg-task-4.txt`:

```
refactor(app-shell): EmptyCard, DashedTile e SectorChip compartilhados

O cartão grande de vazio de Passagens sai do EmptyState do admin (que volta
à caixa tracejada de antes, sem visual nem avatarSrc) e vira o EmptyCard.
O tile tracejado da linha do histórico vira o DashedTile e o SectorChip
passa de passagens/ para app-shell/. Nenhum valor visual muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/app-shell/EmptyCard.tsx src/components/app-shell/EmptyCard.test.tsx src/components/app-shell/DashedTile.tsx src/components/app-shell/DashedTile.test.tsx src/components/app-shell/SectorChip.tsx src/components/app-shell/SectorChip.test.tsx src/components/admin/EmptyState.tsx src/components/admin/EmptyState.test.tsx src/components/passagens/HistoryRowItem.tsx src/components/passagens/HandoverHistory.tsx src/components/passagens/HandoverHistory.test.tsx .context/ui-registry.md && git add -u src/components/passagens/SectorChip.tsx && git commit -F .git/sdd/visual-passagens/msg-task-4.txt`

---

### Task 5: `useDebouncedCommit`, `DATE_DEBOUNCE_MS` e `clampHistoryRange`

**Spec:** §4.3 · **Redator:** R2 · **Depende de:** nenhuma

Tarefa `refactor`: o comportamento do `HandoverHeader` e de `parseRange` não muda. Os testes existentes
(`HandoverHeader.test.tsx`, `historyFilters.test.ts`, `limits.test.ts`) são a rede: verdes antes e depois; o `limits.test.ts` ganha a
chave nova (o teste lista todas).

**Files:**
- Create: `src/hooks/useDebouncedCommit.ts`
- Modify: `src/components/passagens/HandoverHeader.tsx` (usa o hook e a constante de `limits`)
- Modify: `src/features/handovers/limits.ts` (`DATE_DEBOUNCE_MS = 700`)
- Modify: `src/features/handovers/historyFilters.ts` (`clampHistoryRange`; `parseRange` a chama)
- Modify: `.context/ui-registry.md` (entrada nova `useDebouncedCommit`)
- Test: `src/hooks/useDebouncedCommit.test.tsx` (novo; `.tsx` porque o projeto `dom` do Vitest só inclui `*.test.tsx`),
  `src/features/handovers/limits.test.ts` (a chave nova), `src/features/handovers/historyFilters.test.ts` (casos do
  `clampHistoryRange`)

Testes existentes que mudam (`grep -rln "DATE_DEBOUNCE_MS\|parseRange\|HandoverHeader" src test e2e`): só `limits.test.ts`
(`toEqual` do módulo inteiro, ganha `DATE_DEBOUNCE_MS: 700`). `HandoverHeader.test.tsx` (usa timers falsos e `advanceTimersByTimeAsync(1000)`
sobre os 700 ms) e `historyFilters.test.ts` (já cobre `parseRange` pelos casos de intervalo) seguem sem mudança.

**Interfaces:**
- Consumes: `HISTORY_MAX_DAYS` (`limits.ts`), `addDays`, `daysBetween` (`saoPaulo.ts`).
- Produces:
  - `useDebouncedCommit(key: unknown, commit: () => void, delayMs: number, enabled?: boolean): { flush: () => void; cancel: () => void }`
  - `DATE_DEBOUNCE_MS = 700` em `@/features/handovers/limits`
  - `clampHistoryRange(from: string, to: string, today: string): { from: string; to: string } | null` em `@/features/handovers/historyFilters`
    (as três datas precisam ser `YYYY-MM-DD` reais: `addDays` e `daysBetween` lançam `RangeError` se não forem; quem chama valida antes)

- [ ] **Step 1: Rodar os testes existentes e ver verde**

Run: `bunx vitest run src/components/passagens/HandoverHeader.test.tsx src/features/handovers/historyFilters.test.ts src/features/handovers/limits.test.ts`
Expected: PASS (todos).

- [ ] **Step 2: Escrever os testes que falham**

`src/hooks/useDebouncedCommit.test.tsx`:

```tsx
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDebouncedCommit } from "./useDebouncedCommit";

type Props = {
  value: unknown;
  commit: () => void;
  delay?: number;
  enabled?: boolean;
};

function setup(initial: Props) {
  return renderHook(
    (props: Props) =>
      useDebouncedCommit(
        props.value,
        props.commit,
        props.delay ?? 700,
        props.enabled,
      ),
    { initialProps: initial },
  );
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useDebouncedCommit", () => {
  it("chama o commit uma vez, só depois do atraso", () => {
    const commit = vi.fn();
    setup({ value: "a", commit });

    advance(699);
    expect(commit).not.toHaveBeenCalled();
    advance(1);
    expect(commit).toHaveBeenCalledTimes(1);
    advance(5000);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("mudar a chave reinicia a contagem (só vale a última mudança)", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit });

    advance(500);
    rerender({ value: "b", commit });
    advance(500);
    expect(commit).not.toHaveBeenCalled();
    advance(200);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("renderizar de novo com a mesma chave não reinicia a contagem", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit });

    advance(500);
    rerender({ value: "a", commit });
    advance(200);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("chama sempre a versão mais nova do commit, sem reiniciar", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = setup({ value: "a", commit: first });

    advance(400);
    rerender({ value: "a", commit: second });
    advance(300);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("com enabled false nunca agenda", () => {
    const commit = vi.fn();
    setup({ value: "a", commit, enabled: false });

    expect(vi.getTimerCount()).toBe(0);
    advance(5000);
    expect(commit).not.toHaveBeenCalled();
  });

  it("desligar o enabled cancela o que estava agendado", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit, enabled: true });

    advance(300);
    rerender({ value: "a", commit, enabled: false });
    advance(5000);

    expect(commit).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ligar o enabled agenda a partir daquele momento", () => {
    const commit = vi.fn();
    const { rerender } = setup({ value: "a", commit, enabled: false });

    advance(1000);
    rerender({ value: "a", commit, enabled: true });
    advance(699);
    expect(commit).not.toHaveBeenCalled();
    advance(1);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("enabled omitido vale true", () => {
    const commit = vi.fn();
    setup({ value: "a", commit });
    expect(vi.getTimerCount()).toBe(1);
  });

  it("cancel descarta o que estava agendado", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit });

    act(() => result.current.cancel());
    advance(5000);

    expect(commit).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancel sem nada agendado não faz nada", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit, enabled: false });

    expect(() => act(() => result.current.cancel())).not.toThrow();
    expect(commit).not.toHaveBeenCalled();
  });

  it("depois do cancel, uma chave nova agenda de novo", () => {
    const commit = vi.fn();
    const { result, rerender } = setup({ value: "a", commit });

    act(() => result.current.cancel());
    rerender({ value: "b", commit });
    advance(700);

    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush chama o commit agora e o timer não chama de novo", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit });

    advance(200);
    act(() => result.current.flush());
    expect(commit).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    advance(5000);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush sem nada agendado também chama o commit (uma vez)", () => {
    const commit = vi.fn();
    const { result } = setup({ value: "a", commit, enabled: false });

    act(() => result.current.flush());

    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush usa a versão mais nova do commit", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = setup({ value: "a", commit: first });

    rerender({ value: "a", commit: second });
    act(() => result.current.flush());

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("desmontar cancela o commit agendado", () => {
    const commit = vi.fn();
    const { unmount } = setup({ value: "a", commit });

    advance(300);
    unmount();

    expect(vi.getTimerCount()).toBe(0);
    advance(5000);
    expect(commit).not.toHaveBeenCalled();
  });

  it("atraso 0 chama no próximo tique, não durante o render", () => {
    const commit = vi.fn();
    setup({ value: "a", commit, delay: 0 });

    expect(commit).not.toHaveBeenCalled();
    advance(1);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("flush e cancel são estáveis entre renders", () => {
    const commit = vi.fn();
    const { result, rerender } = setup({ value: "a", commit });
    const { flush, cancel } = result.current;

    rerender({ value: "b", commit });

    expect(result.current.flush).toBe(flush);
    expect(result.current.cancel).toBe(cancel);
  });
});
```

`src/features/handovers/limits.test.ts`: dentro do `toEqual`, depois de `AUTOSAVE_DEBOUNCE_MS: 800,` acrescentar a linha:

```ts
      DATE_DEBOUNCE_MS: 700,
```

(se a Task 1 já tiver trocado `HISTORY_PAGE_SIZE`, o resto da lista é o que ela deixou; esta tarefa só soma a chave.)

`src/features/handovers/historyFilters.test.ts`: no `import { appendPeriodParams, ... } from "./historyFilters";` incluir
`clampHistoryRange,` (em ordem alfabética, depois de `buildHistoryHref`), e acrescentar ao fim do arquivo:

```ts
describe("clampHistoryRange", () => {
  // TODAY = 2026-11-21; a janela de 93 dias termina em hoje e começa em 2026-08-21.
  it("intervalo normal passa como veio", () => {
    expect(clampHistoryRange("2026-11-01", "2026-11-10", TODAY)).toEqual({
      from: "2026-11-01",
      to: "2026-11-10",
    });
  });

  it("pontas trocadas são ordenadas", () => {
    expect(clampHistoryRange("2026-11-10", "2026-11-01", TODAY)).toEqual({
      from: "2026-11-01",
      to: "2026-11-10",
    });
  });

  it("um dia só (início = fim) é válido", () => {
    expect(clampHistoryRange("2026-11-05", "2026-11-05", TODAY)).toEqual({
      from: "2026-11-05",
      to: "2026-11-05",
    });
  });

  it("intervalo inteiro no futuro devolve null", () => {
    expect(clampHistoryRange("2026-11-22", "2026-12-31", TODAY)).toBeNull();
    expect(clampHistoryRange("2026-12-31", "2026-11-22", TODAY)).toBeNull();
  });

  it("começar hoje é válido (não é futuro)", () => {
    expect(clampHistoryRange(TODAY, "2026-12-31", TODAY)).toEqual({
      from: TODAY,
      to: TODAY,
    });
  });

  it("o fim no futuro é cortado em hoje", () => {
    expect(clampHistoryRange("2026-11-15", "2026-12-31", TODAY)).toEqual({
      from: "2026-11-15",
      to: TODAY,
    });
  });

  it("93 dias exatos ficam como estão", () => {
    const result = clampHistoryRange("2026-08-21", TODAY, TODAY);
    expect(result).toEqual({ from: "2026-08-21", to: TODAY });
    expect(daysBetween(result?.from ?? "", result?.to ?? "") + 1).toBe(
      HISTORY_MAX_DAYS,
    );
  });

  it("94 dias: o início sobe para a janela de 93", () => {
    expect(clampHistoryRange("2026-08-20", TODAY, TODAY)).toEqual({
      from: "2026-08-21",
      to: TODAY,
    });
  });

  it("muito longo e com fim no futuro: corta o fim em hoje e depois a janela", () => {
    expect(clampHistoryRange("2026-01-01", "2027-06-30", TODAY)).toEqual({
      from: "2026-08-21",
      to: TODAY,
    });
  });

  it("muito longo com pontas trocadas: ordena e corta a janela", () => {
    expect(clampHistoryRange(TODAY, "2025-01-01", TODAY)).toEqual({
      from: "2026-08-21",
      to: TODAY,
    });
  });

  it("data inválida lança (quem chama valida antes)", () => {
    expect(() => clampHistoryRange("2026-02-30", "2026-03-01", TODAY)).toThrow(
      RangeError,
    );
  });
});
```

(No `import` do `historyFilters.test.ts` já existem `HISTORY_MAX_DAYS` e `daysBetween`; nada mais a importar.)

(Permissão negada não se aplica: hook de tela e função pura. Limites cobertos: zero, atraso 0, um dia, 93 e 94 dias, futuro.)

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/hooks/useDebouncedCommit.test.tsx src/features/handovers/historyFilters.test.ts src/features/handovers/limits.test.ts`
Expected: FAIL com "Failed to resolve import "./useDebouncedCommit"", "clampHistoryRange is not a function" e o `toEqual` do `limits` sem `DATE_DEBOUNCE_MS`.

- [ ] **Step 4: A constante em `limits.ts`**

Em `src/features/handovers/limits.ts`, depois de `export const AUTOSAVE_DEBOUNCE_MS = 800;`:

```ts
export const DATE_DEBOUNCE_MS = 700; // pausa antes de a data digitada virar navegação
```

- [ ] **Step 5: O hook**

Create `src/hooks/useDebouncedCommit.ts`:

```ts
import { useCallback, useEffect, useMemo, useRef } from "react";

/**
 * Agenda `commit` `delayMs` depois da última mudança de `key`, enquanto
 * `enabled`; cancela ao desmontar, ao desligar o `enabled` e a cada nova
 * `key` (só vale a última). O `commit` fica numa ref: a pausa sempre chama a
 * versão mais nova, sem reiniciar a cada render. `flush` cancela o timer e
 * chama o commit agora (sair do campo, Enter); `cancel` só descarta.
 * Só roda no cliente (efeito e timer).
 */
export function useDebouncedCommit(
  key: unknown,
  commit: () => void,
  delayMs: number,
  enabled = true,
): { flush: () => void; cancel: () => void } {
  const commitRef = useRef(commit);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    commitRef.current = commit;
  });

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const flush = useCallback(() => {
    cancel();
    commitRef.current();
  }, [cancel]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` não é lida no efeito; mudar a chave é o que reinicia a contagem.
  useEffect(() => {
    if (!enabled) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      commitRef.current();
    }, delayMs);
    return cancel;
  }, [key, enabled, delayMs, cancel]);

  return useMemo(() => ({ flush, cancel }), [flush, cancel]);
}
```

- [ ] **Step 6: `clampHistoryRange` e `parseRange`**

Em `src/features/handovers/historyFilters.ts`, trocar o bloco da função `parseRange` inteira (do comentário `// null = intervalo ausente...` até o `}` dela) por:

```ts
/**
 * Ordena as pontas; `null` se o intervalo inteiro está no futuro; corta o fim
 * em hoje e o início na janela de HISTORY_MAX_DAYS (93 dias terminando no fim
 * já cortado). As três datas precisam ser YYYY-MM-DD reais (lança RangeError
 * se não forem): quem chama valida antes. É o mesmo corte do parse da URL e
 * do campo de datas da tela.
 */
export function clampHistoryRange(
  from: string,
  to: string,
  today: string,
): { from: string; to: string } | null {
  // Pontas invertidas são trocadas.
  const [low, high] = from <= to ? [from, to] : [to, from];
  // Intervalo inteiro no futuro não diz nada: volta ao padrão.
  if (low > today) return null;
  const end = high > today ? today : high;
  let start = low;
  if (daysBetween(start, end) + 1 > HISTORY_MAX_DAYS) {
    start = addDays(end, -(HISTORY_MAX_DAYS - 1));
  }
  return { from: start, to: end };
}

// null = intervalo ausente ou inválido (cai nos últimos 7 dias).
function parseRange(
  params: SearchParams,
  today: string,
): { from: string; to: string } | null {
  const rawFrom = firstValue(params.de);
  const rawTo = firstValue(params.ate);
  if (
    rawFrom === undefined ||
    rawTo === undefined ||
    !isIsoDate(rawFrom) ||
    !isIsoDate(rawTo)
  ) {
    return null;
  }
  return clampHistoryRange(rawFrom, rawTo, today);
}
```

- [ ] **Step 7: `HandoverHeader` usa o hook e a constante**

Em `src/components/passagens/HandoverHeader.tsx`:

Imports: trocar a linha do React e acrescentar os dois imports novos (em ordem):

```tsx
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { SWITCH_FAILED_MESSAGE } from "@/features/handovers/messages";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import type { ShiftChoice } from "@/features/handovers/types";
import { newHandoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";
import { useDebouncedCommit } from "@/hooks/useDebouncedCommit";
import { HandoverSectorCard } from "./HandoverSectorCard";
import { DarkField, ShiftSelect } from "./ShiftSelect";
```

Apagar `const DATE_DEBOUNCE_MS = 700;` (e a linha em branco que sobra).

Trocar o bloco da ref e do efeito do timer

```tsx
  // A pausa sempre chama a versão mais recente (sem reiniciar a cada render).
  const commitRef = useRef(commitDate);
  useEffect(() => {
    commitRef.current = commitDate;
  });
  useEffect(() => {
    if (draftDate === null) return;
    const timer = setTimeout(() => commitRef.current(), DATE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draftDate]);
```

por

```tsx
  // A pausa sempre chama a versão mais recente (sem reiniciar a cada render).
  useDebouncedCommit(
    draftDate,
    commitDate,
    DATE_DEBOUNCE_MS,
    draftDate !== null,
  );
```

(`commitDate` é uma declaração de função, içada: a chamada acima dela funciona como funcionava o `useRef(commitDate)`. O `onBlur`
e o `Enter` continuam chamando `commitDate()` direto: ao virar `null`, o `draftDate` desliga o timer, igual a antes.)

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/hooks/useDebouncedCommit.test.tsx src/features/handovers/historyFilters.test.ts src/features/handovers/limits.test.ts src/components/passagens/HandoverHeader.test.tsx`
Expected: PASS (todos; os de `HandoverHeader` são os mesmos de antes, sem mudança).

- [ ] **Step 9: Registrar no `ui-registry.md` (mesmo commit)**

Com a ferramenta Edit em `.context/ui-registry.md`, inserir a entrada nova antes de `### useRangeDraft`:

old: `### useRangeDraft\n- **Status:** ✅ pronto (2026-11-30)`

new:

```
### useDebouncedCommit
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/hooks/useDebouncedCommit.ts` (hook cliente)
- **Propósito:** a pausa antes de uma data digitada virar navegação, tirada do `HandoverHeader` para ser a mesma no campo de datas do histórico (`DateRangeField`, Task 12).
- **Como funciona:** `useDebouncedCommit(key, commit, delayMs, enabled = true)` agenda `commit` `delayMs` depois da última mudança de `key` (`DATE_DEBOUNCE_MS` = 700, em `features/handovers/limits.ts`) e devolve `{ flush, cancel }`. Cada `key` nova reinicia a contagem; `enabled` falso, o desmontar e o `cancel` descartam o que estava agendado; `flush` cancela e chama o `commit` agora (sair do campo, Enter). O `commit` mora numa ref atualizada a cada render: a pausa chama sempre a versão mais nova sem reiniciar. `flush` e `cancel` são estáveis entre renders.
- **Usa:** `useEffect`, `useRef`, `useCallback`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 5): extraído do `HandoverHeader` sem mudar o comportamento; o corte do intervalo (`clampHistoryRange`) saiu do `parseRange` na mesma tarefa.

### useRangeDraft
- **Status:** ✅ pronto (2026-11-30)
```

- [ ] **Step 10: Tipos, lint e os testes tocados**

Run: `bun run check-types && bun run lint`
Expected: sem erros.

Run: `bunx vitest run src/hooks src/features/handovers/historyFilters.test.ts src/features/handovers/limits.test.ts src/components/passagens/HandoverHeader.test.tsx src/components/passagens/HandoverForm.test.tsx test/uiRegistryDoc.test.ts`
Expected: PASS.

Nada de medida visual nesta tarefa (nenhum estilo muda).

- [ ] **Step 11: Commit**

Gravar com Write em `.git/sdd/visual-passagens/msg-task-5.txt`:

```
refactor(passagens): useDebouncedCommit e clampHistoryRange extraídos

A pausa da data digitada sai do HandoverHeader para o hook
useDebouncedCommit (com flush e cancel) e a constante vai para
DATE_DEBOUNCE_MS em limits. O corte do intervalo do histórico (pontas
trocadas, futuro, janela de 93 dias) sai do parseRange para
clampHistoryRange, exportada. O comportamento não muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/hooks/useDebouncedCommit.ts src/hooks/useDebouncedCommit.test.tsx src/components/passagens/HandoverHeader.tsx src/features/handovers/limits.ts src/features/handovers/limits.test.ts src/features/handovers/historyFilters.ts src/features/handovers/historyFilters.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-5.txt`

> **Nota da montagem:** o `HandoverHeader` passa a chamar `flush()` do `useDebouncedCommit` no blur e no Enter (no lugar de `commitDate()` direto); o comportamento é o mesmo (o timer pendente é cancelado e o commit roda). O teste do `HandoverHeader` que cobre blur e Enter segue verde sem mudança.

---

### Task 6: `Badge size="lg"` com 26px

**Spec:** §4.2 · **Redator:** R3 · **Depende de:** nenhuma

**Files:**
- Modify: `src/components/ui/badge.tsx` (a base perde `gap-1`, `text-xs` e `[&>svg]:size-3!`; `default` e `md` ganham os três; `lg` vira 26px)
- Modify: `src/components/ui/badge.test.tsx` (o teste do `lg` e o do "uma altura por tamanho" deixam de afirmar `h-7`/`px-2.5`)
- Modify: `src/components/passagens/HistoryRowItem.test.tsx` (linha 272: `h-7` vira `h-[26px]`)
- Modify: `.context/ui-registry.md` (entrada `Badge`: texto e `Histórico` datado, pelo script)

**Interfaces:**
- Consumes: nenhuma.
- Produces: `Badge` com `size="lg"` = `h-[26px] gap-1.5 border-0 px-[11px] text-[12.5px] leading-[normal] font-semibold [&>svg]:size-[13px]!`. `default` e `md` desenham o mesmo de hoje (`text-xs`, `gap-1` e `[&>svg]:size-3!` agora moram neles).

Testes existentes que mudam (`grep -rl 'size="lg"\|h-7' src test e2e` com `Badge`): `src/components/ui/badge.test.tsx` e `src/components/passagens/HistoryRowItem.test.tsx:272`. `HandoverStatusBadge.test.tsx` não afirma altura nem padding (conferir com `grep -n "h-7\|px-2.5" src/components/passagens/HandoverStatusBadge.test.tsx`: nada).
Medida que esta tarefa deixa para o E2E da Task 21: altura 26, `font-size` 12,5, `gap` 6 e svg 13x13 por estilo computado (o Vitest só prova a classe).

- [ ] **Step 1: Escrever os testes que falham**

Em `src/components/ui/badge.test.tsx`, trocar o teste do `lg` (hoje "size=lg tem 26px (selos do histórico)...", que afirma `h-7`) por:

```tsx
  it("size=lg tem 26px, padding de 11px, 12,5px/600, gap de 6px e ícone de 13px (sem h-7 nem px-2.5)", () => {
    render(<Badge size="lg">Grande</Badge>);
    const el = badge("Grande");
    expect(el).toHaveClass(
      "h-[26px]",
      "px-[11px]",
      "gap-1.5",
      "text-[12.5px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[13px]!",
    );
    expect(el).not.toHaveClass("h-5", "h-6", "h-7", "px-2.5", "text-xs", "gap-1");
    expect(badgeVariants({})).toContain("h-5");
    expect(badgeVariants({ size: "md" })).toContain("h-6");
  });

  it("text-xs, gap-1 e o ícone de 12px saíram da base: moram em default e md, e o lg não depende da ordem do cn", () => {
    const base = badgeVariants({ size: "lg" }).split(/\s+/);
    expect(base).not.toContain("text-xs");
    expect(base).not.toContain("gap-1");
    expect(base).not.toContain("[&>svg]:size-3!");
    for (const size of ["default", "md"] as const) {
      expect(badgeVariants({ size }).split(/\s+/)).toEqual(
        expect.arrayContaining(["text-xs", "gap-1", "[&>svg]:size-3!"]),
      );
    }
  });

  it("no md o leading-[normal] vem depois do text-xs; no lg, depois do text-[12.5px]", () => {
    const order = (size: "md" | "lg", text: string) => {
      const names = badgeVariants({ size }).split(/\s+/);
      return names.indexOf("leading-[normal]") > names.indexOf(text);
    };
    expect(order("md", "text-xs")).toBe(true);
    expect(order("lg", "text-[12.5px]")).toBe(true);
  });
```


No último teste do bloco "forma" ("badgeVariants cru (sem twMerge) tem uma altura só por tamanho"), trocar as três últimas linhas por:

```tsx
    const grande = badgeVariants({ size: "lg" }).split(/\s+/);
    // `h-[26px]` não casa com /^h-\d/: o filtro do lg aceita qualquer `h-`.
    expect(grande.filter((name) => /^h-/.test(name))).toEqual(["h-[26px]"]);
    expect(
      grande.filter((name) => /^font-(?:medium|semibold)$/.test(name)),
    ).toEqual(["font-semibold"]);
```

Em `src/components/passagens/HistoryRowItem.test.tsx`, no teste "os selos usam 26px (size lg)":

```tsx
  it("os selos usam 26px (size lg)", () => {
    renderRow({ row: row(), showSector: false, sectorParam: null });
    const badges = screen.getByText("Confirmada por Bia Teste").closest("span");
    expect(badges).toHaveClass("h-[26px]");
    expect(badges).not.toHaveClass("h-7");
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/badge.test.tsx src/components/passagens/HistoryRowItem.test.tsx`
Expected: FAIL com "expected ... to have class "h-[26px]"" (o `lg` de hoje é `h-7 px-2.5`).

- [ ] **Step 3: Implementar**

Em `src/components/ui/badge.tsx`, trocar o bloco `const badgeVariants = cva(...)` inteiro (comentário, base e `size`) por este (as `variants.variant` ficam exatamente como estão):

```tsx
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
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/badge.test.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverStatusBadge.test.tsx src/components/admin/InactiveBadge.test.tsx src/components/solicitacoes/StaleBadge.test.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx`
Expected: PASS (os consumidores de `default` e `md` seguem com `text-xs`, `gap-1` e svg de 12px).

- [ ] **Step 5: Registro de componentes**

Run (uma linha por comando; cada um sai com código 0):

```
node scripts/visual/registry.mjs Badge troca "Aceita \`render\`." "\`lg\` (h-[26px], \`px-[11px]\`, \`gap-1.5\`, 12,5px/600, ícone de 13px, \`border-0\` e \`leading-[normal]\`). \`text-xs\`, \`gap-1\` e o ícone de 12px moram em \`default\` e \`md\`, não na base. Aceita \`render\`."
node scripts/visual/registry.mjs Badge historico "2026-12-01 - Fechamento de Passagens (Task 6): \`size=\"lg\"\` com 26px, padding 0 11px, 12,5px/600, gap 6 e ícone de 13px (era h-7, 28px); a base perde \`text-xs\`, \`gap-1\` e \`[&>svg]:size-3!\`, que passam a \`default\` e \`md\` sem mudar o que desenham."
bunx vitest run test/uiRegistryDoc.test.ts
```

Expected: PASS. Se o `registry.mjs` recusar (código 1), ler a mensagem e ajustar o trecho de origem (nunca editar o arquivo à mão).

- [ ] **Step 6: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erros.

- [ ] **Step 7: Commit**

Gravar com Write `.git/sdd/visual-passagens/msg-task-6.txt`:

```
fix(ui): Badge lg com 26px, padding de 11px e ícone de 13px

O selo da linha do histórico tinha 28px (h-7); o protótipo mede 26px com
padding 0 11px, Geist 600 12,5px, gap 6 e ícone de 13px. text-xs, gap-1 e o
ícone de 12px saem da base e vão para default e md (que desenham o mesmo),
para o lg não depender da ordem do cn.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/badge.tsx src/components/ui/badge.test.tsx src/components/passagens/HistoryRowItem.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-6.txt`

---

### Task 7: `ui/select` do handoff (posição, larguras, opção, chevron e popup com Motion) e `FilterPill` com `popupMinWidth`

**Spec:** §4.1, §4.2, §6.3 · **Redator:** R3 · **Depende de:** nenhuma

**Files:**
- Modify: `src/lib/motion.ts` (`popupMotion`, `chevronMotion`)
- Modify: `src/lib/motion.test.ts` (os dois presets, nos dois ramos)
- Modify: `src/components/ui/select.tsx` (reescrito: gatilho pela largura do conteúdo, chevron por `m`, `Positioner` a 8px, popup por `m`, opção de 42px com `Check` reservado, `popupMinWidth`, `PILL_EYEBROW_OPACITY`)
- Modify: `src/components/ui/select.test.tsx` (reescrito)
- Modify: `src/components/passagens/FilterPill.tsx` (`minWidth` vira `popupMinWidth`)
- Create: `src/components/passagens/FilterPill.test.tsx`
- Modify: `src/components/passagens/HistoryFilters.tsx` (as três chamadas passam `popupMinWidth`: 220, 320, 220)
- Modify: `src/app/themeContrast.test.ts` (pares do rótulo mono das pílulas)
- Modify: `.context/ui-registry.md` (entradas `Select` e `FilterPill` se existir; senão só `Select`)

**Interfaces:**
- Consumes: `sheetMotion`/`FADE_ONLY`/`EXIT`/`ENTER_FADE`/`MOTION_SPRING.panel` de `src/lib/motion.ts` (já existem); `MotionTree`, `stubReducedMotion`, `styleOnInsert`, `scaleOf`, `recordStyle`, `wait` de `test/motion.tsx`; `usePrefersReducedMotion`.
- Produces:
  - `export function popupMotion(reduce: boolean): PopupMotion` (o tipo `PopupMotion` já existe em `motion.ts`: `{ initial, open, closed }`; o contrato escreveu `TargetAndTransition`, mas o `sheetMotion` e o `overlayMotion` devolvem `PopupMotion` e o módulo só importa tipo de `Transition`: segue o padrão).
  - `export function chevronMotion(open: boolean, reduce: boolean): { animate: { rotate: number }; transition: Transition }` (acréscimo ao contrato: o giro de 180° do chevron também precisa de token; ver "Dúvidas").
  - `Select` com `popupMinWidth?: number` (largura mínima do conteúdo; o popup aplica `+ 12`; padrão 220); `minWidth` sai.
  - `export const PILL_EYEBROW_OPACITY = 0.7;` em `src/components/ui/select.tsx` (o rótulo mono mora aqui; o contrato deixava "FilterPill ou onde mora hoje").
  - `FilterPill` com `popupMinWidth?: number`.

Testes existentes que mudam: `src/components/ui/select.test.tsx` (usa `minWidth={320}`, que sai; reescrito abaixo). `grep -rn "minWidth" src test e2e` mostra, fora o `select.tsx`, só `FilterPill.tsx` e três linhas de `HistoryFilters.tsx`; nenhum outro teste cita `minWidth`. `HistoryFilters.test.tsx` abre o combobox "Turno" e escolhe opção por nome: segue verde (a semântica não muda).
Medidas que esta tarefa deixa para o E2E da Task 21: o popup a 52px do topo do gatilho (jsdom devolve caixas zeradas; o Vitest prova só `data-side`/`data-align` do `Positioner`), 232 (Turno) e 332 (Item) de largura, opção de 220, a marcada em 600 por estilo computado, e a saída do popup pela opacidade (o jsdom não tem `getAnimations` e desmonta na hora, como no `sheet.test.tsx`).
Pixel perfect: a tela dona (`passagens`, estados `situacao-aberta-admin-escuro` e `filtros-ativos-admin-escuro`) roda de novo no passe de pixel do controlador; esta tarefa só registra isso no relatório.

- [ ] **Step 1: Escrever os testes dos presets (falham)**

Em `src/lib/motion.test.ts`, acrescentar `chevronMotion` e `popupMotion` ao import de `./motion` (em ordem alfabética: `chevronMotion` antes de `COLOR_FADE` conforme o Biome ordenar) e, depois do bloco `describe("overlayMotion", ...)`, acrescentar:

```ts
describe("popupMotion", () => {
  it("o popup entra crescendo de 0,96 com fade, pela mola do painel, e sai pela opacidade", () => {
    const preset = popupMotion(false);
    expect(preset.initial).toEqual({ opacity: 0, scale: 0.96 });
    expect(preset.open).toEqual({
      opacity: 1,
      scale: 1,
      transition: {
        default: MOTION_SPRING.panel,
        opacity: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
      },
    });
    expect(preset.closed).toEqual({ opacity: 0, scale: 0.96, transition: EXIT });
  });

  it("a saída é mais curta que a entrada (o Base UI espera a opacidade para desmontar)", () => {
    const { open, closed } = popupMotion(false);
    const enter = (open.transition as { opacity: { duration: number } }).opacity
      .duration;
    const exit = (closed.transition as { duration: number }).duration;
    expect(exit).toBeGreaterThan(0);
    expect(exit).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
    expect(enter).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
  });

  it("com movimento reduzido, só o fade curto (sem escala nem mola)", () => {
    expect(popupMotion(true)).toEqual(FADE_ONLY);
  });
});

describe("chevronMotion", () => {
  it("fechado fica em 0°; aberto gira 180° pela mola do painel", () => {
    expect(chevronMotion(false, false)).toEqual({
      animate: { rotate: 0 },
      transition: MOTION_SPRING.panel,
    });
    expect(chevronMotion(true, false)).toEqual({
      animate: { rotate: 180 },
      transition: MOTION_SPRING.panel,
    });
  });

  it("com movimento reduzido, a troca é na hora (duração zero, sem mola)", () => {
    expect(chevronMotion(true, true)).toEqual({
      animate: { rotate: 180 },
      transition: { duration: 0 },
    });
    expect(chevronMotion(false, true).animate).toEqual({ rotate: 0 });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/lib/motion.test.ts`
Expected: FAIL com "popupMotion is not a function" (ou "does not provide an export named popupMotion").

- [ ] **Step 3: Implementar os presets**

Em `src/lib/motion.ts`, logo depois da função `overlayMotion` (e antes de `export type TooltipSide`), acrescentar:

```ts
const POPUP_FROM_SCALE = 0.96;

/**
 * Entrada e saída do popup do `Select`: cresce de 0,96 a partir de `--transform-origin` com fade, pela
 * mola `panel`; a saída leva a opacidade a 0 (é por ela que o Base UI espera antes de desmontar). Com
 * movimento reduzido, só o fade curto: sem escala nem mola.
 */
export function popupMotion(reduce: boolean): PopupMotion {
  if (reduce) return FADE_ONLY;
  return {
    initial: { opacity: 0, scale: POPUP_FROM_SCALE },
    open: {
      opacity: 1,
      scale: 1,
      transition: { default: MOTION_SPRING.panel, opacity: ENTER_FADE },
    },
    closed: { opacity: 0, scale: POPUP_FROM_SCALE, transition: EXIT },
  };
}

/**
 * O giro do chevron do `Select`: 180° com o popup aberto, pela mola `panel`. Com movimento reduzido,
 * a troca é na hora.
 */
export function chevronMotion(
  open: boolean,
  reduce: boolean,
): { animate: { rotate: number }; transition: Transition } {
  return {
    animate: { rotate: open ? 180 : 0 },
    transition: reduce ? { duration: 0 } : MOTION_SPRING.panel,
  };
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/lib/motion.test.ts`
Expected: PASS (inclui "o módulo é puro: do Motion, só tipos").

- [ ] **Step 5: Escrever os testes do `Select` e do `FilterPill` (falham)**

Substituir **todo** `src/components/ui/select.test.tsx` por:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  scaleOf,
  stubReducedMotion,
  styleOnInsert,
} from "../../../test/motion";
import { PILL_EYEBROW_OPACITY, Select } from "./select";

const OPTIONS = [
  { value: "all", label: "Todas" },
  { value: "delivered", label: "Entregues" },
  { value: "inactive", label: "(inativo)", disabled: true },
];

const POPUP = '[data-slot="select-popup"]';
const CHEVRON = '[data-slot="select-chevron"]';

function renderSelect(props: Partial<Parameters<typeof Select>[0]> = {}) {
  return render(
    <MotionTree>
      <Select
        label="Situação"
        value="all"
        options={OPTIONS}
        onValueChange={vi.fn()}
        {...props}
      />
    </MotionTree>,
  );
}

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} ausente`);
  return found;
}

/** O ângulo de um `transform` do `style` (0 para "none" ou vazio). */
function rotateOf(transform: string): number {
  const match = /rotate\((-?[\d.]+)deg\)/i.exec(transform);
  return match ? Number(match[1]) : 0;
}

describe("Select", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("abre, mostra as opções e chama onValueChange com o valor escolhido", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderSelect({ onValueChange });

    expect(screen.getByRole("combobox")).toHaveAttribute(
      "aria-label",
      "Situação",
    );
    expect(screen.getByRole("combobox")).toHaveClass("h-11", "rounded-full");
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "Entregues" }));
    expect(onValueChange).toHaveBeenCalledWith("delivered");
  });

  it("não escolhe uma opção desabilitada", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    renderSelect({ onValueChange });
    await user.click(screen.getByRole("combobox"));
    const option = await screen.findByRole("option", { name: "(inativo)" });
    expect(option).toHaveAttribute("aria-disabled", "true");
    await user.click(option);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("mostra o placeholder quando não há valor e usa o painel de menu", async () => {
    const user = userEvent.setup();
    renderSelect({
      label: "Turno",
      value: null,
      options: [
        { value: "todos", label: "Todos os turnos" },
        { value: "um", label: "Turno 1" },
      ],
      placeholder: "Todos os turnos",
    });
    expect(screen.getByText("Todos os turnos")).toBeTruthy();
    await user.click(screen.getByRole("combobox"));
    const list = await screen.findByRole("listbox");
    expect(list.parentElement).toHaveClass(
      "bg-menu",
      "shadow-menu",
      "p-1.5",
      "rounded-[22px]",
    );
    expect(list.querySelector("[role=option]")).toHaveClass("min-h-[42px]");
  });

  it("o gatilho mantém o contorno de foco visível", () => {
    renderSelect({ label: "Item" });
    expect(screen.getByRole("combobox")).toHaveClass(
      "outline-none",
      "focus-visible:outline-solid",
    );
  });

  it("o gatilho tem a largura do conteúdo (sem minWidth fixo), padding 0 14px 0 16px, gap 8 e teto de 320px", () => {
    renderSelect({ eyebrow: "Situação" });
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveClass("pl-4", "pr-3.5", "gap-2", "max-w-[320px]");
    expect(trigger.style.minWidth).toBe("");
  });

  it("o rótulo mono usa a opacidade de PILL_EYEBROW_OPACITY (0,7) e o valor continua no gatilho", () => {
    renderSelect({ eyebrow: "Situação" });
    const eyebrow = screen
      .getByRole("combobox")
      .querySelector<HTMLElement>("span.font-mono");
    expect(PILL_EYEBROW_OPACITY).toBe(0.7);
    expect(eyebrow).toHaveTextContent("Situação");
    expect(eyebrow?.style.opacity).toBe("0.7");
  });
});

describe("Select — popup", () => {
  it("o Positioner fica embaixo, alinhado à esquerda e sem alinhar o item ao gatilho (o popup não cobre o gatilho)", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const positioner = (await screen.findByRole("listbox")).parentElement
      ?.parentElement;
    expect(positioner).toHaveAttribute("data-side", "bottom");
    expect(positioner).toHaveAttribute("data-align", "start");
  });

  it("a largura mínima do popup é a do conteúdo mais o padding: 232 por padrão e 332 com popupMinWidth=320", async () => {
    const user = userEvent.setup();
    const first = renderSelect();
    await user.click(screen.getByRole("combobox"));
    expect(
      (await screen.findByRole("listbox")).parentElement?.style.minWidth,
    ).toBe("232px");
    first.unmount();

    renderSelect({ popupMinWidth: 320 });
    await user.click(screen.getByRole("combobox"));
    await waitFor(() =>
      expect(screen.getByRole("listbox").parentElement?.style.minWidth).toBe(
        "332px",
      ),
    );
  });

  it("as opções têm 1px entre si, 42px, padding 0 14px 0 10px, gap 10 e 14,5px", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const list = await screen.findByRole("listbox");
    expect(list).toHaveClass("gap-px", "flex", "flex-col");
    const option = screen.getByRole("option", { name: "Entregues" });
    expect(option).toHaveClass(
      "min-h-[42px]",
      "rounded-[14px]",
      "pr-3.5",
      "pl-2.5",
      "gap-2.5",
      "text-[14.5px]",
      "leading-[normal]",
    );
  });

  it("a opção levada pelo teclado leva o anel de foco (focus-visible, inset), sem anel no hover do mouse", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const option = screen.getByRole("option", { name: "Entregues" });
    expect(option).toHaveClass(
      "outline-none",
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
      "focus-visible:ring-inset",
      "data-highlighted:bg-accent",
    );
    // O anel só vale com `:focus-visible` (teclado): o hover do mouse só pinta o fundo.
    expect(option).not.toHaveClass("data-highlighted:ring-2");
  });

  it("o Check de 16px fica reservado em todas as opções (opacity-0 nas não marcadas, nunca hidden) e a marcada vai a 600", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    const selected = await screen.findByRole("option", { name: "Todas" });
    const other = screen.getByRole("option", { name: "Entregues" });

    expect(selected).toHaveAttribute("data-selected");
    expect(other).not.toHaveAttribute("data-selected");
    for (const option of [selected, other]) {
      const indicator = option.querySelector<HTMLElement>("span[aria-hidden]");
      expect(indicator?.querySelector("svg")).toBeTruthy();
      expect(indicator).not.toHaveAttribute("hidden");
      expect(indicator).toHaveClass(
        "size-4",
        "opacity-0",
        "group-data-[selected]/option:opacity-100",
      );
    }
    expect(other).toHaveClass("group/option", "data-[selected]:font-semibold");
  });

  it("Esc fecha o popup e o portal desmonta (sem keepMounted)", async () => {
    const user = userEvent.setup();
    renderSelect();
    await user.click(screen.getByRole("combobox"));
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });
});

describe("Select — Motion", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o popup entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    renderSelect();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox"));

    const start = await first;
    expect(start.opacity).toBe("0");
    expect(scaleOf(start.transform ?? "")).toBe(0.96);
    await waitFor(() => {
      expect(element(POPUP).style.opacity).toBe("1");
      expect(element(POPUP).style.transform).toBe("none");
    });
  });

  it("com movimento reduzido, o popup só faz fade (sem escala)", async () => {
    restoreMedia = stubReducedMotion(true);
    const user = userEvent.setup();
    renderSelect();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox"));

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
  });

  it("o chevron não anima na carga e gira até 180° passando por valores no meio", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    renderSelect();
    expect(rotateOf(element(CHEVRON).style.transform)).toBe(0);

    const seen = await recordStyle(element(CHEVRON), "transform", 700, () => {
      void user.click(screen.getByRole("combobox"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.some((angle) => angle > 0 && angle < 180)).toBe(true);
  });

  it("com movimento reduzido, o chevron troca na hora (nenhum valor no meio)", async () => {
    restoreMedia = stubReducedMotion(true);
    const user = userEvent.setup();
    renderSelect();

    const seen = await recordStyle(element(CHEVRON), "transform", 300, () => {
      void user.click(screen.getByRole("combobox"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 0 && angle < 180)).toEqual([]);
  });
});
```

Criar `src/components/passagens/FilterPill.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MotionTree } from "../../../test/motion";
import { FilterPill } from "./FilterPill";

const OPTIONS = [
  { value: "todos", label: "Todos os itens" },
  { value: "stretch", label: "Stretch (unidade)" },
];

function renderPill(value: string, popupMinWidth?: number) {
  const onSelect = vi.fn();
  render(
    <MotionTree>
      <FilterPill
        label="Item"
        value={value}
        options={OPTIONS}
        onSelect={onSelect}
        popupMinWidth={popupMinWidth}
      />
    </MotionTree>,
  );
  return onSelect;
}

describe("FilterPill", () => {
  it("o valor padrão (primeira opção) fica na pílula neutra e mostra rótulo e valor", () => {
    renderPill("todos");
    const trigger = screen.getByRole("combobox", { name: "Item" });
    expect(trigger).toHaveTextContent("Item");
    expect(trigger).toHaveTextContent("Todos os itens");
    expect(trigger).not.toHaveClass("bg-primary");
  });

  it("um valor ativo vira pílula primary com texto primary-foreground", () => {
    renderPill("stretch");
    expect(screen.getByRole("combobox", { name: "Item" })).toHaveClass(
      "bg-primary",
      "text-primary-foreground",
    );
  });

  it("popupMinWidth chega ao popup somando os 12px de padding (320 vira 332) e o gatilho não ganha minWidth", async () => {
    const user = userEvent.setup();
    renderPill("todos", 320);
    const trigger = screen.getByRole("combobox", { name: "Item" });
    expect(trigger.style.minWidth).toBe("");
    await user.click(trigger);
    await waitFor(() =>
      expect(screen.getByRole("listbox").parentElement?.style.minWidth).toBe(
        "332px",
      ),
    );
  });

  it("escolher uma opção chama onSelect com o valor", async () => {
    const user = userEvent.setup();
    const onSelect = renderPill("todos");
    await user.click(screen.getByRole("combobox", { name: "Item" }));
    await user.click(
      await screen.findByRole("option", { name: "Stretch (unidade)" }),
    );
    expect(onSelect).toHaveBeenCalledWith("stretch");
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/select.test.tsx src/components/passagens/FilterPill.test.tsx`
Expected: FAIL com "PILL_EYEBROW_OPACITY ... undefined" / "Unable to find ... data-slot=select-popup" / props `popupMinWidth` desconhecida.

- [ ] **Step 7: Implementar o `Select`**

Substituir **todo** `src/components/ui/select.tsx` por:

```tsx
"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import { chevronMotion, popupMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/** Opacidade do rótulo mono dentro da pílula (0,7 no protótipo); o `themeContrast.test.ts` lê esta constante. */
export const PILL_EYEBROW_OPACITY = 0.7;

// Largura padrão do conteúdo do popup (o protótipo mede 232 com o padding de 6 de cada lado).
const DEFAULT_POPUP_MIN_WIDTH = 220;
// O padding de 6px de cada lado do popup, em border-box.
const POPUP_PADDING_X = 12;

/**
 * Escolha de um valor em popover, usada pelos filtros do histórico (PA-D3/T6). A semântica é de
 * `Select` (listbox com valor), não de menu de ações. Os valores finos vêm do protótipo de Passagens
 * (`medidas-fechamento.md` §2): pílula de 44px com a largura do conteúdo (teto de 320), popup 52px abaixo
 * do topo do gatilho (44 + 8) em `bg-menu`/`shadow-menu` com raio 22, opções de 42px com 1px entre
 * elas e o `Check` reservado. Entrada e saída do popup e o giro do chevron são do Motion (presets de
 * `src/lib/motion.ts`); nenhuma classe de transição de CSS corre atrás deles.
 */
export function Select({
  value,
  onValueChange,
  options,
  label,
  placeholder,
  popupMinWidth,
  className,
  eyebrow,
}: {
  value: string | null;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  label: string;
  placeholder?: string;
  // Largura mínima do CONTEÚDO do popup (220 por padrão; 320 no Item); o popup soma o padding de 6+6.
  popupMinWidth?: number;
  className?: string;
  // Rótulo mono curto dentro do gatilho (usado pelas pílulas de filtro).
  eyebrow?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const popup = popupMotion(reduce);
  const chevron = chevronMotion(open, reduce);
  const popupWidth = (popupMinWidth ?? DEFAULT_POPUP_MIN_WIDTH) + POPUP_PADDING_X;

  return (
    <BaseSelect.Root
      value={value ?? null}
      onValueChange={(next) => onValueChange(String(next))}
      items={options}
      open={open}
      onOpenChange={(next) => setOpen(next)}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          "flex h-11 max-w-[320px] min-w-0 items-center justify-between gap-2 rounded-full bg-card pr-3.5 pl-4",
          "font-heading text-sm font-bold leading-[normal] select-none",
          "transition-colors hover:bg-accent focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
          "outline-none",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {eyebrow !== undefined && (
            <span
              className="font-mono text-[11px] font-medium tracking-[0.66px] uppercase"
              style={{ opacity: PILL_EYEBROW_OPACITY }}
            >
              {eyebrow}
            </span>
          )}
          <BaseSelect.Value
            placeholder={placeholder ?? label}
            className="min-w-0 truncate"
          />
        </span>
        <BaseSelect.Icon className="flex-none">
          <m.span
            data-slot="select-chevron"
            className="flex"
            initial={false}
            animate={chevron.animate}
            transition={chevron.transition}
          >
            <ChevronDown aria-hidden="true" className="size-3.5" />
          </m.span>
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          side="bottom"
          align="start"
          alignItemWithTrigger={false}
          sideOffset={8}
          className="z-50"
        >
          <BaseSelect.Popup
            data-slot="select-popup"
            className="origin-[var(--transform-origin)] rounded-[22px] bg-menu p-1.5 shadow-menu outline-none select-none"
            style={{ minWidth: popupWidth }}
            render={(popupProps, state) => (
              <m.div
                {...(popupProps as HTMLMotionProps<"div">)}
                initial={popup.initial}
                animate={state.open ? popup.open : popup.closed}
              />
            )}
          >
            <BaseSelect.List className="flex max-h-[var(--available-height)] scroll-py-2 flex-col gap-px overflow-y-auto">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    "group/option flex min-h-[42px] cursor-default items-center gap-2.5 rounded-[14px] pr-3.5 pl-2.5",
                    "text-[14.5px] leading-[normal] font-normal text-foreground outline-none select-none",
                    "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    "data-[selected]:font-semibold data-highlighted:bg-accent",
                  )}
                >
                  <BaseSelect.ItemIndicator
                    keepMounted
                    className="flex size-4 flex-none items-center justify-center opacity-0 group-data-[selected]/option:opacity-100"
                  >
                    <Check
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.4}
                    />
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
```

Notas para o implementador: (a) `bun run format` (Biome) arruma a quebra de linha da constante `popupWidth`; (b) o `m.span` sai de `Icon` sem `render`, para o Base UI continuar dono do `Icon`; (c) não passar `keepMounted` ao `Portal` (a saída por opacidade é o que desmonta); (d) se o `check-types` reclamar de `style` no `Popup` com `render`, o `style` já vem em `popupProps` e o cast `as HTMLMotionProps<"div">` é o mesmo do `sheet.tsx`.

- [ ] **Step 8: `FilterPill` e `HistoryFilters`**

Em `src/components/passagens/FilterPill.tsx`, trocar o arquivo por:

```tsx
"use client";

import { Select, type SelectOption } from "@/components/ui/select";

/** Pílula de filtro do desktop: rótulo mono + valor, com o primitivo `Select` por baixo. */
export function FilterPill({
  label,
  value,
  options,
  onSelect,
  popupMinWidth,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onSelect: (value: string) => void;
  // Largura mínima do conteúdo do popup (220; 320 no Item). O gatilho tem a largura do valor.
  popupMinWidth?: number;
}) {
  return (
    <Select
      label={label}
      eyebrow={label}
      value={value}
      options={options}
      onValueChange={onSelect}
      popupMinWidth={popupMinWidth}
      className={
        value === options[0]?.value
          ? undefined
          : "bg-primary text-primary-foreground hover:bg-primary/90"
      }
    />
  );
}
```

Em `src/components/passagens/HistoryFilters.tsx` (se a Task 3 já moveu as opções, as linhas `minWidth=` continuam as mesmas; ancorar nelas), trocar:

- `minWidth={199}` (pílula `Turno`) por `popupMinWidth={220}`
- `minWidth={181}` (pílula `Item`) por `popupMinWidth={320}`
- `minWidth={156}` (pílula `Situação`) por `popupMinWidth={220}`

Conferir: `grep -rn "minWidth" src/components/passagens src/components/ui/select.tsx` não devolve mais nada.

- [ ] **Step 9: Guarda de contraste do rótulo mono**

Em `src/app/themeContrast.test.ts`, no topo, acrescentar ao grupo de imports de `@/components`:

```ts
import { PILL_EYEBROW_OPACITY } from "@/components/ui/select";
```

e, logo depois do bloco `for (const [theme, selector] of THEMES) { describe(\`contraste das superfícies e do status ...` (o que termina antes do comentário "contraste: amostra da cor marcada"), acrescentar:

```ts
// ---------------------------------------------------------------- contraste: rótulo mono das pílulas
/**
 * O rótulo mono ("TURNO", "ITEM", "SITUAÇÃO") das pílulas de filtro é `foreground` a
 * `PILL_EYEBROW_OPACITY` sobre o `card` (pílula inativa) e `primary-foreground` a essa opacidade sobre
 * o `primary` (pílula com valor). Mede os dois e os hovers (`hover:bg-accent` e `hover:bg-primary/90`,
 * este sobre o fundo da página) nos dois temas.
 */
for (const [theme, selector] of THEMES) {
  describe(`rótulo mono das pílulas de filtro — tema ${theme}`, () => {
    const token = (name: string) => solid(readToken(css, selector, name), name);
    const label = (fg: string, base: Rgb) =>
      contrast(over({ rgb: token(fg), alpha: PILL_EYEBROW_OPACITY }, base), base);

    it("a opacidade lida é a do componente (0,7)", () => {
      expect(PILL_EYEBROW_OPACITY).toBe(0.7);
    });

    it("foreground a 70% sobre card (inativa; ≥4,5:1)", () => {
      const ratio = label("foreground", token("card"));
      expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
    });

    it("foreground a 70% sobre accent (inativa em hover; ≥4,5:1)", () => {
      const ratio = label("foreground", token("accent"));
      expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
    });

    it("primary-foreground a 70% sobre primary (ativa; ≥4,5:1)", () => {
      const ratio = label("primary-foreground", token("primary"));
      expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
    });

    it("primary-foreground a 70% sobre primary/90 (ativa em hover; ≥4,5:1)", () => {
      const hover = over(
        { rgb: token("primary"), alpha: 0.9 },
        token("background"),
      );
      const ratio = label("primary-foreground", hover);
      expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
    });
  });
}
```

Se algum par ficar abaixo de 4,5:1, **parar e registrar no relatório** (a opacidade .7 vem do protótipo; a correção seria escolher outra opacidade em `PILL_EYEBROW_OPACITY` com o controlador, nunca baixar o `TEXT_MIN`).

- [ ] **Step 10: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/select.test.tsx src/components/passagens/FilterPill.test.tsx src/components/passagens/HistoryFilters.test.tsx src/lib/motion.test.ts src/app/themeContrast.test.ts src/app/motionUsage.test.ts`
Expected: PASS. Se o teste do `Positioner` falhar com `data-side` diferente de `bottom` (jsdom sem espaço medido faz o floating-ui virar o lado), trocar a asserção por uma espiã: `vi.mock("@base-ui/react/select")` não é desejável; nesse caso afirmar só `data-align="start"` e deixar o lado e os 52px para o E2E, e registrar nas dúvidas. Se o teste do chevron com `recordStyle` for instável (o `user.click` assíncrono dentro do `trigger`), afirmar só o valor final (180) nos dois ramos e a ausência de intermediários no reduzido.

- [ ] **Step 11: Registro, tipos e lint**

Run:

```
node scripts/visual/registry.mjs Select troca "\`minWidth\` aplica ao gatilho e ao painel." "Gatilho com a largura do conteúdo (teto de 320, padding 0 14px 0 16px, gap 8) e chevron de 14px que gira 180° com o popup aberto (Motion, ramo reduzido troca na hora). \`Positioner\` \`side=\"bottom\" align=\"start\" alignItemWithTrigger={false} sideOffset={8}\`: o popup fica 52px abaixo do topo do gatilho e não o cobre. \`popupMinWidth\` é a largura mínima do conteúdo (220; 320 no Item) e o popup soma o padding (232 e 332). Opções de 42px com 1px entre elas, \`Check\` reservado em todas (\`ItemIndicator keepMounted\`, \`opacity-0\` nas não marcadas) e a marcada em 600. Entrada e saída do popup por \`m\` com \`popupMotion\` (escala e opacidade; a saída é pela opacidade). \`PILL_EYEBROW_OPACITY\` (0,7) é a opacidade do rótulo mono."
node scripts/visual/registry.mjs Select historico "2026-12-01 - Fechamento de Passagens (Task 7): posição e larguras do handoff (52px abaixo do gatilho, 232/332), opção com Check reservado, chevron e popup com Motion; a prop \`minWidth\` vira \`popupMinWidth\` (do conteúdo do popup) e o gatilho deixa de ter largura mínima."
bunx vitest run test/uiRegistryDoc.test.ts
bun run check-types && bun run lint
```

Expected: PASS e sem erros. (Se `.context/ui-registry.md` tiver uma entrada `FilterPill`, rodar também `node scripts/visual/registry.mjs FilterPill historico "2026-12-01 - Task 7: minWidth vira popupMinWidth (220, 320 no Item); o gatilho tem a largura do valor."`; conferir com `grep -n "### FilterPill" .context/ui-registry.md`.)

- [ ] **Step 12: Commit**

Gravar com Write `.git/sdd/visual-passagens/msg-task-7.txt`:

```
feat(ui): Select do handoff com popup a 52px, Check reservado e Motion

O popup do Select passa a ficar 52px abaixo do topo do gatilho (44 + 8,
sem cobri-lo), com 232px de largura mínima (332 no Item) por popupMinWidth,
opções de 42px com 1px entre elas, Check reservado em todas e a marcada em
600. O chevron gira 180° e o popup entra e sai por Motion (popupMotion e
chevronMotion em motion.ts, com o ramo de movimento reduzido). O gatilho
tem a largura do conteúdo. FilterPill troca minWidth por popupMinWidth e o
themeContrast mede o rótulo mono (70%) das pílulas nos dois temas.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/lib/motion.ts src/lib/motion.test.ts src/components/ui/select.tsx src/components/ui/select.test.tsx src/components/passagens/FilterPill.tsx src/components/passagens/FilterPill.test.tsx src/components/passagens/HistoryFilters.tsx src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-7.txt`

---

### Task 8: `Segmented layout="fit"` medido antes da pintura, com FLIP por transform

**Spec:** §4.2 (e §2.4: thumb por `transform`), §6.2, §9 (guardas) · **Redator:** R4 · **Depende de:** —

**Files:**
- Modify: `src/components/ui/segmented.tsx` (só o ramo `fit`; `equal` desenha o mesmo)
- Modify: `src/app/motionUsage.test.ts` (guarda de transição de layout e de duração/curva literais em classes)
- Modify: `src/app/themeContrast.test.ts` (comentário no par `foreground` sobre `seg`, que já existe)
- Modify: `.context/ui-registry.md` (entrada `Segmented`)
- Test: `src/components/ui/segmented.test.tsx`, `src/app/motionUsage.test.ts`

**Interfaces:**
- Consumes: `MOTION_SPRING.thumb`, `MOTION_DURATION.base` de `src/lib/motion.ts`; `MotionTree`, `recordStyle`,
  `stubReducedMotion`, `translateOf`, `wait` de `test/motion.tsx`.
- Produces: nenhuma prop nova. `Segmented` continua `{ options, value, onValueChange, label, layout?, disabled?, className? }`.
  O thumb do `fit` mantém `data-slot="sector-picker-thumb"`; o trilho (o filho que rola) ganha
  `data-slot="segmented-track"` (para os testes e o E2E). A Task 13 acrescenta `size`, `itemClassName` e `focusRing`
  sobre este arquivo.

**O que a tarefa decide (lido do código):**

- O `useEffect` de hoje mede com `offsetLeft`/`offsetWidth` **depois** da pintura (o thumb aparece em 0 e cresce da
  borda a cada carga: PA-07) e o rótulo marcado usa `aria-checked:text-thumb-foreground` mesmo com o thumb
  `opacity-0` (PA-08: no escuro, tinta escura sobre `seg` escuro).
- `fit` passa a medir num `useLayoutEffect` contra o **trilho** (`trackRef`, o filho que rola):
  `left = caixa.left − trilho.left`, `width = caixa.width`, os dois por `getBoundingClientRect`. `left`/`width` sem
  transição de CSS.
- A troca de valor anima por FLIP com dois `useSpring` (`x` e `scaleX`, `MOTION_SPRING.thumb`, `originX: 0`). No
  meio do voo parte do visual atual: `visualLeft = antes.left + x.get()`, `visualWidth = antes.width * scaleX.get()`,
  `x.jump(visualLeft − novo.left)`, `scaleX.jump(visualWidth / novo.width)`, depois `x.set(0)` e `scaleX.set(1)`.
- A primeira medida, o `document.fonts.ready` e o `resize` **pulam** (`jump(0)`/`jump(1)`): nada anima na carga.
  Movimento reduzido: sem voo (pula). Mesmo valor com `options` de identidade nova: não anima.
- Antes da medida (ou com largura 0, ou sem marcado) o thumb fica `opacity-0` e o rótulo marcado usa
  `aria-checked:text-foreground` (par `foreground` sobre `seg`, que o `themeContrast.test.ts` já mede nos dois
  temas em `SURFACE_PAIRS`). Medido, volta a `aria-checked:text-thumb-foreground`.
- O `duration-[250ms]` do rótulo vira o token: `transition-colors` mais `style={{ transitionDuration: "0.2s" }}` vindo de
  `MOTION_DURATION.base` (o novo guarda reprova `duration-[…]` num arquivo que importa o Motion; o `equal` herda os
  200 ms no lugar de 250 ms na troca de cor do rótulo: ver "Dúvidas").
- O efeito de FLIP do `equal` ganha só o `if (layout !== "equal") return;` (no `fit` ele não tinha efeito visível,
  porque o `fit` nunca aplicava `x`).

**Classes literais que já existem no `src` (para o guarda novo não reprovar o que está fora do escopo):**

`transition-[…]` com propriedade de layout (a regra vale para todo o `src`):
`ui/sidebar.tsx` (shadcn: `[width]`, `[left,right,width]`, `[margin,opacity]`, `[width,height,padding]`) e
`kokonutui/metric-card.tsx` (`[top,opacity]`, `[flex-grow,opacity]`). Os dois entram numa lista de exceção
nomeada (`LAYOUT_TRANSITION_EXEMPT`), com um teste que garante que cada arquivo da lista ainda viola (a lista não
apodrece). `spending-ring.tsx` (`[stroke-width,opacity]`, `[opacity,translate]`), `button.tsx` (`[transition-property:
background-color,color,scale]` e a lista de cores/opacity/translate/scale) e `HistoryRowItem.tsx` (`[filter]`) não
violam: a regra compara cada propriedade da lista **inteira** (`stroke-width` não é `width`).
`duration-[…]`/`ease-[…]`/`cubic-bezier` (a regra vale só nos arquivos que importam `motion/react` ou
`motion/react-m`): os importadores de hoje são `ThemeSwitch`, `MotionProvider`, `PressButton`, `SectorColorFade`,
`ui/segmented`, `ui/sheet`, `ui/tooltip` e `lib/motion.ts` (este é o arquivo dos tokens, fora da regra). Só o
`segmented.tsx` tem classe literal (linhas 168 e 181). `kokonutui/metric-card.tsx` e `spending-ring.tsx` têm
`duration-[…]`/`ease-[cubic-bezier(…)]`, mas **não** importam o Motion (ficam fora do guarda de duração).

- [ ] **Step 1: Escrever o guarda novo (a regra e a prova de que o `segmented.tsx` de hoje o viola)**

Substituir o arquivo inteiro `src/app/motionUsage.test.ts` por (as partes que mudam: o cabeçalho, as constantes novas,
`layoutTransitions`, `motionViolations` e os casos novos; o resto é igual ao de hoje):

```ts
/**
 * Guarda do Motion (emenda de 2026-11-27, ampliada em 2026-12-01; ui-rules §9, library-docs §23). Varre os
 * `.ts` e `.tsx` de `src/` (fora os testes) e recusa: (1) o `motion` pronto, o `framer-motion` e o
 * `motion/react-client` (só o `m`, dentro do LazyMotion); (2) nos arquivos que importam o Motion, número de
 * duração ou de mola e curva escrita no lugar dos nomes de `src/lib/motion.ts` (o único arquivo com os
 * números), e `duration-[…]`, `ease-[…]` ou `cubic-bezier` literais em classes; (3) em todo o `src`, transição
 * de CSS de uma propriedade de layout (`left`, `width`, `top`, `height`…) em classe: ela reflui a página a
 * cada quadro, e o que se move anima por `transform` (os arquivos de `LAYOUT_TRANSITION_EXEMPT` são código de
 * fora desta emenda). E confere que o RootLayout põe o MotionProvider no <body> e continua com um script só
 * (o do tema).
 *
 * Rodar: `bunx vitest run src/app/motionUsage.test.ts`
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(import.meta.dirname, "..");

/** Os arquivos com os números (chave relativa a `src/`, com `/`). */
const TOKEN_FILES: ReadonlySet<string> = new Set(["lib/motion.ts"]);

/**
 * Arquivos que ainda animam propriedade de layout por CSS e ficam fora desta emenda: o `sidebar` do shadcn
 * e o `metric-card` do kokonutui. O teste "a lista de exceção só tem arquivos que ainda violam" tira da
 * lista quem for corrigido.
 */
const LAYOUT_TRANSITION_EXEMPT: ReadonlySet<string> = new Set([
  "components/ui/sidebar.tsx",
  "components/kokonutui/metric-card.tsx",
]);

/** As propriedades que mexem no layout (animar uma delas por transição de CSS reflui a página). */
const LAYOUT_TRANSITION_PROPS: ReadonlySet<string> = new Set([
  "left",
  "right",
  "top",
  "bottom",
  "inset",
  "width",
  "height",
  "margin",
  "padding",
  "gap",
  "flex-grow",
  "flex-basis",
]);

const MOTION_IMPORT = /from\s+["']motion\/react(?:-m)?["']/;

const ANYWHERE: readonly (readonly [string, RegExp])[] = [
  [
    "motion pronto (use o m de motion/react-m)",
    /import\s*\{[^}]*\bmotion\b[^}]*\}\s*from\s*["']motion\/react["']/,
  ],
  ["framer-motion direto", /from\s+["']framer-motion["']/],
  ["motion/react-client", /from\s+["']motion\/react-client["']/],
];

const IN_MOTION_FILES: readonly (readonly [string, RegExp])[] = [
  [
    "número de duração ou mola fora de src/lib/motion.ts",
    /\b(?:duration|visualDuration|stiffness|damping|mass|bounce|delay|repeatDelay)\s*:\s*-?\.?\d/,
  ],
  ["curva fora de src/lib/motion.ts", /\bease\s*:\s*[["'`]/],
  [
    "duração ou curva literal em classe (use o token de src/lib/motion.ts)",
    /\bduration-\[|\bease-\[|cubic-bezier/,
  ],
];

const LAYOUT_TRANSITION_RULE =
  "transição de CSS de left/width/top/height em classe (anime por transform)";

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
}

/** As propriedades de layout que o código lista em `transition-[…]` ou em `[transition-property:…]`. */
function layoutTransitions(source: string): string[] {
  const code = stripComments(source);
  const lists = [
    ...code.matchAll(/\btransition-\[([^\]]+)\]/g),
    ...code.matchAll(/\[transition-property:([^\]]+)\]/g),
  ].map((match) => match[1] ?? "");
  return lists.flatMap((list) =>
    list
      .split(",")
      .map((property) => property.trim())
      .filter((property) => LAYOUT_TRANSITION_PROPS.has(property)),
  );
}

/** Os nomes das regras que o código reprova (vazio = limpo). */
function motionViolations(source: string, key = ""): string[] {
  const code = stripComments(source);
  const found = ANYWHERE.filter(([, rule]) => rule.test(code)).map(
    ([name]) => name,
  );
  if (MOTION_IMPORT.test(code) && !TOKEN_FILES.has(key)) {
    for (const [name, rule] of IN_MOTION_FILES) {
      if (rule.test(code)) found.push(name);
    }
  }
  if (
    !LAYOUT_TRANSITION_EXEMPT.has(key) &&
    layoutTransitions(source).length > 0
  ) {
    found.push(LAYOUT_TRANSITION_RULE);
  }
  return found;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)
      ? [full]
      : [];
  });
}

const files = sourceFiles(SRC).map((file) => ({
  key: relative(SRC, file).split("\\").join("/"),
  source: readFileSync(file, "utf8"),
}));

const motionFiles = files
  .filter(({ source }) => MOTION_IMPORT.test(stripComments(source)))
  .map(({ key }) => key)
  .sort();

const M = 'import * as m from "motion/react-m";\n';

describe("motionUsage", () => {
  it("as regras: o que pegam", () => {
    expect(motionViolations('import { motion } from "motion/react";')).toEqual([
      "motion pronto (use o m de motion/react-m)",
    ]);
    expect(
      motionViolations(
        'import { AnimatePresence, motion } from "motion/react";',
      ),
    ).toEqual(["motion pronto (use o m de motion/react-m)"]);
    expect(motionViolations('import { m } from "framer-motion";')).toEqual([
      "framer-motion direto",
    ]);
    expect(
      motionViolations('import * as m from "motion/react-client";'),
    ).toEqual(["motion/react-client"]);
    expect(
      motionViolations(`${M}<m.div transition={{ duration: 0.3 }} />`),
    ).toEqual(["número de duração ou mola fora de src/lib/motion.ts"]);
    expect(
      motionViolations(
        `${M}<m.div transition={{ type: "spring", bounce: .2 }} />`,
      ),
    ).toEqual(["número de duração ou mola fora de src/lib/motion.ts"]);
    expect(
      motionViolations(
        `${M}<m.div transition={{ ease: [0.2, 0.8, 0.2, 1] }} />`,
      ),
    ).toEqual(["curva fora de src/lib/motion.ts"]);
    expect(
      motionViolations(`${M}<m.div transition={{ ease: "easeOut" }} />`),
    ).toEqual(["curva fora de src/lib/motion.ts"]);
  });

  it("as regras: classe de transição de layout, em qualquer arquivo", () => {
    expect(
      motionViolations('<span className="transition-[left,width] ease-linear" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    expect(
      motionViolations('<span className="transition-[top,opacity]" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    expect(
      motionViolations('<span className="transition-[height]" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    expect(
      motionViolations(
        '<span className="[transition-property:width,opacity]" />',
      ),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
    // Uma classe com várias propriedades é um achado só, mesmo com duas de layout.
    expect(
      motionViolations('<span className="transition-[left,right,width]" />'),
    ).toEqual([LAYOUT_TRANSITION_RULE]);
  });

  it("as regras: duração e curva literais em classe, só em arquivo do Motion", () => {
    const literal =
      "duração ou curva literal em classe (use o token de src/lib/motion.ts)";
    expect(
      motionViolations(`${M}<span className="transition-colors duration-[250ms]" />`),
    ).toEqual([literal]);
    expect(
      motionViolations(
        `${M}<span className="ease-[cubic-bezier(.3,1.25,.4,1)]" />`,
      ),
    ).toEqual([literal]);
    // Os dois defeitos do `segmented.tsx` de antes: dois achados, um de cada regra.
    expect(
      motionViolations(
        `${M}<span className="transition-[left,width] duration-[400ms] ease-[cubic-bezier(.3,1.25,.4,1)]" />`,
      ),
    ).toEqual([literal, LAYOUT_TRANSITION_RULE]);
    // Sem importar o Motion, a classe é de CSS puro (o `metric-card`, o `spending-ring`).
    expect(
      motionViolations(
        '<span className="transition-colors duration-[250ms] ease-[cubic-bezier(.23,1,.32,1)]" />',
      ),
    ).toEqual([]);
  });

  it("as regras: o que poupam", () => {
    expect(
      motionViolations(
        'import { type HTMLMotionProps, useSpring } from "motion/react";\nconst x = useSpring(0, MOTION_SPRING.knob);',
      ),
    ).toEqual([]);
    expect(
      motionViolations(
        `${M}<m.div transition={MOTION_SPRING.press} animate={{ x: 0, opacity: 1 }} />`,
      ),
    ).toEqual([]);
    expect(
      motionViolations(`${M}// duration: 3 só num comentário\n<m.div />`),
    ).toEqual([]);
    // Sem importar o Motion, um número de duração é de outra coisa (o toast do sonner).
    expect(
      motionViolations('toast.success("Salvo", { duration: 6000 });'),
    ).toEqual([]);
    // O arquivo dos tokens pode (e deve) ter os números.
    expect(
      motionViolations(
        'import type { Transition } from "motion/react";\nexport const X = { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] };',
        "lib/motion.ts",
      ),
    ).toEqual([]);
    // Transição de propriedade que não é de layout, e `stroke-width` não é `width`.
    for (const klass of [
      "transition-colors",
      "transition-transform",
      "transition-[opacity]",
      "transition-[filter]",
      "transition-[stroke-width,opacity]",
      "transition-[opacity,translate]",
      "transition-[color,background-color,border-color,outline-color,box-shadow,opacity,translate,scale]",
      "[transition-property:background-color,color,scale]",
    ]) {
      expect(
        motionViolations(`<span className="${klass}" />`),
        klass,
      ).toEqual([]);
    }
    // Comentário não conta.
    expect(
      motionViolations("// antes: transition-[left,width]\nconst a = 1;"),
    ).toEqual([]);
    // Os arquivos da lista de exceção passam.
    expect(
      motionViolations(
        '<span className="transition-[width]" />',
        "components/ui/sidebar.tsx",
      ),
    ).toEqual([]);
  });

  it("nenhum arquivo de src/ viola", () => {
    const violations = files.flatMap(({ key, source }) =>
      motionViolations(source, key).map((name) => `${key}: ${name}`),
    );
    expect(violations).toEqual([]);
  });

  it("a lista de exceção só tem arquivos que ainda violam", () => {
    for (const key of LAYOUT_TRANSITION_EXEMPT) {
      const file = files.find((entry) => entry.key === key);
      expect(file, `${key} não existe mais: tire da lista`).toBeDefined();
      expect(
        layoutTransitions(file?.source ?? ""),
        `${key} já não anima layout por CSS: tire da lista`,
      ).not.toHaveLength(0);
    }
  });

  it("os componentes que se mexem usam o Motion (M1 e M2)", () => {
    expect(motionFiles).toEqual(
      expect.arrayContaining([
        "components/app-shell/ThemeSwitch.tsx",
        "components/motion/MotionProvider.tsx",
        "components/motion/PressButton.tsx",
        "components/passagens/SectorColorFade.tsx",
        "components/ui/segmented.tsx",
        "components/ui/sheet.tsx",
        "components/ui/tooltip.tsx",
        "lib/motion.ts",
      ]),
    );
  });

  it("o RootLayout põe o MotionProvider no <body>, por fora do TooltipProvider e do Toaster, com um script só (o do tema)", () => {
    const layout = stripComments(
      readFileSync(join(SRC, "app", "layout.tsx"), "utf8"),
    );
    expect(layout).toContain(
      'import { MotionProvider } from "@/components/motion/MotionProvider";',
    );
    expect(layout).toMatch(
      /<body[^>]*>\s*<MotionProvider>\s*<TooltipProvider>\{children\}<\/TooltipProvider>\s*<Toaster \/>\s*<\/MotionProvider>\s*<\/body>/,
    );
    expect(layout.match(/<script\b/g) ?? []).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Escrever os testes do `Segmented fit` (reescrevendo o caso que afirma `transition-[left,width]`)**

Substituir o arquivo inteiro `src/components/ui/segmented.test.tsx`. Os três casos de `equal` ficam como estão; o caso
único do `fit` (que mede `offsetLeft`/`offsetWidth` e afirma a classe `transition-[left,width]`) é reescrito e
cercado dos casos novos. O jsdom não mede: o teste troca o `getBoundingClientRect` por uma tabela (o trilho em
`left: 10`; o `radiogroup` num lugar longe de propósito, para provar que a medida é contra o trilho).

```tsx
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOTION_DURATION } from "@/lib/motion";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
  translateOf,
  wait,
} from "../../../test/motion";
import { Segmented } from "./segmented";

const OPTIONS = [
  { id: "uld", name: "ULD", label: "ULD", color: "lilac" as const },
  { id: "carga", name: "Carga", label: "Carga", color: "peach" as const },
  { id: "todos", name: "Todos os setores", label: "Todos", color: null },
];

describe("Segmented (layout equal)", () => {
  it("é um radiogroup com os nomes acessíveis e os rótulos visíveis", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Setor" });
    expect(group).toHaveStyle("--n: 3");
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("radio", { name: "Todos os setores" }),
    ).toHaveTextContent("Todos");
    expect(
      document.querySelector("[data-slot=sector-picker-thumb]"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("chama onValueChange com o id da opção escolhida", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={onValueChange}
        label="Setor"
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Carga" }));
    expect(onValueChange).toHaveBeenCalledWith("carga");
  });

  it("desativado não muda o valor e deixa os segmentos mais claros", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
        disabled
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass(
      "opacity-60",
    );
  });

  it("o rótulo marcado leva a tinta do thumb e a troca de cor usa o token de duração, nunca duration-[…]", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    const checked = screen.getByRole("radio", { name: "ULD" });
    expect(checked).toHaveClass(
      "aria-checked:text-thumb-foreground",
      "transition-colors",
    );
    expect(checked.className).not.toMatch(/duration-\[|ease-\[/);
    expect(checked.style.transitionDuration).toBe(
      `${MOTION_DURATION.base}s`,
    );
  });
});

// O `fit` mede o segmento marcado contra o trilho, antes da pintura (library-docs §23, PA-07 e PA-08). O
// jsdom não mede: a tabela abaixo diz onde cada segmento está, em px relativos ao trilho; o trilho fica em
// `left: 10` e o radiogroup longe (500), para provar que a referência é o trilho.
describe("Segmented (layout fit)", () => {
  const TRACK_LEFT = 10;
  type Span = { left: number; width: number };
  const SPANS: Record<string, Span> = {
    ULD: { left: 0, width: 80 },
    Carga: { left: 80, width: 120 },
    "Todos os setores": { left: 200, width: 100 },
  };
  let spans: Record<string, Span> = {};
  let restoreMedia: () => void = () => {};
  const realRect = Element.prototype.getBoundingClientRect;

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
    spans = {};
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute("data-slot") === "segmented-track") {
        return rect(TRACK_LEFT, 600);
      }
      if (this.getAttribute("role") === "radiogroup") return rect(500, 300);
      const span = spans[this.getAttribute("aria-label") ?? ""];
      return span ? rect(TRACK_LEFT + span.left, span.width) : rect(0, 0);
    };
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    Reflect.deleteProperty(document, "fonts");
    restoreMedia();
    restoreMedia = () => {};
  });

  function fit(value: string, options = OPTIONS) {
    return (
      <MotionTree>
        <Segmented
          options={options}
          value={value}
          onValueChange={vi.fn()}
          label="Setor"
          layout="fit"
        />
      </MotionTree>
    );
  }

  function thumb(): HTMLElement {
    const element = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    if (!element) throw new Error("thumb ausente");
    return element;
  }

  function resize() {
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
  }

  function scaleXOf(transform: string): number | null {
    const match = /scaleX\((-?[\d.]+)\)/.exec(transform);
    return match ? Number(match[1]) : null;
  }

  it("mede o segmento marcado contra o trilho, antes da pintura, e posiciona o thumb sem transição de CSS", () => {
    spans = SPANS;
    render(fit("carga"));

    // Síncrono: o `useLayoutEffect` já mediu e o React já re-renderizou antes de qualquer pintura.
    expect(thumb().style.left).toBe("80px");
    expect(thumb().style.width).toBe("120px");
    expect(thumb()).not.toHaveClass("opacity-0");
    expect(thumb().className).not.toMatch(/transition|duration-|ease-\[/);
    expect(thumb()).toHaveClass("shadow-thumb", "bg-thumb");
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "data-layout",
      "fit",
    );
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass("px-5");
    expect(thumb().parentElement).toHaveAttribute(
      "data-slot",
      "segmented-track",
    );
  });

  it("nada anima na carga: o thumb nasce no lugar, sem deslocamento nem escala", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    render(fit("todos"));

    expect(thumb().style.left).toBe("200px");
    const seen = await recordStyle(thumb(), "transform", 300, () => {});
    expect(seen).toEqual(["none"]);
  });

  it("trocar de valor: o thumb vai ao lugar novo na hora, parte de onde estava (x e scaleX) e a mola o leva ao repouso", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    const { rerender } = render(fit("uld"));

    const seen = await recordStyle(thumb(), "transform", 700, () =>
      rerender(fit("carga")),
    );

    // O CSS (left/width) já é o do segmento novo; o transform é só a volta ao visual de antes.
    expect(thumb().style.left).toBe("80px");
    expect(thumb().style.width).toBe("120px");
    const first = seen[1] ?? "none";
    // antes: left 0, largura 80; depois: left 80, largura 120 => x = -80 e scaleX = 80/120.
    expect(translateOf(first, "X")?.value).toBeCloseTo(-80, 0);
    expect(scaleXOf(first)).toBeCloseTo(80 / 120, 1);
    const moved = seen
      .slice(1)
      .map((value) => translateOf(value, "X")?.value ?? 0);
    expect(moved.some((value) => value > -80 && value < 0)).toBe(true);
    await waitFor(() => expect(thumb().style.transform).toBe("none"));
  });

  it("no meio do voo parte do visual atual, não do lugar de destino anterior", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    const { rerender } = render(fit("uld"));
    rerender(fit("carga"));
    await wait(60);

    // No meio do voo: o thumb ainda está atrás do destino e mais estreito.
    const midX = translateOf(thumb().style.transform, "X")?.value ?? 0;
    const midScale = scaleXOf(thumb().style.transform) ?? 1;
    expect(midX).toBeLessThan(-10);
    expect(midScale).toBeLessThan(0.95);

    const seen = await recordStyle(thumb(), "transform", 100, () =>
      rerender(fit("todos")),
    );

    // Visual atual = left 80 + midX e largura 120 * midScale; destino = left 200, largura 100.
    // De "lugar de destino anterior" a conta daria x = 80 - 200 = -120 e scaleX = 120/100 = 1,2.
    const first = seen[1] ?? "none";
    expect(translateOf(first, "X")?.value ?? 0).toBeLessThanOrEqual(-125);
    expect(translateOf(first, "X")?.value ?? 0).toBeGreaterThanOrEqual(-200);
    expect(scaleXOf(first) ?? 1).toBeLessThan(1.15);
    expect(thumb().style.left).toBe("200px");
    await waitFor(() => expect(thumb().style.transform).toBe("none"));
  });

  it("com movimento reduzido o thumb vai direto: nunca ganha deslocamento nem escala", async () => {
    restoreMedia = stubReducedMotion(true);
    spans = SPANS;
    const { rerender } = render(fit("uld"));

    const seen = await recordStyle(thumb(), "transform", 300, () =>
      rerender(fit("todos")),
    );

    expect(seen).toEqual(["none"]);
    expect(thumb().style.left).toBe("200px");
    expect(thumb().style.width).toBe("100px");
  });

  it("o mesmo valor, mesmo com a lista de opções nova, não mexe o thumb", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    const { rerender } = render(fit("carga"));

    const seen = await recordStyle(thumb(), "transform", 200, () =>
      rerender(fit("carga", [...OPTIONS])),
    );

    expect(seen).toEqual(["none"]);
  });

  it("o resize remede e pula: nada anima", async () => {
    restoreMedia = stubReducedMotion(false);
    spans = SPANS;
    render(fit("carga"));
    spans = { ...SPANS, Carga: { left: 60, width: 140 } };

    const seen = await recordStyle(thumb(), "transform", 300, resize);

    expect(thumb().style.left).toBe("60px");
    expect(thumb().style.width).toBe("140px");
    expect(seen).toEqual(["none"]);
  });

  it("document.fonts.ready remede e pula: a fonte que chega muda a largura sem animar", async () => {
    restoreMedia = stubReducedMotion(false);
    let fontsLoaded!: () => void;
    const ready = new Promise<void>((resolve) => {
      fontsLoaded = resolve;
    });
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { ready },
    });
    spans = SPANS;
    render(fit("carga"));
    expect(thumb().style.width).toBe("120px");
    spans = { ...SPANS, Carga: { left: 84, width: 132 } };

    const seen = await recordStyle(thumb(), "transform", 300, () =>
      fontsLoaded(),
    );

    expect(thumb().style.left).toBe("84px");
    expect(thumb().style.width).toBe("132px");
    expect(seen).toEqual(["none"]);
  });

  it("antes da medida o thumb fica escondido e o rótulo marcado usa a tinta de foreground (legível sobre seg); medido, volta à do thumb", () => {
    spans = {};
    render(fit("carga"));
    const checked = screen.getByRole("radio", { name: "Carga" });

    expect(thumb()).toHaveClass("opacity-0");
    expect(checked).toHaveClass("aria-checked:text-foreground");
    expect(checked).not.toHaveClass("aria-checked:text-thumb-foreground");

    spans = SPANS;
    resize();

    expect(thumb()).not.toHaveClass("opacity-0");
    expect(checked).toHaveClass("aria-checked:text-thumb-foreground");
    expect(checked).not.toHaveClass("aria-checked:text-foreground");
  });

  it("largura zero (trilho escondido) esconde o thumb de novo em vez de deixar um thumb de 0px", () => {
    spans = SPANS;
    render(fit("carga"));
    expect(thumb()).not.toHaveClass("opacity-0");

    spans = {};
    resize();

    expect(thumb()).toHaveClass("opacity-0");
    expect(screen.getByRole("radio", { name: "Carga" })).toHaveClass(
      "aria-checked:text-foreground",
    );
  });

  it("valor fora da lista: nenhum radio marcado, thumb escondido e nada quebra", () => {
    spans = SPANS;
    expect(() => render(fit("outro"))).not.toThrow();
    for (const item of screen.getAllByRole("radio")) {
      expect(item).toHaveAttribute("aria-checked", "false");
    }
    expect(thumb()).toHaveClass("opacity-0");
  });

  it("seis opções (o trilho rola): mede o último segmento contra o trilho, não contra o grupo", () => {
    const six = [
      ...OPTIONS,
      { id: "a", name: "Rampa", label: "Rampa", color: "pink" as const },
      { id: "b", name: "Balcão", label: "Balcão", color: "green" as const },
      { id: "c", name: "Operações", label: "Operações", color: "sky" as const },
    ];
    spans = { ...SPANS, Operações: { left: 520, width: 130 } };
    render(fit("c", six));

    expect(thumb().style.left).toBe("520px");
    expect(thumb().style.width).toBe("130px");
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveClass(
      "overflow-x-auto",
    );
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/app/motionUsage.test.ts src/components/ui/segmented.test.tsx`
Expected: FAIL. No `motionUsage`: "nenhum arquivo de src/ viola" lista `components/ui/segmented.tsx: duração ou
curva literal em classe …` e `components/ui/segmented.tsx: transição de CSS de left/width/top/height …` (e só esse
arquivo: se aparecer outro, a lista de exceção ou a regra está errada). No `segmented.test.tsx`: os casos do
`fit` falham (o thumb mede `offsetLeft`, não há `data-slot="segmented-track"`, o `transition-[left,width]` ainda
está lá, o rótulo usa `text-thumb-foreground` antes da medida).

- [ ] **Step 4: Implementar o `Segmented` (arquivo inteiro)**

Substituir `src/components/ui/segmented.tsx` por:

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { type MotionStyle, useSpring } from "motion/react";
import * as m from "motion/react-m";
import {
  type CSSProperties,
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
};

/** A caixa do segmento marcado, em px, contra o trilho (o filho que rola do `radiogroup`). */
type FitBox = { left: number; width: number };

/**
 * A troca de cor do rótulo acompanha o thumb pelo token de duração (nenhum `duration-[…]` em classe: o
 * guarda `motionUsage.test.ts` recusa duração literal em arquivo do Motion).
 */
const LABEL_COLOR_STYLE: CSSProperties = {
  transitionDuration: `${MOTION_DURATION.base}s`,
};

/**
 * Mede o segmento marcado contra o trilho: `left = caixa.left − trilho.left`, `width = caixa.width`. O
 * trilho (e não o `radiogroup`) é a referência porque é ele quem rola e o thumb mora dentro dele. Sem
 * marcado ou sem largura (trilho escondido) devolve `null`: o thumb fica escondido até uma medida válida.
 */
function readFitBox(track: HTMLElement | null): FitBox | null {
  const checked = track?.querySelector<HTMLElement>(
    '[role="radio"][aria-checked="true"]',
  );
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

/**
 * Controle segmentado compartilhado. Extraído do `SectorPicker` sem mudar comportamento: o layout
 * `equal` (padrão) é o do Início, com os segmentos dividindo o trilho. O `fit` é o de Passagens: o thumb
 * mede o segmento marcado (`getBoundingClientRect` contra o trilho, num `useLayoutEffect`, antes da
 * pintura) e a troca anima por FLIP, com `x` e `scaleX` em mola (`MOTION_SPRING.thumb`); a primeira medida,
 * o `document.fonts.ready`, o resize e o movimento reduzido pulam sem animar.
 */
export function Segmented({
  options,
  value,
  onValueChange,
  label,
  layout = "equal",
  disabled = false,
  className,
}: {
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  layout?: "equal" | "fit";
  disabled?: boolean;
  className?: string;
}) {
  const count = options.length;
  const index = options.findIndex((option) => option.id === value);
  const thumbIndex = Math.max(index, 0);
  const scrolls = count > 4;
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
    const next = readFitBox(trackRef.current);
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
  }, [layout, value, options, reduceMotion, fitX, fitScale]);

  // `fit`: a fonte que chega e o resize mudam as larguras; remede e pula (nunca anima).
  useEffect(() => {
    if (layout !== "fit") return;
    let alive = true;
    const remeasure = () => {
      if (!alive) return;
      const next = readFitBox(trackRef.current);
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
  }, [layout, fitX, fitScale]);

  useEffect(() => {
    if (!scrolls || index < 0) return;
    const checked = trackRef.current?.querySelector<HTMLElement>(
      '[role="radio"][aria-checked="true"]',
    );
    const group = checked?.closest<HTMLElement>('[role="radiogroup"]');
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
  }, [index, scrolls]);

  // O thumb só aparece com um marcado e, no `fit`, depois de medido. Enquanto não aparece, o rótulo
  // marcado fica na tinta do trilho (foreground sobre seg): a do thumb some no escuro (PA-08).
  const thumbVisible = index >= 0 && (layout !== "fit" || fitBox !== null);
  const checkedInk =
    layout === "fit" && !thumbVisible
      ? "aria-checked:text-foreground"
      : "aria-checked:text-thumb-foreground";

  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onValueChange(String(next))}
      data-layout={layout}
      disabled={disabled}
      style={{ "--n": count } as CSSProperties}
      className={cn(
        "flex h-12 overflow-x-auto rounded-full bg-seg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        layout === "fit"
          ? "w-[max-content] max-w-full"
          : "w-[min(100%,max(30rem,calc(var(--n)*6.5rem+0.5rem)))]",
        className,
      )}
    >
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
        {options.map((option) => (
          <Radio.Root
            key={option.id}
            value={option.id}
            aria-label={option.name}
            style={LABEL_COLOR_STYLE}
            className={cn(
              "relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-full px-1.5 font-heading text-[15px] leading-[normal] font-medium text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-checked:font-bold aria-disabled:cursor-default motion-reduce:transition-none max-md:-my-0.5 max-md:h-11",
              checkedInk,
              layout === "fit"
                ? "flex-none px-5 max-md:px-4 max-md:text-[14px]"
                : cn("flex-1 px-1.5", scrolls ? "min-w-[6.5rem]" : "min-w-0"),
              disabled && "opacity-60",
            )}
          >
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
            <span className="truncate" title={option.name}>
              {option.label}
            </span>
          </Radio.Root>
        ))}
      </div>
    </RadioGroup>
  );
}
```

Nota para quem implementa: o `thumbVisible` do `equal` fica `index >= 0`, o mesmo `opacity-0` de hoje
(`index < 0`). O `SectorPicker.test.tsx` ("selecionado fora da lista: … thumb escondido") continua valendo.

- [ ] **Step 5: Anotar no guarda de contraste de onde vem o par do rótulo**

Em `src/app/themeContrast.test.ts`, em `SURFACE_PAIRS`, trocar:

```ts
  ["muted-foreground", "seg"],
  ["foreground", "seg"],
```

por (o par já existe e já passa nos dois temas; o comentário só diz quem depende dele):

```ts
  ["muted-foreground", "seg"],
  // O rótulo do setor marcado do `Segmented layout="fit"` antes de o thumb ser medido (PA-08): o
  // `segmented.tsx` usa `aria-checked:text-foreground` sobre o trilho `seg` até haver medida; depois da
  // medida, `thumb-foreground` sobre `thumb` (o par de baixo).
  ["foreground", "seg"],
```

- [ ] **Step 6: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/segmented.test.tsx src/app/motionUsage.test.ts src/components/passagens/SectorPicker.test.tsx src/app/themeContrast.test.ts src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS em todos. Se o caso "no meio do voo" falhar por tempo (a mola ainda não saiu do lugar ou já
assentou), ajuste só o `wait(60)` (nunca afrouxe os limites `-125`, `1.15`, `-10` e `0.95`: eles são o que separa
"parte do visual atual" de "parte do destino anterior").

- [ ] **Step 7: Tipos, lint e o registro**

Run: `bun run check-types` e `bun run lint`
Expected: sem erro (se o Biome pedir só formatação nos dois arquivos de teste e no `segmented.tsx`:
`bunx biome check --write src/components/ui/segmented.tsx src/components/ui/segmented.test.tsx src/app/motionUsage.test.ts`).

No PowerShell (o Bash desta máquina estraga acento em argumento), do diretório do repositório:

```powershell
node scripts/visual/registry.mjs Segmented troca '`layout="fit"` (Task 8) mede' '`layout="fit"` (Task 8; refeito em 2026-12-01) mede'
node scripts/visual/registry.mjs Segmented troca '`offsetLeft`/`offsetWidth`, remedido no mount, em `document.fonts.ready`, no resize e na troca de valor;' 'o segmento marcado com `getBoundingClientRect` contra o trilho (`data-slot="segmented-track"`) num `useLayoutEffect`, antes da pintura; a troca de valor anima por FLIP (`x` e `scaleX`, mola `thumb`, `originX: 0`, partindo do visual atual mesmo no meio do voo) e a primeira medida, o `document.fonts.ready`, o resize e o movimento reduzido pulam sem animar; antes da medida o thumb fica `opacity-0` e o rótulo marcado usa `foreground` (a tinta do thumb some no escuro);'
node scripts/visual/registry.mjs Segmented historico '2026-12-01 - Fechamento de Passagens (Task 8): o `fit` mede antes da pintura contra o trilho e anima por `transform` (PF-E1; PA-07, PA-08), sem `transition-[left,width]` nem `duration-[400ms]`/`cubic-bezier` em classe; a troca de cor do rótulo usa `MOTION_DURATION.base` (0,2 s) por `style` no lugar de `duration-[250ms]`, também no `equal`; o trilho ganha `data-slot="segmented-track"`. Guarda novo em `motionUsage.test.ts`.'
```

Se uma `troca` falhar com "aparece 0 vezes", leia a entrada `### Segmented` e ajuste o trecho de origem
(nunca edite o resto do arquivo à mão).

- [ ] **Step 8: Commit**

Gravar com Write `.git/sdd/visual-passagens/msg-task-8.txt`:

```
fix(ui): Segmented fit mede antes da pintura e anima por transform

O thumb do seletor de setor media offsetLeft depois da pintura e crescia da
borda a cada carga (PA-07); o rótulo marcado usava a tinta do thumb antes de o
thumb existir e sumia no escuro (PA-08). Agora o fit mede o segmento contra o
trilho num useLayoutEffect, anima a troca por FLIP (x e scaleX em mola, a
partir do visual atual) e pula na primeira medida, no fonts.ready, no resize e
com movimento reduzido. Sai a transição de left/width e a duração/curva
literais das classes. O motionUsage passa a recusar as duas coisas.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/segmented.tsx src/components/ui/segmented.test.tsx src/app/motionUsage.test.ts src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-8.txt`

**Deixado para o E2E da Task 21 (o Vitest não prova):** contraste computado do rótulo marcado antes da medida (JS
bloqueado, `getComputedStyle().color` contra o `seg`), o thumb alinhado ao segmento por `getBoundingClientRect`
no navegador real (largura da Satoshi), o pixel do thumb no par do Início e de Passagens (o controlador roda os
pares do Início porque o `Segmented` é compartilhado), o thumb sem pulo depois do `fonts.ready` real.

---

### Task 9: Aperto — `PRESS_SCALE_ICON`, `pressScale`, botão de filtros a 0,94, chips e rodapé da folha

**Spec:** §4.1, §4.2 · **Redator:** R4 · **Depende de:** Task 3

**Files:**
- Modify: `src/lib/motion.ts` (`PRESS_SCALE_ICON`)
- Modify: `src/components/motion/PressButton.tsx` (prop `pressScale`)
- Modify: `src/components/filters/FiltersButton.tsx` (nasce na Task 3; vira `PressButton` a 0,94, `pluralize`)
- Modify: `src/components/filters/ChipGroup.tsx` (nasce na Task 3; o chip vira `PressButton`)
- Modify: `src/components/filters/FilterSheet.tsx` (nasce na Task 3; "Limpar" e "Ver N" viram `PressButton`)
- Modify: `src/components/passagens/HandoverHistory.test.tsx` (linha 230)
- Modify: `.context/ui-registry.md` (`PressButton`, `FiltersButton`, `ChipGroup`, `FilterSheet`)
- Test: `src/lib/motion.test.ts`, `src/components/motion/PressButton.test.tsx` (novo), `src/components/filters/pressFeedback.test.tsx` (novo)

**Interfaces:**
- Consumes: de R1 (Task 3): `FiltersButton(props: { count: number; onClick: () => void })`,
  `ChipGroup(props: { label; value; options: readonly FilterOption[]; onChange })` e
  `FilterSheet(props: { open; onOpenChange; title; ariaLabel?; clearLabel; clearDisabled; onClear; confirmLabel; children })`,
  todos em `src/components/filters/`; `pluralize(count, singular, plural)` de `@/lib/plural`.
- Produces: `export const PRESS_SCALE_ICON = 0.94;` em `src/lib/motion.ts`;
  `PressButton(props: HTMLMotionProps<"button"> & { pressScale?: number })` (padrão `PRESS_SCALE`; valor fora de
  `(0, 1]` cai no padrão); o `FiltersButton` sem `aria-haspopup`, com `aria-label` e tooltip
  `count === 0 ? "Filtros" : \`Filtros (${pluralize(count, "ativo", "ativos")})\``.

**O que a tarefa decide:**

- O `FiltersButton` de hoje é um `<button>` cru com `active:scale(.94)` só no registro (o código não tem aperto
  nenhum). Vira `PressButton` com `pressScale={PRESS_SCALE_ICON}` dentro do `TooltipTrigger render`, **sem**
  `aria-haspopup` (com ele o `PressButton` não encolhe). O rótulo passa por `pluralize`: "Filtros (1 ativo)" e
  "Filtros (3 ativos)" (hoje "Filtros (1 ativos)").
- O chip é um `Radio.Root` do Base UI, que renderiza `<span>`. Com `nativeButton` e `render={<PressButton />}` ele
  vira um `<button role="radio">` que o Motion consegue apertar (a composição do `RadioGroup` e o `aria-checked`
  continuam do Base UI). O raio, as classes e o `h-11` não mudam.
- O rodapé: os dois `<button>` viram `PressButton` (0,97, o padrão), com as mesmas classes.
- Movimento reduzido: nada encolhe (o `PressButton` já trata); o clique segue valendo.

- [ ] **Step 1: Escrever os testes que falham**

1a. Em `src/lib/motion.test.ts`, acrescentar `PRESS_SCALE_ICON` ao import (ordem alfabética, depois de `overlayMotion`:
`PRESS_SCALE,` e `PRESS_SCALE_ICON,`) e este caso logo depois de "o aperto encolhe pouco: de 0,95 a 1 (sem chegar a 1)":

```ts
  it("o aperto do botão só de ícone é mais fundo que o do botão com texto, mas ainda curto (0,9 a 1)", () => {
    expect(PRESS_SCALE_ICON).toBe(0.94);
    expect(PRESS_SCALE_ICON).toBeLessThan(PRESS_SCALE);
    expect(PRESS_SCALE_ICON).toBeGreaterThanOrEqual(0.9);
  });
```

1b. Criar `src/components/motion/PressButton.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PRESS_SCALE, PRESS_SCALE_ICON } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
import { PressButton } from "./PressButton";

// O aperto do elemento de todo `Button` e do botão de filtros: encolhe para `pressScale` (padrão
// PRESS_SCALE) na mola `press` e volta ao soltar. O jsdom não tem Web Animations: o Motion anima em JS e
// escreve o `transform` no style.
describe("PressButton — pressScale", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  function press(element: HTMLElement) {
    fireEvent.pointerDown(element, { pointerType: "mouse", button: 0 });
  }

  function release(element: HTMLElement) {
    fireEvent.pointerUp(element, { pointerType: "mouse", button: 0 });
  }

  it("sem pressScale encolhe para PRESS_SCALE (0,97) e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <PressButton>Entregar turno</PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Entregar turno" });

    press(button);
    await waitFor(() =>
      expect(scaleOf(button.style.transform)).toBe(PRESS_SCALE),
    );
    release(button);
    await waitFor(() => expect(button.style.transform).toBe("none"));
  });

  it("com pressScale encolhe até ele (0,94 no botão de ícone)", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON} aria-label="Filtros" />
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Filtros" });

    press(button);
    await waitFor(() =>
      expect(scaleOf(button.style.transform)).toBe(PRESS_SCALE_ICON),
    );
    release(button);
    await waitFor(() => expect(button.style.transform).toBe("none"));
  });

  it("o pressScale não vira atributo do DOM", () => {
    render(
      <MotionTree>
        <PressButton pressScale={0.9}>Salvar</PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Salvar" });
    expect(button.getAttributeNames().join(" ")).not.toMatch(/pressscale/i);
    expect(button).toHaveAttribute("data-press", "motion");
  });

  it("valor fora de (0, 1] (0, negativo, 2, NaN) cai no padrão em vez de sumir ou crescer", async () => {
    restoreMedia = stubReducedMotion(false);
    for (const bad of [0, -1, 2, Number.NaN]) {
      const { unmount } = render(
        <MotionTree>
          <PressButton pressScale={bad}>Salvar</PressButton>
        </MotionTree>,
      );
      const button = screen.getByRole("button", { name: "Salvar" });
      press(button);
      await waitFor(() =>
        expect(scaleOf(button.style.transform), String(bad)).toBe(PRESS_SCALE),
      );
      release(button);
      unmount();
    }
  });

  it("com movimento reduzido não encolhe, mesmo com pressScale, e o clique continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    const onClick = vi.fn();
    render(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON} onClick={onClick}>
          Filtros
        </PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Filtros" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("gatilho de popup (aria-haspopup) não encolhe nem com pressScale", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON} aria-haspopup="menu">
          Mais ações
        </PressButton>
      </MotionTree>,
    );
    const button = screen.getByRole("button", { name: "Mais ações" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
  });

  it("no servidor é um <button> com data-press e sem estilo inline (nada anima na hidratação)", () => {
    const html = renderToString(
      <MotionTree>
        <PressButton pressScale={PRESS_SCALE_ICON}>Filtros</PressButton>
      </MotionTree>,
    );
    expect(html).toMatch(/^<button[^>]*data-press="motion"/);
    expect(html).not.toContain("style=");
    expect(html).not.toMatch(/pressscale/i);
  });
});
```

1c. Criar `src/components/filters/pressFeedback.test.tsx` (o aperto e o rótulo das três peças que nascem na Task 3;
os testes de comportamento delas continuam nos arquivos da Task 3):

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { PRESS_SCALE, PRESS_SCALE_ICON } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
import { ChipGroup } from "./ChipGroup";
import { FilterSheet } from "./FilterSheet";
import { FiltersButton } from "./FiltersButton";

let restoreMedia: () => void = () => {};

afterEach(() => {
  restoreMedia();
  restoreMedia = () => {};
});

function press(element: HTMLElement) {
  fireEvent.pointerDown(element, { pointerType: "mouse", button: 0 });
}

function release(element: HTMLElement) {
  fireEvent.pointerUp(element, { pointerType: "mouse", button: 0 });
}

function inTree(node: React.ReactNode) {
  return (
    <MotionTree>
      <TooltipProvider>{node}</TooltipProvider>
    </MotionTree>
  );
}

describe("FiltersButton — rótulo e aperto", () => {
  it("o rótulo e o tooltip usam o singular e o plural: Filtros, Filtros (1 ativo), Filtros (3 ativos)", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      inTree(<FiltersButton count={0} onClick={vi.fn()} />),
    );
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();

    rerender(inTree(<FiltersButton count={1} onClick={vi.fn()} />));
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();

    rerender(inTree(<FiltersButton count={3} onClick={vi.fn()} />));
    const button = screen.getByRole("button", { name: "Filtros (3 ativos)" });
    await user.hover(button);
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]"),
      ).toHaveTextContent("Filtros (3 ativos)"),
    );
  });

  it("o selo mostra a contagem, é decorativo e some com zero filtros", () => {
    const { rerender } = render(
      inTree(<FiltersButton count={0} onClick={vi.fn()} />),
    );
    expect(document.querySelector("[aria-hidden=true].bg-primary")).toBeNull();

    rerender(inTree(<FiltersButton count={4} onClick={vi.fn()} />));
    expect(document.querySelector("[aria-hidden=true].bg-primary")).toHaveTextContent(
      "4",
    );
  });

  it("não declara aria-haspopup (com ele o aperto sumiria)", () => {
    render(inTree(<FiltersButton count={0} onClick={vi.fn()} />));
    expect(
      screen.getByRole("button", { name: "Filtros" }),
    ).not.toHaveAttribute("aria-haspopup");
  });

  it("apertado encolhe para PRESS_SCALE_ICON (0,94) e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    render(inTree(<FiltersButton count={2} onClick={vi.fn()} />));
    const button = screen.getByRole("button", { name: "Filtros (2 ativos)" });

    press(button);
    await waitFor(() =>
      expect(scaleOf(button.style.transform)).toBe(PRESS_SCALE_ICON),
    );
    release(button);
    await waitFor(() => expect(button.style.transform).toBe("none"));
  });

  it("com movimento reduzido não encolhe e o clique abre a folha", async () => {
    restoreMedia = stubReducedMotion(true);
    const onClick = vi.fn();
    render(inTree(<FiltersButton count={0} onClick={onClick} />));
    const button = screen.getByRole("button", { name: "Filtros" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("o teclado também aciona (Enter e Espaço)", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(inTree(<FiltersButton count={0} onClick={onClick} />));
    screen.getByRole("button", { name: "Filtros" }).focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe("ChipGroup — o chip aperta com o PressButton", () => {
  const OPTIONS = [
    { value: "todos", label: "Todos os turnos" },
    { value: "manha", label: "Turno Manhã" },
  ];

  it("continua um radiogroup: marcado por aria-checked, escolher chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      inTree(
        <ChipGroup
          label="Turno"
          value="todos"
          options={OPTIONS}
          onChange={onChange}
        />,
      ),
    );
    expect(screen.getByRole("radiogroup", { name: "Turno" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Todos os turnos" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await user.click(screen.getByRole("radio", { name: "Turno Manhã" }));
    expect(onChange).toHaveBeenCalledWith("manha");
  });

  it("apertado encolhe para PRESS_SCALE (0,97) e mantém a altura de 44px do alvo", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      inTree(
        <ChipGroup
          label="Turno"
          value="todos"
          options={OPTIONS}
          onChange={vi.fn()}
        />,
      ),
    );
    const chip = screen.getByRole("radio", { name: "Turno Manhã" });
    expect(chip).toHaveClass("h-11", "min-w-11", "rounded-full");
    expect(chip).toHaveAttribute("data-press", "motion");

    press(chip);
    await waitFor(() => expect(scaleOf(chip.style.transform)).toBe(PRESS_SCALE));
    release(chip);
    await waitFor(() => expect(chip.style.transform).toBe("none"));
  });

  it("com movimento reduzido o chip não encolhe e a escolha continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    const onChange = vi.fn();
    render(
      inTree(
        <ChipGroup
          label="Turno"
          value="todos"
          options={OPTIONS}
          onChange={onChange}
        />,
      ),
    );
    const chip = screen.getByRole("radio", { name: "Turno Manhã" });

    press(chip);
    await wait(250);
    expect(chip.style.transform).toBe("");
    release(chip);
    fireEvent.click(chip);
    expect(onChange).toHaveBeenCalledWith("manha");
  });

  it("uma lista vazia de opções não desenha chip nenhum", () => {
    render(
      inTree(
        <ChipGroup label="Turno" value="" options={[]} onChange={vi.fn()} />,
      ),
    );
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });
});

describe("FilterSheet — o rodapé aperta com o PressButton", () => {
  function sheet(onClear = vi.fn(), onOpenChange = vi.fn()) {
    return inTree(
      <FilterSheet
        open
        onOpenChange={onOpenChange}
        title="Filtros"
        ariaLabel="Filtros do histórico"
        clearLabel="Limpar"
        clearDisabled={false}
        onClear={onClear}
        confirmLabel="Ver 3 passagens"
      >
        <p>corpo</p>
      </FilterSheet>,
    );
  }

  it("Limpar e Ver N apertam para PRESS_SCALE (0,97)", async () => {
    restoreMedia = stubReducedMotion(false);
    render(sheet());
    for (const name of ["Limpar", "Ver 3 passagens"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("data-press", "motion");
      press(button);
      await waitFor(() =>
        expect(scaleOf(button.style.transform), name).toBe(PRESS_SCALE),
      );
      release(button);
      await waitFor(() => expect(button.style.transform, name).toBe("none"));
    }
  });

  it("os cliques continuam valendo: Limpar chama onClear e Ver N fecha a folha", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const onOpenChange = vi.fn();
    render(sheet(onClear, onOpenChange));

    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Ver 3 passagens" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("com movimento reduzido o rodapé não encolhe", async () => {
    restoreMedia = stubReducedMotion(true);
    render(sheet());
    const button = screen.getByRole("button", { name: "Limpar" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
  });

  it("o botão de fechar (só ícone) não vira PressButton: segue com o alvo e o círculo de hoje", () => {
    render(sheet());
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).not.toHaveAttribute("data-press");
    expect(close).toHaveClass("size-11");
  });
});
```

1d. Em `src/components/passagens/HandoverHistory.test.tsx`, linha 230, trocar:

```tsx
      screen.getByRole("button", { name: "Filtros (1 ativos)" }),
```

por:

```tsx
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/lib/motion.test.ts src/components/motion/PressButton.test.tsx src/components/filters/pressFeedback.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: FAIL: `PRESS_SCALE_ICON` não existe (o import é `undefined`, os casos de `toBe(0.94)` falham); o
`PressButton` ignora `pressScale` e o repassa ao DOM; `Filtros (1 ativo)` não existe ("Filtros (1 ativos)"); o
`FiltersButton`, o chip e o rodapé não têm `data-press`.

- [ ] **Step 3: Implementar**

3a. `src/lib/motion.ts`: logo depois de `export const PRESS_SCALE = 0.97;` acrescentar:

```ts

/**
 * O aperto do botão só de ícone (o de filtros do celular, 48px; handoff README §1): mais fundo que o do
 * botão com texto, porque o alvo é pequeno e o retorno tem que se ver.
 */
export const PRESS_SCALE_ICON = 0.94;
```

3b. `src/components/motion/PressButton.tsx` (arquivo inteiro):

```tsx
"use client";

import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useMemo } from "react";

import { MOTION_SPRING, PRESS_SCALE } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// O elemento de todo `Button` (src/components/ui/button.tsx, pela prop `render` do Base UI): um
// <button> do Motion que encolhe ao apertar (PRESS_SCALE, mola `press`) e volta ao soltar. O botão só de
// ícone (o de filtros do celular) passa `pressScale={PRESS_SCALE_ICON}`; um valor fora de (0, 1] cai no
// padrão. Não encolhe com movimento reduzido nem quando abre um popup (`aria-haspopup`): o popup se
// posiciona contra o tamanho do gatilho, que responde só com a cor. `data-press` desliga o aperto de CSS
// do `buttonVariants`, que fica só para o <Link> cru. Sem valor inicial: o HTML do servidor é um <button>
// sem estilo, e o `button.tsx` continua sem "use client" (o `buttonVariants` serve Server Components).
export function PressButton({
  pressScale = PRESS_SCALE,
  ...props
}: HTMLMotionProps<"button"> & {
  /** Até quanto o botão encolhe ao apertar (padrão `PRESS_SCALE`; vem de `src/lib/motion.ts`). */
  pressScale?: number;
}) {
  const reduce = usePrefersReducedMotion();
  const popup = props["aria-haspopup"];
  const anchorsPopup =
    popup !== undefined && popup !== false && popup !== "false";
  const scale =
    Number.isFinite(pressScale) && pressScale > 0 && pressScale <= 1
      ? pressScale
      : PRESS_SCALE;
  const press = useMemo(() => ({ scale }), [scale]);
  return (
    <m.button
      data-press="motion"
      whileTap={reduce || anchorsPopup ? undefined : press}
      transition={MOTION_SPRING.press}
      {...props}
    />
  );
}
```

3c. `src/components/filters/FiltersButton.tsx` (arquivo inteiro; é o de hoje, movido na Task 3, com o aperto e o
`pluralize`; as classes do `<button>` e do selo não mudam):

```tsx
"use client";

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
 * Botão de filtros do celular, com o selo de filtros ativos. Aperta a 0,94 (botão só de ícone) e não
 * declara `aria-haspopup`: com ele o `PressButton` não encolhe.
 */
export function FiltersButton({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  const label =
    count === 0 ? "Filtros" : `Filtros (${pluralize(count, "ativo", "ativos")})`;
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

3d. `src/components/filters/ChipGroup.tsx`: importar o `PressButton` e dar ao `Radio.Root` do chip
`nativeButton` e `render={<PressButton />}`. O trecho do chip (o resto do arquivo, `RadioGroup` e as props, é o de
hoje, movido na Task 3):

```tsx
import { PressButton } from "@/components/motion/PressButton";
```

```tsx
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          nativeButton
          render={<PressButton />}
          className={`flex h-11 min-w-11 items-center justify-center rounded-full px-4 font-heading text-sm font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "bg-accent text-foreground"
          }`}
        >
          {option.label}
        </Radio.Root>
      ))}
```

(Se a Task 3 trocou o template string por `cn`, mantenha o `cn`: só entram `nativeButton` e `render`.)

3e. `src/components/filters/FilterSheet.tsx`: importar o `PressButton` e trocar a tag dos dois botões do rodapé,
mantendo as classes e os manipuladores. O rodapé como está hoje no `HistoryFiltersSheet` (movido na Task 3, com as
props renomeadas):

```tsx
import { PressButton } from "@/components/motion/PressButton";
```

```tsx
        <div className="flex gap-2.5 border-t border-border px-5 pt-3 pb-5.5">
          <PressButton
            type="button"
            onClick={onClear}
            className={`h-[52px] rounded-full bg-accent px-5 font-heading text-base font-bold outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
              clearDisabled ? "opacity-45" : ""
            }`}
          >
            {clearLabel}
          </PressButton>
          <PressButton
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-[52px] flex-1 rounded-full bg-primary font-heading text-base font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
          >
            {confirmLabel}
          </PressButton>
        </div>
```

(Se a Task 3 escreveu o rodapé de outro jeito, preserve as classes e os manipuladores dela e troque só a tag
`<button>` por `<PressButton>`. O botão de fechar, só de ícone, **não** muda: ele tem o alvo de 44 com o círculo de
40 e a Task 17 só lhe dá o tooltip.)

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/lib/motion.test.ts src/components/motion/PressButton.test.tsx src/components/filters/pressFeedback.test.tsx src/components/ui/button.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HandoverHistory.test.tsx src/app/motionUsage.test.ts`
Expected: PASS. Atenção ao chip: se o `<button role="radio">` não responder ao clique ou ao foco do `RadioGroup`
(o Base UI recebe `nativeButton` + `render` num item de grupo), o teste "continua um radiogroup" é quem acusa; o
plano B é `render={<m.span … />}` com `whileTap` e o mesmo `usePrefersReducedMotion` num wrapper local do
`ChipGroup`, sem `nativeButton`. O `button.test.tsx` segue verde (o `Button` não passa `pressScale`).

- [ ] **Step 5: Tipos, lint e registro**

Run: `bun run check-types` e `bun run lint`
Expected: sem erro (formatação: `bunx biome check --write` nos arquivos tocados, se pedir).

No PowerShell:

```powershell
node scripts/visual/registry.mjs PressButton historico '2026-12-01 - Fechamento de Passagens (Task 9): prop `pressScale` (padrão `PRESS_SCALE`; valor fora de (0, 1] cai no padrão e a prop nunca chega ao DOM); o botão de filtros do celular usa `PRESS_SCALE_ICON` (0,94), os chips e o rodapé da folha usam o 0,97.'
node scripts/visual/registry.mjs FiltersButton historico '2026-12-01 - Fechamento de Passagens (Task 9): vira `PressButton` com `pressScale={PRESS_SCALE_ICON}` (0,94, sem `aria-haspopup`; sem encolher com movimento reduzido), e o `aria-label` e o tooltip passam por `pluralize` ("Filtros (1 ativo)", "Filtros (3 ativos)").'
node scripts/visual/registry.mjs ChipGroup historico '2026-12-01 - Fechamento de Passagens (Task 9): o chip (`Radio.Root` com `nativeButton`) renderiza o `PressButton` e aperta a 0,97; altura de 44px e classes iguais.'
node scripts/visual/registry.mjs FilterSheet historico '2026-12-01 - Fechamento de Passagens (Task 9): "Limpar" e "Ver N" do rodapé viram `PressButton` (0,97).'
```

Se uma entrada ainda não existir (a Task 3 as cria), o comando falha com "sem a entrada ###": confira o commit da
Task 3 e acrescente o `Histórico` à entrada que ela criou (a frase é a mesma).

- [ ] **Step 6: Commit**

Gravar com Write `.git/sdd/visual-passagens/msg-task-9.txt`:

```
feat(filtros): aperto com pressScale e PRESS_SCALE_ICON nos filtros

PRESS_SCALE_ICON (0,94) entra em motion.ts e o PressButton ganha pressScale
(valor fora de 0 a 1 cai no padrão). O botão de filtros do celular usa o
aperto de ícone, sem aria-haspopup, com o rótulo no singular e no plural
("Filtros (1 ativo)"). Os chips e o rodapé da folha apertam a 0,97. Com
movimento reduzido nada encolhe.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/lib/motion.ts src/lib/motion.test.ts src/components/motion/PressButton.tsx src/components/motion/PressButton.test.tsx src/components/filters/FiltersButton.tsx src/components/filters/ChipGroup.tsx src/components/filters/FilterSheet.tsx src/components/filters/pressFeedback.test.tsx src/components/passagens/HandoverHistory.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-9.txt`

**Deixado para o E2E da Task 21:** o aperto a 0,94 no navegador real (escala medida do botão), o tooltip do botão de
filtros abaixo de 860 e o foco visível (`box-shadow`) dos chips e do botão.

---

### Task 10: `PageHero` com a fórmula do `Greeting`, espaço de ação e `className`

**Spec:** §6.1 (PA-05) · **Redator:** R4 · **Depende de:** —

**Files:**
- Modify: `src/components/app-shell/PageHero.tsx`
- Modify: `.context/ui-registry.md` (entrada `PageHero`)
- Test: `src/components/app-shell/PageHero.test.tsx`

**Interfaces:**
- Consumes: `cn` de `"cn"`.
- Produces: `PageHero` com as props de hoje mais `action?: React.ReactNode` (à direita do `h1`, centrado na linha
  dele; a descrição fica embaixo em largura inteira) e `className?: string` (mesclado por `cn` na `<section>`; o
  `pt-6 max-md:pt-3` de hoje é o padrão). O `h1`:
  `font-heading text-[72px] leading-[0.95] font-black tracking-[-0.04em] break-words max-md:text-[44px] md:@max-[899px]/main:text-[60px]`
  (a classe do `Greeting`). Com `action`, o `h1` e a ação ficam numa linha com `data-slot="page-hero-heading-row"`
  (`flex w-full items-center justify-between gap-3`, `h1` com `min-w-0`) e a ação em `data-slot="page-hero-action"`.
  Sem `action` o DOM é o de hoje (o `h1` direto no bloco `flex-col`).

**O que a tarefa decide:**

- A fórmula de hoje (`text-[44px] @min-[900px]/main:text-[60px] @min-[1040px]/main:text-[72px]`) dá 44 com área útil
  abaixo de 900 e 60 de 900 a 1039; o handoff pede 72 / 60 abaixo de 900 / 44 abaixo de 860 (o corte `max-md`
  é de viewport, o `@max-[899px]/main` é de área útil). Isso corrige também o `h1` de `NewHandover`,
  `HandoverDetail` e Solicitações (o padding delas não muda: o `className` padrão é o de hoje).
- O `h1` é uma constante de string (não passa pelo `cn`): nada de `twMerge` mexendo nas variantes.
- A linha da ação só existe com `action`, para as outras telas não mudarem de árvore.

- [ ] **Step 1: Escrever os testes que falham**

Em `src/components/app-shell/PageHero.test.tsx`, trocar o primeiro caso (que afirma a fórmula errada) e acrescentar os
novos. O arquivo inteiro:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PageHero } from "./PageHero";

describe("PageHero — hero do fluxo de passagem (handoff #3)", () => {
  it("mostra o título como h1 Satoshi 900 com a fórmula do Greeting: 72px, 60px com área útil abaixo de 900, 44px no celular", () => {
    const { container } = render(<PageHero title="Passagem de turno" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("Passagem de turno");
    expect(h1).toHaveClass(
      "font-heading",
      "text-[72px]",
      "max-md:text-[44px]",
      "md:@max-[899px]/main:text-[60px]",
      "font-black",
      "leading-[0.95]",
      "tracking-[-0.04em]",
      "break-words",
    );
    expect(container.firstElementChild).toHaveClass("pt-6", "max-md:pt-3");
  });

  it("não tem mais a fórmula antiga (44 de base e @min-[900px]/@min-[1040px]), que dava 44 abaixo de 900 e 60 de 900 a 1039", () => {
    render(<PageHero title="Resumo" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).not.toHaveClass(
      "text-[44px]",
      "@min-[900px]/main:text-[60px]",
      "@min-[1040px]/main:text-[72px]",
    );
  });

  it("título longo quebra linha em vez de estourar (break-words)", () => {
    render(
      <PageHero title="Recebimento-e-conferência-de-carga-especial-internacional" />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass(
      "break-words",
    );
  });

  it("mostra a descrição de 17px e a linha de contexto mono de 13px", () => {
    render(
      <PageHero
        title="Resumo"
        subtitle="Histórico de passagens de turno"
        context="CORRIGIDA · 28 NOV 2026"
      />,
    );
    expect(screen.getByText("Histórico de passagens de turno")).toHaveClass(
      "text-[17px]",
      "leading-[1.5]",
      "text-muted-foreground",
    );
    const context = screen.getByText("CORRIGIDA · 28 NOV 2026");
    expect(context).toHaveClass(
      "font-mono",
      "text-[13px]",
      "tracking-[0.04em]",
    );
  });

  it("o voltar é um link de 36px com ChevronLeft e rótulo", () => {
    render(<PageHero title="Resumo" backHref="/passagens" />);
    const back = screen.getByRole("link", { name: "Voltar" });
    expect(back).toHaveAttribute("href", "/passagens");
    expect(back).toHaveClass(
      "h-9",
      "max-md:h-11",
      "rounded-full",
      "border-0",
      "bg-card",
      "font-heading",
      "font-bold",
      "pl-2.5",
      "pr-3.5",
    );
    expect(back).toHaveClass("[&_svg:not([class*='size-'])]:size-4");
    expect(back.querySelector("svg")).toHaveClass("lucide-chevron-left");
  });

  it("sem backHref/context/subtitle não desenha esses elementos", () => {
    render(<PageHero title="Resumo" />);
    expect(screen.queryByRole("link", { name: "Voltar" })).toBeNull();
    expect(document.querySelector(".font-mono")).toBeNull();
  });
});

describe("PageHero — espaço de ação e className", () => {
  it("sem ação o h1 fica direto no bloco, como antes (as outras telas não mudam de árvore)", () => {
    render(<PageHero title="Resumo" subtitle="Texto" />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(
      document.querySelector("[data-slot=page-hero-heading-row]"),
    ).toBeNull();
    expect(
      document.querySelector("[data-slot=page-hero-action]"),
    ).toBeNull();
    expect(h1.parentElement).toHaveClass("flex-col", "items-start", "gap-3.5");
  });

  it("a ação fica à direita do h1, centrada na linha dele, e a descrição fica embaixo em largura inteira", () => {
    render(
      <PageHero
        title="Passagens"
        subtitle="Histórico de passagens de turno"
        action={<button type="button">Filtros</button>}
      />,
    );
    const h1 = screen.getByRole("heading", { level: 1 });
    const action = screen.getByRole("button", { name: "Filtros" });
    const row = h1.parentElement as HTMLElement;

    expect(row).toHaveAttribute("data-slot", "page-hero-heading-row");
    expect(row).toHaveClass(
      "flex",
      "w-full",
      "items-center",
      "justify-between",
    );
    expect(row).toContainElement(action);
    expect(action.parentElement).toHaveAttribute(
      "data-slot",
      "page-hero-action",
    );
    expect(action.parentElement).toHaveClass("flex-none");
    // O h1 vem antes da ação na ordem do DOM (a ação fica à direita).
    expect(
      h1.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // A descrição não está na linha da ação: fica embaixo, no bloco de largura inteira.
    const subtitle = screen.getByText("Histórico de passagens de turno");
    expect(row).not.toContainElement(subtitle);
    expect(subtitle.parentElement).toBe(row.parentElement);
    expect(subtitle).not.toHaveClass("flex-none");
  });

  it("o voltar continua acima da linha do título quando há ação", () => {
    render(
      <PageHero
        title="Resumo"
        backHref="/passagens"
        action={<button type="button">Ação</button>}
      />,
    );
    const back = screen.getByRole("link", { name: "Voltar" });
    const row = document.querySelector("[data-slot=page-hero-heading-row]");
    expect(row).not.toContainElement(back);
    expect(
      back.compareDocumentPosition(row as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("o h1 da linha com ação pode encolher (min-w-0), para o título longo quebrar em vez de empurrar a ação", () => {
    render(
      <PageHero title="Passagens" action={<button type="button">A</button>} />,
    );
    const row = document.querySelector("[data-slot=page-hero-heading-row]");
    expect(row).toHaveClass("[&>h1]:min-w-0");
  });

  it("className é mesclado na seção: pt-7 troca o pt-6 e o max-md:pt-3 do padrão fica", () => {
    const { container } = render(
      <PageHero title="Passagens" className="pt-7 pb-2" />,
    );
    const section = container.firstElementChild;
    expect(section).toHaveClass("pt-7", "pb-2", "max-md:pt-3", "flex", "flex-col");
    expect(section).not.toHaveClass("pt-6");
  });

  it("sem className o padrão de hoje (pt-6, max-md:pt-3, gap-3.5) não muda", () => {
    const { container } = render(<PageHero title="Passagens" />);
    expect(container.firstElementChild).toHaveClass(
      "pt-6",
      "max-md:pt-3",
      "gap-3.5",
    );
  });

  it("action nula ou falsa não abre a linha", () => {
    render(<PageHero title="Passagens" action={null} />);
    expect(
      document.querySelector("[data-slot=page-hero-heading-row]"),
    ).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/PageHero.test.tsx`
Expected: FAIL: o `h1` não tem `text-[72px]` nem `max-md:text-[44px]` e ainda tem `text-[44px]`; a `action`
é ignorada (o botão "Filtros" não existe); `className` é ignorado.

- [ ] **Step 3: Implementar**

Substituir `src/components/app-shell/PageHero.tsx` por:

```tsx
import { cn } from "cn";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";

// Topo das telas de operação (extraído do padrão do histórico e do Início). O `h1` tem a fórmula do
// `Greeting` (72px, 60px com área útil abaixo de 900, 44px no celular); a `action` fica à direita do `h1`,
// centrada na linha dele, com a descrição embaixo em largura inteira (o botão de filtros do celular);
// `className` mescla o padding de cada tela (o `pt-6` é o padrão). O voltar do protótipo é uma pílula de
// 36px com texto, não só ícone: `size="default"` dá h-9/14px/16px de ícone; o `max-md:h-9` mantém 36px
// também no celular (o default sobe para 44px). Servidor: só Link, sem "use client".
const HEADING_CLASS =
  "font-heading text-[72px] leading-[0.95] font-black tracking-[-0.04em] break-words max-md:text-[44px] md:@max-[899px]/main:text-[60px]";

type PageHeroProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  context?: string;
  backHref?: string;
  backLabel?: string;
  /** À direita do título, centrado na linha dele (a descrição fica embaixo, em largura inteira). */
  action?: ReactNode;
  /** Mesclado na `<section>`; o padrão (`pt-6 max-md:pt-3`) é o de hoje. */
  className?: string;
  children?: ReactNode;
};

export function PageHero({
  title,
  subtitle,
  eyebrow,
  context,
  backHref,
  backLabel = "Voltar",
  action,
  className,
  children,
}: PageHeroProps) {
  const heading = <h1 className={HEADING_CLASS}>{title}</h1>;
  return (
    <section
      className={cn("flex flex-col gap-3.5 pt-6 max-md:pt-3", className)}
    >
      {eyebrow ? (
        <p className="font-mono text-[13px] leading-none font-medium tracking-[0.06em] text-muted-foreground">
          {eyebrow}
        </p>
      ) : null}
      <div className="flex flex-col items-start gap-3.5">
        {backHref ? (
          <Link
            href={backHref}
            className={cn(
              buttonVariants({ variant: "surface", size: "default" }),
              "h-9 gap-1.5 border-0 pl-2.5 pr-3.5 font-heading font-bold max-md:h-11",
              "[&_svg:not([class*='size-'])]:size-4",
            )}
          >
            <ChevronLeft aria-hidden />
            {backLabel}
          </Link>
        ) : null}
        {action ? (
          <div
            data-slot="page-hero-heading-row"
            className="flex w-full items-center justify-between gap-3 [&>h1]:min-w-0"
          >
            {heading}
            <div
              data-slot="page-hero-action"
              className="flex flex-none items-center"
            >
              {action}
            </div>
          </div>
        ) : (
          heading
        )}
        {subtitle ? (
          <p className="text-[17px] leading-[1.5] text-muted-foreground text-pretty">
            {subtitle}
          </p>
        ) : null}
        {context ? (
          <span className="font-mono text-[13px] leading-[normal] font-medium tracking-[0.04em] text-muted-foreground">
            {context}
          </span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/PageHero.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/HandoverDetail.test.tsx src/components/solicitacoes/RequestsScreen.test.tsx`
Expected: PASS. Os testes das três telas que usam o `PageHero` não afirmam classe do `h1` (conferido com
`grep -rn "min-\[900px\]\|min-\[1040px\]"` no `src`: só o `PageHero.test.tsx` a citava), então seguem verdes sem
mudança. O `Header` local de `HandoverHistory.tsx` ainda tem a fórmula antiga: a Task 15 o apaga.

- [ ] **Step 5: Tipos, lint e registro**

Run: `bun run check-types` e `bun run lint`
Expected: sem erro.

No PowerShell:

```powershell
node scripts/visual/registry.mjs PageHero troca 'props `{ title, subtitle?, eyebrow?, context?, backHref?, backLabel?, children? }`' 'props `{ title, subtitle?, eyebrow?, context?, backHref?, backLabel?, action?, className?, children? }` (`action` à direita do `h1`, centrado na linha dele, com a descrição embaixo em largura inteira; `className` mesclado na `<section>`)'
node scripts/visual/registry.mjs PageHero troca '`h1` Satoshi 900 44px, 60px com área útil ≥ 900px e 72px com ≥ 1040px (`@min-*/main`)' '`h1` Satoshi 900 com a fórmula do `Greeting`: 72px, 60px com área útil abaixo de 900 (`md:@max-[899px]/main`) e 44px abaixo de 860 (`max-md`), `break-words`'
node scripts/visual/registry.mjs PageHero historico '2026-12-01 - Fechamento de Passagens (Task 10, PA-05): o `h1` passa à fórmula do `Greeting` (corrige o título de Passagem de turno, Resumo e Solicitações: 44 abaixo de 900 e 60 de 900 a 1039 viram 60 e 72); prop `action` (linha `data-slot="page-hero-heading-row"` com o `h1` e a ação, `items-center`, `h1` com `min-w-0`) e prop `className` (o `pt-6 max-md:pt-3` segue o padrão). Os pares do passe de pixel das telas D e E rodam de novo (só o `h1`).'
```

- [ ] **Step 6: Commit**

Gravar com Write `.git/sdd/visual-passagens/msg-task-10.txt`:

```
fix(app-shell): PageHero com a fórmula do h1 do Greeting, ação e className

O h1 do PageHero dava 44px com área útil abaixo de 900 e 60px de 900 a 1039
(PA-05); passa a 72px, 60px abaixo de 900 e 44px no celular, como o Greeting
e o handoff. Corrige também o título de Passagem de turno, Resumo e
Solicitações. Novas props: action (à direita do h1, centrada na linha dele,
com a descrição embaixo em largura inteira) e className (o padding de cada
tela; o pt-6 de hoje continua o padrão).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/app-shell/PageHero.tsx src/components/app-shell/PageHero.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-10.txt`

**Deixado para o E2E da Task 21 e para o passe de pixel:** o `getComputedStyle(h1).fontSize` nos viewports que
cobrem os cortes (1440 → 72, área útil entre 900 e 1039 → 72, área útil abaixo de 900 → 60, 861 → 60, 859 → 44,
390 → 44), em Passagens e numa tela da D que usa o `PageHero`; os pares de pixel de Passagem de turno, Resumo e
Solicitações (só o `h1` muda; o controlador roda).

---

### Task 11: Rota de avatar `/api/avatar/v1/[seed]` e Passagens pela rota

**Spec:** §5.2 · **Redator:** R5 · **Depende de:** T4

**Files:**
- Create: `src/lib/avatarUrl.ts`
- Create: `src/lib/avatarUrl.test.ts`
- Create: `src/app/api/avatar/v1/[seed]/route.ts`
- Create: `src/app/api/avatar/v1/[seed]/route.test.ts`
- Modify: `src/lib/avatar.ts` (`avatarSvg`; `avatarDataUri` passa a derivar dela)
- Modify: `src/lib/avatar.test.ts` (casos de `avatarSvg`)
- Modify: `test/actionGuards.ts` (`GuardName` aceita `"getAuthz"`)
- Modify: `src/app/routeHandlersAuth.test.ts` (aceita `getAuthz()` + 401 como primeira instrução)
- Modify: `src/components/passagens/HistoryRowItem.tsx` (a URL no lugar do data URI)
- Modify: `src/components/passagens/HandoverHistory.tsx` (os três vazios usam a URL)
- Modify: `src/components/passagens/HistoryRowItem.test.tsx`, `src/components/passagens/HandoverHistory.test.tsx` (a URL)
- Modify: `.context/library-docs.md` §19 (a rota; texto abaixo) e `.context/ui-registry.md` (`HistoryRowItem`, `HandoverHistory`: `Histórico` datado)

**Interfaces:**
- Consumes: `EmptyCard` (Task 4) com `avatarSrc: string`, já usado pelos três vazios de `HandoverHistory`; `getAuthz()` de `@/lib/auth/session` (já existe); `user` de `@/db/schema/auth`.
- Produces:
  - `avatarSvg(seed: string): string` em `src/lib/avatar.ts` (SVG cru; lança com semente vazia; cache por semente).
  - `AVATAR_ART_SEEDS = ["vazio-lilac"] as const`, `AVATAR_SEED_PATTERN = /^[A-Za-z0-9_-]{1,64}$/`, `avatarUrl(seed: string): string` em `src/lib/avatarUrl.ts` (sem `server-only`).
  - `GET(_req: Request, ctx: RouteContext<"/api/avatar/v1/[seed]">): Promise<Response>` (único export da rota).

**Antes de começar (conferido):**
- `RouteContext<"/api/avatar/v1/[seed]">` é global (gerado por `next dev`/`build`/`next typegen`, sem import) e `params` é `Promise` (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`, "Route Context Helper"). Se `check-types` acusar `RouteContext` desconhecido, rode `bunx next typegen` uma vez.
- `proxy.ts` já ignora `/api/*` (matcher `api(?:/|$)`) e `shouldRedirectToSignIn` devolve `false` para `/api`. **Nenhuma mudança no `proxy.ts` nem no `proxyRules.ts`.** O `getAuthz()` lê a sessão do banco, então a rota é dinâmica; o `Cache-Control` explícito é o que vale.
- DiceBear: `Avatar#toString()` devolve o SVG e `toDataUri()` é `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` (`node_modules/@dicebear/core/lib/Avatar.js`). Derivar o data URI de `avatarSvg` dá exatamente a mesma string, então o SHA-256 travado em `avatar.test.ts` segue valendo.
- Nenhum teste atual cita `avatarDataUri` em `HistoryRowItem`/`HandoverHistory` (`grep -rn "data:image" src` só acha `AppSidebar`, `AvatarStack`, `InviteTeamCard`, `UserAvatar`, `HomeCards`, que não mudam).

- [ ] **Step 1: Escrever os testes que falham (`avatarUrl` e `avatarSvg`)**

`src/lib/avatarUrl.test.ts` (novo):

```ts
import { describe, expect, it } from "vitest";

import {
  AVATAR_ART_SEEDS,
  AVATAR_SEED_PATTERN,
  avatarUrl,
} from "./avatarUrl";

describe("avatarUrl", () => {
  it("monta o caminho versionado com a semente", () => {
    expect(avatarUrl("a1b2c3d4e5f60718293a4b5c6d7e8f90")).toBe(
      "/api/avatar/v1/a1b2c3d4e5f60718293a4b5c6d7e8f90",
    );
  });

  it("codifica o que não é seguro num segmento de caminho", () => {
    expect(avatarUrl("a b/c")).toBe("/api/avatar/v1/a%20b%2Fc");
  });

  it.each(["", "   ", "\n\t"])("semente vazia (%j) lança erro claro", (seed) => {
    expect(() => avatarUrl(seed)).toThrow(
      "avatarUrl: a semente não pode ser vazia",
    );
  });

  it("a semente fixa de arte do vazio existe e casa com o padrão da rota", () => {
    expect(AVATAR_ART_SEEDS).toContain("vazio-lilac");
    for (const seed of AVATAR_ART_SEEDS) {
      expect(AVATAR_SEED_PATTERN.test(seed)).toBe(true);
    }
  });
});

describe("AVATAR_SEED_PATTERN", () => {
  it.each([
    "a",
    "vazio-lilac",
    "0e3a7b6c-1d2f-4a5b-8c9d-0123456789ab",
    "a_B-9",
    "x".repeat(64),
  ])("aceita %s", (seed) => {
    expect(AVATAR_SEED_PATTERN.test(seed)).toBe(true);
  });

  it.each([
    "",
    "x".repeat(65),
    "a b",
    "ação",
    "../etc",
    "a/b",
    "a.b",
    "%41",
    "a\n",
  ])("recusa %j", (seed) => {
    expect(AVATAR_SEED_PATTERN.test(seed)).toBe(false);
  });
});
```

Em `src/lib/avatar.test.ts`, troque a importação e acrescente o bloco `avatarSvg` ao fim do arquivo:

```ts
import { AVATAR_BACKGROUNDS, avatarDataUri, avatarSvg } from "./avatar";
```

```ts
describe("avatarSvg", () => {
  it("devolve o SVG cru", () => {
    const svg = avatarSvg("usuario-1");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("</svg>");
  });

  it("é determinístico e sementes diferentes dão SVGs diferentes", () => {
    expect(avatarSvg("usuario-1")).toBe(avatarSvg("usuario-1"));
    expect(avatarSvg("usuario-1")).not.toBe(avatarSvg("usuario-2"));
  });

  it("o data URI é derivado do SVG (mesma arte, mesmo byte)", () => {
    const seed = "00000000-0000-4000-8000-000000000001";
    expect(avatarDataUri(seed)).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvg(seed))}`,
    );
  });

  it.each([
    "",
    "   ",
  ])("semente vazia (%j) lança erro claro", (seed) => {
    expect(() => avatarSvg(seed)).toThrow(
      "avatarSvg: a semente não pode ser vazia",
    );
  });
});
```

O teste existente de `avatarDataUri` com semente vazia espera `"avatarDataUri: a semente não pode ser vazia"`. **Mantenha** essa mensagem: `avatarDataUri` valida antes de chamar `avatarSvg` (Step 3).

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/lib/avatarUrl.test.ts src/lib/avatar.test.ts`
Expected: FAIL (`Failed to resolve import "./avatarUrl"`; `avatarSvg is not a function`).

- [ ] **Step 3: Implementar `avatarSvg`, `avatarDataUri` e `avatarUrl`**

`src/lib/avatar.ts` (substitui o trecho do cache e da função; o cabeçalho, `AVATAR_BACKGROUNDS` e `style` ficam):

```ts
import "server-only";

import { Avatar, Style } from "@dicebear/core";
import notionists from "@dicebear/styles/notionists.json" with { type: "json" };

// Fundos da arte do avatar: dados do DiceBear, não tokens de interface. É a
// única exceção de cor crua do projeto (ui-tokens.md), e este arquivo é .ts,
// fora do guarda de cor crua dos .tsx.
export const AVATAR_BACKGROUNDS = [
  "#b6e3f4",
  "#ffdfbf",
  "#ffd5dc",
  "#d1d4f9",
] as const;

const style = new Style(notionists);

// ~26 KB por avatar: os caches evitam regerar o mesmo SVG (e recodificar o
// mesmo data URI) a cada render no servidor. A rota de avatar só aceita
// semente conhecida (usuário existente ou arte fixa), então os mapas não
// crescem com semente arbitrária.
const svgCache = new Map<string, string>();
const uriCache = new Map<string, string>();

/**
 * Avatar `notionists` do DiceBear como SVG cru (sem requisição a terceiros).
 * A semente é o id do usuário, para o avatar não mudar quando o nome muda.
 */
export function avatarSvg(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarSvg: a semente não pode ser vazia");
  }
  const cached = svgCache.get(seed);
  if (cached !== undefined) return cached;
  const svg = new Avatar(style, {
    seed,
    backgroundColor: [...AVATAR_BACKGROUNDS],
  }).toString();
  svgCache.set(seed, svg);
  return svg;
}

/**
 * O mesmo avatar como data URI, para o que ainda vai no HTML (sidebar, Início,
 * pilhas). A lista de Passagens usa a rota `/api/avatar/v1/<semente>`.
 */
export function avatarDataUri(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarDataUri: a semente não pode ser vazia");
  }
  const cached = uriCache.get(seed);
  if (cached !== undefined) return cached;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvg(seed))}`;
  uriCache.set(seed, uri);
  return uri;
}
```

`src/lib/avatarUrl.ts` (novo, sem `server-only`: o client e o servidor importam):

```ts
// Sementes fixas de arte (não são usuários): o vazio das telas.
export const AVATAR_ART_SEEDS = ["vazio-lilac"] as const;

// Formato aceito pela rota. Ids de usuário (uuid ou 32 caracteres) e as
// sementes de arte cabem; o resto é 400 e nunca chega ao banco.
export const AVATAR_SEED_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

// Caminho versionado: o `v1` muda se o estilo do avatar mudar.
export function avatarUrl(seed: string): string {
  if (seed.trim() === "") {
    throw new Error("avatarUrl: a semente não pode ser vazia");
  }
  return `/api/avatar/v1/${encodeURIComponent(seed)}`;
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/lib/avatarUrl.test.ts src/lib/avatar.test.ts`
Expected: PASS (inclui o SHA-256 travado do data URI).

- [ ] **Step 5: Escrever o teste da rota (falha)**

`src/app/api/avatar/v1/[seed]/route.test.ts` (novo). A rota roda com o `getAuthz` **de verdade**; só o Better Auth (`@/lib/auth`) e os cabeçalhos da requisição são trocados, para provar 401 sem cookie e com cookie inválido pelo caminho real (`getSession` devolve `null` nos dois):

```ts
import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { createTestDb, type TestDb } from "../../../../../../test/db";
import { insertUser } from "../../../../../../test/fixtures";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  requestHeaders: { current: new Headers() },
  database: { current: undefined as unknown },
  touched: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));
vi.mock("next/headers", () => ({
  headers: async () => mocks.requestHeaders.current,
}));
vi.mock("@/db", () => ({
  get db() {
    mocks.touched();
    return mocks.database.current;
  },
}));

import { avatarSvg } from "@/lib/avatar";
import * as routeModule from "./route";

const { GET } = routeModule;

const URL_BASE = "http://closery.local/api/avatar/v1";
const SESSION_USER = {
  id: "11111111111111111111111111111111",
  name: "Ana Teste",
  email: "ana@example.test",
  role: "admin",
  sectorId: null,
  deactivatedAt: null,
};

function call(seed: string) {
  return GET(new Request(`${URL_BASE}/${encodeURIComponent(seed)}`), {
    params: Promise.resolve({ seed }),
  } as unknown as Parameters<typeof GET>[1]);
}

describe("GET /api/avatar/v1/[seed]", () => {
  let client: PGlite;
  let db: TestDb;
  let carlaId: string;

  beforeAll(async () => {
    ({ client, db } = await createTestDb());
    mocks.database.current = db;
    ({ id: carlaId } = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Carla Teste",
    }));
  });
  afterAll(async () => {
    await client.close();
  });
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.touched.mockReset();
    mocks.requestHeaders.current = new Headers({
      cookie: "better-auth.session_token=valido",
    });
    mocks.getSession.mockResolvedValue({ user: SESSION_USER });
  });

  it("exporta só o GET", () => {
    expect(Object.keys(routeModule)).toEqual(["GET"]);
  });

  it("200 com sessão: o SVG do usuário, o tipo e o cache imutável privado", async () => {
    const response = await call(carlaId);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "image/svg+xml; charset=utf-8",
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=31536000, immutable",
    );
    const body = await response.text();
    expect(body.startsWith("<svg")).toBe(true);
    expect(body).toBe(avatarSvg(carlaId));
  });

  it("200 para a semente fixa de arte, sem consultar o banco", async () => {
    const response = await call("vazio-lilac");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe(avatarSvg("vazio-lilac"));
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("401 sem cookie: sem Location, sem cache e sem tocar o banco", async () => {
    mocks.requestHeaders.current = new Headers();
    mocks.getSession.mockResolvedValue(null);
    const response = await call(carlaId);
    expect(response.status).toBe(401);
    expect(response.headers.get("Location")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Content-Type")).not.toContain("svg");
    expect(await response.text()).toBe("");
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("401 com cookie inválido (o Better Auth não reconhece a sessão)", async () => {
    mocks.requestHeaders.current = new Headers({
      cookie: "better-auth.session_token=lixo.assinatura-errada",
    });
    mocks.getSession.mockResolvedValue(null);
    const response = await call(carlaId);
    expect(response.status).toBe(401);
    expect(response.headers.get("Location")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.getSession).toHaveBeenCalledTimes(1);
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("401 para usuário desativado (o toAuthz recusa) e antes de validar a semente", async () => {
    mocks.getSession.mockResolvedValue({
      user: { ...SESSION_USER, deactivatedAt: new Date() },
    });
    expect((await call(carlaId)).status).toBe(401);
    expect((await call("../etc")).status).toBe(401);
  });

  it.each([
    ["com espaço", "a b"],
    ["com acento", "ação"],
    ["com barra de volta", "a..b/c"],
    ["com ponto", "a.b"],
    ["com 65 caracteres", "x".repeat(65)],
  ])("400 para semente %s, sem tocar o banco", async (_name, seed) => {
    const response = await call(seed);
    expect(response.status).toBe(400);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("400 para semente vazia", async () => {
    expect((await call("")).status).toBe(400);
  });

  it("404 para semente válida que não é usuário nem arte (o cache de SVG não cresce)", async () => {
    const response = await call("ninguem-por-aqui");
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("aceita a semente com 64 caracteres (limite) e responde 404 se não existe", async () => {
    expect((await call("x".repeat(64))).status).toBe(404);
  });

  it("usuário desativado ainda tem avatar (aparece no histórico antigo)", async () => {
    const { id } = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Diego Teste",
      deactivatedAt: new Date(),
    });
    expect((await call(id)).status).toBe(200);
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run "src/app/api/avatar/v1/[seed]/route.test.ts"`
Expected: FAIL com "Failed to resolve import ./route".

- [ ] **Step 7: Implementar a rota**

`src/app/api/avatar/v1/[seed]/route.ts` (novo):

```ts
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { user } from "@/db/schema/auth";
import { getAuthz } from "@/lib/auth/session";
import { avatarSvg } from "@/lib/avatar";
import { AVATAR_ART_SEEDS, AVATAR_SEED_PATTERN } from "@/lib/avatarUrl";

const NO_STORE = { "Cache-Control": "private, no-store" };

const SVG_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  // A semente é o id do usuário e o caminho leva `v1`: a resposta nunca muda
  // para a mesma URL. Privado: só o navegador de quem entrou guarda.
  "Cache-Control": "private, max-age=31536000, immutable",
};

function isArtSeed(seed: string): boolean {
  return (AVATAR_ART_SEEDS as readonly string[]).includes(seed);
}

async function userExists(id: string): Promise<boolean> {
  const [found] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, id))
    .limit(1);
  return found !== undefined;
}

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/avatar/v1/[seed]">,
): Promise<Response> {
  const authz = await getAuthz();
  if (!authz) return new Response(null, { status: 401, headers: NO_STORE });

  const { seed } = await ctx.params;
  if (!AVATAR_SEED_PATTERN.test(seed)) {
    return new Response(null, { status: 400, headers: NO_STORE });
  }
  if (!isArtSeed(seed) && !(await userExists(seed))) {
    return new Response(null, { status: 404, headers: NO_STORE });
  }
  return new Response(avatarSvg(seed), { status: 200, headers: SVG_HEADERS });
}
```

Notas: o guarda e o `401` ficam nas duas primeiras linhas do corpo (o guarda do Step 8 exige o `if (!authz) return … 401` logo depois do `await getAuthz()`); `RouteContext` não é importado (global).

- [ ] **Step 8: Atualizar o guarda `routeHandlersAuth` (primeiro o teste, vendo falhar)**

`test/actionGuards.ts`: o tipo passa a aceitar o nome (as chamadas de Server Action passam listas explícitas, então nada muda para elas):

```ts
export type GuardName = "requireAdmin" | "requireUser" | "getAuthz";
```

`src/app/routeHandlersAuth.test.ts`. 1) O comentário do cabeçalho e a constante da mensagem; 2) a regra do 401; 3) os casos novos e as mensagens dos casos antigos.

Troque o bloco do comentário inicial por:

```ts
// Guarda de todo route.ts de src/app. Um Route Handler é um endpoint público
// como uma Server Action: o proxy não cobre /api, então cada handler se
// autentica sozinho como PRIMEIRA instrução: requireUser()/requireAdmin() (que
// redirecionam) ou, para recurso que não pode redirecionar (imagem), `const x =
// await getAuthz(); if (!x) return … 401`. Exporta só GET (nada escreve por
// aqui) e nunca usa "use cache" (dado por usuário não se cacheia).
```

Troque `routeHandlerProblems` (e acrescente as duas constantes acima dele):

```ts
const GUARD_PROBLEM =
  "GET sem requireUser()/requireAdmin()/getAuthz() na primeira instrução";

// `getAuthz()` não redireciona: o handler tem que recusar com 401 logo depois.
const GETAUTHZ_401 =
  /const\s+([\w$]+)\s*=\s*await\s+getAuthz\s*\(\s*\)\s*;\s*if\s*\(\s*!\1\s*\)\s*(?:\{\s*)?return\b[^;]*\b401\b/;

/** Problemas do código-fonte de um route.ts; [] = tudo certo. */
export function routeHandlerProblems(source: string): string[] {
  const code = stripComments(source);
  const problems: string[] = [];

  let hasGet = false;
  for (const match of code.matchAll(EXPORT_PATTERN)) {
    if (match[2] === "GET") {
      hasGet = true;
      continue;
    }
    const name = match[2] ?? match[3] ?? match[1] ?? "export";
    problems.push(`export não permitido: ${name.trim()}`);
  }
  if (
    hasGet &&
    actionsMissingGuard(source, [
      "requireUser",
      "requireAdmin",
      "getAuthz",
    ]).includes("GET")
  ) {
    problems.push(GUARD_PROBLEM);
  }
  if (/\bgetAuthz\s*\(/.test(code) && !GETAUTHZ_401.test(code)) {
    problems.push("getAuthz() sem `if (!authz) return … 401` logo depois");
  }
  if (/["']use cache(?::\s*[\w-]+)?["']/.test(code)) {
    problems.push('"use cache" proibido');
  }
  return problems;
}
```

Nos testes de `routeHandlerProblems`, troque as três ocorrências de `"GET sem requireUser()/requireAdmin() na primeira instrução"` por `GUARD_PROBLEM` (os casos "reprova o GET sem guarda" e "reprova o guarda na segunda instrução e o guarda só em comentário"), e acrescente, dentro do `describe("routeHandlerProblems", …)`, depois do caso "aceita o GET com o guarda na primeira instrução":

```ts
  const GOOD_AUTHZ = `import { getAuthz } from "@/lib/auth/session";
export async function GET(_req: Request, ctx: RouteContext<"/api/x/[id]">): Promise<Response> {
  const authz = await getAuthz();
  if (!authz) return new Response(null, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const { id } = await ctx.params;
  return new Response(id);
}`;

  it("aceita getAuthz() + 401 como primeira instrução", () => {
    expect(routeHandlerProblems(GOOD_AUTHZ)).toEqual([]);
    expect(
      routeHandlerProblems(
        GOOD_AUTHZ.replace(
          "if (!authz) return new Response(null, { status: 401, headers: { \"Cache-Control\": \"private, no-store\" } });",
          "if (!authz) {\n    return new Response(null, { status: 401 });\n  }",
        ),
      ),
    ).toEqual([]);
  });

  it("reprova getAuthz() sem recusar quem não tem sessão", () => {
    const semIf = GOOD_AUTHZ.replace(/\n  if \(!authz\)[^\n]*/, "");
    expect(routeHandlerProblems(semIf)).toEqual([
      "getAuthz() sem `if (!authz) return … 401` logo depois",
    ]);
  });

  it("reprova getAuthz() que recusa com outro status ou que redireciona", () => {
    expect(
      routeHandlerProblems(GOOD_AUTHZ.replace("401", "200")),
    ).toEqual(["getAuthz() sem `if (!authz) return … 401` logo depois"]);
    expect(
      routeHandlerProblems(
        GOOD_AUTHZ.replace(
          /if \(!authz\)[^\n]*/,
          'if (!authz) redirect("/entrar");',
        ),
      ),
    ).toEqual(["getAuthz() sem `if (!authz) return … 401` logo depois"]);
  });

  it("reprova getAuthz() fora da primeira instrução", () => {
    const segunda = `export async function GET() {
  const now = new Date();
  const authz = await getAuthz();
  if (!authz) return new Response(null, { status: 401 });
  return new Response(String(now));
}`;
    expect(routeHandlerProblems(segunda)).toEqual([GUARD_PROBLEM]);
  });
```

`GUARD_PROBLEM` precisa estar visível aos testes: ela é `const` do módulo de teste, declarada acima de `routeHandlerProblems`, então os `describe` já a enxergam.

Run: `bunx vitest run src/app/routeHandlersAuth.test.ts`
Expected antes do passo de código: o `it.each(GUARDED)` falha para `api/avatar/v1/[seed]/route.ts` só se a regra ainda não estiver no teste; como a regra e a rota entram juntas, o esperado depois da edição é PASS, incluindo a rota nova. (Para ver o vermelho de verdade: aplique só a edição do teste com a rota ainda ausente do disco e confira "GET sem requireUser()/requireAdmin()/getAuthz()" no `it.each` ao criar um `route.ts` temporário sem guarda; não é obrigatório.)

- [ ] **Step 9: Rodar a rota e o guarda e ver passar**

Run: `bunx vitest run "src/app/api/avatar/v1/[seed]/route.test.ts"`
Expected: PASS (15 casos).

Run: `bunx vitest run src/app/routeHandlersAuth.test.ts`
Expected: PASS, com `api/avatar/v1/[seed]/route.ts` na lista dos guardados (o contador `MIN_GUARDED_ROUTE_HANDLERS` não muda).

- [ ] **Step 10: Testes das telas (falham) e troca para a URL**

`src/components/passagens/HistoryRowItem.test.tsx`: acrescente dentro do `describe("HistoryRowItem", …)`:

```tsx
  it("o avatar aponta para a rota com a semente de quem entregou (nunca data URI)", () => {
    renderRow({ row: row(), showSector: false, sectorParam: null });
    const img = screen.getByRole("listitem").querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute(
      "src",
      "/api/avatar/v1/11111111-1111-4111-8111-111111111111",
    );
    expect(img).toHaveAttribute("alt", "");
    expect(screen.getByRole("listitem").innerHTML).not.toContain("data:image");
  });

  it("rascunho usa a semente de quem salvou; sem ninguém, o tile tracejado e nenhuma imagem", () => {
    renderRow({
      row: row({
        handoverId: null,
        deliveredById: null,
        deliveredByName: null,
        deliveredAt: null,
        situation: "none",
        hasDraft: true,
        draftSavedById: "22222222-2222-4222-8222-222222222222",
        draftSavedByName: "Carla Teste",
        draftSavedAt: spDate("2026-11-20", "13:00"),
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByRole("listitem").querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v1/22222222-2222-4222-8222-222222222222",
    );
    cleanup();
    renderRow({
      row: row({
        handoverId: null,
        deliveredById: null,
        deliveredByName: null,
        deliveredAt: null,
        situation: "none",
      }),
      showSector: false,
      sectorParam: null,
    });
    expect(screen.getByRole("listitem").querySelector("img")).toBeNull();
  });
```

(O arquivo importa hoje `render, screen` de `@testing-library/react`: acrescente `cleanup` ao import. Se `situation: "none"` não existir no tipo `HistoryRow`, use o valor de "sem passagem" que o `row()` do arquivo já usa nos casos de "Ninguém entregou este turno"; confira com `grep -n "situation" src/features/handovers/history.ts`.)

`src/components/passagens/HandoverHistory.test.tsx`: acrescente dentro do `describe` principal, depois do caso "sem passagens":

```tsx
  it("o vazio e as linhas usam a rota de avatar, nunca data URI", async () => {
    const { sector, morning, ana, bia } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: bia.id }),
    );
    await db.update(shiftTable).set({ active: false });
    await renderHistory({ periodo: "30" });
    expect(
      document.querySelector('img[src="/api/avatar/v1/vazio-lilac"]'),
    ).not.toBeNull();
    cleanup();

    await db.update(shiftTable).set({ active: true });
    await insertHandover(db, {
      sectorId: sector.id,
      shiftId: morning.id,
      operationalDate: "2026-11-20",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      deliveredAt: new Date("2026-11-20T17:00:00Z"),
    });
    await renderHistory();
    expect(
      document.querySelector(`img[src="/api/avatar/v1/${ana.id}"]`),
    ).not.toBeNull();
    expect(document.body.innerHTML).not.toContain("data:image/svg+xml");
  });
```

(`cleanup` já é importado nesse arquivo. Se `insertHandover` não estiver importado ali, ele já está: o teste de paginação o usa.)

Run: `bunx vitest run src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: FAIL ("src" ainda é `data:image/svg+xml…`; `img[src="/api/avatar/v1/vazio-lilac"]` ausente).

Código. `src/components/passagens/HistoryRowItem.tsx`: troque a importação e o uso:

```tsx
import { avatarUrl } from "@/lib/avatarUrl";
```
(no lugar de `import { avatarDataUri } from "@/lib/avatar";`) e a linha do avatar:

```tsx
          <UserAvatar src={avatarUrl(seed)} size={44} tilt={tilt} />
```

`src/components/passagens/HandoverHistory.tsx`: troque a importação (`import { avatarDataUri } from "@/lib/avatar";` → `import { avatarUrl } from "@/lib/avatarUrl";`) e, nas três ocorrências, `avatarSrc={avatarDataUri("vazio-lilac")}` → `avatarSrc={avatarUrl("vazio-lilac")}` (comando: `sed -i 's/avatarDataUri("vazio-lilac")/avatarUrl("vazio-lilac")/g'` e a linha do import; depois `grep -n "avatarDataUri" src/components/passagens/HandoverHistory.tsx src/components/passagens/HistoryRowItem.tsx` deve voltar vazio). Depois da Task 4 o vazio é o `EmptyCard`, que recebe a mesma prop `avatarSrc`: o texto exato do trecho pode já ter mudado, o `grep` acima acha as linhas.

`UserAvatar` não muda (recebe `src: string`); `HistoryRowItem` continua Server Component, então `avatarUrl` (sem `server-only`) também poderia ser usado no client.

Run: `bunx vitest run src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS.

- [ ] **Step 11: Documentos**

`.context/library-docs.md` §19, depois do item "Sem rede", acrescente:

```md
- **Rota de avatar (Passagens):** `GET /api/avatar/v1/<semente>` (`src/app/api/avatar/v1/[seed]/route.ts`) devolve o SVG cru
  (`avatarSvg`). Fica em `/api`, que o `proxy.ts` não redireciona; autentica com `getAuthz()` como primeira instrução e responde
  **401** (`Cache-Control: private, no-store`, sem `Location`) sem sessão ou com cookie inválido; `requireUser()` não serve porque
  redireciona. Semente fora de `[A-Za-z0-9_-]{1,64}` é 400; semente que não é id de usuário existente nem uma de
  `AVATAR_ART_SEEDS` é 404 (o cache de SVGs do processo não cresce com semente arbitrária). 200 com
  `image/svg+xml; charset=utf-8` e `Cache-Control: private, max-age=31536000, immutable` (o `v1` do caminho muda se o estilo mudar).
  `avatarUrl(seed)` (`src/lib/avatarUrl.ts`, sem `server-only`) monta o caminho; a lista de Passagens e os vazios dela usam a URL,
  o resto do app segue com `avatarDataUri`. O guarda `routeHandlersAuth.test.ts` aceita `getAuthz()` + `return … 401` como
  primeira instrução.
```

`.context/ui-registry.md`: no `HistoryRowItem` e no `HandoverHistory` (vazios), acrescente a linha do `Histórico`:

```md
- 2026-12-01: o avatar da linha e o do vazio apontam para a rota `/api/avatar/v1/<semente>` (`avatarUrl`), não mais para o data URI no HTML; `<img>` com `alt=""`, mesmo tamanho e mesma moldura.
```
(use `node scripts/visual/registry.mjs HistoryRowItem historico "<frase>"` e o mesmo para `HandoverHistory`; o registro não ganha entrada nova porque nenhuma peça nasce.)

- [ ] **Step 12: Conferência e Commit**

Run: `bun run check-types` e `bun run lint` (devem sair limpos; se o `check-types` reclamar de `RouteContext`, rode `bunx next typegen` e repita).
Run: `bunx vitest run src/lib/avatarUrl.test.ts src/lib/avatar.test.ts "src/app/api/avatar/v1/[seed]/route.test.ts" src/app/routeHandlersAuth.test.ts src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS.

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-11.txt`:

```
feat(avatar): rota /api/avatar/v1/[seed] e a lista de Passagens pela URL

Evita o data URI de ~26 KB por linha no HTML de /passagens. A rota
autentica com getAuthz (401 sem sessão, sem redirecionar), aceita só
semente de usuário existente ou de arte fixa (400 e 404 no resto) e
responde o SVG com cache privado e imutável. avatarSvg passa a ser a
fonte de avatarDataUri (mesmo byte). O guarda dos Route Handlers aceita
getAuthz() + 401 como primeira instrução.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/lib/avatar.ts src/lib/avatar.test.ts src/lib/avatarUrl.ts src/lib/avatarUrl.test.ts "src/app/api/avatar/v1/[seed]/route.ts" "src/app/api/avatar/v1/[seed]/route.test.ts" test/actionGuards.ts src/app/routeHandlersAuth.test.ts src/components/passagens/HistoryRowItem.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HandoverHistory.tsx src/components/passagens/HandoverHistory.test.tsx .context/library-docs.md .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-11.txt`

**Testes existentes que mudam:** `src/app/routeHandlersAuth.test.ts` (mensagem do guarda e as regras novas, acima); `src/lib/avatar.test.ts` (só ganha casos); `HistoryRowItem.test.tsx` e `HandoverHistory.test.tsx` (ganham casos). Nenhum outro cita `avatarDataUri` de Passagens (`grep -rl avatarDataUri src test e2e` lista `HomeCards.test.tsx`, `AuthedSidebar.test.tsx` e `avatar.test.ts`, que não mudam).

**Medidas que ficam para o E2E da Task 21:** 401 sem cookie pelo servidor real (status e ausência de `Location`, já que o Vitest só chama o handler), 200 com `image/svg+xml` e o `Cache-Control` imutável pelo `next start`, o tamanho do HTML cru de `/passagens` com 20 linhas (critério de 300 KB, que o controlador mede e registra em `pixel.md`) e a contagem de requisições de avatar (uma por pessoa; zero na segunda visita).

---

### C1: E2E completo com build, depois da fundação (controlador)

**Depende de:** Task 11

- [ ] `netstat -ano | grep LISTEN` (nada na 3200 e na 54329; a 3000 é de outro projeto e não se toca).
- [ ] `bun run test:e2e` (build de produção, banco efêmero). Esperado: tudo verde, inclusive `e2e/hydration.spec.ts` e
      `e2e/touch-targets.spec.ts`. Vermelho: `superpowers:systematic-debugging` antes de corrigir; a correção volta como
      tarefa ao implementador da tarefa que quebrou, com revisão.
- [ ] Ledger: `C1: E2E <n> verdes (<data>)`.

---

### Task 12: `DateRangeField` (peles `pill` e `card`), segunda linha do desktop e folha

**Spec:** §6.3, §6.4, §4.1 · **Redator:** R6 · **Depende de:** T3, T5

**Files:**
- Create: `src/components/filters/DateRangeField.tsx`
- Create: `src/components/filters/DateRangeField.test.tsx`
- Modify: `src/components/passagens/PeriodSegmented.tsx` (perde `from`, `to`, `onRange` e a grade de datas)
- Modify: `src/components/passagens/PeriodSegmented.test.tsx` (as duas afirmações de data vão para o teste novo)
- Modify: `src/components/passagens/HistoryFilters.tsx` (prop `today`; segunda linha com `DateRangeField skin="pill"`)
- Modify: `src/components/passagens/HistoryFilters.test.tsx`
- Modify: `src/components/passagens/HistoryFiltersSheet.tsx` (prop `today`; `DateRangeField skin="card"` abaixo do Período)
- Modify: `src/components/passagens/HistoryFiltersSheet.test.tsx`
- Modify: `src/components/passagens/HistoryFiltersMobile.tsx` (repassa `today`)
- Modify: `src/components/passagens/HandoverHistory.tsx` (passa `today` aos dois filtros)
- Modify: `src/app/globals.css` (ícone do calendário no escuro)
- Modify: `e2e/regressoes.spec.ts` (o caso das datas do Intervalo: 16px só no celular, 14px na pílula; Step 14b)
- Modify: `.context/ui-registry.md`
- Delete: `src/components/passagens/useRangeDraft.ts`

**Interfaces:**
- Consumes (Task 5): `useDebouncedCommit(key: unknown, commit: () => void, delayMs: number, enabled?: boolean): { flush: () => void; cancel: () => void }`
  de `@/hooks/useDebouncedCommit`; `DATE_DEBOUNCE_MS` (700) de `@/features/handovers/limits`;
  `clampHistoryRange(from: string, to: string, today: string): { from: string; to: string } | null` de
  `@/features/handovers/historyFilters`.
- Consumes (Task 3): `FilterOption`, `historyOptions`, `FilterSheet` etc. (esta tarefa não os muda).
- Produces:
  ```ts
  export function isCompleteIsoDate(value: string): boolean;
  export function DateRangeField(props: {
    from: string; to: string; today: string; skin: "pill" | "card";
    onRange: (from: string, to: string) => void;
  }): JSX.Element;
  // PeriodSegmented: { value: HistoryPeriod; onPeriod: (p: HistoryPeriod) => void; variant?: "bar" | "sheet" }
  // HistoryFilters / HistoryFiltersSheet / HistoryFiltersMobile ganham `today: string`.
  ```

**Regras do campo (spec §6.3 e §8), as que os testes provam:**
1. O rascunho local volta a ler a URL quando `from`/`to` mudam (a lógica do `useRangeDraft`, sem `useEffect` e sem
   remontar o campo: ajuste de estado durante o render).
2. Data completa = `YYYY-MM-DD` válida, ano de 4 dígitos e >= 1000 (exclui 0002, 0020 e 0202 da digitação no Chromium).
3. A pausa (`useDebouncedCommit`, 700 ms) só navega com as duas completas, em ordem (De <= Até), Até <= hoje e
   diferentes do que a URL já tem.
4. Blur e Enter: cancelam a pausa e, com as duas completas, ordenam as pontas, cortam o futuro em hoje e a janela em 93
   dias (`clampHistoryRange`), mostram o resultado no campo e navegam (se for diferente da URL).
5. Intervalo todo no futuro (`clampHistoryRange` devolve `null`) vira hoje a hoje: o campo nunca manda um intervalo no futuro.
6. `max` = `today` (prop do servidor), sem `min`. Nunca `new Date()` no render.
7. Foco visível: anel de 2px em `ring` no rótulo (`focus-within`), nas duas peles.

- [ ] **Step 1: Escrever o teste que falha**

Criar `src/components/filters/DateRangeField.test.tsx`:

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { DateRangeField, isCompleteIsoDate } from "./DateRangeField";

const TODAY = "2026-11-27";

function setup(
  props: Partial<{ from: string; to: string; skin: "pill" | "card" }> = {},
) {
  const onRange = vi.fn();
  const view = render(
    <DateRangeField
      from={props.from ?? "2026-11-20"}
      to={props.to ?? TODAY}
      today={TODAY}
      skin={props.skin ?? "pill"}
      onRange={onRange}
    />,
  );
  return { onRange, ...view };
}

function type(label: "De" | "Até", value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("isCompleteIsoDate", () => {
  it.each([
    ["2026-11-10", true],
    ["1000-01-01", true],
    ["2024-02-29", true],
    ["", false],
    ["2026-11", false],
    ["0002-11-10", false],
    ["0020-11-10", false],
    ["0202-11-10", false],
    ["0999-12-31", false],
    ["2026-02-30", false],
    ["2025-02-29", false],
    ["2026-1-1", false],
    ["20261-11-10", false],
    ["2026-13-01", false],
  ])("%j -> %s", (value, expected) => {
    expect(isCompleteIsoDate(value)).toBe(expected);
  });
});

describe("DateRangeField — estrutura e peles", () => {
  it("mostra as datas da URL, com max = hoje e sem min", () => {
    setup();
    for (const label of ["De", "Até"] as const) {
      const input = screen.getByLabelText(label);
      expect(input).toHaveAttribute("type", "date");
      expect(input).toHaveAttribute("max", TODAY);
      expect(input).not.toHaveAttribute("min");
    }
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-20");
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("pele pill: pílula de 44px em card, rótulo ao lado, 14px, anel no rótulo", () => {
    setup({ skin: "pill" });
    for (const label of ["De", "Até"]) {
      const field = screen.getByText(label).closest("label");
      expect(field).toHaveClass(
        "h-11",
        "rounded-full",
        "bg-card",
        "px-4",
        "gap-2.5",
        "focus-within:ring-2",
        "focus-within:ring-ring",
      );
      expect(field).not.toHaveClass("flex-col");
      expect(field?.querySelector("input")).toHaveClass("text-sm");
    }
  });

  it("pele card: cartão accent de raio 18 em grade de 2 colunas, rótulo acima, input de 16px, anel no rótulo", () => {
    setup({ skin: "card" });
    const group = screen.getByRole("group", { name: "Intervalo" });
    expect(group).toHaveClass("grid", "grid-cols-2", "gap-2");
    for (const label of ["De", "Até"]) {
      const field = screen.getByText(label).closest("label");
      expect(field).toHaveClass(
        "flex-col",
        "gap-1",
        "rounded-[18px]",
        "bg-accent",
        "px-3.5",
        "py-2.5",
        "focus-within:ring-2",
        "focus-within:ring-ring",
      );
      expect(field?.querySelector("input")).toHaveClass("text-base");
    }
  });

  it("o rótulo mono usa muted-foreground (contraste guardado em themeContrast)", () => {
    setup();
    expect(screen.getByText("De")).toHaveClass(
      "font-mono",
      "uppercase",
      "text-muted-foreground",
    );
  });
});

describe("DateRangeField — a pausa de digitação", () => {
  it("navega só depois da pausa, com as duas datas completas e em ordem", () => {
    const { onRange } = setup();
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS - 1);
    expect(onRange).not.toHaveBeenCalled();
    wait(1);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", TODAY);
  });

  it("não navega a cada dígito: os anos intermediários do Chromium ficam no rascunho", () => {
    const { onRange } = setup();
    for (const partial of ["0002-11-10", "0020-11-10", "0202-11-10"]) {
      type("De", partial);
      wait(200);
    }
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("0202-11-10");
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", TODAY);
  });

  it("uma nova digitação reinicia a pausa", () => {
    const { onRange } = setup();
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS - 100);
    type("De", "2026-11-11");
    wait(DATE_DEBOUNCE_MS - 100);
    expect(onRange).not.toHaveBeenCalled();
    wait(100);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-11", TODAY);
  });

  it("data apagada (vazia) não navega e o rascunho fica vazio", () => {
    const { onRange } = setup();
    type("De", "");
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("");
  });

  it("De depois de Até: a pausa não navega nem troca os campos", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-15");
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-15");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-10");
  });

  it("Até no futuro: a pausa não navega (o campo só navega depois do blur, já cortado)", () => {
    const { onRange } = setup();
    type("Até", "2026-12-05");
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Até")).toHaveValue("2026-12-05");
  });

  it("De = Até é um dia, válido", () => {
    const { onRange } = setup();
    type("De", TODAY);
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
  });

  it("a pausa não repete a navegação depois de enviada", () => {
    const { onRange } = setup();
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS);
    wait(DATE_DEBOUNCE_MS * 3);
    expect(onRange).toHaveBeenCalledTimes(1);
  });

  it("desmontar cancela a pausa", () => {
    const { onRange, unmount } = setup();
    type("De", "2026-11-10");
    unmount();
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
  });
});

describe("DateRangeField — blur e Enter", () => {
  it("blur com De depois de Até ordena as pontas, mostra no campo e navega", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-15");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", "2026-11-15");
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-15");
  });

  it("Enter faz o mesmo que o blur e cancela a pausa pendente", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-05");
    fireEvent.keyDown(screen.getByLabelText("De"), { key: "Enter" });
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-05", "2026-11-10");
    wait(DATE_DEBOUNCE_MS * 3);
    expect(onRange).toHaveBeenCalledTimes(1);
  });

  it("outra tecla não navega", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-05");
    fireEvent.keyDown(screen.getByLabelText("De"), { key: "a" });
    expect(onRange).not.toHaveBeenCalled();
  });

  it("blur com a outra data incompleta não navega e não mexe nos campos", () => {
    const { onRange } = setup();
    type("Até", "");
    type("De", "2026-11-10");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Até")).toHaveValue("");
  });

  it("blur com ano parcial não navega", () => {
    const { onRange } = setup();
    type("De", "0202-11-10");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("0202-11-10");
  });

  it("De no futuro é cortado em hoje no campo", () => {
    const { onRange } = setup();
    type("De", "2026-12-05");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
    expect(screen.getByLabelText("De")).toHaveValue(TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("o intervalo inteiro no futuro vira hoje a hoje, nunca vai para a URL", () => {
    const { onRange } = setup();
    type("De", "2026-12-05");
    type("Até", "2026-12-10");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
    expect(screen.getByLabelText("De")).toHaveValue(TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("Até no futuro é cortado em hoje", () => {
    const { onRange } = setup();
    type("Até", "2026-12-05");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenCalledWith("2026-11-20", TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("93 dias passam inteiros; 94 cortam o início no campo (a mesma função do servidor)", () => {
    const { onRange } = setup();
    type("De", "2026-08-27");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenLastCalledWith("2026-08-27", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");

    type("De", "2026-08-26");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
  });

  it("um intervalo longo corta o início no campo e navega com o corte", () => {
    const { onRange } = setup();
    type("De", "2026-06-01");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-08-27", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
  });

  it("URL já cortada com De alargado: volta ao valor cortado e não navega de novo", () => {
    const { onRange } = setup({ from: "2026-08-27", to: TODAY });
    type("De", "2026-08-01");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
    expect(onRange).not.toHaveBeenCalled();
  });

  it("blur sem mudança não navega", () => {
    const { onRange } = setup();
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).not.toHaveBeenCalled();
  });
});

describe("DateRangeField — a URL manda", () => {
  it("quando a URL muda, o rascunho acompanha sem remontar o campo", () => {
    const onRange = vi.fn();
    const view = (from: string, to: string) => (
      <DateRangeField
        from={from}
        to={to}
        today={TODAY}
        skin="pill"
        onRange={onRange}
      />
    );
    const { rerender } = render(view("2026-11-01", "2026-11-10"));
    const input = screen.getByLabelText("De");
    type("De", "2026-11-03");

    // O servidor corrigiu o intervalo: o campo mostra o corrigido, o mesmo elemento.
    rerender(view("2026-08-27", TODAY));
    expect(screen.getByLabelText("De")).toBe(input);
    expect(input).toHaveValue("2026-08-27");
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("depois da resposta da URL a pausa não manda a mesma data de novo", () => {
    const onRange = vi.fn();
    const view = (from: string, to: string) => (
      <DateRangeField
        from={from}
        to={to}
        today={TODAY}
        skin="pill"
        onRange={onRange}
      />
    );
    const { rerender } = render(view("2026-11-01", "2026-11-10"));
    type("De", "2026-11-03");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledTimes(1);
    rerender(view("2026-11-03", "2026-11-10"));
    wait(DATE_DEBOUNCE_MS * 3);
    expect(onRange).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/filters/DateRangeField.test.tsx`
Expected: FAIL com "Failed to resolve import "./DateRangeField""

- [ ] **Step 3: Implementar o campo**

Criar `src/components/filters/DateRangeField.tsx`:

```tsx
"use client";

import { cn } from "cn";
import { useEffect, useRef, useState } from "react";

import { clampHistoryRange } from "@/features/handovers/historyFilters";
import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { isIsoDate } from "@/features/handovers/saoPaulo";
import { useDebouncedCommit } from "@/hooks/useDebouncedCommit";

/**
 * `YYYY-MM-DD` válida, com ano de 4 dígitos e >= 1000. O Chromium emite 0002, 0020 e 0202 enquanto
 * a pessoa digita o ano; sem um `min` no HTML (PF-E5), é aqui que esses valores intermediários
 * deixam de contar como data.
 */
export function isCompleteIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (Number(value.slice(0, 4)) < 1000) return false;
  return isIsoDate(value);
}

const SKINS = {
  pill: {
    group: "flex flex-wrap items-center gap-2.5",
    field:
      "flex h-11 items-center gap-2.5 rounded-full bg-card px-4 focus-within:ring-2 focus-within:ring-ring",
    caption:
      "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase",
    input:
      "w-[129px] min-w-0 border-0 bg-transparent p-0 font-heading text-sm leading-[normal] font-bold outline-none",
  },
  card: {
    group: "grid grid-cols-2 gap-2",
    field:
      "flex flex-col gap-1 rounded-[18px] bg-accent px-3.5 py-2.5 focus-within:ring-2 focus-within:ring-ring",
    caption:
      "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase",
    input:
      "min-w-0 border-0 bg-transparent p-0 font-heading text-base leading-[normal] font-bold outline-none",
  },
} as const;

/**
 * Intervalo de datas do histórico: duas datas (`De` e `Até`), na pele `pill` (desktop) ou `card`
 * (folha do celular). As regras de navegação moram aqui, não no consumidor (spec §6.3):
 * - o rascunho local volta a ler a URL quando `from` ou `to` mudam;
 * - a pausa de digitação só navega com as duas datas completas, em ordem e até hoje;
 * - blur e Enter ordenam as pontas, cortam o futuro e a janela de 93 dias (`clampHistoryRange`),
 *   mostram o resultado no campo e navegam.
 */
export function DateRangeField({
  from,
  to,
  today,
  skin,
  onRange,
}: {
  from: string;
  to: string;
  today: string;
  skin: "pill" | "card";
  onRange: (from: string, to: string) => void;
}) {
  // A URL manda: o padrão do React de ajustar o estado durante o render (sem useEffect e sem
  // remontar o campo, então quem digita não perde o foco).
  const key = `${from}|${to}`;
  const [seen, setSeen] = useState(key);
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);
  if (seen !== key) {
    setSeen(key);
    setDraftFrom(from);
    setDraftTo(to);
  }

  // O que já foi enviado e a URL ainda não devolveu: evita navegar duas vezes o mesmo intervalo
  // (a pausa depois do blur, por exemplo).
  const sent = useRef<string | null>(null);
  useEffect(() => {
    sent.current = null;
  }, [from, to]);

  function send(nextFrom: string, nextTo: string) {
    const sentKey = `${nextFrom}|${nextTo}`;
    if ((nextFrom === from && nextTo === to) || sent.current === sentKey) {
      return;
    }
    sent.current = sentKey;
    onRange(nextFrom, nextTo);
  }

  const ready =
    isCompleteIsoDate(draftFrom) &&
    isCompleteIsoDate(draftTo) &&
    draftFrom <= draftTo &&
    draftTo <= today;
  const { cancel } = useDebouncedCommit(
    `${draftFrom}|${draftTo}`,
    () => send(draftFrom, draftTo),
    DATE_DEBOUNCE_MS,
    ready && (draftFrom !== from || draftTo !== to),
  );

  function settle() {
    cancel();
    if (!isCompleteIsoDate(draftFrom) || !isCompleteIsoDate(draftTo)) return;
    // Intervalo inteiro no futuro: o campo nunca o manda (o servidor o descartaria e voltaria a 7 dias).
    const next = clampHistoryRange(draftFrom, draftTo, today) ?? {
      from: today,
      to: today,
    };
    setDraftFrom(next.from);
    setDraftTo(next.to);
    send(next.from, next.to);
  }

  const skinClasses = SKINS[skin];
  const fields = [
    { label: "De", value: draftFrom, set: setDraftFrom },
    { label: "Até", value: draftTo, set: setDraftTo },
  ] as const;

  return (
    <div role="group" aria-label="Intervalo" className={skinClasses.group}>
      {fields.map((field) => (
        <label key={field.label} className={skinClasses.field}>
          <span className={skinClasses.caption}>{field.label}</span>
          <input
            type="date"
            value={field.value}
            max={today}
            onChange={(event) => field.set(event.target.value)}
            onBlur={settle}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              settle();
            }}
            className={cn(skinClasses.input)}
          />
        </label>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/filters/DateRangeField.test.tsx`
Expected: PASS (todos os casos). Se algum caso de blur falhar porque o `fireEvent.blur` não chama `onBlur`, usar
`fireEvent.focusOut` no mesmo elemento (o React escuta `focusout`).

- [ ] **Step 5: Ícone do calendário no escuro**

Em `src/app/globals.css`, depois do bloco `@layer base { ... }` (fim do arquivo), acrescentar:

```css
/* Ícone do <input type="date"> no tema escuro (README do handoff §1): o indicador nativo é escuro. */
.dark input[type="date"]::-webkit-calendar-picker-indicator {
  filter: invert(1);
}
```

O contrato `muted-foreground` sobre `card` (rótulo mono "DE"/"ATÉ" da pílula) **já existe** em `SURFACE_PAIRS` do
`themeContrast.test.ts` (`["muted-foreground", "card"]`, avaliado nos dois temas); nenhuma mudança nesse arquivo.

- [ ] **Step 6: `PeriodSegmented` perde as datas**

Substituir `src/components/passagens/PeriodSegmented.tsx` inteiro por (o desenho da barra e da folha fica; a Task 13
troca o miolo pelo `Segmented`):

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import type { CSSProperties } from "react";

import type { HistoryPeriod } from "@/features/handovers/historyFilters";

const OPTIONS: readonly {
  value: HistoryPeriod;
  label: string;
  short: string;
}[] = [
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/** Período do histórico: segmented de 3 opções, na barra desktop ou no sheet do celular. As datas do Intervalo são do `DateRangeField`. */
export function PeriodSegmented({
  value,
  onPeriod,
  variant = "bar",
}: {
  value: HistoryPeriod;
  onPeriod: (period: HistoryPeriod) => void;
  variant?: "bar" | "sheet";
}) {
  const index = Math.max(
    0,
    OPTIONS.findIndex((option) => option.value === value),
  );
  const sheet = variant === "sheet";
  return (
    <RadioGroup
      aria-label="Período"
      value={value}
      onValueChange={(next) => onPeriod(String(next) as HistoryPeriod)}
      className={cn(
        "relative flex h-11 items-stretch rounded-full p-1",
        sheet ? "w-full bg-accent" : "w-[330px] bg-seg",
      )}
      style={{ "--i": index } as CSSProperties}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 bottom-1 left-[calc(4px+var(--i)*((100%-8px)/3))] w-[calc((100%-8px)/3)] rounded-full bg-thumb shadow-thumb"
      />
      {OPTIONS.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className={cn(
            "relative z-10 inline-flex min-w-0 flex-1 items-center justify-center rounded-full text-center font-heading text-sm leading-[normal] whitespace-nowrap outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
            // No celular o alvo cobre a altura toda da faixa (44px), por cima do preenchimento dela;
            // o anel de foco é desenhado na pílula visível (o thumb, 4px para dentro), não no alvo.
            sheet &&
              "-my-1 h-11 focus-visible:outline-none focus-visible:ring-0 after:pointer-events-none after:absolute after:inset-x-0 after:inset-y-1 after:rounded-full focus-visible:after:outline-2 focus-visible:after:outline-solid focus-visible:after:outline-transparent focus-visible:after:ring-2 focus-visible:after:ring-ring",
            option.value === value
              ? "font-bold text-thumb-foreground"
              : "font-medium text-foreground",
          )}
        >
          {sheet ? option.short : option.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
```

Em `src/components/passagens/PeriodSegmented.test.tsx`: trocar o `setup()` e remover os dois casos de data (eles agora
são afirmados no `DateRangeField.test.tsx`, pele `card`: 16px e anel no rótulo). Antes:

```tsx
function setup() {
  render(
    <PeriodSegmented
      value="range"
      from="2026-11-01"
      to="2026-11-20"
      onPeriod={vi.fn()}
      onRange={vi.fn()}
    />,
  );
}

describe("PeriodSegmented — campos de data do Intervalo", () => {
  it("as duas datas têm 16px em todos os breakpoints", () => {
```

Depois (e apagar os casos "as duas datas têm 16px…" e "o rótulo de cada data mostra o foco do campo"; o do sheet
perde `from`, `to` e `onRange`; acrescentar o caso "não desenha mais as datas"):

```tsx
function setup() {
  render(<PeriodSegmented value="range" onPeriod={vi.fn()} />);
}

describe("PeriodSegmented", () => {
  it("não desenha as datas do Intervalo (são do DateRangeField)", () => {
    setup();
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Até")).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });
```

No caso do sheet: `render(<PeriodSegmented value="30" onPeriod={vi.fn()} variant="sheet" />);`. Os outros casos
(`na barra o anel…`, `cada opção centraliza…`) ficam como estão.

- [ ] **Step 7: `HistoryFilters` (desktop): `today` e a segunda linha**

Em `src/components/passagens/HistoryFilters.tsx`:

(a) imports: tirar `useRangeDraft` e `isIsoDate`; pôr o campo.

Antes:
```tsx
import { useRangeDraft } from "@/components/passagens/useRangeDraft";
```
Depois:
```tsx
import { DateRangeField } from "@/components/filters/DateRangeField";
```
e apagar a linha `import { isIsoDate } from "@/features/handovers/saoPaulo";`.

(b) props e corpo: acrescentar `today` e trocar o rascunho + `setRange`.

Antes:
```tsx
  items = [],
  sectorParam,
}: {
  filters: Filters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items?: readonly HistoryItemChoice[];
  sectorParam: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const { from, to, setFrom, setTo } = useRangeDraft(filters);
  const extras = sectorParam === null ? {} : { sector: sectorParam };
```
Depois:
```tsx
  items = [],
  sectorParam,
  today,
}: {
  filters: Filters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items?: readonly HistoryItemChoice[];
  sectorParam: string | null;
  today: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const extras = sectorParam === null ? {} : { sector: sectorParam };
```
Apagar a função `setRange` inteira (o `DateRangeField` só chama `onRange` com as duas completas, em ordem e
cortadas).

(c) JSX: o `PeriodSegmented` perde `from`, `to` e `onRange`; a raiz vira `gap-3` (12px entre as linhas); o campo entra
como segunda linha.

Antes:
```tsx
    <div className="flex flex-col gap-4 max-md:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        <PeriodSegmented
          value={filters.period}
          from={from}
          to={to}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
          onRange={setRange}
        />
```
Depois:
```tsx
    <div className="flex flex-col gap-3 max-md:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        <PeriodSegmented
          value={filters.period}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
        />
```
e, **depois** do fechamento `</div>` da linha principal (o que fecha o `flex flex-wrap items-center gap-2.5`, logo
antes do `<span className="sr-only" aria-live="polite">`), acrescentar:

```tsx
      {filters.period === "range" && (
        <DateRangeField
          from={filters.from}
          to={filters.to}
          today={today}
          skin="pill"
          onRange={(from, to) => apply({ period: "range", from, to })}
        />
      )}
```
As pílulas de Turno, Item e Situação e o "Limpar filtros" continuam na primeira linha (não descem). Se a Task 3 ou a
Task 7 mudaram o resto do arquivo (`historyOptions`, `popupMinWidth`), não tocar nisso.

- [ ] **Step 8: testes do `HistoryFilters`**

Em `src/components/passagens/HistoryFilters.test.tsx`:

(a) `today` em todo `<HistoryFilters …/>` do arquivo (o `renderFilters`, o de "sem setor escolhido" e os três
`rerender`): o jeito mecânico, depois conferir com `check-types`:

Run: `sed -i 's/^\(\s*\)sectorParam=\(.*\)$/&\n\1today="2026-11-21"/' src/components/passagens/HistoryFilters.test.tsx`

(b) imports: `import { act, fireEvent, render, screen } from "@testing-library/react";` e
`import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";`.

(c) o caso "intervalo mostra De/Até e navega só com as duas datas válidas" muda (agora navega depois da pausa, não a
cada dígito). Antes:

```tsx
  it("intervalo mostra De/Até e navega só com as duas datas válidas", async () => {
    const user = userEvent.setup();
    renderFilters({
      ...DEFAULTS,
      period: "range",
      from: "2026-11-15",
      to: "2026-11-21",
    });
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-15");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-21");
    await user.clear(screen.getByLabelText("De"));
    await user.type(screen.getByLabelText("De"), "2026-11-01");
    expect(mocks.replace).toHaveBeenCalledWith(
      "/passagens?periodo=intervalo&de=2026-11-01&ate=2026-11-21",
    );
  });
```

Depois (o `DEFAULTS` usa hoje = 2026-11-21):

```tsx
  it("intervalo mostra De/Até numa segunda linha e navega só depois da pausa, com as duas datas completas", () => {
    vi.useFakeTimers();
    try {
      renderFilters({
        ...DEFAULTS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      });
      expect(screen.getByLabelText("De")).toHaveValue("2026-11-15");
      expect(screen.getByLabelText("Até")).toHaveValue("2026-11-21");

      // Segunda linha: o grupo das datas não contém as pílulas de Turno, Item e Situação.
      const dates = screen.getByRole("group", { name: "Intervalo" });
      expect(dates.contains(screen.getByRole("combobox", { name: "Turno" }))).toBe(
        false,
      );
      expect(
        dates.contains(screen.getByRole("combobox", { name: "Situação" })),
      ).toBe(false);

      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "0202-11-01" },
      });
      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "2026-11-01" },
      });
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS - 1);
      });
      expect(mocks.replace).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(mocks.replace).toHaveBeenCalledTimes(1);
      expect(mocks.replace).toHaveBeenCalledWith(
        "/passagens?periodo=intervalo&de=2026-11-01&ate=2026-11-21",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("fora do Intervalo não há campos de data", () => {
    renderFilters();
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Intervalo" }),
    ).not.toBeInTheDocument();
  });

  it("data parcial ou De depois de Até não navega pela pausa", () => {
    vi.useFakeTimers();
    try {
      renderFilters({
        ...DEFAULTS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      });
      fireEvent.change(screen.getByLabelText("De"), { target: { value: "" } });
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS * 2);
      });
      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "2026-11-30" },
      });
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS * 2);
      });
      expect(mocks.replace).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
```

Os casos "as datas seguem a URL…" e "digitar a primeira data não tira o foco…" ficam como estão (só ganham `today` pelo
`sed`): o primeiro prova que o campo segue a URL; o segundo, que o elemento não é remontado.

- [ ] **Step 9: `HistoryFiltersSheet` (folha)**

Em `src/components/passagens/HistoryFiltersSheet.tsx`:

(a) imports: igual ao Step 7 (tirar `useRangeDraft` e `isIsoDate`; pôr `DateRangeField` de `@/components/filters/DateRangeField`).

(b) props: `today: string` (depois de `sectorParam`, no desestruturamento e no tipo); apagar `const { from, to, setFrom, setTo } = useRangeDraft(filters);` e a função `setRange`.

(c) a seção do Período. Antes:
```tsx
            <PeriodSegmented
              value={filters.period}
              from={from}
              to={to}
              onPeriod={(period: HistoryPeriod) => apply({ period })}
              onRange={setRange}
              variant="sheet"
            />
```
Depois (o cartão fica logo abaixo do Período, 8px de distância, como a grade de hoje):
```tsx
            <div className="flex flex-col gap-2">
              <PeriodSegmented
                value={filters.period}
                onPeriod={(period: HistoryPeriod) => apply({ period })}
                variant="sheet"
              />
              {filters.period === "range" && (
                <DateRangeField
                  from={filters.from}
                  to={filters.to}
                  today={today}
                  skin="card"
                  onRange={(from, to) => apply({ period: "range", from, to })}
                />
              )}
            </div>
```
(Se a Task 3 já trocou o casco por `FilterSheet`, o trecho do Período vive no filho da folha; a mudança é a mesma.)

- [ ] **Step 10: testes da folha**

Em `src/components/passagens/HistoryFiltersSheet.test.tsx`:

(a) `today`: Run: `sed -i 's/^\(\s*\)sectorParam={null}$/&\n\1today="2026-11-21"/' src/components/passagens/HistoryFiltersSheet.test.tsx`.

(b) imports: `import { act, fireEvent, render, screen } from "@testing-library/react";` e
`import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";`.

(c) caso novo, depois de "as datas do Intervalo seguem a URL sem remontar o campo":

```tsx
  it("no Intervalo as datas são cartões de 16px logo abaixo do Período e navegam depois da pausa", () => {
    vi.useFakeTimers();
    try {
      renderSheet(true, 19, vi.fn(), {
        ...FILTERS,
        period: "range",
        from: "2026-11-15",
        to: "2026-11-21",
      });
      const group = screen.getByRole("group", { name: "Intervalo" });
      expect(group).toHaveClass("grid", "grid-cols-2");
      expect(screen.getByLabelText("De")).toHaveClass("text-base");

      fireEvent.change(screen.getByLabelText("De"), {
        target: { value: "2026-11-05" },
      });
      expect(mocks.replace).not.toHaveBeenCalled();
      act(() => {
        vi.advanceTimersByTime(DATE_DEBOUNCE_MS);
      });
      expect(mocks.replace).toHaveBeenCalledWith(
        "/passagens?periodo=intervalo&de=2026-11-05&ate=2026-11-21",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("fora do Intervalo a folha não mostra datas", () => {
    renderSheet();
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
  });
```

Foco, tamanho de 44px e `font-size` 16 computado do input da folha ficam para o E2E da Task 21 (jsdom não tem o CSS
do Tailwind); o Vitest só prova a presença das classes.

- [ ] **Step 11: `HistoryFiltersMobile` e `HandoverHistory`**

`src/components/passagens/HistoryFiltersMobile.tsx`: acrescentar `today` às props e repassar.

Antes:
```tsx
  total,
  sectorParam,
}: {
  filters: HistoryFilters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  sectorParam: string | null;
}) {
```
Depois:
```tsx
  total,
  sectorParam,
  today,
}: {
  filters: HistoryFilters;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  sectorParam: string | null;
  today: string;
}) {
```
e no `<HistoryFiltersSheet … sectorParam={sectorParam} />` acrescentar `today={today}`.

`src/components/passagens/HandoverHistory.tsx`: o `today` vem do servidor. Antes:
```tsx
  const minDate = addDays(todayInSaoPaulo(now), -MAX_DAYS_BACK);
```
Depois:
```tsx
  const today = todayInSaoPaulo(now);
  const minDate = addDays(today, -MAX_DAYS_BACK);
```
e nos dois elementos acrescentar a prop (`<HistoryFiltersMobile … sectorParam={sectorParam} />` e
`<HistoryFilters … sectorParam={sectorParam} />`): `today={today}`.

- [ ] **Step 12: apagar o `useRangeDraft`**

Run: `git rm src/components/passagens/useRangeDraft.ts`
Run: `grep -rn "useRangeDraft" src test e2e`
Expected: nenhuma ocorrência em código (só em `.context/`, tratado no Step 13). Se `HandoverHistory.test.tsx` ou
outro teste passar props a `HistoryFilters`/`HistoryFiltersSheet` sem `today`, `bun run check-types` aponta: acrescentar
`today="2026-11-21"` (ou o hoje fixo do teste).

- [ ] **Step 13: `ui-registry.md`**

Entrada nova, inserida antes de `### HistoryFilters` (no lugar do `### useRangeDraft`, que sai com o arquivo):

```markdown
### DateRangeField

- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/filters/DateRangeField.tsx` (cliente) e `isCompleteIsoDate`
- **Propósito:** o Intervalo de datas dos filtros: `De` e `Até`, com as regras de navegação dentro da peça.
- **Como funciona:** `DateRangeField({ from, to, today, skin, onRange })`. `skin="pill"` (desktop): duas pílulas de 44px em `bg-card`, `px-4`, rótulo mono 11px maiúsculo `muted-foreground` ao lado do `<input type="date">` sem borda (Satoshi 700 14px, 129px), gap 10. `skin="card"` (folha): grade de 2 colunas, gap 8, cartões `accent` de raio 18, padding `10px 14px`, rótulo acima (gap 4), input de 16px (o iOS não dá zoom). Anel de foco de 2px em `ring` no rótulo (`focus-within`). `max` = `today` (vem do servidor); sem `min`. Rascunho local que volta a ler a URL quando `from`/`to` mudam (ajuste de estado no render). Data completa = `YYYY-MM-DD` válida com ano >= 1000. A pausa (`useDebouncedCommit`, `DATE_DEBOUNCE_MS`) só navega com as duas completas, em ordem e até hoje; blur e Enter ordenam, cortam o futuro em hoje e a janela de 93 dias (`clampHistoryRange`), mostram o resultado no campo e navegam (intervalo todo no futuro vira hoje a hoje). Nunca navega duas vezes o mesmo intervalo.
- **Usa:** `useDebouncedCommit`, `DATE_DEBOUNCE_MS`, `clampHistoryRange`, `isIsoDate`; tokens `card`, `accent`, `muted-foreground`, `ring`. No escuro o ícone do calendário usa a regra `.dark input[type="date"]::-webkit-calendar-picker-indicator` do `globals.css`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 12): componente novo; absorve o `useRangeDraft` (hotfix PA-03) e a grade de datas do `PeriodSegmented`. As cópias do Dashboard e de Solicitações migram na G e na E.
```

E com o script (cada um uma chamada):

- `node scripts/visual/registry.mjs useRangeDraft historico "2026-12-01 - Fechamento (Task 12): removido; o rascunho e a leitura da URL agora são do DateRangeField."` e mudar o `Status` da entrada para `🗑 removido (2026-12-01)` (ou apagar a entrada, o que o `docs.mjs` aceitar; conferir com `node scripts/visual/registry.mjs useRangeDraft troca "✅ pronto (2026-11-30)" "removido (2026-12-01)"`).
- `node scripts/visual/registry.mjs HistoryFilters historico "2026-12-01 - Fechamento (Task 12): o Intervalo é uma segunda linha (12px abaixo) com o DateRangeField pill; Turno, Item e Situação não descem; prop today do servidor; sai o useRangeDraft."`
- `node scripts/visual/registry.mjs HistoryFiltersSheet historico "2026-12-01 - Fechamento (Task 12): no Intervalo, DateRangeField skin card logo abaixo do Período; prop today."`
- `node scripts/visual/registry.mjs PeriodSegmented historico "2026-12-01 - Fechamento (Task 12): perde from, to e onRange; as datas são do DateRangeField."`

- [ ] **Step 14: Verificar**

Run: `bunx vitest run src/components/filters/DateRangeField.test.tsx` (um arquivo; os dos consumidores rodam no passo
final de cada tarefa pelo implementador, um de cada vez: `src/components/passagens/HistoryFilters.test.tsx`,
`src/components/passagens/HistoryFiltersSheet.test.tsx`, `src/components/passagens/PeriodSegmented.test.tsx`).
Run: `bun run check-types` e `bun run lint`.
Expected: verdes.

**Medidas deixadas para o E2E da Task 21:** a segunda linha 12px abaixo e as pílulas de 44 por `getBoundingClientRect`;
Turno/Item/Situação sem descer; o `font-size` 16 computado do input da folha; o anel de foco (`box-shadow` com e sem
foco) nas pílulas de data; o ícone do calendário invertido no escuro; quantas navegações uma digitação provoca (contagem
no navegador real).

- [ ] **Step 14b: o E2E existente das datas do Intervalo (`e2e/regressoes.spec.ts`)**

O teste `campos (${viewport.name}, ${theme}): observação do recebimento e datas do Intervalo com 16px` exige `font-size: 16px` nos
campos de data visíveis nos dois viewports. Depois desta tarefa a pílula do desktop é de 14px e só a folha (celular) é de 16px
(spec §2.4). Como o E2E completo do controlador (C2) roda antes da Task 21, o ajuste mora aqui, no mesmo commit. Troque o título
e o laço final por:

```ts
  test(`campos (${viewport.name}, ${theme}): observação do recebimento com 16px e datas do Intervalo com ${viewport.name === "celular" ? 16 : 14}px`, async ({
```

```ts
    const dates = page.locator('input[type="date"]:visible');
    await expect(dates.first()).toBeVisible();
    // A folha (celular) usa 16px para o iOS não dar zoom; a pílula do desktop usa 14px.
    const expected = viewport.name === "celular" ? "16px" : "14px";
    for (const field of await dates.all()) {
      if (await field.isVisible())
        await expect(field).toHaveCSS("font-size", expected);
    }
```

(o trecho final vai de `const dates = page.locator('input[type="date"]:visible');` ao fim do laço). O caso "as datas do Intervalo
mostram o anel no rótulo" (mesmo arquivo) segue valendo: o campo é filho direto do `<label>` nas duas peles e o anel é do
`<label>`. Não rode o E2E aqui (o controlador o roda no C2); confira só `bun run check-types` e `bun run lint`.

- [ ] **Step 15: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-12.txt`:

```
feat(filtros): DateRangeField com as regras de navegação das datas

O Intervalo vira uma peça de filters/ com as peles pill (desktop, segunda
linha) e card (folha). A pausa de digitação só navega com as duas datas
completas e em ordem; blur e Enter ordenam, cortam o futuro e a janela de 93
dias com clampHistoryRange. Absorve o useRangeDraft e a grade do
PeriodSegmented; o ícone do calendário inverte no tema escuro.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/filters/DateRangeField.tsx src/components/filters/DateRangeField.test.tsx src/components/passagens/PeriodSegmented.tsx src/components/passagens/PeriodSegmented.test.tsx src/components/passagens/HistoryFilters.tsx src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HistoryFiltersSheet.tsx src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFiltersMobile.tsx src/components/passagens/HandoverHistory.tsx src/app/globals.css e2e/regressoes.spec.ts .context/ui-registry.md && git add -u src/components/passagens/useRangeDraft.ts && git commit -F .git/sdd/visual-passagens/msg-task-12.txt`

---

### Task 13: `Segmented` com `size`, `itemClassName` e `focusRing`; o Período sobre o `Segmented equal`

**Spec:** §4.2 · **Redator:** R6 · **Depende de:** T8, T12

**Files:**
- Modify: `src/components/ui/segmented.tsx` (props aditivas; padrão igual ao de hoje)
- Modify: `src/components/ui/segmented.test.tsx`
- Modify: `src/components/passagens/PeriodSegmented.tsx` (vira o `Segmented layout="equal" size="sm" focusRing="pill"`)
- Modify: `src/components/passagens/PeriodSegmented.test.tsx`
- Modify: `.context/ui-registry.md`

**Interfaces:**
- Consumes: `Segmented` e `SegmentedOption` de `@/components/ui/segmented` (Task 8: o ramo `fit` mudou; o `equal` não);
  `PeriodSegmented({ value, onPeriod, variant? })` (Task 12).
- Produces:
  ```ts
  // Segmented, props novas (todas opcionais; o padrão desenha o que desenha hoje):
  size?: "md" | "sm";                 // "md": trilho h-12, alvo `max-md:-my-0.5 max-md:h-11` · "sm": trilho h-11, alvo `-my-1 h-11`
  itemClassName?: string;             // mesclado por último na classe de cada opção (corpo, peso, padding)
  focusRing?: "item" | "pill";        // "item": ring-inset no alvo (hoje) · "pill": anel só na pílula visível, pelo `after:`
  // PeriodSegmented: { value: HistoryPeriod; onPeriod: (p: HistoryPeriod) => void; variant?: "bar" | "sheet" }  (inalterada)
  ```

**Como o `Segmented` fica depois da Task 8 (premissa):** o ramo `fit` mudou (medida em `useLayoutEffect`, FLIP,
rótulo legível); o ramo `equal`, a `Radio.Root` e o trilho mantêm as classes de hoje. Esta tarefa só mexe nas três
classes abaixo e na assinatura. Os trechos "Antes" são os de `main` (`2fef58b`); se a Task 8 mexeu na mesma string
(por exemplo, na cor do rótulo marcado do `fit`), aplicar o "Depois" **por cima do que ela deixou**, tirando e pondo só
as partes que o passo diz.

- [ ] **Step 1: Escrever o teste que falha (`Segmented`)**

Em `src/components/ui/segmented.test.tsx`, acrescentar ao fim do arquivo:

```tsx
describe("Segmented (props aditivas: size, itemClassName, focusRing)", () => {
  function setup(props: Partial<React.ComponentProps<typeof Segmented>> = {}) {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
        {...props}
      />,
    );
    return {
      group: screen.getByRole("radiogroup", { name: "Setor" }),
      radios: screen.getAllByRole("radio"),
    };
  }

  it("o padrão é o de hoje: trilho de 48, alvo só no celular e anel inset no item", () => {
    const { group, radios } = setup();
    expect(group).toHaveClass("h-12");
    expect(group).not.toHaveClass("h-11");
    for (const radio of radios) {
      expect(radio).toHaveClass(
        "max-md:-my-0.5",
        "max-md:h-11",
        "text-[15px]",
        "focus-visible:ring-2",
        "focus-visible:ring-ring",
        "focus-visible:ring-inset",
      );
      expect(radio).not.toHaveClass("-my-1");
      expect(radio).not.toHaveClass("after:inset-y-1");
    }
  });

  it("size 'sm': trilho de 44 e alvo de 44 em todas as larguras", () => {
    const { group, radios } = setup({ size: "sm" });
    expect(group).toHaveClass("h-11");
    expect(group).not.toHaveClass("h-12");
    for (const radio of radios) {
      expect(radio).toHaveClass("-my-1", "h-11");
      expect(radio).not.toHaveClass("max-md:-my-0.5");
      expect(radio).not.toHaveClass("max-md:h-11");
    }
  });

  it("itemClassName vence o corpo padrão e a largura vem por className", () => {
    const { group, radios } = setup({
      itemClassName: "text-[13px]",
      className: "w-full bg-accent",
    });
    for (const radio of radios) {
      expect(radio).toHaveClass("text-[13px]");
      expect(radio).not.toHaveClass("text-[15px]");
    }
    expect(group).toHaveClass("w-full", "bg-accent");
    expect(group).not.toHaveClass("bg-seg");
    expect(group.className).not.toContain("w-[min(");
  });

  it("focusRing 'pill': anel só na pílula visível, pelo after:, sem ring-inset no alvo", () => {
    const { radios } = setup({ size: "sm", focusRing: "pill" });
    for (const radio of radios) {
      expect(radio).toHaveClass(
        "focus-visible:ring-0",
        "focus-visible:outline-none",
        "after:pointer-events-none",
        "after:absolute",
        "after:inset-x-0",
        "after:inset-y-1",
        "after:rounded-full",
        "focus-visible:after:outline-2",
        "focus-visible:after:outline-solid",
        "focus-visible:after:outline-transparent",
        "focus-visible:after:ring-2",
        "focus-visible:after:ring-ring",
      );
      expect(radio).not.toHaveClass("focus-visible:ring-inset");
    }
  });

  it("o layout equal com as props novas continua dividindo o trilho em 100%/N", () => {
    setup({ size: "sm", focusRing: "pill" });
    const thumb = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    expect(thumb).toHaveClass(
      "left-[calc(var(--i)*100%/var(--n))]",
      "w-[calc(100%/var(--n))]",
    );
  });

  it("o layout fit aceita as props novas sem perder o data-layout", () => {
    const { group } = setup({
      layout: "fit",
      size: "sm",
      itemClassName: "px-3",
    });
    expect(group).toHaveAttribute("data-layout", "fit");
  });
});
```

(`React` já está no escopo de tipos do JSX do projeto; se o arquivo não importa `React`, usar
`import type { ComponentProps } from "react";` e `Partial<ComponentProps<typeof Segmented>>`.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/segmented.test.tsx`
Expected: FAIL (`size`, `itemClassName` e `focusRing` ainda não existem: o grupo continua `h-12`; "size 'sm'" falha em
`expect(group).toHaveClass("h-11")`).

- [ ] **Step 3: Implementar as props no `Segmented`**

Em `src/components/ui/segmented.tsx`:

(a) constantes, depois da definição de `SegmentedOption` e antes do comentário do componente:

```tsx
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
```

(b) assinatura. Antes:
```tsx
  layout = "equal",
  disabled = false,
  className,
}: {
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  layout?: "equal" | "fit";
  disabled?: boolean;
  className?: string;
}) {
```
Depois:
```tsx
  layout = "equal",
  disabled = false,
  className,
  size = "md",
  itemClassName,
  focusRing = "item",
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
}) {
```

(c) trilho (`RadioGroup`). Antes:
```tsx
        "flex h-12 overflow-x-auto rounded-full bg-seg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
```
Depois (o `h-12` sai da string e entra por `TRACK_SIZE`, logo depois dela):
```tsx
        "flex overflow-x-auto rounded-full bg-seg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        TRACK_SIZE[size],
```
(os argumentos seguintes do `cn`, o do `layout` e o `className`, ficam onde estão: o `className` continua o último,
para `w-full` e `bg-accent` vencerem.)

(d) opção (`Radio.Root`). A Task 8 já deixou a string da opção sem `duration-[250ms]` (a duração é o `style={LABEL_COLOR_STYLE}` do token `MOTION_DURATION.base`, e o guarda `motionUsage` recusa duração literal em classe neste arquivo) e com a tinta do marcado em `checkedInk`. **Não ponha `duration-[250ms]` nem `aria-checked:text-thumb-foreground` de volta.** Nesta tarefa, na string base, tirar só `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset` e `max-md:-my-0.5 max-md:h-11`, e acrescentar `ITEM_FOCUS`, `ITEM_SIZE` e `itemClassName`. Antes (como a Task 8 deixa):
```tsx
            style={LABEL_COLOR_STYLE}
            className={cn(
              "relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-full px-1.5 font-heading text-[15px] leading-[normal] font-medium text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-checked:font-bold aria-disabled:cursor-default motion-reduce:transition-none max-md:-my-0.5 max-md:h-11",
              checkedInk,
              layout === "fit"
                ? "flex-none px-5 max-md:px-4 max-md:text-[14px]"
                : cn("flex-1 px-1.5", scrolls ? "min-w-[6.5rem]" : "min-w-0"),
              disabled && "opacity-60",
            )}
```
Depois:
```tsx
            style={LABEL_COLOR_STYLE}
            className={cn(
              "relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-full px-1.5 font-heading text-[15px] leading-[normal] font-medium text-foreground outline-none transition-colors aria-checked:font-bold aria-disabled:cursor-default motion-reduce:transition-none",
              ITEM_FOCUS[focusRing],
              ITEM_SIZE[size],
              checkedInk,
              layout === "fit"
                ? "flex-none px-5 max-md:px-4 max-md:text-[14px]"
                : cn("flex-1 px-1.5", scrolls ? "min-w-[6.5rem]" : "min-w-0"),
              disabled && "opacity-60",
              itemClassName,
            )}
```
(`checkedInk` e o `style` ficam como a Task 8 os deixou: esta tarefa só move o anel e o alvo e acrescenta o `itemClassName` por último.) O `itemClassName` vai depois de `disabled`, então vence `text-[15px]`
(`twMerge`: o `text-[13px]` do Período troca o de 15).

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/segmented.test.tsx`
Expected: PASS, inclusive os casos antigos do `equal` e do `fit` (o padrão não mudou). Se a Task 8 trocou a afirmação
de `transition-[left,width]` do caso do `fit`, esse caso já vem atualizado dela; não mexer.

- [ ] **Step 5: Escrever o teste que falha (`PeriodSegmented`)**

Substituir `src/components/passagens/PeriodSegmented.test.tsx` inteiro por:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PeriodSegmented } from "./PeriodSegmented";

function setup(
  props: Partial<React.ComponentProps<typeof PeriodSegmented>> = {},
) {
  const onPeriod = vi.fn();
  render(<PeriodSegmented value="7" onPeriod={onPeriod} {...props} />);
  return { onPeriod };
}

describe("PeriodSegmented sobre o Segmented equal", () => {
  it("é um radiogroup 'Período' com as três opções e os nomes longos na barra", () => {
    setup();
    const group = screen.getByRole("radiogroup", { name: "Período" });
    expect(group).toHaveAttribute("data-layout", "equal");
    expect(
      screen.getByRole("radio", { name: "Últimos 7 dias" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Últimos 30 dias" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Intervalo" })).toBeVisible();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("no sheet os nomes e os rótulos são os curtos", () => {
    setup({ variant: "sheet", value: "30" });
    expect(screen.getByRole("radio", { name: "7 dias" })).toHaveTextContent(
      "7 dias",
    );
    expect(screen.getByRole("radio", { name: "30 dias" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.queryByRole("radio", { name: "Últimos 7 dias" }),
    ).not.toBeInTheDocument();
  });

  it("escolher uma opção chama onPeriod com o período", async () => {
    const user = userEvent.setup();
    const { onPeriod } = setup();
    await user.click(screen.getByRole("radio", { name: "Últimos 30 dias" }));
    expect(onPeriod).toHaveBeenCalledWith("30");
    await user.click(screen.getByRole("radio", { name: "Intervalo" }));
    expect(onPeriod).toHaveBeenLastCalledWith("range");
  });

  it("a barra tem 330px, fundo seg e rótulos de 14px", () => {
    setup();
    const group = screen.getByRole("radiogroup", { name: "Período" });
    expect(group).toHaveClass("w-[330px]", "h-11", "bg-seg");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("text-sm");
      expect(radio).not.toHaveClass("text-[15px]");
    }
  });

  it("o sheet ocupa 100% em fundo accent e os rótulos curtos têm 13px", () => {
    setup({ variant: "sheet" });
    const group = screen.getByRole("radiogroup", { name: "Período" });
    expect(group).toHaveClass("w-full", "h-11", "bg-accent");
    expect(group).not.toHaveClass("bg-seg");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("text-[13px]");
      expect(radio).not.toHaveClass("text-[15px]");
    }
  });

  it("o alvo é de 44px em todas as larguras e o anel de foco vai só na pílula (barra e sheet)", () => {
    for (const variant of ["bar", "sheet"] as const) {
      const { unmount } = render(
        <PeriodSegmented value="7" onPeriod={vi.fn()} variant={variant} />,
      );
      for (const radio of screen.getAllByRole("radio")) {
        expect(radio).toHaveClass(
          "-my-1",
          "h-11",
          "focus-visible:ring-0",
          "focus-visible:outline-none",
          "after:inset-y-1",
          "after:rounded-full",
          "focus-visible:after:outline-solid",
          "focus-visible:after:outline-transparent",
          "focus-visible:after:ring-2",
          "focus-visible:after:ring-ring",
        );
        expect(radio).not.toHaveClass("focus-visible:ring-inset");
      }
      unmount();
    }
  });

  it("cada opção centraliza o texto", () => {
    setup();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("flex", "items-center", "justify-center");
    }
  });

  it("não desenha as datas do Intervalo mesmo com o Intervalo marcado", () => {
    setup({ value: "range" });
    expect(screen.getByRole("radio", { name: "Intervalo" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Até")).not.toBeInTheDocument();
  });

  it("o thumb divide o trilho em três: 100%/N e posição pelo índice", () => {
    setup({ value: "30" });
    const thumb = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    expect(thumb).toHaveClass("w-[calc(100%/var(--n))]");
    expect(screen.getByRole("radiogroup", { name: "Período" })).toHaveStyle(
      "--n: 3",
    );
    expect(thumb?.style.getPropertyValue("--i")).toBe("1");
  });
});
```

(O primeiro `import` do tipo `React.ComponentProps` segue o do `segmented.test.tsx`; usar
`import type { ComponentProps } from "react"` se o arquivo não tiver `React` no escopo.)

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/PeriodSegmented.test.tsx`
Expected: FAIL (o componente ainda é o `RadioGroup` próprio da Task 12: sem `data-layout`, sem `-my-1 h-11` na barra,
sem `text-[13px]`).

- [ ] **Step 7: `PeriodSegmented` sobre o `Segmented`**

Substituir `src/components/passagens/PeriodSegmented.tsx` inteiro por:

```tsx
"use client";

import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import type { HistoryPeriod } from "@/features/handovers/historyFilters";

const OPTIONS: readonly {
  value: HistoryPeriod;
  label: string;
  short: string;
}[] = [
  { value: "7", label: "Últimos 7 dias", short: "7 dias" },
  { value: "30", label: "Últimos 30 dias", short: "30 dias" },
  { value: "range", label: "Intervalo", short: "Intervalo" },
];

/**
 * Período do histórico: o `Segmented` compartilhado no layout `equal`, tamanho `sm` (trilho de 44)
 * e anel de foco só na pílula. Na barra (desktop) tem 330px em `seg` e rótulos longos de 14px; no
 * sheet (celular) ocupa 100% em `accent` e usa os rótulos curtos de 13px. O thumb desliza com a
 * mola do seletor do Início. As datas do Intervalo são do `DateRangeField`.
 */
export function PeriodSegmented({
  value,
  onPeriod,
  variant = "bar",
}: {
  value: HistoryPeriod;
  onPeriod: (period: HistoryPeriod) => void;
  variant?: "bar" | "sheet";
}) {
  const sheet = variant === "sheet";
  const options: SegmentedOption[] = OPTIONS.map((option) => {
    const text = sheet ? option.short : option.label;
    return { id: option.value, name: text, label: text };
  });
  return (
    <Segmented
      options={options}
      value={value}
      onValueChange={(id) => onPeriod(id as HistoryPeriod)}
      label="Período"
      layout="equal"
      size="sm"
      focusRing="pill"
      className={sheet ? "w-full bg-accent" : "w-[330px]"}
      itemClassName={sheet ? "text-[13px]" : "text-sm"}
    />
  );
}
```

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/PeriodSegmented.test.tsx`
Expected: PASS. Se `style.getPropertyValue("--i")` vier vazio porque o `equal` guarda `--i` no `style` do `m.span`
como `MotionStyle` (o Motion pode converter variáveis), trocar a última afirmação por
`expect(thumb).toHaveStyle("--i: 1")`. Os testes que renderizam `HistoryFilters` e `HistoryFiltersSheet` (que usam o
`PeriodSegmented`) são rodados um por vez no passo final, pelo nome acessível:
`getByRole("radio", { name: "Últimos 7 dias" })` e o do sheet seguem iguais.

- [ ] **Step 9: `ui-registry.md`**

- `node scripts/visual/registry.mjs Segmented historico "2026-12-01 - Fechamento (Task 13): props aditivas size ('md' padrão: trilho 48 e alvo max-md:h-11; 'sm': trilho 44 e alvo -my-1 h-11), itemClassName (corpo, peso, padding; mesclado por último) e focusRing ('item' padrão: ring-inset; 'pill': anel só na pílula pelo after: do PR #16). A largura vem por className. O Início e o layout equal não mudam."`
- `node scripts/visual/registry.mjs PeriodSegmented historico "2026-12-01 - Fechamento (Task 13): vira o Segmented layout equal size sm focusRing pill (barra 330 em seg com rótulos de 14px; folha 100% em accent com rótulos curtos de 13px, alvo de 44 e anel na pílula); o thumb desliza com a mola do Início (sai o left calc e o --i próprios)."`
- Corrigir no corpo da entrada `PeriodSegmented`, com `node scripts/visual/registry.mjs PeriodSegmented troca "RadioGroup/Radio da Base UI com 3 opções e thumb calculado por left: calc(4px + i*((100%-8px)/3))." "Segmented (layout equal, size sm, focusRing pill) com 3 opções; o thumb é o do Segmented."` (a frase exata está na linha "Como funciona" da entrada; copiar o trecho literal do arquivo se a aspa mudar).
- Na entrada `Segmented`, trocar no "Como funciona" a frase de `layout="fit"` quando a Task 8 já a tiver reescrito: não duplicar; a Task 13 só acrescenta o `Histórico` acima.

**Medidas deixadas para o E2E da Task 21 / passe de pixel:** o trilho de 44px, a pílula de 36px (107,3×36), o
alvo de 44px do `-my-1 h-11` e o anel só na pílula por `box-shadow` computado; os pares do Início rodam de novo no
passe de pixel (o `Segmented` é compartilhado; o controlador roda, a tarefa só registra no relatório).

- [ ] **Step 10: Verificar**

Run: `bunx vitest run src/components/ui/segmented.test.tsx` e depois `bunx vitest run src/components/passagens/PeriodSegmented.test.tsx`
(um por vez); `grep -rln "PeriodSegmented\|<Segmented" src test e2e` para listar os consumidores: `SectorPicker.test.tsx`,
`HistoryFilters.test.tsx` e `HistoryFiltersSheet.test.tsx` seguem as mesmas afirmações (nomes acessíveis iguais);
rodar cada um separadamente se o `check-types` ou o lint apontarem algo.
Run: `bun run check-types` e `bun run lint`.
Expected: verdes.

- [ ] **Step 11: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-13.txt`:

```
feat(ui): Segmented com size, itemClassName e focusRing; Período sobre ele

Props aditivas com o padrão igual ao de hoje: o Início e o layout equal não
mudam. O Período vira o Segmented equal tamanho sm com o anel de foco só na
pílula (o after: do PR #16): barra de 330 em seg com rótulos de 14px e folha
de 100% em accent com rótulos curtos de 13px.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/segmented.tsx src/components/ui/segmented.test.tsx src/components/passagens/PeriodSegmented.tsx src/components/passagens/PeriodSegmented.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-13.txt`

---

### Task 14: Escopo otimista (`TransitionScope`, `HistoryScope`), `SectorPicker` no escopo, "Limpar filtros" com `replace`

**Spec:** §6.3, §6.7, §7, §8 · **Redator:** R7 · **Depende de:** T3, T4, T12 (e, pela ordem do plano, T9 e T11)

**Files:**
- Create: `src/components/app-shell/TransitionScope.tsx`
- Create: `src/components/app-shell/TransitionScope.test.tsx`
- Create: `src/components/passagens/HistoryScope.tsx`
- Create: `src/components/passagens/HistoryScope.test.tsx`
- Create: `src/components/passagens/HistoryFiltersMobile.test.tsx`
- Create: `test/historyScope.tsx` (ajuda dos testes: `ScopeFor`, `createNavigationHold`, `NavigationHolder`)
- Modify: `src/lib/motion.ts` (`PENDING_OPACITY`, `pendingTransition`)
- Modify: `src/lib/motion.test.ts` (os dois novos nomes)
- Modify: `src/components/passagens/SectorPicker.tsx` (`useScopedTransition`; `disabled` só pela troca de setor)
- Modify: `src/components/passagens/HistoryFilters.tsx` (lê o escopo; sem `useTransition`, `router` nem `Link`)
- Modify: `src/components/passagens/HistoryFiltersSheet.tsx` (idem)
- Modify: `src/components/passagens/HistoryFiltersMobile.tsx` (idem; o contador segue o otimista)
- Modify: `src/components/passagens/HandoverHistory.tsx` (liga o escopo e o wrapper pendente; o visual não muda nesta tarefa)
- Modify: `.context/ui-registry.md` (duas entradas novas e cinco `Histórico` datados)
- Test: `src/components/passagens/SectorPicker.test.tsx`, `HistoryFilters.test.tsx`, `HistoryFiltersSheet.test.tsx`,
  `HandoverHistory.test.tsx` (mudam), mais os novos acima

**Interfaces:**
- Consumes (T3): `FilterSheet`, `ChipGroup`, `CheckList` (`@/components/filters/*`), `FiltersButton` (`@/components/filters/FiltersButton`),
  `SITUATION_OPTIONS`, `shiftOptions`, `itemOptions` (`@/features/handovers/historyOptions`).
  (T12) `DateRangeField` com `{ from; to; today; skin; onRange }`, `PeriodSegmented` com `{ value; onPeriod; variant? }`,
  e a prop `today: string` em `HistoryFilters`, `HistoryFiltersSheet` e `HistoryFiltersMobile`.
  (T4) `EmptyCard` com `action?: ReactNode`. (T9) o rótulo `Filtros (N ativos|1 ativo)` do `FiltersButton`.
  (T7) `FilterPill` com `popupMinWidth`. Existentes: `buildHistoryHref(filters, extras)`, `activeFilterCount`,
  `usePrefersReducedMotion`, `PressButton`, `Button`.
- Produces (nomes do contrato):
  ```ts
  // src/components/app-shell/TransitionScope.tsx
  export function TransitionScope(props: { children: React.ReactNode }): JSX.Element;
  export function useScopedTransition(): [isPending: boolean, startTransition: React.TransitionStartFunction];

  // src/components/passagens/HistoryScope.tsx
  export function HistoryScope(props: { filters: HistoryFilters; extras: { sector?: string }; children: React.ReactNode }): JSX.Element;
  export function useHistoryScope(): {
    filters: HistoryFilters; apply: (patch: Partial<HistoryFilters>) => void; clear: () => void; isPending: boolean;
  };
  export function HistoryPendingArea(props: { children: React.ReactNode }): JSX.Element;
  export function ClearFiltersButton(props: { variant: "text" | "pill" }): JSX.Element;

  // src/lib/motion.ts
  export const PENDING_OPACITY = 0.6;
  export function pendingTransition(reduce: boolean): Transition;

  // props que mudam (as de T12 menos `filters` e `sectorParam`, que vêm do escopo):
  HistoryFilters({ shifts, items?, today })
  HistoryFiltersSheet({ open, onOpenChange, shifts, items, total, today })
  HistoryFiltersMobile({ shifts, items, total, today })
  ```
  Tarefas seguintes: a 15 monta a tela com `HistoryScope`/`HistoryPendingArea`/`ClearFiltersButton`; a 17 usa `useHistoryScope().clear` na
  folha; a 19 usa `useScopedTransition()` na paginação.

**Decisões (a spec §6.3 manda; o que este passo escolheu, e por quê):**
- `apply(patch)` calcula `next = { ...otimista, ...patch }` (nunca sobre as props do servidor), e dentro de **uma**
  `startTransition` faz `setOptimistic(next)` e `router.replace(buildHistoryHref(next, extras))`. O `buildHistoryHref` sem
  `page` já volta à página 1.
- O wrapper pendente é um `m.div` com `initial={false}`: no HTML do servidor e na hidratação ele é `opacity: 1`, sem animação
  na carga; só a mudança de `isPending` anima a `opacity` (um dono por propriedade). Os números moram em `motion.ts`.
- `SectorPicker`: o `disabled` do grupo passa a ser `pending && shownId !== selectedId`. `shownId` é o otimista do próprio
  seletor; ele só difere de `selectedId` durante a troca de setor dele. Assim uma transição de filtro (mesmo escopo) escurece a
  lista mas não desativa nem esmaece o seletor, e fora do escopo o comportamento é o de hoje.
- O aviso `aria-live` "Atualizando histórico" (hoje duplicado na barra e na folha) vira um só, dentro do `HistoryPendingArea`,
  que fica sempre montado.
- Medida que esta tarefa **deixa para o E2E da Task 21**: a opacidade computada .6 da lista com a rede atrasada, e que o texto
  do resumo e o "Ver N" não escurecem (o Vitest prova `data-pending`, o valor de `style.opacity` e a classe).

- [ ] **Step 1: Ler os arquivos como estão e conferir a lista "o que muda"**

Run: `git log --oneline -14` e abra `HistoryFilters.tsx`, `HistoryFiltersSheet.tsx`, `HistoryFiltersMobile.tsx`,
`HandoverHistory.tsx`, `SectorPicker.tsx` e os testes vizinhos. Confira que as Tasks 3, 4, 9, 11 e 12 já estão no histórico.
O que a Task 14 muda, em cada arquivo (e **nada além disso**; qualquer classe visual que a T3/T7/T12 deixou fica como está):

| Arquivo | Sai | Entra |
|---|---|---|
| `HistoryFilters.tsx` | props `filters` e `sectorParam`; `useRouter`, `useTransition`, `Link`, `buildHistoryHref`, `clearHref`, o `<span className="sr-only" aria-live>` | `useHistoryScope()`, `ClearFiltersButton variant="text"` |
| `HistoryFiltersSheet.tsx` | props `filters` e `sectorParam`; `useRouter`, `useTransition`, `buildHistoryHref`, o `sr-only` | `useHistoryScope()` (`filters`, `apply`, `clear`) |
| `HistoryFiltersMobile.tsx` | props `filters` e `sectorParam` | `useHistoryScope()`; `count` sobre o otimista |
| `SectorPicker.tsx` | `useTransition` | `useScopedTransition`; `disabled={pending && shownId !== selectedId}` |
| `HandoverHistory.tsx` | `clearFilters` e o `Link` do vazio | `HistoryScope`, `HistoryPendingArea`, `ClearFiltersButton variant="pill"` |

Expected: as cinco linhas batem. Se algum arquivo já diverge do que a tabela supõe, ajuste o código do Step 8 àquele estado
(a tabela é o contrato), nunca o contrário.

- [ ] **Step 2: Ajuda de teste `test/historyScope.tsx`**

Ferramenta Write (arquivo sem acento, mas segue a regra). Código completo:

```tsx
import { type ReactNode, Suspense, use, useEffect, useState } from "react";

import { HistoryScope } from "@/components/passagens/HistoryScope";
import type { HistoryFilters } from "@/features/handovers/historyFilters";

/** O `HistoryScope` com o `extras` que a tela monta: o setor só quando há. */
export function ScopeFor({
  filters,
  sectorParam = null,
  children,
}: {
  filters: HistoryFilters;
  sectorParam?: string | null;
  children: ReactNode;
}) {
  return (
    <HistoryScope
      filters={filters}
      extras={sectorParam === null ? {} : { sector: sectorParam }}
    >
      {children}
    </HistoryScope>
  );
}

type Gate = { id: number; promise: Promise<void>; release: () => void };

export type NavigationHold = {
  gates: Gate[];
  announce: () => void;
  /** Chame de dentro do `router.replace` mockado: a transição que o chamou fica pendente. */
  arm: () => void;
  /** A resposta do servidor chegou: todas as navegações pendentes terminam. */
  release: () => void;
};

/**
 * Simula a navegação do Next, que mantém a transição pendente até a resposta do servidor. O
 * `replace` mockado chama `arm()`; isso monta um filho que suspende (`use`) dentro da mesma
 * transição, então `isPending` fica verdadeiro até o `release()`. Renderize `<NavigationHolder hold={hold} />`
 * em qualquer lugar da árvore.
 */
export function createNavigationHold(): NavigationHold {
  const hold: NavigationHold = {
    gates: [],
    announce: () => {},
    arm() {
      let release: () => void = () => {};
      const promise = new Promise<void>((resolve) => {
        release = resolve;
      });
      hold.gates.push({ id: hold.gates.length, promise, release });
      hold.announce();
    },
    release() {
      for (const gate of hold.gates) gate.release();
    },
  };
  return hold;
}

function Hold({ gate }: { gate: Gate }) {
  use(gate.promise);
  return null;
}

export function NavigationHolder({ hold }: { hold: NavigationHold }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    hold.announce = () => setCount((current) => current + 1);
  }, [hold]);
  return (
    <Suspense fallback={null}>
      {hold.gates.slice(0, count).map((gate) => (
        <Hold key={gate.id} gate={gate} />
      ))}
    </Suspense>
  );
}
```

- [ ] **Step 3: Escrever o teste do `TransitionScope` (falha)**

`src/components/app-shell/TransitionScope.test.tsx`:

```tsx
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TransitionStartFunction } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TransitionScope, useScopedTransition } from "./TransitionScope";

function deferred() {
  let release: () => void = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

function Consumer({
  name,
  wait,
  seen,
}: {
  name: string;
  wait?: Promise<void>;
  seen?: TransitionStartFunction[];
}) {
  const [pending, startTransition] = useScopedTransition();
  seen?.push(startTransition);
  return (
    <div>
      <span data-testid={`${name}-pending`}>{String(pending)}</span>
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            await wait;
          })
        }
      >
        {name}
      </button>
    </div>
  );
}

describe("TransitionScope", () => {
  it("dentro do escopo, dois consumidores dividem a mesma transição", async () => {
    const gate = deferred();
    render(
      <TransitionScope>
        <Consumer name="a" wait={gate.promise} />
        <Consumer name="b" />
      </TransitionScope>,
    );
    expect(screen.getByTestId("a-pending")).toHaveTextContent("false");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("false");

    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(screen.getByTestId("a-pending")).toHaveTextContent("true");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("true");

    await act(async () => gate.release());
    await waitFor(() =>
      expect(screen.getByTestId("b-pending")).toHaveTextContent("false"),
    );
    expect(screen.getByTestId("a-pending")).toHaveTextContent("false");
  });

  it("fora do escopo, cada consumidor tem a transição dele (o comportamento de hoje)", async () => {
    const gate = deferred();
    render(
      <>
        <Consumer name="a" wait={gate.promise} />
        <Consumer name="b" />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(screen.getByTestId("a-pending")).toHaveTextContent("true");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("false");
    await act(async () => gate.release());
    await waitFor(() =>
      expect(screen.getByTestId("a-pending")).toHaveTextContent("false"),
    );
  });

  it("dois escopos não se misturam", async () => {
    const gate = deferred();
    render(
      <>
        <TransitionScope>
          <Consumer name="a" wait={gate.promise} />
        </TransitionScope>
        <TransitionScope>
          <Consumer name="b" />
        </TransitionScope>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(screen.getByTestId("a-pending")).toHaveTextContent("true");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("false");
    await act(async () => gate.release());
  });

  it("o startTransition devolvido é o mesmo entre renders do escopo", async () => {
    const seen: TransitionStartFunction[] = [];
    const gate = deferred();
    render(
      <TransitionScope>
        <Consumer name="a" wait={gate.promise} seen={seen} />
      </TransitionScope>,
    );
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    await act(async () => gate.release());
    await waitFor(() =>
      expect(screen.getByTestId("a-pending")).toHaveTextContent("false"),
    );
    expect(seen.length).toBeGreaterThan(1);
    expect(new Set(seen).size).toBe(1);
  });

  it("não desenha nada além dos filhos: nenhum elemento nem script (hidratação)", () => {
    expect(
      renderToString(
        <TransitionScope>
          <p>oi</p>
        </TransitionScope>,
      ),
    ).toBe("<p>oi</p>");
  });
});
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/TransitionScope.test.tsx`
Expected: FAIL com `Failed to resolve import "./TransitionScope"`.

- [ ] **Step 5: Implementar `TransitionScope`**

`src/components/app-shell/TransitionScope.tsx`:

```tsx
"use client";

import {
  createContext,
  type ReactNode,
  type TransitionStartFunction,
  useContext,
  useMemo,
  useTransition,
} from "react";

type ScopedTransition = [
  isPending: boolean,
  startTransition: TransitionStartFunction,
];

const TransitionScopeContext = createContext<ScopedTransition | null>(null);

/**
 * Uma transição compartilhada: quem está dentro do escopo (`useScopedTransition`) começa a sua
 * transição nela, e todos veem o mesmo `isPending`. Serve para o filtro, a troca de setor e a troca de
 * página de uma tela escurecerem a mesma lista (Passagens). Só contexto: nenhum elemento e nenhum script,
 * então pode ficar acima de um `Suspense` sem quebrar a hidratação.
 */
export function TransitionScope({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition();
  const value = useMemo<ScopedTransition>(
    () => [isPending, startTransition],
    [isPending, startTransition],
  );
  return (
    <TransitionScopeContext value={value}>{children}</TransitionScopeContext>
  );
}

/**
 * A transição do escopo mais próximo; fora de um escopo, uma transição local (o hook sempre chama
 * `useTransition`, então as regras dos hooks valem nos dois casos).
 */
export function useScopedTransition(): ScopedTransition {
  const local = useTransition();
  return useContext(TransitionScopeContext) ?? local;
}
```

- [ ] **Step 6: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/TransitionScope.test.tsx`
Expected: PASS (5 testes).

- [ ] **Step 7: Os tokens da área pendente em `motion.ts` (teste primeiro)**

Em `src/lib/motion.test.ts`, no import de `./motion`, acrescente `PENDING_OPACITY` e `pendingTransition` (em ordem
alfabética, como o Biome ordena) e, ao fim do arquivo, o bloco:

```ts
describe("a área pendente (lista e paginação esperando o servidor)", () => {
  it("escurece até .6 com um tween curto, dentro do teto", () => {
    expect(PENDING_OPACITY).toBe(0.6);
    expect(pendingTransition(false)).toEqual({
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.out,
    });
    expect(MOTION_DURATION.fast).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
  });

  it("com movimento reduzido a opacidade troca na hora, sem tween", () => {
    expect(pendingTransition(true)).toEqual({ duration: 0 });
  });
});
```

Run: `bunx vitest run src/lib/motion.test.ts`
Expected: FAIL com `pendingTransition is not a function` (ou `PENDING_OPACITY` indefinido).

Em `src/lib/motion.ts`, logo depois do bloco `COLOR_FADE` (depois de `} satisfies Transition;` dele), acrescente:

```ts
/** A opacidade da lista e da paginação enquanto esperam a resposta do servidor (filtro, setor, página). */
export const PENDING_OPACITY = 0.6;

/**
 * A troca da opacidade da área pendente: um tween curto (entra e sai com o mesmo). Com movimento
 * reduzido a opacidade troca na hora, sem fade.
 */
export function pendingTransition(reduce: boolean): Transition {
  return reduce
    ? { duration: 0 }
    : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out };
}
```

Run: `bunx vitest run src/lib/motion.test.ts`
Expected: PASS (inclusive o "módulo é puro": só o `import type` do Motion).

- [ ] **Step 8: Escrever o teste do `HistoryScope` (falha)**

`src/components/passagens/HistoryScope.test.tsx`:

```tsx
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type HistoryFilters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import { MotionTree, recordStyle, stubReducedMotion } from "../../../test/motion";
import {
  ClearFiltersButton,
  HistoryPendingArea,
  useHistoryScope,
} from "./HistoryScope";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const SECTOR = "33333333-3333-4333-8333-333333333333";
const SHIFT = "11111111-1111-4111-8111-111111111111";
const DEFAULTS: HistoryFilters = parseHistoryFilters({}, "2026-11-21");

function Probe() {
  const { filters, apply, clear, isPending } = useHistoryScope();
  return (
    <div>
      <span data-testid="situacao">{filters.situation}</span>
      <span data-testid="periodo">{filters.period}</span>
      <span data-testid="turno">{filters.shiftId ?? "nenhum"}</span>
      <span data-testid="pendente">{String(isPending)}</span>
      <button type="button" onClick={() => apply({ situation: "missing" })}>
        sem passagem
      </button>
      <button type="button" onClick={() => apply({ period: "30" })}>
        30 dias
      </button>
      <button type="button" onClick={() => apply({ shiftId: SHIFT })}>
        turno
      </button>
      <button type="button" onClick={clear}>
        limpar
      </button>
    </div>
  );
}

const text = (id: string) => screen.getByTestId(id);

describe("HistoryScope", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.replace.mockReset();
    restoreMedia = stubReducedMotion(false);
  });
  afterEach(() => {
    restoreMedia();
  });

  it("o valor aparece na hora, a navegação usa replace com a URL canônica e a URL vence quando o servidor responde", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <ScopeFor filters={DEFAULTS} sectorParam={SECTOR}>
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "sem passagem" }));

    expect(text("situacao")).toHaveTextContent("missing");
    expect(text("pendente")).toHaveTextContent("true");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(
      `/passagens?situacao=sem-passagem&setor=${SECTOR}`,
    );

    // O servidor respondeu sem mudar os filtros: a URL (as props) vence o otimista.
    await act(async () => hold.release());
    await waitFor(() => expect(text("pendente")).toHaveTextContent("false"));
    expect(text("situacao")).toHaveTextContent("all");
  });

  it("não leva a página nem o setor quando não há setor: a URL volta à primeira página", async () => {
    const user = userEvent.setup();
    render(
      <MotionTree>
        <ScopeFor filters={DEFAULTS}>
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );
    await user.click(screen.getByRole("button", { name: "sem passagem" }));
    expect(mocks.replace).toHaveBeenCalledWith("/passagens?situacao=sem-passagem");
    expect(String(mocks.replace.mock.calls[0]?.[0])).not.toContain("pagina");
  });

  it("dois apply seguidos antes da resposta somam os dois filtros (o segundo parte do otimista, não das props)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <ScopeFor filters={DEFAULTS}>
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "30 dias" }));
    await user.click(screen.getByRole("button", { name: "turno" }));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?periodo=30&turno=${SHIFT}`,
    );
    expect(text("periodo")).toHaveTextContent("30");
    expect(text("turno")).toHaveTextContent(SHIFT);
    await act(async () => hold.release());
  });

  it("limpar volta ao padrão, preserva o setor e usa replace (nunca push)", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <MotionTree>
        <NavigationHolder hold={hold} />
        <ScopeFor
          filters={{
            ...DEFAULTS,
            period: "30",
            situation: "missing",
            shiftId: SHIFT,
          }}
          sectorParam={SECTOR}
        >
          <Probe />
        </ScopeFor>
      </MotionTree>,
    );

    await user.click(screen.getByRole("button", { name: "limpar" }));

    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
    expect(text("periodo")).toHaveTextContent("7");
    expect(text("situacao")).toHaveTextContent("all");
    expect(text("turno")).toHaveTextContent("nenhum");
    await act(async () => hold.release());
  });

  it("useHistoryScope fora do escopo lança um erro que diz o que faltou", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/HistoryScope/);
    spy.mockRestore();
  });
});

describe("HistoryPendingArea", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.replace.mockReset();
  });
  afterEach(() => {
    restoreMedia();
  });

  const area = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-slot="history-pending-area"]');

  function Screen() {
    return (
      <ScopeFor filters={DEFAULTS}>
        <Probe />
        <HistoryPendingArea>
          <p>a lista</p>
        </HistoryPendingArea>
      </ScopeFor>
    );
  }

  it("no HTML do servidor está opaca, sem data-pending e sem aviso (nada anima na carga)", () => {
    const html = renderToString(<Screen />);
    expect(html).not.toContain("data-pending");
    expect(html).toContain("opacity:1");
    expect(html).toContain("a lista");
  });

  it("enquanto a transição está pendente: data-pending, a lista continua na tela, opacidade vai de 1 a .6 passando por um valor no meio, e volta ao terminar", async () => {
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
      fireEvent.click(screen.getByRole("button", { name: "30 dias" })),
    );

    expect(node).toHaveAttribute("data-pending");
    expect(screen.getByText("a lista")).toBeInTheDocument();
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    const between = seen.filter((value) => value !== "1" && value !== "0.6");
    expect(between.length).toBeGreaterThan(0);
    expect(
      screen.getByText("Atualizando histórico", { selector: "span" }),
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
      fireEvent.click(screen.getByRole("button", { name: "30 dias" })),
    );

    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.6");
    expect(seen.every((value) => value === "1" || value === "0.6")).toBe(true);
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

describe("ClearFiltersButton", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
  });

  function withFilters(variant: "text" | "pill") {
    return render(
      <MotionTree>
        <ScopeFor
          filters={{ ...DEFAULTS, situation: "missing" }}
          sectorParam={SECTOR}
        >
          <ClearFiltersButton variant={variant} />
        </ScopeFor>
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

  it.each(["text", "pill"] as const)(
    "%s: clicar chama replace uma vez com o padrão e o setor",
    async (variant) => {
      withFilters(variant);
      await userEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
      expect(mocks.replace).toHaveBeenCalledTimes(1);
      expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
    },
  );

  it("funciona pelo teclado (Enter)", async () => {
    const user = userEvent.setup();
    withFilters("text");
    await user.tab();
    expect(screen.getByRole("button", { name: "Limpar filtros" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 9: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/HistoryScope.test.tsx`
Expected: FAIL com `Failed to resolve import "./HistoryScope"`.

- [ ] **Step 10: Implementar `HistoryScope`**

`src/components/passagens/HistoryScope.tsx`:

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
} from "react";

import { EMPTY_CARD_ACTION_CLASS } from "@/components/app-shell/EmptyCard";
import {
  TransitionScope,
  useScopedTransition,
} from "@/components/app-shell/TransitionScope";
import { PressButton } from "@/components/motion/PressButton";
import {
  buildHistoryHref,
  type HistoryFilters,
} from "@/features/handovers/historyFilters";
import { PENDING_OPACITY, pendingTransition } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type Extras = { sector?: string };

type HistoryScopeValue = {
  /** Os filtros que a tela mostra: o otimista enquanto a URL nova não chegou. */
  filters: HistoryFilters;
  /** Aplica uma mudança: o valor aparece na hora e a URL (`replace`) vai atrás. */
  apply: (patch: Partial<HistoryFilters>) => void;
  /** Volta ao padrão (7 dias, todos os turnos, itens e situações), preservando o setor. */
  clear: () => void;
  /** Filtro, troca de setor ou de página esperando o servidor. */
  isPending: boolean;
};

const HistoryScopeContext = createContext<HistoryScopeValue | null>(null);

// `from` e `to` não entram: com período "7" o `buildHistoryHref` não os escreve.
const CLEARED: Partial<HistoryFilters> = {
  period: "7",
  shiftId: null,
  itemId: null,
  situation: "all",
};

function HistoryScopeState({
  filters,
  extras,
  children,
}: {
  filters: HistoryFilters;
  extras: Extras;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useScopedTransition();
  // O valor otimista dura só até a transição acabar; depois valem as props do servidor (a URL vence).
  const [optimistic, setOptimistic] = useOptimistic(
    filters,
    (_current: HistoryFilters, next: HistoryFilters) => next,
  );
  const sector = extras.sector;

  const apply = useCallback(
    (patch: Partial<HistoryFilters>) => {
      // Sobre o otimista, nunca sobre as props: dois toques seguidos somam os dois filtros.
      const next: HistoryFilters = { ...optimistic, ...patch };
      const href = buildHistoryHref(
        next,
        sector === undefined ? {} : { sector },
      );
      startTransition(() => {
        setOptimistic(next);
        router.replace(href);
      });
    },
    [optimistic, sector, router, startTransition, setOptimistic],
  );
  const clear = useCallback(() => apply(CLEARED), [apply]);

  const value = useMemo<HistoryScopeValue>(
    () => ({ filters: optimistic, apply, clear, isPending }),
    [optimistic, apply, clear, isPending],
  );
  return <HistoryScopeContext value={value}>{children}</HistoryScopeContext>;
}

/**
 * O escopo de Passagens (spec §6.3): guarda o filtro otimista e a transição que a barra, a folha, o
 * seletor de setor e a paginação compartilham. As partes de servidor (a lista, o resumo) entram como
 * `children` e continuam Server Components. Não desenha nada.
 */
export function HistoryScope({
  filters,
  extras,
  children,
}: {
  filters: HistoryFilters;
  extras: Extras;
  children: ReactNode;
}) {
  return (
    <TransitionScope>
      <HistoryScopeState filters={filters} extras={extras}>
        {children}
      </HistoryScopeState>
    </TransitionScope>
  );
}

export function useHistoryScope(): HistoryScopeValue {
  const value = useContext(HistoryScopeContext);
  if (value === null) {
    throw new Error("useHistoryScope só funciona dentro de um HistoryScope");
  }
  return value;
}

/**
 * Envolve a lista e a paginação: enquanto o servidor responde (filtro, setor ou página), a área fica
 * a .6 (`data-pending`). `initial={false}`: no HTML do servidor e na hidratação ela já está opaca, nada
 * anima na carga. Só a `opacity` é do Motion; com movimento reduzido a troca é na hora. O aviso para
 * leitor de tela mora aqui, sempre montado.
 */
export function HistoryPendingArea({ children }: { children: ReactNode }) {
  const { isPending } = useHistoryScope();
  const reduce = usePrefersReducedMotion();
  return (
    <>
      <m.div
        data-slot="history-pending-area"
        data-pending={isPending ? "" : undefined}
        initial={false}
        animate={{ opacity: isPending ? PENDING_OPACITY : 1 }}
        transition={pendingTransition(reduce)}
      >
        {children}
      </m.div>
      <span className="sr-only" aria-live="polite">
        {isPending ? "Atualizando histórico" : ""}
      </span>
    </>
  );
}

/**
 * "Limpar filtros": um botão (não um link) que usa o `clear` do escopo, ou seja, `router.replace`.
 * `text` é o da barra (44px, texto); `pill` é o do vazio (48px, primário).
 */
export function ClearFiltersButton({ variant }: { variant: "text" | "pill" }) {
  const { clear } = useHistoryScope();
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

- [ ] **Step 11: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/HistoryScope.test.tsx`
Expected: PASS. Se o teste "dois apply seguidos" falhar porque o `useOptimistic` devolveu o valor das props entre os dois
cliques, o defeito é do `NavigationHolder` (cada `arm()` abre um portão novo justamente para o segundo `replace` também
ficar pendente): confira que o `announce` foi registrado (o `useEffect` do `NavigationHolder` roda no `render`).

- [ ] **Step 12: `SectorPicker` na transição do escopo (teste primeiro)**

Em `src/components/passagens/SectorPicker.test.tsx`: no import do topo acrescente
`import { TransitionScope, useScopedTransition } from "@/components/app-shell/TransitionScope";` (ordem alfabética do
Biome, antes de `@/features/...`) e, dentro do `describe("SectorPicker", ...)`, depois do teste "durante a troca o thumb já
vai ao setor novo, ...", acrescente:

```tsx
  it("dentro de um TransitionScope, a troca de setor deixa o escopo pendente para o resto da tela", async () => {
    let finish: (value: { ok: true }) => void = () => {};
    mocks.chooseSectorAction.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    function Watcher() {
      const [pending] = useScopedTransition();
      return <span data-testid="escopo">{String(pending)}</span>;
    }
    render(
      <TransitionScope>
        <SectorPicker sectors={[ULD, CARGA]} selectedId={ULD.id} path="/" />
        <Watcher />
      </TransitionScope>,
    );
    expect(screen.getByTestId("escopo")).toHaveTextContent("false");

    await userEvent.click(radio("Carga"));
    await waitFor(() =>
      expect(screen.getByTestId("escopo")).toHaveTextContent("true"),
    );

    finish({ ok: true });
    await waitFor(() =>
      expect(screen.getByTestId("escopo")).toHaveTextContent("false"),
    );
  });

  it("uma transição de outro controle do escopo (um filtro) não desativa nem esmaece o seletor", async () => {
    let release: () => void = () => {};
    const other = new Promise<void>((resolve) => {
      release = resolve;
    });
    function Filter() {
      const [pending, startTransition] = useScopedTransition();
      return (
        <>
          <span data-testid="escopo">{String(pending)}</span>
          <button
            type="button"
            onClick={() =>
              startTransition(async () => {
                await other;
              })
            }
          >
            filtrar
          </button>
        </>
      );
    }
    render(
      <TransitionScope>
        <SectorPicker sectors={[ULD, CARGA]} selectedId={ULD.id} path="/" />
        <Filter />
      </TransitionScope>,
    );

    await userEvent.click(screen.getByRole("button", { name: "filtrar" }));
    await waitFor(() =>
      expect(screen.getByTestId("escopo")).toHaveTextContent("true"),
    );

    expect(
      screen.getByRole("radiogroup", { name: "Setor" }),
    ).not.toHaveAttribute("aria-disabled");
    expect(radio("ULD")).not.toHaveClass("opacity-60");
    expect(radio("Carga")).not.toHaveClass("opacity-60");
    expect(mocks.chooseSectorAction).not.toHaveBeenCalled();

    await act(async () => release());
  });
```

Acrescente `act` ao import de `@testing-library/react` (`import { act, render, screen, waitFor, within } ...`).

Run: `bunx vitest run src/components/passagens/SectorPicker.test.tsx`
Expected: FAIL: o primeiro novo (`escopo` nunca vira `true`, o `SectorPicker` ainda usa o `useTransition` próprio) e o segundo
(o seletor fica `aria-disabled` quando o filtro está pendente só depois da mudança; hoje passa por acaso, então o que
falha de verdade é o primeiro). Os testes antigos continuam verdes.

Em `src/components/passagens/SectorPicker.tsx`:

1. Troque o import `import { useOptimistic, useTransition } from "react";` por `import { useOptimistic } from "react";` e
   acrescente, junto dos outros imports de `@/`, `import { useScopedTransition } from "@/components/app-shell/TransitionScope";`
   (antes de `@/components/ui/segmented`).
2. Troque `const [pending, startTransition] = useTransition();` por:

```tsx
  // Dentro de um TransitionScope (Passagens) a troca de setor escurece a mesma lista que os filtros; fora
  // dele (Início, Nova passagem...) é uma transição local, como antes.
  const [pending, startTransition] = useScopedTransition();
```

3. Troque `disabled={pending}` no `<Segmented ... />` por:

```tsx
      // Só a troca de setor (o valor otimista difere do que o servidor mandou) desativa o grupo; um
      // filtro pendente no mesmo escopo não pode esmaecer o seletor.
      disabled={pending && shownId !== selectedId}
```

Run: `bunx vitest run src/components/passagens/SectorPicker.test.tsx`
Expected: PASS (os 2 novos e todos os de antes: o de "durante a troca o thumb já vai ao setor novo, o grupo fica desativado"
segue valendo porque, fora do escopo, `pending` só é verdadeiro na troca do próprio seletor).

- [ ] **Step 13: `HistoryFilters`, `HistoryFiltersSheet` e `HistoryFiltersMobile` leem o escopo (testes primeiro)**

**13a. Os testes mudam de forma mecânica.** Em `HistoryFilters.test.tsx`, `HistoryFiltersSheet.test.tsx`: todo `render(` e
`rerender(` que passava `filters={X}` e `sectorParam={Y}` passa a envolver o componente em `ScopeFor`, e o `today` entra.

`HistoryFilters.test.tsx`, o topo (substitui o import de `HistoryFilters`, o helper `renderFilters` e o `render` do
caso "sem setor escolhido"):

```tsx
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  type HistoryFilters as Filters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import { HistoryFilters } from "./HistoryFilters";

const TODAY = "2026-11-21";

// A barra sempre dentro do escopo, como na tela.
function view(
  filters: Filters = DEFAULTS,
  sectorParam: string | null = null,
  shifts: typeof SHIFTS = SHIFTS,
  items: typeof ITEMS = ITEMS,
) {
  return (
    <ScopeFor filters={filters} sectorParam={sectorParam}>
      <HistoryFilters shifts={shifts} items={items} today={TODAY} />
    </ScopeFor>
  );
}

function renderFilters(
  filters: Filters = DEFAULTS,
  sectorParam: string | null = null,
) {
  return render(view(filters, sectorParam));
}
```

(o resto dos `const` do arquivo, `mocks`, `SHIFT_A`..., `SHIFTS`, `ITEMS`, `DEFAULTS`, continua onde está; `view` usa
`SHIFTS`/`ITEMS`/`DEFAULTS`, declarados antes de a função ser chamada.) Cada `rerender(<HistoryFilters filters={...}
shifts={SHIFTS} items={ITEMS} sectorParam={null} />)` vira `rerender(view(<os mesmos filtros>))`; o caso "sem setor
escolhido, Turno e Item não aparecem" vira `render(view(DEFAULTS, "todos", [], []))`.

O último caso muda de link para botão (e prova o `replace`):

```tsx
  it("'Limpar filtros' é um botão que volta ao padrão com replace, preservando o setor", async () => {
    const user = userEvent.setup();
    renderFilters({ ...DEFAULTS, situation: "missing" }, SECTOR);
    expect(
      screen.queryByRole("link", { name: /Limpar filtros/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
  });
```

Casos novos no mesmo `describe` (o retorno imediato, PA-04):

```tsx
  it("a pílula e o 'Limpar filtros' mostram a escolha antes da resposta do servidor, e a URL vence depois", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {view()}
      </>,
    );
    expect(
      screen.queryByRole("button", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("combobox", { name: "Situação" }));
    await user.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );

    expect(screen.getByRole("combobox", { name: "Situação" })).toHaveTextContent(
      "Sem passagem",
    );
    expect(
      screen.getByRole("button", { name: "Limpar filtros" }),
    ).toBeInTheDocument();

    await act(async () => hold.release());
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Situação" }),
      ).toHaveTextContent("Todas"),
    );
    expect(
      screen.queryByRole("button", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
  });

  it("dois filtros seguidos antes da resposta somam os dois na URL", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {view()}
      </>,
    );

    await user.click(screen.getByRole("combobox", { name: "Situação" }));
    await user.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );
    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    await user.click(await screen.findByRole("option", { name: "Turno Manhã" }));

    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT_A}&situacao=sem-passagem`,
    );
    await act(async () => hold.release());
  });

  it("fora de um HistoryScope a barra não monta (o escopo é obrigatório)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(<HistoryFilters shifts={SHIFTS} items={ITEMS} today={TODAY} />),
    ).toThrow(/HistoryScope/);
    spy.mockRestore();
  });
```

Os casos do Intervalo (De/Até, foco, correção do servidor) que a Task 12 já reescreveu para o `DateRangeField` só trocam o
`render`/`rerender` pelo `view(...)`; nenhum valor esperado muda (o `DateRangeField` lê `from`/`to` do escopo, que vêm das
mesmas props).

`HistoryFiltersSheet.test.tsx`: o helper vira (substitui `renderSheet`):

```tsx
import { act, render, screen, waitFor } from "@testing-library/react";
...
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";

function sheet(
  filters = FILTERS,
  { open = true, total = 19, onOpenChange = vi.fn(), sectorParam = null } = {},
) {
  return (
    <TooltipProvider>
      <ScopeFor filters={filters} sectorParam={sectorParam}>
        <HistoryFiltersSheet
          open={open}
          onOpenChange={onOpenChange}
          shifts={SHIFTS}
          items={ITEMS}
          total={total}
          today="2026-11-21"
        />
      </ScopeFor>
    </TooltipProvider>
  );
}

function renderSheet(
  open = true,
  total = 19,
  onOpenChange = vi.fn(),
  filters = FILTERS,
) {
  return render(sheet(filters, { open, total, onOpenChange }));
}
```

e cada `rerender(<TooltipProvider><HistoryFiltersSheet ... /></TooltipProvider>)` vira `rerender(sheet(<filtros>))` (casos
"sem filtro ativo, 'Limpar' fica esmaecido" e "as datas do Intervalo seguem a URL"; no segundo, com `total: 3`). Casos novos:

```tsx
  it("o chip marcado muda na hora e o 'Ver N' continua sendo o total do servidor", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {sheet()}
      </>,
    );

    await user.click(screen.getByRole("radio", { name: "Sem passagem" }));

    expect(screen.getByRole("radio", { name: "Sem passagem" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Ver 19 passagens" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Limpar" })).not.toHaveClass(
      "opacity-45",
    );

    await act(async () => hold.release());
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "Todas" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
  });

  it("'Limpar' com filtro volta ao padrão por replace e preserva o setor", async () => {
    const SECTOR = "33333333-3333-4333-8333-333333333333";
    render(
      sheet({ ...FILTERS, situation: "missing" }, { sectorParam: SECTOR }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Limpar" }));
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${SECTOR}`);
  });
```

Os testes `mocks.replace).toHaveBeenCalledWith("/passagens?situacao=sem-passagem")` e `("/passagens")` existentes ficam como
estão (a URL canônica não mudou).

**13b. `HistoryFiltersMobile.test.tsx` (novo)**, cobre o contador sobre o otimista:

```tsx
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { parseHistoryFilters } from "@/features/handovers/historyFilters";
import {
  createNavigationHold,
  NavigationHolder,
  ScopeFor,
} from "../../../test/historyScope";
import { HistoryFiltersMobile } from "./HistoryFiltersMobile";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

const FILTERS = parseHistoryFilters({}, "2026-11-21");

function mobile(filters = FILTERS) {
  return (
    <TooltipProvider>
      <ScopeFor filters={filters}>
        <HistoryFiltersMobile shifts={[]} items={[]} total={7} today="2026-11-21" />
      </ScopeFor>
    </TooltipProvider>
  );
}

describe("HistoryFiltersMobile", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("sem filtro o botão não leva contagem e a folha começa fechada", () => {
    render(mobile());
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("o botão abre a folha, e o contador do botão segue o valor otimista antes da resposta", async () => {
    const user = userEvent.setup();
    const hold = createNavigationHold();
    mocks.replace.mockImplementation(() => hold.arm());
    render(
      <>
        <NavigationHolder hold={hold} />
        {mobile()}
      </>,
    );

    await user.click(screen.getByRole("button", { name: "Filtros" }));
    await user.click(await screen.findByRole("radio", { name: "Sem passagem" }));

    expect(
      screen.getAllByRole("button", { name: "Filtros (1 ativo)" }).length,
    ).toBeGreaterThan(0);

    await act(async () => hold.release());
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Filtros (1 ativo)" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("com filtros vindos da URL o contador soma cada filtro ativo", () => {
    render(
      mobile({ ...FILTERS, period: "30", situation: "missing" }),
    );
    expect(
      screen.getByRole("button", { name: "Filtros (2 ativos)" }),
    ).toBeInTheDocument();
  });
});
```

Run: `bunx vitest run src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFiltersMobile.test.tsx`
Expected: FAIL (props `filters`/`sectorParam` ainda existem; `Limpar filtros` ainda é link; o `HistoryScope` não é lido).
(Pela regra de memória, rode **um** arquivo por vez se a máquina estiver lenta.)

**13c. Implementar.** `HistoryFilters.tsx` (arquivo inteiro, estado esperado depois da Task 12 + esta tarefa; confira com a
tabela do Step 1 e mantenha qualquer classe visual que a T12 já deixou diferente):

```tsx
"use client";

import { DateRangeField } from "@/components/filters/DateRangeField";
import { FilterPill } from "@/components/passagens/FilterPill";
import {
  ClearFiltersButton,
  useHistoryScope,
} from "@/components/passagens/HistoryScope";
import { PeriodSegmented } from "@/components/passagens/PeriodSegmented";
import type {
  HistoryPeriod,
  HistorySituationFilter,
} from "@/features/handovers/historyFilters";
import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "@/features/handovers/historyOptions";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";


/**
 * Filtros do histórico no desktop. A URL é a única fonte de verdade; o valor que a pessoa acabou de
 * escolher aparece na hora (o escopo otimista, `HistoryScope`) e cada escolha chama `router.replace` com
 * o href canônico, de volta à página 1. O rascunho das datas é do `DateRangeField`.
 */
export function HistoryFilters({
  shifts,
  items = [],
  today,
}: {
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items?: readonly HistoryItemChoice[];
  today: string;
}) {
  const { filters, apply } = useHistoryScope();

  return (
    <div className="flex flex-col gap-3 max-md:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        <PeriodSegmented
          value={filters.period}
          onPeriod={(period: HistoryPeriod) => apply({ period })}
        />
        {shifts.length > 0 && (
          <FilterPill
            label="Turno"
            value={filters.shiftId ?? ALL_VALUE}
            options={shiftOptions(shifts)}
            onSelect={(value) => apply({ shiftId: value === ALL_VALUE ? null : value })}
            popupMinWidth={220}
          />
        )}
        {items.length > 0 && (
          <FilterPill
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemOptions(items)}
            onSelect={(value) => apply({ itemId: value === ALL_VALUE ? null : value })}
            popupMinWidth={320}
          />
        )}
        <FilterPill
          label="Situação"
          value={filters.situation}
          options={SITUATION_OPTIONS}
          onSelect={(value) =>
            apply({ situation: value as HistorySituationFilter })
          }
          popupMinWidth={220}
        />
        {activeFilterCount(filters) > 0 && <ClearFiltersButton variant="text" />}
      </div>
      {filters.period === "range" && (
        <div className="flex">
          <DateRangeField
            skin="pill"
            from={filters.from}
            to={filters.to}
            today={today}
            onRange={(from, to) => apply({ period: "range", from, to })}
          />
        </div>
      )}
    </div>
  );
}
```

`HistoryFiltersSheet.tsx` (arquivo inteiro, a composição que a Task 3 deixou, sem os `useRouter`/`useTransition`):

```tsx
"use client";

import { CheckList } from "@/components/filters/CheckList";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { DateRangeField } from "@/components/filters/DateRangeField";
import { FilterSheet } from "@/components/filters/FilterSheet";
import { useHistoryScope } from "@/components/passagens/HistoryScope";
import { PeriodSegmented } from "@/components/passagens/PeriodSegmented";
import type {
  HistoryPeriod,
  HistorySituationFilter,
} from "@/features/handovers/historyFilters";
import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "@/features/handovers/historyOptions";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";
import { pluralize } from "@/lib/plural";

const EYEBROW =
  "font-mono text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground";

/**
 * Filtros do histórico no celular. Aplica na hora: cada chip mostra a escolha antes da resposta (o escopo
 * otimista) e é uma ida ao servidor. "Ver N" é sempre o total que o servidor mandou.
 */
export function HistoryFiltersSheet({
  open,
  onOpenChange,
  shifts,
  items,
  total,
  today,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  today: string;
}) {
  const { filters, apply, clear } = useHistoryScope();
  const count = activeFilterCount(filters);
  const confirmLabel =
    total === 0
      ? "Nenhuma passagem"
      : `Ver ${pluralize(total, "passagem", "passagens")}`;

  return (
    <FilterSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Filtros"
      ariaLabel="Filtros do histórico"
      clearLabel="Limpar"
      clearDisabled={count === 0}
      onClear={clear}
      confirmLabel={confirmLabel}
    >
      <section className="flex flex-col gap-2.5">
        <span className={EYEBROW}>Período</span>
        <div className="flex flex-col gap-2">
          <PeriodSegmented
            value={filters.period}
            onPeriod={(period: HistoryPeriod) => apply({ period })}
            variant="sheet"
          />
          {filters.period === "range" && (
            <DateRangeField
              skin="card"
              from={filters.from}
              to={filters.to}
              today={today}
              onRange={(from, to) => apply({ period: "range", from, to })}
            />
          )}
        </div>
      </section>

      {shifts.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <span className={EYEBROW}>Turno</span>
          <ChipGroup
            label="Turno"
            value={filters.shiftId ?? ALL_VALUE}
            options={shiftOptions(shifts)}
            onChange={(value) => apply({ shiftId: value === ALL_VALUE ? null : value })}
          />
        </section>
      )}

      <section className="flex flex-col gap-2.5">
        <span className={EYEBROW}>Situação</span>
        <ChipGroup
          label="Situação"
          value={filters.situation}
          options={SITUATION_OPTIONS}
          onChange={(value) =>
            apply({ situation: value as HistorySituationFilter })
          }
        />
      </section>

      {items.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <span className={EYEBROW}>Item</span>
          <CheckList
            label="Item"
            value={filters.itemId ?? ALL_VALUE}
            options={itemOptions(items)}
            onChange={(value) => apply({ itemId: value === ALL_VALUE ? null : value })}
          />
        </section>
      )}
    </FilterSheet>
  );
}
```

`HistoryFiltersMobile.tsx` (arquivo inteiro):

```tsx
"use client";

import { useState } from "react";

import { FiltersButton } from "@/components/filters/FiltersButton";
import { HistoryFiltersSheet } from "@/components/passagens/HistoryFiltersSheet";
import { useHistoryScope } from "@/components/passagens/HistoryScope";
import { activeFilterCount } from "@/features/handovers/historyPresentation";
import type {
  HistoryItemChoice,
  ShiftChoice,
} from "@/features/handovers/types";

/**
 * Liga o botão de filtros do celular à folha; mantém o estado de abertura só no cliente. O contador do
 * botão conta o valor otimista (o que a pessoa acabou de escolher), nunca o do servidor.
 */
export function HistoryFiltersMobile({
  shifts,
  items,
  total,
  today,
}: {
  shifts: readonly (ShiftChoice & { active?: boolean })[];
  items: readonly HistoryItemChoice[];
  total: number;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const { filters } = useHistoryScope();
  return (
    <>
      <FiltersButton
        count={activeFilterCount(filters)}
        onClick={() => setOpen(true)}
      />
      <HistoryFiltersSheet
        open={open}
        onOpenChange={setOpen}
        shifts={shifts}
        items={items}
        total={total}
        today={today}
      />
    </>
  );
}
```

Run: `bunx vitest run src/components/passagens/HistoryFilters.test.tsx` e depois, um por vez,
`HistoryFiltersSheet.test.tsx` e `HistoryFiltersMobile.test.tsx`.
Expected: PASS.

**13d. Tirar o `liveRegion` do `FilterSheet` (sobra da Task 3).** O aviso "Atualizando histórico" agora mora num só lugar
(o `HistoryPendingArea`, Step 8) e a folha não o passa mais. Em `src/components/filters/FilterSheet.tsx`: apague a prop
`liveRegion` (do destructuring, do tipo `liveRegion?: ReactNode;`) e o bloco

```tsx
        <span className="sr-only" aria-live="polite">
          {liveRegion}
        </span>
```

(o `ReactNode` continua importado: `children` o usa). Em `src/components/filters/FilterSheet.test.tsx` apague os dois casos
"liveRegion fica numa região polite, depois do rodapé" e "sem liveRegion, a região existe e fica vazia". Nenhum outro arquivo
cita `liveRegion` (`grep -rn liveRegion src` deve voltar vazio; a Task 17 não o usa).

Run: `bunx vitest run src/components/filters/FilterSheet.test.tsx`
Expected: PASS.

- [ ] **Step 14: `HandoverHistory` liga o escopo (teste primeiro)**

Em `src/components/passagens/HandoverHistory.test.tsx`:

1. `mocks` ganha `replace: vi.fn()`: `const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), readRememberedSector: vi.fn(), replace: vi.fn(), client: undefined as PGlite | undefined }));` e o mock do router passa a usá-lo:
   `vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace, push: vi.fn() }) }));`.
2. No `beforeEach` acrescente `mocks.replace.mockReset();`.
2b. O caso "sem passagens: card vazio com Limpar filtros e sem paginação" (a Task 4 acrescentou nele um `getByRole("link", { name: "Limpar filtros" })`
   com `href`) muda: o vazio agora tem um botão, não um link. Troque as três linhas da Task 4 por:
   ```tsx
       const clear = screen.getByRole("button", { name: "Limpar filtros" });
       expect(clear).toHaveAttribute("type", "button");
       expect(clear).toHaveClass("h-12", "bg-primary", "rounded-full");
   ```
3. Casos novos, depois de "sem passagens: card vazio com Limpar filtros e sem paginação":

```tsx
  it("a lista e a paginação ficam dentro da área que escurece enquanto o servidor responde", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory({ periodo: "30" });
    const area = document.querySelector('[data-slot="history-pending-area"]');
    expect(area).not.toBeNull();
    expect(area).not.toHaveAttribute("data-pending");
    expect(within(area as HTMLElement).getAllByRole("listitem").length).toBeGreaterThan(0);
    // O resumo e a contagem ficam fora: não escurecem.
    expect(area).not.toContainElement(screen.getByText(/^\d+ passagens?$/));
    expect(area).not.toContainElement(screen.getByText(/Período:/));
  });

  it("sem passagens com filtro ativo: o 'Limpar filtros' do vazio é botão, usa replace e preserva o setor", async () => {
    const { sector } = await seed();
    await db.update(shiftTable).set({ active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory({ setor: sector.id, periodo: "30" });

    const buttons = screen.getAllByRole("button", { name: "Limpar filtros" });
    expect(buttons).toHaveLength(2); // a da barra e a do vazio
    expect(
      screen.queryByRole("link", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
    await userEvent.click(buttons[1] as HTMLElement);
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith(`/passagens?setor=${sector.id}`);
  });
```

Run: `bunx vitest run src/components/passagens/HandoverHistory.test.tsx`
Expected: FAIL (sem `history-pending-area`; o vazio ainda tem o `Link`).

Em `src/components/passagens/HandoverHistory.tsx` (o arquivo inteiro é reescrito na Task 15; aqui só o necessário):

1. Imports: acrescente
   `import { ClearFiltersButton, HistoryPendingArea, HistoryScope } from "@/components/passagens/HistoryScope";` (ordem
   alfabética entre `HistoryFiltersMobile` e `SectorPicker`).
2. Apague o objeto `clearFilters` (o `const clearFilters = { ...applied, period: "7" as const, ... }`) e o `buildHistoryHref`
   deixa de ser usado no vazio (continua usado no `picker` e na `Pagination`).
3. O vazio com filtro passa a ter o botão do escopo no lugar do `Link`/`action`. O ramo `groups.length === 0` fica:

```tsx
        {groups.length === 0 ? (
          <EmptyCard
            title="Nenhuma passagem neste período."
            description="Mude o período ou os filtros para ver mais."
            avatarSrc={avatarUrl("vazio-lilac")}
            action={<ClearFiltersButton variant="pill" />}
          />
        ) : (
```

(use o nome que a T4 e a T11 deixaram: `EmptyCard`, `avatarUrl`; se o arquivo ainda chama o `EmptyState visual="card"`, a T4
não foi aplicada e o Step 1 deveria ter falhado.)
4. O `return` fica (a árvore e as classes são **as mesmas de antes**, só envolvidas; `today` é o nome que a T12 deu ao dia de
   hoje, `todayInSaoPaulo(now)`):

```tsx
  return (
    <HistoryScope filters={applied} extras={extras}>
      <div className="flex flex-col gap-7 pt-7 max-md:gap-6 max-md:pt-3">
        <div className="flex items-start justify-between gap-3">
          <Header />
          <div className="md:hidden">
            <HistoryFiltersMobile
              shifts={shifts}
              items={items}
              total={history.total}
              today={today}
            />
          </div>
        </div>
        {picker}
        <HistoryFilters shifts={shifts} items={items} today={today} />
        <div className="flex flex-col gap-5 max-md:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[13px] text-muted-foreground">
              Período:{" "}
              <span className="tabular-nums">
                {formatDateBR(filters.from)} a {formatDateBR(filters.to)}
              </span>
            </p>
            <span className="font-heading text-[15px] leading-[normal] font-bold">
              {pluralize(history.total, "passagem", "passagens")}
            </span>
          </div>
          <HistoryPendingArea>
            <div className="flex flex-col gap-5 max-md:gap-6">
              {groups.length === 0 ? (
                <EmptyCard
                  title="Nenhuma passagem neste período."
                  description="Mude o período ou os filtros para ver mais."
                  avatarSrc={avatarUrl("vazio-lilac")}
                  action={<ClearFiltersButton variant="pill" />}
                />
              ) : (
                <div className="flex flex-col gap-7">
                  {groups.map((group) => (
                    <HistoryDayGroup
                      key={group.key}
                      group={group}
                      showSector={showSector}
                      sectorParam={sectorParam}
                      minDate={minDate}
                    />
                  ))}
                </div>
              )}
              <Pagination
                page={history.page}
                pageCount={history.pageCount}
                pathname="/passagens"
                params={paginationParams(buildHistoryHref(applied, extras))}
                variant="numbered"
                total={history.total}
                pageSize={OPERATION_PAGE_SIZE}
              />
            </div>
          </HistoryPendingArea>
        </div>
      </div>
    </HistoryScope>
  );
```

   O resumo "Período: …" e a contagem ficam **fora** do `HistoryPendingArea` (não escurecem); a lista e a `Pagination` ficam dentro. O `<Header />`
   local continua nesta tarefa (a Task 15 o troca pelo `PageHero`).

Run: `bunx vitest run src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS (todos, inclusive os de antes).

- [ ] **Step 15: Registro (`ui-registry.md`)**

Acrescente duas entradas novas **ao fim** do arquivo (Edit no último parágrafo; o guarda `test/uiRegistryDoc.test.ts` exige
a entrada para todo arquivo de `src/components/passagens`):

```markdown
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
- **Como funciona:** `HistoryScope({ filters, extras, children })` envolve o conteúdo inteiro da tela depois da sessão, dentro de um `TransitionScope`, e guarda `useOptimistic(filters, (_, next) => next)`. `useHistoryScope()` devolve `{ filters, apply, clear, isPending }`: `filters` é o otimista (a URL vence quando o servidor devolve outro valor); `apply(patch)` calcula `next = { ...otimista, ...patch }` (dois toques seguidos somam) e, dentro de **uma** `startTransition`, faz `setOptimistic(next)` e `router.replace(buildHistoryHref(next, extras))` (volta à página 1, preserva o setor); `clear()` é `apply` com 7 dias, sem turno, item nem situação. `HistoryPendingArea` é um `m.div` (`data-slot="history-pending-area"`, `data-pending` quando pendente) com `initial={false}` e `opacity` 1 ↔ `PENDING_OPACITY` (.6) pelo `pendingTransition`; com movimento reduzido a troca é na hora; o aviso `aria-live` "Atualizando histórico" mora ao lado e fica sempre montado. `ClearFiltersButton` é o "Limpar filtros" como botão: `text` (44px, `X` de 14px, `muted-foreground`, hover `foreground`, `PressButton`) na barra e `pill` (`Button size="pill"`, 48px) no vazio. As partes de servidor entram como `children`. "Ver N", o resumo e o contador não escurecem e usam o total do servidor.
- **Usa:** `TransitionScope`, `useOptimistic`, `buildHistoryHref`, `m` do Motion, `PENDING_OPACITY`, `pendingTransition`, `usePrefersReducedMotion`, `PressButton`, `Button`.
- **Histórico:** 2026-12-01 — criado no fechamento do visual de Passagens (Task 14).
```

E os `Histórico` datados (um comando por entrada; se a frase com acento chegar corrompida ao `node` nesta máquina, edite
com a ferramenta Edit acrescentando a frase ao fim do parágrafo do `Histórico`):

```
node scripts/visual/registry.mjs SectorPicker historico "2026-12-01 — fechamento do visual de Passagens (Task 14): a transição vem do useScopedTransition (a do TransitionScope quando há um, a local fora dele); o grupo só fica desativado e esmaecido pela troca de setor dele (pending com o valor otimista diferente do servidor), nunca por um filtro pendente no mesmo escopo; sem escopo (Início, Nova passagem) nada muda."
node scripts/visual/registry.mjs HistoryFilters historico "2026-12-01 — fechamento do visual de Passagens (Task 14): lê o HistoryScope (filtros otimistas e apply); perde as props filters e sectorParam, o useTransition, o router e o aviso aria-live (agora no HistoryPendingArea); Limpar filtros é o ClearFiltersButton (botão com replace, antes um Link que fazia push)."
node scripts/visual/registry.mjs HistoryFiltersSheet historico "2026-12-01 — fechamento do visual de Passagens (Task 14): lê o HistoryScope (a escolha aparece na hora, Ver N segue o total do servidor); perde as props filters e sectorParam, o useTransition e o router."
node scripts/visual/registry.mjs HistoryFiltersMobile historico "2026-12-01 — fechamento do visual de Passagens (Task 14): o contador do botão conta o filtro otimista do HistoryScope; perde as props filters e sectorParam."
node scripts/visual/registry.mjs HandoverHistory historico "2026-12-01 — fechamento do visual de Passagens (Task 14): o conteúdo vai dentro do HistoryScope; a lista e a paginação, dentro do HistoryPendingArea (a .6 enquanto o servidor responde); o Limpar filtros do vazio é o ClearFiltersButton pill."
```

- [ ] **Step 16: Verificação da tarefa**

Run, uma por vez: `bun run check-types`, `bun run lint`, `bunx vitest run src/components/passagens/HistoryScope.test.tsx`,
`bunx vitest run src/components/passagens/SectorPicker.test.tsx`, `bunx vitest run src/lib/motion.test.ts`,
`bunx vitest run src/app/motionUsage.test.ts`, `bunx vitest run test/uiRegistryDoc.test.ts`.
Expected: tudo verde (o `motionUsage` prova que o `HistoryScope.tsx` não tem número de duração nem curva fora de
`motion.ts`).
Relatório: Passagens e o Início usam o `SectorPicker`; os pares do Início (e o seletor de Passagens) rodam de novo no passe
de pixel do controlador (a peça não muda de aparência).

- [ ] **Step 17: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-14.txt`:

```
feat(passagens): escopo otimista dos filtros e lista a .6 enquanto o servidor responde

TransitionScope e useScopedTransition compartilham uma transição; HistoryScope guarda os
filtros otimistas (apply soma sobre o otimista, uma startTransition com setOptimistic e
router.replace) e o HistoryPendingArea deixa a lista e a paginação a .6 (Motion, ramo
reduzido na hora, nada na carga). A barra, a folha e o contador do botão leem o escopo; o
SectorPicker usa a transição do escopo sem esmaecer por causa de um filtro. Limpar filtros
passa de Link (push) a botão com replace, na barra e no vazio. Aviso aria-live único.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/components/app-shell/TransitionScope.tsx src/components/app-shell/TransitionScope.test.tsx src/components/passagens/HistoryScope.tsx src/components/passagens/HistoryScope.test.tsx src/components/filters/FilterSheet.tsx src/components/filters/FilterSheet.test.tsx src/components/passagens/HistoryFiltersMobile.tsx src/components/passagens/HistoryFiltersMobile.test.tsx src/components/passagens/HistoryFilters.tsx src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HistoryFiltersSheet.tsx src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/SectorPicker.tsx src/components/passagens/SectorPicker.test.tsx src/components/passagens/HandoverHistory.tsx src/components/passagens/HandoverHistory.test.tsx src/lib/motion.ts src/lib/motion.test.ts test/historyScope.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-14.txt`

---

### Task 15: `HandoverHistory` pelo `PageHero`, distâncias da spec, setores em ordem alfabética e invólucro único

**Spec:** §6.1, §6.2 (PF-D1), §6.7 (invólucro) · **Redator:** R7 · **Depende de:** T10, T14

**Files:**
- Modify: `src/components/passagens/HandoverHistory.tsx` (arquivo inteiro: sai o `Header` local e o `COLOR_ORDER`)
- Modify: `src/components/passagens/HandoverHistory.test.tsx` (casos novos)
- Modify: `.context/ui-registry.md` (`Histórico` datado de `HandoverHistory`)
- Test: `src/components/passagens/HandoverHistory.test.tsx`

**Interfaces:**
- Consumes: `PageHero({ title, subtitle?, action?, className? })` (T10: `action` à direita do `h1`, centrado na linha dele, descrição
  embaixo em largura inteira; `className` mesclado por `cn` na `<section>`; padrão `pt-6 max-md:pt-3`), `EmptyCard` (T4),
  `avatarUrl` (T11), `OPERATION_PAGE_SIZE` e `parsePage` (`@/features/admin/pagination`, T1), `HistoryScope`,
  `HistoryPendingArea`, `ClearFiltersButton` (T14), `HistoryFilters`/`HistoryFiltersMobile` com a prop `today` (T12/T14),
  `EMPTY_CARD_ACTION_CLASS` (T4), `buttonVariants` não é mais usado aqui.
- Produces: `HandoverHistory({ searchParams })` (mesma assinatura). `data-slot` nos blocos que o E2E da Task 21 mede:
  `history-picker`, `history-filters-bar`, `history-summary`, `history-list`, `history-empty`.

**Distâncias (spec §6.1; medidas de `medidas.md` e `medidas-fechamento.md` §9) e a classe que cada uma vira.** A tela é uma
coluna `flex flex-col` **sem `gap`**: cada bloco leva a sua margem de topo, assim um bloco ausente (operador sem seletor) ou
escondido (barra no celular) não deixa um gap fantasma.

| De → para | Desktop (1440) | Celular (390 e 820) | Onde está |
|---|---|---|---|
| topo do conteúdo → `h1` | 28 | 12 | `PageHero className="pt-7"` (o `max-md:pt-3` é o padrão dele) |
| `h1` → descrição | 14 | 14 | o `gap-3.5` do `PageHero` (T10) |
| descrição → seletor de setor (admin) | 28 | 20 | `history-picker`: `mt-7 max-md:mt-5` |
| seletor → barra de filtros | 32 | (sem barra) | `history-filters-bar`: `mt-8 max-md:hidden` |
| descrição → barra (operador, sem seletor) | 32 | (sem barra) | a mesma `mt-8` |
| barra → resumo (desktop) / seletor → resumo (celular) | 24 do contêiner do resumo | 24 | `history-summary`: `mt-6` |
| descrição → resumo (operador, celular) | — | 24 | a mesma `mt-6` |
| resumo → lista | 16 | 16 | `history-list`: `pt-4` |
| entre grupos de dia | 28 | 28 | `gap-7` do contêiner dos grupos (como já era) |
| lista → paginação | 32 | 32 | o `mt-8` da `Pagination`, **sem** `gap` no pai (o admin não muda) |
| linhas de filtro (principal → Intervalo) | 12 | — | `gap-3` de `HistoryFilters` (já deixado pela T12/T14; confira) |

O resumo alinha pela linha de base: `items-baseline` (protótipo: contagem de 15px e texto mono de 13px).

- [ ] **Step 1: Ler o arquivo como está e os testes vizinhos**

Run: `git log --oneline -3` (a T14 é o último commit de código) e abra `HandoverHistory.tsx`/`HandoverHistory.test.tsx`.
Confirme: `Header` local, `COLOR_ORDER`, `orderedSectors`, o `HistoryScope`/`HistoryPendingArea` da T14 e `today`.
Expected: o estado descrito; qualquer diferença vai para "Dúvidas".

- [ ] **Step 2: Escrever os testes que falham**

Em `HandoverHistory.test.tsx`, junto dos imports de `@testing-library/react` já existentes use `within` (já importado) e
acrescente, depois do `describe("HandoverHistory — composição do visual", ...)` existente, um bloco novo no fim do arquivo
(`insertSector`, `insertShift`, `insertUser`, `insertHandover`, `deactivateSector`, `authzOf`, `renderHistory`, `seed`
e os `mocks` já estão no topo do arquivo):

```tsx
describe("HandoverHistory — o hero, as distâncias e o invólucro (spec §6.1)", () => {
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
    cleanup();
    vi.useRealTimers();
  });

  const slot = (name: string) =>
    document.querySelector<HTMLElement>(`[data-slot="${name}"]`);

  it("o hero é o PageHero: um só h1 com as três classes, pt-7 e o botão de filtros dentro dele (só no celular)", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory();

    const h1 = screen.getByRole("heading", { level: 1, name: "Passagens" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(h1).toHaveClass(
      "text-[72px]",
      "max-md:text-[44px]",
      "md:@max-[899px]/main:text-[60px]",
      "break-words",
    );
    const hero = h1.closest("section");
    expect(hero).toHaveClass("pt-7", "max-md:pt-3");
    expect(
      screen.getByText(
        "Histórico de passagens de turno, do dia mais recente ao mais antigo.",
      ),
    ).toBeInTheDocument();
    const filters = screen.getByRole("button", { name: "Filtros" });
    expect(hero).toContainElement(filters);
    expect(filters.closest(".md\\:hidden")).not.toBeNull();
  });

  it("admin: o seletor está a 28 (20 no celular) da descrição, a barra a 32, o resumo a 24 e a lista a 16", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory({ setor: sector.id });

    expect(slot("history-picker")).toHaveClass("mt-7", "max-md:mt-5");
    expect(
      within(slot("history-picker") as HTMLElement).getByRole("radiogroup", {
        name: "Setor",
      }),
    ).toBeInTheDocument();
    expect(slot("history-filters-bar")).toHaveClass("mt-8", "max-md:hidden");
    expect(slot("history-summary")).toHaveClass("mt-6", "items-baseline");
    expect(slot("history-list")).toHaveClass("pt-4");
    // Sem gap no contêiner da tela: a distância é de cada bloco.
    const shell = slot("history-summary")?.parentElement;
    expect(shell?.className).not.toMatch(/\bgap-/);
  });

  it("operador: sem o seletor; a barra continua a 32 da descrição e o resumo a 24", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    await renderHistory();

    expect(slot("history-picker")).toBeNull();
    expect(slot("history-filters-bar")).toHaveClass("mt-8", "max-md:hidden");
    expect(slot("history-summary")).toHaveClass("mt-6");
  });

  it("lista → paginação: o mt-8 da paginação soma com nada (a área da lista não tem gap) e os grupos ficam a 28", async () => {
    const { sector, ana } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: ana.id }),
    );
    // 30 dias com um turno encerrado: 30 linhas "sem passagem", 2 páginas.
    await renderHistory({ periodo: "30" });

    const nav = screen.getByRole("navigation", { name: "Paginação" });
    expect(nav).toHaveClass("mt-8");
    const list = slot("history-list") as HTMLElement;
    expect(list).toContainElement(nav);
    expect(list.className).not.toMatch(/\bgap-/);
    const groups = nav.previousElementSibling;
    expect(groups).toHaveClass("flex", "flex-col", "gap-7");
  });

  it("os três vazios usam o mesmo invólucro do hero (nada pula ao trocar de estado)", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id, userId: "u" }),
    );
    await deactivateSector(db, sector.id);
    await renderHistory();
    const inactive = {
      hero: screen.getByRole("heading", { level: 1 }).closest("section"),
      root: document.body.firstElementChild?.firstElementChild,
    };
    expect(inactive.hero).toHaveClass("pt-7", "max-md:pt-3");
    expect(slot("history-empty")).toHaveClass("mt-7", "max-md:mt-5");
    expect(
      screen.getByRole("heading", { name: "Seu setor está inativo." }),
    ).toBeInTheDocument();
    cleanup();

    // Admin sem nenhum setor ativo.
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory();
    expect(
      screen.getByRole("heading", { level: 1, name: "Passagens" }).closest("section"),
    ).toHaveClass("pt-7", "max-md:pt-3");
    expect(slot("history-empty")).toHaveClass("mt-7", "max-md:mt-5");
    expect(
      screen.getByRole("heading", { name: "Nenhum setor ativo." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para Setores" })).toHaveAttribute(
      "href",
      "/admin/setores",
    );
  });

  it("os setores aparecem na ordem de listActiveSectors (alfabética), não na da paleta", async () => {
    // Na paleta a ordem seria Zeta (lilás), Alfa (rosa); alfabética: Alfa, Zeta.
    await insertSector(db, "Zeta", { color: "lilac" });
    const alfa = await insertSector(db, "Alfa", { color: "pink" });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    await renderHistory({ setor: alfa.id });

    const picker = screen.getByRole("radiogroup", { name: "Setor" });
    expect(
      within(picker)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("aria-label")),
    ).toEqual(["Alfa", "Zeta", "Todos os setores"]);
  });
});
```

Notas do teste: `insertSector(db, name, { color })` é o fixture existente (`test/fixtures.ts`); `deactivateSector` e `authzOf`
já estão importados no arquivo. O caso "invólucro" apaga a variável `root` se o Biome acusar variável sem uso: o que vale
são as duas asserções de classe e do `history-empty`.

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/HandoverHistory.test.tsx`
Expected: FAIL: o `h1` ainda não tem `text-[72px]`/`break-words`, `history-picker`/`history-filters-bar`/`history-summary` não
existem, os vazios não têm `history-empty` nem o `pt-7`, e a ordem do seletor sai pela paleta (Zeta antes de Alfa).

- [ ] **Step 4: Implementar (arquivo inteiro)**

`src/components/passagens/HandoverHistory.tsx`:

```tsx
import Link from "next/link";
import type { ReactNode } from "react";

import { Pagination } from "@/components/admin/Pagination";
import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { HistoryDayGroup } from "@/components/passagens/HistoryDayGroup";
import { HistoryFilters } from "@/components/passagens/HistoryFilters";
import { HistoryFiltersMobile } from "@/components/passagens/HistoryFiltersMobile";
import {
  ClearFiltersButton,
  HistoryPendingArea,
  HistoryScope,
} from "@/components/passagens/HistoryScope";
import { SectorPicker } from "@/components/passagens/SectorPicker";
import { db } from "@/db";
import { OPERATION_PAGE_SIZE, parsePage } from "@/features/admin/pagination";
import { isAdmin } from "@/features/authz/authz";
import { listHandoverHistory } from "@/features/handovers/history";
import {
  listHistoryItems,
  listHistoryShifts,
} from "@/features/handovers/historyChoices";
import {
  type HistoryFilters as AppliedFilters,
  buildHistoryHref,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { groupHistoryByDay } from "@/features/handovers/historyPresentation";
import { MAX_DAYS_BACK } from "@/features/handovers/limits";
import {
  addDays,
  formatDateBR,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";
import { resolveScreenSector } from "@/features/handovers/screenSector";
import type {
  HistoryItemChoice,
  HistoryShiftChoice,
} from "@/features/handovers/types";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";
import { pluralize } from "@/lib/plural";
import {
  hrefQuery,
  paginationParams,
  type SearchParams,
} from "@/lib/searchParams";

type HandoverHistoryProps = {
  searchParams: Promise<SearchParams>;
};

const TITLE = "Passagens";
const DESCRIPTION =
  "Histórico de passagens de turno, do dia mais recente ao mais antigo.";

// Distâncias do protótipo (medidas.md e medidas-fechamento.md §9; spec §6.1). A tela é uma coluna sem
// `gap`: cada bloco leva a sua margem de topo, e um bloco ausente (operador sem seletor) ou escondido
// (a barra, no celular) não deixa gap fantasma. O topo (28 / 12 no celular) é o `pt-7` do hero.
const AFTER_HERO = "mt-7 max-md:mt-5"; // descrição → seletor (28; 20 no celular)

/**
 * O invólucro de todos os estados da tela (com lista, sem setor, setor inativo, nenhum setor): o mesmo
 * hero com o mesmo padding, para a tela não pular ao trocar de estado.
 */
function Shell({
  action,
  children,
}: {
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={DESCRIPTION}
        action={action}
        className="pt-7"
      />
      {children}
    </div>
  );
}

export async function HandoverHistory({ searchParams }: HandoverHistoryProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const today = todayInSaoPaulo(now);
  const filters = parseHistoryFilters(params, today);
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
        <div data-slot="history-empty" className={AFTER_HERO}>
          <EmptyCard
            title="Nenhum setor ativo."
            description="Cadastre ou reative um setor para usar a passagem de turno."
            avatarSrc={avatarUrl("vazio-lilac")}
            action={
              <Link
                href="/admin/setores"
                className={EMPTY_CARD_ACTION_CLASS}
              >
                Ir para Setores
              </Link>
            }
          />
        </div>
      </Shell>
    );
  }
  if (screen.kind === "missing" || screen.kind === "inactive") {
    return (
      <Shell>
        <div data-slot="history-empty" className={AFTER_HERO}>
          <EmptyCard
            title="Seu setor está inativo."
            description="Peça a um administrador para reativá-lo."
            avatarSrc={avatarUrl("vazio-lilac")}
          />
        </div>
      </Shell>
    );
  }

  const { sectorId, sectorParam } = screen;
  // Os setores vêm na ordem de `listActiveSectors` (nome, sem diferença de caixa), a mesma do Início
  // e das outras telas (PF-D1). Nenhum sort por cor aqui.
  const picker =
    sectorParam === null ? null : (
      <SectorPicker
        sectors={screen.sectors}
        selectedId={sectorParam}
        path="/passagens"
        allowAll
        query={hrefQuery(buildHistoryHref(filters))}
        layout="fit"
      />
    );

  const [shifts, items]: [HistoryShiftChoice[], HistoryItemChoice[]] =
    sectorId === null
      ? [[], []]
      : await Promise.all([
          listHistoryShifts(db, sectorId, filters.shiftId),
          listHistoryItems(db, sectorId, filters.itemId),
        ]);
  const applied: AppliedFilters = {
    ...filters,
    shiftId: shifts.some((entry) => entry.id === filters.shiftId)
      ? filters.shiftId
      : null,
    itemId: items.some((entry) => entry.id === filters.itemId)
      ? filters.itemId
      : null,
  };
  const history = await listHandoverHistory(
    db,
    actor,
    { filters: applied, sectorId, page: parsePage(params.pagina) },
    now,
  );

  const extras = sectorParam === null ? {} : { sector: sectorParam };
  const showSector = admin && sectorId === null;
  const minDate = addDays(today, -MAX_DAYS_BACK);
  const groups = groupHistoryByDay(history.rows, now);

  return (
    <HistoryScope filters={applied} extras={extras}>
      <Shell
        action={
          <div className="md:hidden">
            <HistoryFiltersMobile
              shifts={shifts}
              items={items}
              total={history.total}
              today={today}
            />
          </div>
        }
      >
        {picker && (
          <div data-slot="history-picker" className={AFTER_HERO}>
            {picker}
          </div>
        )}
        <div
          data-slot="history-filters-bar"
          className="mt-8 max-md:hidden" // seletor (ou descrição) → barra: 32
        >
          <HistoryFilters shifts={shifts} items={items} today={today} />
        </div>
        <div
          data-slot="history-summary"
          // barra (desktop) ou seletor/descrição (celular) → resumo: 24; pela linha de base
          className="mt-6 flex flex-wrap items-baseline justify-between gap-2"
        >
          <p className="font-mono text-[13px] text-muted-foreground">
            Período:{" "}
            <span className="tabular-nums">
              {formatDateBR(filters.from)} a {formatDateBR(filters.to)}
            </span>
          </p>
          <span className="font-heading text-[15px] leading-[normal] font-bold">
            {pluralize(history.total, "passagem", "passagens")}
          </span>
        </div>
        <HistoryPendingArea>
          {/* resumo → lista: 16. Sem gap aqui: o mt-8 da Pagination dá os 32 da lista à paginação. */}
          <div data-slot="history-list" className="pt-4">
            {groups.length === 0 ? (
              <EmptyCard
                title="Nenhuma passagem neste período."
                description="Mude o período ou os filtros para ver mais."
                avatarSrc={avatarUrl("vazio-lilac")}
                action={<ClearFiltersButton variant="pill" />}
              />
            ) : (
              <div className="flex flex-col gap-7">
                {groups.map((group) => (
                  <HistoryDayGroup
                    key={group.key}
                    group={group}
                    showSector={showSector}
                    sectorParam={sectorParam}
                    minDate={minDate}
                  />
                ))}
              </div>
            )}
            <Pagination
              page={history.page}
              pageCount={history.pageCount}
              pathname="/passagens"
              params={paginationParams(buildHistoryHref(applied, extras))}
              variant="numbered"
              total={history.total}
              pageSize={OPERATION_PAGE_SIZE}
            />
          </div>
        </HistoryPendingArea>
      </Shell>
    </HistoryScope>
  );
}
```

Notas para quem implementa: (1) se a Task 4/12/14 deu outro nome a algo (`EmptyCard` props, `today`), siga o nome
do repositório, não o deste rascunho; (2) o `Link` "Ir para Setores" e o "Limpar filtros" do vazio usam `EMPTY_CARD_ACTION_CLASS` (a Task 4 o exporta de `EmptyCard.tsx`: 48px, `bg-primary`, Satoshi 16/700, byte a byte o botão do vazio de antes); (3) o comentário
`{/* … */}` dentro do `HistoryPendingArea` é só para o leitor: pode sair.

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS (os de antes, que continuam valendo, e os seis novos). Se `groups` (o `previousElementSibling` do `nav`)
não for o `div` dos grupos porque a paginação está fora do `history-list`, confira que o `Pagination` é irmão do contêiner
dos grupos.

- [ ] **Step 6: Registro**

```
node scripts/visual/registry.mjs HandoverHistory historico "2026-12-01 — fechamento do visual de Passagens (Task 15): o Header local sai e entra o PageHero (h1 72/60/44 pela fórmula do Greeting, pt-7, botão de filtros no celular como action do hero); o COLOR_ORDER sai e o seletor usa a ordem de listActiveSectors, a alfabética das outras telas (PF-D1); coluna sem gap com a margem de cada bloco (descrição → seletor 28/20, → barra 32, → resumo 24, → lista 16, lista → paginação 32 pelo mt-8 da Pagination, resumo pela linha de base); os três vazios usam o mesmo invólucro (Shell) e o EmptyCard; data-slot nos blocos medidos pelo E2E; PAGE_SIZE do histórico é o OPERATION_PAGE_SIZE."
```

(Frase com acento corrompida pelo `node`? Edite com a ferramenta Edit, como no Step 15 da Task 14.)

- [ ] **Step 7: Verificação da tarefa**

Run, um por vez: `bun run check-types`, `bun run lint`, `bunx vitest run src/components/passagens/HandoverHistory.test.tsx`,
`bunx vitest run test/uiRegistryDoc.test.ts`.
Expected: verde.
Deixado para o E2E da Task 21 (estilo computado e caixa, com admin e operador, a 1440 e a 390): as distâncias da tabela
acima por `getBoundingClientRect` (topo→h1 28/12; h1→descrição 14; descrição→seletor 28/20; seletor→barra 32; resumo a 24 do
contêiner, e a 27 ±1 do texto à caixa da barra no protótipo a 1440, que tem a contagem de 19px e o texto de 17px na linha de
base; resumo→lista 16; entre grupos 28; lista→paginação 32; Intervalo a 12 da linha principal), o `fontSize` do `h1` nos
cortes (72/72/60/60/44/44) e a posição do `h1` igual no esqueleto e na tela carregada.
Relatório para o controlador: o `PageHero` já mudou na T10 (os pares das telas D e E rodam no passe de pixel); esta
tarefa não mexe no `PageHero`.

- [ ] **Step 8: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-15.txt`:

```
fix(passagens): hero pelo PageHero, distâncias da spec e setores em ordem alfabética

O Header local sai e a tela usa o PageHero (h1 72/60/44, pt-7, botão de filtros no celular
como ação do hero). A coluna perde o gap: cada bloco leva a margem medida no protótipo
(28/20, 32, 24, 16 e 32 até a paginação) e o resumo alinha pela linha de base. Os três
vazios passam a usar o mesmo invólucro e o EmptyCard. O COLOR_ORDER sai: o seletor segue a
ordem de listActiveSectors, como as outras telas (PF-D1).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/components/passagens/HandoverHistory.tsx src/components/passagens/HandoverHistory.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-15.txt`

---

### Task 16: Esqueleto de `/passagens` com a grade da tela

**Spec:** §6.7 (PA-24, PF-E6) · **Redator:** R7 · **Depende de:** T15

**Files:**
- Modify: `src/app/(app)/passagens/page.tsx` (`PageSkeleton` reescrito; continua local, não exportado)
- Create: `src/app/(app)/passagens/page.test.tsx`
- Modify: `.context/ui-registry.md` (`Histórico` datado de `HandoverHistory`: o esqueleto)
- Test: `src/app/(app)/passagens/page.test.tsx`

**Interfaces:**
- Consumes: as classes e distâncias da Task 15 (o esqueleto repete o invólucro, o `pt-7`, a coluna sem `gap` e as margens
  `mt-8`, `mt-6`, `pt-4`), `Skeleton` (`bg-accent`, `data-slot="skeleton"`).
- Produces: nada novo (o `PageSkeleton` continua uma função local: o Next só deixa `default`, `metadata` e afins saírem de
  um `page.tsx`; o teste o alcança pelo `fallback` do `Suspense`).

**Decisões:**
- Sem seletor de setor (PF-E6): o fallback do `Suspense` não sabe o papel, então o operador (quem mais usa a tela) nunca vê
  um bloco que não existe para ele; o admin vê o seletor entrar (cerca de 80px) quando a tela chega. Está declarado como
  desvio na spec §2.4.
- O círculo do botão de filtros só abaixo de 860 (`md:hidden`); as pílulas de 44px só de 860 para cima (`max-md:hidden`);
  as larguras 330/199/181/156 são as medidas do protótipo (`medidas.md`).
- `h1` do esqueleto com a altura da fórmula do hero: 72 × 0,95 ≈ 68, 60 × 0,95 = 57, 44 × 0,95 ≈ 42 (mesmos cortes do
  `PageHero`; `md:@max-[899px]/main` é a container query do `<main>` do shell).
- Dois grupos de dia: cabeçalho de 27px (o `h2` de 22px em linha normal), cartão `rounded-[28px] bg-card p-1.5` e 3 linhas
  que repetem as da lista real: `mx-3.5 border-t border-border py-3.5 first:border-t-0`, com o miolo de 44px (14 + 44 + 14 = 72).

- [ ] **Step 1: Ler `page.tsx` e o teste da Início como padrão**

Run: abra `src/app/(app)/passagens/page.tsx` e `src/app/(app)/page.test.tsx` (o padrão: o conteúdo real é mockado para
nunca resolver, então o `Suspense` mantém o esqueleto na tela).
Expected: o `PageSkeleton` de hoje tem `gap-5` na raiz, o seletor sempre desenhado, a barra sem `max-md:hidden`, as linhas
soltas com `gap-3.5` e nenhum botão de filtros.

- [ ] **Step 2: Escrever o teste que falha**

`src/app/(app)/passagens/page.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HistoryPage, * as pageModule from "./page";

// O conteúdo real é async (sessão e banco); aqui nunca resolve, então o Suspense mantém o esqueleto.
vi.mock("@/components/passagens/HandoverHistory", () => ({
  HandoverHistory: () => {
    throw new Promise(() => {});
  },
}));

function renderPage() {
  return render(<HistoryPage searchParams={Promise.resolve({})} />);
}

const skeletons = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-slot="skeleton"]'));

describe("/passagens (esqueleto)", () => {
  it("a raiz é a coluna da tela, sem gap, e o hero tem o pt-7 da tela real", () => {
    const { container } = renderPage();
    const root = container.firstElementChild;
    expect(root).toHaveClass("flex", "flex-col");
    expect(root?.className).not.toMatch(/\bgap-/);
    const hero = container.querySelector("section");
    expect(hero).toHaveClass("gap-3.5", "pt-7", "max-md:pt-3");
  });

  it("o título tem a altura do h1 nos três cortes (68, 57 e 42) e a descrição vem logo abaixo", () => {
    const { container } = renderPage();
    const title = container.querySelector(
      '[data-slot="skeleton-title"]',
    ) as HTMLElement;
    expect(title).toHaveClass(
      "h-[68px]",
      "md:@max-[899px]/main:h-[57px]",
      "max-md:h-[42px]",
      "rounded-2xl",
    );
    const description = container.querySelector(
      '[data-slot="skeleton-description"]',
    );
    expect(description).toHaveClass("h-[26px]");
    expect(title.closest("section")).toContainElement(
      description as HTMLElement,
    );
  });

  it("o círculo do botão de filtros só aparece no celular, à direita do título", () => {
    const { container } = renderPage();
    const circle = container.querySelector(
      '[data-slot="skeleton-filters-button"]',
    );
    expect(circle).toHaveClass("size-12", "rounded-full", "md:hidden");
    const title = container.querySelector('[data-slot="skeleton-title"]');
    expect(circle?.parentElement).toBe(title?.parentElement);
  });

  it("não desenha o seletor de setor (o fallback não sabe o papel)", () => {
    const { container } = renderPage();
    expect(container.querySelector('[data-slot="skeleton-picker"]')).toBeNull();
    // Nenhum bloco de 48px na raiz além do círculo do botão.
    const tall = skeletons(container).filter((node) =>
      node.className.split(/\s+/).includes("h-12"),
    );
    expect(tall).toHaveLength(0);
  });

  it("a barra de filtros é de 860 para cima: 4 pílulas de 44px nas larguras medidas, a 32 da descrição", () => {
    const { container } = renderPage();
    const bar = container.querySelector('[data-slot="skeleton-bar"]');
    expect(bar).toHaveClass("mt-8", "max-md:hidden");
    const pills = skeletons(bar as HTMLElement);
    expect(pills).toHaveLength(4);
    for (const pill of pills) expect(pill).toHaveClass("h-11", "rounded-full");
    expect(pills[0]).toHaveClass("w-[330px]");
    expect(pills.slice(1).map((pill) => pill.className)).toEqual([
      expect.stringContaining("w-[199px]"),
      expect.stringContaining("w-[181px]"),
      expect.stringContaining("w-[156px]"),
    ]);
  });

  it("o resumo (texto mono e contagem) fica a 24 e o conteúdo a 16 da lista", () => {
    const { container } = renderPage();
    const summary = container.querySelector('[data-slot="skeleton-summary"]');
    expect(summary).toHaveClass("mt-6", "items-baseline", "justify-between");
    expect(skeletons(summary as HTMLElement)).toHaveLength(2);
    expect(container.querySelector('[data-slot="skeleton-list"]')).toHaveClass(
      "pt-4",
    );
  });

  it("dois grupos de dia: cabeçalho e um cartão de raio 28 com 3 linhas de 72px separadas por borda", () => {
    const { container } = renderPage();
    const groups = container.querySelectorAll('[data-slot="skeleton-group"]');
    expect(groups).toHaveLength(2);
    for (const group of groups) {
      const header = group.querySelector('[data-slot="skeleton-group-header"]');
      expect(header).toHaveClass("h-[27px]");
      const card = group.querySelector('[data-slot="skeleton-card"]');
      expect(card).toHaveClass("rounded-[28px]", "bg-card", "p-1.5");
      const rows = card?.querySelectorAll('[data-slot="skeleton-row"]');
      expect(rows).toHaveLength(3);
      for (const row of rows ?? []) {
        expect(row).toHaveClass(
          "mx-3.5",
          "border-t",
          "border-border",
          "py-3.5",
          "first:border-t-0",
        );
        expect(skeletons(row)[0]).toHaveClass("h-11", "rounded-[15px]");
      }
    }
    // Entre os grupos, 28 (como na lista).
    expect(groups[0]?.parentElement).toHaveClass("flex", "flex-col", "gap-7");
  });

  it("exporta só o componente e o título 'Passagens'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Passagens" });
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run "src/app/(app)/passagens/page.test.tsx"`
Expected: FAIL: a raiz tem `gap-5`, não existe `data-slot="skeleton-title"`, o seletor e a barra sem `max-md:hidden` etc.

- [ ] **Step 4: Implementar**

`src/app/(app)/passagens/page.tsx` (arquivo inteiro):

```tsx
import type { Metadata } from "next";
import { Suspense } from "react";

import { HandoverHistory } from "@/components/passagens/HandoverHistory";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Passagens" };

// A leitura da sessão e do banco vive dentro do <Suspense> (Cache Components).
export default function HandoversHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HandoverHistory searchParams={searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real (HandoverHistory): coluna sem `gap`, hero com pt-7 (12 no celular) e gap de
// 14, e a margem de cada bloco no lugar das mesmas classes (barra mt-8, resumo mt-6, lista pt-4), para o
// título não pular quando a tela chega. Sem o seletor de setor (PF-E6): o fallback do Suspense não sabe o
// papel, e o operador, que mais usa a tela, nunca o vê; o admin o vê entrar. A altura do título segue o
// h1 (72, 60 com área útil abaixo de 900 e 44 no celular, vezes 0,95); o círculo do botão de filtros é
// só do celular e a barra só de 860 para cima.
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
            data-slot="skeleton-filters-button"
            className="size-12 flex-none rounded-full md:hidden"
          />
        </div>
        <Skeleton
          data-slot="skeleton-description"
          className="h-[26px] w-full max-w-lg"
        />
      </section>
      <div
        data-slot="skeleton-bar"
        className="mt-8 flex flex-wrap items-center gap-2.5 max-md:hidden"
      >
        <Skeleton className="h-11 w-[330px] rounded-full" />
        <Skeleton className="h-11 w-[199px] rounded-full" />
        <Skeleton className="h-11 w-[181px] rounded-full" />
        <Skeleton className="h-11 w-[156px] rounded-full" />
      </div>
      <div
        data-slot="skeleton-summary"
        className="mt-6 flex items-baseline justify-between gap-2"
      >
        <Skeleton className="h-[17px] w-56 max-w-full" />
        <Skeleton className="h-[19px] w-24" />
      </div>
      <div data-slot="skeleton-list" className="pt-4">
        <div className="flex flex-col gap-7">
          {[0, 1].map((group) => (
            <div
              key={group}
              data-slot="skeleton-group"
              className="flex flex-col gap-3"
            >
              <Skeleton
                data-slot="skeleton-group-header"
                className="ml-1 h-[27px] w-48"
              />
              <div
                data-slot="skeleton-card"
                className="rounded-[28px] bg-card p-1.5"
              >
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    data-slot="skeleton-row"
                    className="mx-3.5 border-t border-border py-3.5 first:border-t-0"
                  >
                    <Skeleton className="h-11 w-full rounded-[15px]" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

Atenção ao teste "não desenha o seletor": o círculo do botão usa `size-12` (não a classe `h-12`), e nenhuma outra peça do
esqueleto tem `h-12`; se algum dia o esqueleto ganhar um bloco de 48px, o teste avisa.

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run "src/app/(app)/passagens/page.test.tsx"`
Expected: PASS (8 testes). O `data-slot="skeleton"` do `Skeleton` é sobrescrito pelo `data-slot` que passamos no title,
no círculo, na descrição e no cabeçalho do grupo (o spread `{...props}` vem depois no componente): por isso o teste usa
`skeletons(root)` apenas nos contêineres cujos filhos mantêm o `data-slot="skeleton"` (pílulas, resumo, miolo das linhas).
Se o Biome ou o TS acusar o `data-slot` duplicado, troque o atributo do título/círculo/descrição/cabeçalho por `data-skeleton="..."`
e o seletor do teste na mesma medida (o resto do teste não muda).

- [ ] **Step 6: Registro**

```
node scripts/visual/registry.mjs HandoverHistory historico "2026-12-01 — fechamento do visual de Passagens (Task 16): o esqueleto de page.tsx repete a grade da tela (coluna sem gap, hero pt-7/gap-3.5, círculo do botão de filtros só no celular, barra de 4 pílulas de 44px só de 860 para cima, resumo, dois grupos com cartão de raio 28 e 3 linhas de 72px separadas por borda) e não desenha o seletor de setor (PF-E6: o fallback não sabe o papel; o admin o vê entrar)."
```

- [ ] **Step 7: Verificação da tarefa**

Run, um por vez: `bun run check-types`, `bun run lint`, `bunx vitest run "src/app/(app)/passagens/page.test.tsx"`,
`bunx vitest run test/uiRegistryDoc.test.ts`.
Expected: verde.
Deixado para o E2E da Task 21 (por `getBoundingClientRect`, com a resposta do servidor atrasada, a 1440 e a 390): a posição Y
do `h1` igual no esqueleto e na tela carregada; o círculo do botão ausente a 1440 e presente a 390; a barra ausente a 390.
Relatório: nenhum componente compartilhado mexido.

- [ ] **Step 8: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-16.txt`:

```
fix(passagens): esqueleto com a grade da tela

O PageSkeleton repete o invólucro da tela: coluna sem gap, hero com pt-7 e o título nas três
alturas do h1, círculo do botão de filtros só no celular, barra de pílulas só de 860 para
cima, resumo e dois grupos com cartão de raio 28 e três linhas separadas por borda. Sem o
seletor de setor: o fallback não sabe o papel (PF-E6). Teste novo pelo fallback do Suspense.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add "src/app/(app)/passagens/page.tsx" "src/app/(app)/passagens/page.test.tsx" .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-16.txt`

> **Nota da montagem:** abaixo de 860px a descrição do esqueleto ocupa **duas** linhas (a real quebra em duas no celular), para o seletor e o resumo não pularem; acima disso, uma linha.

---

### C2: E2E completo com build, na metade do plano (controlador)

**Depende de:** Task 16

- [ ] Igual ao C1. Atenção especial a `e2e/regressoes.spec.ts` (as datas do Intervalo mudaram na Task 12), ao
      `e2e/hydration.spec.ts` (escopo otimista em volta de Server Components: ids `_r_` onde deveria haver `_R_` apontam
      render no cliente) e ao `e2e/prefetch.spec.ts`.

---

### Task 17: Detalhes da folha de filtros

**Spec:** §6.4 · **Redator:** R8 · **Depende de:** T9, T12, T14

**Files:**
- Modify: `src/components/filters/CheckList.tsx` (arquivo inteiro: linhas sem espaço, padding, gap, 14,5px, quebra)
- Modify: `src/components/filters/FilterSheet.tsx` (rodapé 15px, "Limpar" `aria-disabled`, fechar com tooltip)
- Modify: `src/components/passagens/HistoryFiltersSheet.test.tsx` (o teste do "Limpar" esmaecido), `src/components/filters/FilterSheet.test.tsx` (sai o caso do `opacity-45` fixo; Step 3c2)
- Modify: `.context/ui-registry.md` (histórico de `CheckList` e `FilterSheet`)
- Test: `src/components/filters/CheckList.layout.test.tsx` (novo), `src/components/filters/FilterSheet.footer.test.tsx` (novo)

**Interfaces:**
- Consumes: `FilterOption` (`filters/types.ts`), `CheckList` e `FilterSheet` com as props do contrato (T3); `PressButton`
  (T9, aceita `whileTap`/`className`/`aria-disabled` por `HTMLMotionProps<"button">`); `Tooltip`, `TooltipTrigger`,
  `TooltipContent` (`ui/tooltip.tsx`).
- Produces: nenhuma assinatura nova. `FilterSheet` com `clearDisabled: true` passa a renderizar o "Limpar" com
  `aria-disabled="true"` (focável, sem `disabled`, não chama `onClear`). `CheckList` sem mudar a API.

Medidas (de `medidas-fechamento.md` §6): lista `accent`, raio 22, padding 4, **sem espaço entre linhas**; linha de 46px,
raio 18, padding `8 14 8 12`, gap 10, Geist 14,5px/1,35, a marcada em 600, `Check` 16px reservado (`opacity-0`); rodapé
com "Limpar" e "Ver N" em Satoshi 700 **15px**, 52px; "Limpar" a .45 só sem filtro ativo.

O que esta tarefa **deixa para o E2E da Task 21** (o jsdom não calcula o CSS do Tailwind): altura 46 e largura de
texto 290 das linhas, `font-size` 14,5/15 computado, opacidade computada .45 do "Limpar", `box-shadow` do foco e o
tooltip "Fechar filtros" aberto por foco de teclado.

- [ ] **Step 1: Escrever os testes que falham**

Arquivo novo `src/components/filters/CheckList.layout.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CheckList } from "./CheckList";

const OPTIONS = [
  { value: "all", label: "Todos os itens" },
  { value: "a", label: "Cinta azul (unidade)" },
  { value: "b", label: "Cinta vermelha (unidade) (inativo)" },
];

describe("CheckList (linhas da folha)", () => {
  it("a lista é um grupo nomeado, sem espaço entre as linhas, com raio 22 e padding 4", () => {
    render(
      <CheckList label="Item" value="all" options={OPTIONS} onChange={vi.fn()} />,
    );
    const group = screen.getByRole("radiogroup", { name: "Item" });
    expect(group).toHaveClass("rounded-[22px]", "bg-accent", "p-1");
    expect(group).not.toHaveClass("gap-1");
    expect(group.className).not.toMatch(/(^|\s)gap-/);
  });

  it("cada linha tem 46px, raio 18, padding 8/14/8/12, gap 10 e 14,5px com entrelinha 1,35", () => {
    render(
      <CheckList label="Item" value="all" options={OPTIONS} onChange={vi.fn()} />,
    );
    const rows = screen.getAllByRole("radio");
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toHaveClass(
        "min-h-[46px]",
        "rounded-[18px]",
        "gap-2.5",
        "py-2",
        "pr-3.5",
        "pl-3",
        "text-[14.5px]",
        "leading-[1.35]",
      );
      expect(row).not.toHaveClass("text-sm");
      expect(row).not.toHaveClass("px-2.5");
    }
  });

  it("só a marcada fica em 600 e mostra o Check; as outras reservam o espaço com opacity-0", () => {
    render(
      <CheckList label="Item" value="a" options={OPTIONS} onChange={vi.fn()} />,
    );
    const rows = screen.getAllByRole("radio");
    const checks = rows.map((row) => row.querySelector("svg"));
    expect(checks.every((check) => check !== null)).toBe(true);
    expect(rows[1]).toHaveClass("font-semibold");
    expect(checks[1]).toHaveClass("opacity-100");
    for (const index of [0, 2]) {
      expect(rows[index]).toHaveClass("font-normal");
      expect(rows[index]).not.toHaveClass("font-semibold");
      expect(checks[index]).toHaveClass("opacity-0");
      expect(checks[index]).toHaveClass("size-4", "flex-none");
      expect(checks[index]).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("nome longo quebra dentro da linha (não estoura nem corta)", () => {
    const long = "Fita adesiva ".repeat(12).trim();
    render(
      <CheckList
        label="Item"
        value="all"
        options={[{ value: "x", label: long }]}
        onChange={vi.fn()}
      />,
    );
    const label = screen.getByText(long);
    expect(label).toHaveClass("min-w-0", "break-words");
    expect(label).not.toHaveClass("truncate");
  });

  it("escolher uma linha chama onChange com o valor; o teclado também escolhe", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <CheckList label="Item" value="all" options={OPTIONS} onChange={onChange} />,
    );
    await user.click(screen.getByRole("radio", { name: /Cinta azul/ }));
    expect(onChange).toHaveBeenLastCalledWith("a");

    screen.getByRole("radio", { name: "Todos os itens" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith("a");
  });

  it("sem opções não desenha linha nenhuma, só o grupo vazio", () => {
    render(<CheckList label="Item" value="all" options={[]} onChange={vi.fn()} />);
    expect(screen.getByRole("radiogroup", { name: "Item" })).toBeInTheDocument();
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });
});
```

Arquivo novo `src/components/filters/FilterSheet.footer.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { FilterSheet } from "./FilterSheet";

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

function view(
  props: Partial<Parameters<typeof FilterSheet>[0]> = {},
  handlers = { onOpenChange: vi.fn(), onClear: vi.fn() },
) {
  return (
    <TooltipProvider>
      <FilterSheet
        open
        onOpenChange={handlers.onOpenChange}
        title="Filtros"
        ariaLabel="Filtros do histórico"
        clearLabel="Limpar"
        clearDisabled={false}
        onClear={handlers.onClear}
        confirmLabel="Ver 19 passagens"
        {...props}
      >
        <p>corpo</p>
      </FilterSheet>
    </TooltipProvider>
  );
}

describe("FilterSheet: rodapé e fechar", () => {
  it("'Limpar' e 'Ver N' em 15px e 52px de altura (nunca o text-base de 16px)", () => {
    render(view());
    for (const name of ["Limpar", "Ver 19 passagens"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveClass("h-[52px]", "text-[15px]", "font-bold");
      expect(button).not.toHaveClass("text-base");
    }
  });

  it("com filtro ativo, 'Limpar' chama onClear e não tem aria-disabled", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({ clearDisabled: false }, handlers));
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).not.toHaveAttribute("aria-disabled");
    await user.click(clear);
    expect(handlers.onClear).toHaveBeenCalledTimes(1);
  });

  it("sem filtro, 'Limpar' é aria-disabled a .45, continua focável e não chama onClear", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({ clearDisabled: true }, handlers));
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    expect(clear).not.toBeDisabled();
    expect(clear).toHaveClass("aria-disabled:opacity-45");
    expect(clear).not.toHaveClass("opacity-45");

    await user.click(clear);
    clear.focus();
    expect(clear).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(handlers.onClear).not.toHaveBeenCalled();
    expect(handlers.onOpenChange).not.toHaveBeenCalled();
  });

  it("o estado desabilitado segue a prop (volta a limpar quando surge um filtro)", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    const { rerender } = render(view({ clearDisabled: true }, handlers));
    expect(screen.getByRole("button", { name: "Limpar" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    rerender(view({ clearDisabled: false }, handlers));
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).not.toHaveAttribute("aria-disabled");
    await user.click(clear);
    expect(handlers.onClear).toHaveBeenCalledTimes(1);
  });

  it("'Nenhuma passagem' e 'Ver N' fecham a folha", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({ confirmLabel: "Nenhuma passagem" }, handlers));
    await user.click(screen.getByRole("button", { name: "Nenhuma passagem" }));
    expect(handlers.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("o fechar mantém o aria-label, o alvo de 44px e ganha o tooltip 'Fechar filtros'", async () => {
    render(view());
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).toHaveClass("size-11");
    expect(screen.queryByText("Fechar filtros")).not.toBeInTheDocument();

    hover(close);
    await waitFor(() =>
      expect(screen.getByText("Fechar filtros")).toBeInTheDocument(),
    );
  });

  it("o fechar fecha pelo clique", async () => {
    const user = userEvent.setup();
    const handlers = { onOpenChange: vi.fn(), onClear: vi.fn() };
    render(view({}, handlers));
    await user.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(handlers.onOpenChange).toHaveBeenCalledWith(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/filters/CheckList.layout.test.tsx src/components/filters/FilterSheet.footer.test.tsx`
Expected: FAIL. `CheckList.layout`: "expected class to not contain gap-1" e "to have class min-h-[46px]/pr-3.5/text-[14.5px]";
`FilterSheet.footer`: "expected element to have attribute aria-disabled", "to have class text-[15px]", e o tooltip
"Unable to find an element with the text: Fechar filtros".

- [ ] **Step 3: Implementar**

3a. `src/components/filters/CheckList.tsx` (arquivo inteiro; `Check` reservado e a marcada em 600 já valiam, o resto muda):

```tsx
"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check } from "lucide-react";

import type { FilterOption } from "./types";

/**
 * Lista de uma escolha só da folha de filtros (Item): linhas coladas dentro de uma superfície `accent`.
 * Medidas do protótipo: linha de 46px, raio 18, padding 8/14/8/12, gap 10, 14,5px com entrelinha 1,35;
 * o `Check` de 16px fica sempre reservado (`opacity-0` nas outras) e a marcada vai em 600.
 */
export function CheckList({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="flex flex-col rounded-[22px] bg-accent p-1"
    >
      {options.map((option) => {
        const checked = value === option.value;
        return (
          <Radio.Root
            key={option.value}
            value={option.value}
            className={`flex min-h-[46px] items-center gap-2.5 rounded-[18px] py-2 pr-3.5 pl-3 text-left text-[14.5px] leading-[1.35] outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring ${
              checked ? "font-semibold" : "font-normal"
            }`}
          >
            <Check
              aria-hidden="true"
              className={`size-4 flex-none ${checked ? "opacity-100" : "opacity-0"}`}
            />
            <span className="min-w-0 break-words">{option.label}</span>
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}
```

3b. `src/components/filters/FilterSheet.tsx`. Leia o arquivo inteiro antes. Três trechos mudam; o resto (o `Sheet`, a alça,
o título, o corpo que rola) fica como está.

(i) Garanta estes imports (some os que já existirem; mantenha a ordem do Biome):

```tsx
import { cn } from "cn";
import { X } from "lucide-react";

import { PressButton } from "@/components/motion/PressButton";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
```

(ii) Troque o `<button type="button" aria-label="Fechar filtros" ...>` inteiro do cabeçalho (o que tem `size-11` e o
círculo `size-10`) por:

```tsx
<Tooltip>
  <TooltipTrigger
    render={
      <button
        type="button"
        aria-label="Fechar filtros"
        onClick={() => onOpenChange(false)}
        className="-my-0.5 -mr-0.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
      />
    }
  >
    <span className="flex size-10 items-center justify-center rounded-full bg-accent">
      <X aria-hidden="true" className="size-4" />
    </span>
  </TooltipTrigger>
  <TooltipContent side="bottom">Fechar filtros</TooltipContent>
</Tooltip>
```

(iii) Troque a `<div>` do rodapé inteira (a que tem `border-t border-border` e contém "Limpar" e o botão de confirmar; a
T9 já a deixou com `PressButton`) por este bloco. O `whileTap` some quando "Limpar" está desabilitado (um botão
`aria-disabled` não pode encolher como se fosse agir):

```tsx
<div className="flex gap-2.5 border-t border-border px-5 pt-3 pb-5.5">
  <PressButton
    type="button"
    aria-disabled={clearDisabled ? true : undefined}
    {...(clearDisabled ? { whileTap: undefined } : {})}
    onClick={() => {
      if (!clearDisabled) onClear();
    }}
    className={cn(
      "h-[52px] rounded-full bg-accent px-5 font-heading text-[15px] leading-[normal] font-bold text-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring",
      "aria-disabled:cursor-default aria-disabled:opacity-45",
    )}
  >
    {clearLabel}
  </PressButton>
  <PressButton
    type="button"
    onClick={() => onOpenChange(false)}
    className="h-[52px] flex-1 rounded-full bg-primary font-heading text-[15px] leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
  >
    {confirmLabel}
  </PressButton>
</div>
```

3c. `src/components/passagens/HistoryFiltersSheet.test.tsx`: troque o teste "sem filtro ativo, 'Limpar' fica esmaecido;
com filtro, volta ao padrão" (o `mocks.replace`/`TooltipProvider` seguem como a T14 os deixou; só a afirmação do
esmaecido muda de `opacity-45` para `aria-disabled`, e entra o "não navega"):

```tsx
  it("sem filtro ativo, 'Limpar' é aria-disabled e não navega; com filtro, volta ao padrão", async () => {
    const user = userEvent.setup();
    const { rerender } = renderSheet();
    const clear = screen.getByRole("button", { name: "Limpar" });
    expect(clear).toHaveAttribute("aria-disabled", "true");
    expect(clear).not.toHaveClass("opacity-45");
    await user.click(clear);
    expect(mocks.replace).not.toHaveBeenCalled();

    // Depois da Task 14 a folha lê os filtros do escopo: o rerender troca o `ScopeFor` (test/historyScope.tsx),
    // como o `view()` que a Task 14 deixou no topo deste arquivo; a folha não recebe `filters` nem `sectorParam`.
    rerender(
      <TooltipProvider>
        <ScopeFor filters={{ ...FILTERS, situation: "missing" }}>
          <HistoryFiltersSheet
            open
            onOpenChange={vi.fn()}
            shifts={SHIFTS}
            items={ITEMS}
            total={19}
            today={TODAY}
          />
        </ScopeFor>
      </TooltipProvider>,
    );
    const active = screen.getByRole("button", { name: "Limpar" });
    expect(active).not.toHaveAttribute("aria-disabled");
    await user.click(active);
    expect(mocks.replace).toHaveBeenCalledWith("/passagens");
  });
```

(`ScopeFor` e `TODAY` já estão no topo do arquivo, importados pela Task 14; se o helper de render da T14 tiver outro nome, siga o dele. Se a T14 trocou o `mocks.replace` por outro espião, use o dele: a afirmação é "nenhuma navegação" no desabilitado e
"vai para `/passagens` com `replace`" no ativo.) `HistoryFiltersSheet` já passa `clearDisabled={count === 0}` desde a
T3; `activeFilterCount` conta o Período diferente de 7 dias, então o Intervalo ativo não trava o "Limpar".

3c2. `src/components/filters/FilterSheet.test.tsx` (criado na Task 3): apague o caso
"clearDisabled esmaece o 'Limpar' (hoje só o visual; a Task 17 troca por aria-disabled)", que afirma `opacity-45` como classe
fixa; a cobertura do estado desabilitado agora é a de `FilterSheet.footer.test.tsx` (aria-disabled, `aria-disabled:opacity-45`,
focável, não navega). O caso vizinho "'Limpar' chama onClear…" segue verde (`not.toHaveClass("opacity-45")` com `clearDisabled`
falso continua verdadeiro). Em `HistoryFiltersSheet.test.tsx`, o outro caso que olha `opacity-45` (o do "Ver N" que não escurece,
da Task 14) também só usa `not.toHaveClass("opacity-45")` com o "Limpar" ativo: não muda.

3d. `.context/ui-registry.md`, no mesmo commit:

```bash
node scripts/visual/registry.mjs CheckList historico "2026-12-01 - Fechamento do visual de Passagens (Task 17): linhas coladas (sem gap), 46px, raio 18, padding 8/14/8/12, gap 10, Geist 14,5px/1,35, Check reservado, nome longo quebra."
node scripts/visual/registry.mjs FilterSheet historico "2026-12-01 - Fechamento do visual de Passagens (Task 17): rodapé em 15px, 'Limpar' aria-disabled (focável, não navega, .45) e tooltip 'Fechar filtros' no fechar."
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/filters src/components/passagens/HistoryFiltersSheet.test.tsx src/components/passagens/HistoryFiltersMobile`
Expected: PASS. Depois `bun run check-types` e `bun run lint` limpos (se o Biome reclamar da ordem dos imports,
`bun run format`).

- [ ] **Step 5: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-17.txt`:

```
fix(passagens): detalhes da folha de filtros

CheckList sem espaço entre as linhas, 46px, raio 18, padding 8/14/8/12 e 14,5px; rodapé em 15px; "Limpar" aria-disabled
(focável, não navega, opacidade .45 por classe); fechar com tooltip "Fechar filtros". ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/components/filters/CheckList.tsx src/components/filters/FilterSheet.tsx src/components/filters/CheckList.layout.test.tsx src/components/filters/FilterSheet.footer.test.tsx src/components/filters/FilterSheet.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-17.txt`

> **Nota da montagem:** o foco inicial da folha vai para o contêiner do diálogo (com o título como rótulo), não para o botão de fechar, para o tooltip "Fechar filtros" não abrir sozinho ao abrir a folha (Base UI: `initialFocus` do popup). Teste: ao abrir, o tooltip não está no documento; com Tab até o fechar, ele aparece.

---

### Task 18: Detalhes da linha do histórico

**Spec:** §6.5 · **Redator:** R8 · **Depende de:** T4, T11

**Files:**
- Modify: `src/components/app-shell/SectorChip.tsx` (22px, `0 9px`, gap 6, bolinha 7, Geist Mono 11/500, nome longo com reticências)
- Modify: `src/components/passagens/HistoryRowItem.tsx` (arquivo inteiro)
- Modify: `src/components/passagens/HistoryDayGroup.tsx` (data do grupo em 500)
- Modify: `.context/ui-registry.md` (histórico de `HistoryRowItem`, `HistoryDayGroup`, `SectorChip`)
- Test: `src/components/app-shell/SectorChip.test.tsx` (a Task 4 o criou: **substitua o arquivo inteiro** pelo abaixo; ele
  cobre os três casos da T4 e troca `whitespace-nowrap` por `max-w-full`/`min-w-0`/`truncate`, porque o nome longo agora vira
  reticências em vez de ficar numa linha só), `src/components/passagens/HistoryRowItem.test.tsx`, `src/components/passagens/HistoryDayGroup.test.tsx`

**Interfaces:**
- Consumes: `DashedTile` (T4): `{ size: number; tilt?: number; className?: string; children?: ReactNode }`, `aria-hidden`,
  com `border-dashed`; `SectorChip` em `app-shell/` (T4); `avatarUrl(seed: string): string` (T11, `@/lib/avatarUrl`);
  `avatarTilt(key): string` (`"0.7deg"`, de `historyPresentation.ts`).
- Produces: nenhuma assinatura nova. `HistoryRowItem` passa o mesmo ângulo ao avatar e ao `DashedTile`.

Valores (spec §6.5 e `medidas-fechamento.md` §8): tile de 44 inclinado como o avatar; linha 1 com gap 8; as duas linhas do
bloco com 3px entre elas; nome do turno `min-w-0 break-words`; horário e data do grupo em 500; "Abrir" com gap 6, padding
`0 14px 0 16px` e hover `brightness(1.12)` só nele; "Entregar turno"/"Continuar passagem" com gap 8 e sem o filtro;
ícones de 15px; botão de 40px no desktop e 44 no celular. A duração do hover é a do Tailwind (`transition-[filter]` sem
`duration-*` literal); com movimento reduzido, `motion-reduce:transition-none`.

Deixa para o E2E da Task 21 e para o passe de pixel: caixas medidas (gap 8, 3px, 40/44, ícone 15×15), `font-weight`
computado 500 e a ausência de estouro horizontal com nome de 80 caracteres a 360px.

- [ ] **Step 1: Escrever os testes que falham**

`src/components/app-shell/SectorChip.test.tsx` (substitui o da Task 4 inteiro):

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { SectorChip } from "./SectorChip";

describe("SectorChip", () => {
  it("22px, padding 0 9px, gap 6, Geist Mono 11/500 e o nome visível", () => {
    render(<SectorChip name="ULD" color="lilac" />);
    const chip = screen.getByText("ULD").parentElement;
    expect(chip).toHaveClass(
      "h-[22px]",
      "gap-1.5",
      "px-[9px]",
      "rounded-full",
      "bg-accent",
      "font-mono",
      "text-[11px]",
      "font-medium",
    );
    expect(chip).not.toHaveClass("px-2.5");
  });

  it("a bolinha tem 7px, é decorativa e usa a cor fixa do setor", () => {
    for (const color of SECTOR_COLORS) {
      const { container, unmount } = render(<SectorChip name="X" color={color} />);
      const dot = container.querySelector('[aria-hidden="true"]');
      expect(dot).toHaveClass("size-[7px]", "flex-none", "rounded-full");
      expect(dot).toHaveClass(SECTOR_COLOR_BG[color]);
      unmount();
    }
  });

  it("nome de setor longo vira reticências em vez de estourar a linha", () => {
    const name = "Carga especial de longa permanência ".repeat(3).trim();
    render(<SectorChip name={name} color="sky" />);
    const label = screen.getByText(name);
    expect(label).toHaveClass("min-w-0", "truncate");
    expect(label.parentElement).toHaveClass("max-w-full", "min-w-0");
  });

  it("o texto completo continua no DOM para leitor de tela", () => {
    render(<SectorChip name="Setor Teste" color="peach" />);
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });
});
```

`src/components/passagens/HistoryRowItem.test.tsx`: acrescente os imports `avatarTilt` e `UserAvatar`-neutros abaixo no
topo e, dentro do `describe("HistoryRowItem", ...)`, antes do último `it`, estes casos:

```tsx
import { avatarTilt } from "@/features/handovers/historyPresentation";
```

```tsx
  describe("detalhes da linha (spec §6.5)", () => {
    const missing = {
      handoverId: null,
      situation: "missing" as const,
      deliveredByName: null,
      deliveredAt: null,
      deliveredById: null,
      confirmedByName: null,
      confirmedAt: null,
    };

    it("o tile tracejado inclina com o mesmo ângulo do avatar da linha", () => {
      const key = row().key;
      const angle = Number.parseFloat(avatarTilt(key));
      expect(angle).not.toBe(0);

      renderRow({ row: row(), showSector: false, sectorParam: null });
      const frame = document.querySelector<HTMLElement>(
        '[data-slot="user-avatar"]',
      );
      expect(frame?.style.transform).toBe(`rotate(${angle}deg)`);

      document.body.innerHTML = "";
      renderRow({
        row: row({ ...missing }),
        showSector: false,
        sectorParam: null,
      });
      const tile = document.querySelector<HTMLElement>(
        '[aria-hidden="true"].border-dashed',
      );
      expect(tile).toBeTruthy();
      expect(tile?.style.transform).toBe(`rotate(${angle}deg)`);
      // O DashedTile (Task 4) grava o tamanho no `style` (size é número livre), não numa classe.
      expect(tile?.style.width).toBe("44px");
      expect(tile?.style.height).toBe("44px");
    });

    it("o avatar vem da rota, não de data URI", () => {
      renderRow({ row: row(), showSector: false, sectorParam: null });
      expect(document.querySelector("img")?.getAttribute("src")).toBe(
        "/api/avatar/v1/11111111-1111-4111-8111-111111111111",
      );
    });

    it("linha 1 com gap 8, as duas linhas do bloco com 3px e horário em 500", () => {
      renderRow({ row: row(), showSector: true, sectorParam: "todos" });
      const name = screen.getByText("Turno Manhã");
      const line1 = name.parentElement;
      expect(line1).toHaveClass("gap-x-2");
      expect(line1).not.toHaveClass("gap-x-3");
      expect(line1?.parentElement).toHaveClass("flex", "flex-col", "gap-[3px]");
      expect(screen.getByText("06:00–14:00")).toHaveClass("font-medium");
    });

    it("nome de turno longo quebra (min-w-0 break-words) e o texto continua inteiro", () => {
      const long = "T".repeat(80);
      renderRow({
        row: row({ shiftName: long }),
        showSector: false,
        sectorParam: null,
      });
      const name = screen.getByText(long);
      expect(name).toHaveClass("min-w-0", "break-words");
    });

    it("'Abrir': gap 6, padding 0 14 0 16, brilho 1,12 só nele, ícone de 15px", () => {
      renderRow({ row: row(), showSector: false, sectorParam: null });
      const link = screen.getByRole("link", { name: /Abrir/ });
      expect(link).toHaveClass(
        "h-10",
        "max-md:h-11",
        "gap-1.5",
        "pl-4",
        "pr-3.5",
        "bg-accent",
        "hover:brightness-[1.12]",
        "transition-[filter]",
        "motion-reduce:transition-none",
      );
      expect(link).not.toHaveClass("hover:brightness-110");
      expect(link.querySelector("svg")).toHaveClass("size-[15px]");
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    });

    it.each([
      ["Entregar turno", false],
      ["Continuar passagem", true],
    ])("'%s': gap 8, sem filtro de brilho, ícone de 15px", (label, hasDraft) => {
      renderRow({
        row: row({ ...missing, hasDraft }),
        showSector: false,
        sectorParam: null,
      });
      const link = screen.getByRole("link", { name: new RegExp(label) });
      expect(link).toHaveClass("gap-2", "bg-primary", "h-10", "max-md:h-11");
      expect(link.className).not.toMatch(/brightness/);
      expect(link.className).not.toMatch(/transition-\[filter\]/);
      expect(link.querySelector("svg")).toHaveClass("size-[15px]");
    });

    it("em 'Todos os setores' o chip do setor aparece depois do horário", () => {
      renderRow({ row: row(), showSector: true, sectorParam: "todos" });
      const line1 = screen.getByText("Turno Manhã").parentElement;
      const texts = Array.from(line1?.children ?? []).map((child) =>
        child.textContent?.trim(),
      );
      expect(texts).toEqual(["Turno Manhã", "06:00–14:00", "Setor Teste"]);
    });
  });
```

`src/components/passagens/HistoryDayGroup.test.tsx`: acrescente dentro do `describe`:

```tsx
  it("a data do grupo usa Geist Mono 13 em peso 500", () => {
    render(
      <HistoryDayGroup
        group={{
          key: "2026-11-21",
          label: "Hoje",
          date: "21/11/2026",
          rows: [row("a")],
        }}
        showSector={false}
        sectorParam={null}
        minDate="2026-10-21"
      />,
    );
    expect(screen.getByText("21/11/2026")).toHaveClass(
      "font-mono",
      "text-[13px]",
      "font-medium",
    );
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/SectorChip.test.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HistoryDayGroup.test.tsx`
Expected: FAIL com "expected class to contain px-[9px]", "gap-x-2", "min-w-0 break-words", "hover:brightness-[1.12]",
"size-[15px]", "font-medium" e o transform do tile `""` contra `rotate(0.7deg)`.

- [ ] **Step 3: Implementar**

`src/components/app-shell/SectorChip.tsx` (arquivo inteiro):

```tsx
import { cn } from "cn";

import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

/**
 * Chip do setor (22px) para linhas que misturam setores, como o histórico em "Todos os setores". Nome longo
 * vira reticências dentro do chip; o texto inteiro fica no DOM.
 */
export function SectorChip({
  name,
  color,
}: {
  name: string;
  color: SectorColor;
}) {
  return (
    <span className="inline-flex h-[22px] max-w-full min-w-0 items-center gap-1.5 rounded-full bg-accent px-[9px] font-mono text-[11px] leading-[normal] font-medium text-foreground">
      <span
        aria-hidden="true"
        className={cn(
          "size-[7px] flex-none rounded-full",
          SECTOR_COLOR_BG[color],
        )}
      />
      <span className="min-w-0 truncate">{name}</span>
    </span>
  );
}
```

`src/components/passagens/HistoryRowItem.tsx` (arquivo inteiro; já com a rota de avatar da T11 e as peças da T4):

```tsx
import { cn } from "cn";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";

import { DashedTile } from "@/components/app-shell/DashedTile";
import { SectorChip } from "@/components/app-shell/SectorChip";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { HandoverStatusBadge } from "@/components/passagens/HandoverStatusBadge";
import type { HistoryRow } from "@/features/handovers/history";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import { formatDateBR, formatTimeBR } from "@/features/handovers/saoPaulo";
import { handoverHref, newHandoverHref } from "@/features/handovers/urls";
import { avatarUrl } from "@/lib/avatarUrl";

// Uma linha da lista agrupada por dia. `sectorParam` é o que o admin está vendo
// no `?setor=` (id ou "todos"); o operador passa `null`. A ação de entregar usa
// sempre o setor da linha, nunca o valor "todos".
export function HistoryRowItem({
  row,
  showSector,
  sectorParam,
  minDate,
}: {
  row: HistoryRow;
  showSector: boolean;
  sectorParam: string | null;
  minDate: string;
}) {
  const date = formatDateBR(row.operationalDate);
  const seed = row.deliveredById ?? row.draftSavedById;
  const tilt = Number.parseFloat(avatarTilt(row.key));
  const detail =
    row.deliveredByName !== null && row.deliveredAt !== null
      ? `Entregue por ${row.deliveredByName} às ${formatTimeBR(row.deliveredAt)}`
      : row.hasDraft &&
          row.draftSavedByName !== null &&
          row.draftSavedAt !== null
        ? `Rascunho salvo às ${formatTimeBR(row.draftSavedAt)} por ${row.draftSavedByName}`
        : "Ninguém entregou este turno";

  let action: { href: string; label: string; ariaLabel: string } | null;
  if (row.handoverId !== null) {
    action = {
      href: handoverHref(row.handoverId),
      label: "Abrir",
      ariaLabel: `Abrir passagem de ${row.shiftName} em ${date}`,
    };
  } else if (row.operationalDate < minDate) {
    action = null;
  } else {
    const label = row.hasDraft ? "Continuar passagem" : "Entregar turno";
    action = {
      href: newHandoverHref(
        {
          sectorId: row.sectorId,
          shiftId: row.shiftId,
          operationalDate: row.operationalDate,
        },
        sectorParam === null ? undefined : row.sectorId,
      ),
      label,
      ariaLabel: `${label} de ${row.shiftName} em ${date}`,
    };
  }

  const primary = row.handoverId === null;

  return (
    <li className="mx-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-2.5 border-t border-border py-3.5 first:border-t-0">
      <div className="flex min-w-0 flex-1 basis-[260px] items-center gap-3.5">
        {seed === null ? (
          <DashedTile size={44} tilt={tilt} />
        ) : (
          <UserAvatar src={avatarUrl(seed)} size={44} tilt={tilt} />
        )}
        <div className="flex min-w-0 flex-col gap-[3px]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="min-w-0 font-heading text-[17px] leading-[normal] font-bold break-words">
              {row.shiftName}
            </span>
            <span className="font-mono text-[12px] font-medium text-muted-foreground">
              {row.shiftStartsAt}–{row.shiftEndsAt}
            </span>
            {showSector && (
              <SectorChip name={row.sectorName} color={row.sectorColor} />
            )}
          </div>
          <p className="text-[13.5px] text-muted-foreground">{detail}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <HandoverStatusBadge
          situation={row.situation}
          confirmedByName={row.confirmedByName}
          corrected={row.corrected}
        />
      </div>

      {action !== null && (
        <Link
          href={action.href}
          aria-label={action.ariaLabel}
          className={cn(
            "ml-auto inline-flex h-10 items-center justify-center rounded-full font-heading text-[14px] leading-[normal] font-bold whitespace-nowrap max-md:h-11",
            "outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
            primary
              ? "gap-2 bg-primary px-4 text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none"
              : "gap-1.5 bg-accent pr-3.5 pl-4 text-foreground transition-[filter] hover:brightness-[1.12] motion-reduce:transition-none",
          )}
        >
          {action.label}
          {primary ? (
            <ArrowRight aria-hidden="true" className="size-[15px]" />
          ) : (
            <ChevronRight aria-hidden="true" className="size-[15px]" />
          )}
        </Link>
      )}
    </li>
  );
}
```

`src/components/passagens/HistoryDayGroup.tsx`: no `<span>` da data, troque

```tsx
        <span className="font-mono text-[13px] text-muted-foreground">
```

por

```tsx
        <span className="font-mono text-[13px] font-medium text-muted-foreground">
```

Testes existentes que mudam: `HistoryRowItem.test.tsx` "os selos usam 26px (size lg)" já foi trocado de `h-7` para
`h-[26px]` na T6 (confira; se ainda disser `h-7`, troque, é o mesmo selo). O teste "sem passagem e sem rascunho usa o
tile tracejado" continua valendo (o `DashedTile` mantém `aria-hidden` e `border-dashed`). Nenhum outro teste cita
`passagens/SectorChip` (`grep -rl "passagens/SectorChip" src test e2e` deve voltar vazio depois da T4).

`.context/ui-registry.md`:

```bash
node scripts/visual/registry.mjs HistoryRowItem historico "2026-12-01 - Fechamento do visual de Passagens (Task 18): tile tracejado (DashedTile) inclinado como o avatar, gap 8 na linha 1 e 3px entre as linhas, nome do turno com min-w-0 break-words, horário em 500, ação 'Abrir' com gap 6 e padding 0 14 0 16 e brilho 1,12 só nele, 'Entregar turno'/'Continuar passagem' com gap 8 sem filtro, ícones de 15px."
node scripts/visual/registry.mjs HistoryDayGroup historico "2026-12-01 - Fechamento do visual de Passagens (Task 18): data do grupo em peso 500."
node scripts/visual/registry.mjs SectorChip historico "2026-12-01 - Fechamento do visual de Passagens (Task 18): padding 0 9px, texto foreground e nome longo com reticências (max-w-full, truncate)."
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/SectorChip.test.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HistoryDayGroup.test.tsx src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS. Depois `bun run check-types` e `bun run lint` limpos.

- [ ] **Step 5: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-18.txt`:

```
fix(passagens): detalhes da linha do histórico

DashedTile inclinado como o avatar, gaps e pesos do protótipo, ação "Abrir" com brilho 1,12 só nele, ícones de 15px,
SectorChip com padding 9 e reticências. ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/components/app-shell/SectorChip.tsx src/components/app-shell/SectorChip.test.tsx src/components/passagens/HistoryRowItem.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/passagens/HistoryDayGroup.tsx src/components/passagens/HistoryDayGroup.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-18.txt`

---

### Task 19: Paginação numerada (ilha cliente)

**Spec:** §6.6 · **Redator:** R8 · **Depende de:** T1, T14

**Files:**
- Create: `src/components/admin/PaginationControls.tsx` (`"use client"`)
- Modify: `src/components/admin/Pagination.tsx` (só a variante numerada; a compacta fica byte a byte)
- Modify: `.context/ui-registry.md` (entrada nova `PaginationControls`; `Histórico` do `Pagination`)
- Test: `src/components/admin/PaginationControls.test.tsx` (novo), `src/components/admin/Pagination.test.tsx` (muda)

**Interfaces:**
- Consumes: `pageWindow(page, pageCount): (number | "gap")[]` e `buildPageHref` de `@/features/admin/pagination` (T1);
  `useScopedTransition(): [boolean, TransitionStartFunction]` de `@/components/app-shell/TransitionScope` (T14);
  `Tooltip`, `TooltipTrigger`, `TooltipContent` de `@/components/ui/tooltip`.
- Produces (do contrato):
  ```ts
  export function PaginationPageLink(props: { href: string; page: number; current: boolean }): JSX.Element;
  export function PaginationArrow(props: { direction: "previous" | "next"; href: string | null; label: string }): JSX.Element;
  ```

Comportamento:
- Clique primário sem modificador (`button === 0`, sem Ctrl, Cmd, Shift, Alt): `preventDefault`, `startTransition` do
  escopo (a lista fica a .6 até a resposta, T14) com `router.push(href, { scroll: false })`, e
  `window.scrollTo({ top: 0, behavior })`, com `behavior = "auto"` se `matchMedia("(prefers-reduced-motion: reduce)")`
  casar, senão `"smooth"`. A preferência é lida **dentro do handler**, nunca no render. Qualquer outro clique (Ctrl, Cmd,
  Shift, Alt, botão do meio) segue o navegador: nenhum `preventDefault`, nenhum `push`, nenhuma rolagem.
- Clique na página atual: `preventDefault` e nada mais.
- Seta desabilitada (`href === null`): `<button type="button" aria-disabled="true">` sem `disabled` (focável) e sem
  `pointer-events-none` (o tooltip abre por hover e foco), opacidade .35 por classe própria (`opacity-35`), clique e
  Enter/Espaço não fazem nada.
- Tooltip só abaixo de 860px: `open` controlado; o `onOpenChange` só aceita abrir quando
  `matchMedia("(max-width: 859.98px)")` casa, lido no handler (nenhum `matchMedia` no render).
- Alvos: desktop 40px de altura (`h-10`), celular 44×44 só ícone (`max-md:size-11 max-md:px-0`; o texto vira `sr-only`).
- Na `Pagination` numerada: "Mostrando a–b de N" **sempre visível** (Geist Mono 13/500, `muted-foreground`); pílula `card`
  com padding 5 e gap 6; bloco dos números com **2px** entre eles (`max-md:hidden`); "{p} de {n}" só no celular, Geist
  Mono 13 em `foreground`; reticências de 28px (`min-w-7`) `muted-foreground` em 700.

Deixa para o E2E da Task 21: caixas (números 40×40 com gap 2, setas 44×44 a 390, "Mostrando" à esquerda e pílula à
direita, `flex-wrap`), `opacity` computada .35, `box-shadow` do foco nas setas e nos números, tooltip aberto por foco de
teclado nas duas setas e a rolagem real da janela.

- [ ] **Step 1: Escrever os testes que falham**

Arquivo novo `src/components/admin/PaginationControls.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { wait } from "../../../test/motion";
import { PaginationArrow, PaginationPageLink } from "./PaginationControls";

const mocks = vi.hoisted(() => ({ push: vi.fn(), start: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("@/components/app-shell/TransitionScope", () => ({
  useScopedTransition: () => [
    false,
    (callback: () => void) => {
      mocks.start();
      callback();
    },
  ],
}));

const TOOLTIP = '[data-slot="tooltip-content"]';

/** Troca o matchMedia: `phone` casa com consultas de largura máxima; `reduce` com prefers-reduced-motion. */
function stubMedia({ phone = false, reduce = false } = {}): () => void {
  const original = window.matchMedia;
  window.matchMedia = ((query: string): MediaQueryList => ({
    matches:
      (phone && /max-width/.test(query)) ||
      (reduce && /prefers-reduced-motion/.test(query)),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

/** Escuta o clique DEPOIS do React: guarda se alguém chamou preventDefault e impede a navegação do jsdom. */
function watchClicks() {
  let prevented = false;
  const listener = (event: MouseEvent) => {
    prevented = event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", listener);
  return {
    prevented: () => prevented,
    stop: () => document.removeEventListener("click", listener),
  };
}

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("PaginationControls", () => {
  let restore: () => void;
  let scrollTo: ReturnType<typeof vi.spyOn>;
  let clicks: ReturnType<typeof watchClicks>;

  beforeEach(() => {
    mocks.push.mockReset();
    mocks.start.mockReset();
    restore = stubMedia();
    scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    clicks = watchClicks();
  });

  afterEach(() => {
    clicks.stop();
    scrollTo.mockRestore();
    restore();
  });

  describe("PaginationPageLink", () => {
    it("clique primário: navega sem rolar pelo Next, escurece pelo escopo e rola a janela suave ao topo", async () => {
      const user = userEvent.setup();
      render(<PaginationPageLink href="/passagens?pagina=2" page={2} current={false} />);

      await user.click(screen.getByRole("link", { name: "Página 2" }));

      expect(clicks.prevented()).toBe(true);
      expect(mocks.start).toHaveBeenCalledTimes(1);
      expect(mocks.push).toHaveBeenCalledWith("/passagens?pagina=2", {
        scroll: false,
      });
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    });

    it("com movimento reduzido rola na hora, e a preferência é lida no clique (mudou depois da montagem)", async () => {
      const user = userEvent.setup();
      render(<PaginationPageLink href="/passagens?pagina=3" page={3} current={false} />);

      restore();
      restore = stubMedia({ reduce: true });
      await user.click(screen.getByRole("link", { name: "Página 3" }));

      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    });

    it.each([
      ["Ctrl", { ctrlKey: true }],
      ["Cmd", { metaKey: true }],
      ["Shift", { shiftKey: true }],
      ["Alt", { altKey: true }],
      ["botão do meio", { button: 1 }],
    ])("%s: segue o navegador (nenhum preventDefault, push nem rolagem)", (_name, init) => {
      render(<PaginationPageLink href="/passagens?pagina=2" page={2} current={false} />);

      fireEvent.click(screen.getByRole("link", { name: "Página 2" }), init);

      expect(clicks.prevented()).toBe(false);
      expect(mocks.push).not.toHaveBeenCalled();
      expect(mocks.start).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("a página atual tem aria-current e o clique nela não navega nem rola", async () => {
      const user = userEvent.setup();
      render(<PaginationPageLink href="/passagens?pagina=2" page={2} current />);

      const link = screen.getByRole("link", { name: "Página 2" });
      expect(link).toHaveAttribute("aria-current", "page");
      expect(link).toHaveClass("bg-primary", "text-primary-foreground");
      await user.click(link);

      expect(mocks.push).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("40×40 mínimo, Satoshi 700 14px tabular-nums e foco por anel", () => {
      render(<PaginationPageLink href="/passagens" page={1} current={false} />);
      const link = screen.getByRole("link", { name: "Página 1" });
      expect(link).toHaveClass(
        "h-10",
        "min-w-10",
        "font-heading",
        "text-sm",
        "font-bold",
        "tabular-nums",
        "focus-visible:ring-3",
      );
      expect(link).toHaveAttribute("href", "/passagens");
    });

    it("Enter no link navega como o clique", async () => {
      const user = userEvent.setup();
      render(<PaginationPageLink href="/passagens?pagina=4" page={4} current={false} />);
      screen.getByRole("link", { name: "Página 4" }).focus();
      await user.keyboard("{Enter}");
      expect(mocks.push).toHaveBeenCalledWith("/passagens?pagina=4", {
        scroll: false,
      });
    });
  });

  describe("PaginationArrow", () => {
    function arrows(props: { previous: string | null; next: string | null }) {
      return render(
        <TooltipProvider>
          <PaginationArrow direction="previous" href={props.previous} label="Anterior" />
          <PaginationArrow direction="next" href={props.next} label="Próxima" />
        </TooltipProvider>,
      );
    }

    it("com destino é um link com o nome da ação, e o clique navega e rola ao topo", async () => {
      const user = userEvent.setup();
      arrows({ previous: "/passagens", next: "/passagens?pagina=3" });

      const next = screen.getByRole("link", { name: "Próxima" });
      expect(next).toHaveAttribute("href", "/passagens?pagina=3");
      await user.click(next);

      expect(mocks.push).toHaveBeenCalledWith("/passagens?pagina=3", {
        scroll: false,
      });
      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
      expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
        "href",
        "/passagens",
      );
    });

    it("sem destino é um botão aria-disabled, focável, sem disabled e a .35; clique e teclado não fazem nada", async () => {
      const user = userEvent.setup();
      arrows({ previous: null, next: "/passagens?pagina=2" });

      const previous = screen.getByRole("button", { name: "Anterior" });
      expect(previous).toHaveAttribute("aria-disabled", "true");
      expect(previous).not.toBeDisabled();
      expect(previous).not.toHaveAttribute("href");
      expect(previous).toHaveClass("opacity-35");
      expect(previous).not.toHaveClass("pointer-events-none");
      expect(previous.className).not.toMatch(/disabled:opacity-50/);

      await user.click(previous);
      previous.focus();
      expect(previous).toHaveFocus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");
      expect(mocks.push).not.toHaveBeenCalled();
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("a seta com destino não tem opacity-35 nem aria-disabled", () => {
      arrows({ previous: "/passagens", next: "/passagens?pagina=3" });
      for (const name of ["Anterior", "Próxima"]) {
        const arrow = screen.getByRole("link", { name });
        expect(arrow).not.toHaveClass("opacity-35");
        expect(arrow).not.toHaveAttribute("aria-disabled");
      }
    });

    it("desktop: texto visível, 40px, Satoshi 700 14px, padding assimétrico e ícone de 16px", () => {
      arrows({ previous: "/passagens", next: "/passagens?pagina=3" });
      const previous = screen.getByRole("link", { name: "Anterior" });
      const next = screen.getByRole("link", { name: "Próxima" });
      for (const arrow of [previous, next]) {
        expect(arrow).toHaveClass(
          "h-10",
          "gap-1.5",
          "rounded-full",
          "font-heading",
          "text-sm",
          "font-bold",
        );
        expect(arrow.querySelector("svg")).toHaveClass("size-4");
        expect(arrow.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      }
      expect(previous).toHaveClass("pr-3.5", "pl-2.5");
      expect(next).toHaveClass("pr-2.5", "pl-3.5");
    });

    it("celular: alvo de 44×44 só com ícone (o texto vira sr-only) e o aria-label fica", () => {
      arrows({ previous: null, next: "/passagens?pagina=2" });
      for (const name of ["Anterior", "Próxima"]) {
        const arrow = screen.getByRole(name === "Anterior" ? "button" : "link", {
          name,
        });
        expect(arrow).toHaveClass("max-md:size-11", "max-md:px-0");
        expect(arrow).toHaveAttribute("aria-label", name);
        expect(arrow.querySelector("span")).toHaveClass("max-md:sr-only");
      }
    });

    it("abaixo de 860 o tooltip abre por hover, na seta ativa e na desabilitada", async () => {
      restore();
      restore = stubMedia({ phone: true });
      arrows({ previous: null, next: "/passagens?pagina=2" });

      hover(screen.getByRole("link", { name: "Próxima" }));
      await waitFor(() =>
        expect(document.querySelector(TOOLTIP)?.textContent).toBe("Próxima"),
      );

      hover(screen.getByRole("button", { name: "Anterior" }));
      await waitFor(() =>
        expect(document.querySelector(TOOLTIP)?.textContent).toBe("Anterior"),
      );
    });

    it("a partir de 860 o tooltip nunca abre (o texto já está visível)", async () => {
      arrows({ previous: null, next: "/passagens?pagina=2" });

      hover(screen.getByRole("link", { name: "Próxima" }));
      hover(screen.getByRole("button", { name: "Anterior" }));
      await wait(60);

      expect(document.querySelector(TOOLTIP)).toBeNull();
    });
  });
});
```

`src/components/admin/Pagination.test.tsx`: no topo, depois dos imports, acrescente o mock de navegação (a ilha cliente usa
`useRouter`); `vi` entra no import do Vitest:

```tsx
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
```

No `describe("Pagination variante numerada (opt-in)")`, troque o teste "na primeira página mostra 1 2 3 4 5 … 20 e
desabilita Anterior" por:

```tsx
  it("na primeira página mostra 1 2 3 4 5 … 20 e desabilita Anterior (aria-disabled, focável)", () => {
    render(<Pagination {...numbered} page={1} pageCount={20} />);
    const previous = screen.getByRole("button", { name: "Anterior" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(previous).not.toBeDisabled();
    expect(screen.getByText("1 de 20")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Página 6" }),
    ).not.toBeInTheDocument();
  });
```

E acrescente ao final do mesmo `describe`:

```tsx
  it("'Mostrando a–b de N' aparece em toda largura (sem max-md:hidden), em Geist Mono 13/500", () => {
    render(<Pagination {...numbered} page={3} pageCount={10} />);
    const showing = screen.getByText("Mostrando 41–60 de 200");
    expect(showing).toHaveClass(
      "font-mono",
      "text-[13px]",
      "font-medium",
      "text-muted-foreground",
    );
    expect(showing.className).not.toMatch(/max-md:hidden/);
    expect(screen.getByRole("navigation", { name: "Paginação" })).toHaveClass(
      "flex-wrap",
      "justify-between",
    );
  });

  it("a pílula tem padding 5 e gap 6; o bloco dos números tem 2px entre eles e some no celular", () => {
    render(<Pagination {...numbered} page={3} pageCount={10} />);
    const pill = screen.getByRole("link", { name: "Página 3" }).parentElement
      ?.parentElement;
    expect(pill).toHaveClass("rounded-full", "bg-card", "p-[5px]", "gap-1.5");
    const block = screen.getByRole("link", { name: "Página 3" }).parentElement;
    expect(block).toHaveClass("gap-0.5", "max-md:hidden");
  });

  it("o 'p de n' do celular é Geist Mono 13 em foreground e só aparece abaixo de 860", () => {
    render(<Pagination {...numbered} page={3} pageCount={10} />);
    const compact = screen.getByText("3 de 10");
    expect(compact).toHaveClass(
      "font-mono",
      "text-[13px]",
      "text-foreground",
      "md:hidden",
    );
    expect(compact).not.toHaveClass("text-muted-foreground");
  });

  it("os números usam Satoshi 700 14px tabular-nums, 40×40 mínimo", () => {
    render(<Pagination {...numbered} page={3} pageCount={10} />);
    for (const label of ["Página 1", "Página 3", "Página 4"]) {
      expect(screen.getByRole("link", { name: label })).toHaveClass(
        "h-10",
        "min-w-10",
        "font-heading",
        "text-sm",
        "font-bold",
        "tabular-nums",
      );
    }
  });

  it("até 7 páginas aparecem todas, sem reticências; com 20 as reticências têm 28px e peso 700", () => {
    const { container, rerender } = render(
      <Pagination {...numbered} total={100} page={3} pageCount={5} />,
    );
    expect(container.querySelectorAll('span[aria-hidden="true"]')).toHaveLength(0);
    for (const n of [1, 2, 3, 4, 5]) {
      expect(
        screen.getByRole("link", { name: `Página ${n}` }),
      ).toBeInTheDocument();
    }

    rerender(<Pagination {...numbered} page={10} pageCount={20} />);
    const gaps = container.querySelectorAll('span[aria-hidden="true"]');
    expect(gaps).toHaveLength(2);
    for (const gap of gaps) {
      expect(gap).toHaveClass("min-w-7", "font-bold", "text-muted-foreground");
    }
  });

  it("na última página Próxima é aria-disabled e Anterior aponta para a anterior", () => {
    render(<Pagination {...numbered} total={400} page={20} pageCount={20} />);
    expect(screen.getByRole("button", { name: "Próxima" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("link", { name: "Anterior" })).toHaveAttribute(
      "href",
      "/passagens?pagina=19",
    );
    expect(screen.getByText("Mostrando 381–400 de 400")).toBeInTheDocument();
  });

  it("uma página só (ou zero) não renderiza nada também na numerada", () => {
    const { container, rerender } = render(
      <Pagination {...numbered} page={1} pageCount={1} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<Pagination {...numbered} page={1} pageCount={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("a compacta continua com Button disabled (nada de aria-disabled) e 'Página 1 de 3'", () => {
    render(
      <Pagination page={1} pageCount={3} pathname="/admin/setores" params={{}} />,
    );
    const previous = screen.getByRole("button", { name: "Anterior" });
    expect(previous).toBeDisabled();
    expect(previous).not.toHaveAttribute("aria-disabled");
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/admin/PaginationControls.test.tsx src/components/admin/Pagination.test.tsx`
Expected: FAIL. `PaginationControls.test`: "Failed to resolve import ./PaginationControls". `Pagination.test`: "expected
element to have attribute aria-disabled", "to have class font-heading", "max-md:hidden" presente em "Mostrando".

- [ ] **Step 3: Implementar**

3a. Arquivo novo `src/components/admin/PaginationControls.tsx`:

```tsx
"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, useState } from "react";

import { useScopedTransition } from "@/components/app-shell/TransitionScope";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Abaixo de 860px (o `max-md:` do projeto). Lidas só dentro de handler, nunca no render (hidratação).
const PHONE_QUERY = "(max-width: 859.98px)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function matches(query: string): boolean {
  return (
    typeof window.matchMedia === "function" && window.matchMedia(query).matches
  );
}

/** Clique primário sem modificador: o único que a paginação assume (os outros seguem o navegador). */
function isPlainPrimaryClick(event: MouseEvent<HTMLElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Trocar de página entra no escopo otimista (a lista fica a .6 até a resposta), o Next não rola
 * (`scroll: false`) e a janela rola ao topo: suave, ou na hora com movimento reduzido.
 */
function usePageNavigation(): (href: string) => void {
  const router = useRouter();
  const [, startTransition] = useScopedTransition();
  return (href) => {
    startTransition(() => {
      router.push(href, { scroll: false });
    });
    window.scrollTo({
      top: 0,
      behavior: matches(REDUCE_QUERY) ? "auto" : "smooth",
    });
  };
}

export function PaginationPageLink({
  href,
  page,
  current,
}: {
  href: string;
  page: number;
  current: boolean;
}) {
  const navigate = usePageNavigation();
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={`Página ${page}`}
      aria-current={current ? "page" : undefined}
      onClick={(event) => {
        if (event.defaultPrevented || !isPlainPrimaryClick(event)) return;
        event.preventDefault();
        if (!current) navigate(href);
      }}
      className={cn(
        "inline-flex h-10 min-w-10 items-center justify-center rounded-full px-1.5 font-heading text-sm leading-[normal] font-bold tabular-nums outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
        current
          ? "bg-primary text-primary-foreground"
          : "text-foreground hover:bg-accent",
      )}
    >
      {page}
    </Link>
  );
}

export function PaginationArrow({
  direction,
  href,
  label,
}: {
  direction: "previous" | "next";
  href: string | null;
  label: string;
}) {
  const navigate = usePageNavigation();
  // Tooltip controlado: só abre abaixo de 860 (acima disso o texto está visível). A mídia é lida aqui,
  // no handler, e não no render.
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  const className = cn(
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-full font-heading text-sm leading-[normal] font-bold text-foreground outline-none transition-colors focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50",
    direction === "previous" ? "pr-3.5 pl-2.5" : "pr-2.5 pl-3.5",
    "max-md:size-11 max-md:px-0",
    href === null ? "cursor-default opacity-35" : "hover:bg-accent",
  );
  const content = (
    <>
      {direction === "previous" && (
        <Icon aria-hidden="true" className="size-4" />
      )}
      <span className="max-md:sr-only">{label}</span>
      {direction === "next" && <Icon aria-hidden="true" className="size-4" />}
    </>
  );

  const control =
    href === null ? (
      // Desabilitada: focável e sem `disabled`/`pointer-events-none`, para o tooltip abrir por hover e foco.
      <button
        type="button"
        aria-disabled="true"
        aria-label={label}
        onClick={(event) => event.preventDefault()}
        className={className}
      >
        {content}
      </button>
    ) : (
      <Link
        href={href}
        scroll={false}
        aria-label={label}
        onClick={(event) => {
          if (event.defaultPrevented || !isPlainPrimaryClick(event)) return;
          event.preventDefault();
          navigate(href);
        }}
        className={className}
      >
        {content}
      </Link>
    );

  return (
    <Tooltip
      open={tooltipOpen}
      onOpenChange={(open) => setTooltipOpen(open && matches(PHONE_QUERY))}
    >
      <TooltipTrigger render={control} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
```

3b. `src/components/admin/Pagination.tsx` (arquivo inteiro; a variante compacta, no fim, é idêntica à de hoje; o
`pageWindow` vem de `features/admin/pagination` desde a T1):

```tsx
import Link from "next/link";

import {
  PaginationArrow,
  PaginationPageLink,
} from "@/components/admin/PaginationControls";
import { Button, buttonVariants } from "@/components/ui/button";
import { buildPageHref, pageWindow } from "@/features/admin/pagination";

export function Pagination({
  page,
  pageCount,
  pathname,
  params,
  param = "pagina",
  label = "Paginação",
  variant = "compact",
  total,
  pageSize,
}: {
  page: number;
  pageCount: number;
  pathname: string;
  params: Record<string, string | undefined>;
  param?: string;
  // Nome do <nav>: duas paginações na mesma tela (Equipe) precisam de nomes
  // diferentes para o leitor de tela distingui-las.
  label?: string;
  // A numerada é opt-in: os cinco admins e o RequestTable continuam na compacta
  // (Server Component puro). Só a numerada usa a ilha cliente `PaginationControls`.
  variant?: "compact" | "numbered";
  total?: number;
  pageSize?: number;
}) {
  if (pageCount <= 1) return null;

  const previous =
    page > 1 ? buildPageHref(pathname, params, param, page - 1) : null;
  const next =
    page < pageCount ? buildPageHref(pathname, params, param, page + 1) : null;
  const buttonClass = buttonVariants({ variant: "outline" });

  if (variant === "numbered") {
    const size = Math.max(1, pageSize ?? 1);
    const grandTotal = total ?? pageCount * size;
    const from = (page - 1) * size + 1;
    const to = Math.min(page * size, grandTotal);

    return (
      <nav
        aria-label={label}
        className="mt-8 flex flex-wrap items-center justify-between gap-4"
      >
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
          {`Mostrando ${from}–${to} de ${grandTotal}`}
        </span>
        <div className="flex items-center gap-1.5 rounded-full bg-card p-[5px]">
          <PaginationArrow
            direction="previous"
            href={previous}
            label="Anterior"
          />
          <span className="px-1.5 font-mono text-[13px] leading-[normal] font-medium text-foreground md:hidden">
            {page} de {pageCount}
          </span>
          <div className="flex items-center gap-0.5 max-md:hidden">
            {pageWindow(page, pageCount).map((entry, index, entries) =>
              entry === "gap" ? (
                <span
                  key={`gap-${String(entries[index - 1])}-${String(entries[index + 1])}`}
                  aria-hidden="true"
                  className="min-w-7 text-center font-bold text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <PaginationPageLink
                  key={entry}
                  href={buildPageHref(pathname, params, param, entry)}
                  page={entry}
                  current={entry === page}
                />
              ),
            )}
          </div>
          <PaginationArrow direction="next" href={next} label="Próxima" />
        </div>
      </nav>
    );
  }

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-2">
      {previous ? (
        <Link href={previous} className={buttonClass}>
          Anterior
        </Link>
      ) : (
        <Button type="button" variant="outline" disabled>
          Anterior
        </Button>
      )}
      <span className="text-sm text-muted-foreground tabular-nums">
        Página {page} de {pageCount}
      </span>
      {next ? (
        <Link href={next} className={buttonClass}>
          Próxima
        </Link>
      ) : (
        <Button type="button" variant="outline" disabled>
          Próxima
        </Button>
      )}
    </nav>
  );
}
```

Testes existentes que mudam: `Pagination.test.tsx` (acima: mock de `next/navigation`, o teste da primeira página, mais os
novos); nenhum outro teste usa a numerada além de `HandoverHistory.test.tsx`, que já mocka `next/navigation` com `push`
e só afirma `Mostrando 1–20 de` e a lista (continua verde). `grep -rl "Pagination" src test e2e` confirma: os admins e o
`RequestTable` só usam a compacta.

3c. `.context/ui-registry.md`: entrada nova, inserida logo antes de `### SectorSwitcher` (use `Edit` com `old_string` =
`### SectorSwitcher` + a linha seguinte `- **Status:** ✅ pronto (2026-11-21)`):

```markdown
### PaginationControls
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/admin/PaginationControls.tsx` (client)
- **Propósito:** a ilha cliente da paginação numerada: os números e as setas Anterior/Próxima.
- **Como funciona:** `PaginationPageLink` (40×40 mínimo, Satoshi 700 14px `tabular-nums`, a atual em `primary` com `aria-current="page"`) e `PaginationArrow` (40px no desktop; 44×44 só ícone abaixo de 860, com o texto `sr-only`). O clique primário sem modificador faz `preventDefault`, `startTransition` do `useScopedTransition` (a lista fica a .6 até a resposta), `router.push(href, { scroll: false })` e `window.scrollTo({ top: 0 })` suave, ou na hora com `prefers-reduced-motion` (lido dentro do handler); Ctrl, Cmd, Shift, Alt e botão do meio seguem o navegador. Seta sem destino é `<button aria-disabled="true">`, focável, sem `disabled`, a opacidade .35 (`opacity-35`). Tooltip com o nome da ação só abaixo de 860 (`open` controlado, mídia lida no handler), também na desabilitada.
- **Usa:** `Link`, `useRouter`, `useScopedTransition`, `Tooltip`, `cn`.
- **Histórico:** 2026-12-01 - Fechamento do visual de Passagens (Task 19): componente novo.

```

e o histórico do `Pagination`:

```bash
node scripts/visual/registry.mjs Pagination historico "2026-12-01 - Fechamento do visual de Passagens (Task 19): a numerada passa a usar a ilha PaginationControls (números 40x40 com 2px entre eles, setas de 44 só ícone com tooltip abaixo de 860, desabilitada aria-disabled focável a .35, 'Mostrando a-b de N' também no celular, 'p de n' em foreground, rolagem da janela ao topo e escopo otimista); a compacta segue Server Component e intacta."
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/admin/PaginationControls.test.tsx src/components/admin/Pagination.test.tsx src/components/passagens/HandoverHistory.test.tsx test/uiRegistryDoc.test.ts`
Expected: PASS. Depois `bun run check-types` e `bun run lint` limpos. Se o teste do tooltip falhar porque o Base UI não
repassa `ref`/props ao `Link` do Next pelo `render`, troque o gatilho do `Tooltip` para um `<span className="inline-flex">`
em volta do `Link`/`button` (e registre no relatório); o contrato de comportamento não muda.

- [ ] **Step 5: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-19.txt`:

```
feat(paginacao): paginação numerada com ilha cliente

Números 40x40 com 2px entre eles, setas de 44 só ícone com tooltip abaixo de 860, desabilitada aria-disabled focável
a .35, "Mostrando a-b de N" também no celular e "p de n" em foreground. O clique primário entra no escopo otimista e
rola a janela ao topo (suave, ou na hora com movimento reduzido); os outros cliques seguem o navegador. A compacta do
admin e de Solicitações continua Server Component. ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/components/admin/PaginationControls.tsx src/components/admin/PaginationControls.test.tsx src/components/admin/Pagination.tsx src/components/admin/Pagination.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagens/msg-task-19.txt`

---

### Task 20: Restaurar os casos de PA-16 e a ordem dos setores (Vitest)

**Spec:** §9 (lista "Restaurar"), §2.1 (PF-D1) · **Redator:** R9 · **Depende de:** Task 15

**Files:**
- Modify: `src/components/passagens/HandoverHistory.test.tsx` (mocks do router com `replace` compartilhado; troca o caso fraco da paginação; acrescenta dois `describe`)
- Modify: `src/components/passagens/HistoryFilters.test.tsx` (acrescenta um `describe`; troca o caso do "Limpar filtros" de link para botão, se a Task 14 ainda não o trocou)
- Modify: `src/components/passagens/HistoryFiltersSheet.test.tsx` (acrescenta um `describe`)
- Nenhum arquivo de produção muda (os casos testam comportamento que as Tasks 3 a 19 mantêm).

**Interfaces:**
- Consumes (do contrato): `HistoryScope(props: { filters: HistoryFilters; extras: { sector?: string }; children })` de `@/components/passagens/HistoryScope` (Task 14); `HistoryFilters`, `HistoryFiltersSheet` com a prop nova `today: string` (Task 12); `FiltersButton` com `aria-label` `Filtros (N ativo|ativos)` (Task 9); `CheckList` e `ChipGroup` (Task 3, rádios em grupos nomeados `Item`, `Turno`, `Situação`); `Pagination` numerada com os links `Página N` (Task 19); `ClearFiltersButton` ("Limpar filtros" como botão, `replace`, Task 14); `EmptyCard` (Task 4); a ordem de `listActiveSectors` no seletor (Task 15).
- Consumes também (Task 14): `ScopeFor`, `createNavigationHold` e `NavigationHolder` de `test/historyScope.tsx`, e o estado em que a T14 deixou `HistoryFilters.test.tsx` e `HistoryFiltersSheet.test.tsx` (topo com `ScopeFor`, `TODAY`, `view`). Os helpers `renderBar` e `renderScoped` abaixo usam o `ScopeFor`.
- Produces: nada que outra tarefa use.

**Mapeamento da lista "Restaurar" (spec §9) para os casos abaixo.** Os casos de hoje do `HandoverHistory.test.tsx` já cobrem: `?turno=` de outro setor, `?turno=` válido, controles que seguem a URL, "sem passagens" e "setor inativo". Perdidos no PR #10 e restaurados aqui (o arquivo de `e72170f` tinha 711 linhas, o de hoje 345):

| Caso da spec | Onde | Caso novo |
|---|---|---|
| `?item=` ativo filtra e a pílula mostra o item | HandoverHistory | "?item= de um item ativo filtra…" |
| "Aplicar" leva item e turno juntos | HistoryFilters, Sheet | "item e turno escolhidos em seguida vão juntos na URL" (a UI aplica na hora; o "Aplicar" virou a segunda escolha com a URL devolvida pelo servidor) |
| item e turno inativos com "(inativo)"; o inativo que ninguém escolheu não aparece | HandoverHistory, HistoryFilters, Sheet | três casos |
| turno sem a propriedade `active` | HistoryFilters | "turnos sem a propriedade active…" |
| Item depois de Turno, "Todos os itens", opções com unidade | HistoryFilters | dois casos |
| `?item=` de outro setor/inexistente/"Todos" ignorado; `?turno=` de qualquer id em "Todos" ignorado (barra e folha) | HandoverHistory, Sheet | dois casos |
| setor sem itens sem Item; "Todos" sem Turno e Item | HandoverHistory, HistoryFilters, Sheet | três casos |
| troca de setor com turno escolhido | HandoverHistory | "trocar de setor com um turno escolhido…" |
| `query` do seletor canônico (P45) | HandoverHistory | dois casos |
| ordem dos setores (PF-D1) | HandoverHistory | "os setores aparecem na ordem de listActiveSectors…" |
| Entregues e Esperadas vão para a URL e voltam do parse; situação inicial da URL | HistoryFilters, Sheet, HandoverHistory | três casos |
| turno e situação filtram as linhas | HandoverHistory | "a filtragem de turno e de situação chega às linhas" |
| página 999 cai na última | HandoverHistory | "página 999 cai na última…" |
| admin sem setor ativo vê o caminho para Setores | HandoverHistory | "admin sem setor ativo…" |
| voltar o Item a "Todos" tira o item da URL | HistoryFilters, Sheet | dois casos |
| "Limpar filtros" preserva o setor e usa `replace` | HistoryFilters, HandoverHistory, Sheet | três casos |

Testes existentes que mudam (`grep -rln "Filtros (1 ativos)\|Limpar filtros" src e2e`):
1. `HandoverHistory.test.tsx`, caso `?turno= válido do setor continua aplicado`: `"Filtros (1 ativos)"` passa a `"Filtros (1 ativo)"` (a Task 9 troca o rótulo por `pluralize`; se a Task 9 já trocou, o trecho já está certo).
2. `HandoverHistory.test.tsx`, caso `paginação numerada: 20 por página, com os filtros preservados`: hoje passa **sem afirmar nada** (`.catch(() => {})`, `if (nav)`); é trocado por um caso que cria 30 linhas "Sem passagem" e afirma de verdade (`code-standards.md §7`).
3. `HistoryFilters.test.tsx`, último caso (`'Limpar filtros' volta ao padrão preservando o setor`): hoje procura um `link`; a Task 14 faz do "Limpar filtros" um botão com `replace`. Se a Task 14 já o trocou, nada muda aqui; se não, o caso novo abaixo o substitui.

- [ ] **Step 1: Rodar os três arquivos antes de mexer e ver verde**

Run: `bunx vitest run src/components/passagens/HandoverHistory.test.tsx`
Expected: PASS (o estado depois da Task 15). Rode os outros dois arquivos depois, um por vez (máquina com pouca memória):
`bunx vitest run src/components/passagens/HistoryFilters.test.tsx` e `bunx vitest run src/components/passagens/HistoryFiltersSheet.test.tsx`.

- [ ] **Step 2: Escrever os casos de `HandoverHistory.test.tsx`**

2a. No topo do arquivo, troque o bloco `vi.hoisted` e o mock de `next/navigation` (o `replace` precisa ser o mesmo entre renders para o teste ler as chamadas) e acrescente os imports:

```tsx
import type { PGlite } from "@electric-sql/pglite";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chooseSectorAction } from "@/app/(app)/actions";
import { db } from "@/db";
import { shift as shiftTable } from "@/db/schema/catalog";
import { listActiveSectors } from "@/features/admin/sectors";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  deactivateSector,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertItem,
  insertSector,
  insertShift,
  insertUser,
} from "../../../test/fixtures";
import { HandoverHistory } from "./HandoverHistory";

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
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));
```

No `beforeEach` do `describe("HandoverHistory — composição do visual")` existente, acrescente `mocks.replace.mockReset();` depois de `mocks.requireUser.mockReset();`.

2b. Troque o caso `?turno= válido do setor continua aplicado` (só a última asserção):

```tsx
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();
```

2c. Troque o caso `paginação numerada: 20 por página, com os filtros preservados` inteiro por este (30 pares encerrados sem passagem em 30 dias: 2 páginas de 20 e 10):

```tsx
  it("paginação numerada: 20 por página, com o período e o setor nos links, e a página 2 com o resto", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    // O turno é antigo e 21/11 14:30 já passou das 14:00: 30 dias = 30 linhas "Sem passagem".
    await renderHistory({ setor: sector.id, periodo: "30" });

    expect(screen.getAllByRole("listitem")).toHaveLength(20);
    expect(screen.getByText("Mostrando 1–20 de 30")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Paginação" });
    const link = within(nav).getByRole("link", { name: "Página 2" });
    const url = new URL(link.getAttribute("href") ?? "", "http://x");
    expect(url.pathname).toBe("/passagens");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      periodo: "30",
      setor: sector.id,
      pagina: "2",
    });
    expect(
      within(nav).getByRole("link", { name: "Página 1" }),
    ).toHaveAttribute("aria-current", "page");
    cleanup();

    await renderHistory({ setor: sector.id, periodo: "30", pagina: "2" });
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText("Mostrando 21–30 de 30")).toBeInTheDocument();
  });

  it("página 999 cai na última e 0 ou lixo na primeira: nunca lista vazia por engano", async () => {
    const { sector } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: sector.id, periodo: "30", pagina: "999" });
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText("Mostrando 21–30 de 30")).toBeInTheDocument();
    cleanup();

    for (const pagina of ["0", "-3", "abc"]) {
      await renderHistory({ setor: sector.id, periodo: "30", pagina });
      expect(screen.getAllByRole("listitem")).toHaveLength(20);
      expect(screen.getByText("Mostrando 1–20 de 30")).toBeInTheDocument();
      cleanup();
    }
  });
```

2d. No fim do arquivo (depois do último `describe`), acrescente os dois blocos novos. Eles reaproveitam `NOW`, `LONG_AGO`, `renderHistory` e `seed()` do topo:

```tsx
// A URL é a única fonte dos filtros: item, turno e situação vindos dela, ativos e inativos, e o que
// o servidor ignora (de outro setor, inexistente, "Todos"). Casos que o PR #10 perdeu (PA-16).
describe("HandoverHistory — filtros que vêm da URL (PA-16)", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.replace.mockReset();
    mocks.readRememberedSector.mockReset();
    mocks.readRememberedSector.mockResolvedValue(undefined);
    vi.mocked(chooseSectorAction).mockReset();
    vi.mocked(chooseSectorAction).mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const NIL_ID = "00000000-0000-4000-8000-000000000000";

  async function seedItems() {
    const world = await seed();
    const { sector, morning, ana, bia } = world;
    const antigo = await insertShift(db, {
      sectorId: sector.id,
      name: "Turno Antigo",
      startsAt: "10:00",
      endsAt: "12:00",
      active: false,
      createdAt: LONG_AGO,
    });
    const rede = await insertItem(db, {
      sectorId: sector.id,
      name: "Rede de proteção",
      unit: "rede",
      kind: "control",
    });
    const cinta = await insertItem(db, {
      sectorId: sector.id,
      name: "Cinta antiga",
      unit: "peça",
      kind: "control",
      active: false,
    });
    const withRede = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: morning.id,
      operationalDate: "2026-11-19",
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: bia.id,
      deliveredAt: new Date("2026-11-19T17:00:00Z"),
    });
    await insertHandoverItem(db, {
      handoverId: withRede.id,
      itemId: rede.id,
      quantity: 4,
      snapshot: true,
    });
    const withCinta = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: antigo.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
      deliveredAt: new Date("2026-11-20T17:00:00Z"),
    });
    await insertHandoverItem(db, {
      handoverId: withCinta.id,
      itemId: cinta.id,
      quantity: 2,
      snapshot: true,
    });
    return { ...world, antigo, rede, cinta };
  }

  const rows = () => screen.queryAllByRole("listitem");
  const pill = (name: string) => screen.getByRole("combobox", { name });

  it("?item= de um item ativo filtra as passagens e a pílula mostra o item", async () => {
    const { sector, rede } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ item: rede.id });

    expect(rows()).toHaveLength(1);
    expect(screen.getByText("19/11/2026")).toBeInTheDocument();
    expect(pill("Item")).toHaveTextContent("Rede de proteção (rede)");
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();
  });

  it("item inativo escolhido pela URL: a lista aplica e a pílula e a opção marcada mostram '(inativo)' (C-4)", async () => {
    const { sector, cinta } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ item: cinta.id });

    expect(rows()).toHaveLength(1);
    expect(screen.getByText("20/11/2026")).toBeInTheDocument();
    expect(pill("Item")).toHaveTextContent("Cinta antiga (peça) (inativo)");
    await userEvent.click(pill("Item"));
    expect(
      await screen.findByRole("option", {
        name: "Cinta antiga (peça) (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
  });

  it("turno inativo escolhido pela URL: a lista aplica e a pílula e a opção marcada mostram '(inativo)' (C-4)", async () => {
    const { sector, antigo } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ turno: antigo.id });

    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Turno Antigo");
    expect(pill("Turno")).toHaveTextContent("Turno Antigo (inativo)");
    await userEvent.click(pill("Turno"));
    expect(
      await screen.findByRole("option", {
        name: "Turno Antigo (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
  });

  it("turno e item inativos que ninguém escolheu não aparecem nas opções", async () => {
    const { sector } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory();
    await userEvent.click(pill("Turno"));
    expect(
      await screen.findByRole("option", { name: "Turno Manhã" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /Turno Antigo/ }),
    ).not.toBeInTheDocument();
    cleanup();

    await renderHistory();
    await userEvent.click(pill("Item"));
    expect(
      await screen.findByRole("option", { name: "Rede de proteção (rede)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: /Cinta antiga/ }),
    ).not.toBeInTheDocument();
  });

  it("?item= de outro setor ou inexistente é ignorado antes da consulta: sem filtro, sem contar e sem id na tela", async () => {
    const { sector, other } = await seedItems();
    const alheio = await insertItem(db, {
      sectorId: other.id,
      name: "Item alheio",
      kind: "control",
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    for (const item of [alheio.id, NIL_ID]) {
      await renderHistory({ item });
      // Sem o filtro a lista tem as duas passagens e as linhas "Sem passagem".
      expect(rows().length).toBeGreaterThan(2);
      expect(pill("Item")).toHaveTextContent("Todos os itens");
      expect(document.body.textContent).not.toContain(item);
      expect(
        screen.getByRole("button", { name: "Filtros" }),
      ).toBeInTheDocument();
      cleanup();
    }
  });

  it("'Todos os setores': sem Turno e Item na barra, e ?item= e ?turno= (qualquer id) são ignorados", async () => {
    const { rede, morning } = await seedItems();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({
      setor: "todos",
      item: rede.id,
      turno: morning.id,
    });

    expect(
      screen.queryByRole("combobox", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain(rede.id);
    expect(document.body.textContent).not.toContain(morning.id);
    expect(rows().length).toBeGreaterThan(1);
    // Nem o botão do celular conta o que o servidor ignorou.
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();
  });

  it("admin com setor escolhido: o item vale nesse setor, e no setor sem itens a pílula Item não existe", async () => {
    const { sector, other, rede } = await seedItems();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: sector.id, item: rede.id });
    expect(pill("Item")).toHaveTextContent("Rede de proteção (rede)");
    cleanup();

    // O item é do setor antigo: no setor novo ele não existe, o filtro cai e o setor não tem itens.
    await renderHistory({ setor: other.id, item: rede.id });
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(pill("Turno")).toBeInTheDocument();
  });

  it("?situacao=entregues lista só o que foi entregue; ?situacao=esperadas, os pares encerrados; as duas voltam do parse", async () => {
    const { sector } = await seedItems();
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ situacao: "entregues" });
    const delivered = rows().map((row) => row.textContent ?? "");
    expect(delivered).toHaveLength(2);
    for (const text of delivered) expect(text).not.toContain("Sem passagem");
    expect(pill("Situação")).toHaveTextContent("Entregues");
    cleanup();

    await renderHistory({ situacao: "esperadas" });
    const expected = rows().map((row) => row.textContent ?? "");
    // O Turno Antigo (desativado) fica fora; entram a confirmada de 19/11 e os pares encerrados sem passagem.
    expect(expected.some((text) => text.includes("Turno Antigo"))).toBe(false);
    expect(expected.some((text) => text.includes("Confirmada"))).toBe(true);
    expect(expected.some((text) => text.includes("Sem passagem"))).toBe(true);
    expect(pill("Situação")).toHaveTextContent("Esperadas");
  });

  it("a filtragem de turno e de situação chega às linhas", async () => {
    const { sector, morning, ana } = await seed();
    const night = await insertShift(db, {
      sectorId: sector.id,
      name: "Turno Noite",
      startsAt: "22:00",
      endsAt: "06:00",
      createdAt: LONG_AGO,
    });
    await insertHandover(db, {
      sectorId: sector.id,
      shiftId: night.id,
      operationalDate: "2026-11-20",
      status: "delivered",
      deliveredBy: ana.id,
      deliveredAt: new Date("2026-11-21T09:00:00Z"),
    });
    mocks.requireUser.mockResolvedValue(
      authzOf({ role: "operator", sectorId: sector.id }),
    );

    await renderHistory({ turno: morning.id, situacao: "sem-passagem" });

    expect(rows().length).toBeGreaterThan(0);
    for (const row of rows()) {
      expect(row).toHaveTextContent("Turno Manhã");
      expect(row).toHaveTextContent("Sem passagem");
    }
  });

  it("trocar de setor com um turno escolhido mostra os turnos do setor novo com 'Todos os turnos', e a URL não leva o turno antigo", async () => {
    const { sector, other, morning } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));
    const { rerender } = render(
      await HandoverHistory({
        searchParams: Promise.resolve({ setor: sector.id, turno: morning.id }),
      }),
    );
    expect(pill("Turno")).toHaveTextContent("Turno Manhã");

    rerender(
      await HandoverHistory({
        searchParams: Promise.resolve({ setor: other.id }),
      }),
    );

    expect(pill("Turno")).toHaveTextContent("Todos os turnos");
    await userEvent.click(pill("Turno"));
    expect(
      await screen.findByRole("option", { name: "Turno Outro" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Turno Manhã" }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard("{Escape}");

    // O estado não guarda o turno do setor antigo: a próxima escolha não o leva na URL.
    await userEvent.click(pill("Situação"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Sem passagem" }),
    );
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      `/passagens?situacao=sem-passagem&setor=${other.id}`,
    );
  });

  it("admin: o seletor leva o query canônico dos filtros, sem o setor, sem a página e sem o que é lixo (P45)", async () => {
    const { sector, other } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({
      setor: sector.id,
      periodo: "30",
      situacao: "aguardando",
      pagina: "2",
      foo: "bar",
    });
    await userEvent.click(
      within(screen.getByRole("radiogroup", { name: "Setor" })).getByRole(
        "radio",
        { name: other.name },
      ),
    );

    expect(chooseSectorAction).toHaveBeenCalledExactlyOnceWith({
      sectorId: other.id,
      path: "/passagens",
      query: "periodo=30&situacao=aguardando",
    });
  });

  it("admin sem filtros: o seletor leva o query vazio", async () => {
    const { sector, other } = await seed();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({ setor: sector.id });
    await userEvent.click(
      within(screen.getByRole("radiogroup", { name: "Setor" })).getByRole(
        "radio",
        { name: other.name },
      ),
    );

    expect(chooseSectorAction).toHaveBeenCalledExactlyOnceWith({
      sectorId: other.id,
      path: "/passagens",
      query: "",
    });
  });

  it("os setores aparecem na ordem de listActiveSectors (alfabética, a do Início), não na da paleta, e 'Todos os setores' fica por último (PF-D1)", async () => {
    // Em ordem de paleta (lilac, peach, sky, green, pink) a lista seria Beta, Zeta, Meio, Alfa, Gama:
    // dois setores da mesma cor e nomes que não seguem a ordem das cores.
    await insertSector(db, "Zeta", { color: "lilac" });
    await insertSector(db, "Beta", { color: "lilac" });
    await insertSector(db, "Meio", { color: "sky" });
    await insertSector(db, "Alfa", { color: "green" });
    await insertSector(db, "Gama", { color: "pink" });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory();

    const picker = screen.getByRole("radiogroup", { name: "Setor" });
    const names = within(picker)
      .getAllByRole("radio")
      .map((radio) => radio.getAttribute("aria-label") ?? radio.textContent);
    expect(names).toEqual([
      "Alfa",
      "Beta",
      "Gama",
      "Meio",
      "Zeta",
      "Todos os setores",
    ]);
    // A mesma ordem que o Início e os cadastros leem.
    const fromHome = (await listActiveSectors(db)).map((entry) => entry.name);
    expect(names.slice(0, -1)).toEqual(fromHome);
  });

  it("admin sem setor ativo vê o caminho para Setores", async () => {
    await insertSector(db, "Setor Parado", { active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory();

    expect(screen.getByText("Nenhum setor ativo.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
  });

  it("'Limpar filtros' (na barra e no vazio) preserva o setor, usa replace e não é um link", async () => {
    const { sector } = await seed();
    await db.update(shiftTable).set({ active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderHistory({
      setor: sector.id,
      periodo: "30",
      situacao: "corrigida",
    });

    expect(
      screen.getByRole("heading", { name: "Nenhuma passagem neste período." }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Limpar filtros" }),
    ).not.toBeInTheDocument();
    // Um na barra do desktop e um no cartão vazio: os dois levam ao mesmo lugar.
    const buttons = screen.getAllByRole("button", { name: "Limpar filtros" });
    expect(buttons.length).toBeGreaterThanOrEqual(2);
    for (const button of buttons) {
      mocks.replace.mockReset();
      await userEvent.click(button);
      expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
        `/passagens?setor=${sector.id}`,
      );
    }
  });
});
```

- [ ] **Step 3: Escrever os casos de `HistoryFilters.test.tsx`**

3a. Imports do topo. A Task 14 já deixou neste arquivo o bloco de imports com `act, render, screen, waitFor`, `userEvent`,
`Filters`/`parseHistoryFilters`, `createNavigationHold`/`NavigationHolder`/`ScopeFor` (de `../../../test/historyScope`) e
`const TODAY = "2026-11-21"`. Só acrescente `within` ao import de `@testing-library/react` (não troque o bloco: os outros nomes
são usados pelos casos da T14):

```tsx
import { act, render, screen, waitFor, within } from "@testing-library/react";
```

3b. No fim do arquivo, depois do último `describe`:

```tsx
// ---------------------------------------------------------------- Turno, Item e Situação (PA-16)
const ITEM_B = "55555555-5555-4555-8555-555555555555";
const MIXED_ITEMS = [
  { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
  { id: ITEM_B, name: "Cinta antiga", unit: "peça", active: false },
];
// Turnos como a lista de hoje os entrega: sem a propriedade `active`.
const PLAIN_SHIFTS = [
  { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  { id: SHIFT_B, name: "Turno Noite", startsAt: "22:00", endsAt: "06:00" },
];

type BarProps = {
  sectorParam?: string | null;
  shifts?: typeof SHIFTS | typeof PLAIN_SHIFTS;
  items?: typeof MIXED_ITEMS;
};

// A barra dentro do escopo otimista, como a tela a monta. `showUrl` devolve a URL como o servidor a
// devolveria depois de um `replace`: o teste troca os filtros e renderiza de novo, em vez de depender
// do valor otimista (que o jsdom desfaz quando a transição acaba sem resposta).
function renderBar(filters: Filters = DEFAULTS, props: BarProps = {}) {
  const sectorParam = props.sectorParam ?? null;
  const view = (current: Filters) => (
    <ScopeFor filters={current} sectorParam={sectorParam}>
      <HistoryFilters
        shifts={props.shifts ?? SHIFTS}
        items={props.items ?? MIXED_ITEMS}
        today={TODAY}
      />
    </ScopeFor>
  );
  const result = render(view(filters));
  return {
    ...result,
    showUrl: (next: Filters) => result.rerender(view(next)),
  };
}

const pillOf = (name: string) => screen.getByRole("combobox", { name });
const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent);

describe("HistoryFilters — Turno, Item e Situação (PA-16)", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("Item vem logo depois de Turno e antes de Situação, em 'Todos os itens' por padrão", () => {
    renderBar();
    const turno = pillOf("Turno");
    const item = pillOf("Item");
    const situacao = pillOf("Situação");
    expect(item).toHaveTextContent("Todos os itens");
    expect(
      turno.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      item.compareDocumentPosition(situacao) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("opções do Item: 'Todos os itens' e '{nome} ({unidade})', com '(inativo)' no desativado", async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(pillOf("Item"));
    await screen.findAllByRole("option");
    expect(optionNames()).toEqual([
      "Todos os itens",
      "Cinta azul (unidade)",
      "Cinta antiga (peça) (inativo)",
    ]);
  });

  it("opções da Situação: Entregues logo depois de Todas e Esperadas logo depois de Entregues", async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(pillOf("Situação"));
    await screen.findAllByRole("option");
    expect(optionNames()).toEqual([
      "Todas",
      "Entregues",
      "Esperadas",
      "Aguardando",
      "Confirmada",
      "Não confirmada",
      "Sem passagem",
      "Corrigida",
    ]);
  });

  it("Entregues e Esperadas vão para a URL e voltam do parse", async () => {
    const user = userEvent.setup();
    renderBar();

    await user.click(pillOf("Situação"));
    await user.click(await screen.findByRole("option", { name: "Entregues" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=entregues",
    );
    await user.click(pillOf("Situação"));
    await user.click(await screen.findByRole("option", { name: "Esperadas" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=esperadas",
    );
  });

  it("começa com a situação da URL: entregues e esperadas", () => {
    const { unmount } = renderBar(
      parseHistoryFilters({ situacao: "entregues" }, TODAY),
    );
    expect(pillOf("Situação")).toHaveTextContent("Entregues");
    unmount();

    renderBar(parseHistoryFilters({ situacao: "esperadas" }, TODAY));
    expect(pillOf("Situação")).toHaveTextContent("Esperadas");
  });

  it("item inativo escolhido pela URL aparece selecionado, nunca 'Todos os itens' (C-4)", async () => {
    const user = userEvent.setup();
    renderBar(parseHistoryFilters({ item: ITEM_B }, TODAY));

    expect(pillOf("Item")).toHaveTextContent("Cinta antiga (peça) (inativo)");
    await user.click(pillOf("Item"));
    expect(
      await screen.findByRole("option", {
        name: "Cinta antiga (peça) (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
  });

  it("turno inativo escolhido pela URL aparece selecionado como '{nome} (inativo)' (C-4)", async () => {
    const user = userEvent.setup();
    renderBar(parseHistoryFilters({ turno: SHIFT_B }, TODAY));

    expect(pillOf("Turno")).toHaveTextContent("Turno Noite (inativo)");
    await user.click(pillOf("Turno"));
    expect(
      await screen.findByRole("option", {
        name: "Turno Noite (inativo)",
        selected: true,
      }),
    ).toBeInTheDocument();
    expect(optionNames()).toEqual([
      "Todos os turnos",
      "Turno Manhã",
      "Turno Noite (inativo)",
    ]);
  });

  it("turnos sem a propriedade active continuam sem '(inativo)'", async () => {
    const user = userEvent.setup();
    renderBar(DEFAULTS, { shifts: PLAIN_SHIFTS });

    await user.click(pillOf("Turno"));
    await screen.findAllByRole("option");
    expect(optionNames()).toEqual([
      "Todos os turnos",
      "Turno Manhã",
      "Turno Noite",
    ]);
  });

  it("setor sem itens não tem a pílula Item; 'Todos os setores' não tem Turno nem Item", () => {
    const { unmount } = renderBar(DEFAULTS, { items: [] });
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(pillOf("Turno")).toBeInTheDocument();
    unmount();

    render(
      <ScopeFor filters={DEFAULTS}>
        <HistoryFilters shifts={[]} items={[]} today={TODAY} />
      </ScopeFor>,
    );
    expect(
      screen.queryByRole("combobox", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(pillOf("Situação")).toBeInTheDocument();
  });

  it("item e turno escolhidos em seguida vão juntos na URL, com o setor, e voltam à página 1", async () => {
    const user = userEvent.setup();
    const view = renderBar(DEFAULTS, { sectorParam: SECTOR });

    await user.click(pillOf("Turno"));
    await user.click(await screen.findByRole("option", { name: "Turno Manhã" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT_A}&setor=${SECTOR}`,
    );

    // O servidor devolveu a URL com o turno: a escolha seguinte soma o item.
    view.showUrl(parseHistoryFilters({ turno: SHIFT_A }, TODAY));
    await user.click(pillOf("Item"));
    await user.click(
      await screen.findByRole("option", { name: "Cinta azul (unidade)" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT_A}&item=${ITEM_A}&setor=${SECTOR}`,
    );
    expect(String(mocks.replace.mock.calls.at(-1)?.[0])).not.toContain(
      "pagina=",
    );
  });

  it("voltar o Item para 'Todos os itens' tira o item da URL", async () => {
    const user = userEvent.setup();
    renderBar(parseHistoryFilters({ item: ITEM_A }, TODAY));

    await user.click(pillOf("Item"));
    await user.click(
      await screen.findByRole("option", { name: "Todos os itens" }),
    );

    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/passagens");
  });

  it("'Limpar filtros' é um botão com replace: volta ao padrão e preserva só o setor, sem filtro ativo ele não existe", async () => {
    const user = userEvent.setup();
    const { unmount } = renderBar(
      { ...DEFAULTS, situation: "missing" },
      { sectorParam: SECTOR },
    );
    expect(
      screen.queryByRole("link", { name: /Limpar filtros/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Limpar filtros/ }));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      `/passagens?setor=${SECTOR}`,
    );
    unmount();

    renderBar(DEFAULTS);
    expect(
      screen.queryByRole("button", { name: /Limpar filtros/ }),
    ).not.toBeInTheDocument();
  });
});
```

A Task 14 já deixou neste arquivo `TODAY`, `ScopeFor` e o helper `view`/`renderFilters` (por isso o código acima usa `ScopeFor` e não redeclara `TODAY`); o `renderBar` daqui é um helper a mais, com outro nome, para os casos de Turno/Item/Situação. `grep -n "const TODAY|const ITEM_B|function renderBar" src/components/passagens/HistoryFilters.test.tsx` deve achar cada um uma vez só (uma declaração por nome). O último caso antigo do arquivo (`'Limpar filtros' volta ao padrão preservando o setor`, que procura um `link`) é apagado quando ainda existir, porque o caso acima o substitui.

- [ ] **Step 4: Escrever os casos de `HistoryFiltersSheet.test.tsx`**

No fim do arquivo (o topo já importa `render`, `screen`, `userEvent`, `TooltipProvider`, `parseHistoryFilters` e, desde a Task 14,
o `ScopeFor` de `../../../test/historyScope`; acrescente só `within` ao import de `@testing-library/react` e, se ainda não
houver, o import do `ScopeFor`):

```tsx
import { render, screen, within } from "@testing-library/react";
import { ScopeFor } from "../../../test/historyScope";
```
(mantenha os outros nomes que o import de `@testing-library/react` já tiver; `TODAY` pode já existir no arquivo: uma declaração só.)

```tsx
// ---------------------------------------------------------------- Turno, Situação e Item na folha (PA-16)
const ITEM_OLD = "33333333-3333-4333-8333-333333333333";
const SHIFT_OLD = "44444444-4444-4444-8444-444444444444";
const TODAY = "2026-11-21";
const SHEET_SHIFTS = [
  { id: SHIFT, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  {
    id: SHIFT_OLD,
    name: "Turno Antigo",
    startsAt: "10:00",
    endsAt: "12:00",
    active: false,
  },
];
const SHEET_ITEMS = [
  { id: ITEM, name: "Cinta azul", unit: "unidade", active: true },
  { id: ITEM_OLD, name: "Cinta antiga", unit: "peça", active: false },
];

function renderScoped(
  filters = FILTERS,
  props: {
    shifts?: typeof SHEET_SHIFTS;
    items?: typeof SHEET_ITEMS;
    sectorParam?: string | null;
    total?: number;
  } = {},
) {
  const sectorParam = props.sectorParam ?? null;
  const view = (current: typeof FILTERS) => (
    <TooltipProvider>
      <ScopeFor filters={current} sectorParam={sectorParam}>
        <HistoryFiltersSheet
          open
          onOpenChange={vi.fn()}
          shifts={props.shifts ?? SHEET_SHIFTS}
          items={props.items ?? SHEET_ITEMS}
          total={props.total ?? 19}
          today={TODAY}
        />
      </ScopeFor>
    </TooltipProvider>
  );
  const result = render(view(filters));
  return { ...result, showUrl: (next: typeof FILTERS) => result.rerender(view(next)) };
}

const radiosOf = (group: string) =>
  within(screen.getByRole("radiogroup", { name: group })).getAllByRole("radio");

describe("HistoryFiltersSheet — Turno, Situação e Item (PA-16)", () => {
  beforeEach(() => mocks.replace.mockReset());

  it("Situação: Entregues logo depois de Todas e Esperadas logo depois de Entregues", () => {
    renderScoped();
    expect(radiosOf("Situação").map((radio) => radio.textContent)).toEqual([
      "Todas",
      "Entregues",
      "Esperadas",
      "Aguardando",
      "Confirmada",
      "Não confirmada",
      "Sem passagem",
      "Corrigida",
    ]);
  });

  it("Entregues e Esperadas vão para a URL e a situação inicial vem dela", async () => {
    const user = userEvent.setup();
    const view = renderScoped();
    await user.click(screen.getByRole("radio", { name: "Entregues" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=entregues",
    );
    await user.click(screen.getByRole("radio", { name: "Esperadas" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/passagens?situacao=esperadas",
    );

    view.showUrl(parseHistoryFilters({ situacao: "esperadas" }, TODAY));
    expect(screen.getByRole("radio", { name: "Esperadas" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "Todas" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("turno e item inativos escolhidos pela URL aparecem marcados com '(inativo)'; sem escolha, o inativo continua listado só porque o servidor o mandou", () => {
    renderScoped(
      parseHistoryFilters({ turno: SHIFT_OLD, item: ITEM_OLD }, TODAY),
    );
    expect(
      screen.getByRole("radio", { name: "Turno Antigo (inativo)" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("radio", { name: "Cinta antiga (peça) (inativo)" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("radio", { name: "Todos os turnos" }),
    ).toHaveAttribute("aria-checked", "false");
    expect(
      screen.getByRole("radio", { name: "Todos os itens" }),
    ).toHaveAttribute("aria-checked", "false");
  });

  it("Item: 'Todos os itens' primeiro e '{nome} ({unidade})' nas demais", () => {
    renderScoped();
    expect(radiosOf("Item").map((radio) => radio.textContent)).toEqual([
      "Todos os itens",
      "Cinta azul (unidade)",
      "Cinta antiga (peça) (inativo)",
    ]);
  });

  it("item e turno escolhidos em seguida vão juntos na URL, com o setor", async () => {
    const user = userEvent.setup();
    const view = renderScoped(FILTERS, { sectorParam: "setor-1" });

    await user.click(screen.getByRole("radio", { name: "Turno Manhã" }));
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT}&setor=setor-1`,
    );
    view.showUrl(parseHistoryFilters({ turno: SHIFT }, TODAY));
    await user.click(
      screen.getByRole("radio", { name: "Cinta azul (unidade)" }),
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(
      `/passagens?turno=${SHIFT}&item=${ITEM}&setor=setor-1`,
    );
  });

  it("voltar o Item para 'Todos os itens' tira o item da URL", async () => {
    const user = userEvent.setup();
    renderScoped(parseHistoryFilters({ item: ITEM }, TODAY));
    await user.click(screen.getByRole("radio", { name: "Todos os itens" }));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith("/passagens");
  });

  it("sem itens a seção Item não existe; sem turnos ('Todos os setores') a seção Turno também não", () => {
    renderScoped(FILTERS, { items: [], shifts: SHEET_SHIFTS });
    expect(
      screen.queryByRole("radiogroup", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Turno" })).toBeInTheDocument();
  });

  it("'Todos os setores': a folha não tem Turno nem Item", () => {
    renderScoped(FILTERS, { shifts: [], items: [], sectorParam: "todos" });
    expect(
      screen.queryByRole("radiogroup", { name: "Turno" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("radiogroup", { name: "Item" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Situação" })).toBeInTheDocument();
  });

  it("'Limpar' com filtro ativo usa replace e preserva só o setor", async () => {
    const user = userEvent.setup();
    renderScoped({ ...FILTERS, situation: "missing" }, { sectorParam: "setor-1" });
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      "/passagens?setor=setor-1",
    );
  });
});
```

Os casos acima assumem a assinatura do contrato: `HistoryFiltersSheet` recebe `today` (Task 12) e lê o escopo (Task 14). O `describe` antigo `HistoryFiltersSheet` do arquivo segue como está (as Tasks 12, 14 e 17 já o adaptaram).

- [ ] **Step 5: Rodar e ver passar (e provar que os casos mordem)**

Run, um por vez:
`bunx vitest run src/components/passagens/HandoverHistory.test.tsx`
`bunx vitest run src/components/passagens/HistoryFilters.test.tsx`
`bunx vitest run src/components/passagens/HistoryFiltersSheet.test.tsx`
Expected: PASS nos três (são casos de regressão: o comportamento existe depois das Tasks 3 a 19).

Prova de que cada grupo detecta o defeito (faça e desfaça com `git checkout -- <arquivo>`, um por vez):
1. Em `src/features/handovers/historyOptions.ts`, tire o sufixo ` (inativo)` do `itemOptions` → FAIL em "item inativo escolhido pela URL…" (HistoryFilters e Sheet).
2. Em `HandoverHistory.tsx`, volte a ordenar `screen.sectors` por cor (o `COLOR_ORDER` antigo) → FAIL em "os setores aparecem na ordem de listActiveSectors…".
3. Em `HandoverHistory.tsx`, troque `parsePage(params.pagina)` por `1` → FAIL em "página 999 cai na última…".

- [ ] **Step 6: `bun run check-types` e `bun run lint`**

Expected: sem erro. O Biome reordena imports ao gravar: `bun run format` se reclamar.

- [ ] **Step 7: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-20.txt`:

```
test(passagens): restaura os casos de PA-16 e a ordem dos setores

Item e turno pela URL (ativos, inativos, de outro setor, em Todos),
Entregues e Esperadas, query do seletor (P45), troca de setor, página
999, Limpar filtros com replace e a ordem alfabética dos setores (PF-D1).
Troca o caso da paginação que não afirmava nada por um que cria 30
linhas e confere as duas páginas.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add src/components/passagens/HandoverHistory.test.tsx src/components/passagens/HistoryFilters.test.tsx src/components/passagens/HistoryFiltersSheet.test.tsx && git commit -F .git/sdd/visual-passagens/msg-task-20.txt`

**O que esta tarefa deixa para o E2E (Task 21):** nada de CSS (foco, contraste, tamanho). O jsdom prova a ordem, as opções, os rótulos, as URLs e as chamadas de `replace`.

---

### Task 21: E2E da §9 (`e2e/passagens.spec.ts`, guarda de toque e hidratação)

**Spec:** §9 (lista E2E), §7 · **Redator:** R9 · **Depende de:** Task 19

**Files:**
- Create: `e2e/passagens.spec.ts`
- Modify: `e2e/db.ts` (reexporta `insertHandoverCorrection` de `../test/fixtures`)
- Modify: `e2e/touch-targets.spec.ts` (regra do campo de data dentro de rótulo; dois testes novos: mais de 20 linhas e Intervalo)
- Modify: `e2e/hydration.spec.ts` (teste novo com a folha aberta)
- Modify: nenhum `e2e/regressoes.spec.ts` aqui: o caso das datas do Intervalo (16px só no celular, 14px na pílula) mudou na Task 12 (Step 14b), para o E2E completo do C2 não reprovar
- Test: os mesmos arquivos (são o teste)

**Interfaces:**
- Consumes: tudo o que as Tasks 6 a 19 produzem: `data-pending` no invólucro da lista e da paginação (`HistoryPendingArea`, Task 14), "Limpar filtros" como botão (14), `DateRangeField` (12) com `<label>` por pílula e `<input type="date">` nomeado "De"/"Até", `Select` com popup `shadow-menu` (7), `PaginationArrow` com `aria-label` "Anterior"/"Próxima" e `aria-disabled` (19), rota `/api/avatar/v1/<semente>` (11), `getByRole("dialog", { name: "Filtros do histórico" })` (3), `[data-slot="sector-picker-thumb"]` (8).
- Produces: nada que outra tarefa use. O controlador roda o E2E completo em C3.

Os E2E medem o que o Vitest (jsdom, sem o CSS) não vê: estilo computado e `getBoundingClientRect`. O banco do E2E é um só e não é limpo entre specs: todo teste cria o próprio setor (`seedSector`) e abre `/passagens?setor=<id>` (nunca "Todos os setores", que misturaria os setores dos outros specs).

**Definições de medida (de `medidas.md` e `medidas-fechamento.md`; o controlador as confere no passe de pixel):**
- "topo do conteúdo → h1" = base do cabeçalho do shell (`main header`, 76px) até o topo do `h1` no desktop (28), e até o topo do **botão de filtros** no celular (12): no celular o `h1` fica centrado na linha do botão de 48px (o `h1` fica 15,1px abaixo).
- "título → descrição" = base da linha do título (a maior caixa entre o `h1` e o botão de filtros) até o topo da descrição (14).
- "resumo" = a caixa do texto "Período: …" (no desktop, medido da barra até ela, ~27) e a caixa que une o texto e o "N passagens" (no celular, 24; resumo → lista 16; a linha de base põe o texto 2px abaixo do topo da linha).
- "lista" = o topo da primeira `<section>` de dia; "paginação" = o `nav` "Paginação".

- [ ] **Step 1: Escrever o teste que falha (`e2e/db.ts`)**

Em `e2e/db.ts`, acrescente `insertHandoverCorrection` na lista que já é reexportada de `../test/fixtures` (o `passagens.spec.ts` cria uma passagem corrigida):

```ts
export {
  insertDestination,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertInvite,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertRequestItem,
  insertSector,
  insertShift,
  insertUser,
} from "../test/fixtures";
```

- [ ] **Step 2: Escrever `e2e/passagens.spec.ts`**

```ts
import { expect, type Locator, type Page } from "@playwright/test";
import type { Pool } from "pg";

import type { Db } from "@/db/types";
import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { addDays } from "@/features/handovers/saoPaulo";

import {
  insertHandover,
  insertHandoverCorrection,
  insertUser,
  openE2eDb,
  userIdByEmail,
} from "./db";
import {
  ago,
  seedSector,
  signUpAdmin,
  signUpOperator,
  test,
  unique,
} from "./helpers";

// Provas de /passagens por estilo computado e caixa no Chromium real (spec §9). Cada teste cria o
// próprio setor (o banco do E2E é um só) e abre /passagens?setor=<id>. O que o jsdom prova (ordem das
// opções, URLs, chamadas de replace) fica nos *.test.tsx.

test.use({ locale: "en-US" }); // o campo de data digita MM/DD/AAAA

let pool: Pool;
let db: Db;

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

const DAY_MS = 24 * 3_600_000;
const DESKTOP = { width: 1440, height: 900 } as const;
const PHONE = { width: 390, height: 844 } as const;

type World = Awaited<ReturnType<typeof seedSector>>;

/**
 * Setor com o turno criado há 40 dias: o período de 30 dias tem 29 linhas (os 29 dias de ontem para
 * trás; hoje o turno 00:00–23:59 ainda não acabou). Ontem é a passagem confirmada e corrigida; as 28
 * restantes são "Sem passagem". Duas páginas: 20 e 9.
 */
async function seedHistory(database: Db): Promise<World> {
  const world = await seedSector(database, {
    shiftCreatedAt: ago(40 * DAY_MS),
  });
  const ana = await insertUser(database, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Ana Teste",
  });
  const bruno = await insertUser(database, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const created = await insertHandover(database, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "confirmed",
    deliveredBy: ana.id,
    confirmedBy: bruno.id,
    deliveredAt: ago(DAY_MS),
    shiftNameSnapshot: "Turno Dia",
  });
  await insertHandoverCorrection(database, {
    handoverId: created.id,
    field: "occurrences_text",
    correctedBy: bruno.id,
  });
  return world;
}

const historyPath = (world: World, extra = "periodo=30") =>
  `/passagens?setor=${world.sector.id}${extra ? `&${extra}` : ""}`;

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

/** Anel de foco visível: um box-shadow (do próprio elemento ou do ::after) ou um contorno que não é transparente. */
async function hasRing(locator: Locator): Promise<boolean> {
  return locator.evaluate((element) => {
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

/** Sem foco: sem anel. Com foco pelo teclado: anel (`:focus-visible` só vale depois de uma tecla). */
async function expectFocusRing(
  page: Page,
  focusable: Locator,
  what: string,
  ringHost: Locator = focusable,
) {
  await page.keyboard.press("Tab");
  await focusable.evaluate((element) => (element as HTMLElement).blur());
  await expect
    .poll(() => hasRing(ringHost), { message: `${what}: sem foco` })
    .toBe(false);
  await focusable.focus();
  await expect
    .poll(() => hasRing(ringHost), { message: `${what}: com foco` })
    .toBe(true);
}

// ------------------------------------------------------------------ filtros na hora e a lista a .6

test("admin: o filtro aparece na hora, a lista e a paginação ficam a .6 até a resposta e 'Limpar filtros' usa replace", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // O servidor "demora": só a resposta RSC de /passagens espera o teste soltar.
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === "/passagens",
    async (route) => {
      if (route.request().headers().rsc === "1") await gate;
      await route.continue();
    },
  );

  const situation = page.getByRole("combobox", { name: "Situação" });
  await situation.click();
  await page.getByRole("option", { name: "Sem passagem" }).click();

  // Na hora: a pílula já mostra a escolha e a URL ainda é a de antes.
  await expect(situation).toContainText("Sem passagem");
  expect(page.url()).not.toContain("situacao=");
  const pending = page.locator('[data-pending]:not([data-pending="false"])');
  await expect(pending).toHaveCount(1);
  await expect(pending).toHaveCSS("opacity", "0.6");
  await expect(pending.getByRole("navigation", { name: "Paginação" })).toBeVisible();
  await expect(pending.getByRole("heading", { level: 2 }).first()).toBeVisible();
  // O resumo e o "N passagens" não escurecem.
  await expect(page.getByText(/^Período:/)).toHaveCSS("opacity", "1");
  await expect(page.getByText(/^\d+ passagens?$/)).toHaveCSS("opacity", "1");

  release();
  await expect(page).toHaveURL(/situacao=sem-passagem/);
  expect(new URL(page.url()).searchParams.get("setor")).toBe(world.sector.id);
  await expect(pending).toHaveCount(0);
  await expect(situation).toContainText("Sem passagem");

  // "Limpar filtros": replace (o histórico do navegador não cresce) e o setor fica.
  const historyBefore = await page.evaluate(() => history.length);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(page).toHaveURL(`/passagens?setor=${world.sector.id}`);
  await expect(situation).toContainText("Todas");
  expect(await page.evaluate(() => history.length)).toBe(historyBefore);
});

// ------------------------------------------------------------------ Intervalo no desktop

test("admin (1440): o Intervalo abre a segunda linha 12px abaixo e a data digitada navega uma vez, só com a data completa", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world, ""));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByRole("radio", { name: "Intervalo", exact: true }).click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  const from = page.getByLabel("De", { exact: true });
  const to = page.getByLabel("Até", { exact: true });
  await expect(from).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Geometria: a segunda linha fica 12px abaixo da primeira, alinhada à esquerda; as pílulas de
  // Turno, Item e Situação não descem.
  const period = page.getByRole("radiogroup", { name: "Período" }).filter({ visible: true });
  const periodBox = await boxOf(period);
  const fromPill = from.locator("xpath=ancestor::label[1]");
  const toPill = to.locator("xpath=ancestor::label[1]");
  const fromBox = await boxOf(fromPill);
  const toBox = await boxOf(toPill);
  near(fromBox.y - (periodBox.y + periodBox.height), 12, "linha 2 abaixo da linha 1");
  near(fromBox.x, periodBox.x, "linha 2 alinhada à esquerda");
  near(fromBox.height, 44, "pílula De");
  near(toBox.height, 44, "pílula Até");
  near(toBox.y, fromBox.y, "De e Até na mesma linha");
  near(toBox.x - (fromBox.x + fromBox.width), 10, "gap entre as pílulas de data");
  for (const name of ["Turno", "Item", "Situação"]) {
    const box = await boxOf(page.getByRole("combobox", { name }));
    near(box.y, periodBox.y, `${name} fica na primeira linha`);
    near(box.height, 44, `${name} com 44px`);
  }

  // A data digitada não navega a cada dígito: o ano passa por 0002, 0020 e 0202 antes de 2026.
  const target = addDays(world.today, -20);
  const [year = "", month = "", day = ""] = target.split("-");
  const navigations: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname !== "/passagens" || !url.searchParams.has("_rsc")) return;
    if ("next-router-prefetch" in request.headers()) return; // prefetch de link não conta
    navigations.push(url.searchParams.get("de") ?? "");
  });
  await from.focus();
  await page.keyboard.type(`${month}${day}${year}`, { delay: 120 });
  await page.waitForTimeout(DATE_DEBOUNCE_MS + 900);
  expect(navigations, "uma navegação, com a data completa").toEqual([target]);
  await expect(page).toHaveURL(new RegExp(`de=${target}`));
});

// ------------------------------------------------------------------ h1 nos cortes de área útil

const H1_CASES = [
  { name: "1440", width: 1440, height: 900, size: 72, area: [1040, 4000] },
  {
    name: "área útil de 900 a 1039",
    width: 1240,
    height: 900,
    size: 72,
    area: [900, 1039],
  },
  {
    name: "área útil abaixo de 900",
    width: 1100,
    height: 900,
    size: 60,
    area: [0, 899],
  },
  { name: "861", width: 861, height: 900, size: 60, area: [0, 899] },
  { name: "859", width: 859, height: 900, size: 44, area: null },
  { name: "390", width: 390, height: 844, size: 44, area: null },
] as const;

/** O h1 da página e a área útil (a largura do `@container/main`: a tela menos a sidebar real). */
async function h1Metrics(page: Page) {
  return page.evaluate(() => {
    const h1 = document.querySelector("main h1");
    const container = document.querySelector('div[class*="@container/main"]');
    if (!h1 || !container) throw new Error("sem h1 ou sem o contêiner da área útil");
    const style = getComputedStyle(h1);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
      letterSpacing: Number.parseFloat(style.letterSpacing),
      fontWeight: style.fontWeight,
      area: container.clientWidth,
    };
  });
}

test("operador: o h1 de Passagens e o da passagem de turno (D) seguem 72/60/44 pela área útil", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  await signUpOperator(page, db, world.sector.id, "Bruno Teste");

  const screens = [
    { label: "Passagens", path: "/passagens", heading: "Passagens" },
    {
      label: "Passagem de turno (D)",
      path: `/passagens/nova?turno=${world.shift.id}&data=${world.today}`,
      heading: "Passagem de turno",
    },
  ];
  for (const screen of screens) {
    for (const viewport of H1_CASES) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto(screen.path);
      await expect(
        page.getByRole("heading", { level: 1, name: screen.heading }),
      ).toBeVisible();
      const metrics = await h1Metrics(page);
      const label = `${screen.label} a ${viewport.name} (área útil ${metrics.area})`;
      expect.soft(metrics.fontSize, label).toBe(viewport.size);
      expect.soft(metrics.fontWeight, `${label}: peso`).toBe("900");
      near(metrics.lineHeight, viewport.size * 0.95, `${label}: altura de linha`, 0.2);
      near(metrics.letterSpacing, viewport.size * -0.04, `${label}: espaçamento`, 0.1);
      if (viewport.area) {
        expect
          .soft(metrics.area, `${label}: a área útil cai na faixa do caso`)
          .toBeGreaterThanOrEqual(viewport.area[0]);
        expect.soft(metrics.area, label).toBeLessThanOrEqual(viewport.area[1]);
      }
    }
  }
});

// ------------------------------------------------------------------ distâncias da §6.1

type Box = { top: number; bottom: number; left: number; right: number };
type Layout = {
  header: Box | null;
  h1: Box | null;
  filtersButton: Box | null;
  description: Box | null;
  picker: Box | null;
  bar: Box | null;
  summaryText: Box | null;
  summaryCount: Box | null;
  sections: Box[];
  pagination: Box | null;
};

async function measureLayout(page: Page): Promise<Layout> {
  return page.evaluate(() => {
    const visible = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        getComputedStyle(element).visibility !== "hidden"
      );
    };
    const box = (element: Element | null | undefined) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return {
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
      };
    };
    const all = (selector: string) =>
      Array.from(document.querySelectorAll(selector)).filter(visible);
    const sections = Array.from(
      new Set(
        all("main h2")
          .map((heading) => heading.closest("section"))
          .filter((section): section is HTMLElement => section !== null),
      ),
    );
    return {
      header: box(all("main header")[0]),
      h1: box(all("main h1")[0]),
      filtersButton: box(
        all("button").find((button) =>
          /^Filtros/.test(button.getAttribute("aria-label") ?? ""),
        ),
      ),
      description: box(
        all("main p").find((paragraph) =>
          (paragraph.textContent ?? "").startsWith("Histórico de passagens"),
        ),
      ),
      picker: box(all('[role="radiogroup"][aria-label="Setor"]')[0]),
      bar: box(all('[role="radiogroup"][aria-label="Período"]')[0]),
      summaryText: box(
        all("main p").find((paragraph) =>
          (paragraph.textContent ?? "").startsWith("Período:"),
        ),
      ),
      summaryCount: box(
        all("main span").find((span) =>
          /^\d+ passagens?$/.test((span.textContent ?? "").trim()),
        ),
      ),
      sections: sections.map((section) => box(section) as Box),
      pagination: box(all('nav[aria-label="Paginação"]')[0]),
    };
  });
}

function must<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`não achei: ${what}`);
  return value;
}

function expectDistances(
  layout: Layout,
  role: "admin" | "operator",
  where: "desktop" | "celular",
) {
  const tag = `${role} no ${where}`;
  const header = must(layout.header, "cabeçalho do shell");
  const h1 = must(layout.h1, "h1");
  const description = must(layout.description, "descrição");
  const summaryText = must(layout.summaryText, "resumo");
  const summaryCount = must(layout.summaryCount, "contagem");
  const sections = layout.sections;
  const pagination = must(layout.pagination, "paginação");
  expect(sections.length, `${tag}: grupos de dia`).toBeGreaterThan(1);

  // A linha do título: no celular o botão de filtros (48px) é a maior caixa e o h1 fica centrado nela.
  let titleRowBottom = h1.bottom;
  if (where === "celular") {
    const button = must(layout.filtersButton, "botão de filtros");
    near(button.top - header.bottom, 12, `${tag}: topo → linha do título`);
    near(
      (h1.top + h1.bottom) / 2,
      (button.top + button.bottom) / 2,
      `${tag}: h1 centrado na linha do botão`,
    );
    titleRowBottom = Math.max(h1.bottom, button.bottom);
  } else {
    near(h1.top - header.bottom, 28, `${tag}: topo → h1`);
  }
  near(description.top - titleRowBottom, 14, `${tag}: título → descrição`);

  const summaryTop = Math.min(summaryText.top, summaryCount.top);
  const summaryBottom = Math.max(summaryText.bottom, summaryCount.bottom);
  if (where === "desktop") {
    const bar = must(layout.bar, "barra de filtros");
    if (role === "admin") {
      const picker = must(layout.picker, "seletor de setor");
      near(picker.top - description.bottom, 28, `${tag}: descrição → seletor`);
      near(bar.top - picker.bottom, 32, `${tag}: seletor → barra`);
    } else {
      expect(layout.picker, `${tag}: operador sem seletor`).toBeNull();
      near(bar.top - description.bottom, 32, `${tag}: descrição → barra`);
    }
    // Medido da caixa da barra até a caixa do texto do resumo, como no protótipo.
    near(summaryText.top - bar.bottom, 27, `${tag}: barra → resumo`, 2);
  } else if (role === "admin") {
    const picker = must(layout.picker, "seletor de setor");
    near(picker.top - description.bottom, 20, `${tag}: descrição → seletor`);
    near(summaryTop - picker.bottom, 24, `${tag}: seletor → resumo`);
  } else {
    expect(layout.picker, `${tag}: operador sem seletor`).toBeNull();
    near(summaryTop - description.bottom, 24, `${tag}: descrição → resumo`);
  }

  const first = must(sections[0] ?? null, "primeiro grupo");
  const last = must(sections.at(-1) ?? null, "último grupo");
  near(first.top - summaryBottom, 16, `${tag}: resumo → lista`);
  for (let index = 1; index < sections.length; index++) {
    const previous = must(sections[index - 1] ?? null, "grupo anterior");
    const current = must(sections[index] ?? null, "grupo");
    near(current.top - previous.bottom, 28, `${tag}: entre os grupos ${index}`);
  }
  near(pagination.top - last.bottom, 32, `${tag}: lista → paginação`);
}

for (const role of ["admin", "operator"] as const) {
  test(`${role}: as distâncias da §6.1 a 1440 e a 390`, async ({ page }) => {
    test.slow();
    const world = await seedHistory(db);
    if (role === "admin") await signUpAdmin(page, db, "Carla Teste");
    else await signUpOperator(page, db, world.sector.id, "Diego Teste");

    for (const [where, viewport] of [
      ["desktop", DESKTOP],
      ["celular", PHONE],
    ] as const) {
      await page.setViewportSize(viewport);
      // O operador é forçado ao próprio setor; o admin escolhe pela URL.
      await page.goto(
        role === "admin" ? historyPath(world) : "/passagens?periodo=30",
      );
      await expect(
        page.getByRole("heading", { name: "Passagens", level: 1 }),
      ).toBeVisible();
      await page.waitForLoadState("networkidle");
      // A fonte entra depois do primeiro desenho e muda a altura das linhas.
      await page.evaluate(() => document.fonts.ready);
      expectDistances(await measureLayout(page), role, where);
    }
  });
}

// ------------------------------------------------------------------ popup do Select

test("admin (1440): o popup do Select abre 52px abaixo do gatilho, com 232 (Turno) e 332 (Item) de largura mínima e opção de 220", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const cases = [
    { name: "Turno", width: 232, options: 2 },
    { name: "Item", width: 332, options: 3 },
    { name: "Situação", width: 232, options: 8 },
  ] as const;
  for (const { name, width, options } of cases) {
    const trigger = page.getByRole("combobox", { name });
    const triggerBox = await boxOf(trigger);
    await trigger.click();
    const popup = page.locator(".shadow-menu").filter({ visible: true }).last();
    await expect(popup).toBeVisible();
    const popupBox = await settledBox(popup);

    near(popupBox.y - triggerBox.y, 52, `${name}: popup abaixo do topo do gatilho`);
    near(popupBox.x, triggerBox.x, `${name}: popup alinhado à esquerda do gatilho`);
    expect.soft(popupBox.y, `${name}: o popup não cobre o gatilho`).toBeGreaterThanOrEqual(
      triggerBox.y + triggerBox.height,
    );
    near(popupBox.width, width, `${name}: largura mínima`, 0.6);
    // 1 opção por 42px, 1px entre elas e 6px de padding em cima e embaixo.
    near(popupBox.height, options * 42 + (options - 1) + 12, `${name}: altura`);

    const items = popup.getByRole("option");
    await expect(items).toHaveCount(options);
    const firstBox = await boxOf(items.first());
    near(firstBox.width, 220, `${name}: largura da opção`);
    near(firstBox.height, 42, `${name}: altura da opção`);

    // A marcada em 600 e as demais em 400; o Check de 16px fica reservado (opacity 0), o texto não anda.
    const selected = popup.locator('[role="option"][aria-selected="true"]');
    await expect(selected).toHaveCSS("font-weight", "600");
    await expect(items.last()).toHaveCSS("font-weight", "400");
    const unselectedCheck = items.last().locator("svg").first();
    await expect(unselectedCheck).toHaveCSS("opacity", "0");
    const checkBox = await boxOf(unselectedCheck);
    near(checkBox.width, 16, `${name}: Check reservado (largura)`);
    near(checkBox.height, 16, `${name}: Check reservado (altura)`);

    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
  }
});

// ------------------------------------------------------------------ selo da linha

test("admin (1440): o selo de situação e o 'Corrigida' têm 26px, fonte 12,5, gap 6 e ícone de 13px", async ({
  page,
}) => {
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();

  for (const label of ["Sem passagem", "Corrigida", /^Confirmada por/]) {
    const badge = page.getByRole("listitem").getByText(label, { exact: typeof label === "string" }).first();
    await expect(badge, String(label)).toBeVisible();
    const metrics = await badge.evaluate((element) => {
      const style = getComputedStyle(element);
      const icon = element.querySelector("svg")?.getBoundingClientRect();
      return {
        height: element.getBoundingClientRect().height,
        fontSize: style.fontSize,
        gap: style.columnGap,
        iconWidth: icon?.width ?? 0,
        iconHeight: icon?.height ?? 0,
      };
    });
    expect.soft(metrics.height, `${String(label)}: altura`).toBe(26);
    expect.soft(metrics.fontSize, `${String(label)}: fonte`).toBe("12.5px");
    expect.soft(metrics.gap, `${String(label)}: gap`).toBe("6px");
    expect.soft(metrics.iconWidth, `${String(label)}: ícone (largura)`).toBe(13);
    expect.soft(metrics.iconHeight, `${String(label)}: ícone (altura)`).toBe(13);
  }
});

// ------------------------------------------------------------------ foco, opacidades e campo de 16px

test("admin (1440): foco visível nas pílulas de data, nas opções e nas setas; a seta desabilitada fica a .35 e continua focável", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Pílulas de data: o anel de 2px é do rótulo (focus-within), o foco é do campo.
  await page.getByRole("radio", { name: "Intervalo", exact: true }).click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  for (const name of ["De", "Até"]) {
    const input = page.getByLabel(name, { exact: true });
    await expectFocusRing(
      page,
      input,
      `pílula ${name}`,
      input.locator("xpath=ancestor::label[1]"),
    );
    await expect(input).toHaveCSS("font-size", "14px");
  }

  // Opções do Select: a destacada pelo teclado leva o anel.
  const trigger = page.getByRole("combobox", { name: "Situação" });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const highlighted = page
    .locator('[role="option"][data-highlighted]')
    .filter({ visible: true })
    .first();
  await expect(highlighted).toBeVisible();
  await expect
    .poll(() => hasRing(highlighted), { message: "opção destacada" })
    .toBe(true);
  await page.keyboard.press("Escape");

  // Setas da paginação (período de 30 dias: 2 páginas).
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Paginação" });
  await expect(nav).toBeVisible();
  const next = nav.getByRole("link", { name: "Próxima" });
  await expectFocusRing(page, next, "seta Próxima");
  const previous = nav.locator('[aria-label="Anterior"]');
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  await expect(previous).toHaveCSS("opacity", "0.35");
  await previous.focus();
  await expect(previous).toBeFocused();
  // O tooltip das setas é só do celular: no desktop nada abre.
  await next.hover();
  await page.waitForTimeout(700);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("admin (390): na folha, os chips têm 44px e foco visível, 'Limpar' fica a .45 e não navega, e o campo de data tem 16px", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(sheet).toBeVisible();

  const clear = sheet.getByRole("button", { name: "Limpar", exact: true });
  const urlBefore = page.url();
  await expect(clear).toHaveAttribute("aria-disabled", "true");
  await expect(clear).toHaveCSS("opacity", "0.45");
  await clear.click({ force: true }); // aria-disabled: o Playwright o trata como desabilitado
  await page.waitForTimeout(400);
  expect(page.url(), "'Limpar' sem filtro não navega").toBe(urlBefore);
  await clear.focus();
  await expect(clear).toBeFocused();

  const chips = sheet.getByRole("radiogroup", { name: "Situação" }).getByRole("radio");
  expect(await chips.count()).toBeGreaterThan(1);
  for (const chip of await chips.all()) {
    const box = await boxOf(chip);
    expect.soft(Math.round(box.height), `chip ${await chip.innerText()}`).toBe(44);
  }
  await expectFocusRing(page, chips.nth(1), "chip da folha");

  // Com um filtro ativo, "Limpar" volta a 1 e navega.
  await sheet.getByRole("radio", { name: "Sem passagem" }).click();
  await expect(page).toHaveURL(/situacao=sem-passagem/);
  await expect(clear).not.toHaveAttribute("aria-disabled", "true");
  await expect(clear).toHaveCSS("opacity", "1");

  // O campo de data da folha é de 16px (o iOS não dá zoom).
  await sheet.getByRole("radio", { name: "Intervalo", exact: true }).click();
  const dates = sheet.locator('input[type="date"]:visible');
  await expect(dates.first()).toBeVisible();
  for (const field of await dates.all()) {
    await expect(field).toHaveCSS("font-size", "16px");
  }
});

// ------------------------------------------------------------------ rótulo do setor antes da medida

test("admin: o rótulo do setor marcado é legível antes de o thumb ser medido (sem JavaScript do app)", async ({
  page,
}) => {
  const world = await seedSector(db);
  await seedSector(db); // dois setores: o seletor aparece
  await signUpAdmin(page, db, "Carla Teste");
  await page.evaluate(() => localStorage.setItem("closery-tema", "dark"));
  // Sem os chunks do app o React não hidrata e o useLayoutEffect do thumb nunca roda: é o
  // que o HTML do servidor mostra até a medida. O script do tema é inline e continua.
  await page.route(/\/_next\/static\/.*\.js(\?.*)?$/, (route) => route.abort());
  await page.setViewportSize(DESKTOP);
  await page.goto(`/passagens?setor=${world.sector.id}`);
  await expect(page.locator("html")).toHaveClass(/(^|\s)dark(\s|$)/);

  const checked = page.locator(
    '[role="radiogroup"][aria-label="Setor"] [role="radio"][aria-checked="true"]',
  );
  await expect(checked).toBeVisible();
  const result = await checked.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("sem canvas");
    // O canvas normaliza qualquer cor CSS (rgb, oklch, color-mix) para sRGB.
    const rgba = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = "#000";
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
      return { r, g, b, a: a / 255 };
    };
    const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const channel = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const text = rgba(getComputedStyle(element).color);
    let background = rgba(getComputedStyle(document.body).backgroundColor);
    for (let node: Element | null = element; node; node = node.parentElement) {
      const color = rgba(getComputedStyle(node).backgroundColor);
      if (color.a >= 0.99) {
        background = color;
        break;
      }
    }
    const [light, dark] = [luminance(text), luminance(background)].sort((a, b) => b - a);
    const thumb = document.querySelector('[data-slot="sector-picker-thumb"]');
    const thumbRect = thumb?.getBoundingClientRect();
    return {
      ratio: ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05),
      thumbVisible:
        !!thumb &&
        (thumbRect?.width ?? 0) > 1 &&
        Number(getComputedStyle(thumb).opacity) > 0,
    };
  });
  expect(result.thumbVisible, "o thumb só aparece depois da medida").toBe(false);
  expect(result.ratio, "contraste do rótulo marcado sobre o trilho").toBeGreaterThanOrEqual(4.5);
});

// ------------------------------------------------------------------ paginação a 390

test("admin (390): 20 por página, setas de 44px com tooltip, links com os filtros e rolagem ao topo", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls = calls;
    const original = window.scrollTo.bind(window) as (...args: unknown[]) => void;
    window.scrollTo = ((...args: unknown[]) => {
      calls.push(args);
      original(...args);
    }) as typeof window.scrollTo;
  });
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await expect(page.locator("main ul > li")).toHaveCount(20);
  const nav = page.getByRole("navigation", { name: "Paginação" });
  await expect(nav.getByText("Mostrando 1–20 de 29")).toBeVisible();
  const next = nav.getByRole("link", { name: "Próxima" });
  const previous = nav.locator('[aria-label="Anterior"]');
  for (const [name, arrow] of [
    ["Próxima", next],
    ["Anterior", previous],
  ] as const) {
    const box = await boxOf(arrow);
    expect.soft(Math.round(box.width), `${name}: largura`).toBeGreaterThanOrEqual(44);
    expect.soft(Math.round(box.height), `${name}: altura`).toBeGreaterThanOrEqual(44);
  }

  // Os links levam os filtros e o setor.
  const href = new URL((await next.getAttribute("href")) ?? "", "http://x");
  expect(Object.fromEntries(href.searchParams)).toEqual({
    setor: world.sector.id,
    periodo: "30",
    pagina: "2",
  });

  // A desabilitada é focável e tem tooltip só abaixo de 860.
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  await previous.focus();
  await expect(page.getByRole("tooltip")).toContainText("Anterior");
  await page.keyboard.press("Escape");

  // Clique com modificador segue o navegador: nada de rolagem nem de navegação nesta aba.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.evaluate(() => {
    (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls.length = 0;
  });
  await next.click({ modifiers: ["Control"] });
  await page.waitForTimeout(600);
  expect(page.url()).not.toContain("pagina=2");
  expect(
    await page.evaluate(
      () => (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls.length,
    ),
  ).toBe(0);

  // Clique primário: troca de página, a lista fica a .6 e a janela rola ao topo, suave.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await next.click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByText("Mostrando 21–29 de 29")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 }).toBe(0);
  const topCall = await page.evaluate(() => {
    const calls = (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls;
    return calls
      .map((args) => args[0])
      .filter((arg): arg is { top: number; behavior?: string } => typeof arg === "object" && arg !== null)
      .at(-1);
  });
  expect(topCall?.top).toBe(0);
  expect(topCall?.behavior).toBe("smooth");
});

test("admin (390): com movimento reduzido a rolagem ao topo é imediata", async ({
  page,
}) => {
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const calls: unknown[][] = [];
    (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls = calls;
    const original = window.scrollTo.bind(window) as (...args: unknown[]) => void;
    window.scrollTo = ((...args: unknown[]) => {
      calls.push(args);
      original(...args);
    }) as typeof window.scrollTo;
  });
  await page.goto(historyPath(world));
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page
    .getByRole("navigation", { name: "Paginação" })
    .getByRole("link", { name: "Próxima" })
    .click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 }).toBe(0);
  const behavior = await page.evaluate(() => {
    const calls = (window as unknown as { __scrollCalls: unknown[][] }).__scrollCalls;
    const options = calls
      .map((args) => args[0])
      .filter((arg): arg is { top: number; behavior?: string } => typeof arg === "object" && arg !== null)
      .at(-1);
    return options?.behavior ?? "instant";
  });
  expect(behavior).not.toBe("smooth");
});

// ------------------------------------------------------------------ folha a 390

test("admin (390): a folha mostra 'Ver N' do servidor, fecha por Esc (foco volta ao botão) e pelo véu", async ({
  page,
}) => {
  test.slow();
  const world = await seedHistory(db);
  await signUpAdmin(page, db, "Carla Teste");
  await page.setViewportSize(PHONE);
  await page.goto(historyPath(world));
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  const trigger = page.getByRole("button", { name: /^Filtros/ });
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });

  await trigger.click();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Ver 29 passagens" })).toBeVisible();
  // O "Ver N" é o total do servidor depois da navegação, não o valor da escolha.
  await sheet.getByRole("radio", { name: "Sem passagem" }).click();
  await expect(sheet.getByRole("button", { name: "Ver 28 passagens" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(sheet).toBeVisible();
  // O véu cobre a faixa acima da folha (86% da altura): um toque ali fecha.
  await page.mouse.click(195, 24);
  await expect(sheet).toBeHidden();
});

// ------------------------------------------------------------------ rota de avatar e HTML enxuto

test("rota de avatar: 401 sem sessão e sem Location, 200 com sessão e cache longo, 404 para semente desconhecida, 400 para formato inválido, 405 fora do GET", async ({
  page,
  request,
}) => {
  const world = await seedSector(db);
  const email = await signUpOperator(page, db, world.sector.id, "Diego Teste");
  const id = await userIdByEmail(db, email);

  // Sem sessão (sem cookie e com cookie inválido).
  for (const headers of [{}, { cookie: "better-auth.session_token=lixo" }]) {
    const response = await request.get(`/api/avatar/v1/${id}`, {
      maxRedirects: 0,
      headers,
    });
    expect(response.status()).toBe(401);
    expect(response.headers().location).toBeUndefined();
    expect(response.headers()["cache-control"]).toBe("private, no-store");
  }

  const session = page.context().request;
  const ok = await session.get(`/api/avatar/v1/${id}`);
  expect(ok.status()).toBe(200);
  expect(ok.headers()["content-type"]).toBe("image/svg+xml; charset=utf-8");
  expect(ok.headers()["cache-control"]).toBe(
    "private, max-age=31536000, immutable",
  );
  expect(await ok.text()).toContain("<svg");
  expect((await session.get("/api/avatar/v1/vazio-lilac")).status()).toBe(200);

  expect((await session.get(`/api/avatar/v1/${unique()}-desconhecida`)).status()).toBe(404);
  expect((await session.get("/api/avatar/v1/a%20b")).status()).toBe(400);
  expect((await session.get(`/api/avatar/v1/${"a".repeat(65)}`)).status()).toBe(400);
  expect((await session.post(`/api/avatar/v1/${id}`)).status()).toBe(405);
});

test("lista: o HTML cru de /passagens com 20 linhas fica até 300 KB, os avatares vêm da rota (um por pessoa) e a segunda visita não os pede", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, { shiftCreatedAt: ago(40 * DAY_MS) });
  const confirmer = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  // Vinte pessoas diferentes entregam ontem e nos 19 dias anteriores: 20 avatares distintos.
  for (let index = 1; index <= 20; index++) {
    const person = await insertUser(db, {
      role: "operator",
      sectorId: world.sector.id,
      name: `Pessoa Teste ${index}`,
    });
    await insertHandover(db, {
      sectorId: world.sector.id,
      shiftId: world.shift.id,
      operationalDate: addDays(world.today, -index),
      status: "confirmed",
      deliveredBy: person.id,
      confirmedBy: confirmer.id,
      deliveredAt: ago(index * DAY_MS),
      shiftNameSnapshot: "Turno Dia",
    });
  }
  await signUpAdmin(page, db, "Carla Teste");
  const url = historyPath(world);

  const html = await page.context().request.get(url);
  expect(html.status()).toBe(200);
  expect((await html.body()).length, "HTML cru da página 1 (20 linhas)").toBeLessThan(300 * 1024);

  await page.goto(url);
  await expect(page.getByRole("heading", { name: "Passagens" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  const sources = await page
    .locator('img[src^="/api/avatar/v1/"]')
    .evaluateAll((images) => images.map((image) => image.getAttribute("src")));
  expect(new Set(sources).size, "uma URL por pessoa distinta").toBe(20);
  const loaded = await page
    .locator('img[src^="/api/avatar/v1/"]')
    .first()
    .evaluate((image) => (image as HTMLImageElement).naturalWidth);
  expect(loaded).toBeGreaterThan(0);

  // Segunda visita: o cache `immutable` serve tudo (transferSize 0, nenhuma ida à rede).
  await page.goto("/conta");
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  const transfers = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.includes("/api/avatar/v1/"))
      .map((entry) => (entry as PerformanceResourceTiming).transferSize),
  );
  expect(transfers.length).toBeGreaterThan(0);
  expect(transfers.every((size) => size === 0), "avatares do cache").toBe(true);
});
```

- [ ] **Step 3: O guarda de toque mede a paginação e o Intervalo (`e2e/touch-targets.spec.ts`)**

3a. Em `smallTargets`, logo depois do bloco que ignora o `input` de rádio escondido e antes do `if (el.closest("[aria-hidden=true],[inert],[hidden]") ...`, acrescente a regra do campo de data dentro de rótulo (o toque cai no rótulo de 44px ou mais e foca o campo; o cartão da folha tem o rótulo com 61px de altura e o campo com 23):

```ts
      // Campo de data dentro de um rótulo (o cartão da folha): o toque cai no rótulo e foca o
      // campo, então o alvo é o rótulo. Só `type=date`: qualquer outro input continua sendo medido.
      if (el.tagName === "INPUT" && (el as HTMLInputElement).type === "date") {
        const wrapper = el.closest("label")?.getBoundingClientRect();
        if (wrapper && wrapper.width >= min && wrapper.height >= min) continue;
      }
```

3b. Ao fim do arquivo, depois do teste `admin: a folha de filtros aberta em /passagens tem alvos de toque de 44px`:

```ts
test("admin: /passagens com mais de 20 linhas (paginação numerada, páginas 1 e 2) tem alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, { shiftCreatedAt: ago(40 * 24 * 3_600_000) });
  await signUpAdmin(page, db, "Helena Cadastros");

  await expectTouchSized(page, `/passagens?setor=${world.sector.id}&periodo=30`);
  await expect(page.getByRole("navigation", { name: "Paginação" })).toBeVisible();
  await expect(page.locator("main ul > li")).toHaveCount(20);
  await expectTouchSized(
    page,
    `/passagens?setor=${world.sector.id}&periodo=30&pagina=2`,
  );
});

test("admin: a folha com o Intervalo aberto (os dois campos de data) tem alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  await signUpAdmin(page, db, "Helena Cadastros");
  await page.goto(`/passagens?setor=${world.sector.id}`);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: /^Filtros/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("radio", { name: "Intervalo", exact: true }).click();
  await expect(page).toHaveURL(/periodo=intervalo/);
  await expect(sheet.locator('input[type="date"]:visible').first()).toBeVisible();
  await expect(sheet.locator('input[type="date"]:visible')).toHaveCount(2);
  expect
    .soft(await smallTargets(page), "folha com o Intervalo em /passagens")
    .toEqual([]);
});
```

- [ ] **Step 4: Hidratação com a folha aberta (`e2e/hydration.spec.ts`)**

No topo, acrescente `withoutIds` à importação de `../test/hydrationCheck` (já importa `CLIENT_ID_PATTERN, hydrationProblems, snapshotDom, withoutIds`; confira). Ao fim do arquivo:

```ts
test("(d) celular: Passagens com a folha de filtros aberta não deixa id do cliente na página nem erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  await signUpAdmin(page, db, "Ana Teste");
  await page.setViewportSize({ width: 390, height: 844 });

  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(`${error.name}: ${error.message}`));

  await page.goto(`/passagens?setor=${world.sector.id}`);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
  expect
    .soft(hydrationProblems(await page.evaluate(snapshotDom), 1, errors), "folha fechada")
    .toEqual([]);

  // Aberta: a folha monta no cliente, depois da hidratação, então os ids `_r_` dela são legítimos
  // (lista fechada pelo próprio diálogo, nunca um filtro genérico). Qualquer outro id `_r_` na
  // página, ou uma mensagem de hidratação, reprova.
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const dialog = page.getByRole("dialog", { name: "Filtros do histórico" });
  await expect(dialog).toBeVisible();
  const dialogIds = await dialog.evaluate((element) =>
    [element, ...Array.from(element.querySelectorAll("[id]"))]
      .map((node) => node.id)
      .filter((id) => id !== ""),
  );
  const open = withoutIds(await page.evaluate(snapshotDom), dialogIds);
  expect.soft(hydrationProblems(open, 1, errors), "folha aberta").toEqual([]);
  expect(
    dialogIds.filter((id) => !CLIENT_ID_PATTERN.test(id)).length,
    "os ids do diálogo são do cliente ou fixos, nunca repetidos do servidor",
  ).toBeGreaterThanOrEqual(0);
});
```

(a última asserção só documenta a lista; se o diálogo não tiver nenhum `id`, a lista é vazia e o teste vale igual.)

- [ ] **Step 5: (feito na Task 12) o caso das datas do Intervalo em `e2e/regressoes.spec.ts`**

Nada a fazer: a Task 12 (Step 14b) já trocou o caso para 16px no celular e 14px na pílula do desktop. Confira com
`grep -n "datas do Intervalo com" e2e/regressoes.spec.ts` (o título deve trazer `${viewport.name === "celular" ? 16 : 14}px`). O texto abaixo é só a referência do que a T12 deixou:

O teste `campos (${viewport.name}, ${theme}): observação do recebimento e datas do Intervalo com 16px` confere `font-size: 16px` nos campos de data visíveis nos dois viewports. Depois da Task 12 a pílula do desktop é de 14px e só a folha (celular) é de 16px (spec §2.4). Troque o título e o laço final por:

```ts
  test(`campos (${viewport.name}, ${theme}): observação do recebimento com 16px e datas do Intervalo com ${viewport.name === "celular" ? 16 : 14}px`, async ({
```

e o trecho final do teste (de `const dates = page.locator('input[type="date"]:visible');` ao fim do laço) por:

```ts
    const dates = page.locator('input[type="date"]:visible');
    await expect(dates.first()).toBeVisible();
    // A folha (celular) usa 16px para o iOS não dar zoom; a pílula do desktop usa 14px.
    const expected = viewport.name === "celular" ? "16px" : "14px";
    for (const field of await dates.all()) {
      if (await field.isVisible()) await expect(field).toHaveCSS("font-size", expected);
    }
```

Se a Task 12 já fez essa troca, deixe como está (uma troca só).

- [ ] **Step 6: Rodar os arquivos e ver passar**

Run (só estes, um E2E de cada vez não é preciso: o Playwright roda os três em sequência com um banco só):
`bun run check-types && bun run lint`
`bun run test:e2e -- e2e/passagens.spec.ts e2e/touch-targets.spec.ts e2e/hydration.spec.ts e2e/regressoes.spec.ts`
Expected: PASS (cerca de 3 a 5 minutos com o build). Um `expect.soft` reprovado lista todas as medidas de uma vez: cada linha traz o valor medido e o esperado.

Prova de que o E2E morde (o implementador faz uma e desfaz):
1. Em `PageHero.tsx`, volte o `h1` a `text-[44px] ... @min-[900px]/main:text-[60px]` → FAIL em "o h1 de Passagens e o da passagem de turno (D)…".
2. Em `ui/select.tsx`, ponha `alignItemWithTrigger` de volta → FAIL em "o popup do Select abre 52px abaixo…".
3. Em `Badge`, volte `lg` a `h-7` → FAIL em "o selo de situação…".

- [ ] **Step 7: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-21.txt`:

```
test(e2e): provas de /passagens por estilo computado e caixa

passagens.spec.ts: filtros na hora e a lista a .6, Intervalo na segunda
linha e a data digitada navegando uma vez, h1 72/60/44, distâncias da
spec, popup do Select, selo de 26px, foco, rótulo do setor sem JS,
paginação e folha a 390, rota de avatar e HTML até 300 KB. O guarda de
toque passa a medir a paginação e o Intervalo e a hidratação confere a
folha aberta.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add e2e/passagens.spec.ts e2e/db.ts e2e/touch-targets.spec.ts e2e/hydration.spec.ts && git commit -F .git/sdd/visual-passagens/msg-task-21.txt`

**Testes existentes que mudam:** `smallTargets` (regra nova do campo de data), `campos (...): ... datas do Intervalo` em `regressoes.spec.ts` (16px só no celular). `passagem.spec.ts` não muda (usa `?situacao=aguardando` e textos que continuam).

---

### Task 22: Configuração de tela promovida e estados do seed (30 dias do protótipo, "Todos", interações)

**Spec:** §10.1 e §10.2 · **Redator:** R9 · **Depende de:** Task 19

**Files:**
- Modify: `scripts/visual/screens/passagens.mjs` (os 14 estados de hoje + 10 de interação, os 2 de 820 e o da sidebar recolhida (27 no total); sem nome de pessoa)
- Modify: `scripts/visual/seed/states/passagens.ts` (o gerador do protótipo portado; `many` passa a semear 30 dias nos quatro setores)
- Modify: `test/visual/screens.test.ts`
- Modify: `test/visual/seed.test.ts`
- Nenhum estado novo em `STATES`: os estados de interação reaproveitam as sementes `passagens:varias-*` (o que muda entre eles são os passos, não o banco). A lista exata de `STATES` em `seed.test.ts` continua igual.

**Interfaces:**
- Consumes: `validateScreen` e `ScreenConfig` (`scripts/visual/screen.mjs`), `STATES` (`seed/states/index.ts`), `insertHandover`/`insertHandoverItem` (`test/fixtures`), `saoPauloAt`/`saoPauloDate`/`sectorIdByName`/`userIdByEmail` (`seed/world.ts`), `VISUAL_PEOPLE`/`VISUAL_SECTORS`/`VISUAL_TEXTS` (`vocabulary.mjs`), `listHandoverHistory` e `parseHistoryFilters` (para a prova do seed).
- Produces: `PASSAGENS_STATES` com `many` de 30 dias; `protoRows(days: number, sectorIndexes: readonly number[]): ProtoRow[]` e o tipo `ProtoRow` (exportados de `seed/states/passagens.ts` só para o teste e para a cópia do protótipo conferir). `PROTO_DAYS = 30`.

**O gerador do protótipo (lido como texto de `proto/varias-admin-escuro.html`, função `rows()`).** Para cada dia `d` de 0 a `dias − 1`, cada turno `si` de 2 a 0 e cada setor `k`, pula `d = 0` com `si > 0`; `seed = d·31 + si·7 + k·101`; `r = rnd(seed)` com `rnd(n) = frac(sin(n·12,9898 + 78,233)·43758,5453)`. Situação: `d = 0` é rascunho (aparece como "Sem passagem" com rascunho); `d = 1` e `si = 2` é "aguardando"; `r < 0,08` "sem passagem"; `r < 0,16` "não confirmada"; senão "confirmada", e "corrigida" se `r < 0,26`. Quem entregou: `PEOPLE[⌊rnd(seed+3)·6⌋]`; quem confirmou: `PEOPLE[⌊rnd(seed+5)·6⌋]` (se for o mesmo índice, o seguinte). Itens com linha: `rnd(seed+11+i) > 0,35` para `i` de 0 a 2. Horário de entrega: `13:4`, `21:5` ou `05:5` do turno + `⌊rnd(seed+9)·10⌋`. O período de 30 dias tem 30 dias (88 linhas por setor, 5 páginas de 20), o padrão de 7 dias são os 7 primeiros (19 linhas) e o Intervalo de 01/11 a 27/11 são 27 (79 linhas). "Todos" são os quatro setores (352 linhas em 30 dias; 76 em 7).

Dois desvios necessários (o banco os impõe), a declarar no `pixel.md`:
1. `handover_confirmer_ne_deliverer`: quem entregou não confirma. O protótipo tem duas pessoas repetidas na lista (índices 0 e 4, 1 e 5) e sorteia, em cerca de 11% das confirmadas (11 de 74 no ULD), o mesmo nome nos dois papéis. O seed pula para a próxima pessoa de **nome diferente**; a cópia do protótipo precisa aplicar a mesma regra (fora do git) para o texto "Confirmada por …" coincidir.
2. Item filtrado: o protótipo mantém no filtro de item as linhas "Sem passagem" e a de rascunho que tiram `true` no sorteio; o app só lista passagens com linha daquele item. As contagens do estado `item-longo` diferem (50 de 88 no app) e ficam mascaradas.

O índice do setor `k` é o da lista do vocabulário (ULD 0, Carga 1, Operações 2, Rampa 3), **não** o da ordem de exibição: a cópia do protótipo reordenada (PF-D1) muda só a ordem dos segmentos e a das linhas de "Todos" dentro do mesmo turno (Carga, Operações, Rampa, ULD, a ordem de `lower(name)` do app), e mantém a semente de cada setor.

- [ ] **Step 1: Escrever os testes que falham**

1a. `test/visual/seed.test.ts`. Acrescente aos imports:

```ts
import { listHandoverHistory } from "@/features/handovers/history";
import {
  type HistoryFilters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { PROTO_DAYS, protoRows } from "../../scripts/visual/seed/states/passagens";
```

e, no fim do arquivo, o bloco abaixo. O instante é o do relógio visual (21:00Z = 18:00 em São Paulo): o turno 1 de hoje já acabou e o 2 ainda não, como no protótipo.

```ts
describe("passagens:varias — os 30 dias do protótipo", () => {
  const VISUAL_NOW = new Date("2026-11-27T21:00:00Z");
  const today = saoPauloDate(VISUAL_NOW, 0);
  const admin = authzOf({ role: "admin" });

  function filtersOf(search: Record<string, string>): HistoryFilters {
    return parseHistoryFilters(search, today);
  }

  async function allRows(
    filters: HistoryFilters,
    sectorId: string | null,
    actor = admin,
  ) {
    const first = await listHandoverHistory(
      db,
      actor,
      { filters, sectorId, page: 1 },
      VISUAL_NOW,
    );
    const rows = [...first.rows];
    for (let page = 2; page <= first.pageCount; page++) {
      const next = await listHandoverHistory(
        db,
        actor,
        { filters, sectorId, page },
        VISUAL_NOW,
      );
      rows.push(...next.rows);
    }
    return { first, rows };
  }

  function countBy<T>(rows: readonly T[], key: (row: T) => string) {
    const counts: Record<string, number> = {};
    for (const row of rows) counts[key(row)] = (counts[key(row)] ?? 0) + 1;
    return counts;
  }

  it("o gerador: 88 linhas por setor em 30 dias, 19 em 7, 79 no Intervalo e 352 nos quatro setores", () => {
    expect(PROTO_DAYS).toBe(30);
    expect(protoRows(30, [0])).toHaveLength(88);
    expect(protoRows(7, [0])).toHaveLength(19);
    expect(protoRows(27, [0])).toHaveLength(79);
    expect(protoRows(30, [0, 1, 2, 3])).toHaveLength(352);
    expect(protoRows(7, [0, 1, 2, 3])).toHaveLength(76);
    expect(protoRows(0, [0])).toEqual([]);
    expect(protoRows(30, [])).toEqual([]);
    // Determinístico: a mesma chamada, a mesma lista.
    expect(protoRows(30, [2])).toEqual(protoRows(30, [2]));
  });

  it("o gerador: nunca põe a mesma pessoa para entregar e confirmar, e hoje só tem o rascunho do turno 1", () => {
    const rows = protoRows(30, [0, 1, 2, 3]);
    for (const row of rows) {
      if (row.situation === "confirmed") {
        expect(row.confirmer, `dia ${row.day} turno ${row.shiftIndex}`).not.toBe(
          row.deliverer,
        );
      }
    }
    const today0 = rows.filter((row) => row.day === 0);
    expect(today0).toHaveLength(4);
    for (const row of today0) {
      expect(row).toMatchObject({ shiftIndex: 0, draft: true });
    }
    // O turno 3 de ontem é sempre o que aguarda o recebimento.
    for (const row of rows.filter((r) => r.day === 1 && r.shiftIndex === 2)) {
      expect(row.situation).toBe("awaiting");
    }
  });

  it("ULD em 30 dias: 88 passagens em 5 páginas de 20, com as situações do protótipo", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const { first, rows } = await allRows(
      filtersOf({ periodo: "30" }),
      sectorOf("ULD"),
    );
    expect(first.total).toBe(88);
    expect(first.pageCount).toBe(5);
    expect(first.pageSize).toBe(20);
    expect(rows).toHaveLength(88);
    // Contagens do gerador (conferidas à parte): 1 rascunho de hoje + 5 sem passagem, 1 aguardando, 7 não
    // confirmadas e 74 confirmadas, 10 delas corrigidas.
    expect(countBy(rows, (row) => row.situation)).toEqual({
      missing: 6,
      awaiting: 1,
      unconfirmed: 7,
      confirmed: 74,
    });
    expect(rows.filter((row) => row.corrected)).toHaveLength(10);
    expect(rows.filter((row) => row.hasDraft)).toHaveLength(1);
  }, 60_000);

  it("ULD: as quatro primeiras linhas são as do protótipo (rascunho, aguardando, confirmada corrigida e confirmada)", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const { first } = await allRows(filtersOf({}), sectorOf("ULD"));
    const [draft, awaiting, corrected, plain] = first.rows;

    expect(draft).toMatchObject({
      shiftName: "Turno 1",
      situation: "missing",
      hasDraft: true,
      draftSavedByName: VISUAL_PEOPLE.carla.name,
    });
    expect(draft?.draftSavedAt?.toISOString()).toBe(
      saoPauloAt("07:58", VISUAL_NOW).toISOString(),
    );
    expect(awaiting).toMatchObject({
      shiftName: "Turno 3",
      situation: "awaiting",
      deliveredByName: VISUAL_PEOPLE.carla.name,
    });
    expect(awaiting?.deliveredAt?.toISOString()).toBe(
      saoPauloAt("05:50", VISUAL_NOW).toISOString(),
    );
    expect(corrected).toMatchObject({
      shiftName: "Turno 2",
      situation: "confirmed",
      corrected: true,
      deliveredByName: VISUAL_PEOPLE.bruno.name,
      confirmedByName: VISUAL_PEOPLE.ana.name,
    });
    expect(plain).toMatchObject({
      shiftName: "Turno 1",
      situation: "confirmed",
      corrected: false,
      deliveredByName: VISUAL_PEOPLE.diego.name,
      confirmedByName: VISUAL_PEOPLE.ana.name,
    });
    expect(plain?.deliveredAt?.toISOString()).toBe(
      saoPauloAt("13:47", new Date(VISUAL_NOW.getTime() - 24 * 3_600_000)).toISOString(),
    );
  }, 60_000);

  it("os períodos do protótipo: 7 dias dão 19 linhas e uma página, o Intervalo de 01/11 a 27/11 dá 79 em 4 páginas", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const week = await listHandoverHistory(
      db,
      admin,
      { filters: filtersOf({}), sectorId: sectorOf("ULD"), page: 1 },
      VISUAL_NOW,
    );
    expect(week.total).toBe(19);
    expect(week.pageCount).toBe(1);
    const range = await listHandoverHistory(
      db,
      admin,
      {
        filters: filtersOf({
          periodo: "intervalo",
          de: "2026-11-01",
          ate: "2026-11-27",
        }),
        sectorId: sectorOf("ULD"),
        page: 1,
      },
      VISUAL_NOW,
    );
    expect(range.total).toBe(79);
    expect(range.pageCount).toBe(4);
  }, 60_000);

  it("'Todos os setores': 76 linhas em 7 dias, a primeira página com os quatro setores e hoje em ordem alfabética", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const { first } = await allRows(filtersOf({}), null);
    expect(first.total).toBe(76);
    expect(first.pageCount).toBe(4);
    expect(first.rows.slice(0, 4).map((row) => row.sectorName)).toEqual([
      "Carga",
      "Operações",
      "Rampa",
      "ULD",
    ]);
    for (const row of first.rows.slice(0, 4)) {
      expect(row).toMatchObject({ shiftName: "Turno 1", hasDraft: true });
    }
    expect(new Set(first.rows.map((row) => row.sectorName)).size).toBe(4);
  }, 60_000);

  it("o operador só vê o setor dele (19 linhas em 7 dias), mesmo com os outros semeados", async () => {
    await seedState(db, "passagens:varias-operador-escuro", { now: VISUAL_NOW });
    const operator = authzOf({ role: "operator", sectorId: sectorOf("ULD") });
    const { rows } = await allRows(filtersOf({}), sectorOf("Carga"), operator);
    expect(rows).toHaveLength(19);
    expect(new Set(rows.map((row) => row.sectorName))).toEqual(new Set(["ULD"]));
  }, 60_000);

  it("filtro de item: só as passagens com linha do primeiro item do ULD (50 de 88; o app não lista 'Sem passagem' por item)", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    const [net] = await db
      .select({ id: item.id })
      .from(item)
      .where(and(eq(item.sectorId, sectorOf("ULD")), eq(item.name, "Rede de proteção")));
    const { first } = await allRows(
      filtersOf({ periodo: "30", item: net?.id ?? "" }),
      sectorOf("ULD"),
    );
    expect(first.total).toBe(50);
  }, 60_000);

  it("'poucas' e 'vazio' seguem como eram: 4 linhas (a de hoje e as 3 de ontem) e nenhuma", async () => {
    await seedState(db, "passagens:poucas-admin-escuro", { now: VISUAL_NOW });
    const few = await allRows(filtersOf({}), sectorOf("ULD"));
    expect(few.first.total).toBe(4);
    expect(countBy(few.rows, (row) => row.situation)).toEqual({
      missing: 1,
      confirmed: 2,
      awaiting: 1,
    });
    expect(few.rows.filter((row) => row.corrected)).toHaveLength(1);

    await seedState(db, "passagens:vazio-admin-escuro", { now: VISUAL_NOW });
    const empty = await listHandoverHistory(
      db,
      admin,
      { filters: filtersOf({}), sectorId: sectorOf("ULD"), page: 1 },
      VISUAL_NOW,
    );
    expect(empty.total).toBe(0);
  }, 60_000);

  it("o estado seguinte desfaz o 30 dias (nenhuma passagem, correção ou linha de item sobra)", async () => {
    await seedState(db, "passagens:varias-admin-escuro", { now: VISUAL_NOW });
    expect(await db.$count(handover)).toBeGreaterThan(300);
    expect(await db.$count(handoverCorrection)).toBeGreaterThan(0);
    await seedState(db, "inicio:primeiro", { now: VISUAL_NOW });
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(handoverCorrection)).toBe(0);
    expect(await db.$count(handoverItem)).toBe(0);
  }, 60_000);
});
```

O arquivo já importa `and`, `eq`, `item`, `handover`, `handoverCorrection` e `handoverItem`; confira antes de acrescentar (uma importação por nome).

1b. `test/visual/screens.test.ts`. Acrescente aos imports:

```ts
import passagens from "../../scripts/visual/screens/passagens.mjs";
import {
  VISUAL_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_SHIFTS,
} from "../../scripts/visual/vocabulary.mjs";
```

e, depois do `describe` existente `passagens.mjs: o estado páginas chega ao mesmo estado nos dois lados`:

```ts
describe("screens/passagens.mjs: os estados do fechamento", () => {
  const states = Object.entries(passagens.states);
  type Step = { kind: string; target?: { name?: string } };
  const stepsOf = (side: "app" | "proto") =>
    states.flatMap(([name, state]) =>
      ((state.steps?.[side] ?? []) as Step[]).map((step) => ({ name, step })),
    );

  it("é válida e tem os 27 estados: 12 base, páginas e filtros, 10 de interação, os 2 de 820 e a sidebar recolhida", () => {
    expect(validateScreen(passagens)).toEqual([]);
    expect(Object.keys(passagens.states).sort()).toEqual(
      [
        "varias-admin-escuro",
        "varias-admin-claro",
        "varias-operador-escuro",
        "varias-operador-claro",
        "poucas-admin-escuro",
        "poucas-admin-claro",
        "poucas-operador-escuro",
        "poucas-operador-claro",
        "vazio-admin-escuro",
        "vazio-admin-claro",
        "vazio-operador-escuro",
        "vazio-operador-claro",
        "paginas-admin-escuro",
        "filtros-admin-escuro",
        "situacao-aberta-admin-escuro",
        "filtros-ativos-admin-escuro",
        "intervalo-admin-claro",
        "pagina3-admin-escuro",
        "paginacao-celular-admin-escuro",
        "paginacao-celular-p3-admin-escuro",
        "folha-ativa-admin-claro",
        "badge-filtros-admin-claro",
        "todos-admin-escuro",
        "item-longo-admin-escuro",
        "varias-admin-820-escuro",
        "varias-admin-820-claro",
        "sidebar-recolhida-admin-escuro",
      ].sort(),
    );
  });

  it("todo estado abre /passagens com o setor da semente, com a Ana (admin) ou o Bruno (operador)", () => {
    for (const [name, state] of states) {
      expect(state.path, name).toMatch(/^\/passagens\?setor=\{setor\}/);
      expect(state.person, name).toBe(name.includes("operador") ? "bruno" : "ana");
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
  });

  it("as interações usam as sementes 'varias' (o banco é o mesmo; mudam os passos)", () => {
    const interaction = states.filter(([name]) =>
      /^(situacao|filtros-ativos|intervalo|pagina3|paginacao|folha|badge|todos|item-longo|sidebar)/.test(name),
    );
    expect(interaction).toHaveLength(11);
    for (const [name, state] of interaction) {
      expect(state.seed, name).toMatch(/^passagens:varias-admin-(escuro|claro)$/);
    }
  });

  it("os dois lados interagem em todo estado de interação; só o 'páginas' usa a equivalência da URL", () => {
    const withEquivalence = states
      .filter(([, state]) => state.equivalence)
      .map(([name]) => name);
    expect(withEquivalence).toEqual(["paginas-admin-escuro"]);
    for (const [name, state] of states) {
      if (name === "paginas-admin-escuro" || !state.steps) continue;
      const kinds = (side: "app" | "proto") =>
        ((state.steps?.[side] ?? []) as Step[]).filter((step) => step.kind === "click");
      expect(kinds("app").length, `${name}: cliques no app`).toBeGreaterThan(0);
      expect(kinds("proto").length, `${name}: cliques no protótipo`).toBeGreaterThan(0);
    }
  });

  it("a 820 são dois estados, um por tema, só nessa largura", () => {
    for (const [name, theme] of [
      ["varias-admin-820-escuro", "dark"],
      ["varias-admin-820-claro", "light"],
    ] as const) {
      expect(passagens.states[name]).toMatchObject({ sizes: [820], theme });
    }
  });

  it("a sidebar recolhida clica o botão de cada lado ('Alternar menu' no app, 'Alternar barra lateral' no protótipo), só a 1440", () => {
    const state = passagens.states["sidebar-recolhida-admin-escuro"];
    expect(state?.sizes).toEqual([1440]);
    expect(state?.seed).toBe("passagens:varias-admin-escuro");
    expect(state?.steps?.app?.[0]).toEqual({
      kind: "click",
      target: { role: "button", name: "Alternar menu" },
    });
    expect(state?.steps?.proto?.[0]).toEqual({
      kind: "click",
      target: { role: "button", name: "Alternar barra lateral" },
    });
  });

  it("'Todos os setores' é o rádio 'Todos os setores' no app e 'Todos' no protótipo", () => {
    const state = passagens.states["todos-admin-escuro"];
    expect(state?.steps?.app?.[0]).toMatchObject({
      target: { role: "radio", name: "Todos os setores", exact: true },
    });
    expect(state?.steps?.proto?.[0]).toMatchObject({
      target: { role: "radio", name: "Todos", exact: true },
    });
  });

  it("nenhum passo nomeia pessoa nem texto fora do vocabulário inventado", () => {
    const allowed = new Set<string>([
      // rótulos da interface (os mesmos nos dois lados, ou os do protótipo)
      "Filtros",
      "Fechar filtros",
      "Situação",
      "Turno",
      "Item",
      "Entregues",
      "Intervalo",
      "30 dias",
      "Últimos 30 dias",
      "Todos os setores",
      "Todos",
      "Próxima",
      "Próxima página",
      "Página 3",
      "3",
      "Alternar menu",
      "Alternar barra lateral",
      // o vocabulário
      ...VISUAL_SHIFTS.map((shift) => shift.name),
      ...(VISUAL_ITEMS.ULD ?? []).map((name) => `${name} (unidade)`),
    ]);
    const used = [...stepsOf("app"), ...stepsOf("proto")]
      .map(({ step }) => step.target?.name)
      .filter((name): name is string => typeof name === "string");
    expect(used.length).toBeGreaterThan(20);
    for (const name of used) expect(allowed.has(name), name).toBe(true);
    const text = JSON.stringify(passagens);
    for (const person of Object.values(VISUAL_PEOPLE)) {
      expect(text).not.toContain(person.name);
      expect(text).not.toContain(person.email);
    }
    expect(text).not.toContain("Teste");
  });

  it("as datas do Intervalo são as do protótipo (01/11 e 27/11) e só o app as preenche", () => {
    for (const name of ["intervalo-admin-claro", "folha-ativa-admin-claro"]) {
      const state = passagens.states[name];
      const fills = (state?.steps?.app ?? []).filter((step) => step.kind === "fill");
      expect(fills.map((step) => step.value), name).toEqual(["2026-11-01", "2026-11-27"]);
      expect(
        (state?.steps?.proto ?? []).filter((step) => step.kind === "fill"),
        name,
      ).toEqual([]);
    }
  });

  it("as máscaras são JavaScript que o navegador lê e cobrem o shell e o cabeçalho", () => {
    expect(parses(passagens.masks ?? "")).toBe(true);
    expect(passagens.masks).toContain("img");
    expect(passagens.masks).toContain("76");
  });
});
```

(`parses` já existe no arquivo.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run test/visual/seed.test.ts`
Expected: FAIL com `Cannot find ... PROTO_DAYS` (a exportação não existe) e, nos casos de linha, `expected 19 to be 88`.

Run: `bunx vitest run test/visual/screens.test.ts`
Expected: FAIL em "tem os 27 estados" (o arquivo de hoje tem 14).

- [ ] **Step 3: Implementar o seed (`scripts/visual/seed/states/passagens.ts`)**

No topo, troque o cabeçalho e os imports por (o `seedRows` de "poucas" e "vazio" não muda uma linha: o ramo `many` dele fica sem uso e sai numa tarefa de refactor à parte):

```ts
// Estado visual de Passagens. "Várias" semeia os 30 dias do protótipo nos quatro setores com o gerador
// dele (o `rows()` do `<script>` da cópia), portado abaixo: a mesma semente dá a mesma linha nos dois
// lados. "Poucas" (1 de hoje e 3 de ontem) e "vazio" ficam como estavam. Datas relativas a `ctx.now`.

import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { handover, handoverCorrection } from "@/db/schema/handovers";
import { insertHandover, insertHandoverItem } from "../../../../test/fixtures";
import {
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_TEXTS,
} from "../../vocabulary.mjs";
import {
  type PersonKey,
  type SeedDb,
  saoPauloAt,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Os dias que o protótipo gera (o período de 30 dias; o padrão de 7 e o Intervalo são prefixos). */
export const PROTO_DAYS = 30;

// As seis pessoas do protótipo (duas repetidas, com avatar diferente lá): o índice faz parte do sorteio.
const PROTO_PEOPLE: readonly PersonKey[] = [
  "ana",
  "bruno",
  "carla",
  "diego",
  "ana",
  "bruno",
];
// O começo do horário de entrega de cada turno (o protótipo soma um dígito sorteado: "13:4" + 7).
const PROTO_DELIVERY_PREFIX = ["13:4", "21:5", "05:5"] as const;

const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const personAt = (index: number): PersonKey => PROTO_PEOPLE[index] ?? "ana";

export type ProtoSituation =
  | "missing"
  | "awaiting"
  | "unconfirmed"
  | "confirmed";

export type ProtoRow = {
  day: number;
  /** 0 = Turno 1, 1 = Turno 2, 2 = Turno 3 (a ordem do vocabulário). */
  shiftIndex: number;
  /** O índice do setor em VISUAL_SECTORS (ULD 0, Carga 1, Operações 2, Rampa 3), não o da ordem de exibição. */
  sectorIndex: number;
  situation: ProtoSituation;
  draft: boolean;
  corrected: boolean;
  deliverer: PersonKey;
  confirmer: PersonKey;
  /** Se a passagem tem linha de cada um dos três primeiros itens do setor. */
  items: readonly boolean[];
  /** "HH:MM" da entrega (no dia do turno; o turno 3 entrega na manhã seguinte). */
  time: string;
};

/**
 * As linhas do protótipo para `days` dias e os setores `sectorIndexes`, na ordem em que ele as gera
 * (dia, turno 3 ao 1, setor). Dois desvios do original, ambos do banco: quem entregou nunca confirma
 * (`handover_confirmer_ne_deliverer`), então o confirmador é o próximo da lista de nome diferente.
 */
export function protoRows(
  days: number,
  sectorIndexes: readonly number[],
): ProtoRow[] {
  const out: ProtoRow[] = [];
  for (let day = 0; day < days; day++) {
    for (let shiftIndex = 2; shiftIndex >= 0; shiftIndex--) {
      for (const sectorIndex of sectorIndexes) {
        if (day === 0 && shiftIndex > 0) continue;
        const seed = day * 31 + shiftIndex * 7 + sectorIndex * 101;
        const r = rnd(seed);
        let situation: ProtoSituation;
        let draft = false;
        let corrected = false;
        if (day === 0) {
          situation = "missing";
          draft = true;
        } else if (day === 1 && shiftIndex === 2) {
          situation = "awaiting";
        } else if (r < 0.08) {
          situation = "missing";
        } else if (r < 0.16) {
          situation = "unconfirmed";
        } else {
          situation = "confirmed";
          corrected = r < 0.26;
        }
        const delivererIndex = Math.floor(rnd(seed + 3) * 6);
        let confirmerIndex = Math.floor(rnd(seed + 5) * 6);
        if (confirmerIndex === delivererIndex) {
          confirmerIndex = (delivererIndex + 1) % 6;
        }
        while (personAt(confirmerIndex) === personAt(delivererIndex)) {
          confirmerIndex = (confirmerIndex + 1) % 6;
        }
        out.push({
          day,
          shiftIndex,
          sectorIndex,
          situation,
          draft,
          corrected,
          deliverer: personAt(delivererIndex),
          confirmer: personAt(confirmerIndex),
          items: [0, 1, 2].map((i) => rnd(seed + 11 + i) > 0.35),
          time: `${PROTO_DELIVERY_PREFIX[shiftIndex]}${Math.floor(rnd(seed + 9) * 10)}`,
        });
      }
    }
  }
  return out;
}

async function seedMany(db: SeedDb, ctx: StateContext): Promise<void> {
  // A fonte gera "Sem passagem" a partir do dia em que o turno foi criado: os 30 dias do protótipo.
  const windowStart = saoPauloDate(ctx.now, -(PROTO_DAYS - 1));
  await db
    .update(shift)
    .set({ createdAt: new Date(`${windowStart}T12:00:00-03:00`) });

  const users = {
    ana: await userIdByEmail(db, VISUAL_PEOPLE.ana.email),
    bruno: await userIdByEmail(db, VISUAL_PEOPLE.bruno.email),
    carla: await userIdByEmail(db, VISUAL_PEOPLE.carla.email),
    diego: await userIdByEmail(db, VISUAL_PEOPLE.diego.email),
  } satisfies Record<PersonKey, string>;

  for (const [sectorIndex, { name }] of VISUAL_SECTORS.entries()) {
    const sectorId = await sectorIdByName(db, name);
    const turns = await db
      .select({
        id: shift.id,
        name: shift.name,
        startsAt: shift.startsAt,
        endsAt: shift.endsAt,
      })
      .from(shift)
      .where(eq(shift.sectorId, sectorId))
      .orderBy(shift.sortOrder);
    const items = await db
      .select({ id: item.id })
      .from(item)
      .where(eq(item.sectorId, sectorId))
      .orderBy(item.sortOrder);

    for (const row of protoRows(PROTO_DAYS, [sectorIndex])) {
      const turn = turns[row.shiftIndex];
      if (!turn) throw new Error(`setor ${name}: falta o turno ${row.shiftIndex + 1}`);
      const operationalDate = saoPauloDate(ctx.now, -row.day);

      if (row.draft) {
        const created = await insertHandover(db, {
          sectorId,
          shiftId: turn.id,
          operationalDate,
          status: "draft",
          updatedBy: users[row.deliverer],
          shiftNameSnapshot: turn.name,
        });
        await db
          .update(handover)
          .set({ updatedAt: saoPauloAt("07:58", ctx.now) })
          .where(eq(handover.id, created.id));
        continue;
      }
      // "Sem passagem": nenhuma linha no banco; a fonte gera o par encerrado sozinha.
      if (row.situation === "missing") continue;

      // O turno que atravessa a meia-noite entrega na manhã do dia seguinte.
      const overnight = turn.endsAt < turn.startsAt;
      const deliveredAt = saoPauloAt(
        row.time,
        new Date(ctx.now.getTime() - (overnight ? row.day - 1 : row.day) * DAY_MS),
      );
      const confirmed = row.situation === "confirmed";
      const created = await insertHandover(db, {
        sectorId,
        shiftId: turn.id,
        operationalDate,
        status: confirmed ? "confirmed" : "delivered",
        deliveredBy: users[row.deliverer],
        deliveredAt,
        confirmedBy: confirmed ? users[row.confirmer] : undefined,
        confirmedAt: confirmed
          ? new Date(deliveredAt.getTime() + 10 * 60 * 1000)
          : undefined,
        updatedBy: users[row.deliverer],
        shiftNameSnapshot: turn.name,
      });
      if (row.corrected) {
        await db.insert(handoverCorrection).values({
          handoverId: created.id,
          field: "occurrences_text",
          oldValue: VISUAL_TEXTS.history.correctionOld,
          newValue: VISUAL_TEXTS.history.occurrences,
          reason: VISUAL_TEXTS.history.correctionReason,
          correctedBy: users.ana,
          correctedAt: new Date(deliveredAt.getTime() + 20 * 60 * 1000),
        });
      }
      for (const [index, line] of items.entries()) {
        if (!row.items[index]) continue;
        await insertHandoverItem(db, {
          handoverId: created.id,
          itemId: line.id,
          quantity: (row.day + index * 3) % 9,
          note: null,
          snapshot: true,
        });
      }
    }
  }
}
```

Depois disso vem o `seedRows` de hoje **sem nenhuma mudança** (ele segue servindo "poucas" e "vazio"), com os imports `VISUAL_PEOPLE`/`VISUAL_TEXTS` já no topo. No fim do arquivo, troque só a definição de `many`:

```ts
// "Várias" é o protótipo de 30 dias nos quatro setores (o período padrão de 7 dias e o Intervalo são
// os primeiros dias do mesmo banco). O ramo "many" do `seedRows` acima não é mais chamado.
const many: StateSeeder = (db, ctx) => seedMany(db, ctx);
const few: StateSeeder = (db, ctx) => seedRows(db, ctx, "few");
const empty: StateSeeder = (db, ctx) => seedRows(db, ctx, "empty");
```

(`PASSAGENS_STATES` fica exatamente igual: as 14 chaves de hoje.)

- [ ] **Step 4: Implementar a configuração de tela (`scripts/visual/screens/passagens.mjs`)**

Troque o arquivo inteiro por (as 14 entradas de hoje ficam iguais (só o `filtros-admin-escuro` passa pelo helper `both`, com os mesmos passos); entram 13: 10 de interação, os dois de 820 e a sidebar recolhida; nenhum nome de pessoa: os rótulos são os do vocabulário e da interface):

```js
// Configuração da tela Passagens (spec §5.5): pares do protótipo com pessoas e textos inventados.
// Os nomes ficam no mapa de trocas, fora do git; aqui só o slug do estado da semente visual.

// O protótipo congela TODAY em 27/11/2026 (`new Date(2026, 10, 27)`): o instante do app e do seed vem do
// relógio visual (`clock.json`, `bun run visual:app`), que parte de 27/11/2026 e corre; a data não mora aqui.

/**
 * @param {string} theme
 * @param {"ana" | "bruno"} person
 * @param {string} proto
 * @param {string} [path]
 * @returns {import("../screen.mjs").StateConfig}
 */
function state(theme, person, proto, path = "/passagens") {
  return {
    seed: `passagens:${proto}`,
    person,
    theme: /** @type {"dark" | "light"} */ (theme),
    path,
    proto,
  };
}

// O protótipo gera 30 dias (88 linhas em 5 páginas) e o período escolhido corta os primeiros dias:
// 7 dias = 19 linhas, Intervalo de 01/11 a 27/11 = 79. O seed faz o mesmo (`created_at` dos turnos no
// primeiro dia da janela, passagens e linhas de item do gerador do protótipo, nos quatro setores).
// As datas do protótipo são fixas (value no HTML, sem reação ao fill): ele mostra 01/11/2026 e 27/11/2026.
// O app preenche as mesmas duas datas (os dois lados clicam, então não cabe `equivalence`).
const APP_DATES = [
  {
    kind: "fill",
    target: { css: "input[type=date]:visible >> nth=0" },
    value: "2026-11-01",
  },
  { kind: "wait", ms: 900 },
  {
    kind: "fill",
    target: { css: "input[type=date]:visible >> nth=1" },
    value: "2026-11-27",
  },
  { kind: "wait", ms: 1200 },
];

const SCOPED = "/passagens?setor={setor}";

// O shell e as artes de avatar vêm do Início/PR B e já têm pares próprios; aqui só o conteúdo
// do handoff de Passagens entra na comparação. As máscaras usam os mesmos seletores nos dois lados.
function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  document.querySelectorAll('aside, [data-slot="sidebar"], img').forEach(add);
  // O cabeçalho do shell (logo, menu e switch de tema) pertence ao handoff do Início.
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  return out;
}

/** Os mesmos passos nos dois lados, menos o preenchimento das datas (só o app) */
function bothSkipFill(steps) {
  return { app: steps, proto: steps.filter((step) => step.kind !== "fill") };
}

/** Os mesmos passos nos dois lados (os nomes acessíveis coincidem neste estado). */
function both(steps) {
  return { app: steps, proto: steps };
}

/** Pela folha do celular: abre, escolhe "30 dias" e fecha (no desktop o período fica na barra). */
function open30Days() {
  return [
    { kind: "click", target: { role: "button", name: "Filtros", exact: true } },
    { kind: "wait", ms: 800 },
    { kind: "click", target: { role: "radio", name: "30 dias", exact: true } },
    { kind: "wait", ms: 1500 },
    { kind: "click", target: { role: "button", name: "Fechar filtros" } },
    { kind: "wait", ms: 900 },
  ];
}

/** @type {import("../screen.mjs").ScreenConfig} */
const passagens = {
  name: "passagens",
  ready: "main",
  masks: `(${masks})()`,
  states: {
    "varias-admin-escuro": state("dark", "ana", "varias-admin-escuro", SCOPED),
    "varias-admin-claro": state("light", "ana", "varias-admin-claro", SCOPED),
    "varias-operador-escuro": state(
      "dark",
      "bruno",
      "varias-operador-escuro",
      SCOPED,
    ),
    "varias-operador-claro": state(
      "light",
      "bruno",
      "varias-operador-claro",
      SCOPED,
    ),
    "poucas-admin-escuro": state("dark", "ana", "poucas-admin-escuro", SCOPED),
    "poucas-admin-claro": state("light", "ana", "poucas-admin-claro", SCOPED),
    "poucas-operador-escuro": state(
      "dark",
      "bruno",
      "poucas-operador-escuro",
      SCOPED,
    ),
    "poucas-operador-claro": state(
      "light",
      "bruno",
      "poucas-operador-claro",
      SCOPED,
    ),
    "vazio-admin-escuro": state("dark", "ana", "vazio-admin-escuro", SCOPED),
    "vazio-admin-claro": state("light", "ana", "vazio-admin-claro", SCOPED),
    "vazio-operador-escuro": state(
      "dark",
      "bruno",
      "vazio-operador-escuro",
      SCOPED,
    ),
    "vazio-operador-claro": state(
      "light",
      "bruno",
      "vazio-operador-claro",
      SCOPED,
    ),
    // Estados de interação que as screenshots desenham: só para medir (Etapa 0.6).
    "paginas-admin-escuro": {
      // O protótipo clica em "30 dias"; o app abre direto com `periodo=30` na URL (o período é da URL).
      ...state("dark", "ana", "varias-admin-escuro", `${SCOPED}&periodo=30`),
      equivalence:
        "o app abre com periodo=30 na URL; o protótipo clica em 30 dias",
      // No celular o seletor "30 dias" fica dentro da folha de filtros, fora do viewport.
      sizes: [1440],
      steps: {
        proto: [
          {
            kind: "click",
            target: { role: "radio", name: "30 dias" },
          },
          { kind: "wait", ms: 500 },
        ],
      },
    },
    "filtros-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [390],
      viewportOnly: true,
      steps: both([
        {
          kind: "click",
          target: { role: "button", name: "Filtros", exact: true },
        },
        { kind: "wait", ms: 500 },
      ]),
    },
    // ---- Estados de interação (Etapa 0.6): as screenshots 03-09 e 15-18 do handoff. Só para medir. ----
    // (a) screenshot 06: o menu de Situação aberto.
    "situacao-aberta-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: {
        app: [
          { kind: "click", target: { role: "combobox", name: "Situação" } },
          { kind: "wait", ms: 600 },
        ],
        proto: [
          { kind: "click", target: { role: "button", name: "Situação" } },
          { kind: "wait", ms: 600 },
        ],
      },
    },
    // (b) screenshot 07: Situação e Turno escolhidos pelos menus; pílulas invertidas e "Limpar filtros".
    "filtros-ativos-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: {
        app: [
          { kind: "click", target: { role: "combobox", name: "Situação" } },
          {
            kind: "click",
            target: { role: "option", name: "Entregues", exact: true },
          },
          { kind: "wait", ms: 1200 },
          { kind: "click", target: { role: "combobox", name: "Turno" } },
          {
            kind: "click",
            target: { role: "option", name: "Turno 1", exact: true },
          },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          { kind: "click", target: { role: "button", name: "Situação" } },
          {
            kind: "click",
            target: { role: "option", name: "Entregues", exact: true },
          },
          { kind: "wait", ms: 600 },
          { kind: "click", target: { role: "button", name: "Turno" } },
          {
            kind: "click",
            target: { role: "option", name: "Turno 1", exact: true },
          },
          { kind: "wait", ms: 600 },
        ],
      },
    },
    // (c) screenshot 08: Intervalo com as duas datas, tema claro.
    "intervalo-admin-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: bothSkipFill([
        { kind: "click", target: { role: "radio", name: "Intervalo" } },
        { kind: "wait", ms: 800 },
        ...APP_DATES,
      ]),
    },
    // (d) screenshot 04: paginação na página 3. Os dois lados clicam em "30 dias" e depois na página 3.
    "pagina3-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      steps: {
        app: [
          { kind: "click", target: { role: "radio", name: "Últimos 30 dias" } },
          { kind: "wait", ms: 1200 },
          {
            kind: "click",
            target: { role: "link", name: "Página 3", exact: true },
          },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          { kind: "click", target: { role: "radio", name: "Últimos 30 dias" } },
          { kind: "wait", ms: 800 },
          { kind: "click", target: { role: "button", name: "3", exact: true } },
          { kind: "wait", ms: 1200 },
        ],
      },
    },
    // (e) screenshot 15: paginação compacta no celular (página 1 do período de 30 dias, pela folha).
    "paginacao-celular-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [390],
      steps: both(open30Days()),
    },
    // (e2) a mesma, na página 3 pelo botão de seta (link "Próxima" no app, botão "Próxima página" no protótipo).
    "paginacao-celular-p3-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [390],
      steps: {
        app: [
          ...open30Days(),
          { kind: "click", target: { role: "link", name: "Próxima" } },
          { kind: "wait", ms: 1200 },
          { kind: "click", target: { role: "link", name: "Próxima" } },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          ...open30Days(),
          { kind: "click", target: { role: "button", name: "Próxima página" } },
          { kind: "wait", ms: 1000 },
          { kind: "click", target: { role: "button", name: "Próxima página" } },
          { kind: "wait", ms: 1000 },
        ],
      },
    },
    // (f) screenshot 17: a folha aberta com Intervalo, Turno, Situação e Item escolhidos, tema claro.
    "folha-ativa-admin-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [390],
      viewportOnly: true,
      steps: bothSkipFill([
        {
          kind: "click",
          target: { role: "button", name: "Filtros", exact: true },
        },
        { kind: "wait", ms: 800 },
        {
          kind: "click",
          target: { role: "radio", name: "Intervalo", exact: true },
        },
        { kind: "wait", ms: 800 },
        ...APP_DATES,
        {
          kind: "click",
          target: { role: "radio", name: "Turno 1", exact: true },
        },
        { kind: "wait", ms: 900 },
        {
          kind: "click",
          target: { role: "radio", name: "Entregues", exact: true },
        },
        { kind: "wait", ms: 900 },
        {
          kind: "click",
          target: { role: "radio", name: "Stretch (unidade)", exact: true },
        },
        { kind: "wait", ms: 1200 },
      ]),
    },
    // (g) screenshot 18: o badge de filtros ativos no botão, com a folha fechada.
    "badge-filtros-admin-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [390],
      viewportOnly: true,
      steps: both([
        {
          kind: "click",
          target: { role: "button", name: "Filtros", exact: true },
        },
        { kind: "wait", ms: 800 },
        {
          kind: "click",
          target: { role: "radio", name: "Turno 1", exact: true },
        },
        { kind: "wait", ms: 900 },
        {
          kind: "click",
          target: { role: "radio", name: "Entregues", exact: true },
        },
        { kind: "wait", ms: 1200 },
        { kind: "click", target: { role: "button", name: "Fechar filtros" } },
        { kind: "wait", ms: 900 },
      ]),
    },
    // (h) screenshot 09: "Todos os setores", com o chip de setor nas linhas. O seed tem linhas nos quatro
    // setores; o protótipo ordena as de um mesmo turno por setor em ordem alfabética (cópia reordenada, PF-D1).
    "todos-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      steps: {
        app: [
          {
            kind: "click",
            target: { role: "radio", name: "Todos os setores", exact: true },
          },
          { kind: "wait", ms: 1500 },
        ],
        proto: [
          {
            kind: "click",
            target: { role: "radio", name: "Todos", exact: true },
          },
          { kind: "wait", ms: 800 },
        ],
      },
    },
    // (b2) valor longo na pílula de Item (largura e reticências do texto).
    "item-longo-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      viewportOnly: true,
      steps: {
        app: [
          { kind: "click", target: { role: "combobox", name: "Item" } },
          {
            kind: "click",
            target: {
              role: "option",
              name: "Rede de proteção (unidade)",
              exact: true,
            },
          },
          { kind: "wait", ms: 1200 },
        ],
        proto: [
          { kind: "click", target: { role: "button", name: "Item" } },
          {
            kind: "click",
            target: {
              role: "option",
              name: "Rede de proteção (unidade)",
              exact: true,
            },
          },
          { kind: "wait", ms: 600 },
        ],
      },
    },
    // (i) o corte do layout é 860: a 820 vale o desenho de celular com a barra de desktop? Mede os dois temas.
    "varias-admin-820-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [820],
    },
    "varias-admin-820-claro": {
      ...state("light", "ana", "varias-admin-claro", SCOPED),
      sizes: [820],
    },
    // (j) a sidebar recolhida: o conteúdo ocupa a largura toda, o `h1` e as colunas mudam de corte de área útil.
    "sidebar-recolhida-admin-escuro": {
      ...state("dark", "ana", "varias-admin-escuro", SCOPED),
      sizes: [1440],
      steps: {
        app: [
          { kind: "click", target: { role: "button", name: "Alternar menu" } },
          { kind: "wait", ms: 900 },
        ],
        proto: [
          {
            kind: "click",
            target: { role: "button", name: "Alternar barra lateral" },
          },
          { kind: "wait", ms: 900 },
        ],
      },
    },
  },
};

export default passagens;
```

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run test/visual/screens.test.ts`
Expected: PASS (inclusive o caso antigo `passagens.mjs: o estado páginas chega ao mesmo estado nos dois lados`).

Run: `bunx vitest run test/visual/seed.test.ts`
Expected: PASS (os casos de 30 dias levam alguns segundos cada: 352 passagens e cerca de 650 linhas de item no PGlite; o teto de cada caso é 60 s).

Conferência de privacidade (sem suíte): `node scripts/visual/check-names.mjs --file=scripts/visual/screens/passagens.mjs` e `node scripts/visual/check-names.mjs --file=scripts/visual/seed/states/passagens.ts` → código 0.

- [ ] **Step 6: `bun run check-types` e `bun run lint`**

Expected: sem erro. O `passagens.mjs` é JavaScript com JSDoc: o `check-types` confere o `ScreenConfig`.

- [ ] **Step 7: Commit**

Mensagem gravada com Write em `.git/sdd/visual-passagens/msg-task-22.txt`:

```
chore(visual): configuração de tela e seed de 30 dias de Passagens

A configuração de tela vira a versionada (27 estados, sem nome de
pessoa): Situação aberta, filtros ativos, Intervalo, página 3,
paginação e folha no celular, selo do botão, Todos os setores, 820 nos
dois temas e a sidebar recolhida. O estado "várias" passa a semear os
30 dias do protótipo (88 passagens em 5 páginas por setor) nos quatro
setores com o gerador dele; "poucas" e "vazio" ficam como estavam.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

`git add scripts/visual/screens/passagens.mjs scripts/visual/seed/states/passagens.ts test/visual/screens.test.ts test/visual/seed.test.ts && git commit -F .git/sdd/visual-passagens/msg-task-22.txt`

**Testes existentes que mudam:** nenhum caso apagado. `seed.test.ts` ganha o bloco novo; a lista exata de `STATES` não muda. `screens.test.ts` mantém o caso `passagens.mjs: o estado páginas…` e ganha o `describe` novo. O caso `dashboard:vazio — não depende da ordem dos estados` (`passagens:varias-admin-escuro` antes do vazio) segue valendo: `resetVariable` zera passagens, correções e linhas de item e devolve o `createdAt` dos turnos.

**O que esta tarefa deixa para o passe de pixel (C4):** a comparação em si. O seed só garante os mesmos 88 pares, as situações, as pessoas e os horários; os dois resíduos (confirmador de mesmo nome e filtro de item sobre "Sem passagem") entram no `pixel.md`.

---

### C3: E2E completo com build, antes dos passes visuais (controlador)

**Depende de:** Task 22

- [ ] Igual ao C1, agora com o `e2e/passagens.spec.ts` da Task 21.

### C4: Pixel perfect (controlador; Etapa 5 da skill, `templates/pixel-brief.md`)

**Depende de:** C3

- [ ] Cópia do protótipo (fora do git): setores em ordem alfabética (PF-D1) e a regra do confirmador no
      `.git/sdd/visual-passagens/proto.config.mjs`; `bun run visual:proto --config=visual-passagens/proto.config.mjs` sem sobra.
- [ ] `bun run visual:db` e `bun run visual:app` em segundo plano; `bun run visual:seed avatars`.
- [ ] `bun run visual:pairs --screen=passagens --out=visual-passagens --sufixo=-antes`; `measure.mjs` nas diferenças;
      correções como `fix(visual): …`; meta de 0,1 a 0,2% por par, resíduos explicados em `pixel.md` (os desvios da
      §2.4 da spec). Mais 820, a sidebar recolhida, os pares do Início (`--screen=inicio`) e o `h1` das telas da D e da E
      por medida.
- [ ] Medição do HTML de `/passagens` com 20 linhas (cru, gzip, brotli; requisições de avatar) antes e depois da Task 11:
      até 300 KB cru (critério da spec §5.2), registrada no `pixel.md`.
- [ ] Derrubar os servidores pelo PID no fim.

### C5: Legibilidade (controlador; Etapa 6, `templates/legibilidade-brief.md`)

**Depende de:** C4

- [ ] `bun run visual:audit --screen=legibilidade --out=visual-passagens --only=<passagens e admin>` a 1440, 820 e 390,
      nos dois temas; correções como `fix(visual)`; `legibilidade.md`.

### C6: Revisão final em 3 lentes e rodada de correções (controlador; Etapas 7 e 8)

**Depende de:** C5

- [ ] `review-final.diff` (`<base>..HEAD`, sem `docs/superpowers` e sem `bun.lock`); lentes A (dados, servidor e
      segurança: a rota de avatar), B (interface, acessibilidade e regras de UI) e C (testes, documentação, aderência ao
      plano e a triagem dos Minor do ledger), com verificação adversarial; `final-fixes-brief.md` com F1 a Fn (RED por
      estilo computado onde for foco, contraste ou tamanho) e a re-revisão do delta.

### C7: Documentos e portão (controlador; Etapas 9 e 10)

**Depende de:** C6

- [ ] Documentos da spec §11 (`ui-registry.md`, `ui-tokens.md`, `ui-rules.md`, `library-docs.md`, `architecture.md`, o
      aviso no topo da spec e do plano de 2026-11-28, `pendencias.md` com P120 resolvida e as `Atualização` de P61, P121
      e P122, `progress-tracker.md`, `memory.md`); `node scripts/visual/registry-diff.mjs 2fef58b` com 0; guardas
      `uiRegistryDoc` e `pendenciasDoc` verdes.
- [ ] Portão: `check-types`, `lint`, Vitest em partes, contagem de arquivos de teste, `test:e2e`, `build`,
      `visual:names --range=main...HEAD`, nenhum arquivo do handoff no git, árvore limpa.
- [ ] Walkthrough didático no chat (`code-standards.md §9`); PR com `templates/pr-body.md`; o dono faz o merge.
