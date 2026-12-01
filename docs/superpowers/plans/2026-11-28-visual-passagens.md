# Plano: visual da tela Passagens

> **Aviso (2026-12-01):** esta peça foi complementada e corrigida pela spec `docs/superpowers/specs/2026-12-01-visual-passagens-fechamento-design.md` e pelo plano `docs/superpowers/plans/2026-12-01-visual-passagens-fechamento.md`, a partir da auditoria de 2026-11-30 (achados PA-01 a PA-29, `.git/sdd/auditoria/relatorio.md`, fora do git). Onde divergirem, valem as de 2026-12-01. O resto abaixo não foi reescrito.

Branch `feat/visual-passagens` (base `e72170f`) · Spec aprovada:
`docs/superpowers/specs/2026-11-28-visual-passagens-design.md` · Contrato:
`.git/sdd/visual-passagens/plan-contract.md` · 2026-11-28.

## Global Constraints

As de `.git/sdd/visual-passagens/global-constraints.md` valem para todas as tarefas e para todos os
briefs: a spec manda, o protótipo renderizado manda no valor fino; só tokens; tema claro e escuro;
celular abaixo de 860px com alvos de 44px; Motion só via `m` e `src/lib/motion.ts`; cortes de área
útil em 900px e 860px; pessoas e textos só do vocabulário inventado; nenhuma migração; `bunx vitest
run <arquivo>`; porta 3000 nunca; commits com mensagem gravada e trailer do modelo; `ui-registry.md`
atualizado no commit de toda peça visual; peça já verificada no pixel implica rerrode dos pares da
tela dona.

## Decisões tomadas na montagem do plano

- Dados (1) e utilitários (2) vêm antes das peças que consomem `HistoryRow`; tokens (3) e `Select`
  (4) antes dos filtros; `Segmented` (6) é extraído antes do `SectorPicker` `fit` (8), para o Início
  continuar pixel a pixel (PA-D12).
- `ui/select` é tarefa própria (4): PA-D3/T6 pede Base UI `Select`; a skill e a doc são carregadas
  nela.
- A config de tela entra no git na tarefa 11, antes dos passes visuais, junto com o estado do seed e
  a correção do item 12 do mapa.
- E2E com build roda três vezes: C1 depois da fundação (tarefa 5), C2 na metade (tarefa 9), C3
  antes do pixel (tarefa 12). Portão completo só em C6.
- Os redatores Sonnet não puderam ser spawnados por limite de uso; o controlador redigiu os rascunhos
  R1–R3 e o `consistency-report.md`. Registrado no ledger.

| # | Tarefa | Spec | Redator | Depende de | Commit |
|---|---|---|---|---|---|
| 1 | Dados do histórico | §5.1 | R1 | — | `feat(historico): campos do historico e pagina de 20` |
| 2 | Utilitários puros de apresentação | §5.2 | R1 | — | `feat(historico): agrupamento por dia e janela de paginas` |
| 3 | Tokens de menu e sombras; Badge `lg` | §4.1–4.2 | R2 | — | `feat(visual): tokens de menu e tamanho lg do badge` |
| 4 | `ui/select` com Base UI | §4.2, §6.3 | R2 | 3 | `feat(ui): select estilizado para os filtros` |
| 5 | `Pagination` numerada opt-in | §6.6 | R2 | 2 | `feat(ui): paginacao numerada opt-in` |
| 6 | Extrair `Segmented` de `SectorPicker` | §4.2, PA-D12 | R3 | 3 | `refactor(passagens): extrair segmented comum` |
| 7 | Linha rica, chip de setor e grupos por dia | §6.5 | R3 | 1, 2, 3, 6 | `feat(passagens): lista agrupada e linha rica` |
| 8 | `SectorPicker` com `fit` medido | §6.2 | R3 | 6 | `feat(passagens): seletor de setor de largura variavel` |
| 9 | `HistoryFilters` desktop auto-aplicável | §6.3, §7 | R1 | 2, 4 | `feat(passagens): filtros desktop aplicam na hora` |
| 10 | Sheet de filtros e botão com badge | §6.4 | R1 | 4, 9 | `feat(passagens): filtros no celular` |
| 11 | Config de tela e estado do seed visual | §10.1–10.2 | controlador | 10 | `test(visual): tela e estado de passagens` |
| 12 | Composição da página e esqueleto | §6.1, §6.7 | R2 | 5, 7, 8, 9, 10, 11 | `feat(passagens): composicao da tela e esqueleto` |
| C1 | E2E com build, depois da fundação | §9 | controlador | 5 | nenhum |
| C2 | E2E com build, na metade | §9 | controlador | 9 | nenhum |
| C3 | E2E com build, antes do pixel | §9 | controlador | 12 | nenhum |
| C4 | Pixel perfect | §10 | controlador | C3 | `fix(visual): …` |
| C5 | Legibilidade | §10 | controlador | C4 | `fix(visual): …` |
| C6 | Documentos e portão | §11, §13 | controlador | C5 | `docs: …` |

---

### Task 1: Dados do histórico

**Spec:** §5.1 · **Redator:** R1 · **Depende de:** —

**Files:**
- Modify: `src/features/handovers/limits.ts`, `src/features/admin/pagination.ts`,
  `src/features/handovers/history.ts`
- Test: `src/features/handovers/history.test.ts`, `src/features/handovers/history.parity.test.ts`,
  `src/features/admin/pagination.test.ts`, `src/features/handovers/historySource.test.ts`

**Interfaces:**
- Consumes: `HistoryFilters`, `Page<T>`, `resolvePage`, `searchParams` atuais.
- Produces: `HISTORY_PAGE_SIZE = 20`; `resolvePage(total, requested, pageSize?)`; `HistoryRow`
  com `sectorColor`, `shiftStartsAt`, `shiftEndsAt`, `deliveredById`, `draftSavedAt`,
  `draftSavedByName`, `draftSavedById`.

- [ ] **Step 1: escrever o teste que falha** — em `src/features/admin/pagination.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { resolvePage } from "./pagination";

describe("resolvePage com tamanho próprio", () => {
  it("usa 20 quando o histórico pede, mantendo o padrão 50", () => {
    expect(resolvePage(88, 3, 20)).toEqual({ page: 3, pageCount: 5, offset: 40 });
    expect(resolvePage(88, 99, 20)).toEqual({ page: 5, pageCount: 5, offset: 80 });
    expect(resolvePage(120, 2)).toEqual({ page: 2, pageCount: 3, offset: 50 });
  });
});
```

Em `src/features/handovers/history.test.ts`, afirmar que uma passagem entregue devolve
`sectorColor` igual à cor do setor, `shiftStartsAt`/`shiftEndsAt` HH:MM, `deliveredById` e, num
rascunho, `draftSavedAt`/`draftSavedByName`/`draftSavedById`; e que um rascunho sem `updated_by`
devolve os três campos nulos. Usar os fixtures de `test/fixtures.ts`, nunca dado do protótipo.

- [ ] **Step 2: rodar e ver falhar** — `bunx vitest run src/features/admin/pagination.test.ts
  src/features/handovers/history.test.ts`. Esperado: FAIL em `resolvePage` (argumento extra) e nos
  campos ausentes.

- [ ] **Step 3: implementar**

`src/features/handovers/limits.ts`:
```ts
export const HISTORY_PAGE_SIZE = 20;
```

`src/features/admin/pagination.ts`:
```ts
export function resolvePage(total: number, requested: number, pageSize = PAGE_SIZE) {
  const size = Math.max(1, pageSize);
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, requested), pageCount);
  return { page, pageCount, offset: (page - 1) * size };
}
```
Os cinco admins e `RequestTable` continuam chamando sem o terceiro argumento.

`src/features/handovers/history.ts`: acrescentar ao tipo `HistoryRow` os campos da interface; em
`historyPairsSql`, projetar `sec.color as sector_color`, `s.starts_at as shift_starts_at` e
`s.ends_at as shift_ends_at`; na primeira seleção de `historySource`, projetar as mesmas colunas
(e `h.delivered_by as delivered_by_id`) e no `union all` devolver `p.sector_color`,
`p.shift_starts_at`, `p.shift_ends_at` e `null::uuid`. Atualizar o comentário das colunas da fonte.
Em `listHandoverHistory`: `resolvePage(total, input.page, HISTORY_PAGE_SIZE)`, `.limit(HISTORY_PAGE_SIZE)`,
`pageSize: HISTORY_PAGE_SIZE`. Os dados do rascunho **não** entram na fonte: depois do `select`
paginado, fazer uma segunda leitura só com as chaves das linhas da página:

```ts
const keys = rows.map((r) => [r.sectorId, r.shiftId, r.operationalDate] as const);
const drafts = keys.length === 0 ? [] : await db
  .select({
    sectorId: handover.sectorId, shiftId: handover.shiftId,
    operationalDate: handover.operationalDate, updatedAt: handover.updatedAt,
    updatedById: handover.updatedBy, updatedByName: user.name,
  })
  .from(handover)
  .innerJoin(user, eq(user.id, handover.updatedBy))
  .where(/* filtro pelas triplas da página */);
const byKey = new Map(drafts.map((d) => [keyOf(d), d]));
// em rows.map: {...row, sectorColor, shiftStartsAt: sliceHHMM(...), ...,
//   draftSavedAt: byKey.get(row.key)?.updatedAt ?? null, ...}
```

As colunas são `handover.status = 'draft'` (conferir o status no schema) e o `updated_by` pode ser
nulo: nesse caso `left join` e os três campos nulos. `sectorColor` vem de `u.sector_color` com
`isSectorColor` (fallback explícito se inválido).

- [ ] **Step 4: verificar** — `bunx vitest run` nos quatro arquivos; os testes de paridade com
  dashboard e CSV continuam verdes.

- [ ] **Step 5: commit** — mensagem em `msg-task-1.txt`, trailer `Co-Authored-By: Claude …`.

---

### Task 2: Utilitários puros de apresentação

**Spec:** §5.2 · **Redator:** R1 · **Depende de:** —

**Files:**
- Create: `src/features/handovers/historyPresentation.ts`, `historyPresentation.test.ts`

**Interfaces:**
- Consumes: `HistoryRow`, `HistoryFilters`, `todayInSaoPaulo`, `addDays`, `formatEyebrowDateBR`.
- Produces: `groupHistoryByDay`, `pageWindow`, `activeFilterCount`, `avatarTilt`,
  `type HistoryDayGroup = { key; label; date; rows }`.

- [ ] **Step 1: teste que falha** — casos: array vazio → `[]`; um dia; mesmo dia em páginas
  diferentes continua um grupo só por página; "Hoje"/"Ontem" e "{dia}, {d} {mês}" com `now`
  injetado; virada de mês/ano; `pageWindow(1,20)` → `[1,2,3,4,5,"gap",20]` (regra do protótipo);
  `pageWindow(10,20)` →
  `[1,"gap",9,10,11,"gap",20]`; 1, 2, 7 e 8 páginas; `activeFilterCount` com padrão 0, cada filtro
  e `range` cobrindo 7 dias; `avatarTilt` estável para a mesma chave e dentro de ±4°.

- [ ] **Step 2:** `bunx vitest run src/features/handovers/historyPresentation.test.ts` → FAIL
  (módulo inexistente).

- [ ] **Step 3: implementar** — funções puras, sem I/O, sem `Date.now()` escondido:

```ts
export function groupHistoryByDay(rows: readonly HistoryRow[], now: Date): HistoryDayGroup[] {
  const today = todayInSaoPaulo(now), yesterday = addDays(today, -1);
  const out: HistoryDayGroup[] = [];
  for (const row of rows) {
    let group = out.at(-1);
    if (!group || group.key !== row.operationalDate) {
      group = {
        key: row.operationalDate,
        label: row.operationalDate === today ? "Hoje"
          : row.operationalDate === yesterday ? "Ontem"
          : formatEyebrowDateBR(new Date(`${row.operationalDate}T12:00:00-03:00`)),
        date: formatDateBR(row.operationalDate), rows: [],
      };
      out.push(group);
    }
    group.rows.push(row);
  }
  return out;
}

export function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const a = Math.max(2, Math.min(page - 1, pageCount - 4));
  const b = Math.min(pageCount - 1, Math.max(page + 1, 5));
  const out: (number | "gap")[] = [1];
  if (a > 2) out.push("gap");
  for (let i = a; i <= b; i++) out.push(i);
  if (b < pageCount - 1) out.push("gap");
  out.push(pageCount);
  return out;
}

export function activeFilterCount(f: HistoryFilters): number {
  return (f.period !== "7" ? 1 : 0) + (f.shiftId ? 1 : 0) +
    (f.itemId ? 1 : 0) + (f.situation !== "all" ? 1 : 0);
}

export function avatarTilt(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  const tenths = (hash >>> 0) % 81; // 0..80 → -4.0..4.0
  return `${(tenths - 40) / 10}deg`;
}
```

- [ ] **Step 4/5:** testes verdes; commit `feat(historico): agrupamento por dia e janela de paginas`.

---

### Task 3: Tokens de menu e sombras; Badge `lg`

**Spec:** §4.1–4.2 · **Redator:** R2 · **Depende de:** —

**Files:**
- Modify: `src/app/globals.css`, `src/components/ui/badge.tsx`,
  `src/components/ui/badge.test.tsx`, `src/app/themeContrast.test.ts`, `.context/ui-tokens.md`,
  `.context/ui-registry.md`

**Interfaces:**
- Consumes: paleta atual (`--card`, `--accent`, `--line`).
- Produces: `--menu`, `--color-menu`, `--shadow-menu`, `--shadow-sheet`, `Badge size="lg"`.

- [ ] **Step 1:** em `badge.test.tsx`, afirmar que `badgeVariants({ size: "lg" })` contém `h-7`,
  `border-0`, `leading-[normal]` e que `size="md"` continua `h-6`. Em `themeContrast.test.ts`,
  acrescentar os pares `foreground`/`menu` e `muted-foreground`/`menu` nos dois temas com os valores
  medidos (11,67 / 5,40 no escuro; 17,21 / 5,98 no claro).

- [ ] **Step 2:** FAIL — variante e tokens ausentes.

- [ ] **Step 3: implementar** — em `:root` e `.dark`, os hex medidos em `medidas.md`; expor
  `--color-menu` no `@theme inline`; declarar `--shadow-menu` e `--shadow-sheet` como tokens de
  sombra; em `badgeVariants`, `lg: "h-7 border-0 px-2.5 leading-[normal] font-semibold"`.
  Sem hex em `.tsx`. Documentar em `ui-tokens.md` e `ui-registry.md` no mesmo commit.

- [ ] **Step 4/5:** `bunx vitest run src/components/ui/badge.test.tsx src/app/themeContrast.test.ts`;
  commit `feat(visual): tokens de menu e tamanho lg do badge`.

---

### Task 4: `ui/select` com Base UI

**Spec:** §4.2, §6.3 · **Redator:** R2 · **Depende de:** 3

**Files:**
- Create: `src/components/ui/select.tsx`, `select.test.tsx`
- Modify: `.context/ui-registry.md`, `.context/library-docs.md`
- Antes: carregar a skill da Base UI e ler a doc atual de `Select`/`Select.Positioner`.

**Interfaces:** `Select({ value, onValueChange, options, label, placeholder?, minWidth?, className? })`.

- [ ] **Step 1:** teste com `render`, abrir por clique, escolher uma opção e afirmar `onValueChange`
  com o valor; opção desabilitada não chama; `aria-label`/rótulo acessível presente; `Select` com
  valor nulo mostra o placeholder.
- [ ] **Step 3:** envolver o `Select.Root` da Base UI, `Select.Trigger` com `data-slot="select-trigger"`
  e classes de pílula de 44px (`--surface`/`--ink`, `rounded-full`), `Select.Positioner` com
  `min-width` 220px, painel com `bg-menu`, `--shadow-menu`, raio 22, padding 6, `Select.Item` com
  raio 14, altura mínima 42px, hover `--accent` e `Check` 16px na selecionada. Sem nenhum hex.
- [ ] **Step 4/5:** testes + foco por estilo computado (`outlineStyle`), commit `feat(ui): select
  estilizado para os filtros`.

---

### Task 5: `Pagination` numerada opt-in

**Spec:** §6.6 · **Redator:** R2 · **Depende de:** 2

**Files:**
- Modify: `src/components/admin/Pagination.tsx`, `src/components/admin/Pagination.test.tsx`,
  `src/app/(app)/passagens/page.tsx` (só quando a Task 12 integrar; aqui apenas a variante),
  `.context/ui-registry.md`

**Interfaces:** `Pagination({ page, pageCount, pathname, params, param?, label?, variant?: "compact" | "numbered", total?, pageSize? })` (`param`/`label` já existiam e foram mantidos).

- [ ] **Step 1:** teste com `pageCount = 20` e `page = 10` para `1 … 9 10 11 … 20`; com 7 páginas,
  todas; com `page = 1`, "Anterior" desabilitada sem link; `aria-current="page"` na atual; variante
  padrão ainda mostra "Página 2 de 3" (teste existente intacto).
- [ ] **Step 3:** adicionar `variant = "compact"` (padrão, código atual intacto) e `"numbered"`.
  No ramo numerado: pílula `--surface` com padding 5/gap 6; `rangeText` com `pageWindow` e
  `pluralize`; botões de 40px; atual com `--btn`/`--btnInk`; `aria-current`; reticências 28px em
  `--muted`; entre as setas no celular, "{p} de {n}" em Geist Mono 13px. `buildPageHref` e
  `paginationParams` continuam os mesmos. Sem mexer na variante dos cinco admins nem em `RequestTable`.
- [ ] **Step 4/5:** rodar também `bunx vitest run src/components/dashboard/RequestTable.test.tsx`
  (ou o teste que use `Pagination`) e rerodar os pares de admin se houver mudança visual na variante
  padrão (não deve haver). Commit `feat(ui): paginacao numerada opt-in`.

---

### Task 6: Extrair `Segmented` de `SectorPicker`

**Spec:** §4.2, PA-D12 · **Redator:** R3 · **Depende de:** 3
**Tipo:** `refactor` — testes verdes antes e depois; pares do Início rerodados.

**Files:**
- Create: `src/components/ui/segmented.tsx`, `segmented.test.tsx`
- Modify: `src/components/passagens/SectorPicker.tsx`, `SectorPicker.test.tsx`,
  `src/components/passagens/HomeCards.tsx` (se consumir o picker), `.context/ui-registry.md`

**Interfaces:** `Segmented({ options, value, onValueChange, layout?, label, disabled?, className? })` (o callback recebe só o id; Base UI chama com detalhes de evento extra).

- [ ] **Step 1:** teste do `Segmented` com `layout="equal"` (thumb em `calc(i*100%/N)`) e `fit`
  (offsets medidos simulados em jsdom: `offsetLeft`/`offsetWidth` via `Object.defineProperty`),
  três opções, uma com nome longo, `aria-checked` e `radiogroup`.
- [ ] **Step 3:** mover para `ui/segmented.tsx` o trilho, o thumb, a mola do Motion, o
  `scrollTo` centralizando e a semântica radio. `SectorPicker` passa a ser composição:
  `options` com `label`, `color` e `id`; `value = shownId`; `onChange` dispara a action existente.
  `layout` default `"equal"` — o Início não muda uma linha. `fit` ainda não é usado por nenhuma
  tela nesta tarefa (vem na Task 8).
- [ ] **Step 4/5:** `bunx vitest run` de `SectorPicker.test.tsx` e `segmented.test.tsx`;
  **rerodar os pares do Início** (tarefa C1 ou, se já rodada, verificação pontual do seletor) para
  provar que o refactor não mudou comportamento. Commit `refactor(passagens): extrair segmented comum`.

---

### Task 7: Linha rica, chip de setor e grupos por dia

**Spec:** §6.5 · **Redator:** R3 · **Depende de:** 1, 2, 3, 6

**Files:**
- Create: `src/components/passagens/HistoryDayGroup.tsx`, `SectorChip.tsx`, testes
- Modify: `HistoryRowItem.tsx`, `HistoryRowItem.test.tsx`, `HandoverStatusBadge.tsx`,
  `HandoverStatusBadge.test.tsx`, `.context/ui-registry.md`

**Interfaces:** `HistoryDayGroup({ group: HistoryDayGroupData; showSector; sectorParam; minDate; now })`
(o tipo de `historyPresentation.ts` é importado como `HistoryDayGroupData`, para não colidir com o
componente), `HistoryRowItem({ row: HistoryRow; showSector; sectorParam; minDate })`,
`SectorChip({ name: string; color: SectorColor })`.

- [ ] **Step 1:** testes com as cinco variações de situação, `showSector` ligado/desligado,
  rascunho com e sem `updated_by`, mais antiga que `minDate`, `aria-label`s iguais aos atuais,
  selo "Corrigida" com fundo `accent` (PA-D14), chip com bolinha de 7px e `SITUATION_STYLE`
  exportado intacto.
- [ ] **Step 3:** `HistoryRowItem` deixa `AdminListRow`; `<li>` com margem lateral 14px e borda
  a partir da 2ª linha; avatar 44px com moldura `--frame` e `avatarTilt(row.key)`; linha 1 com nome
  do turno e horário HH:MM–HH:MM; linha 2 com os textos de entrega/rascunho/sem passagem; badges
  com `Badge size="lg"`; ação "Abrir" (`--surface2`) ou "Entregar/Continuar passagem" (`--btn`),
  alvo 44px no celular. `HistoryDayGroup` com cabeçalho Satoshi 22 e `<ul>` raio 28/padding 6.
  Servidor por padrão: nenhum `"use client"` novo.
- [ ] **Step 4/5:** testes + estilo computado do alvo de toque a 390px; commit `feat(passagens):
  lista agrupada e linha rica`.

---

### Task 8: `SectorPicker` com `fit` medido

**Spec:** §6.2 · **Redator:** R3 · **Depende de:** 6

**Files:** Modify `src/components/passagens/SectorPicker.tsx`, `SectorPicker.test.tsx`,
`.context/ui-registry.md`

**Interfaces:** `SectorPicker({ sectors, selectedId, path, allowAll?, query?, layout?: "equal" | "fit" })`
(default `equal`).

- [ ] **Step 1:** teste com `fit`: offsets simulados, thumb com `left`/`width` medidos, remedir em
  `document.fonts.ready`, resize e troca de opção; 5 opções com rolagem e "Todos" visível; movimento
  reduzido não desliza.
- [ ] **Step 3:** em `fit`, trilho `width: max-content`, segmentos `flex: none` com padding
  `0 20px`/`0 16px`, medidas via `offsetLeft`/`offsetWidth` e `useLayoutEffect`, transição
  `left/width .4s cubic-bezier(.3,1.25,.4,1)` (via Motion quando permitido). Mantém
  `chooseSectorAction`, `useTransition`, `useOptimistic`, `query` e a semântica. `scrollTo`
  centraliza o ativo. Nenhuma mudança no ramo `equal`.
- [ ] **Step 4/5:** testes verdes; reroder o par do seletor no Início (deve ser idêntico); commit
  `feat(passagens): seletor de setor de largura variavel`.

---

### Task 9: `HistoryFilters` desktop auto-aplicável

**Spec:** §6.3, §7 · **Redator:** R1 · **Depende de:** 2, 4

**Files:**
- Create: `src/components/passagens/PeriodSegmented.tsx`, `FilterPill.tsx`, `FiltersButton.tsx`
  (este último só a peça, sem o sheet), com testes
- Modify: `src/components/passagens/HistoryFilters.tsx`, `HistoryFilters.test.tsx`,
  `HistoryFilters.draft.test.tsx` (se existir), `.context/ui-registry.md`

**Interfaces:** `HistoryFilters({ filters, shifts, items, sectorParam })` (inalterada),
`PeriodSegmented({ value, from, to, onPeriod, onRange, variant? })`,
`FilterPill({ label, value, options, onSelect, minWidth? })`.

- [ ] **Step 1:** reescrever (não só ajustar) os testes que hoje clicam "Aplicar filtros": cada
  controle gera a URL canônica via `buildHistoryHref` e volta à página 1; `router.replace` é usado;
  "Limpar filtros" só com filtro ativo; "(inativo)" mantido; Turno e Item somem em "Todos os setores";
  datas parciais não navegam; `isPending` aplica opacidade .6 na lista.
- [ ] **Step 3:** remover `<form>`, `SelectField`, "Aplicar filtros" e o `useState` de valor: a URL é
  a única fonte. Montar a barra com `PeriodSegmented` (330×44), três `FilterPill` com `Select`,
  linha de intervalo com `<input type="date">` e "Limpar filtros" condicional. `useTransition`
  envolve cada `router.replace`. `key` de remontagem sai da `HandoverHistory` (feito na Task 12).
- [ ] **Step 4/5:** testes + commit `feat(passagens): filtros desktop aplicam na hora`.

---

### Task 10: Sheet de filtros e botão com badge

**Spec:** §6.4 · **Redator:** R1 · **Depende de:** 4, 9

**Files:**
- Create: `src/components/passagens/HistoryFiltersSheet.tsx`, `ChipGroup.tsx`, `CheckList.tsx`,
  `SwitchRow.tsx`, `DateRangeField.tsx`, testes
- Modify: `FiltersButton.tsx`, `.context/ui-registry.md`

**Interfaces:** `HistoryFiltersSheet({ open, onOpenChange, filters, shifts, items, total, sectorParam })`,
`FiltersButton({ count, onClick })`.

- [ ] **Step 1:** teste abre/fecha por scrim, X e Esc; foco preso; contagem do badge; "Ver N
  passagens" com 0, 1 e N; lista de Item longa rola; datas parciais não navegam; 44px nos chips a
  390px (estilo computado).
- [ ] **Step 3:** `Sheet` do Base UI (`side="bottom"`) com classes: `max-height: 86%`, raio
  `32px 32px 0 0`, `--shadow-sheet`, scrim `--color-scrim`; alça, topo com "Filtros" Satoshi 900
  26px, corpo rolável com seções Período/Turno/Situação/Item e rodapé "Limpar"/"Ver N passagens".
  Filtros aplicam na hora (mesmo `router.replace` da Task 9). `FiltersButton` com círculo de 48px,
  badge de 20px e `aria-label` "Filtros (N ativos)"; tooltip no ícone.
- [ ] **Step 4/5:** testes + E2E pontual de abertura/fechamento a 390px; commit `feat(passagens):
  filtros no celular`.

---

### Task 11: Config de tela e estado do seed visual

**Spec:** §10.1–10.2 · **Redator:** controlador · **Depende de:** 10

**Files:**
- Create: `scripts/visual/screens/passagens.mjs`, `scripts/visual/seed/states/passagens.ts`
- Modify: `scripts/visual/seed/states/index.ts`, `scripts/visual/seed/states/inicio.ts`,
  `scripts/visual/seed/states/geral.ts`, `test/visual/screens.test.ts`, `test/visual/seed.test.ts`

**Interfaces:** `STATES["passagens:*"]`; `screen.name = "passagens"` com 12 estados
(`varias-admin-escuro` … `vazio-operador-claro`) e os estados de interação
`paginas-admin-escuro` e `filtros-admin-escuro`.

- [ ] **Step 1:** teste que lê a pasta `scripts/visual/screens/`, valida cada arquivo e confere que
  todo `seed` tem entrada em `STATES`; teste que o snapshot da pendente usa o mesmo turno de
  `target.others[0]` e que os horários do seed geral caem dentro do turno correspondente.
- [ ] **Step 3:** promover `.git/sdd/visual-passagens/screen.mjs` (sem nomes de pessoa) e gravar o
  estado do seed com Ana Teste, Bruno Teste, Carla Teste e Diego Teste e datas relativas a `now`, reproduzindo as 19 linhas do
  protótipo e um estado de 30 dias para a paginação. Corrigir o item 12 do mapa nos dois arquivos
  do seed com teste. Nenhum termo da lista de nomes entra no git.
- [ ] **Step 4/5:** `bunx vitest run test/visual/screens.test.ts` e os testes de seed; conferir que
  `--screen=passagens` substitui `--config=`; commit `test(visual): tela e estado de passagens`.

---

### Task 12: Composição da página e esqueleto

**Spec:** §6.1, §6.5, §6.7 · **Redator:** R2 · **Depende de:** 5, 7, 8, 9, 10, 11

**Files:**
- Modify: `src/components/passagens/HandoverHistory.tsx`, `HandoverHistory.test.tsx`,
  `src/app/(app)/passagens/page.tsx`, `src/components/admin/EmptyState.tsx` (variante card),
  `.context/ui-registry.md`

**Interfaces:** `HandoverHistory({ searchParams })` inalterada; `PageSkeleton` local da página.

- [ ] **Step 1:** reescrever `HandoverHistory.test.tsx`: hero com `h1` e descrição, seletor só para
  admin, barra de filtros, resumo com contagem, grupos por dia, vazio em card, paginação numerada,
  data URIs geradas no servidor e `showSector` somente em "Todos".
- [ ] **Step 3:** compor o hero (container query para 60px), o `SectorPicker fit`, `HistoryFilters`
  sem `key` de remontagem, `FiltersButton`/`HistoryFiltersSheet` no celular, resumo com `pluralize`,
  `groupHistoryByDay` sobre as linhas da página, `HistoryDayGroup`, `Pagination variant="numbered"`
  e `EmptyState visual="card"` com avatar genérico. `PageSkeleton` com título 72px, descrição,
  pílulas 44px e dois grupos de 3 linhas 72px. Cache Components: leitura dentro do `<Suspense>`.
- [ ] **Step 4/5:** testes, `check-types`, `lint`; commit `feat(passagens): composicao da tela e
  esqueleto`.

---

### C1 — E2E completo com build (depois da fundação)

Depois da Task 5: `bun run test:e2e` com build (porta 3200, banco 54329). Investigar com
`systematic-debugging` qualquer conteúdo duplicado no DOM (ids `_r_` onde deve haver `_R_`). Nenhum
commit próprio; correções voltam à tarefa responsável.

### C2 — E2E completo com build (metade)

Depois da Task 9: rodar de novo; incluir os cenários de filtros automáticos já implementados e o
guarda de hidratação com setor fixo no dashboard.

### C3 — E2E completo com build (antes do pixel)

Depois da Task 12: E2E completo, incluindo paginação e sheet a 390px e o guarda `touch-targets`.

### C4 — Pixel perfect (Etapa 5)

Subir `visual:db` (54332), o `next dev` na 3202 com `env.sh`, semear, promover as cópias do protótipo
e rodar `visual:pairs --screen=passagens`. Antes: `measure.mjs` para diferenças de caixa/tipografia.
Corrigir até 0,1–0,2% por par; resíduos explicados em `pixel.md`. Reroder os pares do Início e do
admin se mexer em `Segmented`/`Pagination`/`Badge`.

### C5 — Legibilidade (Etapa 6)

`bun run visual:audit --screen=legibilidade --out=visual-passagens --only=passagens,inicio` a
1440, 820 e 390, nos dois temas; corrigir com `fix(visual)` e manter em dia a lista "Só layout antigo".

### C6 — Documentos e portão (Etapas 9 e 10)

Atualizar `ui-tokens.md`, `ui-rules.md`, `ui-registry.md`, `library-docs.md`, `architecture.md`,
`progress-tracker.md`, `pendencias.md` (P34 e P36 com `Atualização` datada, P61 item 3 fechado e
movido de seção) e `memory.md`. Portão: `check-types`, `lint`, `test`, `build`, `test:e2e`, CI verde,
`visual:names --range=main...HEAD`. PR com o corpo do modelo; o dono faz o merge.

## Critério de pronto

- [ ] 12 tarefas com testes verdes, commits revisados e `registry-diff` limpo.
- [ ] Três E2E com build verdes; pixel e legibilidade com relatórios.
- [ ] Documentos e pendências em dia; nenhum termo do handoff no git.
- [ ] CI verde no PR; merge feito pelo dono.
