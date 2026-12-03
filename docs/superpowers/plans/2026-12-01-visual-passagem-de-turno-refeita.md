# Passagem de turno refeita: plano de implementação

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar os quatro estados do fluxo de passagem (Preenchendo, Resumo, Corrigir e Corrigir com motivo) ao handoff
#3, sem mudar regra de negócio, criando as peças que a E, a F e a G consomem e fechando a P121.

**Architecture:** Quatro extrações `refactor` (valores do formulário, bloco de status, contagem do checklist, partes do
`ui/select`) vêm antes das mudanças. Depois a fundação (tokens `--danger*`, `--on-pastel-warning*`, sombras, selos,
campos `surface`, avatar 64, `EmptyCard tone`, toast em pílula, `RailLayout`/`ToastOffsetMarker`/`TimelineStep`) e os
dados do resumo. O Preenchendo (cartão do setor, observação em três estados, seções, rail e barra por modo), o Resumo
(cartão com horário e status, rail "Entrega", correções com avatar) e as duas correções (hero, selos "Era X", lista de
alterações, saída protegida). Por fim o seed e a configuração visual e o E2E da passagem padrão; o controlador roda o
E2E completo três vezes, o pixel, a legibilidade, a revisão final e os documentos.

**Tech Stack:** Next.js 16.4 (Cache Components), React 19, Base UI (`Select`, `AlertDialog`, `Tooltip`), Tailwind 4 com
tokens e container queries, Motion 14 (`m`), sonner 2.0.8, Drizzle + PGlite nos testes, Vitest + Testing Library,
Playwright.

**Spec:** `docs/superpowers/specs/2026-12-01-visual-passagem-de-turno-refeita-design.md` (substitui a de 2026-11-29).

## Global Constraints

- A spec manda (`docs/superpowers/specs/2026-12-01-visual-passagem-de-turno-refeita-design.md`). Quando a spec e o
  protótipo renderizado divergirem num valor fino, o protótipo manda (`.git/sdd/visual-passagem-de-turno/medidas.md`,
  `medidas/*.json` e as capturas `ref/`). O protótipo se lê pelas **cópias** com dados inventados
  (`.git/sdd/visual-passagem-de-turno/proto/*.html`); o `.dc.html` original e as screenshots do handoff nunca.
- Só tokens: nenhum hex, `rgb()` ou `rgba()` nem classe de cor crua do Tailwind em `.tsx` (exceção: `src/lib/avatar.ts`).
  Sombra e véu são tokens. Tema claro **e** escuro em todo componente; os cartões pastel e o amarelo usam os tokens
  fixos (`--on-pastel*`, `--highlight`, `--on-highlight-*`), iguais nos dois temas.
- O tema é o do projeto (`src/lib/theme.ts`, script no `<head>` do layout raiz). Componente client acima de `Suspense`
  fica sem `<script>`; nada de `matchMedia`, `Date.now()`, `new Date()` ou `Math.random()` no render (hidratação); a
  largura nunca é lida em JS para decidir o layout (PD-E3): o rail, a barra e as colunas são CSS (`@container/main`).
- "Celular" é abaixo de **860px** de viewport (`max-md:`; `--breakpoint-md: 53.75rem`). Abaixo disso, todo controle tem
  44px; controle só com ícone tem `aria-label` e tooltip; ícones `aria-hidden`.
- Movimento: componente novo ou restilizado nasce com Motion (`ui-rules.md §9`, `library-docs.md §23`): só `m`
  (`import * as m from "motion/react-m"`) e os tokens de `src/lib/motion.ts`; nada anima na carga nem na hidratação; com
  `prefers-reduced-motion`, nada desliza, escala nem usa mola: no máximo um fade curto (`MOTION_DURATION.instant`) ou a
  troca na hora; os dois ramos testados com a `MotionTree` e o `stubReducedMotion` (`test/motion.tsx`), com o primeiro
  quadro, um valor no meio e o fim. Nenhuma duração, curva ou transição literal em classe. Um dono por propriedade (CSS
  e Motion não animam a mesma).
- Os cortes de layout são de **área útil** (`@container/main`; a área útil inclui o padding de 40px). Cortes desta tela:
  rail e barra em **1080** (`@min-[1080px]/main`); `h1` 72 / 60 com área útil abaixo de 900 / 44 abaixo de 860
  (`PageHero`, já pronto).
- A Satoshi mora fora do git (`bun run fonts` no `predev`/`prebuild`).
- Avatar: semente = id do usuário; id anulável nunca vira semente vazia. Na D, todo avatar de pessoa vem da rota
  `/api/avatar/v1/<semente>` (`avatarUrl`, PD-E1); as artes dos vazios são sementes de arte em `AVATAR_ART_SEEDS`.
- Pessoas e textos: só Ana Teste, Bruno Teste, Carla Teste e Diego Teste e o vocabulário de
  `scripts/visual/vocabulary.mjs`, em teste, seed, commit e mensagem. Nada do handoff entra no repositório.
- Regra de negócio igual: D13, `canEdit`/`canConfirm`/`canCorrect`, `MAX_DAYS_BACK`, as server actions, o autosave e o
  `flush`; só campos a mais no `select` (§5 da spec); nenhuma migração.
- **Texto digitado nunca se perde** (PT-D1, PD-E6, PD-E14): nenhum caminho (entregar, ver resumo, trocar turno ou data,
  voltar, recarregar, fechar a aba) descarta texto sem confirmação; X e Esc descartam de propósito.
- `bunx vitest run <arquivo>` (o runner do Bun fica de fora). Porta 3000 nunca. Segredo e `.env.local` nunca impressos.
- Commits: mensagem gravada com Write em `.git/sdd/visual-passagem-de-turno/msg-task-<N>.txt` e `git commit -F`,
  terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. O `pre-commit` roda o `check-names` e o
  `commit-msg` confere a mensagem: um achado é texto a trocar, nunca hook a contornar.
- Toda tarefa termina com `bun run check-types`, `bun run lint` e os testes tocados verdes. Componente visual novo ou
  mudado atualiza o `ui-registry.md` no mesmo commit (entrada nova ou `Histórico` datado 2026-12-01; o
  `node scripts/visual/registry.mjs <Componente> historico "<frase>"` edita uma entrada sem tocar nas outras).
- Peça compartilhada: consulte o §3 do roteiro e o `ui-registry.md` antes de criar; acrescente variante em vez de duplicar.
- Mexeu em peça já verificada no pixel (`ui/select`, `EmptyCard`, `PageHero`, `MyShiftCard`, `Badge`, `Button`, o toast)?
  Os pares da tela dona (Passagens, Início) rodam de novo no passe de pixel (o controlador roda; a tarefa só registra).
- Extrair uma peça que já existe é tarefa `refactor` própria, antes da feature, com testes verdes antes e depois e nenhum
  valor visual mudando; testes que citam o nome antigo mudam no mesmo commit.
- Testes que hoje conferem só a classe (PT-14) e quebram com a troca de classes são reescritos por comportamento ou por
  estilo computado, no mesmo commit; nunca apagados sem substituto.
- Texto que o protótipo deixa sem `line-height` declarado usa `leading-[normal]`, escrito **depois** de qualquer
  `text-*` na mesma string.
- Pílula e selo vão sem borda transparente (`border-0` no tamanho).
- Fundo de estado dentro de `card` é `accent` (`muted` = `card` na paleta; `src/app/mutedBackground.test.ts`).
- Foco por contorno, com `outline-none` na base, leva `focus-visible:outline-solid`. Foco, contraste e tamanho se
  provam por estilo computado no E2E; o Vitest (jsdom, sem o CSS do Tailwind) prova comportamento e a presença da classe.
- Contraste medido sobre cada fundo real da peça e nos estados hover, active e disabled (`themeContrast.test.ts`).
- Armadilhas do Tailwind 4 e do twMerge: `outline-solid`; `ring-0` depois do `ring-3`; `leading` antes do `text-*`
  some; `buttonVariants` cru fora do `cn` soma classes; um `dark:bg-*` da base vence o `bg-*` do consumidor (repita o
  `dark:`); `md:text-sm` da base sobrevive ao lado de `text-[20px]` (a variante `surface` não o tem).
- Nenhuma página nova em `src/app/(app)` nesta branch.

## Convenção dos passos em arquivos compartilhados

Vários arquivos são tocados por mais de uma tarefa (`HandoverForm`, `HandoverFields`, `ItemLineField`,
`CorrectionForm`, `HandoverDetail`, `globals.css`, `themeContrast.test.ts`, `ui-registry.md`, `e2e/passagem.spec.ts`,
`e2e/touch-targets.spec.ts`). Cada tarefa parte do estado em que as anteriores deixaram o repositório: o passo mostra o
trecho ancorado (antes e depois) ou o estado final esperado. **Leia o arquivo como está antes de editar.** Se uma âncora
"Antes" não for achada literalmente, ache o trecho equivalente e aplique o "Depois" sem desfazer o que as tarefas
anteriores puseram. Números de linha citados são da base `012e5e8`.

## Decisões tomadas na montagem do plano

- Trailer `Claude Sonnet 5.5` nos commits das tarefas; os commits do controlador levam `Claude Opus 5.5`.
- A Task 3 tem duas partes (3a `refactor`, 3b `fix`) e dois commits.
- Rolar ao topo (spec §6.1): o `router.push` já leva ao topo, sem a rolagem suave; desvio registrado no `pixel.md` (C4)
  e na §2.4 da spec (C7).
- O "Desfazer" fecha quando o formulário desmonta (`dismissUndoToast`, nota da Task 7 e da Task 11); o par de
  contraste do hover dele entra no guarda na Task 7.
- O foco devolvido ao gatilho do turno atravessa a remontagem do formulário por uma marca de módulo lida só em efeito
  (Task 10).
- Prova no navegador das artes dos vazios, do turno e da data lado a lado e do voltar do Corrigir com a observação
  aberta: Task 20 (nota).
- O marcador `{handover}` do `visual:audit` (para o `resumo-nao-confirmada`) fica para o C5.
- Itens de valor fino levados ao pixel (C4): o padding 28/32 do `Card feature`, a borda do `DashedTile` no checklist,
  a altura natural do campo de data e o anel do `surface` em `forced-colors`.
- Relatório da montagem: `.git/sdd/visual-passagem-de-turno/consistency-report.md`.

## Tarefas e ordem

| # | Tarefa | Spec | Redator | Depende de | Commit |
|---|---|---|---|---|---|
| 1 | Valores do formulário num módulo puro (`handoverValues`) | §4.4.1 | R1 | — | `refactor(passagens): …` |
| 2 | `HandoverStatusBlock` fora do `MyShiftCard` | §4.4.2, §4.3 | R1 | — | `refactor(passagens): …` |
| 3 | Contagem do checklist em função pura (`handoverProgress`) + o `trim` | §4.4.3, PD-E7 | R1 | 1 | `refactor(passagens): …` e `fix(passagens): …` |
| 4 | Partes do `ui/select` exportadas (`SelectPopup`, `SelectItem`) | §4.4.4, §4.2 | R1 | — | `refactor(ui): …` |
| 5 | Tokens da D, `danger-soft`, selos `sm`/`xl`/`on-pastel`, `PRESS_SCALE_COUNTER` | §4.1, §4.2, §4.5 | R2 | — | `feat(ui): …` |
| 6 | `Input`/`Textarea surface`, `UserAvatar` 64, `EmptyCard tone`, `DashedTile radius` | §4.2 | R2 | 5 | `feat(ui): …` |
| 7 | Toast em pílula e `showUndoToast` | §4.3, PD-E4, PD-E5 | R3 | 5 | `feat(ui): …` |
| 8 | `RailLayout`, `ToastOffsetMarker` e `TimelineStep` | §4.3, PD-E3, PD-E4 | R3 | 7 | `feat(app-shell): …` |
| 9 | Dados do resumo e as artes dos vazios | §5, §6.2 vazios | R4 | — | `feat(passagens): …` |
| 10 | Cartão do setor: turno e data lado a lado, `ShiftSelect` sobre as partes do `ui/select`, foco devolvido | §6.2, PD-E2 | R4 | 4 | `feat(passagens): …` |
| 11 | Observação em três estados (`useNoteDrafts`, `ItemNoteField`), contador PD-E16, fiação nos dois formulários | §6.2, PD-E6, PD-E16, PD-E18 | R5 | 1, 5, 6, 7 | `feat(passagens): …` |
| 12 | Seções de itens, "N de M com valor", textareas `surface`, cartão amarelo, vazio sem itens | §6.2 | R5 | 3, 6, 9, 11 | `feat(passagens): …` |
| 13 | Rail e barra por modo (`HandoverChecklist`, `HandoverActionCard`, `HandoverStickyBar`), autosave compacto, um `deliver()` | §6.2, §6.4, PD-E3, PD-E6 | R6 | 3, 8, 11, 12 | `feat(passagens): …` |
| 14 | Preenchendo composto: seletor `fit`, solicitações em cartão, sem turnos, setor inativo, esqueleto | §6.2, §6.6, PD-E13 | R6 | 6, 9, 10, 13 | `feat(passagens): …` |
| 15 | Resumo: cartão do setor com horário e status (`unconfirmed`), aviso de setor inativo, seções, acordeão, grade, esqueleto | §6.3, §6.6, PD-E9 | R7 | 2, 5, 6, 8, 9 | `feat(passagens): …` |
| 16 | Resumo: rail "Entrega" (`DeliveryTimeline`), recebimento, ações, correções com avatar | §6.3 | R7 | 8, 15 | `feat(passagens): …` |
| 17 | Corrigir: hero com contexto, rail e barra "Ver resumo", `?editar=1` sem o resumo antes | §6.4, §5 | R8 | 13, 15 | `feat(passagens): …` |
| 18 | Corrigir com motivo: `handoverChanges`, selos "Era X", rail em dois cartões, erro do motivo, barra, saída protegida | §6.5, PD-E8, PD-E14, PD-E17 | R8 | 1, 5, 11, 12, 13, 17 | `feat(passagens): …` |
| 19 | Seed visual e configuração de tela da D | §10.1, §10.2 | R9 | 9 | `chore(visual): …` |
| 20 | E2E: passagem padrão (PT-D15), toque, hidratação e provas de estilo | §9, §13 | R9 | 18, 19 | `test(e2e): …` |
| C1 | E2E completo com build, depois da fundação e dos dados | — | controlador | 9 | nenhum |
| C2 | E2E completo com build, na metade (Preenchendo pronto) | — | controlador | 14 | nenhum |
| C3 | E2E completo com build, antes dos passes visuais; a PT-D15 também na `main` | §9 | controlador | 20 | nenhum |
| C4 | Pixel perfect (Etapa 5) | §10.2 | controlador | C3 | `fix(visual): …` |
| C5 | Legibilidade (Etapa 6) | §10.3 | controlador | C4 | `fix(visual): …` |
| C6 | Revisão final em 3 lentes e correções (Etapas 7 e 8) | — | controlador | C5 | `fix(…): …` |
| C7 | Documentos e portão (Etapas 9 e 10), PR | §11, §13 | controlador | C6 | `docs: …` |

---

### Task 1: Valores do formulário num módulo puro (`handoverValues`)

**Spec:** §4.4.1 · **Redator:** R1 · **Depende de:** nenhuma

**Files:**
- Create: `src/features/handovers/handoverValues.ts`
- Modify: `src/components/passagens/HandoverForm.tsx` (apaga `initialValues` e `applyChange`; importa do módulo)
- Modify: `src/components/passagens/CorrectionForm.tsx` (apaga `initialValues`, `sameValues` e `applyChange`; importa do módulo)
- Test: `src/features/handovers/handoverValues.test.ts`

**Interfaces:**
- Consumes: `FieldChange`, `FieldValues`, `ItemLine` de `src/features/handovers/types.ts` (já existem).
- Produces: `initialValues(state: { controls: readonly ItemLine[]; stock: readonly ItemLine[]; occurrencesText: string; nextShiftText: string }): FieldValues`, `applyChange(values: FieldValues, change: FieldChange): FieldValues`, `sameValues(a: FieldValues, b: FieldValues): boolean`.

Testes existentes que mudam: nenhum (`HandoverForm.test.tsx` e `CorrectionForm.test.tsx` não citam as funções: `grep -rn "initialValues\|applyChange\|sameValues" src test e2e` só acha os dois formulários). O registro de UI não muda: não há componente novo nem mudança visual ou de API.

- [ ] **Step 1: Rede de segurança, os dois formulários verdes antes de mexer**

Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: PASS (27 casos).
Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx` · Expected: PASS (22 casos).

- [ ] **Step 2: Escrever o teste que falha** — `src/features/handovers/handoverValues.test.ts`

```ts
import { describe, expect, it } from "vitest";

import { applyChange, initialValues, sameValues } from "./handoverValues";
import type { FieldValues, ItemLine } from "./types";

const REDE: ItemLine = {
  itemId: "i-rede",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 3,
  note: "Observação A",
};
const CINTA: ItemLine = {
  itemId: "i-cinta",
  name: "Cinta azul",
  unit: "unidade",
  kind: "control",
  quantity: 0,
  note: "",
};
const STRETCH: ItemLine = {
  itemId: "i-stretch",
  name: "Stretch",
  unit: "rolo",
  kind: "stock",
  quantity: 12,
  note: "",
};

const STATE = {
  controls: [REDE, CINTA],
  stock: [STRETCH],
  occurrencesText: "Ocorrência de teste",
  nextShiftText: "Próximo turno de teste",
};

describe("initialValues", () => {
  it("junta controles e estoque, com quantidade e observação por itemId", () => {
    expect(initialValues(STATE)).toEqual({
      occurrencesText: "Ocorrência de teste",
      nextShiftText: "Próximo turno de teste",
      quantities: { "i-rede": 3, "i-cinta": 0, "i-stretch": 12 },
      notes: { "i-rede": "Observação A", "i-cinta": "", "i-stretch": "" },
    });
  });

  it("nunca começa em branco: zero fica 0 e sem observação fica vazio", () => {
    const values = initialValues({
      controls: [CINTA],
      stock: [],
      occurrencesText: "",
      nextShiftText: "",
    });
    expect(values.quantities["i-cinta"]).toBe(0);
    expect(values.notes["i-cinta"]).toBe("");
    expect(values.occurrencesText).toBe("");
    expect(values.nextShiftText).toBe("");
  });

  it("sem itens no setor devolve mapas vazios e mantém os textos", () => {
    const values = initialValues({
      controls: [],
      stock: [],
      occurrencesText: "só texto",
      nextShiftText: "",
    });
    expect(values.quantities).toEqual({});
    expect(values.notes).toEqual({});
    expect(values.occurrencesText).toBe("só texto");
  });

  it("guarda o máximo de 99.999 sem mexer no número", () => {
    const values = initialValues({
      ...STATE,
      controls: [{ ...REDE, quantity: 99_999 }],
      stock: [],
    });
    expect(values.quantities["i-rede"]).toBe(99_999);
  });
});

describe("applyChange", () => {
  const base: FieldValues = initialValues(STATE);

  it("occurrences troca só o texto de ocorrências", () => {
    const next = applyChange(base, { field: "occurrences", value: "novo" });
    expect(next.occurrencesText).toBe("novo");
    expect(next.nextShiftText).toBe(base.nextShiftText);
    expect(next.quantities).toBe(base.quantities);
  });

  it("nextShift troca só o texto do próximo turno", () => {
    const next = applyChange(base, { field: "nextShift", value: "" });
    expect(next.nextShiftText).toBe("");
    expect(next.occurrencesText).toBe(base.occurrencesText);
  });

  it("quantity troca a quantidade de um item e preserva os outros", () => {
    const next = applyChange(base, {
      field: "quantity",
      itemId: "i-cinta",
      value: 7,
    });
    expect(next.quantities).toEqual({
      "i-rede": 3,
      "i-cinta": 7,
      "i-stretch": 12,
    });
    expect(next.notes).toBe(base.notes);
  });

  it("quantity aceita 0 e o máximo de 99.999", () => {
    const zero = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 0,
    });
    expect(zero.quantities["i-rede"]).toBe(0);
    const max = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 99_999,
    });
    expect(max.quantities["i-rede"]).toBe(99_999);
  });

  it("note troca a observação de um item; vazio apaga", () => {
    const next = applyChange(base, {
      field: "note",
      itemId: "i-rede",
      value: "",
    });
    expect(next.notes["i-rede"]).toBe("");
    expect(next.notes["i-stretch"]).toBe("");
    expect(next.quantities).toBe(base.quantities);
  });

  it("não muda o objeto original (devolve um novo)", () => {
    const before = JSON.stringify(base);
    const next = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 9,
    });
    expect(next).not.toBe(base);
    expect(JSON.stringify(base)).toBe(before);
  });

  it("itemId fora do conjunto entra como chave nova, sem lançar", () => {
    const next = applyChange(base, {
      field: "note",
      itemId: "i-novo",
      value: "texto",
    });
    expect(next.notes["i-novo"]).toBe("texto");
  });
});

describe("sameValues", () => {
  it("dois conjuntos montados do mesmo estado são iguais", () => {
    expect(sameValues(initialValues(STATE), initialValues(STATE))).toBe(true);
  });

  it("muda uma quantidade, uma observação ou um texto e deixa de ser igual", () => {
    const base = initialValues(STATE);
    expect(
      sameValues(
        base,
        applyChange(base, { field: "quantity", itemId: "i-rede", value: 4 }),
      ),
    ).toBe(false);
    expect(
      sameValues(
        base,
        applyChange(base, { field: "note", itemId: "i-cinta", value: "x" }),
      ),
    ).toBe(false);
    expect(
      sameValues(base, applyChange(base, { field: "occurrences", value: "x" })),
    ).toBe(false);
    expect(
      sameValues(base, applyChange(base, { field: "nextShift", value: "x" })),
    ).toBe(false);
  });

  it("alterar e voltar ao valor de antes volta a ser igual", () => {
    const base = initialValues(STATE);
    const changed = applyChange(base, {
      field: "quantity",
      itemId: "i-rede",
      value: 99,
    });
    const back = applyChange(changed, {
      field: "quantity",
      itemId: "i-rede",
      value: 3,
    });
    expect(sameValues(base, back)).toBe(true);
  });

  it("conjuntos de itens diferentes não são iguais", () => {
    const a = initialValues(STATE);
    const b = initialValues({ ...STATE, stock: [] });
    expect(sameValues(a, b)).toBe(false);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/features/handovers/handoverValues.test.ts` · Expected: FAIL com `Failed to resolve import "./handoverValues"` (o módulo ainda não existe).

- [ ] **Step 4: Criar o módulo** — `src/features/handovers/handoverValues.ts` (puro: sem `server-only`, o cliente importa daqui)

```ts
import type { FieldChange, FieldValues, ItemLine } from "./types";

// Valores controlados do formulário da passagem. Puro: o `HandoverForm` e o
// `CorrectionForm` compartilham isto (antes cada um tinha a sua cópia).

export function initialValues(state: {
  controls: readonly ItemLine[];
  stock: readonly ItemLine[];
  occurrencesText: string;
  nextShiftText: string;
}): FieldValues {
  const lines = [...state.controls, ...state.stock];
  return {
    occurrencesText: state.occurrencesText,
    nextShiftText: state.nextShiftText,
    quantities: Object.fromEntries(
      lines.map((line) => [line.itemId, line.quantity]),
    ),
    notes: Object.fromEntries(lines.map((line) => [line.itemId, line.note])),
  };
}

export function applyChange(
  values: FieldValues,
  change: FieldChange,
): FieldValues {
  switch (change.field) {
    case "occurrences":
      return { ...values, occurrencesText: change.value };
    case "nextShift":
      return { ...values, nextShiftText: change.value };
    case "quantity":
      return {
        ...values,
        quantities: { ...values.quantities, [change.itemId]: change.value },
      };
    case "note":
      return {
        ...values,
        notes: { ...values.notes, [change.itemId]: change.value },
      };
  }
}

// A semântica de sempre do `CorrectionForm`: comparação por JSON (as chaves
// existentes mantêm a ordem em que entraram, então alterar e voltar é igual).
export function sameValues(a: FieldValues, b: FieldValues): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
```

- [ ] **Step 5: Rodar e ver passar** — Run: `bunx vitest run src/features/handovers/handoverValues.test.ts` · Expected: PASS (todos os casos).

- [ ] **Step 6: `HandoverForm.tsx` passa a importar do módulo.** Quatro edições no arquivo.

(a) Importações. Troque o bloco

```tsx
import type { HandoverFormState } from "@/features/handovers/formState";
import {
  UNSAVED_DELIVER_MESSAGE,
  UNSAVED_SUMMARY_MESSAGE,
} from "@/features/handovers/messages";
import type {
  FieldChange,
  FieldValues,
  FormMode,
  ShiftChoice,
} from "@/features/handovers/types";
```

por

```tsx
import type { HandoverFormState } from "@/features/handovers/formState";
import {
  applyChange,
  initialValues,
} from "@/features/handovers/handoverValues";
import {
  UNSAVED_DELIVER_MESSAGE,
  UNSAVED_SUMMARY_MESSAGE,
} from "@/features/handovers/messages";
import type {
  FieldChange,
  FormMode,
  ShiftChoice,
} from "@/features/handovers/types";
```

(`FieldValues` só era usado pelas duas cópias; sai do import para o Biome não reclamar.)

(b) Apague as duas funções locais, do `function initialValues(state: HandoverFormState): FieldValues {` até o `}` de `applyChange` (linhas 32 a 61 de hoje), deixando uma linha em branco entre o último `import` e o comentário `// Formulário da passagem com salvamento automático por campo...`.

(c) O corpo de `HandoverForm` não muda: `useState(() => initialValues(state))` e `applyChange(current, change)` agora resolvem pelo import (a assinatura aceita o `HandoverFormState`, que tem `controls`, `stock` e os dois textos).

(d) Não há mais nada a editar neste arquivo neste passo.

- [ ] **Step 7: `CorrectionForm.tsx` passa a importar do módulo.**

(a) Troque

```tsx
import type { HandoverFormState } from "@/features/handovers/formState";
import { REASON_MAX_LENGTH } from "@/features/handovers/limits";
import { HANDOVER_NOT_FOUND_MESSAGE } from "@/features/handovers/messages";
import { correctHandoverSchema } from "@/features/handovers/schemas";
import type { FieldChange, FieldValues } from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";
```

por

```tsx
import type { HandoverFormState } from "@/features/handovers/formState";
import {
  applyChange,
  initialValues,
  sameValues,
} from "@/features/handovers/handoverValues";
import { REASON_MAX_LENGTH } from "@/features/handovers/limits";
import { HANDOVER_NOT_FOUND_MESSAGE } from "@/features/handovers/messages";
import { correctHandoverSchema } from "@/features/handovers/schemas";
import { handoverHref } from "@/features/handovers/urls";
```

(`FieldChange` e `FieldValues` só eram usados pelas três cópias.)

(b) Apague as três funções locais (`initialValues`, `sameValues`, `applyChange`: linhas 41 a 74 de hoje), deixando uma linha em branco antes do comentário `// Correção de passagem confirmada (D13)...`.

(c) O corpo do componente não muda (`dirty`, `useState`, `onChange`).

- [ ] **Step 8: Rodar o formulário do rascunho** — Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: PASS (os mesmos 27 casos do Step 1, sem editar teste).

- [ ] **Step 9: Rodar a correção** — Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx` · Expected: PASS (os mesmos 22 casos).

- [ ] **Step 10: Tipos e lint** — Run: `bun run check-types` · Expected: sem erro. Run: `bun run lint` · Expected: sem erro (se o Biome apontar a ordem dos imports, rode `bunx biome check --write src/components/passagens/HandoverForm.tsx src/components/passagens/CorrectionForm.tsx src/features/handovers/handoverValues.ts src/features/handovers/handoverValues.test.ts` e confira que o diff é só de ordem ou quebra de linha).

- [ ] **Step 11: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-1.txt`:

```
refactor(passagens): valores do formulário num módulo puro

initialValues, applyChange e sameValues saem do HandoverForm e do
CorrectionForm para features/handovers/handoverValues.ts (sem server-only).
Nenhum comportamento muda; os dois formulários seguem com os testes de
antes. As duas telas novas da passagem (observação em três estados e "Era X")
leem os mesmos valores.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/handovers/handoverValues.ts src/features/handovers/handoverValues.test.ts src/components/passagens/HandoverForm.tsx src/components/passagens/CorrectionForm.tsx && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-1.txt`

---

### Task 2: `HandoverStatusBlock` fora do `MyShiftCard`

**Spec:** §4.4.2, §4.3 · **Redator:** R1 · **Depende de:** nenhuma

**Files:**
- Create: `src/components/passagens/HandoverStatusBlock.tsx`
- Modify: `src/components/passagens/MyShiftCard.tsx` (apaga `STATUS_BLOCK`, `STATUS_TONE` e `StatusBlock`; importa o componente novo)
- Modify: `src/app/themeContrast.test.ts` (o import do `STATUS_TONE` e um comentário)
- Modify: `.context/ui-registry.md` (entrada nova `HandoverStatusBlock`; `Histórico` do `MyShiftCard`)
- Test: `src/components/passagens/HandoverStatusBlock.test.tsx`

**Interfaces:**
- Consumes: nada de tarefa anterior.
- Produces: `STATUS_TONE` (`pending` e `confirmed`, cada um `{ className: string; Icon: LucideIcon }`), `type HandoverStatusTone = keyof typeof STATUS_TONE`, `HandoverStatusBlock(props: { tone: HandoverStatusTone; children: ReactNode; className?: string })`. A Task 15 acrescenta o tom `unconfirmed`.

Testes existentes que mudam: `src/app/themeContrast.test.ts` (o import e o comentário; as asserções ficam). `MyShiftCard.test.tsx` não muda e prova que o desenho do Início é o mesmo (casos `delivered` e `confirmed`, linhas 281 a 420). `grep -rn "STATUS_TONE" src test e2e` só acha o `themeContrast.test.ts` e o `MyShiftCard.tsx`. Pares do Início: rerodados no passe de pixel (o controlador roda; a tarefa só registra no commit que o desenho não mudou).

- [ ] **Step 1: Rede de segurança** — Run: `bunx vitest run src/components/passagens/MyShiftCard.test.tsx` · Expected: PASS. Run: `bunx vitest run src/app/themeContrast.test.ts` · Expected: PASS.

- [ ] **Step 2: Escrever o teste que falha** — `src/components/passagens/HandoverStatusBlock.test.tsx`

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HandoverStatusBlock, STATUS_TONE } from "./HandoverStatusBlock";

describe("STATUS_TONE", () => {
  it("o pendente é o neutro sobre a cor do setor e o confirmado é o verde", () => {
    expect(STATUS_TONE.pending.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel/10",
      "text-on-pastel",
    ]);
    expect(STATUS_TONE.confirmed.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    ]);
  });

  it("cada tom tem um ícone", () => {
    // `toEqual(expect.arrayContaining)`: a Task 15 acrescenta o tom `unconfirmed` sem quebrar este teste.
    expect(Object.keys(STATUS_TONE)).toEqual(
      expect.arrayContaining(["confirmed", "pending"]),
    );
    expect(STATUS_TONE.pending.Icon).toBeTruthy();
    expect(STATUS_TONE.confirmed.Icon).toBeTruthy();
  });
});

describe("HandoverStatusBlock", () => {
  it("é um parágrafo de largura inteira, raio 22, padding 18/22, Satoshi 700/16", () => {
    render(
      <HandoverStatusBlock tone="pending">
        Aguardando recebimento
      </HandoverStatusBlock>,
    );
    const block = screen.getByText("Aguardando recebimento");
    expect(block.tagName).toBe("P");
    expect(block).toHaveClass(
      "flex",
      "items-center",
      "gap-2.5",
      "self-stretch",
      "rounded-[22px]",
      "px-[22px]",
      "py-[18px]",
      "font-heading",
      "text-base",
      "leading-[normal]",
      "font-bold",
    );
  });

  it("o tom pendente usa o fundo e a tinta do STATUS_TONE", () => {
    render(
      <HandoverStatusBlock tone="pending">
        Aguardando recebimento
      </HandoverStatusBlock>,
    );
    expect(screen.getByText("Aguardando recebimento")).toHaveClass(
      "bg-on-pastel/10",
      "text-on-pastel",
    );
  });

  it("o tom confirmado usa o verde", () => {
    render(
      <HandoverStatusBlock tone="confirmed">Confirmada</HandoverStatusBlock>,
    );
    expect(screen.getByText("Confirmada")).toHaveClass(
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    );
  });

  it("o ícone é decorativo, de 18px e traço 2.2", () => {
    render(
      <HandoverStatusBlock tone="confirmed">Confirmada</HandoverStatusBlock>,
    );
    const icon = screen.getByText("Confirmada").querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveAttribute("stroke-width", "2.2");
    expect(icon).toHaveClass("size-[18px]", "shrink-0");
  });

  it("className de quem usa vence o da base (twMerge)", () => {
    render(
      <HandoverStatusBlock tone="pending" className="self-start mt-2">
        Aguardando recebimento
      </HandoverStatusBlock>,
    );
    const block = screen.getByText("Aguardando recebimento");
    expect(block).toHaveClass("self-start", "mt-2");
    expect(block).not.toHaveClass("self-stretch");
  });

  it("texto longo passa inteiro, sem truncar", () => {
    const long = `Confirmada por ${"Nome muito comprido ".repeat(10)}`.trim();
    render(<HandoverStatusBlock tone="confirmed">{long}</HandoverStatusBlock>);
    const block = screen.getByText(long);
    expect(block).not.toHaveClass("truncate");
    expect(block).toHaveTextContent(long);
  });
});
```

Cobertura de erro e permissão: o componente não recebe permissão nem falha (é só apresentação); o limite coberto é o texto longo e o `className` que vence a base.

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverStatusBlock.test.tsx` · Expected: FAIL com `Failed to resolve import "./HandoverStatusBlock"`.

- [ ] **Step 4: Criar o componente** — `src/components/passagens/HandoverStatusBlock.tsx` (server-safe: sem `"use client"`)

```tsx
import { cn } from "cn";
import { CircleCheck, Clock, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// Bloco de status da passagem (pack de correção do Início, spec §6.4.1):
// largura inteira, no estilo do bloco "Fica para o próximo turno" (raio 22px,
// padding 18px 22px), Satoshi 700/16px e ícone de 18px. O tom escurece
// (`on-pastel/10`) ou esverdeia (`on-pastel-success-soft`) a cor do setor por
// cima, então serve para qualquer setor. O `STATUS_TONE` é exportado para o
// guarda de contraste (`themeContrast.test.ts`) ler o fundo dos blocos daqui: o
// par medido é o mesmo que o cartão desenha.
const STATUS_BLOCK =
  "flex items-center gap-2.5 self-stretch rounded-[22px] px-[22px] py-[18px] font-heading text-base leading-[normal] font-bold";

export const STATUS_TONE = {
  pending: { className: "bg-on-pastel/10 text-on-pastel", Icon: Clock },
  confirmed: {
    className: "bg-on-pastel-success-soft text-on-pastel-success",
    Icon: CircleCheck,
  },
} as const satisfies Record<string, { className: string; Icon: LucideIcon }>;

export type HandoverStatusTone = keyof typeof STATUS_TONE;

export function HandoverStatusBlock({
  tone,
  children,
  className,
}: {
  tone: HandoverStatusTone;
  children: ReactNode;
  className?: string;
}) {
  const { className: toneClass, Icon } = STATUS_TONE[tone];
  return (
    <p className={cn(STATUS_BLOCK, toneClass, className)}>
      <Icon
        aria-hidden="true"
        strokeWidth={2.2}
        className="size-[18px] shrink-0"
      />
      {children}
    </p>
  );
}
```

- [ ] **Step 5: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverStatusBlock.test.tsx` · Expected: PASS.

- [ ] **Step 6: `MyShiftCard.tsx` usa o componente.** Cinco edições:

(a) `import { ArrowRight, CircleCheck, Clock } from "lucide-react";` vira `import { ArrowRight } from "lucide-react";`.

(b) `import { SectorColorFade } from "./SectorColorFade";` vira

```tsx
import { HandoverStatusBlock } from "./HandoverStatusBlock";
import { SectorColorFade } from "./SectorColorFade";
```

(c) Apague o bloco do comentário e das duas constantes, de `// Bloco de status de \`delivered\` e \`confirmed\` (pack de correção, spec` até o `} as const;` do `STATUS_TONE`, mais a linha em branco que o segue (linhas 29 a 46 de hoje). Fica, sem espaço extra, o comentário `// Inclinação dos avatares da linha de entrega...` logo depois do `SECONDARY`.

(d) Apague a função `StatusBlock` inteira (de `function StatusBlock({` até o `}` que a fecha, linhas 118 a 136 de hoje) e a linha em branco depois dela.

(e) Os dois usos. Troque

```tsx
          <StatusBlock tone="pending">Aguardando recebimento</StatusBlock>
```

por

```tsx
          <HandoverStatusBlock tone="pending">
            Aguardando recebimento
          </HandoverStatusBlock>
```

e

```tsx
          <StatusBlock tone="confirmed">Confirmada</StatusBlock>
```

por

```tsx
          <HandoverStatusBlock tone="confirmed">Confirmada</HandoverStatusBlock>
```

- [ ] **Step 7: `themeContrast.test.ts` lê o `STATUS_TONE` do lugar novo.**

(a) `import { STATUS_TONE } from "@/components/passagens/MyShiftCard";` vira `import { STATUS_TONE } from "@/components/passagens/HandoverStatusBlock";` (mesma posição: a ordem alfabética dos imports não muda).

(b) No comentário acima de `pendingBlockAlpha`, troque `(\`STATUS_TONE\` do \`MyShiftCard\`), uma fonte só.` por `(\`STATUS_TONE\` do \`HandoverStatusBlock\`, o que o \`MyShiftCard\` desenha), uma fonte só.`

- [ ] **Step 8: Rodar o Início e o guarda** — Run: `bunx vitest run src/components/passagens/MyShiftCard.test.tsx` · Expected: PASS (os mesmos casos do Step 1, sem editar teste). Run: `bunx vitest run src/app/themeContrast.test.ts` · Expected: PASS.

- [ ] **Step 9: Registro de UI (o guarda `test/uiRegistryDoc.test.ts` exige o nome no catálogo).** Com a ferramenta Edit em `.context/ui-registry.md`:

(a) Insira, imediatamente antes da linha `### HandoverSectorCard`, a entrada

```markdown
### HandoverStatusBlock
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverStatusBlock.tsx` (server-safe)
- **Propósito:** o bloco de status da passagem em largura inteira ("Aguardando recebimento", "Confirmada"), dentro de um cartão na cor do setor. Extraído do `MyShiftCard` para o resumo da passagem reaproveitar.
- **Como funciona:** `<p>` `self-stretch` com raio 22, padding 18/22, Satoshi 700/16 (`leading-[normal]`) e ícone de 18px `aria-hidden` (traço 2.2). `tone` escolhe o fundo e a tinta no `STATUS_TONE`: `pending` (`bg-on-pastel/10`, `text-on-pastel`, `Clock`) e `confirmed` (`bg-on-pastel-success-soft`, `text-on-pastel-success`, `CircleCheck`). O `STATUS_TONE` é exportado: o `themeContrast.test.ts` lê o alfa e os tokens daqui (uma fonte só). `className` de quem usa vence a base (`cn`). O tom `unconfirmed` ("Não confirmada") entra na Task 15 desta branch.
- **Usa:** `cn`, `lucide-react`, tokens `on-pastel`, `on-pastel-success`, `on-pastel-success-soft`.
- **Histórico:** 2026-12-01 — extraído do `MyShiftCard` (passagem de turno refeita, Task 2), sem mudar o desenho nem o texto; o Início segue com os mesmos testes.

```

(b) No fim da linha `- **Histórico:**` do `MyShiftCard`, depois de `(o crossfade de antes não rodava porque a troca de setor remonta o cartão, P87).`, acrescente: ` 2026-12-01 — o bloco de status e o `STATUS_TONE` saem para o `HandoverStatusBlock` (passagem de turno refeita, Task 2); o cartão importa o componente e o desenho não muda.`

- [ ] **Step 10: Tipos, lint e o guarda do catálogo** — Run: `bun run check-types` · Expected: sem erro. Run: `bun run lint` · Expected: sem erro. Run: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS (a entrada nova satisfaz o guarda do arquivo `HandoverStatusBlock.tsx`).

- [ ] **Step 11: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-2.txt`:

```
refactor(passagens): HandoverStatusBlock fora do MyShiftCard

O bloco de status (Aguardando recebimento, Confirmada) e o STATUS_TONE saem do
MyShiftCard para passagens/HandoverStatusBlock.tsx, com className opcional. O
themeContrast lê o STATUS_TONE do lugar novo. Nenhum valor visual muda; os
pares do Início rodam de novo no passe de pixel.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/HandoverStatusBlock.tsx src/components/passagens/HandoverStatusBlock.test.tsx src/components/passagens/MyShiftCard.tsx src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-2.txt`

---

### Task 3: Contagem do checklist em função pura e o `trim` (duas partes, dois commits)

#### Parte 3a: Contagem do checklist em função pura (`handoverProgress`), sem mudar comportamento

**Spec:** §4.4.3 · **Redator:** R1 · **Depende de:** Task 1 (usa `FieldValues` e o formulário já importa o módulo de valores)

**Files:**
- Create: `src/features/handovers/handoverProgress.ts`
- Modify: `src/components/passagens/HandoverForm.tsx` (apaga `filledCount`, `hasText` e o array `checklist`; usa `handoverProgress`)
- Test: `src/features/handovers/handoverProgress.test.ts`

**Interfaces:**
- Consumes: `FieldValues`, `ItemLine` de `./types`.
- Produces: `type ProgressKey`, `type ProgressRow`, `hasValue(quantity: number, note: string): boolean`, `filledCount(lines: readonly { itemId: string }[], values: FieldValues): number`, `sectionCountLabel(filled: number, total: number): string`, `handoverProgress(lines: { controls: readonly ItemLine[]; stock: readonly ItemLine[] }, values: FieldValues): ProgressRow[]`.

Este commit é só `refactor`: o `hasValue` mantém a semântica de hoje (`quantity !== 0 || note !== ""`); o `trim` entra na Task 3b. Por isso o teste deste passo não afirma o caso "só espaços" da observação. Testes existentes que mudam: nenhum (`HandoverForm.test.tsx` só confere o texto "Antes de entregar" e "Próximo turno").

- [ ] **Step 1: Escrever o teste que falha** — `src/features/handovers/handoverProgress.test.ts`

```ts
import { describe, expect, it } from "vitest";

import {
  filledCount,
  handoverProgress,
  hasValue,
  sectionCountLabel,
} from "./handoverProgress";
import { applyChange, initialValues } from "./handoverValues";
import type { FieldValues, ItemLine } from "./types";

function line(itemId: string, kind: ItemLine["kind"] = "control"): ItemLine {
  return {
    itemId,
    name: `Item ${itemId}`,
    unit: "unidade",
    kind,
    quantity: 0,
    note: "",
  };
}

const CONTROLS = [line("c1"), line("c2")];
const STOCK = [line("s1", "stock")];

function values(overrides: Partial<FieldValues> = {}): FieldValues {
  return {
    ...initialValues({
      controls: CONTROLS,
      stock: STOCK,
      occurrencesText: "",
      nextShiftText: "",
    }),
    ...overrides,
  };
}

describe("hasValue", () => {
  it("zero sem observação não tem valor", () => {
    expect(hasValue(0, "")).toBe(false);
  });

  it("quantidade maior que zero tem valor", () => {
    expect(hasValue(1, "")).toBe(true);
    expect(hasValue(99_999, "")).toBe(true);
  });

  it("observação com texto tem valor, mesmo com quantidade zero", () => {
    expect(hasValue(0, "Observação A")).toBe(true);
  });
});

describe("filledCount", () => {
  it("conta os itens com quantidade ou observação", () => {
    const current = applyChange(
      applyChange(values(), { field: "quantity", itemId: "c1", value: 3 }),
      { field: "note", itemId: "c2", value: "Observação A" },
    );
    expect(filledCount(CONTROLS, current)).toBe(2);
  });

  it("lista vazia conta 0", () => {
    expect(filledCount([], values())).toBe(0);
  });

  it("item que não está nos mapas conta como 0 sem observação", () => {
    expect(filledCount([line("fantasma")], values())).toBe(0);
  });

  it("tudo em zero e sem observação conta 0", () => {
    expect(filledCount(CONTROLS, values())).toBe(0);
  });
});

describe("sectionCountLabel", () => {
  it("escreve 'N de M com valor'", () => {
    expect(sectionCountLabel(2, 3)).toBe("2 de 3 com valor");
    expect(sectionCountLabel(0, 3)).toBe("0 de 3 com valor");
    expect(sectionCountLabel(1, 1)).toBe("1 de 1 com valor");
  });

  it("seção sem itens fica '0 de 0 com valor'", () => {
    expect(sectionCountLabel(0, 0)).toBe("0 de 0 com valor");
  });
});

describe("handoverProgress", () => {
  it("devolve as quatro linhas, na ordem do rail", () => {
    const rows = handoverProgress({ controls: CONTROLS, stock: STOCK }, values());
    expect(rows.map((row) => row.key)).toEqual([
      "controls",
      "stock",
      "occurrences",
      "nextShift",
    ]);
    expect(rows.map((row) => row.label)).toEqual([
      "Controles",
      "Estoque",
      "Ocorrências",
      "Próximo turno",
    ]);
  });

  it("tudo vazio: contagens '0 de M', textos 'Vazio' e nenhuma linha feita", () => {
    const rows = handoverProgress({ controls: CONTROLS, stock: STOCK }, values());
    expect(rows.map((row) => row.value)).toEqual([
      "0 de 2",
      "0 de 1",
      "Vazio",
      "Vazio",
    ]);
    expect(rows.map((row) => row.done)).toEqual([false, false, false, false]);
  });

  it("com um item preenchido a linha fica feita com N ≥ 1 (nunca exige N = M)", () => {
    const current = applyChange(values(), {
      field: "quantity",
      itemId: "c1",
      value: 5,
    });
    const [controls, stock] = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      current,
    );
    expect(controls).toMatchObject({ value: "1 de 2", done: true });
    expect(stock).toMatchObject({ value: "0 de 1", done: false });
  });

  it("os textos viram 'Preenchido' quando têm algo além de espaços", () => {
    const current = values({
      occurrencesText: "Ocorrência de teste",
      nextShiftText: "Próximo turno de teste",
    });
    const rows = handoverProgress({ controls: CONTROLS, stock: STOCK }, current);
    expect(rows[2]).toMatchObject({ value: "Preenchido", done: true });
    expect(rows[3]).toMatchObject({ value: "Preenchido", done: true });
  });

  it("texto só de espaços continua 'Vazio'", () => {
    const current = values({ occurrencesText: "   ", nextShiftText: "\n\t" });
    const rows = handoverProgress({ controls: CONTROLS, stock: STOCK }, current);
    expect(rows[2]).toMatchObject({ value: "Vazio", done: false });
    expect(rows[3]).toMatchObject({ value: "Vazio", done: false });
  });

  it("setor sem itens: '0 de 0' e linha não feita", () => {
    const rows = handoverProgress(
      { controls: [], stock: [] },
      values({ quantities: {}, notes: {} }),
    );
    expect(rows[0]).toMatchObject({ value: "0 de 0", done: false });
    expect(rows[1]).toMatchObject({ value: "0 de 0", done: false });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/features/handovers/handoverProgress.test.ts` · Expected: FAIL com `Failed to resolve import "./handoverProgress"`.

- [ ] **Step 3: Criar o módulo** — `src/features/handovers/handoverProgress.ts` (puro, sem `server-only`)

```ts
import type { FieldValues, ItemLine } from "./types";

// Quanto da passagem já tem valor: o rail "Antes de entregar" e o "N de M com
// valor" dos cabeçalhos de seção leem daqui. Puro: nada de DOM nem de I/O.

export type ProgressKey = "controls" | "stock" | "occurrences" | "nextShift";

export type ProgressRow = {
  key: ProgressKey;
  label: string;
  value: string;
  done: boolean;
};

// Um item "tem valor" quando a quantidade não é zero ou há observação.
export function hasValue(quantity: number, note: string): boolean {
  return quantity !== 0 || note !== "";
}

export function filledCount(
  lines: readonly { itemId: string }[],
  values: FieldValues,
): number {
  return lines.filter((line) =>
    hasValue(
      values.quantities[line.itemId] ?? 0,
      values.notes[line.itemId] ?? "",
    ),
  ).length;
}

export function sectionCountLabel(filled: number, total: number): string {
  return `${filled} de ${total} com valor`;
}

function hasText(text: string): boolean {
  return text.trim() !== "";
}

export function handoverProgress(
  lines: {
    controls: readonly ItemLine[];
    stock: readonly ItemLine[];
  },
  values: FieldValues,
): ProgressRow[] {
  const controls = filledCount(lines.controls, values);
  const stock = filledCount(lines.stock, values);
  return [
    {
      key: "controls",
      label: "Controles",
      value: `${controls} de ${lines.controls.length}`,
      done: controls > 0,
    },
    {
      key: "stock",
      label: "Estoque",
      value: `${stock} de ${lines.stock.length}`,
      done: stock > 0,
    },
    {
      key: "occurrences",
      label: "Ocorrências",
      value: hasText(values.occurrencesText) ? "Preenchido" : "Vazio",
      done: hasText(values.occurrencesText),
    },
    {
      key: "nextShift",
      label: "Próximo turno",
      value: hasText(values.nextShiftText) ? "Preenchido" : "Vazio",
      done: hasText(values.nextShiftText),
    },
  ];
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/features/handovers/handoverProgress.test.ts` · Expected: PASS.

- [ ] **Step 5: Rede de segurança do formulário (verde antes de trocar)** — Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: PASS (27 casos).

- [ ] **Step 6: `HandoverForm.tsx` usa `handoverProgress`.**

(a) Acrescente o import, entre `handoverValues` (Task 1) e `messages`: troque

```tsx
import {
  applyChange,
  initialValues,
} from "@/features/handovers/handoverValues";
```

por

```tsx
import { handoverProgress } from "@/features/handovers/handoverProgress";
import {
  applyChange,
  initialValues,
} from "@/features/handovers/handoverValues";
```

(b) Apague, do `const filledCount = (lines: readonly { itemId: string }[]) =>` até o `];` que fecha o array `const checklist = [` (linhas 148 a 176 de hoje), e ponha no lugar

```tsx
  const checklist = handoverProgress(
    { controls: state.controls, stock: state.stock },
    values,
  );
```

(c) No JSX do checklist, a chave passa de `key={entry.label}` para `key={entry.key}` (o `<li key={entry.label}` do `checklist.map`). O DOM fica igual.

- [ ] **Step 7: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: PASS (os mesmos 27 casos, sem editar teste).

- [ ] **Step 8: Tipos e lint** — Run: `bun run check-types` · Expected: sem erro. Run: `bun run lint` · Expected: sem erro.

- [ ] **Step 9: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-3.txt`:

```
refactor(passagens): contagem do checklist em função pura

filledCount, o texto "Preenchido"/"Vazio" e as quatro linhas do rail saem do
HandoverForm para features/handovers/handoverProgress.ts (hasValue,
filledCount, sectionCountLabel, handoverProgress). A semântica é a de hoje
(observação diferente de vazio); o trim vem num commit à parte, com teste.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/handovers/handoverProgress.ts src/features/handovers/handoverProgress.test.ts src/components/passagens/HandoverForm.tsx && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-3.txt`

---

#### Parte 3b: Observação só com espaços não conta como valor (PD-E7)

**Spec:** PD-E7, PT-D7, PT-20 · **Redator:** R1 · **Depende de:** Task 3a

**Files:**
- Modify: `src/features/handovers/handoverProgress.ts` (`hasValue` passa a usar `trim`)
- Test: `src/features/handovers/handoverProgress.test.ts` (casos novos), `src/components/passagens/HandoverForm.test.tsx` (casos novos de checklist e o `within` no import)

**Interfaces:**
- Consumes: `hasValue`, `filledCount`, `handoverProgress` da Task 3a.
- Produces: `hasValue(quantity, note)` com a regra final da PD-E7: `quantity > 0 || note.trim() !== ""`. A assinatura não muda.

Testes existentes que mudam: nenhum falha (nenhum teste de hoje usa observação só de espaços).

- [ ] **Step 1: Escrever os testes que falham.**

(a) Em `handoverProgress.test.ts`, no `describe("hasValue", …)`, acrescente antes do `});` que o fecha:

```ts
  it("observação só com espaços, tabs ou quebras de linha não tem valor (PD-E7)", () => {
    expect(hasValue(0, " ")).toBe(false);
    expect(hasValue(0, "   ")).toBe(false);
    expect(hasValue(0, "\n\t ")).toBe(false);
  });

  it("a observação com texto cercado de espaços tem valor", () => {
    expect(hasValue(0, "  Observação A  ")).toBe(true);
  });

  it("quantidade positiva tem valor mesmo com observação só de espaços", () => {
    expect(hasValue(2, "   ")).toBe(true);
  });
```

No `describe("filledCount", …)`, acrescente:

```ts
  it("observação só com espaços não conta", () => {
    const current = applyChange(values(), {
      field: "note",
      itemId: "c1",
      value: "   ",
    });
    expect(filledCount(CONTROLS, current)).toBe(0);
  });
```

No `describe("handoverProgress", …)`, acrescente:

```ts
  it("observação só com espaços deixa a linha em '0 de M' e não feita", () => {
    const current = applyChange(values(), {
      field: "note",
      itemId: "c1",
      value: "  ",
    });
    const [controls] = handoverProgress(
      { controls: CONTROLS, stock: STOCK },
      current,
    );
    expect(controls).toMatchObject({ value: "0 de 2", done: false });
  });
```

(b) Em `HandoverForm.test.tsx`: troque a primeira linha de import por

```tsx
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
```

e acrescente, logo depois do `describe("HandoverForm — rail do handoff", …)` (que termina antes de `describe("HandoverForm — ações do rascunho", …)`):

```tsx
describe("HandoverForm — checklist (PD-E7)", () => {
  const railRow = (label: string) =>
    within(screen.getByRole("complementary"))
      .getByText(label)
      .closest("li");

  it("observação só com espaços não conta como item com valor", () => {
    renderForm({ ...STATE, controls: [{ ...REDE, note: "   " }] });
    expect(railRow("Controles")).toHaveTextContent("0 de 1");
  });

  it("observação com texto conta", () => {
    renderForm({ ...STATE, controls: [{ ...REDE, note: "Observação A" }] });
    expect(railRow("Controles")).toHaveTextContent("1 de 1");
  });

  it("quantidade no máximo de 99.999 conta como um item com valor", () => {
    renderForm({ ...STATE, controls: [{ ...REDE, quantity: 99_999 }] });
    expect(railRow("Controles")).toHaveTextContent("1 de 1");
    expect(railRow("Estoque")).toHaveTextContent("0 de 1");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/features/handovers/handoverProgress.test.ts` · Expected: FAIL (`hasValue(0, "   ")` devolve `true`; esperado `false`; e o `filledCount` e o `handoverProgress` com espaços falham pelo mesmo motivo). Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: FAIL só em "observação só com espaços não conta como item com valor" (mostra "1 de 1").

- [ ] **Step 3: Implementar** — em `src/features/handovers/handoverProgress.ts`, troque a função `hasValue` e o comentário dela por

```ts
// Um item "tem valor" quando a quantidade é maior que zero ou a observação tem
// texto depois do trim (PD-E7: só espaços não conta).
export function hasValue(quantity: number, note: string): boolean {
  return quantity > 0 || note.trim() !== "";
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/features/handovers/handoverProgress.test.ts` · Expected: PASS. Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: PASS (27 casos de antes mais os 3 novos).

- [ ] **Step 5: Tipos e lint** — Run: `bun run check-types` · Expected: sem erro. Run: `bun run lint` · Expected: sem erro.

- [ ] **Step 6: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-3-fix.txt`:

```
fix(passagens): observação só com espaços não conta no checklist

hasValue passa a exigir quantidade maior que zero ou observação com texto
depois do trim (PD-E7, PT-20). Antes um espaço digitado marcava o item como
preenchido no rail "Antes de entregar". Teste puro e teste no HandoverForm.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/handovers/handoverProgress.ts src/features/handovers/handoverProgress.test.ts src/components/passagens/HandoverForm.test.tsx && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-3-fix.txt`

> **Nota da montagem:** a tarefa tem duas partes e dois commits, na ordem: a 3a (`refactor`, sem mudar comportamento) e a 3b (`fix`, o `trim` da PD-E7). Quem "depende da Task 3" depende da 3b.

---

### Task 4: Partes do `ui/select` exportadas (`SelectPopup`, `SelectItem`)

**Spec:** §4.4.4, §4.2 · **Redator:** R1 · **Depende de:** nenhuma

**Files:**
- Modify: `src/components/ui/select.tsx` (`Select` passa a montar o popup e as opções pelas duas partes; o resto não muda)
- Modify: `.context/ui-registry.md` (`Select`: o que as partes são, `Histórico`)
- Test: `src/components/ui/select.parts.test.tsx` (novo; as partes isoladas)
- Test (rede de segurança, sem mudar): `src/components/ui/select.test.tsx`

**Interfaces:**
- Consumes: nada de tarefa anterior.
- Produces:

```ts
export function SelectPopup(props: {
  open: boolean;                 // escolhe popup.open / popup.closed do popupMotion
  children: ReactNode;           // os SelectItem
  sideOffset?: number;           // padrão 8 (o popup fica a 52px do topo de um gatilho de 44)
  width?: number | "anchor";     // número = largura do CONTEÚDO (soma o padding de 6+6, vira minWidth); "anchor" = a do gatilho (w-(--anchor-width)); padrão 220
  align?: "start" | "center" | "end"; // padrão "start"
  className?: string;
}): JSX.Element;
export function SelectItem(props: {
  value: string;
  disabled?: boolean;
  className?: string;            // vence a base (cn): a opção do turno usa min-h-[46px]
  children: ReactNode;           // o que vem depois do Check reservado
}): JSX.Element;
```

O tipo `SelectOption`, a constante `PILL_EYEBROW_OPACITY` e o `Select` mantêm nome e API. Decisão de projeto: `open` só escolhe a animação (o `popupMotion` anima `open`/`closed` no `m.div`; o `Select` já funciona assim, sem `AnimatePresence`). Quem usa as partes (o `ShiftSelect`, Task 10) passa o `open` do próprio estado.

Testes existentes que mudam: nenhum. `select.test.tsx` (25 asserções de classe, largura mínima 232/332, posição, Check reservado, Motion) precisa passar **sem alterar uma linha**: isso prova que o `Select` é o mesmo. Usos do `Select`: `FilterPill`, `HistoryFilters*`, `PeriodSegmented` não (`grep -rln "ui/select" src` lista os consumidores; rode o `FilterPill.test.tsx`). Pares de Passagens: rerodados no passe de pixel (o controlador roda; a tarefa só registra no commit).

- [ ] **Step 1: Rede de segurança (verde antes de mexer)** — Run: `bunx vitest run src/components/ui/select.test.tsx` · Expected: PASS. Run: `bunx vitest run src/components/passagens/FilterPill.test.tsx` · Expected: PASS.

- [ ] **Step 2: Escrever o teste das partes (falha)** — `src/components/ui/select.parts.test.tsx`

```tsx
import { Select as BaseSelect } from "@base-ui/react/select";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  styleOnInsert,
} from "../../../test/motion";
import { SelectItem, SelectPopup } from "./select";

const POPUP = '[data-slot="select-popup"]';

function Harness({
  popup = {},
  onValueChange = vi.fn(),
  children,
}: {
  popup?: Partial<Parameters<typeof SelectPopup>[0]>;
  onValueChange?: (value: string) => void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <MotionTree>
      <BaseSelect.Root
        value="t1"
        onValueChange={(next) => onValueChange(String(next))}
        open={open}
        onOpenChange={(next) => setOpen(next)}
      >
        <BaseSelect.Trigger aria-label="Turno">Turno</BaseSelect.Trigger>
        <SelectPopup open={open} {...popup}>
          {children ?? (
            <>
              <SelectItem value="t1">
                <BaseSelect.ItemText>Turno 1</BaseSelect.ItemText>
                <span>06:00–14:00</span>
              </SelectItem>
              <SelectItem value="t2">
                <BaseSelect.ItemText>Turno 2</BaseSelect.ItemText>
                <span>14:00–22:00</span>
              </SelectItem>
              <SelectItem value="t3" disabled>
                <BaseSelect.ItemText>Turno 3</BaseSelect.ItemText>
              </SelectItem>
            </>
          )}
        </SelectPopup>
      </BaseSelect.Root>
    </MotionTree>
  );
}

async function openPopup() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: "Turno" }));
  const list = await screen.findByRole("listbox");
  const popup = list.parentElement as HTMLElement;
  return { user, list, popup, positioner: popup.parentElement as HTMLElement };
}

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} ausente`);
  return found;
}

describe("SelectPopup", () => {
  it("o painel é o do menu: bg-menu, shadow-menu, raio 22 e padding 6", async () => {
    render(<Harness />);
    const { popup } = await openPopup();
    expect(popup).toHaveClass(
      "bg-menu",
      "shadow-menu",
      "p-1.5",
      "rounded-[22px]",
    );
    expect(popup).toHaveAttribute("data-slot", "select-popup");
  });

  it("abre embaixo e alinhado à esquerda, sem cobrir o gatilho", async () => {
    render(<Harness />);
    const { positioner } = await openPopup();
    expect(positioner).toHaveAttribute("data-side", "bottom");
    expect(positioner).toHaveAttribute("data-align", "start");
  });

  it("align='end' alinha o painel à direita do gatilho", async () => {
    render(<Harness popup={{ align: "end" }} />);
    const { positioner } = await openPopup();
    expect(positioner).toHaveAttribute("data-align", "end");
  });

  it("a largura padrão do conteúdo é 220: o painel tem 232 de largura mínima", async () => {
    render(<Harness />);
    const { popup } = await openPopup();
    expect(popup.style.minWidth).toBe("232px");
  });

  it("width numérico é a do conteúdo e o painel soma o padding de 6+6", async () => {
    render(<Harness popup={{ width: 320 }} />);
    const { popup } = await openPopup();
    expect(popup.style.minWidth).toBe("332px");
  });

  it("width 0 é o limite de baixo: só o padding de 12", async () => {
    render(<Harness popup={{ width: 0 }} />);
    const { popup } = await openPopup();
    expect(popup.style.minWidth).toBe("12px");
  });

  it("width='anchor' usa a largura do gatilho e não fixa minWidth", async () => {
    render(<Harness popup={{ width: "anchor" }} />);
    const { popup } = await openPopup();
    expect(popup).toHaveClass("w-(--anchor-width)");
    expect(popup.style.minWidth).toBe("");
  });

  it("className de quem usa soma à base sem tirar o bg-menu", async () => {
    render(<Harness popup={{ className: "max-w-(--available-width)" }} />);
    const { popup } = await openPopup();
    expect(popup).toHaveClass("max-w-(--available-width)", "bg-menu");
  });

  it("a lista é uma coluna com 1px entre as opções", async () => {
    render(<Harness />);
    const { list } = await openPopup();
    expect(list).toHaveClass("flex", "flex-col", "gap-px");
  });

  it("Esc fecha o painel e o portal desmonta", async () => {
    render(<Harness />);
    const { user } = await openPopup();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });
});

describe("SelectItem", () => {
  it("é uma opção de 42px, raio 14, padding 0 14px 0 10px e gap 10", async () => {
    render(<Harness />);
    await openPopup();
    expect(screen.getByRole("option", { name: /Turno 2/ })).toHaveClass(
      "min-h-[42px]",
      "rounded-[14px]",
      "pr-3.5",
      "pl-2.5",
      "gap-2.5",
      "text-[14.5px]",
      "leading-[normal]",
      "group/option",
    );
  });

  it("className de quem usa vence a base: a opção do turno tem 46", async () => {
    render(
      <Harness>
        <SelectItem value="t1" className="min-h-[46px]">
          <BaseSelect.ItemText>Turno 1</BaseSelect.ItemText>
        </SelectItem>
      </Harness>,
    );
    await openPopup();
    const option = screen.getByRole("option", { name: "Turno 1" });
    expect(option).toHaveClass("min-h-[46px]");
    expect(option).not.toHaveClass("min-h-[42px]");
  });

  it("o Check de 16px fica reservado em todas as opções e só a marcada o mostra", async () => {
    render(<Harness />);
    await openPopup();
    const selected = screen.getByRole("option", { name: /Turno 1/ });
    const other = screen.getByRole("option", { name: /Turno 2/ });
    expect(selected).toHaveAttribute("data-selected");
    expect(selected).toHaveClass("data-[selected]:font-semibold");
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
    expect(other).not.toHaveAttribute("data-selected");
  });

  it("mostra o conteúdo passado depois do Check (nome e horário)", async () => {
    render(<Harness />);
    await openPopup();
    const option = screen.getByRole("option", { name: /Turno 2/ });
    expect(option).toHaveTextContent("Turno 2");
    expect(option).toHaveTextContent("14:00–22:00");
  });

  it("clicar escolhe o valor e fecha o painel", async () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const { user } = await openPopup();
    await user.click(screen.getByRole("option", { name: /Turno 2/ }));
    expect(onValueChange).toHaveBeenCalledWith("t2");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("opção desabilitada não escolhe nada e fica aria-disabled", async () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const { user } = await openPopup();
    const disabled = screen.getByRole("option", { name: "Turno 3" });
    expect(disabled).toHaveAttribute("aria-disabled", "true");
    await user.click(disabled);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("o teclado leva à opção e Enter a escolhe", async () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const { user } = await openPopup();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });
});

describe("SelectPopup — Motion", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o painel entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    render(<Harness />);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    const start = await first;
    expect(start.opacity).toBe("0");
    expect(scaleOf(start.transform ?? "")).toBe(0.96);
    await waitFor(() => {
      expect(element(POPUP).style.opacity).toBe("1");
      expect(element(POPUP).style.transform).toBe("none");
    });
  });

  it("com movimento reduzido o painel só faz fade (sem escala)", async () => {
    restoreMedia = stubReducedMotion(true);
    const user = userEvent.setup();
    render(<Harness />);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
  });
});
```

Cobertura: caminho feliz, erro (opção desabilitada), limite (`width` 0, `width` padrão e `"anchor"`), teclado, os dois ramos de movimento. Não há "permissão negada" (o componente não tem permissão; o análogo é a opção desabilitada). O `sideOffset` não é afirmado no jsdom (o posicionamento é do Floating UI e dá zero lá): o valor 8 fica no `Select` e o pixel das duas telas prova.

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/components/ui/select.parts.test.tsx` · Expected: FAIL (`SelectPopup` e `SelectItem` não são exportados: `Element type is invalid: expected a string … but got: undefined`).

- [ ] **Step 4: Implementar** — substitua `src/components/ui/select.tsx` inteiro por:

```tsx
"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { type CSSProperties, type ReactNode, useState } from "react";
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
// Distância do popup ao gatilho: com um gatilho de 44, o popup fica 52px abaixo do topo dele.
const DEFAULT_SIDE_OFFSET = 8;

/**
 * O painel do `Select`: portal, posicionador, popup e lista do Base UI, com o visual do menu
 * (`bg-menu`, `shadow-menu`, raio 22, padding 6) e a entrada e a saída do Motion (`popupMotion`: escala
 * e opacidade; com movimento reduzido, só o fade). Vive dentro de um `BaseSelect.Root`, e `open` é o
 * estado dele (escolhe a animação). `width` numérico é a largura do CONTEÚDO (o painel soma o padding
 * de 6+6 e a usa como largura mínima); `"anchor"` é a largura do gatilho. Quem monta o gatilho (a pílula
 * de filtro do `Select` ou o campo escuro do turno) usa esta parte e o `SelectItem` em vez de repetir
 * o painel.
 */
export function SelectPopup({
  open,
  children,
  sideOffset = DEFAULT_SIDE_OFFSET,
  width = DEFAULT_POPUP_MIN_WIDTH,
  align = "start",
  className,
}: {
  open: boolean;
  children: ReactNode;
  sideOffset?: number;
  width?: number | "anchor";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const popup = popupMotion(reduce);
  const style: CSSProperties | undefined =
    width === "anchor" ? undefined : { minWidth: width + POPUP_PADDING_X };

  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        side="bottom"
        align={align}
        alignItemWithTrigger={false}
        sideOffset={sideOffset}
        className="z-50"
      >
        <BaseSelect.Popup
          data-slot="select-popup"
          className={cn(
            "origin-[var(--transform-origin)] rounded-[22px] bg-menu p-1.5 shadow-menu outline-none select-none",
            width === "anchor" && "w-(--anchor-width)",
            className,
          )}
          style={style}
          render={(popupProps) => (
            <m.div
              {...(popupProps as HTMLMotionProps<"div">)}
              initial={popup.initial}
              animate={open ? popup.open : popup.closed}
            />
          )}
        >
          <BaseSelect.List className="flex max-h-[var(--available-height)] scroll-py-2 flex-col gap-px overflow-y-auto">
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

/**
 * Uma opção do painel: 42px, raio 14, hover e teclado em `accent`, o `Check` de 16px reservado em todas
 * (`opacity-0` nas não marcadas, nunca `hidden`, para o texto não pular) e a marcada em 600. `children`
 * é o que vem depois do `Check` (o `Select` passa o `BaseSelect.ItemText` com o rótulo; a opção do turno
 * passa o nome e o horário e uma `className` com `min-h-[46px]`).
 */
export function SelectItem({
  value,
  disabled,
  className,
  children,
}: {
  value: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <BaseSelect.Item
      value={value}
      disabled={disabled}
      className={cn(
        "group/option flex min-h-[42px] cursor-default items-center gap-2.5 rounded-[14px] pr-3.5 pl-2.5",
        "text-[14.5px] leading-[normal] font-normal text-foreground outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        "data-[selected]:font-semibold data-highlighted:bg-accent",
        className,
      )}
    >
      <BaseSelect.ItemIndicator
        keepMounted
        className="flex size-4 flex-none items-center justify-center opacity-0 group-data-[selected]/option:opacity-100"
      >
        <Check aria-hidden="true" className="size-4" strokeWidth={2.4} />
      </BaseSelect.ItemIndicator>
      {children}
    </BaseSelect.Item>
  );
}

/**
 * Escolha de um valor em popover, usada pelos filtros do histórico (PA-D3/T6). A semântica é de
 * `Select` (listbox com valor), não de menu de ações. Os valores finos vêm do protótipo de Passagens
 * (`medidas-fechamento.md` §2): pílula de 44px com a largura do conteúdo (teto de 320), popup 52px abaixo
 * do topo do gatilho (44 + 8) em `bg-menu`/`shadow-menu` com raio 22, opções de 42px com 1px entre
 * elas e o `Check` reservado. Entrada e saída do popup e o giro do chevron são do Motion (presets de
 * `src/lib/motion.ts`); nenhuma classe de transição de CSS corre atrás deles. O painel e as opções são
 * as partes `SelectPopup` e `SelectItem`, que o campo de turno também usa.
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
  const chevron = chevronMotion(open, reduce);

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
      <SelectPopup open={open} width={popupMinWidth}>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
          </SelectItem>
        ))}
      </SelectPopup>
    </BaseSelect.Root>
  );
}
```

Diferenças deliberadas em relação ao arquivo de hoje (todas sem efeito no que o `Select` desenha): `popup` e `popupWidth` saem do `Select` e passam ao `SelectPopup`; o `render` do popup deixa de ler `state.open` e lê o `open` da prop (é o mesmo estado, controlado pelo `Select`); o `Select` passa `width={popupMinWidth}` (o `undefined` cai no padrão de 220).

- [ ] **Step 5: Rodar e ver passar as partes** — Run: `bunx vitest run src/components/ui/select.parts.test.tsx` · Expected: PASS.

- [ ] **Step 6: Rodar a rede de segurança sem editar teste** — Run: `bunx vitest run src/components/ui/select.test.tsx` · Expected: PASS (os mesmos casos do Step 1: gatilho, 232/332, posição `bottom/start`, opções, Check reservado, Esc, Motion e chevron). Run: `bunx vitest run src/components/passagens/FilterPill.test.tsx` · Expected: PASS.

- [ ] **Step 7: Registro de UI** — com a ferramenta Edit em `.context/ui-registry.md`, na entrada `### Select`:

(a) No fim da linha `- **Como funciona:**`, depois de `` `PILL_EYEBROW_OPACITY` (0,7) é a opacidade do rótulo mono. ``, acrescente: ` O painel e a opção são partes exportadas: `SelectPopup` (`{ open, children, sideOffset = 8, width = 220 | "anchor", align = "start", className }`: portal, posicionador, popup e lista com `bg-menu`/`shadow-menu`, raio 22 e o `popupMotion`; `width` numérico é a do conteúdo e o painel soma 6+6, `"anchor"` usa a do gatilho) e `SelectItem` (`{ value, disabled, className, children }`: 42px, `Check` reservado, `className` vence a base; `children` é o que vem depois do `Check`). O `Select` é montado por elas; o campo de turno de Passagens as usa com o gatilho dele (Task 10).`

(b) No fim da linha `- **Histórico:**`, depois de `…e o gatilho deixa de ter largura mínima.`, acrescente: ` 2026-12-01 — passagem de turno refeita (Task 4): `SelectPopup` e `SelectItem` saem de dentro do `Select` e passam a ser exportados, sem mudar o que o `Select` desenha nem a API dele (`select.test.tsx` verde sem mudança de asserção); os pares de Passagens rodam de novo no passe de pixel.`

- [ ] **Step 8: Tipos e lint** — Run: `bun run check-types` · Expected: sem erro. Run: `bun run lint` · Expected: sem erro (o Biome pode pedir a ordem dos imports de `select.tsx`: rode `bunx biome check --write src/components/ui/select.tsx src/components/ui/select.parts.test.tsx` e confira que o diff é só de ordem ou quebra de linha).

- [ ] **Step 9: Guardas de uso do Motion e das cores** — Run: `bunx vitest run src/app/motionUsage.test.ts` · Expected: PASS. Run: `bunx vitest run src/app/rawColors.test.ts` · Expected: PASS (o arquivo só usa tokens e `m`/`popupMotion`, como antes).

- [ ] **Step 10: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-4.txt`:

```
refactor(ui): SelectPopup e SelectItem exportados do ui/select

O painel (portal, posicionador, popup, lista e o popupMotion) e a opção (42px,
Check reservado) saem de dentro do Select e viram partes exportadas, com
sideOffset, width (número do conteúdo ou "anchor"), align e className. O Select
é montado por elas e não muda o que desenha: select.test.tsx passa sem editar.
O campo de turno da passagem usa as partes na Task 10. Os pares de Passagens
rodam de novo no passe de pixel.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/select.tsx src/components/ui/select.parts.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-4.txt`

---

### Task 5: Fundação de tokens e variantes (`--danger*`, `--on-pastel-warning*`, sombras, `danger-soft`, selos `sm`/`xl`/`on-pastel`, `PRESS_SCALE_COUNTER`)

**Spec:** §4.1, §4.2 (Button, Badge), §4.5 · **Redator:** R2 · **Depende de:** nenhuma

**Files:**
- Modify: `src/app/globals.css` (tokens `--danger`, `--danger-hover`, `--danger-foreground` nos dois temas; `--on-pastel-warning-soft` e `--on-pastel-warning` fixos no `:root`; `--shadow-bar` e `--shadow-toast` no `@theme`; as cinco pontes `--color-*` no `@theme inline`)
- Modify: `src/components/ui/button.tsx` (variante `danger-soft`)
- Modify: `src/components/ui/badge.tsx` (tamanhos `sm` e `xl`; variante `on-pastel`)
- Modify: `src/lib/motion.ts` (`PRESS_SCALE_COUNTER`)
- Modify: `.context/ui-registry.md` (Histórico datado 2026-12-01 em `Button` e `Badge`)
- Test: `src/app/themeContrast.test.ts`, `src/app/themeTokens.test.ts`, `src/components/ui/button.variants.test.ts`, `src/components/ui/badge.test.tsx`, `src/lib/motion.test.ts`

**Interfaces:**
- Consumes: nada de tarefa anterior. Usa só o que existe hoje (`buttonVariants`, `badgeVariants`, os helpers `readToken`, `fixed`, `fillWith`, `fillIn`, `paint`, `classesOfVariant`, `SURFACE_PAIRS`, `OVERLAY_CASES` do `themeContrast.test.ts`).
- Produces (as tarefas 7, 11, 13, 15, 16, 17 e 18 usam):
  - utilitários Tailwind `bg-danger`, `hover:bg-danger-hover`, `text-danger-foreground`, `bg-on-pastel-warning-soft`, `text-on-pastel-warning`, `shadow-bar`, `shadow-toast`;
  - `buttonVariants({ variant: "danger-soft" })` e `<Button variant="danger-soft">`;
  - `badgeVariants({ size: "sm" | "xl", variant: "on-pastel" })` e `<Badge size="sm" | "xl" variant="on-pastel">`;
  - `export const PRESS_SCALE_COUNTER = 0.9;` em `src/lib/motion.ts`.

**Testes existentes que mudam** (`grep -rl "buttonVariants\|badgeVariants\|PRESS_SCALE\|THEMED_TOKENS" src test e2e` acha também `pressFeedback.test.tsx`, `PressButton.test.tsx`, `button.test.ts`, `button.test.tsx` e `e2e/inicio.spec.ts`, que só leem valores que não mudam e ficam como estão): `themeContrast.test.ts` (as tabelas `SPEC`, `SPEC_FIXED`, `NOT_FROM_HANDOFF`, as listas `THEMED_TOKENS`, `FIXED_TOKENS`, `SURFACE_PAIRS`, `OVERLAY_CASES` e o teste das sombras ganham as entradas novas), `button.variants.test.ts` (a lista `VARIANTS` ganha `danger-soft`, e por isso os laços "pílula e anel de foco", "borda transparente" e "não usa bg-muted" passam a cobri-la), `badge.test.tsx` (as listas `VARIANTS` do hover e do hex cru ganham `on-pastel`, o teste "text-xs, gap-1…" cobre `sm` e `xl`), `motion.test.ts` (importa o token novo). Nenhum desses perde asserção.

- [ ] **Step 1: Escrever os testes dos tokens**

No `themeContrast.test.ts`: as tabelas e listas (nove edições) e o bloco dos pares da D mais o do "Não confirmada" (uma edição).

**Edit 1 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
    frame: "#1c1b19",
  },
  ".dark": {
```

`new_string`:

```ts
    frame: "#1c1b19",
    danger: "#fbe3df",
    "danger-hover": "#f7d3cd",
    "danger-foreground": "#b80000",
  },
  ".dark": {
```

**Edit 2 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
    frame: "#0f0e0d",
  },
};
```

`new_string`:

```ts
    frame: "#0f0e0d",
    danger: "#3a1f1b",
    "danger-hover": "#4a2621",
    "danger-foreground": "#ff9393",
  },
};
```

**Edit 3 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
  "on-pastel-success-soft": "rgba(46, 125, 79, 0.22)",
};
```

`new_string`:

```ts
  "on-pastel-success-soft": "rgba(46, 125, 79, 0.22)",
  // Bloco "Não confirmada" do resumo (PD-E9): fixo, medido nos cinco pastéis.
  "on-pastel-warning-soft": "rgba(196, 120, 0, 0.24)",
  "on-pastel-warning": "#452b00",
};
```

**Edit 4 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
  "on-pastel-success": (value) =>
    `valor corrigido (${value}; o do handoff, #14402a, dá 4,41:1 no lilás)`,
};
```

`new_string`:

```ts
  "on-pastel-success": (value) =>
    `valor corrigido (${value}; o do handoff, #14402a, dá 4,41:1 no lilás)`,
  danger: (value) => `valor da spec §4.1 (${value}; 2026-12-01)`,
  "danger-hover": (value) => `valor da spec §4.1 (${value}; 2026-12-01)`,
  "danger-foreground": (value) =>
    `valor do --destructive do tema (${value}; spec §4.1, 2026-12-01)`,
  "on-pastel-warning-soft": (value) =>
    `valor novo (${value}; PD-E9, o README não desenha "Não confirmada")`,
  "on-pastel-warning": (value) =>
    `valor novo (${value}; PD-E9, medido nos cinco pastéis)`,
};
```

**Edit 5 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
const THEMED_TOKENS = ["seg", "thumb", "thumb-foreground", "frame", "menu"];
```

`new_string`:

```ts
const THEMED_TOKENS = [
  "seg",
  "thumb",
  "thumb-foreground",
  "frame",
  "menu",
  "danger",
  "danger-hover",
  "danger-foreground",
];
```

**Edit 6 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
  "on-pastel-success",
  "on-pastel-success-soft",
];
/** Novos tokens que mudam com o tema
```

`new_string`:

```ts
  "on-pastel-success",
  "on-pastel-success-soft",
  "on-pastel-warning",
  "on-pastel-warning-soft",
];
/** Novos tokens que mudam com o tema
```

**Edit 7 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
    expect(theme).toMatch(/--shadow-sheet:\s*0 -20px 60px/);
  });
```

`new_string`:

```ts
    expect(theme).toMatch(/--shadow-sheet:\s*0 -20px 60px/);
    expect(theme).toMatch(
      /--shadow-bar:\s*0 16px 40px rgba\(0, 0, 0, 0?\.3\), 0 0 0 1px var\(--border\)\s*;/,
    );
    expect(theme).toMatch(
      /--shadow-toast:\s*0 16px 40px rgba\(0, 0, 0, 0?\.35\)\s*;/,
    );
  });
```

**Edit 8 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
  ["destructive", "card"],
  ["destructive", "popover"],
];
```

`new_string`:

```ts
  ["destructive", "card"],
  ["destructive", "popover"],
  // Ação perigosa suave e toast de erro (handoff #3, T9): a tinta sobre o fundo `danger`, em
  // repouso e no hover (7,08 e 6,19 no escuro; 5,65 e 4,99 no claro).
  ["danger-foreground", "danger"],
  ["danger-foreground", "danger-hover"],
];
```

**Edit 9 de 9 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
  ...SECTOR_TOKENS.map((base): [string, string, string] => [
    "on-pastel-success",
    "on-pastel-success-soft",
    base,
  ]),
];
```

`new_string`:

```ts
  ...SECTOR_TOKENS.map((base): [string, string, string] => [
    "on-pastel-success",
    "on-pastel-success-soft",
    base,
  ]),
  // Bloco "Não confirmada" do resumo (PD-E9), sobre a cor de cada setor.
  ...SECTOR_TOKENS.map((base): [string, string, string] => [
    "on-pastel-warning",
    "on-pastel-warning-soft",
    base,
  ]),
];
```

**Edit 1 de 1 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
// ---------------------------------------------------------------- contraste: cards pastel (iguais nos dois temas)
```

`new_string`:

```ts
// ---------------------------------------------------------------- pares da D que já moram em SURFACE_PAIRS
describe("pares da spec §4.1 que as peças da passagem refeita usam", () => {
  // O guarda das superfícies (acima) mede cada um nos dois temas; este teste só impede que um deles
  // saia da lista sem ninguém ver: toast de sucesso, selo "Era X" (o `info` é opaco, não há o que
  // compor), status curto da barra e ajudas, unidade e observação salva.
  it.each([
    ["primary-foreground", "primary"],
    ["info-foreground", "info"],
    ["muted-foreground", "menu"],
    ["muted-foreground", "card"],
    ["muted-foreground", "accent"],
    ["danger-foreground", "danger"],
    ["danger-foreground", "danger-hover"],
  ] as const)("%s sobre %s está em SURFACE_PAIRS", (fg, bg) => {
    expect(SURFACE_PAIRS).toContainEqual([fg, bg]);
  });
});

// ---------------------------------------------------------------- bloco "Não confirmada": por que o par é fixo
describe("bloco 'Não confirmada' (PD-E9): o par fixo", () => {
  it("o --warning-foreground do tema reprovaria no bloco, nos dois temas e nos cinco pastéis: por isso o par fixo", () => {
    for (const [theme, selector] of THEMES) {
      const ink = solid(
        readToken(css, selector, "warning-foreground"),
        "warning-foreground",
      );
      for (const base of SECTOR_TOKENS) {
        const block = over(
          fixed("on-pastel-warning-soft"),
          solid(fixed(base), base),
        );
        expect(contrast(ink, block), `${theme} sobre ${base}`).toBeLessThan(
          TEXT_MIN,
        );
      }
    }
  });

  it("a tinta fixa passa nos cinco pastéis com folga (menor razão ≥ 5:1)", () => {
    const ink = solid(fixed("on-pastel-warning"), "on-pastel-warning");
    const ratios = SECTOR_TOKENS.map((base) =>
      contrast(
        ink,
        over(fixed("on-pastel-warning-soft"), solid(fixed(base), base)),
      ),
    );
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(5);
  });
});

// ---------------------------------------------------------------- contraste: cards pastel (iguais nos dois temas)
```

No `themeTokens.test.ts`, o utilitário novo tem de gerar CSS (uma edição):

**Edit 1 de 1 em `src/app/themeTokens.test.ts`**

`old_string`:

```ts
  it("ignora comentários e texto que não é classe", () => {
```

`new_string`:

```ts
  it("aceita os tokens novos da passagem refeita: danger, aviso fixo e as sombras da barra e do toast", () => {
    expect(
      deadColorClasses(
        `<i className="bg-danger hover:bg-danger-hover text-danger-foreground bg-on-pastel-warning-soft text-on-pastel-warning shadow-bar shadow-toast" />`,
        generatesCss,
      ),
    ).toEqual([]);
  });

  it("ignora comentários e texto que não é classe", () => {
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts` · Expected: FAIL, com mensagens como `--danger existe em :root e em .dark`, `--on-pastel-warning ausente em :root`, `a ponte --color-danger existe no @theme inline`, `o @theme tem as sombras e o véu do visual novo` e, no `themeTokens`, `aceita os tokens novos da passagem refeita` (a lista devolve `bg-danger`, `shadow-bar` etc. como classes que não geram CSS). Os testes de contraste dos pastéis falham pelo mesmo motivo (`--on-pastel-warning ausente em :root`).

- [ ] **Step 3: Implementar os tokens no `globals.css`**

**Edit 1 de 5 em `src/app/globals.css`**

`old_string`:

```css
  --shadow-sheet: 0 -20px 60px rgba(0, 0, 0, 0.35);
```

`new_string`:

```css
  --shadow-sheet: 0 -20px 60px rgba(0, 0, 0, 0.35);
  --shadow-bar: 0 16px 40px rgba(0, 0, 0, 0.3), 0 0 0 1px var(--border);
  --shadow-toast: 0 16px 40px rgba(0, 0, 0, 0.35);
```

**Edit 2 de 5 em `src/app/globals.css`**

`old_string`:

```css
  --color-on-pastel-success-soft: var(--on-pastel-success-soft);
```

`new_string`:

```css
  --color-on-pastel-success-soft: var(--on-pastel-success-soft);
  --color-on-pastel-warning: var(--on-pastel-warning);
  --color-on-pastel-warning-soft: var(--on-pastel-warning-soft);
  --color-danger: var(--danger);
  --color-danger-hover: var(--danger-hover);
  --color-danger-foreground: var(--danger-foreground);
```

**Edit 3 de 5 em `src/app/globals.css`**

`old_string`:

```css
  --info-foreground: #1d4a72;
  --radius: 0.625rem;
```

`new_string`:

```css
  --info-foreground: #1d4a72;
  /*
   * Ação perigosa suave (handoff #3, T9): o excluir da observação, o "Tentar de novo" e o toast de
   * erro. A tinta tem o valor do `--destructive` do tema; o par é medido em repouso e no hover.
   */
  --danger: #fbe3df;
  --danger-hover: #f7d3cd;
  --danger-foreground: #b80000;
  --radius: 0.625rem;
```

**Edit 4 de 5 em `src/app/globals.css`**

`old_string`:

```css
  --info-foreground: #74b1e7;
  --sidebar: #1c1b19;
```

`new_string`:

```css
  --info-foreground: #74b1e7;
  --danger: #3a1f1b;
  --danger-hover: #4a2621;
  --danger-foreground: #ff9393;
  --sidebar: #1c1b19;
```

**Edit 5 de 5 em `src/app/globals.css`**

`old_string`:

```css
  --on-pastel-success-soft: rgba(46, 125, 79, 0.22);
  --on-pastel-success: #123b27;
}
```

`new_string`:

```css
  --on-pastel-success-soft: rgba(46, 125, 79, 0.22);
  --on-pastel-success: #123b27;
  /*
   * Bloco "Não confirmada" do resumo (PD-E9): âmbar translúcido por cima da cor do setor e a tinta
   * marrom-escura, fixos nos dois temas e medidos nos cinco pastéis (o `--warning` muda com o tema
   * e não serve sobre o pastel).
   */
  --on-pastel-warning-soft: rgba(196, 120, 0, 0.24);
  --on-pastel-warning: #452b00;
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/app/rawColors.test.ts` · Expected: PASS. Conferir no relatório que a tinta `--danger-foreground` mede 7,08 (escuro, repouso), 6,19 (escuro, hover), 5,65 (claro, repouso) e 4,99 (claro, hover), e que `--on-pastel-warning` mede de 5,2 a 6,5 nos cinco pastéis (`VITEST_PRINT_THEME_CONTRAST=1 bunx vitest run src/app/themeContrast.test.ts` imprime a matriz).

- [ ] **Step 5: Escrever os testes do `danger-soft`**

No `button.variants.test.ts` (duas edições: a lista `VARIANTS` e três testes de comportamento). Os laços "pílula e anel de foco", "borda transparente só onde não há borda" e "não usa bg-muted" passam a cobrir a variante só por ela estar na lista.

**Edit 1 de 2 em `src/components/ui/button.variants.test.ts`**

`old_string`:

```ts
  "surface",
  "on-pastel",
  "on-pastel-secondary",
] as const;
```

`new_string`:

```ts
  "surface",
  "on-pastel",
  "on-pastel-secondary",
  "danger-soft",
] as const;
```

**Edit 2 de 2 em `src/components/ui/button.variants.test.ts`**

`old_string`:

```ts
  it("nenhuma variante usa hex cru nem cor crua do Tailwind", () => {
    for (const variant of VARIANTS) {
```

`new_string`:

```ts
  it("danger-soft usa só os tokens danger (fundo, hover e tinta), com a borda transparente das outras variantes", () => {
    const classes = classesOf({ variant: "danger-soft" });
    expect(classes).toEqual(
      expect.arrayContaining([
        "bg-danger",
        "hover:bg-danger-hover",
        "text-danger-foreground",
        "border-transparent",
      ]),
    );
  });

  it("danger-soft nunca usa bg-destructive/N: o fundo translúcido do destructive fica abaixo do AA no hover (T9)", () => {
    expect(
      classesOf({ variant: "danger-soft" }).filter((name) =>
        /(?:^|:)bg-destructive(?:[/]|$)/.test(name),
      ),
    ).toEqual([]);
  });

  it("danger-soft dentro do cn com o size pill: continua pílula, sem dois fundos", () => {
    const classes = cn(
      buttonVariants({ variant: "danger-soft", size: "pill" }),
      "h-10",
    ).split(/\s+/);
    expect(classes).toContain("rounded-full");
    expect(classes).toContain("h-10");
    expect(classes).not.toContain("h-12");
    expect(classes.filter((name) => /^bg-/.test(name))).toEqual([
      "bg-clip-padding",
      "bg-danger",
    ]);
  });

  it("nenhuma variante usa hex cru nem cor crua do Tailwind", () => {
    for (const variant of VARIANTS) {
```

No `themeContrast.test.ts`, o guarda que lê as classes da variante e mede a tinta sobre o fundo, em repouso e no hover, nos dois temas (uma edição):

**Edit 1 de 1 em `src/app/themeContrast.test.ts`**

`old_string`:

```ts
// ---------------------------------------------------------------- pares da D que já moram em SURFACE_PAIRS
```

`new_string`:

```ts
// ---------------------------------------------------------------- contraste: botão danger-soft
/**
 * `danger-soft` (handoff #3, T9): fundo `--danger` opaco, hover `--danger-hover` e tinta
 * `--danger-foreground`, lidos das classes da variante (nenhum token escrito à mão aqui). Serve ao
 * excluir da observação e ao "Tentar de novo"; o fundo é opaco, então não há o que compor.
 */
const DANGER_SOFT = classesOfVariant(
  buttonVariants({ variant: "danger-soft" }),
);

describe("botão danger-soft — o guarda mede o que a variante desenha", () => {
  it("repouso em bg-danger, hover em bg-danger-hover e tinta text-danger-foreground, sem alfa", () => {
    expect(fillWith(DANGER_SOFT, "")).toEqual({ token: "danger", alpha: 1 });
    expect(fillWith(DANGER_SOFT, "hover:")).toEqual({
      token: "danger-hover",
      alpha: 1,
    });
    expect(fillWith(DANGER_SOFT, "", "text")).toEqual({
      token: "danger-foreground",
      alpha: 1,
    });
  });

  it("não redefine fundo nem tinta para o tema escuro (os tokens já mudam com o tema)", () => {
    expect(
      DANGER_SOFT.filter((name) => /^dark:(?:hover:)?(?:bg|text)-/.test(name)),
    ).toEqual([]);
  });
});

for (const [theme, selector] of THEMES) {
  describe(`contraste do botão danger-soft — tema ${theme}`, () => {
    it.each([
      ["repouso", ""],
      ["hover", "hover:"],
    ] as const)("a tinta sobre o fundo do botão em %s (≥4,5:1)", (_state, prefix) => {
      const fill = fillIn(DANGER_SOFT, selector, prefix);
      const ink = fillIn(DANGER_SOFT, selector, "", "text");
      if (!fill || !ink) throw new Error("danger-soft sem fundo ou sem tinta");
      const card = solid(readToken(css, selector, "card"), "card");
      const ratio = contrast(
        solid(readToken(css, selector, ink.token), ink.token),
        paint(fill, selector, card),
      );
      expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
    });
  });
}

// ---------------------------------------------------------------- pares da D que já moram em SURFACE_PAIRS
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/ui/button.variants.test.ts src/app/themeContrast.test.ts` · Expected: FAIL em `danger-soft usa só os tokens danger…`, `danger-soft dentro do cn com o size pill…`, `o outline não leva border-transparent; as outras variantes levam` (a variante ainda não existe: o `cva` ignora o nome e não devolve `border-transparent`), em `botão danger-soft — o guarda mede o que a variante desenha` (`fillWith` devolve `null`) e em `contraste do botão danger-soft — tema claro/escuro` (`danger-soft sem fundo ou sem tinta`).

- [ ] **Step 7: Implementar a variante no `button.tsx`**

**Edit 1 de 1 em `src/components/ui/button.tsx`**

`old_string`:

```tsx
        link: "border-transparent text-primary underline-offset-4 hover:underline",
```

`new_string`:

```tsx
        // Ação perigosa suave (handoff #3, T9): o excluir da observação e o "Tentar de novo".
        // Fundo e tinta são tokens próprios (`--danger*`), medidos nos dois temas e no hover em
        // `themeContrast.test.ts`; nunca `bg-destructive/10`, que fica abaixo do AA.
        "danger-soft":
          "border-transparent bg-danger text-danger-foreground hover:bg-danger-hover",
        link: "border-transparent text-primary underline-offset-4 hover:underline",
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/app/themeContrast.test.ts` · Expected: PASS.

- [ ] **Step 9: Escrever os testes do `Badge`**

No `badge.test.tsx` (seis edições: tamanhos `sm` e `xl`, a escala, a ordem do `leading`, a variante `on-pastel` e as listas que já existem). Os asserts negativos usam um laço com `expect(el, name).not.toHaveClass(name)`: o `.not.toHaveClass(a, b)` do jest-dom só reprova se o elemento tiver **todas** as classes.

**Edit 1 de 6 em `src/components/ui/badge.test.tsx`**

`old_string`:

```tsx
  it("text-xs, gap-1 e o ícone de 12px saíram da base: moram em default e md, e o lg não depende da ordem do cn", () => {
```

`new_string`:

```tsx
  it("size=sm tem 22px, padding de 9px, 11,5px/600, gap de 5px e ícone de 11px (o selo 'Era X')", () => {
    render(<Badge size="sm">Era 18</Badge>);
    const el = badge("Era 18");
    expect(el).toHaveClass(
      "h-[22px]",
      "px-[9px]",
      "gap-[5px]",
      "text-[11.5px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[11px]!",
    );
    for (const name of ["h-5", "h-6", "text-xs", "gap-1", "px-2"]) {
      expect(el, name).not.toHaveClass(name);
    }
  });

  it("size=xl tem 28px, padding de 12px, 13px/600, gap de 6px e ícone de 14px (o selo 'Corrigida')", () => {
    render(<Badge size="xl">Corrigida</Badge>);
    const el = badge("Corrigida");
    expect(el).toHaveClass(
      "h-7",
      "px-3",
      "gap-1.5",
      "text-[13px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[14px]!",
    );
    for (const name of ["h-5", "h-6", "h-[26px]", "text-xs", "gap-1"]) {
      expect(el, name).not.toHaveClass(name);
    }
  });

  it.each([
    ["default", "h-5"],
    ["sm", "h-[22px]"],
    ["md", "h-6"],
    ["lg", "h-[26px]"],
    ["xl", "h-7"],
  ] as const)("a escala 20 · 22 · 24 · 26 · 28: size=%s tem uma altura só (%s), mesmo sem twMerge", (size, height) => {
    expect(
      badgeVariants({ size })
        .split(/\s+/)
        .filter((name) => /^h-/.test(name)),
    ).toEqual([height]);
    expect(
      badgeVariants({ size })
        .split(/\s+/)
        .filter((name) => /^font-(?:medium|semibold)$/.test(name)),
    ).toEqual([size === "default" ? "font-medium" : "font-semibold"]);
  });

  it("no sm o leading-[normal] vem depois do text-[11.5px]; no xl, depois do text-[13px]", () => {
    const order = (size: "sm" | "xl", text: string) => {
      const names = badgeVariants({ size }).split(/\s+/);
      return names.indexOf("leading-[normal]") > names.indexOf(text);
    };
    expect(order("sm", "text-[11.5px]")).toBe(true);
    expect(order("xl", "text-[13px]")).toBe(true);
  });

  it("className de quem usa troca a altura do sm sem somar duas", () => {
    render(
      <Badge size="sm" className="h-6">
        Era 18
      </Badge>,
    );
    const el = badge("Era 18");
    expect(el).toHaveClass("h-6");
    expect(el).not.toHaveClass("h-[22px]");
  });

  it("text-xs, gap-1 e o ícone de 12px saíram da base: moram em default e md, e o lg não depende da ordem do cn", () => {
```

**Edit 2 de 6 em `src/components/ui/badge.test.tsx`**

`old_string`:

```tsx
    expect(base).not.toContain("[&>svg]:size-3!");
    for (const size of ["default", "md"] as const) {
```

`new_string`:

```tsx
    expect(base).not.toContain("[&>svg]:size-3!");
    for (const size of ["sm", "xl"] as const) {
      const names = badgeVariants({ size }).split(/\s+/);
      expect(names).not.toContain("text-xs");
      expect(names).not.toContain("gap-1");
      expect(names).not.toContain("[&>svg]:size-3!");
    }
    for (const size of ["default", "md"] as const) {
```

**Edit 3 de 6 em `src/components/ui/badge.test.tsx`**

`old_string`:

```tsx
    ["neutral", "bg-accent", "text-foreground"],
  ] as const)("variant=%s usa %s e %s", (variant, background, foreground) => {
```

`new_string`:

```tsx
    ["neutral", "bg-accent", "text-foreground"],
    ["on-pastel", "bg-on-pastel-secondary", "text-on-pastel"],
  ] as const)("variant=%s usa %s e %s", (variant, background, foreground) => {
```

**Edit 4 de 6 em `src/components/ui/badge.test.tsx`**

`old_string`:

```tsx
  it("className de quem usa ainda vence a variante (o StaleBadge depende disso)", () => {
```

`new_string`:

```tsx
  it("variant=on-pastel é a tinta fixa sobre o fundo translúcido do cartão pastel: nenhum dark: de fundo ou de tinta, igual nos dois temas", () => {
    const names = badgeVariants({ variant: "on-pastel" }).split(/\s+/);
    expect(names).toEqual(
      expect.arrayContaining(["bg-on-pastel-secondary", "text-on-pastel"]),
    );
    expect(names).not.toContain("bg-primary");
    expect(
      names.filter((name) => /^dark:(?:hover:)?(?:bg|text)-/.test(name)),
    ).toEqual([]);
  });

  it("className de quem usa ainda vence a variante (o StaleBadge depende disso)", () => {
```

**Edit 5 de 6 em `src/components/ui/badge.test.tsx`**

`old_string`:

```tsx
    for (const variant of ["warning", "info", "success", "neutral"] as const) {
```

`new_string`:

```tsx
    for (const variant of [
      "warning",
      "info",
      "success",
      "neutral",
      "on-pastel",
    ] as const) {
```

**Edit 6 de 6 em `src/components/ui/badge.test.tsx`**

`old_string`:

```tsx
    "success",
    "neutral",
  ] as const;

  it("outline num link: hover bg-accent", () => {
```

`new_string`:

```tsx
    "success",
    "neutral",
    "on-pastel",
  ] as const;

  it("outline num link: hover bg-accent", () => {
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run src/components/ui/badge.test.tsx` · Expected: FAIL em `size=sm tem 22px…`, `size=xl tem 28px…`, `a escala 20 · 22 · 24 · 26 · 28: size=sm/xl…`, `no sm o leading-[normal] vem depois…` e `variant=on-pastel…` (as classes novas não existem).

- [ ] **Step 11: Implementar os tamanhos e a variante no `badge.tsx`**

**Edit 1 de 2 em `src/components/ui/badge.tsx`**

`old_string`:

```tsx
        neutral: "bg-accent text-foreground",
      },
```

`new_string`:

```tsx
        neutral: "bg-accent text-foreground",
        // Sobre o cartão na cor do setor (o selo "Corrigida"): tinta fixa e fundo translúcido,
        // iguais nos dois temas; o par é medido em `themeContrast.test.ts` (on-pastel sobre
        // on-pastel-secondary nos pastéis).
        "on-pastel": "bg-on-pastel-secondary text-on-pastel",
      },
```

**Edit 2 de 2 em `src/components/ui/badge.tsx`**

`old_string`:

```tsx
        lg: "h-[26px] gap-1.5 border-0 px-[11px] text-[12.5px] leading-[normal] font-semibold [&>svg]:size-[13px]!",
      },
```

`new_string`:

```tsx
        lg: "h-[26px] gap-1.5 border-0 px-[11px] text-[12.5px] leading-[normal] font-semibold [&>svg]:size-[13px]!",
        // Selo "Era X" da correção (handoff #3, PD-E11): 22px, padding 0 9px, gap 5, Geist 11,5/600
        // e ícone de 11px. Sem a borda da base e com o `leading-[normal]` depois do `text-*`.
        sm: "h-[22px] gap-[5px] border-0 px-[9px] text-[11.5px] leading-[normal] font-semibold [&>svg]:size-[11px]!",
        // Selo "Corrigida" do cartão do setor: 28px, padding 0 12px, gap 6, Geist 13/600 e ícone de 14px.
        xl: "h-7 gap-1.5 border-0 px-3 text-[13px] leading-[normal] font-semibold [&>svg]:size-[14px]!",
      },
```

- [ ] **Step 12: Rodar e ver passar** — Run: `bunx vitest run src/components/ui/badge.test.tsx src/app/themeContrast.test.ts` · Expected: PASS (o par `on-pastel` sobre `on-pastel-secondary` nos pastéis já está em `OVERLAY_CASES`).

- [ ] **Step 13: Escrever o teste do `PRESS_SCALE_COUNTER`**

**Edit 1 de 2 em `src/lib/motion.test.ts`**

`old_string`:

```ts
  PRESS_SCALE,
  PRESS_SCALE_ICON,
  pendingTransition,
```

`new_string`:

```ts
  PRESS_SCALE,
  PRESS_SCALE_COUNTER,
  PRESS_SCALE_ICON,
  pendingTransition,
```

**Edit 2 de 2 em `src/lib/motion.test.ts`**

`old_string`:

```ts
  it("a transição padrão e a troca de cor são tweens dos tokens", () => {
```

`new_string`:

```ts
  it("o aperto dos botões − e + do contador é o mais fundo (0,9): o alvo é só o número, e o retorno tem que se ver", () => {
    expect(PRESS_SCALE_COUNTER).toBe(0.9);
    expect(PRESS_SCALE_COUNTER).toBeLessThan(PRESS_SCALE_ICON);
    expect(PRESS_SCALE_COUNTER).toBeLessThan(PRESS_SCALE);
    // O PressButton só aceita (0, 1]: um valor fora disso cairia no PRESS_SCALE sem aviso.
    expect(PRESS_SCALE_COUNTER).toBeGreaterThan(0);
    expect(PRESS_SCALE_COUNTER).toBeLessThanOrEqual(1);
  });

  it("a transição padrão e a troca de cor são tweens dos tokens", () => {
```

- [ ] **Step 14: Rodar e ver falhar** — Run: `bunx vitest run src/lib/motion.test.ts` · Expected: FAIL em `o aperto dos botões − e + do contador é o mais fundo (0,9)…` (`expected undefined to be 0.9`).

- [ ] **Step 15: Implementar o token em `lib/motion.ts`**

**Edit 1 de 1 em `src/lib/motion.ts`**

`old_string`:

```ts
export const PRESS_SCALE_ICON = 0.94;
```

`new_string`:

```ts
export const PRESS_SCALE_ICON = 0.94;

/**
 * O aperto dos botões − e + do contador de quantidade (handoff #3, README "Estado"): o alvo é só o
 * número, então o retorno tem que se ver; o mais fundo dos três. O `PressButton` aceita só (0, 1].
 */
export const PRESS_SCALE_COUNTER = 0.9;
```

- [ ] **Step 16: Rodar e ver passar** — Run: `bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts` · Expected: PASS (o `motionUsage` segue verde: o número mora só em `lib/motion.ts`).

- [ ] **Step 17: Registrar no `ui-registry.md`** (no mesmo commit). Rode no PowerShell (o texto tem acento: não use o Bash para isto):

```powershell
node scripts/visual/registry.mjs Button historico '2026-12-01 — Passagem de turno refeita (Task 5): variante `danger-soft` (`border-transparent bg-danger text-danger-foreground`, hover `hover:bg-danger-hover`), para o excluir da observação e o Tentar de novo; nunca `bg-destructive/10`, que fica abaixo do AA no hover (T9). Os tokens `--danger`, `--danger-hover` e `--danger-foreground` nascem em `globals.css` (valores nos dois temas, ponte `--color-danger*`); o `themeContrast.test.ts` mede a tinta sobre o fundo em repouso e no hover, lendo as classes desta variante.'
node scripts/visual/registry.mjs Badge historico '2026-12-01 — Passagem de turno refeita (Task 5, PD-E11): `size` sm (22px, `px-[9px]`, `gap-[5px]`, 11,5px/600, ícone de 11px: o selo Era X) e xl (28px, `px-3`, `gap-1.5`, 13px/600, ícone de 14px: o selo Corrigida), os dois com `border-0` e `leading-[normal]` depois do `text-*`; a escala fica default 20 · sm 22 · md 24 · lg 26 · xl 28. Variante `on-pastel` (`bg-on-pastel-secondary text-on-pastel`, igual nos dois temas, sobre o cartão na cor do setor); o par é medido nos pastéis pelo `themeContrast.test.ts`.'
```

Expected: duas linhas `ok: Button (historico)` e `ok: Badge (historico)`. O `ui-tokens.md` (tokens, escalas do `Badge`) e o `library-docs.md §23` (`PRESS_SCALE_COUNTER`) ficam para a tarefa de documentos do controlador (C7, spec §11).

- [ ] **Step 18: Portão da tarefa** — Run: `bun run check-types` · `bun run lint` · `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/app/rawColors.test.ts src/app/motionUsage.test.ts src/app/mutedBackground.test.ts src/app/chartPalette.test.ts src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/components/ui/badge.test.tsx src/lib/motion.test.ts test/uiRegistryDoc.test.ts` · Expected: tudo verde, 0 erros. Mexeu em `Button` e `Badge` (peças já verificadas no pixel): registrar para o controlador rerodar os pares de Passagens e do Início no passe de pixel (a tarefa não roda pares).

- [ ] **Step 19: Commit** — gravar a mensagem com a ferramenta Write em `.git/sdd/visual-passagem-de-turno/msg-task-5.txt`:

```text
feat(ui): tokens da passagem refeita, danger-soft, selos sm/xl e PRESS_SCALE_COUNTER

Tokens --danger, --danger-hover e --danger-foreground (os dois temas), --on-pastel-warning
e --on-pastel-warning-soft (fixos) e as sombras --shadow-bar e --shadow-toast, com as pontes
--color-* e os pares no guarda de contraste. Button ganha a variante danger-soft; Badge, os
tamanhos sm (22) e xl (28) e a variante on-pastel; lib/motion, o PRESS_SCALE_COUNTER (0,9).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/app/globals.css src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/ui/button.tsx src/components/ui/button.variants.test.ts src/components/ui/badge.tsx src/components/ui/badge.test.tsx src/lib/motion.ts src/lib/motion.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-5.txt`

---

### Task 6: Variantes de campo, avatar de 64, vazio por tom e tile com raio (`Input`/`Textarea surface`, `UserAvatar` 64, `EmptyCard tone`, `DashedTile radius`)

**Spec:** §4.2 (Input e Textarea, UserAvatar, EmptyCard, DashedTile) · **Redator:** R2 · **Depende de:** Task 5

**Files:**
- Create: `src/components/ui/surface-field.ts` (o tipo `SurfaceFieldTone` e as classes dos três tons, compartilhados por `Input` e `Textarea`)
- Create: `src/components/ui/textarea.test.tsx`
- Modify: `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx` (props `variant` e `tone`; o padrão não muda)
- Modify: `src/components/app-shell/UserAvatar.tsx` (tamanho 64)
- Modify: `src/components/app-shell/EmptyCard.tsx` (`tone`, `color`, avatar 64, `EMPTY_CARD_ACTION_ON_PASTEL_CLASS`)
- Modify: `src/components/app-shell/DashedTile.tsx` (`radius`)
- Modify: `.context/ui-registry.md` (`Input`, `Textarea`, `UserAvatar`, `EmptyCard`, `DashedTile`)
- Test: `src/components/ui/input.test.tsx`, `src/components/ui/textarea.test.tsx` (novo), `src/components/app-shell/UserAvatar.test.tsx`, `src/components/app-shell/DashedTile.test.tsx`, `src/components/app-shell/EmptyCard.test.tsx`

**Interfaces:**
- Consumes: os tokens `bg-on-pastel-soft`, `text-on-pastel`, `text-on-highlight-muted`, `text-on-pastel-muted`, `bg-on-pastel`, `text-on-pastel-ink` (já existem) e `SectorColor`/`SECTOR_COLOR_BG` de `@/features/sectors/colors`. Da Task 5 nada é importado no código; ela vem antes só porque as duas mexem em `Button`/`Badge`/tokens que o passe de pixel mede juntos.
- Produces (tarefas 11 a 18 usam):
  - `Input` e `Textarea`: `variant?: "default" | "surface"` e `tone?: "accent" | "card" | "on-pastel"` (`tone` só com `variant="surface"`, erro de tipo sem ele; padrão `accent`); `export type SurfaceFieldTone` em `src/components/ui/surface-field.ts`;
  - `UserAvatarSize` passa a `34 | 36 | 40 | 44 | 52 | 64 | 84`;
  - `EmptyCard`: `tone?: "card" | "sector"`, `color?: SectorColor` (obrigatória com `sector` e recusada com `card`, por tipo), `avatarSize` aceita 64; `export const EMPTY_CARD_ACTION_ON_PASTEL_CLASS` (o botão do vazio no cartão do setor);
  - `DashedTile`: `radius?: number | "full"` (padrão o 15 de hoje).

**Testes existentes que mudam** (`grep -rlE "EmptyCard|DashedTile|UserAvatar" src test e2e` acha só `EmptyCard.test.tsx`, `DashedTile.test.tsx`, `UserAvatar.test.tsx` e `AvatarStack.test.tsx`, este último sem mudança; o `grep -rl "ui/input\|ui/textarea" src test e2e` acha os testes dos formulários, que usam o padrão e não mudam): `input.test.tsx` (importa `userEvent` e ganha o `describe` do `surface` e um teste de que o padrão não mudou), `EmptyCard.test.tsx` (o import passa a incluir a constante nova e `SECTOR_COLORS`/`SECTOR_COLOR_BG`; os testes de hoje ficam como estão e provam que o tom `card` não mudou), `UserAvatar.test.tsx` (a tabela de tamanhos ganha a linha do 64), `DashedTile.test.tsx` (só acrescenta). Nenhum perde asserção. Nenhum E2E nem outro teste usa `data-slot="input"` ou `"textarea"`.

- [ ] **Step 1: Escrever o teste do `UserAvatar` 64**

**Edit 1 de 2 em `src/components/app-shell/UserAvatar.test.tsx`**

`old_string`:

```tsx
    [52, "size-[52px]", "p-[3px]", "rounded-[17px]", "rounded-[14px]", 46],
    [84, "size-[84px]", "p-1", "rounded-[26px]", "rounded-[22px]", 76],
```

`new_string`:

```tsx
    [52, "size-[52px]", "p-[3px]", "rounded-[17px]", "rounded-[14px]", 46],
    [64, "size-[64px]", "p-[3px]", "rounded-[21px]", "rounded-[18px]", 58],
    [84, "size-[84px]", "p-1", "rounded-[26px]", "rounded-[22px]", 76],
```

**Edit 2 de 2 em `src/components/app-shell/UserAvatar.test.tsx`**

`old_string`:

```tsx
describe("UserAvatar — imagem decorativa", () => {
```

`new_string`:

```tsx
describe("UserAvatar — 64px (o vazio 'sem itens', handoff #3)", () => {
  it("a moldura de 64 tem 3px de padding e a imagem 58px: 64 = 3 + 58 + 3", () => {
    const { container } = render(<UserAvatar src={SRC} size={64} tilt={-5} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass("size-[64px]", "p-[3px]", "bg-frame");
    expect(frame.style.transform).toBe("rotate(-5deg)");
    expect(Number(img.getAttribute("width")) + 2 * 3).toBe(64);
  });

  it("com frame=on-pastel usa a tinta fixa (o vazio na cor do setor)", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={64} frame="on-pastel" />,
    );
    expect(parts(container).frame).toHaveClass("bg-on-pastel");
  });
});

describe("UserAvatar — imagem decorativa", () => {
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/app-shell/UserAvatar.test.tsx` · Expected: FAIL com `TypeError: Cannot read properties of undefined (reading 'frame')` (3 testes: a linha `size=64` da tabela e os dois do `describe` novo).

- [ ] **Step 3: Implementar o tamanho 64**

**Edit 1 de 3 em `src/components/app-shell/UserAvatar.tsx`**

`old_string`:

```tsx
export type UserAvatarSize = 34 | 36 | 40 | 44 | 52 | 84;
```

`new_string`:

```tsx
export type UserAvatarSize = 34 | 36 | 40 | 44 | 52 | 64 | 84;
```

**Edit 2 de 3 em `src/components/app-shell/UserAvatar.tsx`**

`old_string`:

```tsx
// (Inicio.dc.html), que vence a spec nesses valores finos: 2,5px nos de 34 e
// 36, 3px nos de 44 e 52, 4px no de 84; a imagem acompanha a curva da moldura.
```

`new_string`:

```tsx
// (Inicio.dc.html), que vence a spec nesses valores finos: 2,5px nos de 34 e
// 36, 3px nos de 44, 52 e 64, 4px no de 84; a imagem acompanha a curva da moldura.
```

**Edit 3 de 3 em `src/components/app-shell/UserAvatar.tsx`**

`old_string`:

```tsx
  84: {
    frame: "size-[84px] p-1 rounded-[26px]",
```

`new_string`:

```tsx
  // O vazio "sem itens" da passagem de turno (handoff #3): moldura 64px com 3px de padding e
  // raios 21/18 (valor fino do protótipo renderizado, não da spec).
  64: {
    frame: "size-[64px] p-[3px] rounded-[21px]",
    image: "rounded-[18px]",
    inner: 58,
  },
  84: {
    frame: "size-[84px] p-1 rounded-[26px]",
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/app-shell/UserAvatar.test.tsx src/components/app-shell/AvatarStack.test.tsx` · Expected: PASS.

- [ ] **Step 5: Escrever os testes do `DashedTile radius`**

**Edit 1 de 1 em `src/components/app-shell/DashedTile.test.tsx`**

`old_string`:

```tsx
  it("className é somada e children entram dentro", () => {
```

`new_string`:

```tsx
  it("radius numérico vai no style e tira o raio de 15 (o tile de 40 da linha do tempo, raio 14)", () => {
    const { container } = render(<DashedTile size={40} radius={14} />);
    const element = tile(container);
    expect(element).toHaveStyle({ borderRadius: "14px" });
    expect(element).not.toHaveClass("rounded-[15px]");
    expect(element).not.toHaveClass("rounded-full");
    expect(element).toHaveClass("border-2", "border-dashed", "flex-none");
  });

  it('radius="full" é redondo (o indicador de 22px do checklist), sem o raio de 15', () => {
    const { container } = render(<DashedTile size={22} radius="full" />);
    const element = tile(container);
    expect(element).toHaveClass("rounded-full");
    expect(element).not.toHaveClass("rounded-[15px]");
    expect(element.style.borderRadius).toBe("");
    expect(element).toHaveStyle({ width: "22px", height: "22px" });
  });

  it("radius 0 é quadrado: 0 é um raio de verdade e não cai no padrão", () => {
    const { container } = render(<DashedTile size={22} radius={0} />);
    const element = tile(container);
    expect(element).not.toHaveClass("rounded-[15px]");
    expect(element.style.borderRadius).toMatch(/^0(px)?$/);
  });

  it.each([
    -4,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])("radius inválido (%s) cai no raio de 15 de hoje", (radius) => {
    const { container } = render(<DashedTile size={44} radius={radius} />);
    const element = tile(container);
    expect(element).toHaveClass("rounded-[15px]");
    expect(element.style.borderRadius).toBe("");
  });

  it("radius e tilt juntos: o giro e o raio convivem no style", () => {
    const { container } = render(
      <DashedTile size={40} radius={14} tilt={-4} />,
    );
    expect(tile(container)).toHaveStyle({
      borderRadius: "14px",
      transform: "rotate(-4deg)",
    });
  });

  it("className de quem usa troca a cor da borda (o indicador do checklist, sem o /60)", () => {
    const { container } = render(
      <DashedTile
        size={22}
        radius="full"
        className="border-muted-foreground"
      />,
    );
    const element = tile(container);
    expect(element).toHaveClass("border-muted-foreground");
    expect(element).not.toHaveClass("border-muted-foreground/60");
  });

  it("className é somada e children entram dentro", () => {
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/app-shell/DashedTile.test.tsx` · Expected: FAIL em `radius numérico vai no style…`, `radius="full" é redondo…`, `radius 0 é quadrado…` e `radius e tilt juntos…` (o `radius` é ignorado e o tile continua com `rounded-[15px]`).

- [ ] **Step 7: Implementar o `radius`** — substitua o arquivo inteiro:

```tsx
import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * Tile tracejado que ocupa o lugar do avatar quando não há pessoa (uma
 * passagem que ninguém entregou). Decorativo: o texto ao lado diz o que
 * aconteceu. Tamanho, inclinação e raio são geometria, não token, e vão no
 * `style` (o raio de hoje, 15px, fica na classe; `"full"` é redondo, como o
 * indicador de 22px do checklist). Raio negativo ou não finito cai no padrão.
 */
export function DashedTile({
  size,
  tilt,
  radius,
  className,
  children,
}: {
  size: number;
  tilt?: number;
  radius?: number | "full";
  className?: string;
  children?: ReactNode;
}) {
  const round = radius === "full";
  const custom =
    typeof radius === "number" && Number.isFinite(radius) && radius >= 0
      ? radius
      : null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex-none border-2 border-dashed border-muted-foreground/60",
        round ? "rounded-full" : custom === null && "rounded-[15px]",
        className,
      )}
      style={{
        width: size,
        height: size,
        ...(custom !== null ? { borderRadius: custom } : undefined),
        ...(tilt ? { transform: `rotate(${tilt}deg)` } : undefined),
      }}
    >
      {children}
    </span>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/app-shell/DashedTile.test.tsx` · Expected: PASS (os sete testes de hoje seguem verdes: sem `radius` o tile é o mesmo).

- [ ] **Step 9: Escrever os testes do `Input` e do `Textarea surface`**

`input.test.tsx` (duas edições: o import do `userEvent` e o `describe` novo, mais um teste no bloco de hoje):

**Edit 1 de 2 em `src/components/ui/input.test.tsx`**

`old_string`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
```

`new_string`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
```

**Edit 2 de 2 em `src/components/ui/input.test.tsx`**

`old_string`:

```tsx
  it("override de altura em className não remove o alvo de toque do celular", () => {
    render(<Input aria-label="Campo" className="h-6" />);
    const className = screen.getByRole("textbox", { name: "Campo" }).className;
    expect(heightUnit(className, "max-md:")).toBe(TOUCH_UNIT);
  });
});
```

`new_string`:

```tsx
  it("override de altura em className não remove o alvo de toque do celular", () => {
    render(<Input aria-label="Campo" className="h-6" />);
    const className = screen.getByRole("textbox", { name: "Campo" }).className;
    expect(heightUnit(className, "max-md:")).toBe(TOUCH_UNIT);
  });

  it("o variant padrão não muda com a variante nova: continua transparente, com md:text-sm", () => {
    render(<Input aria-label="Campo" />);
    const field = screen.getByRole("textbox", { name: "Campo" });
    expect(field).toHaveClass("bg-transparent", "md:text-sm", "rounded-lg");
    expect(field).toHaveAttribute("data-variant", "default");
    expect(field).not.toHaveAttribute("data-tone");
  });
});

describe("Input variant=surface (handoff #3, PD-E12)", () => {
  function surfaceField(
    tone?: "accent" | "card" | "on-pastel",
  ): HTMLInputElement {
    render(<Input aria-label="Campo" variant="surface" tone={tone} />);
    return screen.getByRole("textbox", { name: "Campo" }) as HTMLInputElement;
  }

  it("tem 44px e 16px em toda largura: h-11 sem o max-md, text-base sem o md:text-sm", () => {
    const field = surfaceField();
    expect(field).toHaveClass(
      "h-11",
      "text-base",
      "rounded-[16px]",
      "border-0",
      "px-4",
      "w-full",
    );
    for (const name of [
      "h-9",
      "max-md:h-11",
      "md:text-sm",
      "border",
      "bg-transparent",
      "dark:bg-input/30",
    ]) {
      expect(field, name).not.toHaveClass(name);
    }
    expect(heightUnit(field.className, "")).toBe(TOUCH_UNIT);
  });

  it("o tom padrão é accent: fundo accent e anel de 2px na tinta no foco", () => {
    const field = surfaceField();
    expect(field).toHaveAttribute("data-variant", "surface");
    expect(field).toHaveAttribute("data-tone", "accent");
    expect(field).toHaveClass(
      "bg-accent",
      "focus-visible:ring-2",
      "focus-visible:ring-foreground",
    );
  });

  it.each([
    ["accent", "bg-accent", "focus-visible:ring-foreground"],
    ["card", "bg-card", "focus-visible:ring-foreground"],
    ["on-pastel", "bg-on-pastel-soft", "focus-visible:ring-on-pastel"],
  ] as const)("tone=%s usa %s e %s", (tone, background, ring) => {
    const field = surfaceField(tone);
    expect(field).toHaveAttribute("data-tone", tone);
    expect(field).toHaveClass(background, ring, "focus-visible:ring-2");
  });

  it("os tons não vazam um para o outro (nenhum fundo ou anel de sobra)", () => {
    const backgrounds = ["bg-accent", "bg-card", "bg-on-pastel-soft"];
    const field = surfaceField("card");
    expect(
      backgrounds.filter((name) => field.classList.contains(name)),
    ).toEqual(["bg-card"]);
  });

  it("on-pastel escreve em tinta fixa, com o placeholder do par medido sobre o amarelo", () => {
    const field = surfaceField("on-pastel");
    expect(field).toHaveClass(
      "text-on-pastel",
      "placeholder:text-on-highlight-muted",
    );
  });

  it("o foco é um anel de 2px: sem o anel ring-3 do padrão, sem a borda de foco e sem outline-offset", () => {
    const names = surfaceField().className.split(/\s+/);
    expect(names).not.toContain("focus-visible:ring-3");
    expect(names).not.toContain("focus-visible:ring-ring/50");
    expect(names).not.toContain("focus-visible:border-ring");
    expect(names.filter((name) => name.includes("outline-offset"))).toEqual([]);
  });

  it("className de quem usa vence a base (altura e raio)", () => {
    render(
      <Input
        aria-label="Campo"
        variant="surface"
        className="h-12 rounded-[18px]"
      />,
    );
    const field = screen.getByRole("textbox", { name: "Campo" });
    expect(field).toHaveClass("h-12", "rounded-[18px]");
    expect(field).not.toHaveClass("h-11");
    expect(field).not.toHaveClass("rounded-[16px]");
  });

  it("aceita texto, respeita o maxLength e repassa os atributos", async () => {
    const user = userEvent.setup();
    render(
      <Input aria-label="Campo" variant="surface" maxLength={5} name="nota" />,
    );
    const field = screen.getByRole("textbox", { name: "Campo" });
    await user.type(field, "abcdefgh");
    expect(field).toHaveValue("abcde");
    expect(field).toHaveAttribute("maxlength", "5");
    expect(field).toHaveAttribute("name", "nota");
  });

  it("desabilitado não recebe digitação e fica a 50%", async () => {
    const user = userEvent.setup();
    render(<Input aria-label="Campo" variant="surface" disabled />);
    const field = screen.getByRole("textbox", { name: "Campo" });
    await user.type(field, "x");
    expect(field).toBeDisabled();
    expect(field).toHaveValue("");
    expect(field).toHaveClass("disabled:opacity-50");
  });

  it("tone sem variant=surface é erro de tipo e não muda o campo padrão", () => {
    const toneSemSurface = () => (
      // @ts-expect-error `tone` só vale com variant="surface"
      <Input aria-label="Campo" tone="card" />
    );
    render(toneSemSurface());
    const field = screen.getByRole("textbox", { name: "Campo" });
    expect(field).toHaveClass("bg-transparent");
    expect(field).not.toHaveClass("bg-card");
    expect(field).not.toHaveAttribute("data-tone");
  });
});
```

`textarea.test.tsx` (arquivo novo; ainda não havia teste do `Textarea`):

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Textarea } from "@/components/ui/textarea";

function field(): HTMLTextAreaElement {
  return screen.getByRole("textbox", {
    name: "Campo",
  }) as HTMLTextAreaElement;
}

describe("Textarea — o padrão não muda", () => {
  it("variant padrão: cresce com o texto, mínimo de 64px, 14px a partir de md e transparente", () => {
    render(<Textarea aria-label="Campo" />);
    expect(field()).toHaveClass(
      "field-sizing-content",
      "min-h-16",
      "md:text-sm",
      "rounded-lg",
      "bg-transparent",
    );
    expect(field()).toHaveAttribute("data-variant", "default");
    expect(field()).not.toHaveAttribute("data-tone");
  });
});

describe("Textarea variant=surface (handoff #3, PD-E12)", () => {
  it("raio 20, padding 14/16, 16px com linha de 24 em toda largura e alça de redimensionar", () => {
    render(<Textarea aria-label="Campo" variant="surface" rows={4} />);
    expect(field()).toHaveClass(
      "rounded-[20px]",
      "px-4",
      "py-3.5",
      "text-base",
      "leading-6",
      "resize-y",
      "border-0",
      "w-full",
    );
    expect(field()).toHaveAttribute("rows", "4");
    for (const name of [
      "field-sizing-content",
      "min-h-16",
      "md:text-sm",
      "border",
      "bg-transparent",
      "rounded-lg",
    ]) {
      expect(field(), name).not.toHaveClass(name);
    }
  });

  it("o leading-6 vem depois do text-base (o twMerge descartaria o leading que vem antes de um text-*)", () => {
    render(<Textarea aria-label="Campo" variant="surface" />);
    const names = field().className.split(/\s+/);
    expect(names.indexOf("leading-6")).toBeGreaterThan(
      names.indexOf("text-base"),
    );
  });

  it("o tom padrão é accent: fundo accent e anel de 2px na tinta no foco", () => {
    render(<Textarea aria-label="Campo" variant="surface" />);
    expect(field()).toHaveAttribute("data-variant", "surface");
    expect(field()).toHaveAttribute("data-tone", "accent");
    expect(field()).toHaveClass(
      "bg-accent",
      "focus-visible:ring-2",
      "focus-visible:ring-foreground",
    );
  });

  it.each([
    ["accent", "bg-accent", "focus-visible:ring-foreground"],
    ["card", "bg-card", "focus-visible:ring-foreground"],
    ["on-pastel", "bg-on-pastel-soft", "focus-visible:ring-on-pastel"],
  ] as const)("tone=%s usa %s e %s", (tone, background, ring) => {
    render(<Textarea aria-label="Campo" variant="surface" tone={tone} />);
    expect(field()).toHaveAttribute("data-tone", tone);
    expect(field()).toHaveClass(background, ring, "focus-visible:ring-2");
  });

  it("on-pastel escreve em tinta fixa, com o placeholder do par medido sobre o amarelo", () => {
    render(<Textarea aria-label="Campo" variant="surface" tone="on-pastel" />);
    expect(field()).toHaveClass(
      "text-on-pastel",
      "placeholder:text-on-highlight-muted",
    );
  });

  it("o foco é só o anel de 2px: sem ring-3, sem borda de foco e sem outline-offset", () => {
    render(<Textarea aria-label="Campo" variant="surface" />);
    const names = field().className.split(/\s+/);
    expect(names).not.toContain("focus-visible:ring-3");
    expect(names).not.toContain("focus-visible:ring-ring/50");
    expect(names).not.toContain("focus-visible:border-ring");
    expect(names.filter((name) => name.includes("outline-offset"))).toEqual([]);
  });

  it("o mínimo de cada uso vem do className: 120 nas ocorrências, 96 no motivo", () => {
    render(
      <Textarea
        aria-label="Campo"
        variant="surface"
        rows={4}
        className="min-h-[120px]"
      />,
    );
    expect(field()).toHaveClass("min-h-[120px]", "rounded-[20px]");
  });

  it("o recebimento troca raio e padding pelo className (84, 18, 12/14) sem somar dois", () => {
    render(
      <Textarea
        aria-label="Campo"
        variant="surface"
        rows={3}
        className="min-h-[84px] rounded-[18px] px-3.5 py-3"
      />,
    );
    expect(field()).toHaveClass(
      "min-h-[84px]",
      "rounded-[18px]",
      "px-3.5",
      "py-3",
    );
    for (const name of ["rounded-[20px]", "px-4", "py-3.5"]) {
      expect(field(), name).not.toHaveClass(name);
    }
  });

  it("aceita texto, respeita o maxLength e repassa os atributos", async () => {
    const user = userEvent.setup();
    render(
      <Textarea
        aria-label="Campo"
        variant="surface"
        maxLength={6}
        name="motivo"
        placeholder="Conte o motivo"
      />,
    );
    await user.type(field(), "abcdefghij");
    expect(field()).toHaveValue("abcdef");
    expect(field()).toHaveAttribute("name", "motivo");
    expect(field()).toHaveAttribute("placeholder", "Conte o motivo");
  });

  it("vazio e limite: campo novo começa vazio e aceita exatamente o maxLength", async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Campo" variant="surface" maxLength={3} />);
    expect(field()).toHaveValue("");
    await user.type(field(), "abc");
    expect(field()).toHaveValue("abc");
    await user.type(field(), "d");
    expect(field()).toHaveValue("abc");
  });

  it("desabilitado não recebe digitação e fica a 50%", async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Campo" variant="surface" disabled />);
    await user.type(field(), "x");
    expect(field()).toBeDisabled();
    expect(field()).toHaveValue("");
    expect(field()).toHaveClass("disabled:opacity-50");
  });

  it("tone sem variant=surface é erro de tipo e não muda o campo padrão", () => {
    const toneSemSurface = () => (
      // @ts-expect-error `tone` só vale com variant="surface"
      <Textarea aria-label="Campo" tone="card" />
    );
    render(toneSemSurface());
    expect(field()).toHaveClass("bg-transparent");
    expect(field()).not.toHaveClass("bg-card");
    expect(field()).not.toHaveAttribute("data-tone");
  });
});
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run src/components/ui/input.test.tsx src/components/ui/textarea.test.tsx` · Expected: FAIL (9 testes do `Input` e 10 do `Textarea`), em quase todo o `surface` (`expected [ 'h-9', … ] to not include 'focus-visible:ring-3'`, `toHaveAttribute("data-tone", "accent")`, `expected -1 to be greater than 10`) e nos testes `o variant padrão não muda…` (falta o `data-variant`). Os testes de alvo de toque de hoje seguem verdes.

- [ ] **Step 11: Implementar os tons, o `Input` e o `Textarea`**

Arquivo novo (as classes dos três tons ficam num lugar só):

```ts
// Campo de fundo cheio do fluxo de passagem (handoff #3, PD-E12): `Input` e `Textarea` com
// `variant="surface"`. O fundo muda conforme onde o campo está; o foco é um anel de 2px na tinta
// do tom (box-shadow, sem `outline-offset`) e o texto é de 16px em toda largura (nunca `md:text-sm`).
export type SurfaceFieldTone = "accent" | "card" | "on-pastel";

export const SURFACE_FIELD_TONE: Record<SurfaceFieldTone, string> = {
  // Sobre cartão (`--card`): observação, ocorrências, recebimento e motivo.
  accent:
    "bg-accent placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground",
  // Dentro de bloco `accent` ou `danger` (a F).
  card: "bg-card placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground",
  // No cartão amarelo: tinta fixa, igual nos dois temas (o placeholder usa o par medido sobre o amarelo).
  "on-pastel":
    "bg-on-pastel-soft text-on-pastel placeholder:text-on-highlight-muted focus-visible:ring-2 focus-visible:ring-on-pastel",
};
```

`input.tsx`, substitua o arquivo inteiro. O padrão é a mesma string de hoje (movida para `DEFAULT_INPUT`):

```tsx
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";
import type * as React from "react";

import {
  SURFACE_FIELD_TONE,
  type SurfaceFieldTone,
} from "@/components/ui/surface-field";

const DEFAULT_INPUT =
  "h-9 w-full min-w-0 max-md:h-11 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

// `surface` (handoff #3, PD-E12): 44px e 16px em toda largura (nada de `max-md:h-11` nem
// `md:text-sm`), raio 16, sem borda. O fundo e o foco vêm do `tone`.
const SURFACE_INPUT =
  "h-11 w-full min-w-0 rounded-[16px] border-0 px-4 text-base outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";

type InputProps = React.ComponentProps<"input"> &
  (
    | { variant?: "default"; tone?: never }
    | { variant: "surface"; tone?: SurfaceFieldTone }
  );

function Input({
  className,
  type,
  variant = "default",
  tone = "accent",
  ...props
}: InputProps) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      data-variant={variant}
      data-tone={variant === "surface" ? tone : undefined}
      className={cn(
        variant === "surface"
          ? `${SURFACE_INPUT} ${SURFACE_FIELD_TONE[tone]}`
          : DEFAULT_INPUT,
        className,
      )}
      {...props}
    />
  );
}

export { Input };
```

`textarea.tsx`, substitua o arquivo inteiro. O padrão é a mesma string de hoje (movida para `DEFAULT_TEXTAREA`):

```tsx
import { cn } from "cn";
import type * as React from "react";

import {
  SURFACE_FIELD_TONE,
  type SurfaceFieldTone,
} from "@/components/ui/surface-field";

const DEFAULT_TEXTAREA =
  "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

// `surface` (handoff #3, PD-E12): raio 20, padding 14/16, 16px/24 em toda largura, alça de redimensionar
// (`resize-y`) e a altura de `rows` (sem `field-sizing-content`, que a faria crescer com o texto).
// O `leading-6` vem depois do `text-base` (o twMerge descarta o `leading` que vem antes de um `text-*`).
// O mínimo de cada uso (120, 96 ou 84) vai no `className` de quem usa.
const SURFACE_TEXTAREA =
  "flex w-full min-w-0 resize-y rounded-[20px] border-0 px-4 py-3.5 text-base leading-6 outline-none disabled:cursor-not-allowed disabled:opacity-50";

type TextareaProps = React.ComponentProps<"textarea"> &
  (
    | { variant?: "default"; tone?: never }
    | { variant: "surface"; tone?: SurfaceFieldTone }
  );

function Textarea({
  className,
  variant = "default",
  tone = "accent",
  ...props
}: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      data-variant={variant}
      data-tone={variant === "surface" ? tone : undefined}
      className={cn(
        variant === "surface"
          ? `${SURFACE_TEXTAREA} ${SURFACE_FIELD_TONE[tone]}`
          : DEFAULT_TEXTAREA,
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
```

- [ ] **Step 12: Rodar e ver passar** — Run: `bunx vitest run src/components/ui/input.test.tsx src/components/ui/textarea.test.tsx src/components/ui/touchTargets.test.tsx` · Expected: PASS.

- [ ] **Step 13: Escrever os testes do `EmptyCard tone` e do avatar 64**

**Edit 1 de 2 em `src/components/app-shell/EmptyCard.test.tsx`**

`old_string`:

```tsx
import { EMPTY_CARD_ACTION_CLASS, EmptyCard } from "./EmptyCard";
```

`new_string`:

```tsx
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";

import {
  EMPTY_CARD_ACTION_CLASS,
  EMPTY_CARD_ACTION_ON_PASTEL_CLASS,
  EmptyCard,
} from "./EmptyCard";
```

**Edit 2 de 2 em `src/components/app-shell/EmptyCard.test.tsx`**

`old_string`:

```tsx
    render(<EmptyCard title={long} avatarSrc={SRC} />);
    expect(screen.getByRole("heading", { name: long })).toBeInTheDocument();
  });
});
```

`new_string`:

```tsx
    render(<EmptyCard title={long} avatarSrc={SRC} />);
    expect(screen.getByRole("heading", { name: long })).toBeInTheDocument();
  });

  it("o tom padrão é card: sem cor de setor, com o texto em muted-foreground", () => {
    const { container } = render(
      <EmptyCard title="Vazio." description="Explica." avatarSrc={SRC} />,
    );
    const card = container.firstElementChild;
    expect(card).toHaveAttribute("data-tone", "card");
    for (const name of SECTOR_COLORS.map((color) => SECTOR_COLOR_BG[color])) {
      expect(card, name).not.toHaveClass(name);
    }
    expect(card).not.toHaveClass("text-on-pastel");
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "bg-frame",
    );
  });
});

describe("EmptyCard tone=sector (o 'sem turnos' na cor do setor)", () => {
  function sectorCard(color: (typeof SECTOR_COLORS)[number]) {
    return render(
      <EmptyCard
        tone="sector"
        color={color}
        title="Nenhum turno neste setor."
        description="Cadastre o horário do primeiro turno."
        avatarSrc={SRC}
      />,
    );
  }

  it.each(
    SECTOR_COLORS,
  )("color=%s pinta o cartão com o token do setor e a tinta fixa", (color) => {
    const { container } = sectorCard(color);
    const card = container.firstElementChild;
    expect(card).toHaveAttribute("data-tone", "sector");
    expect(card).toHaveClass(
      SECTOR_COLOR_BG[color],
      "text-on-pastel",
      "rounded-[32px]",
    );
    expect(card).not.toHaveClass("bg-card");
    for (const other of SECTOR_COLORS.filter((name) => name !== color)) {
      expect(card, other).not.toHaveClass(SECTOR_COLOR_BG[other]);
    }
  });

  it("padding 28/32 (22 no celular), gap 16, título 32/1,05 e descrição em on-pastel-muted", () => {
    const { container } = sectorCard("lilac");
    expect(container.firstElementChild).toHaveClass(
      "gap-4",
      "px-8",
      "py-7",
      "max-md:p-5.5",
    );
    expect(container.firstElementChild).not.toHaveClass("p-8");
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Nenhum turno neste setor.",
      }),
    ).toHaveClass(
      "font-heading",
      "text-[32px]",
      "leading-[1.05]",
      "font-black",
      "tracking-[-0.02em]",
    );
    const description = screen.getByText(
      "Cadastre o horário do primeiro turno.",
    );
    expect(description).toHaveClass("text-on-pastel-muted", "text-[15px]");
    expect(description).not.toHaveClass("text-muted-foreground");
  });

  it("o avatar tem 84px, a moldura na tinta on-pastel e a inclinação de -5 graus", () => {
    const { container } = sectorCard("sky");
    const avatar = container.querySelector('[data-slot="user-avatar"]');
    expect(avatar).toHaveClass("size-[84px]", "bg-on-pastel");
    expect(avatar).not.toHaveClass("bg-frame");
    expect(avatar).toHaveStyle({ transform: "rotate(-5deg)" });
  });

  it("com avatar de 64 o setor mantém o desenho do setor (título 32), não o compacto", () => {
    const { container } = render(
      <EmptyCard
        tone="sector"
        color="peach"
        title="Vazio."
        avatarSrc={SRC}
        avatarSize={64}
      />,
    );
    expect(screen.getByRole("heading", { name: "Vazio." })).toHaveClass(
      "text-[32px]",
    );
    expect(container.firstElementChild).toHaveClass("gap-4", "bg-sector-peach");
  });

  it("a ação do setor usa o botão de tinta fixa, com contorno de 2px no foco e sem o bg-primary", () => {
    render(
      <EmptyCard
        tone="sector"
        color="green"
        title="Nenhum turno neste setor."
        avatarSrc={SRC}
        action={
          <Link
            href="/admin/turnos"
            className={EMPTY_CARD_ACTION_ON_PASTEL_CLASS}
          >
            Ir para Turnos
          </Link>
        }
      />,
    );
    const link = screen.getByRole("link", { name: "Ir para Turnos" });
    expect(link).toHaveAttribute("href", "/admin/turnos");
    expect(link).toHaveClass(
      "h-12",
      "rounded-full",
      "bg-on-pastel",
      "text-on-pastel-ink",
      "px-[22px]",
      "gap-2.5",
      "font-heading",
      "font-bold",
      "focus-visible:outline-2",
      "focus-visible:outline-solid",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-on-pastel",
    );
    expect(link).not.toHaveClass("bg-primary");
    expect(link).not.toHaveClass("text-primary-foreground");
    expect(EMPTY_CARD_ACTION_CLASS).toContain("bg-primary");
  });

  it("o tipo exige color com tone=sector e recusa color no tom card", () => {
    const sectorSemCor = () => (
      // @ts-expect-error `color` é obrigatória com tone="sector"
      <EmptyCard title="Vazio." avatarSrc={SRC} tone="sector" />
    );
    const cardComCor = () => (
      // @ts-expect-error `color` só vale com tone="sector"
      <EmptyCard title="Vazio." avatarSrc={SRC} color="lilac" />
    );
    expect(typeof sectorSemCor).toBe("function");
    expect(typeof cardComCor).toBe("function");
  });
});

describe("EmptyCard avatarSize=64 (o 'sem itens' em cartão)", () => {
  it("avatar de 64, gap 14, padding 28/32, título 26/1,1 e texto de 1,5 com 520px de largura máxima", () => {
    const { container } = render(
      <EmptyCard
        title="Nenhum item neste setor."
        description="Cadastre os itens do setor."
        avatarSrc={SRC}
        avatarSize={64}
      />,
    );
    expect(container.querySelector('[data-slot="user-avatar"]')).toHaveClass(
      "size-[64px]",
    );
    expect(container.firstElementChild).toHaveClass(
      "gap-3.5",
      "px-8",
      "py-7",
      "bg-card",
    );
    expect(
      screen.getByRole("heading", { name: "Nenhum item neste setor." }),
    ).toHaveClass("text-[26px]", "leading-[1.1]", "font-black");
    const description = screen.getByText("Cadastre os itens do setor.");
    expect(description).toHaveClass(
      "max-w-[520px]",
      "leading-[1.5]",
      "text-pretty",
      "text-muted-foreground",
    );
    expect(description.parentElement).toHaveClass("gap-2.5");
  });

  it("os outros tamanhos de avatar não ganham o desenho compacto", () => {
    for (const size of [44, 84] as const) {
      const { container, unmount } = render(
        <EmptyCard title="Vazio." avatarSrc={SRC} avatarSize={size} />,
      );
      expect(container.firstElementChild).toHaveClass("gap-4", "p-8");
      expect(screen.getByRole("heading", { name: "Vazio." })).toHaveClass(
        "text-[28px]",
      );
      unmount();
    }
  });

  it("com a ação do card (bg-primary) o botão continua o primário de 48px", () => {
    render(
      <EmptyCard
        title="Nenhum item neste setor."
        avatarSrc={SRC}
        avatarSize={64}
        action={
          <Link href="/admin/itens" className={EMPTY_CARD_ACTION_CLASS}>
            Ir para Itens
          </Link>
        }
      />,
    );
    expect(screen.getByRole("link", { name: "Ir para Itens" })).toHaveClass(
      "h-12",
      "bg-primary",
    );
  });
});
```

- [ ] **Step 14: Rodar e ver falhar** — Run: `bunx vitest run src/components/app-shell/EmptyCard.test.tsx` · Expected: FAIL em 11 testes: `o tom padrão é card…` (falta o `data-tone`), os cinco `color=… pinta o cartão…`, `padding 28/32…`, `o avatar tem 84px, a moldura na tinta on-pastel…`, `a ação do setor usa o botão de tinta fixa…` (a constante não existe: `className={undefined}`), `com avatar de 64 o setor mantém…` e `avatar de 64, gap 14…`. Passam os nove testes de hoje e três dos novos (o do tipo, `os outros tamanhos de avatar…` e `com a ação do card…`).

- [ ] **Step 15: Implementar o `EmptyCard`** — substitua o arquivo inteiro. O tom `card` sem avatar 64 mantém as classes de hoje (a classe do botão primário também):

```tsx
import { cn } from "cn";
import type { ReactNode } from "react";

import {
  UserAvatar,
  type UserAvatarSize,
} from "@/components/app-shell/UserAvatar";
import { SECTOR_COLOR_BG, type SectorColor } from "@/features/sectors/colors";

// O botão primário de 48px do vazio. Quem passa um `<Link>` como `action` usa esta classe.
export const EMPTY_CARD_ACTION_CLASS =
  "inline-flex h-12 items-center justify-center rounded-full bg-primary px-5 font-heading text-base leading-[normal] font-bold text-primary-foreground outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50";

// O mesmo botão dentro do cartão na cor do setor (`tone="sector"`): tinta fixa, igual nos dois temas
// (o `bg-primary` vira creme no escuro e some no pastel), padding 22 e gap 10 para o ícone de 18px, e o
// contorno de 2px na tinta no foco, como o `on-pastel` do `Button`.
export const EMPTY_CARD_ACTION_ON_PASTEL_CLASS =
  "inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-on-pastel px-[22px] font-heading text-base leading-[normal] font-bold text-on-pastel-ink outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel";

// Três desenhos, todos do protótipo: o cartão de hoje (avatar 84, título 28), o do setor (título 32,
// padding 28/32) e o compacto do avatar de 64 (o vazio "sem itens": título 26, gap 14, texto de 1,5).
const LAYOUT = {
  card: {
    outer: "gap-4 p-8 max-md:p-5.5",
    text: "gap-1.5",
    title: "text-[28px] leading-[1.1]",
    description: "leading-[normal]",
  },
  compact: {
    outer: "gap-3.5 px-8 py-7 max-md:p-5.5",
    text: "gap-2.5",
    title: "text-[26px] leading-[1.1]",
    description: "max-w-[520px] leading-[1.5] text-pretty",
  },
  sector: {
    outer: "gap-4 px-8 py-7 max-md:p-5.5",
    text: "gap-1.5",
    title: "text-[32px] leading-[1.05]",
    description: "leading-[normal]",
  },
} as const;

type EmptyCardProps = {
  title: string;
  description?: string;
  avatarSrc: string;
  avatarSize?: UserAvatarSize;
  action?: ReactNode;
} & ({ tone?: "card"; color?: never } | { tone: "sector"; color: SectorColor });

/**
 * Vazio em cartão grande, com um avatar genérico: o de Passagens. Servidor
 * (sem "use client"): o `avatarSrc` é gerado por quem chama. O vazio simples
 * das listas de cadastro continua sendo o `EmptyState` do admin.
 *
 * `tone="sector"` pinta o cartão na cor do setor (`color`, obrigatória com ele) e põe o texto em
 * `--on-pastel`/`--on-pastel-muted`; a ação, aí, usa `EMPTY_CARD_ACTION_ON_PASTEL_CLASS`.
 */
export function EmptyCard(props: EmptyCardProps) {
  const { title, description, avatarSrc, avatarSize = 84, action } = props;
  const sectorColor = props.tone === "sector" ? props.color : null;
  const layout =
    sectorColor !== null
      ? LAYOUT.sector
      : avatarSize === 64
        ? LAYOUT.compact
        : LAYOUT.card;
  return (
    <div
      data-slot="empty-card"
      data-tone={sectorColor !== null ? "sector" : "card"}
      className={cn(
        "flex flex-col items-start rounded-[32px]",
        sectorColor !== null
          ? `${SECTOR_COLOR_BG[sectorColor]} text-on-pastel`
          : "bg-card",
        layout.outer,
      )}
    >
      <UserAvatar
        src={avatarSrc}
        size={avatarSize}
        tilt={-5}
        frame={sectorColor !== null ? "on-pastel" : "default"}
      />
      <div className={cn("flex flex-col", layout.text)}>
        <h2
          className={cn(
            "font-heading font-black tracking-[-0.02em]",
            layout.title,
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "text-[15px]",
              layout.description,
              sectorColor !== null
                ? "text-on-pastel-muted"
                : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
```

- [ ] **Step 16: Rodar e ver passar** — Run: `bunx vitest run src/components/app-shell/EmptyCard.test.tsx` · Expected: PASS (23 testes). O chamador do `EmptyCard` em `HandoverHistory` não muda (as props antigas valem no ramo `card`).

- [ ] **Step 17: Registrar no `ui-registry.md`** (no mesmo commit). Rode no PowerShell:

```powershell
node scripts/visual/registry.mjs Input historico '2026-12-01 — Passagem de turno refeita (Task 6, PD-E12): props `variant` (default ou surface) e `tone` (accent, card ou on-pastel; só com surface, erro de tipo sem ele). O surface tem 44px e 16px em toda largura (sem `max-md:h-11` nem `md:text-sm`), raio 16, sem borda, fundo pelo tom (accent sobre cartão, card dentro de bloco accent ou danger, on-pastel no cartão amarelo) e foco por anel de 2px na tinta (`focus-visible:ring-2` com `ring-foreground` ou `ring-on-pastel`), sem outline-offset. As classes dos tons moram em `ui/surface-field.ts`, compartilhadas com o Textarea; `data-variant` e `data-tone` marcam o campo. O padrão não muda.'
node scripts/visual/registry.mjs Textarea historico '2026-12-01 — Passagem de turno refeita (Task 6, PD-E12): props `variant` (default ou surface) e `tone` (accent, card ou on-pastel), como no Input. O surface tem raio 20, padding 14/16, 16px com linha de 24 em toda largura, alça `resize-y` e a altura de `rows` (sem `field-sizing-content`, que a faria crescer com o texto); o mínimo de cada uso (120, 96 ou 84) vai no `className`. Foco por anel de 2px na tinta, sem outline-offset. O padrão (autocrescente, `min-h-16`, `md:text-sm`) não muda; teste novo em `textarea.test.tsx`.'
node scripts/visual/registry.mjs UserAvatar troca 'size: 34 | 36 | 40 | 44 | 52 | 84' 'size: 34 | 36 | 40 | 44 | 52 | 64 | 84'
node scripts/visual/registry.mjs UserAvatar historico '2026-12-01 — Passagem de turno refeita (Task 6): tamanho 64px (moldura `rounded-[21px]` com `p-[3px]`, imagem `rounded-[18px]` de 58px de lado) para o vazio sem itens; valores lidos do protótipo renderizado.'
node scripts/visual/registry.mjs EmptyCard troca '{ title, description?, avatarSrc, avatarSize? (padrão 84), action? }' '{ title, description?, avatarSrc, avatarSize? (padrão 84; aceita 64), action?, tone? (card padrão ou sector), color? (SectorColor, obrigatória com sector e recusada no card, por tipo) }'
node scripts/visual/registry.mjs EmptyCard historico '2026-12-01 — Passagem de turno refeita (Task 6, PF-E2): `tone` sector pinta o cartão na cor do setor (`bg-sector-*`, texto `text-on-pastel` e `text-on-pastel-muted`, moldura do avatar `on-pastel`, padding 28/32, título 32/1,05) e a ação usa `EMPTY_CARD_ACTION_ON_PASTEL_CLASS` (tinta fixa, contorno de 2px no foco); `avatarSize` 64 desenha o compacto do vazio sem itens (gap 14, padding 28/32, título 26, texto de 1,5 com 520px no máximo). `data-slot` e `data-tone` marcam o cartão. O card de hoje (84, título 28, padding 32) não muda.'
node scripts/visual/registry.mjs DashedTile troca '{ size, tilt?, className?, children? }' '{ size, tilt?, radius? (número em px ou full; o padrão é o 15 de hoje), className?, children? }'
node scripts/visual/registry.mjs DashedTile historico '2026-12-01 — Passagem de turno refeita (Task 6): prop `radius` (número vai no `style`, full vira `rounded-full`; negativo, NaN ou infinito caem no 15 de hoje). O tile de 40 da linha do tempo usa 14 e o indicador de 22px do checklist usa full, com `border-muted-foreground` no `className` quando a borda precisa de cheio.'
```

Expected: oito linhas `ok: <Componente> (historico|troca)`.

- [ ] **Step 18: Portão da tarefa** — Run: `bun run check-types` · `bun run lint` · `bunx vitest run src/components/ui/input.test.tsx src/components/ui/textarea.test.tsx src/components/ui/touchTargets.test.tsx src/components/app-shell/UserAvatar.test.tsx src/components/app-shell/AvatarStack.test.tsx src/components/app-shell/DashedTile.test.tsx src/components/app-shell/EmptyCard.test.tsx src/app/themeTokens.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts test/uiRegistryDoc.test.ts` · Expected: tudo verde, 0 erros. O `check-types` valida os quatro `@ts-expect-error` dos testes (`tone` sem `variant="surface"`, `color` sem `tone="sector"` e `tone="sector"` sem `color`); `SidebarInput` (`React.ComponentProps<typeof Input>`) e `InputGroupInput` continuam compilando. Mexeu em `EmptyCard`, `UserAvatar` e `DashedTile` (usados em Passagens, já verificada no pixel): registrar para o controlador rerodar os pares de Passagens e do Início no passe de pixel.

- [ ] **Step 19: Commit** — gravar a mensagem com a ferramenta Write em `.git/sdd/visual-passagem-de-turno/msg-task-6.txt`:

```text
feat(ui): Input e Textarea surface, UserAvatar 64, EmptyCard por tom e DashedTile com raio

Input e Textarea ganham variant surface (44px e 16px em toda largura, anel de 2px na tinta) e
tone accent, card ou on-pastel; UserAvatar ganha o tamanho 64; EmptyCard ganha tone sector
(cartão na cor do setor, ação de tinta fixa) e o desenho compacto do avatar 64; DashedTile
ganha radius. O padrão de cada peça não muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/surface-field.ts src/components/ui/input.tsx src/components/ui/input.test.tsx src/components/ui/textarea.tsx src/components/ui/textarea.test.tsx src/components/app-shell/UserAvatar.tsx src/components/app-shell/UserAvatar.test.tsx src/components/app-shell/EmptyCard.tsx src/components/app-shell/EmptyCard.test.tsx src/components/app-shell/DashedTile.tsx src/components/app-shell/DashedTile.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-6.txt`

---

### Task 7: Toast em pílula e `showUndoToast`

**Spec:** §4.3, PD-E4, PD-E5 · **Redator:** R3 · **Depende de:** T5

**Files:**
- Modify: `src/components/ui/sonner.tsx` (o `Toaster`: posição, deslocamento por variável, duração, ícones, visual de pílula pelas `classNames`)
- Create: `src/components/ui/toast-undo.tsx` (`showUndoToast`, `UNDO_TOAST_DURATION`)
- Create: `src/components/ui/sonner.test.tsx`
- Create: `src/components/ui/toast-undo.test.tsx`
- Modify: `.context/library-docs.md` (seção nova do sonner, §24)
- Modify: `.context/ui-registry.md` (`Sonner (Toaster)`: Usa e Histórico; entrada nova `showUndoToast`)

**Interfaces:**
- Consumes: de T5, os tokens `--danger`, `--danger-foreground`, `--shadow-toast` e as pontes `bg-danger`, `text-danger-foreground`, `shadow-toast` (`globals.css`); `--primary` e `--primary-foreground` (já existem); `useTheme` (`src/lib/useTheme.ts`).
- Produces:
  - `Toaster` (mesma exportação, mesmas props de `ToasterProps`): `position="bottom-center"`, `offset={{ bottom: "var(--toast-offset, 24px)" }}`, `mobileOffset={{ bottom: "var(--toast-offset, 24px)" }}`, `duration={2600}`, `containerAriaLabel="Notificações"`.
  - `UNDO_TOAST_DURATION = 7000` e `showUndoToast(options: { message: string; onUndo: () => void; undoLabel?: string /* "Desfazer" */ }): string | number` em `src/components/ui/toast-undo.tsx` (`"use client"`).
  - A variável CSS `--toast-offset` (lida pelo `Toaster`; quem a grava é o `ToastOffsetMarker` da Task 8).

**Testes existentes que mudam:** nenhum. Conferido com `grep -rln "Toaster\|cn-toast\|ui/sonner" src test e2e`: só
`src/app/layout.tsx` (monta o `<Toaster />`, sem props) e `src/app/motionUsage.test.ts` (a regex do `RootLayout` segue
valendo). As dezenas de testes que fazem `vi.mock("sonner", () => ({ toast: { success, error } }))` não importam o `Toaster` e
não mudam. Nenhum E2E fala de toast (`grep -in toast e2e/*.ts` vazio). Quem testa código que chama `showUndoToast`
(Tasks 11 e 18) mocka `@/components/ui/toast-undo`, não o `sonner`: o mock antigo só tem `success` e `error`, e o clique
em "Desfazer" chama `toast.dismiss`.

- [ ] **Step 1: Escrever o teste do `Toaster` (falha)**

Crie `src/components/ui/sonner.test.tsx`. O relógio é falso: o sonner entrega o toast ao `Toaster` num `setTimeout(0)` e
a saída é em duas etapas, por isso `show` anda 1ms e `advance` roda dentro de `act`. O `<ol data-sonner-toaster>` só
existe com toast na tela: todo caso cria um antes de procurar a lista.

```tsx
import { act, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";

// O Vitest roda no jsdom, sem o CSS do Tailwind nem o do sonner: aqui se prova o que o componente decide
// (deslocamento por variável, duração, ícones, rótulos, tema). Fundo, cor, sombra, altura de 48 e o 24 ou 96
// de distância da borda se provam por estilo calculado no E2E (e2e/passagem.spec.ts).

function toaster(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-sonner-toaster]");
  if (!element) throw new Error("Toaster sem toast na tela");
  return element;
}

function toastItem(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-sonner-toast]");
  if (!element) throw new Error("nenhum toast na tela");
  return element;
}

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

// O sonner entrega o toast ao Toaster num setTimeout(0): com o relógio falso é preciso andar um tick.
async function show(emit: () => void) {
  act(() => {
    emit();
  });
  await advance(1);
}

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.classList.add("dark");
});

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  document.documentElement.classList.remove("dark");
});

describe("Toaster", () => {
  it("fica embaixo no centro e lê o deslocamento de baixo da variável --toast-offset (24px sem a barra)", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    const list = toaster();
    expect(list).toHaveAttribute("data-y-position", "bottom");
    expect(list).toHaveAttribute("data-x-position", "center");
    expect(list.style.getPropertyValue("--offset-bottom")).toBe(
      "var(--toast-offset, 24px)",
    );
    expect(list.style.getPropertyValue("--mobile-offset-bottom")).toBe(
      "var(--toast-offset, 24px)",
    );
  });

  it("a região se chama 'Notificações' (leitor de tela em pt-BR)", () => {
    render(<Toaster />);

    expect(
      document.querySelector('section[aria-label^="Notificações"]'),
    ).toBeInTheDocument();
    expect(document.querySelector('[aria-label^="Notifications"]')).toBeNull();
  });

  it("o sucesso é a pílula: texto e um círculo de 24 com o check de 13", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    const item = toastItem();
    expect(screen.getByText("Turno entregue.")).toBeInTheDocument();
    const icon = item.querySelector("[data-icon]");
    const circle = icon?.querySelector("span");
    expect(circle).toHaveClass(
      "size-6",
      "rounded-full",
      "bg-primary-foreground",
    );
    expect(circle?.querySelector("svg")).toHaveClass("size-[13px]");
    expect(icon).toHaveClass("size-6!");
  });

  it("o erro usa --danger e o CircleAlert, não o check", async () => {
    render(<Toaster />);
    await show(() => toast.error("Não foi possível salvar."));

    const item = toastItem();
    expect(item).toHaveClass("bg-danger!", "text-danger-foreground!");
    expect(item.querySelector("svg")).toHaveClass("lucide-circle-alert");
    expect(item.querySelector("[data-icon] span")).toBeNull();
  });

  it("o sucesso não ganha a cor de erro", async () => {
    render(<Toaster />);
    await show(() => toast.success("Recebimento confirmado."));

    expect(toastItem()).not.toHaveClass("bg-danger!");
  });

  it("sem ação some em 2,6s (2599ms ainda está na tela)", async () => {
    render(<Toaster />);
    await show(() => toast.success("Correção registrada."));

    await advance(2598);
    expect(screen.getByText("Correção registrada.")).toBeInTheDocument();

    await advance(1);
    await advance(300);
    expect(screen.queryByText("Correção registrada.")).not.toBeInTheDocument();
  });

  it("a duração do próprio toast vence a do Toaster", async () => {
    render(<Toaster />);
    await show(() => toast.success("Longo.", { duration: 5000 }));

    await advance(4000);
    expect(screen.getByText("Longo.")).toBeInTheDocument();
  });

  it("uma mensagem longa quebra linha e aparece inteira (a altura de 48 é mínima, não fixa)", async () => {
    render(<Toaster />);
    const message = "Não foi possível registrar a correção. ".repeat(8).trim();
    await show(() => toast.error(message));

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(toastItem()).toHaveClass("min-h-12!", "h-auto!");
  });

  it("segue o tema do app (escuro padrão; sem a classe dark do <html>, claro)", async () => {
    const { unmount } = render(<Toaster />);
    await show(() => toast.success("Escuro."));
    expect(toaster()).toHaveAttribute("data-sonner-theme", "dark");
    unmount();

    document.documentElement.classList.remove("dark");
    render(<Toaster />);
    await show(() => toast.success("Claro."));
    expect(toaster()).toHaveAttribute("data-sonner-theme", "light");
  });

  it("as cores da pílula são tokens (sem hex nem rgb)", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    const style = toaster().getAttribute("style") ?? "";
    expect(style).toContain("--normal-bg: var(--primary)");
    expect(style).toContain("--normal-text: var(--primary-foreground)");
    expect(style).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });

  it("as props de quem usa vencem os padrões (duration)", async () => {
    render(<Toaster duration={500} />);
    await show(() => toast.success("Rápido."));

    await advance(500);
    await advance(300);
    expect(screen.queryByText("Rápido.")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/sonner.test.tsx`
Expected: FAIL em 7 dos 11 casos, com mensagens como `Expected the element to have attribute: data-x-position="center"`
(o padrão do sonner é `bottom-right`), `expected null to be in the document` (o rótulo ainda é "Notifications"),
`expected ... to have class "bg-danger!"` e o toast de sucesso que não some em 2,6s (o padrão é 4s). Passam já os
quatro casos que protegem o que o sonner já faz (o sucesso sem a cor de erro, a duração própria do toast, o tema e a
prop `duration` de quem usa); os sete que falham cobrem o que a tarefa muda.

- [ ] **Step 3: Implementar o `Toaster`**

Substitua o conteúdo de `src/components/ui/sonner.tsx` por (o CSS do sonner, `[data-sonner-toast][data-styled=true]`, tem
especificidade maior que a de uma classe: por isso as propriedades que ele também declara levam `!`; as cores vêm das
variáveis `--normal-*` no `style` do `Toaster`, que vence as regras por tema dele):

```tsx
"use client";

import {
  CheckIcon,
  CircleAlertIcon,
  InfoIcon,
  Loader2Icon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { useTheme } from "@/lib/useTheme";

// Toast em pílula (D, PD-E5). A entrada, a saída e o arrasto continuam os do sonner; aqui só o visual.
// O CSS do sonner tem especificidade maior que a de uma classe (`[data-sonner-toast][data-styled=true]`),
// por isso as propriedades que ele também declara levam `!`. As cores vêm das variáveis `--normal-*` do
// próprio sonner, gravadas no `style` do Toaster (o `style` inline vence as regras por tema dele).
const BOTTOM_OFFSET = "var(--toast-offset, 24px)";
const TOAST_DURATION = 2600;

const TOAST_CLASS =
  "inset-x-0 mx-auto h-auto! min-h-12! w-fit! max-w-full! gap-2.5! rounded-[24px]! border-0! py-2! pr-5! pl-3.5! font-heading text-[15px]! shadow-toast!";
const TITLE_CLASS = "font-bold! leading-[normal]!";
const ICON_CLASS = "m-0! size-6! justify-center! [&_svg]:m-0!";
const ERROR_CLASS = "bg-danger! text-danger-foreground!";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      position="bottom-center"
      offset={{ bottom: BOTTOM_OFFSET }}
      mobileOffset={{ bottom: BOTTOM_OFFSET }}
      duration={TOAST_DURATION}
      containerAriaLabel="Notificações"
      icons={{
        success: (
          <span className="grid size-6 place-items-center rounded-full bg-primary-foreground text-primary">
            <CheckIcon className="size-[13px]" strokeWidth={3} />
          </span>
        ),
        error: <CircleAlertIcon className="size-5" />,
        info: <InfoIcon className="size-5" />,
        warning: <TriangleAlertIcon className="size-5" />,
        loading: <Loader2Icon className="size-5 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--primary)",
          "--normal-text": "var(--primary-foreground)",
          "--normal-border": "transparent",
          "--border-radius": "24px",
          "--width": "min(560px, calc(100vw - 32px))",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: TOAST_CLASS,
          title: TITLE_CLASS,
          icon: ICON_CLASS,
          error: ERROR_CLASS,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/sonner.test.tsx`
Expected: PASS, 11 casos.

- [ ] **Step 5: Escrever o teste do `showUndoToast` (falha)**

Crie `src/components/ui/toast-undo.test.tsx`. O `Toaster` é o do app e o sonner é o de verdade, com relógio falso. A saída
do toast tem duas etapas em tempos diferentes (o quadro até o sonner marcar "removido" e, depois que o React roda o
efeito, os 200ms até sair do DOM): cada etapa pede o seu `advance`, daí o `leave()`.

```tsx
import { act, fireEvent, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { showUndoToast, UNDO_TOAST_DURATION } from "@/components/ui/toast-undo";

// O Toaster é o do app e o sonner é o de verdade (sem mock): o relógio é falso e cada passo anda os
// milissegundos que ele precisa (o sonner entrega o toast ao Toaster num setTimeout(0)).

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

// A saída tem duas etapas em tempos diferentes: um quadro até o sonner marcar o toast como removido e,
// só depois de o React rodar o efeito, os 200ms até ele sair do DOM. Cada etapa pede o seu `advance`.
async function leave() {
  await advance(50);
  await advance(300);
}

async function show(options: Parameters<typeof showUndoToast>[0]) {
  let id: string | number = "";
  act(() => {
    id = showUndoToast(options);
  });
  await advance(1);
  return id;
}

function undoButton(name = "Desfazer"): HTMLElement {
  return screen.getByRole("button", { name });
}

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.classList.add("dark");
  render(<Toaster />);
});

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  document.documentElement.classList.remove("dark");
});

describe("showUndoToast", () => {
  it("mostra a mensagem e o botão 'Desfazer' e devolve o id do toast", async () => {
    const id = await show({ message: "Observação excluída.", onUndo: vi.fn() });

    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();
    expect(undoButton()).toBeInTheDocument();
    expect(id).toEqual(expect.any(String));
  });

  it("o rótulo do botão é configurável", async () => {
    await show({
      message: "Item removido.",
      onUndo: vi.fn(),
      undoLabel: "Restaurar",
    });

    expect(undoButton("Restaurar")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
  });

  it("clicar em 'Desfazer' chama onUndo uma vez e fecha o toast", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });

    fireEvent.click(undoButton());
    await leave();

    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
  });

  it("um segundo clique no mesmo toast não desfaz de novo", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });
    const button = undoButton();

    fireEvent.click(button);
    fireEvent.click(button);

    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it("sem tocar em nada dura 7s: 6999ms ainda está na tela e depois some", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });

    await advance(UNDO_TOAST_DURATION - 2);
    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();

    await advance(1);
    await advance(400);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).not.toHaveBeenCalled();
  });

  it("com o foco no botão o toast não expira nunca (WCAG 2.2.1)", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });

    fireEvent.focus(undoButton());
    await advance(60_000);

    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();
    expect(undoButton()).toBeInTheDocument();
  });

  it("ao sair do botão volta a contar 7s inteiros", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });
    fireEvent.focus(undoButton());
    await advance(20_000);

    fireEvent.blur(undoButton());
    await advance(UNDO_TOAST_DURATION - 100);
    expect(screen.getByText("Observação excluída.")).toBeInTheDocument();

    await advance(100);
    await advance(400);
    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
  });

  it("foco e blur reemitem o mesmo toast (nada de segundo toast na tela)", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });

    fireEvent.focus(undoButton());
    await advance(1);
    fireEvent.blur(undoButton());
    await advance(1);

    expect(screen.getAllByText("Observação excluída.")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Desfazer" })).toHaveLength(1);
  });

  it("depois do clique, o blur do botão que saiu não recria o toast", async () => {
    const onUndo = vi.fn();
    await show({ message: "Observação excluída.", onUndo });
    const button = undoButton();

    fireEvent.focus(button);
    fireEvent.click(button);
    fireEvent.blur(button);
    await leave();

    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it("se o toast foi dispensado por fora, o blur não o recria e 'Desfazer' não vale mais", async () => {
    const onUndo = vi.fn();
    const id = await show({ message: "Observação excluída.", onUndo });
    const button = undoButton();
    fireEvent.focus(button);

    act(() => {
      toast.dismiss(id);
    });
    await advance(1000);
    fireEvent.blur(button);
    await advance(1000);

    expect(screen.queryByText("Observação excluída.")).not.toBeInTheDocument();
    expect(onUndo).not.toHaveBeenCalled();
  });

  it("dois toasts de desfazer são independentes (ids diferentes; desfazer um não mexe no outro)", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const idA = await show({ message: "Primeira.", onUndo: first });
    const idB = await show({ message: "Segunda.", onUndo: second });
    expect(idA).not.toBe(idB);

    const buttons = screen.getAllByRole("button", { name: "Desfazer" });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0] as HTMLElement);

    const onlyOne = [first, second].filter((fn) => fn.mock.calls.length === 1);
    expect(onlyOne).toHaveLength(1);
  });

  it("mensagem longa aparece inteira", async () => {
    const message = "Observação do item excluída com sucesso. "
      .repeat(6)
      .trim();
    await show({ message, onUndo: vi.fn() });

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(undoButton()).toBeInTheDocument();
  });

  it("o botão só tem texto (nome acessível = o rótulo) e é um button de formulário que não envia nada", async () => {
    await show({ message: "Observação excluída.", onUndo: vi.fn() });

    expect(undoButton()).toHaveAttribute("type", "button");
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/toast-undo.test.tsx`
Expected: FAIL com `Failed to resolve import "@/components/ui/toast-undo"` (o módulo não existe).

- [ ] **Step 7: Implementar `showUndoToast`**

Crie `src/components/ui/toast-undo.tsx`. O botão é nosso (o `action` do sonner aceita um nó); o sonner não fecha o toast no
clique de um nó, então o `undo` chama `toast.dismiss`. No foco o toast é reemitido com o mesmo `id` e `duration:
Infinity` (o sonner atualiza o toast existente em vez de criar outro); no blur volta a 7000. `settled` e `isActive`
impedem que um blur tardio (depois do clique, de um `toast.dismiss` por fora ou de o relógio vencer) recrie um toast que
já saiu: depois de `toast.dismiss(id)` o sonner trata um `toast(...)` com o mesmo id como toast novo.

```tsx
"use client";

import { toast } from "sonner";

// Toast com "Desfazer" (D, T13/PD-E5). Dura 7s (WCAG 2.2.1: quem usa teclado ou leitor de tela precisa de
// tempo para chegar ao botão); no hover o próprio sonner pausa o relógio. No foco do botão o toast é
// reemitido com o mesmo `id` e `duration: Infinity` (nunca expira com o foco nele); no blur volta aos 7s.
export const UNDO_TOAST_DURATION = 7000;

let sequence = 0;

export function showUndoToast({
  message,
  onUndo,
  undoLabel = "Desfazer",
}: {
  message: string;
  onUndo: () => void;
  undoLabel?: string;
}): string | number {
  sequence += 1;
  const id = `undo-toast-${sequence}`;
  // O toast saiu (clique em "Desfazer", fim do tempo, arrasto ou `toast.dismiss`): um blur tardio não o recria.
  let settled = false;

  const isActive = () => toast.getToasts().some((entry) => entry.id === id);

  const emit = (duration: number) => {
    toast.success(message, {
      id,
      duration,
      onDismiss: () => {
        settled = true;
      },
      onAutoClose: () => {
        settled = true;
      },
      action: (
        <button
          type="button"
          className="-mr-2 h-9 rounded-full px-3 font-heading text-[14px] font-bold underline underline-offset-4 outline-none hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-foreground focus-visible:outline-solid max-md:h-11"
          onClick={undo}
          onFocus={() => hold(true)}
          onBlur={() => hold(false)}
        >
          {undoLabel}
        </button>
      ),
    });
  };

  function hold(holding: boolean) {
    if (settled || !isActive()) return;
    emit(holding ? Number.POSITIVE_INFINITY : UNDO_TOAST_DURATION);
  }

  function undo() {
    if (settled) return;
    settled = true;
    onUndo();
    toast.dismiss(id);
  }

  emit(UNDO_TOAST_DURATION);
  return id;
}
```

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/sonner.test.tsx src/components/ui/toast-undo.test.tsx`
Expected: PASS, 24 casos (11 + 13).

- [ ] **Step 9: Documentar o sonner no `library-docs.md`**

Em `.context/library-docs.md`, antes de `## Como adicionar uma biblioteca nova`, acrescente a seção (a anterior é a §23):

````markdown
## 24. Sonner (`sonner` 2.0.8) · toast da Passagem de turno (D)

Decisão: `architecture.md` (PD-E4 e PD-E5, 2026-12-01) e a spec de 2026-12-01 §4.3. Um `<Toaster />` só, no `RootLayout`
(`src/components/ui/sonner.tsx`). Quem dispara usa `toast.success(...)` ou `toast.error(...)` de `sonner`, ou
`showUndoToast` (`src/components/ui/toast-undo.tsx`) quando há "Desfazer". A verdade da API é o
`node_modules/sonner/dist/index.d.ts` e o `index.mjs` instalados (a doc do site pode estar à frente).

- **Estilo.** A pílula é do projeto (48px, `--primary`, `--shadow-toast`); a entrada, a saída, o arrasto e o empilhamento
  continuam os do sonner (o CSS dele, `styles.css`, já desliga transição e animação com `prefers-reduced-motion`). O
  CSS do sonner tem especificidade maior que a de uma classe (`[data-sonner-toast][data-styled=true]`): as
  `classNames` do `toastOptions` levam `!` nas propriedades que ele também declara (`h-auto!`, `rounded-[24px]!`,
  `py-2!`, `shadow-toast!`, `text-[15px]!`). As cores vão pelas variáveis `--normal-bg`, `--normal-text`,
  `--normal-border` e `--border-radius` no `style` do `Toaster`: o `style` inline vence as regras por tema do sonner.
  O erro troca para `bg-danger! text-danger-foreground!` pela `classNames.error`.
- **Deslocamento por variável.** `offset` e `mobileOffset` aceitam string por lado: `{ bottom: "var(--toast-offset, 24px)" }`
  (o sonner a copia para `--offset-bottom` e `--mobile-offset-bottom`; lado omitido cai em 24, ou 16 no celular). A
  barra fixa da Passagem de turno grava `--toast-offset: 96px` no `<html>` depois da hidratação e o apaga ao sumir
  (`ToastOffsetMarker`, `ui-registry.md`): o `Toaster` é global e fica fora do `@container/main`, então a variável é o
  único elo. O sonner corta para o layout de celular em 600px; entre 601 e 859 o deslocamento é o do desktop, o
  mesmo.
- **Ação.** `action` aceita um `ReactNode` (`isValidElement(toast.action)`): o "Desfazer" é um botão nosso, e o sonner
  não fecha o toast no clique de um nó (o `undo` chama `toast.dismiss(id)`). O objeto `{ label, onClick }` do sonner
  fecha sozinho, mas não aceita as nossas classes de foco e de alvo de toque (44px no celular).
- **Duração e pausa.** `duration` do toast vence a do `Toaster` (2600ms; com ação, 7000). `Infinity` desliga o relógio.
  O sonner pausa o relógio com o ponteiro sobre o toast e com a aba escondida; o foco não pausa: por isso o
  `showUndoToast` reemite o toast com o mesmo `id` e `duration: Infinity` no foco do botão e com 7000 no blur
  (WCAG 2.2.1). Reemitir com o `id` de um toast ativo o atualiza; depois de `toast.dismiss(id)` um novo `toast(...)` com
  o mesmo `id` cria outro: confira `toast.getToasts()` (só os ativos) antes de reemitir de um evento tardio.
- **Texto.** `containerAriaLabel="Notificações"` (o padrão é inglês); nenhum botão de fechar. O ícone de sucesso é o
  círculo de 24 com o check de 13; o de erro é o `CircleAlert`.
- **Testes.** O `<ol data-sonner-toaster>` só existe com toast na tela. O sonner entrega o toast ao `Toaster` num
  `setTimeout(0)` (com `vi.useFakeTimers()`, ande 1ms) e a saída tem duas etapas (um quadro de `requestAnimationFrame`,
  o efeito do React e 200ms): dois `advance`, cada um dentro de `act`. Teste de tela que dispara toast mocka
  `sonner` (`vi.mock("sonner", ...)`) ou, se usa `showUndoToast`, `@/components/ui/toast-undo`. Fundo, cor, sombra, altura
  de 48 e o 24 ou 96 de distância da borda se provam por estilo calculado no E2E.
````

- [ ] **Step 10: Atualizar o `ui-registry.md`**

Em `.context/ui-registry.md`, na entrada `### Sonner (Toaster)`, troque a linha `Usa` e acrescente ao `Histórico`; logo
depois da entrada (antes de `### Avatar`) crie `### showUndoToast`.

Edit 1 (`old_string` → `new_string`):

```text
- **Usa:** tokens `popover`, `border`.
```
```text
- **Usa:** tokens `primary`, `primary-foreground`, `danger`, `danger-foreground`, `shadow-toast` (a pílula; ver o Histórico de 2026-12-01); `useTheme`.
```

Edit 2: ao fim da linha `- **Histórico:**` da entrada (depois de `2026-11-27 — fix(tema): o tema vem do \`useTheme\` próprio (sem \`next-themes\`).`), acrescente:

```text
 2026-12-01 — Passagem de turno refeita (Task 7, PD-E5): toast em pílula para o app inteiro: 48px de altura mínima, `--primary`/`--primary-foreground`, padding `0 20px 0 14px`, gap 10, Satoshi 700 15, `--shadow-toast`, centrado na janela embaixo (`position="bottom-center"`), a `var(--toast-offset, 24px)` da borda (a barra fixa grava 96px, `ToastOffsetMarker`), 2600ms sem ação; sucesso com o círculo de 24 e o check de 13; erro em `--danger`/`--danger-foreground` com `CircleAlert`; região `aria-label` "Notificações". Entrada, saída e arrasto continuam os do sonner (`prefers-reduced-motion` já desliga as transições no CSS dele). As telas do admin e das solicitações passam a ver o toast novo: a legibilidade mede as duas, e os pares de Passagens e do Início rodam de novo no passe de pixel. Desvio declarado: pelo CSS do sonner, não por Motion.
```

Edit 3: depois do fim da entrada `Sonner (Toaster)` (a linha em branco antes de `### Avatar`), insira:

```text
### showUndoToast
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/ui/toast-undo.tsx` (`"use client"`)
- **Propósito:** o toast com "Desfazer" (hoje, "Observação excluída." da Passagem de turno; a F e a G reusam).
- **Como funciona:** `showUndoToast({ message, onUndo, undoLabel? = "Desfazer" })` devolve o id do toast. Mostra um `toast.success` de 7000ms (`UNDO_TOAST_DURATION`) com um botão nosso no `action` (underline, Satoshi 14/700, 36px e 44px abaixo de 860, foco por contorno interno). Clicar chama `onUndo` uma vez e fecha o toast. O sonner pausa o relógio no hover; no foco do botão o toast é reemitido com o mesmo `id` e `duration: Infinity` (nunca expira com o foco nele, WCAG 2.2.1) e no blur volta aos 7000. Um blur tardio (depois do clique, de `toast.dismiss` por fora ou do fim do tempo) não recria o toast (`settled` e `toast.getToasts()`).
- **Usa:** `toast` do `sonner`, `Toaster` (`ui/sonner.tsx`), tokens `primary-foreground`, `primary`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 7, T13/PD-E5).
```

- [ ] **Step 11: Conferir formato, tipos, lint e os guardas**

Run: `bunx biome check --write src/components/ui/sonner.tsx src/components/ui/sonner.test.tsx src/components/ui/toast-undo.tsx src/components/ui/toast-undo.test.tsx`
Expected: nenhuma pendência (o código acima já está no formato do Biome).

Run: `bun run check-types && bun run lint`
Expected: sem erro.

Run: `bunx vitest run src/components/ui/sonner.test.tsx src/components/ui/toast-undo.test.tsx src/app/themeTokens.test.ts src/app/rawColors.test.ts src/app/motionUsage.test.ts src/app/mutedBackground.test.ts test/uiRegistryDoc.test.ts`
Expected: PASS. Se o `themeTokens.test.ts` acusar `components/ui/sonner.tsx: shadow-toast!` (ou `bg-danger!`, `text-danger-foreground!`), a Task 5 não está no código: pare e rode a 5 antes.

- [ ] **Step 12: Commit**

Grave a mensagem com a ferramenta Write em `.git/sdd/visual-passagem-de-turno/msg-task-7.txt`:

```text
feat(ui): toast em pílula e showUndoToast com Desfazer

O Toaster passa a ser a pílula de 48px do protótipo da Passagem de turno
(sucesso em primary, erro em danger com CircleAlert), centrada embaixo, a
var(--toast-offset, 24px) da borda e com 2,6s de duração. showUndoToast
mostra "Desfazer" por 7s, sem expirar enquanto o botão tem o foco e sem
recriar o toast depois que ele saiu. Documenta o sonner no library-docs e
no ui-registry. Passe de pixel: rodar de novo os pares das telas que usam
toast (Passagens e Início).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/sonner.tsx src/components/ui/sonner.test.tsx src/components/ui/toast-undo.tsx src/components/ui/toast-undo.test.tsx .context/library-docs.md .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-7.txt`
Expected: commit criado (o `pre-commit` roda o `check-names` e o `commit-msg` confere a mensagem; um achado é texto a trocar).

> **Nota da montagem:** (1) `toast-undo.tsx` exporta também `export function dismissUndoToast(id: string | number): void` (chama `toast.dismiss(id)`), com teste. (2) O `themeContrast.test.ts` ganha o par do hover do "Desfazer" (o texto sobre o fundo do hover composto sobre `--primary`), nos dois temas.

---

### Task 8: `RailLayout`, `ToastOffsetMarker` e `TimelineStep`

**Spec:** §4.3, PD-E3, PD-E4 · **Redator:** R3 · **Depende de:** T7

**Files:**
- Create: `src/components/app-shell/TimelineStep.tsx`
- Create: `src/components/app-shell/ToastOffsetMarker.tsx` (`"use client"`)
- Create: `src/components/app-shell/RailLayout.tsx` (sem `"use client"`)
- Create: `src/components/app-shell/stickyAncestors.test.ts` (guarda: nenhum ancestral do conteúdo tem `overflow`)
- Test: `src/components/app-shell/TimelineStep.test.tsx`, `src/components/app-shell/ToastOffsetMarker.test.tsx`, `src/components/app-shell/RailLayout.test.tsx`
- Modify: `.context/ui-registry.md` (três entradas novas)

**Interfaces:**
- Consumes: a variável `--toast-offset` lida pelo `Toaster` da Task 7; o contêiner `@container/main` do `src/app/(app)/layout.tsx`; `DashedTile` (só no teste do marcador); `cn` (`import { cn } from "cn"`).
- Produces:
  ```ts
  // src/components/app-shell/RailLayout.tsx (sem "use client")
  export function RailLayout(props: {
    children: ReactNode;             // a coluna principal (data-slot="main")
    rail?: ReactNode;                // <aside data-slot="rail">
    bar?: ReactNode;                 // <div data-slot="bar"> (só abaixo de 1080 de área útil; sticky; mt-5)
    railBelow?: "hide" | "stack";    // padrão "hide"
    className?: string;
  }): JSX.Element;
  // src/components/app-shell/ToastOffsetMarker.tsx ("use client")
  export const TOAST_OFFSET_VAR = "--toast-offset";
  export const TOAST_OFFSET_WITH_BAR = "96px";
  export function ToastOffsetMarker(): JSX.Element; // <span hidden data-slot="toast-offset-marker">; o RailLayout a põe dentro da região bar
  // src/components/app-shell/TimelineStep.tsx
  export function TimelineStep(props: { marker: ReactNode; children: ReactNode; last?: boolean; className?: string }): JSX.Element; // um <li>
  ```
  Ajustes que quem usa faz por `className` do `TimelineStep` (o `cn` resolve o conflito): `gap-3` (entrega, 12) no lugar do
  `gap-3.5` (14, correções) e `pb-[18px]` (entrega) no lugar do `pb-4`. Rail e barra aparecem os dois no jsdom (sem CSS):
  os testes de quem usa o `RailLayout` escopam por `within(document.querySelector('[data-slot="rail"]'))` e `[data-slot="bar"]`.

**Testes existentes que mudam:** nenhum. O `HandoverForm` e o `HandoverDetail` só passam a usar o `RailLayout` nas
Tasks 13 e 15 (e mudam os testes lá). O jsdom não tem `ResizeObserver`: o `ToastOffsetMarker` confere
`typeof ResizeObserver === "undefined"` e não faz nada, então os testes dos formulários não precisam de stub.

- [ ] **Step 1: Escrever a guarda do `sticky` (passa já)**

A regra da spec §4.3 ("a primeira tarefa confere que nenhum ancestral do `SidebarInset` tem `overflow` diferente de
`visible`") vira um teste que lê as classes do `<html>`/`<body>`, do wrapper do `SidebarProvider`, do `SidebarInset` e dos
dois contêineres do layout do app. Conferido hoje: nenhum tem `overflow`. Crie `src/components/app-shell/stickyAncestors.test.ts`:

```ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// O rail e a barra do RailLayout são `sticky`. `position: sticky` não gruda se QUALQUER ancestral tem
// `overflow` diferente de `visible` (hidden, auto, scroll, clip). Os ancestrais do conteúdo são o <html>,
// o <body>, o wrapper do SidebarProvider, o SidebarInset e os dois contêineres do layout do app: esta
// guarda lê as classes deles e falha se alguém puser `overflow-*`, antes de o E2E descobrir tarde.

const OVERFLOW = /\boverflow(?:-[xy])?-(?:hidden|auto|scroll|clip)\b/;

function read(path: string): string {
  return readFileSync(path, "utf8");
}

describe("ancestrais do conteúdo (sticky do RailLayout)", () => {
  it("o layout do app (SidebarInset e os dois contêineres) não tem overflow", () => {
    expect(read("src/app/(app)/layout.tsx")).not.toMatch(OVERFLOW);
  });

  it("o layout raiz (<html> e <body>) não tem overflow", () => {
    expect(read("src/app/layout.tsx")).not.toMatch(OVERFLOW);
  });

  it("o wrapper do SidebarProvider e o SidebarInset não têm overflow", () => {
    const sidebar = read("src/components/ui/sidebar.tsx");
    const wrapper = sidebar.match(/"group\/sidebar-wrapper[^"]*"/)?.[0];
    const inset = sidebar.match(/function SidebarInset[\s\S]*?\n}\n/)?.[0];

    expect(wrapper, "wrapper do SidebarProvider não encontrado").toBeDefined();
    expect(inset, "SidebarInset não encontrado").toBeDefined();
    expect(wrapper).not.toMatch(OVERFLOW);
    expect(inset).not.toMatch(OVERFLOW);
  });

  it("o CSS global não põe overflow em html nem em body", () => {
    const css = read("src/app/globals.css");
    const rules = [...css.matchAll(/(?:^|\n)\s*(html|body)\s*\{[^}]*\}/g)].map(
      (match) => match[0],
    );

    for (const rule of rules) {
      expect(rule).not.toMatch(
        /overflow(?:-[xy])?\s*:\s*(?:hidden|auto|scroll|clip)/,
      );
    }
  });

  it("a própria guarda enxerga um overflow (a regex não é vazia)", () => {
    expect(OVERFLOW.test('className="flex overflow-hidden"')).toBe(true);
    expect(OVERFLOW.test('className="overflow-x-auto"')).toBe(true);
    expect(OVERFLOW.test('className="overflow-visible"')).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar a guarda**

Run: `bunx vitest run src/components/app-shell/stickyAncestors.test.ts`
Expected: PASS (5 casos). É o estado de hoje; o teste existe para falhar no dia em que alguém puser `overflow-hidden` no
layout. Prova de que ele enxerga: o último caso testa a própria regex.

- [ ] **Step 3: Escrever o teste do `TimelineStep` (falha)**

Crie `src/components/app-shell/TimelineStep.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DashedTile } from "@/components/app-shell/DashedTile";
import { TimelineStep } from "@/components/app-shell/TimelineStep";

function line(item: HTMLElement): HTMLElement | null {
  return item.querySelector<HTMLElement>('[data-slot="timeline-line"]');
}

describe("TimelineStep", () => {
  it("é um item de lista com o marcador e o conteúdo", () => {
    render(
      <ol>
        <TimelineStep marker={<span data-testid="marker" />}>
          <p>Entregue por Bruno Teste.</p>
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByTestId("marker")).toBeInTheDocument();
    expect(
      within(item).getByText("Entregue por Bruno Teste."),
    ).toBeInTheDocument();
  });

  it("passo que não é o último leva a linha vertical de 2px, decorativa", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>A</TimelineStep>
        <TimelineStep marker={<span />} last>
          B
        </TimelineStep>
      </ol>,
    );

    const [first] = screen.getAllByRole("listitem");
    const drawn = line(first as HTMLElement);
    expect(drawn).toHaveAttribute("aria-hidden", "true");
    expect(drawn).toHaveClass("w-0.5", "flex-1", "bg-border");
  });

  it("o último passo não tem linha nem respiro embaixo", () => {
    render(
      <ol>
        <TimelineStep marker={<span />} last>
          Último
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(line(item)).toBeNull();
    expect(item).toHaveClass("pb-0");
    expect(item).not.toHaveClass("pb-4");
  });

  it("três passos: duas linhas, e a última não existe", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>1</TimelineStep>
        <TimelineStep marker={<span />}>2</TimelineStep>
        <TimelineStep marker={<span />} last>
          3
        </TimelineStep>
      </ol>,
    );

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => line(item) !== null)).toEqual([
      true,
      true,
      false,
    ]);
    expect(
      document.querySelectorAll('[data-slot="timeline-line"]'),
    ).toHaveLength(2);
  });

  it("um passo só (sem last) ainda desenha a linha; quem sabe que é o último passa last", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>Único</TimelineStep>
      </ol>,
    );

    expect(line(screen.getByRole("listitem"))).not.toBeNull();
  });

  it("o espaçamento padrão é gap 14 e respiro de 16; className troca os dois sem duplicar", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>Padrão</TimelineStep>
        <TimelineStep marker={<span />} className="gap-3 pb-[18px]">
          Entrega
        </TimelineStep>
      </ol>,
    );

    const [standard, custom] = screen.getAllByRole("listitem");
    expect(standard).toHaveClass("gap-3.5", "pb-4");
    expect(custom).toHaveClass("gap-3", "pb-[18px]");
    expect(custom).not.toHaveClass("gap-3.5");
    expect(custom).not.toHaveClass("pb-4");
  });

  it("aceita o DashedTile como marcador (o recebimento que ainda não houve)", () => {
    render(
      <ol>
        <TimelineStep marker={<DashedTile size={40} />} last>
          Aguardando recebimento.
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(item.querySelector('[class*="border-dashed"]')).not.toBeNull();
    expect(
      within(item).getByText("Aguardando recebimento."),
    ).toBeInTheDocument();
  });

  it("texto longo quebra dentro da coluna do conteúdo (min-w-0) e não empurra o marcador", () => {
    const long = "Nome muito longo ".repeat(20).trim();
    render(
      <ol>
        <TimelineStep marker={<span data-testid="marker" />}>
          {long}
        </TimelineStep>
      </ol>,
    );

    expect(screen.getByText(long)).toHaveClass("min-w-0", "flex-1");
    expect(screen.getByTestId("marker").parentElement).toHaveClass("flex-none");
  });

  it("conteúdo vazio não quebra o passo", () => {
    render(
      <ol>
        <TimelineStep marker={<span />}>{null}</TimelineStep>
      </ol>,
    );

    expect(screen.getByRole("listitem")).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/TimelineStep.test.tsx`
Expected: FAIL com `Failed to resolve import "@/components/app-shell/TimelineStep"`.

- [ ] **Step 5: Implementar o `TimelineStep`**

Crie `src/components/app-shell/TimelineStep.tsx`. A linha mora na coluna do marcador (`flex-col`, `flex-1`, `mt-1 -mb-1`):
ela começa 4px abaixo do marcador e termina 4px abaixo do conteúdo, como no protótipo (`top: marcador+4`, `bottom: -4`); o
respiro até o próximo marcador é o `pb-4` do `<li>`.

```tsx
import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * Um passo de linha do tempo (`<li>`; quem usa envolve em `<ol>`): o marcador (avatar ou `DashedTile`) à
 * esquerda, a linha vertical de 2px em `--border` descendo do marcador até o próximo passo e o conteúdo à
 * direita. O último passo (`last`) não tem linha nem respiro embaixo. A linha é decorativa (`aria-hidden`).
 *
 * Medidas do protótipo: gap marcador-texto 14 (correções) ou 12 (entrega: `className="gap-3"`), respiro
 * embaixo 16 (entrega: `pb-[18px]`), a linha começa 4px abaixo do marcador e termina 4px abaixo do
 * conteúdo, o texto desce 2px do topo do marcador.
 */
export function TimelineStep({
  marker,
  children,
  last = false,
  className,
}: {
  marker: ReactNode;
  children: ReactNode;
  last?: boolean;
  className?: string;
}) {
  return (
    <li
      data-slot="timeline-step"
      className={cn("flex gap-3.5", last ? "pb-0" : "pb-4", className)}
    >
      <div className="flex flex-none flex-col items-center">
        {marker}
        {!last && (
          <span
            aria-hidden="true"
            data-slot="timeline-line"
            className="mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border"
          />
        )}
      </div>
      <div className="min-w-0 flex-1 pt-0.5">{children}</div>
    </li>
  );
}
```

- [ ] **Step 6: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/TimelineStep.test.tsx`
Expected: PASS, 9 casos.

- [ ] **Step 7: Escrever o teste do `ToastOffsetMarker` (falha)**

Crie `src/components/app-shell/ToastOffsetMarker.test.tsx`. O jsdom não tem `ResizeObserver`: o stub guarda quem foi
observado e o teste dispara a medida (`fire`), no formato `{ contentRect }` do navegador.

```tsx
import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  TOAST_OFFSET_VAR,
  TOAST_OFFSET_WITH_BAR,
  ToastOffsetMarker,
} from "@/components/app-shell/ToastOffsetMarker";

type Entry = { contentRect: { width: number; height: number } };

// O jsdom não tem ResizeObserver: o stub guarda quem foi observado e deixa o teste disparar a medida.
let observers: FakeObserver[] = [];

class FakeObserver {
  observed: Element[] = [];
  disconnected = false;
  constructor(private readonly callback: (entries: Entry[]) => void) {
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  disconnect() {
    this.disconnected = true;
  }
  unobserve() {}
  fire(...boxes: { width: number; height: number }[]) {
    this.callback(boxes.map((contentRect) => ({ contentRect })));
  }
}

function offset(): string {
  return document.documentElement.style.getPropertyValue(TOAST_OFFSET_VAR);
}

function mountInBar() {
  return render(
    <div data-testid="bar">
      <ToastOffsetMarker />
    </div>,
  );
}

beforeEach(() => {
  observers = [];
  vi.stubGlobal("ResizeObserver", FakeObserver);
  document.documentElement.style.removeProperty(TOAST_OFFSET_VAR);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.style.removeProperty(TOAST_OFFSET_VAR);
});

describe("ToastOffsetMarker", () => {
  it("observa a caixa do pai (a barra) e não grava nada antes da primeira medida", () => {
    const view = mountInBar();

    expect(observers).toHaveLength(1);
    expect(observers[0]?.observed).toEqual([view.getByTestId("bar")]);
    expect(offset()).toBe("");
  });

  it("barra com caixa: o toast sobe para 96px", () => {
    mountInBar();

    observers[0]?.fire({ width: 358, height: 64 });

    expect(TOAST_OFFSET_WITH_BAR).toBe("96px");
    expect(offset()).toBe("96px");
  });

  it("barra escondida (caixa 0×0, o display:none do desktop largo): a variável é apagada", () => {
    mountInBar();
    observers[0]?.fire({ width: 358, height: 64 });

    observers[0]?.fire({ width: 0, height: 0 });

    expect(offset()).toBe("");
  });

  it("altura 0 ou largura 0 sozinhas também contam como sem caixa", () => {
    mountInBar();

    observers[0]?.fire({ width: 358, height: 0 });
    expect(offset()).toBe("");
    observers[0]?.fire({ width: 0, height: 64 });
    expect(offset()).toBe("");
  });

  it("acompanha o aparece-some-aparece da barra (virar o celular, reabrir a sidebar)", () => {
    mountInBar();

    observers[0]?.fire({ width: 358, height: 64 });
    observers[0]?.fire({ width: 0, height: 0 });
    observers[0]?.fire({ width: 920, height: 64 });

    expect(offset()).toBe("96px");
  });

  it("vale a última medida quando chegam várias juntas", () => {
    mountInBar();

    observers[0]?.fire({ width: 0, height: 0 }, { width: 358, height: 64 });

    expect(offset()).toBe("96px");
  });

  it("sem nenhuma medida na entrega, a variável fica como estava (nada grava)", () => {
    mountInBar();

    observers[0]?.fire();

    expect(offset()).toBe("");
  });

  it("ao desmontar (a troca de rota que entrega o turno) para de observar e o toast desce para 24px", () => {
    const view = mountInBar();
    observers[0]?.fire({ width: 358, height: 64 });
    expect(offset()).toBe("96px");

    view.unmount();

    expect(observers[0]?.disconnected).toBe(true);
    expect(offset()).toBe("");
  });

  it("sem ResizeObserver no ambiente não quebra e não grava nada", () => {
    vi.stubGlobal("ResizeObserver", undefined);

    expect(() => mountInBar()).not.toThrow();
    expect(offset()).toBe("");
  });

  it("no servidor é só um <span hidden>, igual ao primeiro render do cliente (nada de largura no render)", () => {
    const markup = renderToStaticMarkup(<ToastOffsetMarker />);

    expect(markup).toBe(
      '<span hidden="" data-slot="toast-offset-marker"></span>',
    );
    expect(offset()).toBe("");
  });
});
```

- [ ] **Step 8: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/ToastOffsetMarker.test.tsx`
Expected: FAIL com `Failed to resolve import "@/components/app-shell/ToastOffsetMarker"`.

- [ ] **Step 9: Implementar o `ToastOffsetMarker`**

Crie `src/components/app-shell/ToastOffsetMarker.tsx`. Só depois da hidratação (um `useEffect`), observa a caixa do **pai**
(a região `bar` do `RailLayout`) e grava `--toast-offset: 96px` no `<html>` enquanto ela tem largura e altura; com
`display: none` (desktop largo) a caixa é 0×0 e a variável é apagada. Ao desmontar (entregar leva ao resumo, que não tem
barra) a variável também é apagada e o toast desce para 24px. No servidor e no primeiro render do cliente é o mesmo
`<span hidden>`: nada de largura no render.

```tsx
"use client";

import { useEffect, useRef } from "react";

// O Toaster é global e mora fora do `@container/main`: ele lê o deslocamento de baixo de `--toast-offset`
// (ui/sonner.tsx). A barra fixa põe esta marca dentro dela; depois da hidratação a marca observa a caixa
// do pai (a região `bar`) e grava `--toast-offset` no <html> enquanto a barra tem caixa. Com `display:
// none` (desktop largo) a caixa é 0 e a variável é apagada. Nunca decide layout: só lê (PD-E3, PD-E4).
export const TOAST_OFFSET_VAR = "--toast-offset";
export const TOAST_OFFSET_WITH_BAR = "96px";

export function ToastOffsetMarker() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = ref.current?.parentElement;
    if (!bar || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;

    const observer = new ResizeObserver((entries) => {
      const box = entries.at(-1)?.contentRect;
      const visible = box !== undefined && box.width > 0 && box.height > 0;
      if (visible)
        root.style.setProperty(TOAST_OFFSET_VAR, TOAST_OFFSET_WITH_BAR);
      else root.style.removeProperty(TOAST_OFFSET_VAR);
    });
    observer.observe(bar);

    return () => {
      observer.disconnect();
      root.style.removeProperty(TOAST_OFFSET_VAR);
    };
  }, []);

  return <span ref={ref} hidden data-slot="toast-offset-marker" />;
}
```

- [ ] **Step 10: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/ToastOffsetMarker.test.tsx`
Expected: PASS, 10 casos.

- [ ] **Step 11: Escrever o teste do `RailLayout` (falha)**

Crie `src/components/app-shell/RailLayout.test.tsx`. No jsdom, sem o CSS do Tailwind, o rail e a barra aparecem os dois:
os testes provam a estrutura, as regiões, a ordem no DOM, o escopo por `within` e as classes que carregam o contrato; "só um
dos dois visível a 390, 1280 e 1440" e o `sticky` de verdade ficam para o E2E (Task 20, `e2e/passagem.spec.ts`).

```tsx
import { render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RailLayout } from "@/components/app-shell/RailLayout";

// O jsdom não tem o CSS do Tailwind: o rail e a barra aparecem os dois. Aqui se prova a estrutura, as
// regiões (`data-slot`), a ordem no DOM e as classes que carregam o contrato; "só um dos dois visível a
// 390, 1280 e 1440" e o `sticky` de verdade se provam por estilo calculado no E2E (e2e/passagem.spec.ts).

function region(slot: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!element) throw new Error(`região ${slot} ausente`);
  return element;
}

describe("RailLayout", () => {
  it("põe os filhos na coluna principal", () => {
    render(
      <RailLayout>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(within(region("main")).getByText("coluna")).toBeInTheDocument();
  });

  it("sem rail e sem barra só existe a coluna principal", () => {
    render(
      <RailLayout>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(document.querySelector('[data-slot="rail"]')).toBeNull();
    expect(document.querySelector('[data-slot="bar"]')).toBeNull();
    expect(
      document.querySelector('[data-slot="toast-offset-marker"]'),
    ).toBeNull();
  });

  it("rail e barra nulos ou falsos (a condição de quem usa deu falso) não criam região vazia", () => {
    render(
      <RailLayout rail={null} bar={false}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(document.querySelector('[data-slot="rail"]')).toBeNull();
    expect(document.querySelector('[data-slot="bar"]')).toBeNull();
    expect(
      document.querySelector('[data-slot="toast-offset-marker"]'),
    ).toBeNull();
  });

  it("o rail vai num <aside data-slot=rail> depois da coluna principal", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    const rail = region("rail");
    expect(rail.tagName).toBe("ASIDE");
    expect(within(rail).getByText("rail")).toBeInTheDocument();
    expect(
      region("main").compareDocumentPosition(rail) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("a grade é minmax(0,1fr) + 340px a partir de 1080 de área útil e uma coluna abaixo", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    const grid = region("main").parentElement;
    expect(grid).toHaveClass(
      "grid",
      "grid-cols-1",
      "gap-5",
      "@min-[1080px]/main:grid-cols-[minmax(0,1fr)_340px]",
    );
    expect(region("main")).toHaveClass("min-w-0");
  });

  it("o rail fica sticky a 20px do topo, no alto da linha, só com a área útil largura", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail")).toHaveClass(
      "@min-[1080px]/main:sticky",
      "@min-[1080px]/main:top-5",
      "@min-[1080px]/main:self-start",
    );
  });

  it("railBelow padrão é 'hide': abaixo de 1080 o rail some por CSS (container query), não por JS", () => {
    render(
      <RailLayout rail={<p>rail</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail")).toHaveClass("@max-[1079px]/main:hidden");
  });

  it("railBelow='stack': o rail continua visível abaixo de 1080 (desce para o fim)", () => {
    render(
      <RailLayout rail={<p>rail</p>} railBelow="stack">
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail")).not.toHaveClass("@max-[1079px]/main:hidden");
  });

  it("a barra é filha em fluxo, depois da grade, sticky, com margem de 20 e só abaixo de 1080", () => {
    render(
      <RailLayout rail={<p>rail</p>} bar={<p>barra</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    const bar = region("bar");
    const grid = region("main").parentElement as HTMLElement;
    expect(within(bar).getByText("barra")).toBeInTheDocument();
    expect(bar.parentElement).toBe(grid.parentElement);
    expect(
      grid.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(bar).toHaveClass(
      "sticky",
      "mt-5",
      "bottom-3",
      "md:bottom-5",
      "@min-[1080px]/main:hidden",
    );
  });

  it("a barra leva a marca do deslocamento do toast dentro dela (e só ela)", () => {
    render(
      <RailLayout bar={<p>barra</p>}>
        <p>coluna</p>
      </RailLayout>,
    );

    expect(
      region("bar").querySelector('[data-slot="toast-offset-marker"]'),
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('[data-slot="toast-offset-marker"]'),
    ).toHaveLength(1);
  });

  it("o mesmo botão no rail e na barra: cada região acha o seu e o documento tem os dois", () => {
    render(
      <RailLayout
        rail={<button type="button">Entregar turno</button>}
        bar={<button type="button">Entregar turno</button>}
      >
        <p>coluna</p>
      </RailLayout>,
    );

    expect(
      screen.getAllByRole("button", { name: "Entregar turno" }),
    ).toHaveLength(2);
    expect(
      within(region("rail")).getAllByRole("button", { name: "Entregar turno" }),
    ).toHaveLength(1);
    expect(
      within(region("bar")).getAllByRole("button", { name: "Entregar turno" }),
    ).toHaveLength(1);
  });

  it("className vai na raiz sem apagar a coluna", () => {
    render(
      <RailLayout className="pt-4">
        <p>coluna</p>
      </RailLayout>,
    );

    expect(region("rail-layout")).toHaveClass("flex", "flex-col", "pt-4");
  });

  it("renderiza no servidor sem window (sem largura medida no render): o mesmo HTML sempre", () => {
    const tree = (
      <RailLayout rail={<p>rail</p>} bar={<p>barra</p>}>
        <p>coluna</p>
      </RailLayout>
    );

    const first = renderToStaticMarkup(tree);

    expect(first).toBe(renderToStaticMarkup(tree));
    expect(first).toContain('data-slot="rail"');
    expect(first).toContain('data-slot="bar"');
    expect(first).toContain('hidden=""');
  });
});
```

- [ ] **Step 12: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/RailLayout.test.tsx`
Expected: FAIL com `Failed to resolve import "@/components/app-shell/RailLayout"`.

- [ ] **Step 13: Implementar o `RailLayout`**

Crie `src/components/app-shell/RailLayout.tsx` (Server Component: sem `"use client"`, importa o `ToastOffsetMarker`, que é client). Os
cortes são da área útil (`@container/main`, que inclui o padding de 40): `@min-[1080px]/main` e `@max-[1079px]/main`
são complementares. `rail` e `bar` falsos (`null`, `false`) não criam região vazia. O gap da coluna principal é 16 (spec
§6.1: gap 16 entre cartões); o gap entre colunas é 20 e entre os cartões do rail, 16.

```tsx
import { cn } from "cn";
import type { ReactNode } from "react";

import { ToastOffsetMarker } from "@/components/app-shell/ToastOffsetMarker";

/**
 * Grade da coluna principal com o rail (Passagem de turno: Preenchendo, Resumo e as duas correções).
 *
 * Decide tudo por CSS, em container query do `@container/main` (a área útil, que inclui o padding de 40):
 * com a área útil a partir de 1080 a grade é `minmax(0,1fr) 340px`, o rail fica `sticky top-5` e a barra
 * some; abaixo, uma coluna: o rail some (`hide`) ou desce para o fim (`stack`) e a barra aparece. Nada
 * mede largura em JS (hidratação, PD-E3). O rail e a barra existem no DOM nas duas larguras e o que não
 * vale fica com `display: none`, que o tira da árvore de acessibilidade; no jsdom (sem CSS) os dois
 * aparecem e os testes escopam por `data-slot`.
 *
 * A barra é filha em fluxo, depois da grade, `sticky`: repousa depois do último campo e não o cobre.
 * `sticky` falha com `overflow` diferente de `visible` em qualquer ancestral
 * (`stickyAncestors.test.ts` guarda o layout do app).
 */
export function RailLayout({
  children,
  rail,
  bar,
  railBelow = "hide",
  className,
}: {
  children: ReactNode;
  rail?: ReactNode;
  bar?: ReactNode;
  railBelow?: "hide" | "stack";
  className?: string;
}) {
  return (
    <div data-slot="rail-layout" className={cn("flex flex-col", className)}>
      <div className="grid grid-cols-1 gap-5 @min-[1080px]/main:grid-cols-[minmax(0,1fr)_340px]">
        <div data-slot="main" className="flex min-w-0 flex-col gap-4">
          {children}
        </div>
        {rail ? (
          <aside
            data-slot="rail"
            className={cn(
              "flex min-w-0 flex-col gap-4 @min-[1080px]/main:sticky @min-[1080px]/main:top-5 @min-[1080px]/main:self-start",
              railBelow === "hide" && "@max-[1079px]/main:hidden",
            )}
          >
            {rail}
          </aside>
        ) : null}
      </div>
      {bar ? (
        <div
          data-slot="bar"
          className="sticky bottom-3 z-20 mt-5 md:bottom-5 @min-[1080px]/main:hidden"
        >
          {bar}
          <ToastOffsetMarker />
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 14: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/RailLayout.test.tsx`
Expected: PASS, 13 casos.

- [ ] **Step 15: Registrar no `ui-registry.md`**

Em `.context/ui-registry.md`, logo depois da entrada `### DashedTile` (antes de `### SectorChip`), insira as três entradas
(a guarda `test/uiRegistryDoc.test.ts` não varre `app-shell`, mas o catálogo é a regra anti-duplicação):

```text
### RailLayout
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/RailLayout.tsx` (server-safe, sem `"use client"`; importa o `ToastOffsetMarker`)
- **Propósito:** a grade coluna principal + rail das telas de Passagem de turno (Preenchendo, Resumo, Corrigir e Corrigir com motivo); a E, a F e a G reusam.
- **Como funciona:** props `{ children, rail?, bar?, railBelow? = "hide" | "stack", className? }`. Tudo por container query do `@container/main` (a área útil, que inclui o padding de 40), nada de largura em JS (hidratação, PD-E3): a partir de 1080 a grade é `minmax(0,1fr) 340px` com gap 20 e o rail fica `sticky top-5 self-start`; abaixo, uma coluna: o rail some (`hide`, `@max-[1079px]/main:hidden`) ou desce para o fim (`stack`) e a barra aparece. Regiões `data-slot="main"` (coluna, `gap-4`), `"rail"` (`<aside>`, `gap-4`) e `"bar"`. A barra é filha em fluxo, depois da grade, `sticky` (`bottom-3`, `md:bottom-5`), `mt-5`, `z-20`, escondida a partir de 1080, e leva o `ToastOffsetMarker` sozinha. Rail e barra existem no DOM nas duas larguras (o `display: none` tira o escondido da árvore de acessibilidade): no jsdom os dois aparecem e os testes escopam por `within(data-slot)`. `rail` e `bar` falsos não criam região. `position: sticky` exige que nenhum ancestral tenha `overflow` diferente de `visible`: `stickyAncestors.test.ts` guarda o layout do app.
- **Usa:** `ToastOffsetMarker`, `cn`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 8, PD-E3).

### ToastOffsetMarker
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/ToastOffsetMarker.tsx` (`"use client"`)
- **Propósito:** ligar a barra fixa ao toast global: com a barra visível, o toast sobe de 24px para 96px (PD-E4).
- **Como funciona:** renderiza `<span hidden data-slot="toast-offset-marker">`, igual no servidor e no primeiro render do cliente. Depois da hidratação (`useEffect`), um `ResizeObserver` observa o pai (a região `bar`) e grava `--toast-offset: 96px` (`TOAST_OFFSET_WITH_BAR`) no `<html>` enquanto a caixa tem largura e altura; com `display: none` a caixa é 0×0 e a variável é apagada. Ao desmontar (a troca de rota que entrega o turno) apaga também. Sem `ResizeObserver` (jsdom) não faz nada. Só lê a própria caixa, nunca decide layout. O `Toaster` lê `var(--toast-offset, 24px)`.
- **Usa:** nada além do DOM; `TOAST_OFFSET_VAR`, `TOAST_OFFSET_WITH_BAR`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 8, PD-E4).

### TimelineStep
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/app-shell/TimelineStep.tsx` (server-safe)
- **Propósito:** um passo de linha do tempo: o rail "Entrega" do resumo e as correções (a F reusa no `RequestTimeline`).
- **Como funciona:** props `{ marker, children, last?, className? }`; é um `<li>` (quem usa envolve em `<ol>`). Coluna do marcador (`flex-none`, avatar ou `DashedTile`) com a linha vertical de 2px em `bg-border` (`mt-1 -mb-1 flex-1`, `aria-hidden`, `data-slot="timeline-line"`): começa 4px abaixo do marcador e termina 4px abaixo do conteúdo; o último passo (`last`) não tem linha nem `pb-4`. Conteúdo `min-w-0 flex-1 pt-0.5`. Padrão `gap-3.5` (14, correções) e `pb-4` (16); a entrega passa `className="gap-3 pb-[18px]"` (o `cn` troca, não soma).
- **Usa:** `cn`, token `border`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 8).
```

- [ ] **Step 16: Conferir formato, tipos, lint e guardas**

Run: `bunx biome check --write src/components/app-shell/RailLayout.tsx src/components/app-shell/RailLayout.test.tsx src/components/app-shell/ToastOffsetMarker.tsx src/components/app-shell/ToastOffsetMarker.test.tsx src/components/app-shell/TimelineStep.tsx src/components/app-shell/TimelineStep.test.tsx src/components/app-shell/stickyAncestors.test.ts`
Expected: nenhuma pendência (o código acima já está no formato do Biome).

Run: `bun run check-types && bun run lint`
Expected: sem erro.

Run: `bunx vitest run src/components/app-shell/RailLayout.test.tsx src/components/app-shell/ToastOffsetMarker.test.tsx src/components/app-shell/TimelineStep.test.tsx src/components/app-shell/stickyAncestors.test.ts src/app/themeTokens.test.ts src/app/rawColors.test.ts src/app/motionUsage.test.ts src/app/mutedBackground.test.ts test/uiRegistryDoc.test.ts`
Expected: PASS (37 casos nos quatro arquivos novos, mais os guardas).

- [ ] **Step 17: Commit**

Grave a mensagem com a ferramenta Write em `.git/sdd/visual-passagem-de-turno/msg-task-8.txt`:

```text
feat(app-shell): RailLayout, ToastOffsetMarker e TimelineStep

RailLayout monta a grade coluna principal + rail por container query do
@container/main (rail a partir de 1080, barra fixa abaixo), sem medir
largura em JS. ToastOffsetMarker, dentro da barra, grava --toast-offset
(96px) no <html> enquanto a barra tem caixa, para o toast subir. TimelineStep
é o passo de linha do tempo (marcador, linha de 2px e conteúdo) do rail
"Entrega" e das correções. stickyAncestors.test.ts guarda que nenhum
ancestral do conteúdo tem overflow (o sticky falha com ele).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/app-shell/RailLayout.tsx src/components/app-shell/RailLayout.test.tsx src/components/app-shell/ToastOffsetMarker.tsx src/components/app-shell/ToastOffsetMarker.test.tsx src/components/app-shell/TimelineStep.tsx src/components/app-shell/TimelineStep.test.tsx src/components/app-shell/stickyAncestors.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-8.txt`
Expected: commit criado.

---

### Task 9: Dados do resumo e as artes dos vazios

**Spec:** §5, §6.2 vazios · **Redator:** R4 · **Depende de:** nenhuma

**Files:**
- Modify: `src/features/handovers/summary.ts` (`HandoverSummary` ganha `sectorColor`, `shiftStartsAt`, `shiftEndsAt`, `deliveredById`, `confirmedById`; `SummaryCorrection` ganha `correctedById`; o `select` do setor/turno e o de `loadCorrections` trazem os campos)
- Modify: `src/lib/avatarUrl.ts` (`AVATAR_ART_SEEDS` ganha `"vazio-itens"` e `"vazio-turnos"`)
- Modify: `.context/library-docs.md` (a nota da rota de avatar cita as duas sementes novas)
- Test: `src/features/handovers/summary.test.ts` (bloco novo, PGlite)
- Test: `src/lib/avatarUrl.test.ts`
- Test: `src/app/api/avatar/v1/[seed]/route.test.ts`
- Test (fixture): `src/components/passagens/CorrectionsTimeline.test.tsx` (o `correction()` ganha `correctedById`, senão o `check-types` quebra)

**Interfaces:**
- Consumes: nada de tarefa anterior. Existentes: `findHandoverById`, `userNames` (`loaders.ts`), `fromDbTime` (`@/features/admin/timeOfDay`, "HH:mm:ss" para "HH:mm"), `SectorColor` (`@/features/sectors/colors`).
- Produces (nomes do contrato):
  - `HandoverSummary.sectorColor: SectorColor`, `.shiftStartsAt: string`, `.shiftEndsAt: string` ("HH:mm", o turno atual: sem snapshot de horário, P34/T17), `.deliveredById: string | null`, `.confirmedById: string | null`.
  - `SummaryCorrection.correctedById: string`.
  - `AVATAR_ART_SEEDS = ["vazio-lilac", "vazio-itens", "vazio-turnos"] as const` (a rota `/api/avatar/v1/[seed]` já aceita o que estiver na lista; ninguém muda a rota).

Testes existentes que mudam (`grep -rl "SummaryCorrection\|HandoverSummary\|AVATAR_ART_SEEDS" src test e2e`): só o fixture do `CorrectionsTimeline.test.tsx` (campo obrigatório novo). `summary.test.ts`, `awaiting.test.ts` e `correction.test.ts` chamam `getHandoverSummary` por PGlite e não montam o tipo à mão: continuam como estão e entram na rodada do Step 5. O `HandoverDetail.tsx` só lê o resumo; não muda aqui (as Tasks 15 e 16 consomem os campos novos).

- [ ] **Step 1: Escrever os testes dos dados que falham**

Em `src/features/handovers/summary.test.ts`, troque as importações do topo (o `shift` e a paleta entram):

```ts
import { item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import type { Authz } from "@/features/authz/authz";
import { SECTOR_COLORS, type SectorColor } from "@/features/sectors/colors";
```

(no lugar das três linhas `import { item } from "@/db/schema/catalog";`, `import { sector } …` e `import type { Authz } …` de hoje; o resto das importações não muda). No fim do arquivo, depois do último `describe`, acrescente:

```ts
describe("getHandoverSummary: dados da passagem refeita (spec §5)", () => {
  async function build(
    options: { color?: SectorColor; startsAt?: string; endsAt?: string } = {},
  ) {
    const uld = await insertSector(db, "ULD", {
      color: options.color ?? "peach",
    });
    const rampa = await insertSector(db, "Rampa");
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: uld.id,
      name: "Ana Teste",
    });
    const bruno = await insertUser(db, {
      role: "operator",
      sectorId: uld.id,
      name: "Bruno Teste",
    });
    const carla = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Carla Teste",
    });
    const diego = await insertUser(db, {
      role: "operator",
      sectorId: rampa.id,
      name: "Diego Teste",
    });
    const turno = await insertShift(db, {
      sectorId: uld.id,
      name: "Turno 2",
      startsAt: options.startsAt ?? "14:00",
      endsAt: options.endsAt ?? "22:00",
    });
    const carlaAuthz: Authz = {
      ...operator(carla.id, "Carla Teste", uld.id),
      role: "admin",
      sectorId: null,
    };
    return {
      uld,
      ana,
      bruno,
      carla,
      turno,
      brunoAuthz: operator(bruno.id, "Bruno Teste", uld.id),
      carlaAuthz,
      diegoAuthz: operator(diego.id, "Diego Teste", rampa.id),
    };
  }

  it.each(SECTOR_COLORS)("devolve a cor %s do setor", async (color) => {
    const { uld, ana, turno, brunoAuthz } = await build({ color });
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "delivered",
      deliveredBy: ana.id,
    });

    expect((await mustSummary(brunoAuthz, passagem.id)).sectorColor).toBe(
      color,
    );
  });

  it("devolve o horário do turno em HH:mm, sem os segundos do banco", async () => {
    const { uld, ana, turno, brunoAuthz } = await build();
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "delivered",
      deliveredBy: ana.id,
    });

    const summary = await mustSummary(brunoAuthz, passagem.id);

    expect(summary.shiftStartsAt).toBe("14:00");
    expect(summary.shiftEndsAt).toBe("22:00");
  });

  it("turno que vira a noite mantém início depois do fim (22:00 a 06:00)", async () => {
    const { uld, ana, turno, brunoAuthz } = await build({
      startsAt: "22:00",
      endsAt: "06:00",
    });
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "delivered",
      deliveredBy: ana.id,
    });

    const summary = await mustSummary(brunoAuthz, passagem.id);

    expect(summary.shiftStartsAt).toBe("22:00");
    expect(summary.shiftEndsAt).toBe("06:00");
  });

  it("o horário é o do turno de hoje, o nome continua o do snapshot (T17, P34)", async () => {
    const { uld, ana, turno, brunoAuthz } = await build();
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "delivered",
      deliveredBy: ana.id,
      shiftNameSnapshot: "Turno antigo",
    });
    await db
      .update(shift)
      .set({ startsAt: "15:00", endsAt: "23:00" })
      .where(eq(shift.id, turno.id));

    const summary = await mustSummary(brunoAuthz, passagem.id);

    expect(summary.shiftName).toBe("Turno antigo");
    expect(summary.shiftStartsAt).toBe("15:00");
    expect(summary.shiftEndsAt).toBe("23:00");
  });

  it("confirmada: devolve quem entregou e quem confirmou pelo id", async () => {
    const { uld, ana, carla, turno, brunoAuthz } = await build();
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: carla.id,
    });

    const summary = await mustSummary(brunoAuthz, passagem.id);

    expect(summary.deliveredById).toBe(ana.id);
    expect(summary.confirmedById).toBe(carla.id);
    expect(summary.deliveredByName).toBe("Ana Teste");
    expect(summary.confirmedByName).toBe("Carla Teste");
  });

  it("entregue e ainda sem confirmação: confirmedById é null", async () => {
    const { uld, ana, turno, brunoAuthz } = await build();
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "delivered",
      deliveredBy: ana.id,
    });

    const summary = await mustSummary(brunoAuthz, passagem.id);

    expect(summary.deliveredById).toBe(ana.id);
    expect(summary.confirmedById).toBeNull();
  });

  it("rascunho: os dois ids são null (nunca uma semente de avatar vazia)", async () => {
    const { uld, turno, carlaAuthz } = await build();
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
    });

    const summary = await mustSummary(carlaAuthz, passagem.id);

    expect(summary.deliveredById).toBeNull();
    expect(summary.confirmedById).toBeNull();
    expect(summary.sectorColor).toBe("peach");
  });

  it("cada correção devolve o id de quem corrigiu, inclusive de quem foi desativado", async () => {
    const { uld, ana, carla, turno, brunoAuthz } = await build();
    const desativado = await insertUser(db, {
      role: "admin",
      sectorId: null,
      name: "Diego Teste",
      deactivatedAt: new Date(),
    });
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "confirmed",
      deliveredBy: ana.id,
      confirmedBy: carla.id,
    });
    const primeira = await insertHandoverCorrection(db, {
      handoverId: passagem.id,
      field: "occurrences_text",
      oldValue: "a",
      newValue: "b",
      reason: "Primeira",
      correctedBy: desativado.id,
      correctedAt: spDate("2026-11-21", "09:00"),
    });
    const segunda = await insertHandoverCorrection(db, {
      handoverId: passagem.id,
      field: "next_shift_text",
      oldValue: "c",
      newValue: "d",
      reason: "Segunda",
      correctedBy: carla.id,
      correctedAt: spDate("2026-11-21", "10:00"),
    });

    const summary = await mustSummary(brunoAuthz, passagem.id);

    expect(summary.corrections.map((c) => c.id)).toEqual([
      primeira.id,
      segunda.id,
    ]);
    expect(summary.corrections.map((c) => c.correctedById)).toEqual([
      desativado.id,
      carla.id,
    ]);
    expect(summary.corrections[0]?.correctedByName).toBe("Diego Teste");
  });

  it("outro setor continua NOT_FOUND e não vaza nenhum dos campos novos", async () => {
    const { uld, ana, turno, diegoAuthz } = await build();
    const passagem = await insertHandover(db, {
      sectorId: uld.id,
      shiftId: turno.id,
      status: "delivered",
      deliveredBy: ana.id,
    });

    const result = await getHandoverSummary(db, diegoAuthz, passagem.id);

    expect(result).toEqual({
      ok: false,
      code: "NOT_FOUND",
      message: "Passagem não encontrada. Atualize a página.",
    });
    expect(result).not.toHaveProperty("summary");
  });
});
```

O `insertHandoverCorrection` já está importado no arquivo; o campo `occurrences_text` existe em `CorrectionField` (confira com `grep -n "occurrences_text" src/db/schema/handovers.ts`; se o nome do campo for outro, use o que o enum aceita para um texto livre).

Em `src/components/passagens/CorrectionsTimeline.test.tsx`, no `correction()` (linhas 9 a 23), acrescente o campo logo antes de `correctedByName`:

```ts
    reason: "Contagem errada",
    correctedById: "u-ana",
    correctedByName: "Ana Teste",
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/features/handovers/summary.test.ts`
Expected: FAIL nos casos novos (`sectorColor` e `shiftStartsAt` vêm `undefined`: "expected undefined to be 'peach'"; `correctedById` idem). Os casos antigos continuam verdes.

- [ ] **Step 3: Implementar os campos em `summary.ts`**

Em `src/features/handovers/summary.ts`, acrescente as duas importações (junto das outras de `@/features/...`; o Biome ordena):

```ts
import { fromDbTime } from "@/features/admin/timeOfDay";
```

e, logo depois de `import type { Authz } from "@/features/authz/authz";`:

```ts
import type { SectorColor } from "@/features/sectors/colors";
```

Os tipos (substitua `SummaryCorrection` e `HandoverSummary`):

```ts
export type SummaryCorrection = {
  id: string;
  field: CorrectionField;
  itemName: string | null;
  oldValue: string;
  newValue: string;
  reason: string;
  /** Semente do avatar da correção (`avatarUrl(correctedById)`); o autor desativado continua existindo. */
  correctedById: string;
  correctedByName: string;
  correctedAt: Date;
};
export type HandoverSummary = {
  id: string;
  ref: HandoverRef;
  status: HandoverStatus;
  situation: "awaiting" | "confirmed" | "unconfirmed" | null;
  corrected: boolean;
  sectorName: string;
  /** A cor do setor: pinta o cartão do resumo (nunca ciclada). */
  sectorColor: SectorColor;
  /** Setor inativo é só leitura (P26/P37): a tela esconde as ações de escrita. */
  sectorActive: boolean;
  shiftName: string;
  /** "HH:mm" do turno ATUAL: não há snapshot de horário (P34, T17). */
  shiftStartsAt: string;
  shiftEndsAt: string;
  nextShiftText: string;
  occurrencesText: string;
  highlighted: { controls: SummaryItem[]; stock: SummaryItem[] };
  zeroed: { count: number; items: { itemId: string; name: string }[] };
  /** Ids para o avatar: nulos antes da entrega/confirmação (nunca vire semente vazia). */
  deliveredById: string | null;
  deliveredByName: string | null;
  deliveredAt: Date | null;
  confirmedById: string | null;
  confirmedByName: string | null;
  confirmedAt: Date | null;
  confirmationNote: string | null;
  corrections: SummaryCorrection[];
  capabilities: HandoverCapabilities;
};
```

Em `loadCorrections`, o `select` ganha o id (logo antes de `correctedByName`):

```ts
      reason: handoverCorrection.reason,
      correctedById: handoverCorrection.correctedBy,
      correctedByName: user.name,
```

Em `getHandoverSummary`, o `select` dos nomes passa a trazer a cor e o horário:

```ts
  const [names] = await db
    .select({
      sectorName: sector.name,
      sectorColor: sector.color,
      sectorActive: sector.active,
      shiftName: shift.name,
      shiftStartsAt: shift.startsAt,
      shiftEndsAt: shift.endsAt,
    })
    .from(sector)
    .innerJoin(shift, eq(shift.id, row.shiftId))
    .where(eq(sector.id, row.sectorId));
```

E o objeto devolvido (os campos novos; o resto fica como está):

```ts
      sectorName: names.sectorName,
      sectorColor: names.sectorColor,
      sectorActive: names.sectorActive,
      shiftName: row.shiftNameSnapshot ?? names.shiftName,
      shiftStartsAt: fromDbTime(names.shiftStartsAt),
      shiftEndsAt: fromDbTime(names.shiftEndsAt),
      nextShiftText: row.nextShiftText,
      occurrencesText: row.occurrencesText,
      highlighted: {
        controls: highlighted.filter((line) => line.kind === "control"),
        stock: highlighted.filter((line) => line.kind === "stock"),
      },
      zeroed: {
        count: zeroed.length,
        items: zeroed.map((line) => ({ itemId: line.itemId, name: line.name })),
      },
      deliveredById: row.deliveredBy,
      deliveredByName:
        row.deliveredBy === null ? null : (people.get(row.deliveredBy) ?? null),
      deliveredAt: row.deliveredAt,
      confirmedById: row.confirmedBy,
      confirmedByName:
        row.confirmedBy === null ? null : (people.get(row.confirmedBy) ?? null),
      confirmedAt: row.confirmedAt,
```

Nenhuma consulta nova: `sector.color`, `shift.startsAt` e `shift.endsAt` saem do mesmo `select` que já existe, e os dois ids já estão em `HandoverRow`. `fromDbTime` lança `RangeError` com horário inválido, o que o `CHECK` do banco já impede.

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/features/handovers/summary.test.ts src/components/passagens/CorrectionsTimeline.test.tsx`
Expected: PASS (os 12 casos de hoje do resumo mais os novos).

- [ ] **Step 5: Conferir quem mais lê o resumo**

Run: `bunx vitest run src/features/handovers/awaiting.test.ts src/features/handovers/correction.test.ts`
Expected: PASS sem mudança (os dois só leem campos que já existiam).

- [ ] **Step 6: Escrever os testes das artes que falham**

Em `src/lib/avatarUrl.test.ts`, troque o último `it` do primeiro `describe` (o da "semente fixa de arte do vazio") por:

```ts
  it("as sementes fixas de arte dos vazios existem, sem repetição, e casam com o padrão da rota", () => {
    expect(AVATAR_ART_SEEDS).toEqual([
      "vazio-lilac",
      "vazio-itens",
      "vazio-turnos",
    ]);
    expect(new Set(AVATAR_ART_SEEDS).size).toBe(AVATAR_ART_SEEDS.length);
    for (const seed of AVATAR_ART_SEEDS) {
      expect(AVATAR_SEED_PATTERN.test(seed)).toBe(true);
    }
  });

  it.each([
    "vazio-itens",
    "vazio-turnos",
  ])("avatarUrl monta o caminho da arte %s", (seed) => {
    expect(avatarUrl(seed)).toBe(`/api/avatar/v1/${seed}`);
  });
```

Em `src/app/api/avatar/v1/[seed]/route.test.ts`, importe a lista (junto de `avatarSvg`):

```ts
import { avatarSvg } from "@/lib/avatar";
import { AVATAR_ART_SEEDS } from "@/lib/avatarUrl";
import * as routeModule from "./route";
```

e, logo depois do teste "200 para a semente fixa de arte, sem consultar o banco", acrescente:

```ts
  it.each([
    "vazio-lilac",
    "vazio-itens",
    "vazio-turnos",
  ])("200 para a arte %s, sem consultar o banco e com o cache imutável", async (seed) => {
    const response = await call(seed);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe(
      "private, max-age=31536000, immutable",
    );
    expect(await response.text()).toBe(avatarSvg(seed));
    expect(mocks.touched).not.toHaveBeenCalled();
  });

  it("cada arte de vazio tem a sua figura (as três respostas são diferentes)", async () => {
    const bodies = await Promise.all(
      AVATAR_ART_SEEDS.map(async (seed) => (await call(seed)).text()),
    );
    expect(new Set(bodies).size).toBe(AVATAR_ART_SEEDS.length);
  });

  it.each([
    "vazio-outro",
    "Vazio-Itens",
    "vazio-itens-",
  ])("404 para %s: parecido com uma arte, mas fora da lista", async (seed) => {
    const response = await call(seed);
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  });
```

- [ ] **Step 7: Rodar e ver falhar**

Run: `bunx vitest run src/lib/avatarUrl.test.ts "src/app/api/avatar/v1/[seed]/route.test.ts"`
Expected: FAIL: `AVATAR_ART_SEEDS` ainda é `["vazio-lilac"]` ("expected [ 'vazio-lilac' ] to deeply equal [ 'vazio-lilac', 'vazio-itens', 'vazio-turnos' ]"); `vazio-itens` e `vazio-turnos` respondem 404 no lugar de 200.

- [ ] **Step 8: Implementar as sementes**

Em `src/lib/avatarUrl.ts`, troque as duas primeiras linhas:

```ts
// Sementes fixas de arte (não são usuários): a figura de cada vazio. `vazio-lilac` é a das listas de
// Passagens; `vazio-itens` e `vazio-turnos` são as da passagem de turno (sem itens, sem turnos).
export const AVATAR_ART_SEEDS = [
  "vazio-lilac",
  "vazio-itens",
  "vazio-turnos",
] as const;
```

A rota não muda: `isArtSeed` já consulta a lista e a semente de arte nunca toca o banco.

- [ ] **Step 9: Rodar e ver passar**

Run: `bunx vitest run src/lib/avatarUrl.test.ts "src/app/api/avatar/v1/[seed]/route.test.ts"`
Expected: PASS.

- [ ] **Step 10: Documentar as sementes**

Em `.context/library-docs.md`, na nota da rota de avatar, troque a frase "`avatarUrl(seed)` (`src/lib/avatarUrl.ts`, sem `server-only`) monta o caminho;" (a linha 614 de hoje) por:

```
`avatarUrl(seed)` (`src/lib/avatarUrl.ts`, sem `server-only`) monta o caminho; as sementes de arte são `vazio-lilac` (as listas de Passagens), `vazio-itens` e `vazio-turnos` (os vazios da passagem de turno, 2026-12-01);
```

(use a ferramenta Edit com o trecho de hoje como `old_string`; ele aparece uma vez no arquivo.)

- [ ] **Step 11: Verificação da tarefa**

Run: `bun run check-types`
Expected: sem erro (o fixture do `CorrectionsTimeline.test.tsx` e o `HandoverDetail.tsx` compilam com os campos novos).
Run: `bun run lint`
Expected: sem erro.
Run: `bunx vitest run src/features/handovers/summary.test.ts src/lib/avatarUrl.test.ts "src/app/api/avatar/v1/[seed]/route.test.ts" src/components/passagens/CorrectionsTimeline.test.tsx`
Expected: PASS.

- [ ] **Step 12: Commit** — mensagem gravada com Write em `.git/sdd/visual-passagem-de-turno/msg-task-9.txt`:

```
feat(passagens): dados do resumo e artes dos vazios

O resumo passa a devolver a cor do setor, o horário atual do turno e os
ids de quem entregou, confirmou e corrigiu (para os avatares da rota
/api/avatar/v1). Nenhuma consulta nova: os campos saem dos selects que
já existiam. A lista de sementes de arte ganha vazio-itens e
vazio-turnos para os vazios da passagem de turno.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/handovers/summary.ts src/features/handovers/summary.test.ts src/lib/avatarUrl.ts src/lib/avatarUrl.test.ts "src/app/api/avatar/v1/[seed]/route.test.ts" src/components/passagens/CorrectionsTimeline.test.tsx .context/library-docs.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-9.txt`

---

### C1: E2E completo com build, depois da fundação e dos dados (controlador)

**Depende de:** Task 9

- [ ] `netstat -ano | grep LISTEN` (nada na 3200 e na 54329; a 3000 é de outro projeto e não se toca).
- [ ] `bun run test:e2e` (build de produção, banco efêmero). Esperado: tudo verde, inclusive `e2e/hydration.spec.ts`,
      `e2e/touch-targets.spec.ts` e `e2e/regressoes.spec.ts` (o toast novo, os tokens e os campos `surface`).
      Vermelho: `superpowers:systematic-debugging` antes de corrigir; a correção volta como tarefa ao implementador da
      tarefa que quebrou, com revisão.
- [ ] Os pares do Início (o `HandoverStatusBlock` extraído na Task 2) e de Passagens (as partes do `ui/select` da Task
      4) ficam para o C4; aqui só o E2E.
- [ ] Ledger: `C1: E2E <n> verdes (<data>)`. O build do E2E usa a `.next` do app visual: suba o `visual:app` de novo
      antes de qualquer par.

---

### Task 10: Cartão do setor: turno e data lado a lado

**Spec:** §6.2 (cartão do setor), PD-E2, §7 (teclado), P121 (foco) · **Redator:** R4 · **Depende de:** Task 4

**Files:**
- Modify: `src/components/passagens/ShiftSelect.tsx` (o `ShiftSelect` passa a usar `SelectPopup`/`SelectItem`, o chevron gira pelo `chevronMotion`; o `DarkField` ganha `flex 0 1 220px` e perde a altura própria do input)
- Modify: `src/components/passagens/HandoverHeader.tsx` (o gatilho do turno em um invólucro `flex 1 1 240px`; devolve o foco ao gatilho quando o `busy` termina)
- Modify: `.context/ui-registry.md` (entradas `ShiftSelect / DarkField` e `HandoverHeader`, no mesmo commit)
- Test: `src/components/passagens/ShiftSelect.test.tsx`
- Test: `src/components/passagens/HandoverHeader.test.tsx`

**Interfaces:**
- Consumes (Task 4, `src/components/ui/select.tsx`):
  - `SelectPopup(props: { open: boolean; children: ReactNode; sideOffset?: number; width?: number | "anchor"; align?: "start" | "center" | "end"; className?: string })`: Portal + Positioner + Popup (+ List) do Base UI, com as classes e o Motion de hoje (`data-slot="select-popup"`).
  - `SelectItem(props: { value: string; disabled?: boolean; className?: string; children: ReactNode })`: a opção com o `Check` reservado; `children` é o que vem depois dele.
  - Existentes: `chevronMotion(open, reduce)` (`@/lib/motion`), `usePrefersReducedMotion` (`@/lib/usePrefersReducedMotion`).
- Produces (nada novo para as próximas tarefas):
  - `ShiftSelect({ value, options: { value, name, hours }[], onValueChange, label?, disabled? })`: a API de hoje. Continua com `role="combobox"` e `aria-label` "Turno".
  - `HandoverHeader`: a API de hoje (`sectorId`, `sectorName`, `sectorColor`, `shifts`, `shiftId`, `operationalDate`, `today`, `minDate`, `sectorParam`, `beforeNavigate?`, `onPendingChange?`).
  - `DarkField`: a API de hoje.

Valores do protótipo (`proto/preenchendo-admin-escuro.html` e `medidas/preenchendo-admin-escuro-390.json`, `preenchendo-cheio-escuro-1440.json`): invólucro do turno `flex: 1 1 240px; min-width: 0`; gatilho `width: 100%`, `min-height: 64`, padding `10px 18px 10px 20px`, raio 24, gap 12, chevron 16 (traço 2.4); campo de data `flex: 0 1 220px; min-width: 180`, padding `10px 20px`, raio 24; popup a 72px do topo do invólucro, `left: 0; right: 0` (a largura do campo), padding 6, raio 22, opções de 46 com gap 1, nome Satoshi 700 15 e horário Geist Mono 500 13 em `--muted`. A 390 o turno ocupa os 314 e a data, de 220, desce para a linha de baixo.

Testes existentes que mudam (`grep -rl "ShiftSelect\|DarkField\|HandoverHeader" src test e2e`): `ShiftSelect.test.tsx` (nenhuma asserção muda: o gatilho mantém `min-h-16`, `rounded-[24px]`, `border-0`, `bg-on-pastel`, `text-on-pastel-ink`, `data-disabled:*`, `focus-visible:outline-offset-2`; ganha os casos novos), `HandoverHeader.test.tsx` (o `setup` passa a devolver o resultado do `render`; os 16 casos seguem iguais), `HandoverForm.test.tsx` (usa o combobox "Turno" nos dois testes de troca; segue verde sem mudança). Nenhum E2E cita `ShiftSelect`.

- [ ] **Step 1: Escrever os testes do `ShiftSelect` que falham**

Em `src/components/passagens/ShiftSelect.test.tsx`, troque o cabeçalho de importações e acrescente, antes do primeiro `describe`, o auxiliar de renderização com o provider de movimento:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  recordStyle,
  scaleOf,
  stubReducedMotion,
  styleOnInsert,
} from "../../../test/motion";
import { DarkField, ShiftSelect } from "./ShiftSelect";

const OPTIONS = [
  { value: "t1", name: "Turno 1", hours: "08:00–16:00" },
  { value: "t2", name: "Turno 2", hours: "16:00–00:00" },
];

const POPUP = '[data-slot="select-popup"]';
const CHEVRON = '[data-slot="select-chevron"]';

function renderShift(props: Partial<Parameters<typeof ShiftSelect>[0]> = {}) {
  return render(
    <MotionTree>
      <ShiftSelect
        value="t1"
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
```

Os `describe` de hoje ("ShiftSelect — campo escuro…", "estado desabilitado" e "DarkField") ficam como estão. Acrescente no fim do arquivo:

```tsx
describe("ShiftSelect sobre as partes do ui/select (PD-E2)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o popup usa o painel de menu e opções de 46px com nome e horário, a escolhida marcada", async () => {
    const user = userEvent.setup();
    renderShift({ value: "t2" });

    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    const list = await screen.findByRole("listbox");

    expect(list.parentElement).toHaveClass(
      "bg-menu",
      "shadow-menu",
      "rounded-[22px]",
      "p-1.5",
    );
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(2);
    for (const option of options) {
      expect(option).toHaveClass("min-h-[46px]");
    }
    expect(options[0]).toHaveTextContent("Turno 1");
    expect(options[0]).toHaveTextContent("08:00–16:00");
    expect(options[0]).toHaveAttribute("aria-selected", "false");
    expect(options[1]).toHaveTextContent("Turno 2");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
  });

  it("o gatilho continua sendo o combobox 'Turno' e aceita outro rótulo", () => {
    renderShift({ label: "Turno do setor" });
    expect(
      screen.getByRole("combobox", { name: "Turno do setor" }),
    ).toBeInTheDocument();
  });

  it("o teclado abre com Enter, vai ao último com End e escolhe com Enter", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    renderShift({ onValueChange: change });

    await user.tab();
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("{End}{Enter}");

    expect(change).toHaveBeenCalledWith("t2");
  });

  it("Esc fecha o popup sem escolher e o foco volta ao gatilho", async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    renderShift({ onValueChange: change });
    const trigger = screen.getByRole("combobox", { name: "Turno" });

    await user.click(trigger);
    await screen.findByRole("listbox");
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
    );
    expect(change).not.toHaveBeenCalled();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("desabilitado, o clique não abre o popup", async () => {
    const user = userEvent.setup();
    renderShift({ disabled: true });

    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("nome longo de turno não esconde o horário da opção", async () => {
    const user = userEvent.setup();
    const longName = "Turno de reforço da madrugada do pátio norte do terminal";
    renderShift({
      value: "t1",
      options: [{ value: "t1", name: longName, hours: "22:00–06:00" }],
    });

    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    const option = await screen.findByRole("option");

    expect(option).toHaveTextContent(longName);
    expect(option).toHaveTextContent("22:00–06:00");
  });

  it("valor sem opção correspondente mostra o campo sem nome nem horário, sem quebrar", () => {
    renderShift({ value: "nenhum" });
    const trigger = screen.getByRole("combobox", { name: "Turno" });
    expect(trigger).toHaveTextContent("Turno");
    expect(trigger).not.toHaveTextContent("Turno 1");
    expect(trigger).not.toHaveTextContent("08:00");
  });

  it("o popup entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    renderShift();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);

    await user.click(screen.getByRole("combobox", { name: "Turno" }));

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
    renderShift();
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);

    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
  });

  it("o chevron não anima na carga e gira até 180° passando por valores no meio", async () => {
    restoreMedia = stubReducedMotion(false);
    renderShift();
    expect(rotateOf(element(CHEVRON).style.transform)).toBe(0);

    const seen = await recordStyle(element(CHEVRON), "transform", 700, () => {
      fireEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    });

    const angles = seen.map(rotateOf);
    expect(angles.some((angle) => angle > 0 && angle < 180)).toBe(true);
    // O fim se espera, não se cronometra: a mola pode assentar depois da janela.
    await waitFor(
      () => expect(rotateOf(element(CHEVRON).style.transform)).toBe(180),
      { timeout: 3000 },
    );
  });

  it("com movimento reduzido, o chevron troca na hora (nenhum valor no meio)", async () => {
    restoreMedia = stubReducedMotion(true);
    renderShift();

    const seen = await recordStyle(element(CHEVRON), "transform", 300, () => {
      fireEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    });

    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 0 && angle < 180)).toEqual([]);
  });
});
```

E, dentro do `describe("DarkField", …)` de hoje, acrescente (depois do último `it` dele):

```tsx
  it("a data é uma coluna de 220px que encolhe até 180 e o input não força altura própria", () => {
    render(
      <DarkField
        id="data"
        label="Data"
        value="2026-11-28"
        onChange={vi.fn()}
      />,
    );
    const label = screen.getByText("Data").closest("label");
    expect(label).toHaveClass("flex-[0_1_220px]", "min-w-45", "min-h-16");
    const input = screen.getByLabelText("Data");
    expect(input).toHaveClass("p-0", "leading-[normal]");
    expect(input).not.toHaveClass("h-11");
  });
```

- [ ] **Step 2: Escrever os testes do `HandoverHeader` que falham**

Em `src/components/passagens/HandoverHeader.test.tsx`, troque a importação do React Testing Library e o `setup` (que agora devolve o `render`, e aceita um irmão para os casos de foco):

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HandoverHeader } from "./HandoverHeader";
```

```tsx
function headerProps(
  props: Partial<Parameters<typeof HandoverHeader>[0]> = {},
): Parameters<typeof HandoverHeader>[0] {
  return {
    sectorId: SECTOR_ID,
    sectorName: "ULD",
    sectorColor: "lilac",
    shifts: SHIFTS,
    shiftId: MANHA,
    operationalDate: "2026-11-20",
    today: "2026-11-20",
    minDate: "2026-10-20",
    sectorParam: null,
    beforeNavigate: vi.fn().mockResolvedValue(true),
    ...props,
  };
}

function setup(
  props: Partial<Parameters<typeof HandoverHeader>[0]> = {},
  sibling?: ReactNode,
) {
  return render(
    <>
      <HandoverHeader {...headerProps(props)} />
      {sibling}
    </>,
  );
}

// Uma troca que fica "salvando" até o teste decidir (o `beforeNavigate` pendente).
function pendingSave() {
  let finish: (value: boolean) => void = () => {};
  const beforeNavigate = vi.fn().mockReturnValue(
    new Promise<boolean>((resolve) => {
      finish = resolve;
    }),
  );
  return { beforeNavigate, finish: (value: boolean) => finish(value) };
}
```

No `describe("HandoverHeader", …)` de hoje, os 16 casos ficam como estão. Depois dele, acrescente os blocos novos:

```tsx
describe("HandoverHeader: turno e data lado a lado", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.toastError.mockReset();
  });

  it("o turno cresce (1 1 240px) e a data é de 220px (0 1 220px) na mesma linha que quebra", () => {
    setup();

    const shiftField = screen.getByRole("combobox", { name: "Turno" })
      .parentElement as HTMLElement;
    const dateField = screen.getByLabelText("Data").closest("label");
    expect(shiftField).toHaveClass("min-w-0", "flex-[1_1_240px]");
    expect(dateField).toHaveClass("flex-[0_1_220px]");
    expect(shiftField.parentElement).toBe(dateField?.parentElement);
    expect(shiftField.parentElement).toHaveClass("flex", "flex-wrap", "gap-2.5");
  });
});

describe("HandoverHeader: o foco volta ao gatilho do turno (P121)", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.toastError.mockReset();
  });

  it("a troca falhou: com o turno reabilitado, o gatilho recupera o foco", async () => {
    const save = pendingSave();
    setup({ beforeNavigate: save.beforeNavigate });
    const trigger = screen.getByRole("combobox", { name: "Turno" });

    await chooseShift("Turno Tarde");
    await waitFor(() => expect(trigger).toBeDisabled());
    await act(async () => save.finish(false));

    await waitFor(() => expect(trigger).toBeEnabled());
    expect(trigger).toHaveFocus();
  });

  it("a troca deu certo: quando a navegação termina, o gatilho recupera o foco", async () => {
    setup();
    const trigger = screen.getByRole("combobox", { name: "Turno" });

    await chooseShift("Turno Tarde");

    await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(trigger).toBeEnabled());
    expect(trigger).toHaveFocus();
  });

  it("o formulário remonta ao trocar de turno: o gatilho novo recebe o foco", async () => {
    const save = pendingSave();
    const first = setup({ beforeNavigate: save.beforeNavigate });

    await chooseShift("Turno Tarde");
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Turno" })).toBeDisabled(),
    );
    first.unmount();

    setup({ shiftId: TARDE });

    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveFocus();
  });

  it("quem foi para outro campo durante o salvamento não perde o foco", async () => {
    const save = pendingSave();
    setup(
      { beforeNavigate: save.beforeNavigate },
      // biome-ignore lint/a11y/noLabelWithoutControl: campo de apoio do teste
      <input aria-label="Outro campo" />,
    );
    const trigger = screen.getByRole("combobox", { name: "Turno" });
    const other = screen.getByRole("textbox", { name: "Outro campo" });

    await chooseShift("Turno Tarde");
    await waitFor(() => expect(trigger).toBeDisabled());
    act(() => other.focus());
    await act(async () => save.finish(false));

    await waitFor(() => expect(trigger).toBeEnabled());
    expect(other).toHaveFocus();
    expect(trigger).not.toHaveFocus();
  });

  it("a troca de data não puxa o foco para o turno", async () => {
    const save = pendingSave();
    setup({ beforeNavigate: save.beforeNavigate });
    const trigger = screen.getByRole("combobox", { name: "Turno" });
    const date = screen.getByLabelText("Data");

    act(() => date.focus());
    fireEvent.change(date, { target: { value: "2026-11-19" } });
    fireEvent.blur(date);
    await waitFor(() => expect(trigger).toBeDisabled());
    await act(async () => save.finish(false));

    await waitFor(() => expect(trigger).toBeEnabled());
    expect(trigger).not.toHaveFocus();
  });

  it("um cabeçalho montado sem troca nenhuma não toma o foco", () => {
    setup();

    expect(screen.getByRole("combobox", { name: "Turno" })).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/ShiftSelect.test.tsx src/components/passagens/HandoverHeader.test.tsx`
Expected: FAIL. No `ShiftSelect`: `[data-slot="select-chevron"]` e `[data-slot="select-popup"]` não existem ("Error: [data-slot=\"select-chevron\"] ausente"), a opção não tem `min-h-[46px]` no padrão novo do popup e o input da data ainda tem `h-11`. No `HandoverHeader`: o pai do combobox não tem `flex-[1_1_240px]` e o foco não volta ao gatilho ("expected element to have focus").

- [ ] **Step 4: Implementar o `ShiftSelect` sobre as partes do `ui/select`**

Substitua o conteúdo de `src/components/passagens/ShiftSelect.tsx`:

```tsx
"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import * as m from "motion/react-m";
import { useState } from "react";

import { SelectItem, SelectPopup } from "@/components/ui/select";
import { chevronMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type ShiftOption = {
  value: string;
  name: string;
  hours: string;
};

// Campos escuros do preenchimento (handoff #3, §1.2): o gatilho do turno e o
// campo de data são retângulos de no mínimo 64px, raio 24, fundo `--on-pastel`
// (#1c1b19 nos dois temas) e tinta `--on-pastel-ink`. O turno é um Select do
// Base UI (semântica de lista com valor, não menu de ações) e o popup e a opção
// vêm do `ui/select` (`SelectPopup`, `SelectItem`): o painel `--menu`, o
// `popupMotion` e o `Check` reservado são os mesmos dos filtros. Só o gatilho é
// dele: o rótulo "TURNO", o nome e o horário não cabem na pílula de 44.
const FIELD =
  "min-h-16 rounded-[24px] border-0 bg-on-pastel px-5 py-2.5 text-on-pastel-ink";
const EYEBROW =
  "font-mono text-[11px] font-medium leading-none tracking-[0.06em] uppercase opacity-65";

// O popup abre a 72px do topo do campo (protótipo): 64 do gatilho mais 8.
const POPUP_OFFSET = 8;

export function ShiftSelect({
  value,
  options,
  onValueChange,
  label = "Turno",
  disabled = false,
}: {
  value: string;
  options: readonly ShiftOption[];
  onValueChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const chevron = chevronMotion(open, reduce);
  const current = options.find((option) => option.value === value);
  return (
    <BaseSelect.Root
      value={value}
      disabled={disabled}
      onValueChange={(next) => onValueChange(String(next))}
      items={options.map((option) => ({
        value: option.value,
        label: option.name,
      }))}
      open={open}
      onOpenChange={setOpen}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={cn(
          FIELD,
          "pr-[18px]",
          "flex w-full items-center gap-3 text-left outline-none select-none",
          "data-disabled:cursor-not-allowed data-disabled:opacity-60",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-on-pastel",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={EYEBROW}>{label}</span>
          <span className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-heading text-[20px] leading-none font-black">
              {current?.name ?? ""}
            </span>
            <span className={cn(EYEBROW, "text-[14px] normal-case opacity-75")}>
              {current?.hours ?? ""}
            </span>
          </span>
        </span>
        <m.span
          data-slot="select-chevron"
          className="flex flex-none"
          initial={false}
          animate={chevron.animate}
          transition={chevron.transition}
        >
          <ChevronDown aria-hidden className="size-4" strokeWidth={2.4} />
        </m.span>
      </BaseSelect.Trigger>
      <SelectPopup open={open} width="anchor" sideOffset={POPUP_OFFSET}>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className="min-h-[46px]"
          >
            <BaseSelect.ItemText className="min-w-0 flex-1 truncate font-heading text-[15px] leading-[normal] font-bold">
              {option.name}
            </BaseSelect.ItemText>
            <span className="flex-none font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
              {option.hours}
            </span>
          </SelectItem>
        ))}
      </SelectPopup>
    </BaseSelect.Root>
  );
}

// O campo de data usa o mesmo desenho do gatilho de turno, com o input nativo
// transparente por cima (o seletor de data do aparelho continua disponível).
// `flex 0 1 220px` com mínimo de 180 (protótipo): ao lado do turno cabe, e
// quando falta largura desce para a linha de baixo, sem crescer. O input não
// tem altura própria: o campo mede 64 pelo `min-h-16`, como o do turno.
export function DarkField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  disabled,
  onBlur,
  onKeyDown,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  onBlur?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        FIELD,
        "flex min-w-45 flex-[0_1_220px] scheme-dark flex-col justify-center gap-1",
        "has-disabled:cursor-not-allowed has-disabled:opacity-60",
        "focus-within:outline-2 focus-within:outline-solid focus-within:outline-offset-2 focus-within:outline-on-pastel",
      )}
    >
      <span className={EYEBROW}>{label}</span>
      <input
        id={id}
        type="date"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="w-full min-w-0 bg-transparent p-0 font-heading text-[20px] leading-[normal] font-black text-on-pastel-ink outline-none"
      />
    </label>
  );
}
```

- [ ] **Step 5: Implementar o foco e o invólucro no `HandoverHeader`**

Em `src/components/passagens/HandoverHeader.tsx`, troque a importação do React, acrescente o auxiliar de foco e a marca que atravessa a remontagem (depois das importações, antes do comentário do componente):

```tsx
import { useEffect, useId, useRef, useState, useTransition } from "react";
```

```tsx
// Trocar o turno ou a data remonta o formulário (a `key` do `NewHandover`): o
// gatilho velho some e o novo nasce. A marca "a troca veio do gatilho do turno"
// precisa atravessar essa remontagem para o foco voltar ao gatilho novo. Só um
// efeito a lê (nunca o render), então a hidratação não muda.
let focusShiftOnMount = false;

// Devolve o foco ao gatilho do turno, salvo se a pessoa já foi para outro
// campo enquanto a troca salvava.
function focusShiftTrigger(field: HTMLElement | null) {
  const trigger = field?.querySelector<HTMLElement>('[role="combobox"]');
  if (!field || !trigger) return;
  const active = document.activeElement;
  if (active && active !== document.body && !field.contains(active)) return;
  trigger.focus();
}
```

Dentro do `HandoverHeader`, depois do `useState` do `draftDate`, acrescente os refs e os dois efeitos, e troque o `go` e o `JSX`:

```tsx
  const shiftField = useRef<HTMLDivElement>(null);
  // A troca em andamento saiu do gatilho do turno: ao terminar, o foco volta a ele (P121).
  const restoreShiftFocus = useRef(false);
  const wasBusy = useRef(false);

  async function go(
    next: { shiftId: string; operationalDate: string },
    fromShift = false,
  ) {
    if (fromShift) {
      restoreShiftFocus.current = true;
      focusShiftOnMount = true;
    }
    setSaving(true);
    const canLeave = beforeNavigate ? await beforeNavigate() : true;
    setSaving(false);
    if (!canLeave) {
      toast.error(SWITCH_FAILED_MESSAGE);
      return;
    }
    startNavigation(() => {
      router.push(
        newHandoverHref({ sectorId, ...next }, sectorParam ?? undefined),
      );
    });
  }

  const busy = saving || navigating;
  const pending = busy || draftDate !== null;

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  // Formulário novo depois de uma troca de turno: o gatilho novo recebe o foco.
  useEffect(() => {
    if (!focusShiftOnMount) return;
    focusShiftOnMount = false;
    focusShiftTrigger(shiftField.current);
  }, []);

  // O gatilho fica desabilitado enquanto salva e perde o foco: quando o
  // `busy` termina (a troca falhou ou a navegação acabou), ele volta.
  useEffect(() => {
    const ended = wasBusy.current && !busy;
    wasBusy.current = busy;
    if (!ended || !restoreShiftFocus.current) return;
    restoreShiftFocus.current = false;
    focusShiftOnMount = false;
    focusShiftTrigger(shiftField.current);
  }, [busy]);
```

O resto do componente (`useDebouncedCommit`, `commitDate`) não muda. O `return`:

```tsx
  return (
    <HandoverSectorCard color={sectorColor} sectorName={sectorName}>
      <div className="flex flex-wrap gap-2.5">
        <div ref={shiftField} className="min-w-0 flex-[1_1_240px]">
          <ShiftSelect
            value={shiftId}
            options={shifts.map((shift) => ({
              value: shift.id,
              name: shift.name,
              hours: `${shift.startsAt}–${shift.endsAt}`,
            }))}
            disabled={busy}
            onValueChange={(value) => {
              if (value !== shiftId) {
                void go({ shiftId: value, operationalDate }, true);
              }
            }}
          />
        </div>
        <DarkField
          id={`${uid}-date`}
          label="Data"
          value={draftDate ?? operationalDate}
          min={minDate}
          max={today}
          disabled={busy}
          onChange={setDraftDate}
          onBlur={commitDate}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitDate();
            }
          }}
        />
      </div>
    </HandoverSectorCard>
  );
```

(`commitDate` segue chamando `void go({ shiftId, operationalDate: value })`: sem o segundo argumento, a data nunca marca o foco do turno.)

- [ ] **Step 6: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/ShiftSelect.test.tsx src/components/passagens/HandoverHeader.test.tsx`
Expected: PASS (os 8 casos antigos do `ShiftSelect`, os 16 do `HandoverHeader` e os novos).

- [ ] **Step 7: Rodar quem renderiza o cabeçalho**

Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx`
Expected: PASS sem mudança (os dois testes de troca de turno do `HandoverForm` escolhem a opção por `findByRole("option", { name: /Turno Tarde/ })`, que segue valendo).

- [ ] **Step 8: Atualizar o `ui-registry.md`** (no mesmo commit; use a ferramenta Edit, cada `old_string` aparece uma vez no arquivo)

Entrada `### ShiftSelect / DarkField`, "Como funciona": troque

```
`ShiftSelect` usa `Select` do Base UI (semântica de lista com valor), não o `ui/select` das pílulas de filtro (que tem outra altura/raio/token e já tem pares próprios). Gatilho
```

por

```
`ShiftSelect` usa o `Select` do Base UI (semântica de lista com valor) com as partes do `ui/select` (`SelectPopup` e `SelectItem`: painel `--menu`, `popupMotion` e `Check` reservado, os mesmos dos filtros); só o gatilho é dele. Gatilho
```

"Usa": troque

```
- **Usa:** `@base-ui/react/select`, `cn`, `lucide-react`, tokens `on-pastel`, `on-pastel-ink`, `menu`, `accent`, `shadow-menu`.
```

por

```
- **Usa:** `@base-ui/react/select`, `SelectPopup`, `SelectItem`, `chevronMotion`, `usePrefersReducedMotion`, `m`, `cn`, `lucide-react`, tokens `on-pastel`, `on-pastel-ink`, `menu`, `accent`, `muted-foreground`, `shadow-menu`.
```

"Histórico": acrescente ao fim do parágrafo (depois de "`has-disabled:opacity-60`."):

```
 2026-12-01 — passagem de turno refeita (Task 10): o `ShiftSelect` usa `SelectPopup`/`SelectItem` do `ui/select` (popup `width="anchor"` a 8px do gatilho de 64, ou seja a 72 do topo do campo; opção `min-h-[46px]` com nome Satoshi 700 15 truncável e horário mono 13 em `muted-foreground`) e o chevron gira pelo `chevronMotion` (`data-slot="select-chevron"`); o gatilho passa a `pr-[18px]` (protótipo `10 18 10 20`). O `DarkField` ganha `flex-[0_1_220px]` e o input perde o `h-11` (`p-0 leading-[normal]`): o campo mede 64 pelo `min-h-16` e não estica a linha do turno; a API não muda.
```

Entrada `### HandoverHeader`, "Histórico": acrescente ao fim do parágrafo (depois de "(40 testes de header/form verdes)."):

```
 2026-12-01 — passagem de turno refeita (Task 10): o turno vai num invólucro `min-w-0 flex-[1_1_240px]` e a data é `flex-[0_1_220px]` (lado a lado; a 390 o turno ocupa a linha e a data desce); ao terminar o `busy` (a troca falhou ou a navegação acabou), o foco volta ao gatilho do turno se a troca saiu dele (a marca atravessa a remontagem do formulário por uma variável do módulo, lida só em efeito) e nunca se a pessoa já foi para outro campo; a troca de data não mexe no foco. A API não muda.
```

- [ ] **Step 9: Verificação da tarefa**

Run: `bun run check-types`
Expected: sem erro (`SelectPopup` e `SelectItem` existem desde a Task 4).
Run: `bun run lint`
Expected: sem erro.
Run: `bunx vitest run src/components/passagens/ShiftSelect.test.tsx src/components/passagens/HandoverHeader.test.tsx src/components/passagens/HandoverForm.test.tsx src/components/ui/select.test.tsx test/uiRegistryDoc.test.ts`
Expected: PASS.

Registro para o passe de pixel (o controlador roda; a tarefa só anota): os pares de Passagens (`ui/select`) e os de `preenchendo*` (cartão do setor, campos, popup do turno) rodam de novo; o `menu-turno` é o estado novo da spec §10.2.

- [ ] **Step 10: Commit** — mensagem gravada com Write em `.git/sdd/visual-passagem-de-turno/msg-task-10.txt`:

```
feat(passagens): turno e data lado a lado no cartão do setor

O ShiftSelect passa a usar o popup e a opção do ui/select (painel de
menu, Motion do popup, Check reservado) e o chevron gira. O turno ocupa
a linha (1 1 240px) e a data é de 220px (0 1 220px); a 390 a data desce.
O input da data deixa de forçar 44px de altura. Quando o salvamento da
troca termina, o foco volta ao gatilho do turno, inclusive depois da
remontagem do formulário, sem tirar o foco de quem foi para outro campo.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/ShiftSelect.tsx src/components/passagens/ShiftSelect.test.tsx src/components/passagens/HandoverHeader.tsx src/components/passagens/HandoverHeader.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-10.txt`

---

### Task 11: Observação em três estados, contador PD-E16 e a fiação nos dois formulários

**Spec:** §6.2 (Controles e Estoque, Observação, contador), PD-E6, PD-E16, PD-E18 · **Redator:** R5 · **Depende de:** Task 1, Task 5, Task 6, Task 7

**Files:**
- Create: `src/components/passagens/useNoteDrafts.ts`
- Create: `src/components/passagens/ItemNoteField.tsx`
- Modify: `src/components/passagens/QuantityCounter.tsx` (pílula de 48 em todas as larguras, botões de 40 com área de 44 por `::after`, aperto em `PRESS_SCALE_COUNTER`, valor 0 em `muted-foreground`)
- Modify: `src/components/passagens/ItemLineField.tsx` (novas props da observação; o `<li>` e o nome no desenho do protótipo)
- Modify: `src/components/passagens/useHandoverAutosave.ts` (opção `hasLocalDraft`)
- Modify: `src/components/passagens/HandoverFields.tsx` (repassa `noteDrafts`, `onNoteConfirm`, `onNoteDelete`; sem `divide-y`)
- Modify: `src/components/passagens/HandoverForm.tsx` e `src/components/passagens/CorrectionForm.tsx` (a fiação)
- Modify: `e2e/passagem.spec.ts` (cenário (a): a observação agora se confirma e reabre como bloco), `e2e/touch-targets.spec.ts` (a folga do `::after`)
- Modify: `.context/ui-registry.md`
- Test: `src/components/passagens/useNoteDrafts.test.tsx` (novo), `src/components/passagens/ItemNoteField.test.tsx` (novo), `src/components/passagens/ItemLineField.test.tsx` (reescrito), `src/components/passagens/QuantityCounter.test.tsx`, `src/components/passagens/useHandoverAutosave.test.tsx`, `src/components/passagens/HandoverFields.test.tsx`, `src/components/passagens/HandoverForm.test.tsx`, `src/components/passagens/CorrectionForm.test.tsx`, `src/components/passagens/NewHandover.test.tsx` (uma asserção)
- Delete: `src/components/passagens/ItemLineField.harness.test.tsx` (cada caso tem substituto em `ItemNoteField.test.tsx`; o mapa está no Step 8)

**Testes existentes que mudam** (`grep -rl "ItemLineField\|Observação de\|Adicionar observação\|QuantityCounter" src test e2e`):

| Arquivo | O que muda |
|---|---|
| `ItemLineField.test.tsx` | reescrito: as props `onNoteChange`/`onNoteCommit` saem |
| `ItemLineField.harness.test.tsx` | apagado, os 8 casos migram para `ItemNoteField.test.tsx` |
| `QuantityCounter.test.tsx` | o teste da pílula (sem `max-md:h-[52px]`), o de alvo de 44 (agora por `::after`), o do valor 0 e os de aperto |
| `HandoverFields.test.tsx` | o `setup` ganha o `Host` com `useNoteDrafts`; o teste "observação manda note" é reescrito |
| `HandoverForm.test.tsx` (linha 216) | observação salva abre como bloco "Editar observação de …", não como campo |
| `NewHandover.test.tsx` (linha 223) | a mesma asserção |
| `CorrectionForm.test.tsx` (linha 135) | a mesma asserção; o teste "a observação do item entra na correção" continua como está (prova que registrar com o campo aberto confirma o texto) |
| `e2e/passagem.spec.ts` (a) | `fill` + Enter; depois do reload o bloco "Editar observação de …" |
| `e2e/touch-targets.spec.ts` | o auxiliar `smallTargets` soma os 4px do `after:-inset-0.5` |
| `e2e/regressoes.spec.ts` | **nada**: só abre o editor e mede o campo aberto (16px, fundo `--accent`), que continua valendo |

**Interfaces:**
- Consumes (de tarefas anteriores):
  - Task 1: `initialValues(state)`, `applyChange(values, change)` e `sameValues(a, b)` de `@/features/handovers/handoverValues` (os dois formulários já os importam de lá).
  - Task 5: `PRESS_SCALE_COUNTER` (`@/lib/motion`, 0,9) e `Button variant="danger-soft"`.
  - Task 6: `Input` com `variant="surface"` e `tone="accent" | "card" | "on-pastel"` (altura 44, raio 16, 16px em todas as larguras).
  - Task 7: `showUndoToast({ message, onUndo, undoLabel? }): string | number` de `@/components/ui/toast-undo`.
- Produces (o contrato, sem mudança de nome):
  - `useNoteDrafts(): NoteDrafts` e o tipo `NoteDrafts` (`drafts`, `isOpen`, `open`, `change`, `cancel`, `confirm`, `confirmAll`, `hasOpen`).
  - `ItemNoteField({ itemName, note, draft, onOpen, onDraftChange, onCancel, onConfirm, onDelete, disabled? })`.
  - `ItemLineField` com `noteDraft`, `onNoteOpen`, `onNoteDraftChange`, `onNoteCancel`, `onNoteConfirm`, `onNoteDelete` e `changedFrom?: string | null` (só entra no tipo; a Task 18 o lê).
  - `HandoverFields` com `noteDrafts: NoteDrafts`, `onNoteConfirm(itemId)` e `onNoteDelete(itemId)` (obrigatórias).
  - `useHandoverAutosave` com `hasLocalDraft?: boolean`.
  - Dentro do `HandoverForm`: `confirmOpenNotes()` (confirma toda observação aberta; chamado por `submit()`, `openSummary()` e pelo `beforeNavigate` do cabeçalho). A Task 13 reaproveita; não reescreve.

**Decisões desta tarefa** (para o revisor):
1. **Quem confirma o quê.** O texto aberto vive só no `useNoteDrafts` (ref + state: `confirm` e `confirmAll` leem a ref, então funcionam no mesmo evento do último `change`). Só `confirm` devolve texto, e devolve `undefined` na segunda chamada: o blur que alguns navegadores disparam ao desmontar o campo depois do Enter nunca grava duas vezes.
2. **O X nunca grava.** X, ✓ e excluir seguram o foco no campo com `onPointerDown` **e** `onMouseDown` com `preventDefault` (alguns navegadores só respeitam o segundo); assim o blur do clique não confirma antes do `onClick`. O teste prova o X depois de digitar, no componente e no formulário.
3. **Blur para fora do grupo** (`relatedTarget` fora do campo, do X, do ✓): com texto confirma; com o campo vazio **cancela** (uma observação salva que a pessoa esvaziou e largou não some; apagar é pelo ✓/Enter vazio ou pela lixeira).
4. **Foco devolvido** ao gatilho que abriu (botão "Adicionar" ou bloco "Editar") quando a edição fecha por X, Esc, ✓, Enter ou excluir (spec §7).
5. **Rascunho no aviso de saída:** só conta quando há texto (`trim() !== ""`); o editor recém-aberto e vazio não dispara o `beforeunload`.
6. **Contador:** o − e o + passam a ser `PressButton` direto (como o `FiltersButton`) com `pressScale={PRESS_SCALE_COUNTER}`; a classe `max-md:size-11` sai (PD-E16). A Solicitação (`RequestForm`) usa o mesmo contador e herda o desenho: a F rerroda o par dela.

- [ ] **Step 1: Escrever o teste do hook `useNoteDrafts`**

Criar `src/components/passagens/useNoteDrafts.test.tsx` (é `.tsx` porque o Vitest só roda jsdom em `*.test.tsx`):

```tsx
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useNoteDrafts } from "./useNoteDrafts";

describe("useNoteDrafts", () => {
  it("começa sem nenhuma observação aberta", () => {
    const { result } = renderHook(() => useNoteDrafts());

    expect(result.current.drafts).toEqual({});
    expect(result.current.hasOpen).toBe(false);
    expect(result.current.isOpen("a")).toBe(false);
  });

  it("abrir guarda o texto inicial e marca só aquele item como aberto", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.open("a", "box 4"));

    expect(result.current.drafts).toEqual({ a: "box 4" });
    expect(result.current.isOpen("a")).toBe(true);
    expect(result.current.isOpen("b")).toBe(false);
    expect(result.current.hasOpen).toBe(true);
  });

  it("abrir com texto vazio também conta como aberto", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.open("a", ""));

    expect(result.current.isOpen("a")).toBe(true);
    expect(result.current.drafts).toEqual({ a: "" });
  });

  it("digitar troca o texto do item aberto e não toca nos outros", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => {
      result.current.open("a", "x");
      result.current.open("b", "y");
    });
    act(() => result.current.change("a", "xy"));

    expect(result.current.drafts).toEqual({ a: "xy", b: "y" });
  });

  it("digitar num item fechado não abre nada", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.change("a", "texto"));

    expect(result.current.drafts).toEqual({});
    expect(result.current.hasOpen).toBe(false);
  });

  it("cancelar fecha só aquele item e não devolve texto nenhum", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => {
      result.current.open("a", "x");
      result.current.open("b", "y");
    });
    act(() => result.current.cancel("a"));

    expect(result.current.drafts).toEqual({ b: "y" });
    expect(result.current.isOpen("a")).toBe(false);
  });

  it("cancelar um item fechado não faz nada", () => {
    const { result } = renderHook(() => useNoteDrafts());

    act(() => result.current.cancel("a"));

    expect(result.current.drafts).toEqual({});
  });

  it("confirmar devolve o texto sem espaços nas pontas e fecha o item", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined;

    act(() => result.current.open("a", "  box 4  "));
    act(() => {
      confirmed = result.current.confirm("a");
    });

    expect(confirmed).toBe("box 4");
    expect(result.current.isOpen("a")).toBe(false);
    expect(result.current.hasOpen).toBe(false);
  });

  it("confirmar de novo (o blur que sobra depois do Enter) devolve undefined", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let first: string | undefined;
    let second: string | undefined = "ainda não rodou";

    act(() => result.current.open("a", "abc"));
    act(() => {
      first = result.current.confirm("a");
      second = result.current.confirm("a");
    });

    expect(first).toBe("abc");
    expect(second).toBeUndefined();
  });

  it("confirmar um item que nunca abriu devolve undefined", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined = "ainda não rodou";

    act(() => {
      confirmed = result.current.confirm("nunca-abriu");
    });

    expect(confirmed).toBeUndefined();
  });

  it("texto só de espaços vira vazio, nunca undefined (apagar é uma escolha)", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined;

    act(() => result.current.open("a", "   "));
    act(() => {
      confirmed = result.current.confirm("a");
    });

    expect(confirmed).toBe("");
  });

  it("confirmar no mesmo evento da última tecla enxerga o texto novo", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: string | undefined;

    act(() => {
      result.current.open("a", "x");
      result.current.change("a", "  xy ");
      confirmed = result.current.confirm("a");
    });

    expect(confirmed).toBe("xy");
    expect(result.current.drafts).toEqual({});
  });

  it("confirmAll devolve todos com trim, fecha todos e zera o hasOpen", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: { itemId: string; value: string }[] = [];

    act(() => {
      result.current.open("a", " um ");
      result.current.open("b", "dois");
      result.current.open("c", "   ");
    });
    act(() => {
      confirmed = result.current.confirmAll();
    });

    expect(confirmed).toEqual([
      { itemId: "a", value: "um" },
      { itemId: "b", value: "dois" },
      { itemId: "c", value: "" },
    ]);
    expect(result.current.drafts).toEqual({});
    expect(result.current.hasOpen).toBe(false);
  });

  it("confirmAll sem nada aberto devolve lista vazia", () => {
    const { result } = renderHook(() => useNoteDrafts());
    let confirmed: { itemId: string; value: string }[] = [
      { itemId: "ainda não rodou", value: "" },
    ];

    act(() => {
      confirmed = result.current.confirmAll();
    });

    expect(confirmed).toEqual([]);
  });

  it("as funções mantêm a identidade entre renders (efeitos de quem usa não rodam à toa)", () => {
    const { result } = renderHook(() => useNoteDrafts());
    const first = result.current;

    act(() => first.open("a", "x"));

    expect(result.current.open).toBe(first.open);
    expect(result.current.change).toBe(first.change);
    expect(result.current.cancel).toBe(first.cancel);
    expect(result.current.confirm).toBe(first.confirm);
    expect(result.current.confirmAll).toBe(first.confirmAll);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/useNoteDrafts.test.tsx` · Expected: FAIL com `Failed to resolve import "./useNoteDrafts"`.

- [ ] **Step 3: Implementar o hook**

Criar `src/components/passagens/useNoteDrafts.ts`:

```ts
"use client";

import { useCallback, useMemo, useRef, useState } from "react";

// O texto da observação enquanto a pessoa edita (PD-E6). Mora aqui, fora dos valores do formulário:
// digitar não mexe no formulário nem no autosave; o texto só vai quando alguém confirma.
export type NoteDrafts = {
  /** itemId → texto em edição (só os abertos). */
  drafts: Readonly<Record<string, string>>;
  isOpen(itemId: string): boolean;
  open(itemId: string, initial: string): void;
  change(itemId: string, text: string): void;
  /** X e Esc: fecha e descarta. */
  cancel(itemId: string): void;
  /** Fecha e devolve o texto com `trim`; `undefined` se o item não estava aberto. */
  confirm(itemId: string): string | undefined;
  /** Fecha todos e devolve os textos com `trim` (entregar, ver o resumo, trocar turno ou data). */
  confirmAll(): { itemId: string; value: string }[];
  hasOpen: boolean;
};

type Drafts = Readonly<Record<string, string>>;

function without(drafts: Drafts, itemId: string): Drafts {
  const { [itemId]: _closed, ...rest } = drafts;
  return rest;
}

export function useNoteDrafts(): NoteDrafts {
  // A fonte de verdade é a ref: `confirm` e `confirmAll` rodam no mesmo evento do último `change`,
  // antes de o state renderizar. O state só existe para a tela acompanhar.
  const latest = useRef<Drafts>({});
  const [drafts, setDrafts] = useState<Drafts>({});

  const write = useCallback((next: Drafts) => {
    latest.current = next;
    setDrafts(next);
  }, []);

  const open = useCallback(
    (itemId: string, initial: string) => {
      write({ ...latest.current, [itemId]: initial });
    },
    [write],
  );

  const change = useCallback(
    (itemId: string, text: string) => {
      if (latest.current[itemId] === undefined) return;
      write({ ...latest.current, [itemId]: text });
    },
    [write],
  );

  const cancel = useCallback(
    (itemId: string) => {
      if (latest.current[itemId] === undefined) return;
      write(without(latest.current, itemId));
    },
    [write],
  );

  const confirm = useCallback(
    (itemId: string): string | undefined => {
      const text = latest.current[itemId];
      if (text === undefined) return undefined;
      write(without(latest.current, itemId));
      return text.trim();
    },
    [write],
  );

  const confirmAll = useCallback(() => {
    const entries = Object.entries(latest.current).map(([itemId, text]) => ({
      itemId,
      value: text.trim(),
    }));
    if (entries.length > 0) write({});
    return entries;
  }, [write]);

  const isOpen = useCallback(
    (itemId: string) => drafts[itemId] !== undefined,
    [drafts],
  );

  return useMemo(
    () => ({
      drafts,
      isOpen,
      open,
      change,
      cancel,
      confirm,
      confirmAll,
      hasOpen: Object.keys(drafts).length > 0,
    }),
    [drafts, isOpen, open, change, cancel, confirm, confirmAll],
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/useNoteDrafts.test.tsx` · Expected: PASS (15 testes).

- [ ] **Step 5: Escrever o teste do `ItemNoteField`**

Criar `src/components/passagens/ItemNoteField.test.tsx`. O pai de teste faz o que o formulário faz (guarda o salvo, abre o rascunho, grava só ao confirmar):

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ItemNoteField } from "./ItemNoteField";
import { useNoteDrafts } from "./useNoteDrafts";

const ITEM = "Rede de proteção";
const ID = "a1";

type HarnessProps = {
  itemName?: string;
  initialNote?: string;
  disabled?: boolean;
  onSave?: (text: string) => void;
  onDelete?: () => void;
};

// Pai que faz o que o formulário faz: guarda o texto salvo, abre o rascunho local e só grava ao confirmar.
function Harness({
  itemName = ITEM,
  initialNote = "",
  disabled = false,
  onSave = () => {},
  onDelete = () => {},
}: HarnessProps) {
  const [note, setNote] = useState(initialNote);
  const drafts = useNoteDrafts();
  return (
    <TooltipProvider>
      <ItemNoteField
        itemName={itemName}
        note={note}
        draft={drafts.drafts[ID]}
        disabled={disabled}
        onOpen={() => drafts.open(ID, note)}
        onDraftChange={(text) => drafts.change(ID, text)}
        onCancel={() => drafts.cancel(ID)}
        onConfirm={() => {
          const text = drafts.confirm(ID);
          if (text === undefined || text === note) return;
          setNote(text);
          onSave(text);
        }}
        onDelete={() => {
          setNote("");
          onDelete();
        }}
      />
    </TooltipProvider>
  );
}

function setup(props: HarnessProps = {}) {
  const onSave = vi.fn();
  const onDelete = vi.fn();
  render(<Harness onSave={onSave} onDelete={onDelete} {...props} />);
  return { user: userEvent.setup(), onSave, onDelete };
}

const add = () =>
  screen.getByRole("button", { name: `Adicionar observação em ${ITEM}` });
const field = () =>
  screen.getByRole("textbox", { name: `Observação de ${ITEM}` });
const cancel = () =>
  screen.getByRole("button", { name: `Cancelar observação de ${ITEM}` });
const save = () =>
  screen.getByRole("button", { name: `Salvar observação de ${ITEM}` });
const saved = () =>
  screen.getByRole("button", { name: `Editar observação de ${ITEM}` });
const remove = () =>
  screen.getByRole("button", { name: `Excluir observação de ${ITEM}` });

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("ItemNoteField — estado 1: sem observação", () => {
  it("mostra só o botão 'Adicionar observação', sem campo e sem bloco", () => {
    setup();

    expect(add()).toHaveTextContent("Adicionar observação");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Editar observação/ }),
    ).not.toBeInTheDocument();
  });

  it("o botão é discreto (32px, transparente, recuado 8px) e tem 44px no celular", () => {
    setup();

    expect(add()).toHaveClass(
      "h-8",
      "max-md:h-11",
      "-ml-2",
      "rounded-full",
      "bg-transparent",
      "text-muted-foreground",
    );
  });

  it("o nome do item longo cabe no rótulo sem quebrar o botão", () => {
    const longName = "Rede de proteção para carga paletizada ".repeat(4).trim();
    setup({ itemName: longName });

    expect(
      screen.getByRole("button", {
        name: `Adicionar observação em ${longName}`,
      }),
    ).toBeInTheDocument();
  });
});

describe("ItemNoteField — estado 2: editando", () => {
  it("abrir mostra o campo vazio com o foco, 200 caracteres e o ✓ desabilitado", async () => {
    const { user } = setup();

    await user.click(add());

    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("maxlength", "200");
    expect(field()).toHaveAttribute("placeholder", "Observação");
    expect(save()).toBeDisabled();
    expect(cancel()).toBeEnabled();
  });

  it("o campo não aceita mais de 200 caracteres (colar 250 corta em 200)", async () => {
    const { user } = setup();

    await user.click(add());
    await user.click(field());
    await user.paste("x".repeat(250));

    expect(field()).toHaveValue("x".repeat(200));
  });

  it("digitar habilita o ✓; só espaços não habilita", async () => {
    const { user } = setup();

    await user.click(add());
    await user.type(field(), "   ");
    expect(save()).toBeDisabled();

    await user.type(field(), "a");
    expect(save()).toBeEnabled();
  });

  it("Enter confirma: grava o texto sem espaços nas pontas, mostra o bloco e devolve o foco a ele", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "  box 4  {Enter}");

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("box 4");
    expect(saved()).toHaveTextContent("box 4");
    expect(saved()).toHaveFocus();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("o ✓ confirma uma vez só (o blur do clique não confirma de novo)", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc");
    await user.click(save());

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("abc");
    expect(saved()).toHaveTextContent("abc");
  });

  it("tocar no X depois de digitar não confirma nem grava, e o foco vai ao botão de adicionar (PD-E6)", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "texto que não pode sobrar");
    await user.click(cancel());

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(add()).toBeInTheDocument();
    expect(add()).toHaveFocus();
  });

  it("Esc descarta, não grava e devolve o foco ao botão de adicionar", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc{Escape}");

    expect(onSave).not.toHaveBeenCalled();
    expect(add()).toHaveFocus();
  });

  it("Enter com o texto só de espaços fecha sem gravar", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "   {Enter}");

    expect(onSave).not.toHaveBeenCalled();
    expect(add()).toBeInTheDocument();
  });

  it("sair do campo para fora do grupo confirma o texto", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc");
    await user.click(document.body);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("abc");
    expect(saved()).toHaveTextContent("abc");
  });

  it("mover o foco do campo para o X (dentro do grupo) não confirma nada", async () => {
    const { user, onSave } = setup();

    await user.click(add());
    await user.type(field(), "abc");
    await user.tab();

    expect(cancel()).toHaveFocus();
    expect(onSave).not.toHaveBeenCalled();
    expect(field()).toHaveValue("abc");
  });

  it("os botões do grupo têm tooltip", async () => {
    const { user } = setup();

    await user.click(add());
    await user.type(field(), "a");
    hover(cancel());
    await waitFor(() =>
      expect(screen.getByText("Cancelar (Esc)")).toBeInTheDocument(),
    );
    hover(save());
    await waitFor(() =>
      expect(screen.getByText("Salvar (Enter)")).toBeInTheDocument(),
    );
  });
});

describe("ItemNoteField — estado 3: salva", () => {
  it("mostra o texto no bloco e o botão de excluir, sem campo", () => {
    setup({ initialNote: "box 4" });

    expect(saved()).toHaveTextContent("box 4");
    expect(remove()).toBeEnabled();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Adicionar observação/ }),
    ).not.toBeInTheDocument();
  });

  it("um texto longo quebra dentro do bloco, sem empurrar o excluir", () => {
    const longNote = "palavra ".repeat(25).trim();
    setup({ initialNote: longNote });

    expect(saved()).toHaveTextContent(longNote);
    expect(saved()).toHaveClass("min-w-0", "flex-1");
    expect(remove()).toBeInTheDocument();
  });

  it("clicar no bloco abre o campo com o texto salvo, com o foco e o cursor no fim", async () => {
    const { user } = setup({ initialNote: "box 4" });

    await user.click(saved());

    expect(field()).toHaveValue("box 4");
    expect(field()).toHaveFocus();
    expect((field() as HTMLInputElement).selectionStart).toBe(5);
    expect(save()).toBeEnabled();
  });

  it("Enter sem mudar o texto não grava de novo", async () => {
    const { user, onSave } = setup({ initialNote: "box 4" });

    await user.click(saved());
    await user.keyboard("{Enter}");

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveFocus();
  });

  it("editar e apertar Esc volta ao texto salvo, sem gravar", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.type(field(), "d");
    expect(field()).toHaveValue("abcd");
    await user.keyboard("{Escape}");

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveTextContent("abc");
  });

  it("editar e tocar no X volta ao texto salvo, sem gravar", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.type(field(), "d");
    await user.click(cancel());

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveTextContent("abc");
  });

  it("depois de salvar o novo texto, o Esc volta a ele e não ao antigo", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.type(field(), "d{Enter}");
    expect(onSave).toHaveBeenLastCalledWith("abcd");
    await user.click(saved());
    await user.type(field(), "e{Escape}");

    expect(saved()).toHaveTextContent("abcd");
  });

  it("esvaziar o texto salvo habilita o ✓; confirmar grava vazio e volta ao botão de adicionar", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.clear(field());
    expect(save()).toBeEnabled();
    await user.click(save());

    expect(onSave).toHaveBeenCalledWith("");
    expect(add()).toBeInTheDocument();
    expect(add()).toHaveFocus();
  });

  it("largar o campo vazio sobre uma observação salva não a apaga (blur cancela)", async () => {
    const { user, onSave } = setup({ initialNote: "abc" });

    await user.click(saved());
    await user.clear(field());
    await user.click(document.body);

    expect(onSave).not.toHaveBeenCalled();
    expect(saved()).toHaveTextContent("abc");
  });

  it("excluir chama onDelete, volta ao estado 1 e leva o foco ao botão de adicionar", async () => {
    const { user, onDelete, onSave } = setup({ initialNote: "abc" });

    await user.click(remove());

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(add()).toBeInTheDocument();
    expect(add()).toHaveFocus();
  });

  it("o excluir tem tooltip", async () => {
    setup({ initialNote: "abc" });

    hover(remove());

    await waitFor(() =>
      expect(screen.getByText("Excluir observação")).toBeInTheDocument(),
    );
  });
});

describe("ItemNoteField — desabilitado", () => {
  it("trava o botão de adicionar", () => {
    setup({ disabled: true });

    expect(add()).toBeDisabled();
  });

  it("trava o bloco e o excluir da observação salva", () => {
    setup({ initialNote: "abc", disabled: true });

    expect(saved()).toBeDisabled();
    expect(remove()).toBeDisabled();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/ItemNoteField.test.tsx` · Expected: FAIL com `Failed to resolve import "./ItemNoteField"`.

- [ ] **Step 7: Implementar o `ItemNoteField`**

Criar `src/components/passagens/ItemNoteField.tsx`:

```tsx
"use client";

import { Check, PencilLine, Plus, Trash2, X } from "lucide-react";
import {
  type FocusEvent,
  type KeyboardEvent,
  type SyntheticEvent,
  useEffect,
  useRef,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ITEM_NOTE_MAX_LENGTH } from "@/features/handovers/limits";

// X, ✓ e excluir seguram o foco onde ele está (PD-E6): sem isso, apertar o X depois de digitar tira o
// foco do campo, o blur confirma o texto e o X chegaria tarde demais para descartar. Os dois eventos,
// porque nem todo navegador respeita o `preventDefault` do ponteiro para o foco. O `click` segue normal.
const keepFocus = (event: SyntheticEvent) => event.preventDefault();
const KEEP_FOCUS = { onPointerDown: keepFocus, onMouseDown: keepFocus };

// A observação de um item em três estados (README "Estado"): (1) "+ Adicionar observação", (2) editando
// (campo, X e ✓) e (3) salva (bloco clicável e excluir). O texto em edição é o `draft`, do pai
// (`useNoteDrafts`); quem grava é o pai, ao receber `onConfirm`.
export function ItemNoteField({
  itemName,
  note,
  draft,
  onOpen,
  onDraftChange,
  onCancel,
  onConfirm,
  onDelete,
  disabled = false,
}: {
  itemName: string;
  /** O salvo; "" = sem observação. */
  note: string;
  /** Aberto quando `!== undefined`. */
  draft: string | undefined;
  /** Abre com o texto salvo. */
  onOpen: () => void;
  onDraftChange: (text: string) => void;
  /** X e Esc. */
  onCancel: () => void;
  /** ✓, Enter e blur para fora do grupo. */
  onConfirm: () => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
  const editing = draft !== undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  // Fechou por uma ação da pessoa (X, Esc, ✓, Enter, excluir): o foco volta ao gatilho que abriu. Quando
  // o foco já saiu do grupo (blur), ele fica onde a pessoa pôs.
  const restoreFocus = useRef(false);

  useEffect(() => {
    if (!editing) return;
    restoreFocus.current = false;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [editing]);

  // Sem lista de dependências de propósito: depois de excluir, `editing` não muda e só `note` muda.
  useEffect(() => {
    if (editing || !restoreFocus.current) return;
    restoreFocus.current = false;
    openerRef.current?.focus();
  });

  function finish(action: () => void) {
    restoreFocus.current = true;
    action();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      finish(onConfirm);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finish(onCancel);
    }
  }

  // O grupo do editor é o campo, o X e o ✓. Sair dele confirma o que há de texto; campo vazio cancela
  // (uma observação salva que foi esvaziada e largada não some: apagar é o ✓ vazio ou a lixeira).
  function handleGroupBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    if ((draft ?? "").trim() === "") onCancel();
    else onConfirm();
  }

  if (editing) {
    const canSave = draft.trim() !== "" || note !== "";
    return (
      <div
        role="group"
        aria-label={`Editando observação de ${itemName}`}
        className="flex items-center gap-2"
        onBlur={handleGroupBlur}
      >
        <Input
          ref={inputRef}
          variant="surface"
          tone="accent"
          type="text"
          autoComplete="off"
          maxLength={ITEM_NOTE_MAX_LENGTH}
          placeholder="Observação"
          aria-label={`Observação de ${itemName}`}
          className="min-w-0 flex-1"
          value={draft}
          disabled={disabled}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="surface"
                size="icon-pill"
                className="bg-accent"
                aria-label={`Cancelar observação de ${itemName}`}
                disabled={disabled}
                onClick={() => finish(onCancel)}
                {...KEEP_FOCUS}
              />
            }
          >
            <X aria-hidden strokeWidth={2.4} />
          </TooltipTrigger>
          <TooltipContent>Cancelar (Esc)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-pill"
                className="disabled:opacity-40"
                aria-label={`Salvar observação de ${itemName}`}
                disabled={disabled || !canSave}
                onClick={() => finish(onConfirm)}
                {...KEEP_FOCUS}
              />
            }
          >
            <Check aria-hidden strokeWidth={2.6} />
          </TooltipTrigger>
          <TooltipContent>Salvar (Enter)</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  if (note !== "") {
    return (
      <div className="flex items-center gap-2">
        <button
          ref={openerRef}
          type="button"
          aria-label={`Editar observação de ${itemName}`}
          disabled={disabled}
          onClick={onOpen}
          className="flex min-h-11 min-w-0 flex-1 cursor-text items-center gap-2.5 rounded-[16px] bg-accent px-4 py-2.5 text-left text-[15px] leading-[1.4] outline-none transition-[filter] hover:brightness-[1.08] focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:opacity-60"
        >
          <PencilLine
            aria-hidden
            className="size-[15px] flex-none text-muted-foreground"
          />
          <span className="min-w-0 flex-1 break-words">{note}</span>
        </button>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="danger-soft"
                size="icon-pill"
                aria-label={`Excluir observação de ${itemName}`}
                disabled={disabled}
                onClick={() => finish(onDelete)}
                {...KEEP_FOCUS}
              />
            }
          >
            <Trash2 aria-hidden className="size-[17px]" />
          </TooltipTrigger>
          <TooltipContent>Excluir observação</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  return (
    <button
      ref={openerRef}
      type="button"
      aria-label={`Adicionar observação em ${itemName}`}
      disabled={disabled}
      onClick={onOpen}
      className="-ml-2 inline-flex h-8 items-center gap-1.5 self-start rounded-full bg-transparent pr-3 pl-2 text-[13.5px] leading-[normal] font-medium text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid disabled:opacity-60 max-md:h-11"
    >
      <Plus aria-hidden className="size-3.5" strokeWidth={2.4} />
      Adicionar observação
    </button>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/ItemNoteField.test.tsx` · Expected: PASS (27 testes).

  Mapa dos 8 casos do `ItemLineField.harness.test.tsx` (apagado no Step 14) para os substitutos: "depois de digitar, o salvar está habilitado" → "digitar habilita o ✓"; "X depois de digitar sobre vazio fecha e grava vazio" → **mudou de propósito** para "tocar no X … não confirma nem grava" (o PT-02 era o blur confirmando antes do X); "Esc … volta ao texto anterior" → "editar e apertar Esc volta ao texto salvo"; "depois do salvar, Esc volta ao texto confirmado" → "depois de salvar o novo texto, o Esc volta a ele"; "Enter confirma e atualiza a referência" → "Enter confirma" + "Enter sem mudar o texto não grava de novo"; "esvaziar sobre 'abc' habilita o salvar…" → "esvaziar o texto salvo habilita o ✓"; "sair do campo (blur) grava" → "sair do campo para fora do grupo confirma"; "desabilitado trava o cancelar e o salvar" → bloco "desabilitado".

- [ ] **Step 9: Contador (`QuantityCounter`): atualizar os testes e ver falhar**

Em `src/components/passagens/QuantityCounter.test.tsx`:

(a) Acrescentar aos imports do topo (o arquivo já importa `fireEvent, render, screen, waitFor`, `userEvent`, `useState`, `describe, expect, it, vi`, `TooltipProvider` e `heightUnit, TOUCH_UNIT`):

```tsx
import { afterEach } from "vitest";
import { PRESS_SCALE_COUNTER } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
```

(juntar o `afterEach` à linha `import { describe, expect, it, vi } from "vitest";`; o `bun run format` do Step 23 ordena os imports).

(b) Substituir o `describe("QuantityCounter — pílula do handoff de passagem", …)` inteiro (do `describe(` até o `});` que o fecha, logo antes de `describe("QuantityCounter", …)`) por:

```tsx
describe("QuantityCounter — pílula do handoff de passagem", () => {
  it("a pílula é de 48px em accent, com padding 4, em todas as larguras (PD-E16)", () => {
    setup();

    const pill = minus().parentElement;
    expect(pill).toHaveClass("h-12", "rounded-full", "bg-accent", "p-1");
    expect(pill?.className).not.toMatch(/max-md:h-/);
  });

  it("os botões têm 40px de desenho e 44px de área abaixo de 860px (::after de 2px por lado)", () => {
    setup();

    for (const button of [minus(), plus()]) {
      expect(button).toHaveClass(
        "size-10",
        "rounded-full",
        "border-0",
        "max-md:relative",
        "max-md:after:absolute",
        "max-md:after:-inset-0.5",
      );
      expect(button.className).not.toMatch(/max-md:size-/);
    }
  });

  it("o − é transparente e o + é a tinta primária", () => {
    setup();

    expect(minus()).toHaveClass("bg-transparent");
    expect(plus()).toHaveClass("bg-primary", "text-primary-foreground");
  });

  it("o valor é Satoshi 900/20 e fica em muted-foreground enquanto é 0", async () => {
    setup();

    expect(input()).toHaveClass(
      "w-14",
      "font-heading",
      "md:text-[20px]",
      "font-black",
      "tabular-nums",
      "text-muted-foreground",
    );
    await userEvent.click(plus());
    expect(input()).toHaveClass("text-foreground");
    expect(input()).not.toHaveClass("text-muted-foreground");
  });

  it("a unidade fica ao lado, com 52px no mínimo", () => {
    setup();

    expect(screen.getByText(/^rol/)).toHaveClass("min-w-[52px]", "text-[14px]");
  });
});

describe("QuantityCounter — aperto dos botões (PRESS_SCALE_COUNTER)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  function mount(initial = 3) {
    function Harness() {
      const [value, setValue] = useState(initial);
      return (
        <MotionTree>
          <TooltipProvider>
            <QuantityCounter
              label={LABEL}
              unit="rolo"
              value={value}
              onChange={setValue}
            />
          </TooltipProvider>
        </MotionTree>
      );
    }
    render(<Harness />);
  }

  const press = (element: HTMLElement) =>
    fireEvent.pointerDown(element, { pointerType: "mouse", button: 0 });
  const release = (element: HTMLElement) =>
    fireEvent.pointerUp(element, { pointerType: "mouse", button: 0 });

  it("o + encolhe até 0,9 ao apertar e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    mount();

    expect(PRESS_SCALE_COUNTER).toBe(0.9);
    press(plus());
    await waitFor(() =>
      expect(scaleOf(plus().style.transform)).toBe(PRESS_SCALE_COUNTER),
    );
    release(plus());
    await waitFor(() => expect(plus().style.transform).toBe("none"));
  });

  it("o − também encolhe até 0,9", async () => {
    restoreMedia = stubReducedMotion(false);
    mount();

    press(minus());
    await waitFor(() =>
      expect(scaleOf(minus().style.transform)).toBe(PRESS_SCALE_COUNTER),
    );
    release(minus());
    await waitFor(() => expect(minus().style.transform).toBe("none"));
  });

  it("com movimento reduzido nenhum dos dois encolhe, e o clique continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    mount();

    press(plus());
    await wait(250);
    expect(plus().style.transform).toBe("");
    release(plus());
    fireEvent.click(plus());
    expect(input()).toHaveValue("4");
  });
});
```

(c) Substituir o `it("botões e campo têm alvo de 44px no celular e texto de 16px", …)` inteiro por:

```tsx
  it("o campo tem alvo de 44px no celular e texto de 16px (os botões ganham a área por ::after)", () => {
    setup();

    expect(heightUnit(input().className, "max-md:")).toBe(TOUCH_UNIT);
    expect(input()).toHaveClass(
      "font-heading",
      "text-base",
      "md:text-[20px]",
      "tabular-nums",
      "text-center",
    );
    expect(input()).toHaveAttribute("inputmode", "numeric");
  });
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/QuantityCounter.test.tsx src/components/passagens/QuantityCounter.min.test.tsx` · Expected: FAIL em "os botões têm 40px de desenho e 44px de área…" (`max-md:after:absolute` ausente) e em "o + encolhe até 0,9" (hoje o `Button` encolhe a 0,97).

- [ ] **Step 11: Implementar o contador**

Substituir o conteúdo de `src/components/passagens/QuantityCounter.tsx` por:

```tsx
"use client";

import { cn } from "cn";
import { Minus, Plus } from "lucide-react";
import { type ChangeEvent, useState } from "react";

import { PressButton } from "@/components/motion/PressButton";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MAX_QUANTITY } from "@/features/handovers/limits";
import {
  parseQuantity,
  sanitizeQuantityInput,
  stepQuantity,
} from "@/features/handovers/quantity";
import { PRESS_SCALE_COUNTER } from "@/lib/motion";

// O botão do contador: 40px de desenho em todas as larguras (PD-E16). Abaixo de 860px o `::after` de 2px
// por lado dá a área de toque de 44px sem mudar o desenho (cabe dentro da pílula de 48). O aperto é do
// Motion (`PressButton`, 0,9): por isso a lista de transições não tem `transform`.
const STEP_BUTTON =
  "grid size-10 flex-none place-items-center rounded-full border-0 outline-none transition-[background-color,color,opacity] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none max-md:relative max-md:after:absolute max-md:after:-inset-0.5 max-md:after:content-[''] [&_svg]:pointer-events-none";

// Contador de uma contagem inteira de `min` (padrão 0) a 99.999 (ui-rules §2.2:
// número nunca em branco). Só dígitos; o campo pode ficar vazio, ou abaixo do
// mínimo, enquanto a pessoa digita (buffer local), mas ao sair vira o mínimo e
// ele é o valor salvo.
export function QuantityCounter({
  label,
  unit,
  value,
  onChange,
  onCommit,
  disabled = false,
  min = 0,
}: {
  label: string;
  unit: string;
  value: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  disabled?: boolean;
  min?: number;
}) {
  // null = o campo mostra `value`; texto = a pessoa está digitando.
  const [draft, setDraft] = useState<string | null>(null);

  function step(delta: 1 | -1) {
    const next = stepQuantity(value, delta, min);
    setDraft(null);
    onChange(next);
    onCommit?.(next);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const text = sanitizeQuantityInput(event.target.value);
    setDraft(text);
    const parsed = parseQuantity(text);
    if (parsed !== null && parsed >= min) onChange(parsed);
  }

  function handleBlur() {
    if (draft === null) return;
    const final = Math.max(parseQuantity(draft) ?? min, min);
    setDraft(null);
    onChange(final);
    onCommit?.(final);
  }

  return (
    <fieldset className="flex min-w-0 items-center gap-2.5">
      <legend className="sr-only">{label}</legend>
      <div className="flex h-12 items-center gap-1 rounded-full bg-accent p-1">
        <Tooltip>
          <TooltipTrigger
            render={
              <PressButton
                type="button"
                pressScale={PRESS_SCALE_COUNTER}
                className={cn(
                  STEP_BUTTON,
                  "bg-transparent text-foreground disabled:opacity-35",
                )}
                aria-label={`Diminuir ${label}`}
                disabled={disabled || value <= min}
                onClick={() => step(-1)}
              />
            }
          >
            <Minus className="size-4" strokeWidth={2.6} />
          </TooltipTrigger>
          <TooltipContent>Diminuir</TooltipContent>
        </Tooltip>
        <Input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={String(MAX_QUANTITY).length}
          autoComplete="off"
          className={cn(
            "w-14 max-md:h-11 border-0 bg-transparent dark:bg-transparent dark:disabled:bg-transparent text-center font-heading text-base md:text-[20px] leading-none font-black tabular-nums outline-none",
            value === 0 ? "text-muted-foreground" : "text-foreground",
          )}
          aria-label={`Quantidade de ${label}`}
          value={draft ?? String(value)}
          disabled={disabled}
          onFocus={(event) => event.currentTarget.select()}
          onChange={handleChange}
          onBlur={handleBlur}
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <PressButton
                type="button"
                pressScale={PRESS_SCALE_COUNTER}
                className={cn(
                  STEP_BUTTON,
                  "bg-primary text-primary-foreground hover:bg-primary/80 disabled:opacity-50",
                )}
                aria-label={`Aumentar ${label}`}
                disabled={disabled || value >= MAX_QUANTITY}
                onClick={() => step(1)}
              />
            }
          >
            <Plus className="size-4" strokeWidth={2.6} />
          </TooltipTrigger>
          <TooltipContent>Aumentar</TooltipContent>
        </Tooltip>
      </div>
      <span className="min-w-[52px] text-[14px] text-muted-foreground">
        {unit}
      </span>
    </fieldset>
  );
}
```

- [ ] **Step 12: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/QuantityCounter.test.tsx src/components/passagens/QuantityCounter.min.test.tsx` · Expected: PASS (os 6 do `.min` continuam como estão).

- [ ] **Step 13: `ItemLineField`: reescrever o teste e ver falhar**

Substituir todo o conteúdo de `src/components/passagens/ItemLineField.test.tsx` por:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemLine } from "@/features/handovers/types";
import { ItemLineField } from "./ItemLineField";

const LINE: ItemLine = {
  itemId: "a1",
  name: "Rede de proteção",
  unit: "rolo",
  kind: "control",
  quantity: 0,
  note: "",
};

function setup(
  props: {
    line?: ItemLine;
    quantity?: number;
    note?: string;
    noteDraft?: string;
    disabled?: boolean;
  } = {},
) {
  const handlers = {
    onQuantityChange: vi.fn(),
    onQuantityCommit: vi.fn(),
    onNoteOpen: vi.fn(),
    onNoteDraftChange: vi.fn(),
    onNoteCancel: vi.fn(),
    onNoteConfirm: vi.fn(),
    onNoteDelete: vi.fn(),
  };
  render(
    <TooltipProvider>
      <ul>
        <ItemLineField
          line={props.line ?? LINE}
          quantity={props.quantity ?? 0}
          note={props.note ?? ""}
          noteDraft={props.noteDraft}
          disabled={props.disabled}
          {...handlers}
        />
      </ul>
    </TooltipProvider>,
  );
  return handlers;
}

describe("ItemLineField", () => {
  it("mostra o nome em Satoshi 700, o contador e a unidade", () => {
    setup({ quantity: 3 });

    const name = screen.getByText("Rede de proteção", { selector: "span" });
    expect(name).toHaveClass("font-heading", "text-[16px]", "font-bold");
    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("3");
    expect(screen.getByText("rolo")).toBeInTheDocument();
  });

  it("a linha tem borda em cima e padding de 16 (border-top + py-4 do protótipo)", () => {
    setup();

    expect(screen.getByRole("listitem")).toHaveClass(
      "border-t",
      "py-4",
      "gap-2.5",
    );
  });

  it("nome de item longo quebra linha dentro do próprio bloco, sem empurrar o contador", () => {
    const longName = "Rede de proteção reforçada para carga paletizada ".repeat(3);
    setup({ line: { ...LINE, name: longName.trim() } });

    const name = screen.getByText(longName.trim(), { selector: "span" });
    expect(name).toHaveClass("break-words");
    expect(name.parentElement).toHaveClass("min-w-0", "flex-wrap");
  });

  it("+ do contador chama onQuantityChange e onQuantityCommit com o item", async () => {
    const { onQuantityChange, onQuantityCommit } = setup({ quantity: 1 });

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );

    expect(onQuantityChange).toHaveBeenCalledWith(2);
    expect(onQuantityCommit).toHaveBeenCalledWith(2);
  });

  it("sem observação e sem rascunho: o botão de adicionar abre pelo onNoteOpen", async () => {
    const { onNoteOpen } = setup();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );

    expect(onNoteOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("textbox", { name: /Observação de/ })).toBeNull();
  });

  it("com observação salva e sem rascunho: mostra o bloco, nunca o campo", () => {
    setup({ note: "box 4" });

    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
    expect(screen.queryByRole("textbox", { name: /Observação de/ })).toBeNull();
  });

  it("com rascunho aberto: o campo mostra o texto do rascunho, não o salvo", () => {
    setup({ note: "box 4", noteDraft: "box 5" });

    expect(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
    ).toHaveValue("box 5");
  });

  it("digitar chama onNoteDraftChange e nada mais (o autosave não vê o rascunho)", () => {
    const { onNoteDraftChange, onQuantityChange, onQuantityCommit } = setup({
      noteDraft: "",
    });

    fireEvent.change(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      { target: { value: "abc" } },
    );

    expect(onNoteDraftChange).toHaveBeenCalledWith("abc");
    expect(onQuantityChange).not.toHaveBeenCalled();
    expect(onQuantityCommit).not.toHaveBeenCalled();
  });

  it("Enter confirma, Esc cancela e excluir apaga pelos callbacks próprios", async () => {
    const { onNoteConfirm, onNoteCancel, onNoteDelete } = setup({
      note: "box 4",
      noteDraft: "box 5",
    });
    const user = userEvent.setup();
    const input = screen.getByRole("textbox", {
      name: "Observação de Rede de proteção",
    });

    await user.click(input);
    await user.keyboard("{Enter}");
    expect(onNoteConfirm).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(onNoteCancel).toHaveBeenCalledTimes(1);
    expect(onNoteDelete).not.toHaveBeenCalled();
  });

  it("excluir (observação salva) chama onNoteDelete", async () => {
    const { onNoteDelete } = setup({ note: "box 4" });

    await userEvent.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );

    expect(onNoteDelete).toHaveBeenCalledTimes(1);
  });

  it("desabilitado trava o contador e a observação", () => {
    setup({ disabled: true });

    expect(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    ).toBeDisabled();
  });
});
```

Run: `bunx vitest run src/components/passagens/ItemLineField.test.tsx` · Expected: FAIL (as props novas não existem; `onNoteOpen` não é chamado e o `<li>` não tem `border-t`).

- [ ] **Step 14: Implementar o `ItemLineField` e apagar o teste antigo do pai de teste**

Substituir o conteúdo de `src/components/passagens/ItemLineField.tsx` por (sai o `"use client"`: sem estado nem efeito, o componente é só composição; quem o usa já é cliente):

```tsx
import type { ItemLine } from "@/features/handovers/types";
import { ItemNoteField } from "./ItemNoteField";
import { QuantityCounter } from "./QuantityCounter";

// Uma linha de item: nome, contador e a observação em três estados (`ItemNoteField`). O texto em edição
// é o `noteDraft` do pai; quem grava a observação é o pai, em `onNoteConfirm` (PD-E6).
export function ItemLineField({
  line,
  quantity,
  note,
  noteDraft,
  onQuantityChange,
  onQuantityCommit,
  onNoteOpen,
  onNoteDraftChange,
  onNoteCancel,
  onNoteConfirm,
  onNoteDelete,
  disabled = false,
}: {
  line: ItemLine;
  quantity: number;
  /** A observação salva; "" = sem. */
  note: string;
  /** O texto em edição; `undefined` = o editor está fechado. */
  noteDraft: string | undefined;
  onQuantityChange: (value: number) => void;
  onQuantityCommit: (value: number) => void;
  onNoteOpen: () => void;
  onNoteDraftChange: (text: string) => void;
  onNoteCancel: () => void;
  onNoteConfirm: () => void;
  onNoteDelete: () => void;
  /** O valor antes da correção ("20", "outra obs."), para o selo "Era X". Lido a partir da Task 18. */
  changedFrom?: string | null;
  disabled?: boolean;
}) {
  return (
    <li className="flex flex-col gap-2.5 border-t py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_200px] flex-wrap items-center gap-2.5">
          <span className="font-heading text-[16px] leading-[1.3] font-bold break-words">
            {line.name}
          </span>
        </div>
        <QuantityCounter
          label={line.name}
          unit={line.unit}
          value={quantity}
          onChange={onQuantityChange}
          onCommit={onQuantityCommit}
          disabled={disabled}
        />
      </div>
      <ItemNoteField
        itemName={line.name}
        note={note}
        draft={noteDraft}
        onOpen={onNoteOpen}
        onDraftChange={onNoteDraftChange}
        onCancel={onNoteCancel}
        onConfirm={onNoteConfirm}
        onDelete={onNoteDelete}
        disabled={disabled}
      />
    </li>
  );
}
```

Depois apagar o teste do pai de teste antigo (os casos já migraram, ver o mapa do Step 8): `git rm src/components/passagens/ItemLineField.harness.test.tsx`.

Run: `bunx vitest run src/components/passagens/ItemLineField.test.tsx src/components/passagens/ItemNoteField.test.tsx` · Expected: PASS.

  Obs.: `changedFrom` está só no tipo (não é desestruturado) até a Task 18, para o lint não acusar variável sem uso.

- [ ] **Step 15: `useHandoverAutosave`: o rascunho local entra no aviso de saída**

(a) Acrescentar ao `src/components/passagens/useHandoverAutosave.test.tsx`, no fim do `describe` principal, depois do teste "beforeunload também avisa depois de uma falha":

```tsx
  it("hasLocalDraft liga o beforeunload mesmo sem nada na fila, e desligar apaga o aviso", () => {
    const view = renderHook(
      ({ draft }: { draft: boolean }) =>
        useHandoverAutosave({
          ref: REF,
          save: vi.fn(),
          initial: null,
          hasLocalDraft: draft,
        }),
      { initialProps: { draft: false } },
    );
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(unload()).toBe(false);

    view.rerender({ draft: true });
    expect(unload()).toBe(true);
    // O rascunho local não é "não salvo" do motor: o status e o hasUnsaved dele não mudam.
    expect(view.result.current.hasUnsaved).toBe(false);
    expect(view.result.current.status).toEqual({ kind: "idle" });

    view.rerender({ draft: false });
    expect(unload()).toBe(false);
  });

  it("sem a opção hasLocalDraft nada muda (padrão false)", () => {
    const view = renderHook(() =>
      useHandoverAutosave({ ref: REF, save: vi.fn(), initial: null }),
    );
    const event = new Event("beforeunload", { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    view.unmount();
  });
```

Run: `bunx vitest run src/components/passagens/useHandoverAutosave.test.tsx` · Expected: FAIL em "hasLocalDraft liga o beforeunload…" (o 2º `unload()` devolve `false`).

(b) Em `src/components/passagens/useHandoverAutosave.ts`, trocar o tipo das opções:

```ts
export function useHandoverAutosave(options: {
  ref: HandoverRef;
  save: (input: SaveFieldInput) => Promise<AdminResult<SavedField>>;
  initial: SavedMark | null;
  debounceMs?: number;
}): HandoverAutosave {
```

por:

```ts
export function useHandoverAutosave(options: {
  ref: HandoverRef;
  save: (input: SaveFieldInput) => Promise<AdminResult<SavedField>>;
  initial: SavedMark | null;
  debounceMs?: number;
  // Texto digitado que ainda não chegou ao motor (a observação aberta, PD-E6): só entra no aviso de
  // saída. O status e o `hasUnsaved` continuam sendo só os da fila.
  hasLocalDraft?: boolean;
}): HandoverAutosave {
```

e trocar o efeito do aviso:

```ts
  // Só avisa ao sair da página enquanto houver algo não salvo.
  useEffect(() => {
    if (!view.hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [view.hasUnsaved]);
```

por:

```ts
  // Só avisa ao sair da página enquanto houver algo não salvo (na fila ou digitado e ainda local).
  const warnOnLeave = view.hasUnsaved || options.hasLocalDraft === true;
  useEffect(() => {
    if (!warnOnLeave) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [warnOnLeave]);
```

Run: `bunx vitest run src/components/passagens/useHandoverAutosave.test.tsx` · Expected: PASS (os 31 de hoje e os 2 novos).

- [ ] **Step 16: `HandoverFields`: atualizar o teste (o `Host` com `useNoteDrafts`) e ver falhar**

Em `src/components/passagens/HandoverFields.test.tsx`:

(a) Acrescentar aos imports `import type { ComponentProps } from "react";` e `import { useNoteDrafts } from "./useNoteDrafts";`.

(b) Substituir a função `setup` (de `function setup(props: Partial<Parameters<typeof HandoverFields>[0]> = {}) {` até o `}` que a fecha) por:

```tsx
type FieldsProps = ComponentProps<typeof HandoverFields>;
type HostProps = Omit<FieldsProps, "noteDrafts" | "onNoteConfirm"> & {
  onNoteConfirmed: (itemId: string, text: string | undefined) => void;
};

// O pai de teste: dono do `useNoteDrafts`, como o formulário. `onNoteConfirm` confirma o rascunho e
// repassa o texto devolvido ao teste.
function Host({ onNoteConfirmed, ...props }: HostProps) {
  const noteDrafts = useNoteDrafts();
  return (
    <HandoverFields
      {...props}
      noteDrafts={noteDrafts}
      onNoteConfirm={(itemId) =>
        onNoteConfirmed(itemId, noteDrafts.confirm(itemId))
      }
    />
  );
}

function setup(props: Partial<Omit<HostProps, "onNoteConfirmed">> = {}) {
  const onChange = vi.fn();
  const onCommit = vi.fn();
  const onNoteConfirmed = vi.fn();
  const onNoteDelete = vi.fn();
  render(
    <TooltipProvider>
      <Host
        controls={[REDE]}
        stock={[FITA]}
        values={EMPTY_VALUES}
        onChange={onChange}
        onCommit={onCommit}
        onNoteDelete={onNoteDelete}
        onNoteConfirmed={onNoteConfirmed}
        canManageCatalog={false}
        itemsHref="/admin/itens?setor=s1"
        {...props}
      />
    </TooltipProvider>,
  );
  return { onChange, onCommit, onNoteConfirmed, onNoteDelete };
}
```

(c) Substituir o teste `it("+ do item manda quantity com o itemId; observação manda note", …)` inteiro por:

```tsx
  it("+ do item manda quantity com o itemId; a observação só sai quando se confirma (nunca por tecla)", async () => {
    const { onChange, onCommit, onNoteConfirmed } = setup();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(onChange).toHaveBeenCalledWith({
      field: "quantity",
      itemId: "a1",
      value: 1,
    });
    expect(onCommit).toHaveBeenCalledWith({
      field: "quantity",
      itemId: "a1",
      value: 1,
    });
    onChange.mockClear();
    onCommit.mockClear();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    );
    await userEvent.type(
      screen.getByLabelText("Observação de Fita adesiva"),
      "x",
    );
    // Digitar não toca nos valores nem no autosave: o texto mora no rascunho local.
    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
    expect(onNoteConfirmed).not.toHaveBeenCalled();

    await userEvent.keyboard("{Enter}");
    expect(onNoteConfirmed).toHaveBeenCalledTimes(1);
    expect(onNoteConfirmed).toHaveBeenCalledWith("b1", "x");
  });

  it("a observação salva aparece como bloco, nunca como campo", () => {
    setup({
      values: { ...EMPTY_VALUES, notes: { a1: "box 4", b1: "" } },
    });

    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
    expect(
      screen.queryByRole("textbox", { name: "Observação de Rede de proteção" }),
    ).toBeNull();
  });

  it("clicar na observação salva abre o editor com o texto salvo", async () => {
    setup({ values: { ...EMPTY_VALUES, notes: { a1: "box 4", b1: "" } } });

    await userEvent.click(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    );

    expect(screen.getByLabelText("Observação de Rede de proteção")).toHaveValue(
      "box 4",
    );
  });

  it("excluir chama onNoteDelete com o item (o pai grava vazio e mostra o 'Desfazer')", async () => {
    const { onNoteDelete } = setup({
      values: { ...EMPTY_VALUES, notes: { a1: "", b1: "Pedir mais" } },
    });

    await userEvent.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );

    expect(onNoteDelete).toHaveBeenCalledTimes(1);
    expect(onNoteDelete).toHaveBeenCalledWith("b1");
  });

  it("desabilitado trava as observações salvas e o editor", () => {
    setup({
      disabled: true,
      values: { ...EMPTY_VALUES, notes: { a1: "box 4", b1: "" } },
    });

    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    ).toBeDisabled();
  });
```

Run: `bunx vitest run src/components/passagens/HandoverFields.test.tsx` · Expected: FAIL (`HandoverFields` ainda não recebe `noteDrafts`; o `useNoteDrafts` existe, mas a prop não é lida e o `ItemLineField` novo exige as props de observação).

- [ ] **Step 17: Implementar a fiação no `HandoverFields`**

Em `src/components/passagens/HandoverFields.tsx` (as seções continuam com o visual de hoje; a Task 12 as refaz):

(a) Acrescentar o import (ao lado de `./ItemLineField`):

```tsx
import type { NoteDrafts } from "./useNoteDrafts";
```

(b) Substituir a função `ItemSection` inteira por:

```tsx
function ItemSection({
  title,
  help,
  lines,
  values,
  onChange,
  onCommit,
  noteDrafts,
  onNoteConfirm,
  onNoteDelete,
  disabled,
}: {
  title: string;
  help: string;
  lines: readonly ItemLine[];
  values: FieldValues;
  onChange: (change: FieldChange) => void;
  onCommit: (change: FieldChange) => void;
  noteDrafts: NoteDrafts;
  onNoteConfirm: (itemId: string) => void;
  onNoteDelete: (itemId: string) => void;
  disabled: boolean;
}) {
  const headingId = useId();
  if (lines.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2.5 rounded-[32px] bg-card p-8 max-md:p-5.5"
    >
      <h2
        id={headingId}
        className="font-heading text-[20px] leading-none font-bold"
      >
        {title}
      </h2>
      <p className="text-[14px] leading-[normal] text-muted-foreground">
        {help}
      </p>
      <ul className="flex flex-col">
        {lines.map((line) => {
          const note = values.notes[line.itemId] ?? "";
          return (
            <ItemLineField
              key={line.itemId}
              line={line}
              quantity={values.quantities[line.itemId] ?? 0}
              note={note}
              noteDraft={noteDrafts.drafts[line.itemId]}
              disabled={disabled}
              onQuantityChange={(value) =>
                onChange({ field: "quantity", itemId: line.itemId, value })
              }
              onQuantityCommit={(value) =>
                onCommit({ field: "quantity", itemId: line.itemId, value })
              }
              onNoteOpen={() => noteDrafts.open(line.itemId, note)}
              onNoteDraftChange={(text) => noteDrafts.change(line.itemId, text)}
              onNoteCancel={() => noteDrafts.cancel(line.itemId)}
              onNoteConfirm={() => onNoteConfirm(line.itemId)}
              onNoteDelete={() => onNoteDelete(line.itemId)}
            />
          );
        })}
      </ul>
    </section>
  );
}
```

(c) Em `HandoverFields`, trocar a lista de props e o corpo:

```tsx
export function HandoverFields({
  controls,
  stock,
  values,
  onChange,
  onCommit,
  noteDrafts,
  onNoteConfirm,
  onNoteDelete,
  disabled = false,
  canManageCatalog,
  itemsHref,
  afterItems,
}: {
  controls: readonly ItemLine[];
  stock: readonly ItemLine[];
  values: FieldValues;
  onChange: (change: FieldChange) => void;
  onCommit: (change: FieldChange) => void;
  // As observações abertas (texto local, PD-E6) e o que fazer ao confirmar ou excluir uma. O pai grava.
  noteDrafts: NoteDrafts;
  onNoteConfirm: (itemId: string) => void;
  onNoteDelete: (itemId: string) => void;
  disabled?: boolean;
  canManageCatalog: boolean;
  itemsHref: string;
  // Seção extra entre os itens e as ocorrências (solicitações abertas, F4-13).
  afterItems?: ReactNode;
}) {
```

e, nas duas chamadas de `ItemSection` (Controles e Estoque), acrescentar as três props depois de `onCommit={onCommit}`:

```tsx
            noteDrafts={noteDrafts}
            onNoteConfirm={onNoteConfirm}
            onNoteDelete={onNoteDelete}
```

Run: `bunx vitest run src/components/passagens/HandoverFields.test.tsx` · Expected: PASS. (`bun run check-types` ainda reclama de `HandoverForm`/`CorrectionForm`; os Steps 18 a 20 fecham.)

- [ ] **Step 18: `HandoverForm`: testes que falham**

Em `src/components/passagens/HandoverForm.test.tsx`:

(a) No `vi.hoisted`, acrescentar `showUndoToast: vi.fn(),` e, logo depois do `vi.mock("sonner", …)`:

```tsx
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
}));
```

(b) Trocar a asserção da linha 216 (teste "começa com os valores do rascunho salvo"):

```tsx
    expect(screen.getByLabelText("Observação de Rede de proteção")).toHaveValue(
      "box 4",
    );
```

por:

```tsx
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
```

(c) Acrescentar no fim do arquivo:

```tsx
describe("HandoverForm — observação do item (PD-E6)", () => {
  const addNote = () =>
    screen.getByRole("button", {
      name: "Adicionar observação em Rede de proteção",
    });
  const noteField = () => screen.getByLabelText("Observação de Rede de proteção");
  const unload = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
  });

  it("Enter grava a observação (sem espaços nas pontas) uma vez, e o bloco salvo aparece", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "  box 4  ");
    // Digitar não salva nada: o rascunho é local.
    expect(mocks.save).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({
          field: "note",
          itemId: REDE_ID,
          value: "box 4",
        }),
      ),
    );
    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
  });

  it("tocar no X depois de digitar não grava nada (PT-02), nem depois do debounce", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "texto que não pode sobrar");
    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    // O debounce do autosave é de 800 ms: se algo tivesse sido agendado, já teria saído.
    await new Promise((resolve) => setTimeout(resolve, 900));

    expect(mocks.save).not.toHaveBeenCalled();
    expect(addNote()).toBeInTheDocument();
  });

  it("'Entregar turno' com a observação ainda aberta grava o texto ANTES de entregar", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async () => {
      order.push("save");
      return savedOk();
    });
    mocks.deliver.mockImplementation(async () => {
      order.push("deliver");
      return ok({ id: "h1", deliveredAt: new Date() });
    });
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "abc");
    // `fireEvent` não move o foco: prova o caminho do `deliver()`, e não o do blur.
    fireEvent.click(deliverButton());

    await waitFor(() => expect(order).toEqual(["save", "deliver"]));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", itemId: REDE_ID, value: "abc" }),
    );
  });

  it("'Ver resumo' (passagem entregue) com a observação aberta grava antes de abrir o resumo", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async () => {
      order.push("save");
      return savedOk();
    });
    mocks.push.mockImplementation(() => {
      order.push("push");
    });
    const user = userEvent.setup();
    renderForm({
      ...STATE,
      handoverId: "h1",
      status: "delivered",
      mode: "edit",
    });

    await user.click(addNote());
    await user.type(noteField(), "abc");
    fireEvent.click(screen.getByRole("button", { name: "Ver resumo" }));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
    expect(order).toEqual(["save", "push"]);
  });

  it("trocar de turno com a observação aberta grava antes de navegar", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async () => {
      order.push("save");
      return savedOk();
    });
    mocks.push.mockImplementation(() => {
      order.push("push");
    });
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "abc");
    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    await user.click(
      await screen.findByRole("option", { name: /Turno Tarde/ }),
    );

    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(order).toEqual(["save", "push"]);
  });

  it("excluir grava vazio, mostra o toast com 'Desfazer' e o 'Desfazer' regrava o texto", async () => {
    const user = userEvent.setup();
    renderForm({ ...STATE, controls: [{ ...REDE, note: "box 4" }] });

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({ field: "note", itemId: REDE_ID, value: "" }),
      ),
    );
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      message: string;
      onUndo: () => void;
    };
    expect(options.message).toBe("Observação excluída.");
    expect(addNote()).toBeInTheDocument();

    act(() => options.onUndo());

    await waitFor(() =>
      expect(mocks.save).toHaveBeenLastCalledWith(
        expect.objectContaining({
          field: "note",
          itemId: REDE_ID,
          value: "box 4",
        }),
      ),
    );
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
  });

  it("o 'Desfazer' depois que o formulário saiu da tela não grava nada", async () => {
    const user = userEvent.setup();
    const view = render(
      <TooltipProvider>
        <HandoverForm
          state={{ ...STATE, controls: [{ ...REDE, note: "box 4" }] }}
          shifts={SHIFTS}
          today="2026-11-20"
          minDate="2026-10-20"
          sectorParam={null}
          canManageCatalog={false}
        />
      </TooltipProvider>,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );
    await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      onUndo: () => void;
    };

    view.unmount();
    options.onUndo();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(mocks.save).toHaveBeenCalledTimes(1);
  });

  it("a observação aberta com texto entra no aviso de saída; vazia ou depois do X, não", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(unload()).toBe(false);

    await user.click(addNote());
    expect(unload()).toBe(false);

    await user.type(noteField(), "abc");
    expect(unload()).toBe(true);

    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    expect(unload()).toBe(false);
  });
});
```

(d) Acrescentar `act` à primeira linha de imports: `import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";`.

Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx` · Expected: FAIL (o formulário ainda não passa `noteDrafts`; `Ver resumo`/`deliver` não confirmam nada).

- [ ] **Step 19: Implementar a fiação no `HandoverForm`**

Em `src/components/passagens/HandoverForm.tsx`:

(a) Imports: trocar `import { type ReactNode, useState } from "react";` por `import { type ReactNode, useEffect, useRef, useState } from "react";`; acrescentar `import { showUndoToast } from "@/components/ui/toast-undo";` (logo depois do import de `@/components/ui/field`) e `import { useNoteDrafts } from "./useNoteDrafts";` (depois do de `./useHandoverAutosave`).

(b) Depois de `const [switching, setSwitching] = useState(false);`, e antes de `const autosave = …`, e trocando o bloco do `autosave` e os dois handlers (`handleChange`, `handleCommit`), o trecho que hoje é:

```tsx
  const autosave = useHandoverAutosave({
    ref: state.ref,
    save: saveHandoverFieldAction,
    initial: state.saved,
  });
  const drafting = state.mode === "draft";

  function handleChange(change: FieldChange) {
    setValues((current) => applyChange(current, change));
    autosave.change(change);
  }

  function handleCommit(change: FieldChange) {
    setValues((current) => applyChange(current, change));
    autosave.commit(change);
  }
```

passa a ser:

```tsx
  const noteDrafts = useNoteDrafts();
  // Só texto digitado conta para o aviso de saída: o editor recém-aberto e vazio não perde nada.
  const hasTypedNote = Object.values(noteDrafts.drafts).some(
    (text) => text.trim() !== "",
  );
  const autosave = useHandoverAutosave({
    ref: state.ref,
    save: saveHandoverFieldAction,
    initial: state.saved,
    hasLocalDraft: hasTypedNote,
  });
  const drafting = state.mode === "draft";

  // Os valores mais novos, lidos no mesmo evento em que mudam (confirmar uma observação decide se o
  // texto mudou olhando aqui, não o render anterior).
  const valuesRef = useRef(values);
  // O "Desfazer" do toast sobrevive à navegação: depois de sair da tela ele não regrava nada.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function apply(change: FieldChange) {
    valuesRef.current = applyChange(valuesRef.current, change);
    setValues(valuesRef.current);
  }

  function handleChange(change: FieldChange) {
    apply(change);
    autosave.change(change);
  }

  function handleCommit(change: FieldChange) {
    apply(change);
    autosave.commit(change);
  }

  // Grava a observação só se o texto mudou: confirmar sem mexer não gera salvamento.
  function commitNote(itemId: string, text: string) {
    if ((valuesRef.current.notes[itemId] ?? "") === text) return;
    handleCommit({ field: "note", itemId, value: text });
  }

  function handleNoteConfirm(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text === undefined) return;
    commitNote(itemId, text);
  }

  // Entregar, ver o resumo e trocar turno ou data nunca deixam texto digitado para trás (PD-E6).
  function confirmOpenNotes() {
    for (const { itemId, value } of noteDrafts.confirmAll()) {
      commitNote(itemId, value);
    }
  }

  function handleNoteDelete(itemId: string) {
    const previous = valuesRef.current.notes[itemId] ?? "";
    if (previous === "") return;
    handleCommit({ field: "note", itemId, value: "" });
    showUndoToast({
      message: "Observação excluída.",
      onUndo: () => {
        if (!mountedRef.current) return;
        handleCommit({ field: "note", itemId, value: previous });
      },
    });
  }
```

(c) Em `submit()`, a primeira linha passa a ser (antes do `flush`):

```tsx
  async function submit(): Promise<string | null> {
    confirmOpenNotes();
    // Nada pendente fica para trás: entrega só depois de salvar tudo.
    if (!(await autosave.flush())) return UNSAVED_DELIVER_MESSAGE;
```

(d) Em `openSummary()`, depois de `setDelivering(true);`:

```tsx
    setDelivering(true);
    confirmOpenNotes();
    if (!(await autosave.flush())) {
```

(e) No `<HandoverHeader …>`, trocar `beforeNavigate={autosave.flush}` por:

```tsx
            beforeNavigate={() => {
              confirmOpenNotes();
              return autosave.flush();
            }}
```

(f) No `<HandoverFields …>`, depois de `onCommit={handleCommit}`:

```tsx
          noteDrafts={noteDrafts}
          onNoteConfirm={handleNoteConfirm}
          onNoteDelete={handleNoteDelete}
```

Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx` · Expected: FAIL só na asserção da observação salva do `NewHandover.test.tsx` (linha 223). Trocar nesse arquivo:

```tsx
    expect(screen.getByLabelText("Observação de Rede de proteção")).toHaveValue(
      "box 4",
    );
```

por:

```tsx
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
```

e rodar de novo: Expected: PASS nos três arquivos.

- [ ] **Step 20: `CorrectionForm`: testes e implementação**

(a) Em `src/components/passagens/CorrectionForm.test.tsx`: no `vi.hoisted` acrescentar `showUndoToast: vi.fn(),` e, depois do `vi.mock("sonner", …)`:

```tsx
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
}));
```

Trocar a asserção da linha 135:

```tsx
    expect(
      screen.getByRole("textbox", { name: "Observação de Fita adesiva" }),
    ).toHaveValue("Pedir mais");
```

por:

```tsx
    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
```

e acrescentar no fim do arquivo:

```tsx
describe("CorrectionForm — observação do item (PD-E6)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
  });

  const addNote = () =>
    screen.getByRole("button", {
      name: "Adicionar observação em Rede de proteção",
    });
  const noteField = () =>
    screen.getByRole("textbox", { name: "Observação de Rede de proteção" });

  it("Enter confirma a observação e ela entra no payload sem espaços nas pontas", async () => {
    const { user } = setup();

    await user.click(addNote());
    await user.type(noteField(), "  Rasgada  {Enter}");
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("Rasgada");
    await user.type(reasonField(), "Faltou anotar");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "Rasgada" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("tocar no X depois de digitar descarta: a observação segue como estava", async () => {
    const { user } = setup();

    await user.click(addNote());
    await user.type(noteField(), "descartado");
    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("registrar com o campo ainda aberto confirma o texto, mesmo sem o foco sair dele", async () => {
    const { user, container } = setup();

    await user.type(reasonField(), "Faltou anotar");
    await user.click(addNote());
    await user.type(noteField(), "Rasgada");
    const form = container.querySelector("form");
    if (!form) throw new Error("form ausente");
    // `fireEvent.submit` não move o foco: prova o `confirmAll` do envio, e não o blur.
    fireEvent.submit(form);

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "Rasgada" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("excluir mostra o toast com 'Desfazer'; o payload leva a observação vazia e o 'Desfazer' a traz de volta", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );

    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      message: string;
      onUndo: () => void;
    };
    expect(options.message).toBe("Observação excluída.");
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    ).toBeInTheDocument();

    await user.type(reasonField(), "Observação errada");
    await user.click(submit());
    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "" },
        { itemId: TAPE_ID, quantity: 10, note: "" },
      ],
    });
  });

  it("o 'Desfazer' devolve o texto que foi excluído", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      onUndo: () => void;
    };
    act(() => options.onUndo());

    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
  });

  it("com texto digitado na observação, o Cancelar pede confirmação (nada se perde em silêncio)", async () => {
    const { user } = setup();

    await user.click(addNote());
    await user.type(noteField(), "abc");
    fireEvent.click(screen.getByRole("link", { name: "Cancelar" }));

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });
});
```

e trocar o import da primeira linha por `import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";`.

Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx` · Expected: FAIL (o formulário não passa `noteDrafts`).

(b) Em `src/components/passagens/CorrectionForm.tsx`:

- Imports: acrescentar `import { showUndoToast } from "@/components/ui/toast-undo";` (depois do de `@/components/ui/textarea`) e `import { useNoteDrafts } from "./useNoteDrafts";` (depois do de `./HandoverFields`); garantir que o import de tipos de `@/features/handovers/types` traga `FieldValues` (a Task 1 já tirou o `FieldChange` que sobrava).
- Depois de `const [discardOpen, setDiscardOpen] = useState(false);`:

```tsx
  const noteDrafts = useNoteDrafts();
  // Texto digitado numa observação ainda aberta também é "o que perder" (PD-E6).
  const hasTypedNote = Object.values(noteDrafts.drafts).some(
    (text) => text.trim() !== "",
  );
```

- Trocar o `dirty` por:

```tsx
  // Há o que perder: algum valor mudou, o motivo tem texto (só espaços não conta) ou há observação em edição.
  const dirty =
    !sameValues(values, initialValues(state)) ||
    reason.trim() !== "" ||
    hasTypedNote;
```

- Depois do `const backHref = …`, acrescentar:

```tsx
  function setNote(itemId: string, value: string) {
    setValues((current) =>
      applyChange(current, { field: "note", itemId, value }),
    );
  }

  function handleNoteConfirm(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text !== undefined) setNote(itemId, text);
  }

  function handleNoteDelete(itemId: string) {
    const previous = values.notes[itemId] ?? "";
    if (previous === "") return;
    setNote(itemId, "");
    showUndoToast({
      message: "Observação excluída.",
      onUndo: () => setNote(itemId, previous),
    });
  }
```

- Em `handleSubmit`, depois de `if (pending) return;`, e usando `effective` no lugar de `values` ao montar o `input`:

```tsx
    if (pending) return;
    // Nada digitado fica para trás: o que está em edição entra no que vai ser registrado.
    const confirmed = noteDrafts.confirmAll();
    const effective = confirmed.reduce<FieldValues>(
      (current, { itemId, value }) =>
        applyChange(current, { field: "note", itemId, value }),
      values,
    );
    if (confirmed.length > 0) setValues(effective);
    setFieldErrors({});
    setFormError(null);
```

e no `const input = { … }`:

```tsx
      occurrencesText: effective.occurrencesText,
      nextShiftText: effective.nextShiftText,
      items: lines.map((line) => ({
        itemId: line.itemId,
        quantity: effective.quantities[line.itemId] ?? line.quantity,
        note: effective.notes[line.itemId] ?? "",
      })),
```

- No `<HandoverFields …>`, depois de `onCommit={() => {}}`:

```tsx
          noteDrafts={noteDrafts}
          onNoteConfirm={handleNoteConfirm}
          onNoteDelete={handleNoteDelete}
```

Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx` · Expected: PASS (os 22 de hoje, com o ajuste da linha 135, e os 6 novos).

- [ ] **Step 21: E2E (escritos aqui, rodados no portão C1/C2): o cenário (a) e a folga do `::after`**

(a) `e2e/passagem.spec.ts`, cenário (a). Trocar:

```ts
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Rasgada na ponta");
```

por:

```ts
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Rasgada na ponta");
  // A observação só vai ao autosave quando se confirma (PD-E6): Enter fecha o editor e mostra o bloco.
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Editar observação de Rede de proteção" }),
  ).toContainText("Rasgada na ponta");
```

e, no bloco do reload, trocar:

```ts
  await expect(
    page.getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    }),
  ).toHaveValue("Rasgada na ponta");
```

por:

```ts
  await expect(
    page.getByRole("button", { name: "Editar observação de Rede de proteção" }),
  ).toContainText("Rasgada na ponta");
```

(b) `e2e/touch-targets.spec.ts`, no auxiliar `smallTargets`. Trocar a linha

```ts
      if (rect.width >= min && rect.height >= min) continue;
```

por:

```ts
      // O contador desenha o botão com 40px e amplia a área para 44px com `after:-inset-0.5` (2px por
      // lado, PD-E16): a caixa medida soma essa folga.
      const grow = (el.getAttribute("class") ?? "").includes("after:-inset-0.5")
        ? 4
        : 0;
      if (rect.width + grow >= min && rect.height + grow >= min) continue;
```

- [ ] **Step 22: Registro de componentes (`ui-registry.md`)**

Criar o script `.git/sdd/visual-passagem-de-turno/registry-task-11.mjs` com a ferramenta Write (acentos) e rodá-lo da raiz:

```js
// Edita as entradas do .context/ui-registry.md sem tocar nas outras (mesma regra do registry.mjs).
import { readFileSync, writeFileSync } from "node:fs";

import { editRegistryEntry } from "../../../scripts/visual/docs.mjs";

const file = ".context/ui-registry.md";
let text = readFileSync(file, "utf8");

/** @type {[string, string][]} */
const history = [
  [
    "QuantityCounter",
    "2026-12-01 — Passagem de turno refeita (Task 11, PD-E16): a pílula fica de 48px em todas as larguras (sai o `max-md:h-[52px]`); os botões ficam de 40px (sai o `max-md:size-11`) e, abaixo de 860px, ganham a área de 44px por um `::after` de 2px por lado (`max-md:after:-inset-0.5`; o E2E de alvos soma a folga). Os botões passam a ser `PressButton` direto, com o aperto em `PRESS_SCALE_COUNTER` (0,9); o valor 0 fica em `muted-foreground` e o campo ganha `dark:bg-transparent` (o `dark:bg-input/30` do `Input` base vencia o `bg-transparent`). A Solicitação (`RequestForm`) usa o mesmo contador e herda o desenho. A API é a mesma.",
  ],
  [
    "ItemLineField",
    "2026-12-01 — Passagem de turno refeita (Task 11, PD-E6, PD-E18): a descrição de \"Como funciona\" acima é a anterior. Vale: a linha é `border-t py-4` (o `HandoverFields` perdeu o `divide-y`), nome em Satoshi 700 16 com quebra de linha, `QuantityCounter` e a observação em três estados, que agora é o `ItemNoteField` (estado 1 \"Adicionar observação\", 2 editando, 3 salva com excluir). As props `onNoteChange`/`onNoteCommit` saem: entram `noteDraft`, `onNoteOpen`, `onNoteDraftChange`, `onNoteCancel`, `onNoteConfirm` e `onNoteDelete`, mais `changedFrom` (só no tipo; a Task 18 o lê). Sem `\"use client\"` (não tem mais estado).",
  ],
  [
    "HandoverFields",
    "2026-12-01 — Passagem de turno refeita (Task 11): recebe `noteDrafts` (`useNoteDrafts`), `onNoteConfirm(itemId)` e `onNoteDelete(itemId)` do formulário; digitar numa observação não chama mais `onChange`/`onCommit`, só a confirmação sai (o pai grava).",
  ],
  [
    "useHandoverAutosave",
    "2026-12-01 — Passagem de turno refeita (Task 11, PD-E6): opção `hasLocalDraft` (texto digitado e ainda local, como a observação aberta) soma-se ao `hasUnsaved` só no aviso de `beforeunload`; o status e o `hasUnsaved` continuam sendo os da fila.",
  ],
  [
    "HandoverForm",
    "2026-12-01 — Passagem de turno refeita (Task 11, PD-E6): dono do `useNoteDrafts`; `confirmOpenNotes()` confirma toda observação aberta antes de entregar, de abrir o resumo e de trocar turno ou data; confirmar grava só se o texto mudou (`commitNote`); excluir grava vazio e mostra \"Observação excluída.\" com \"Desfazer\" (`showUndoToast`; o \"Desfazer\" não faz nada depois que o formulário saiu da tela); o rascunho com texto entra no aviso de saída.",
  ],
  [
    "CorrectionForm",
    "2026-12-01 — Passagem de turno refeita (Task 11, PD-E6): dono do `useNoteDrafts`; as observações abertas são confirmadas ao registrar e entram no `dirty` do \"Cancelar\" quando têm texto; excluir muda só o estado local e mostra o \"Desfazer\".",
  ],
];
for (const [name, sentence] of history) {
  text = editRegistryEntry(text, name, "historico", sentence);
}
writeFileSync(file, text);
console.log("ok");
```

Run (na raiz do repositório): `node .git/sdd/visual-passagem-de-turno/registry-task-11.mjs` · Expected: `ok`.

Depois, com a ferramenta Edit em `.context/ui-registry.md`, inserir as duas entradas novas antes de `### HandoverFields` (substituir `### HandoverFields\n- **Status:** ✅ pronto (2026-11-21)` por elas mais o cabeçalho de volta):

```markdown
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

```

Run: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS (o guarda acha `ItemNoteField` e `useNoteDrafts`).

- [ ] **Step 23: Verificação da tarefa**

Run, em ordem:
1. `bun run format` (grava; ordena imports e quebra linhas) e `git diff --stat` para conferir que só os arquivos da tarefa mudaram.
2. `bun run check-types` · Expected: sem erro (`HandoverFields` agora exige as props novas e os dois formulários as passam).
3. `bun run lint` · Expected: sem erro.
4. `bunx vitest run src/components/passagens/useNoteDrafts.test.tsx src/components/passagens/ItemNoteField.test.tsx src/components/passagens/ItemLineField.test.tsx src/components/passagens/QuantityCounter.test.tsx src/components/passagens/QuantityCounter.min.test.tsx src/components/passagens/useHandoverAutosave.test.tsx src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverForm.test.tsx src/components/passagens/CorrectionForm.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx src/components/solicitacoes/RequestForm.test.tsx test/uiRegistryDoc.test.ts` · Expected: tudo PASS.
5. `bun run visual:names --staged` (depois do `git add` do Step 24) · Expected: código 0.

Nota para o passe de pixel (o controlador roda, a tarefa só registra): o contador mudou (`QuantityCounter` na Passagens e na Solicitação), o `Input surface` da observação e o estado "salva" são novos; os pares `preenchendo-cheio` e `observacao-editando` ficam para o C4.

- [ ] **Step 24: Commit**

Gravar a mensagem com a ferramenta Write em `.git/sdd/visual-passagem-de-turno/msg-task-11.txt`:

```
feat(passagens): observação em três estados, contador novo e rascunho que nunca se perde

A observação do item ganha três estados (adicionar, editando, salva) com
rascunho local: X e Esc descartam, ✓, Enter e sair do grupo confirmam, e
entregar, ver o resumo, trocar turno ou data e registrar a correção
confirmam o que estiver aberto (PD-E6). Excluir grava vazio e oferece
"Desfazer" pelo toast. O rascunho com texto entra no aviso de saída.

O contador mantém a pílula de 48 e os botões de 40 em todas as larguras,
com área de 44 abaixo de 860px e o aperto em 0,9 (PD-E16).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run:

```bash
git add src/components/passagens/useNoteDrafts.ts src/components/passagens/useNoteDrafts.test.tsx src/components/passagens/ItemNoteField.tsx src/components/passagens/ItemNoteField.test.tsx src/components/passagens/ItemLineField.tsx src/components/passagens/ItemLineField.test.tsx src/components/passagens/QuantityCounter.tsx src/components/passagens/QuantityCounter.test.tsx src/components/passagens/useHandoverAutosave.ts src/components/passagens/useHandoverAutosave.test.tsx src/components/passagens/HandoverFields.tsx src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverForm.tsx src/components/passagens/HandoverForm.test.tsx src/components/passagens/CorrectionForm.tsx src/components/passagens/CorrectionForm.test.tsx src/components/passagens/NewHandover.test.tsx e2e/passagem.spec.ts e2e/touch-targets.spec.ts .context/ui-registry.md
git add -u src/components/passagens/ItemLineField.harness.test.tsx
git commit -F .git/sdd/visual-passagem-de-turno/msg-task-11.txt
```

> **Nota da montagem:** o formulário guarda o id devolvido pelo último `showUndoToast` e chama `dismissUndoToast`(id) na desmontagem (um "Desfazer" de outra tela não fica na tela, inerte). Os mocks de `@/components/ui/toast-undo` ganham `dismissUndoToast: vi.fn()`, e um teste prova o fechamento ao desmontar. O mesmo vale onde as Tasks 13 e 18 reproduzem essa fiação.

---

### Task 12: Seções de itens, "N de M com valor", textareas surface, cartão amarelo e vazio sem itens

**Spec:** §6.2 (Controles e Estoque, Ocorrências, Fica para o próximo turno, Vazios), PD-E7 · **Redator:** R5 · **Depende de:** Task 3, Task 6, Task 9, Task 11

**Files:**
- Modify: `src/components/passagens/HandoverFields.tsx` (cartões nas medidas do protótipo, cabeçalho com a contagem, `Textarea variant="surface"`, vazio em `EmptyCard`)
- Modify: `.context/ui-registry.md` (`Histórico` de `HandoverFields`)
- Test: `src/components/passagens/HandoverFields.test.tsx` (modificado), `src/components/passagens/HandoverFields.empty.test.tsx` (novo)

**Testes existentes que mudam** (`grep -rl "HandoverFields" src test e2e` e as classes que ele carrega):

| Arquivo | O que muda |
|---|---|
| `HandoverFields.test.tsx` | os testes de classe dos cartões (`p-8`, `gap-2.5`), do cartão amarelo (`bg-on-pastel-soft`, `border-0`, `focus-visible:outline-*`: agora vêm do `tone="on-pastel"` da Task 6) e o "usa fonte de 16px" (`text-base`): viram os blocos abaixo |
| `HandoverForm.test.tsx`, `CorrectionForm.test.tsx`, `NewHandover.test.tsx`, `HandoverDetail.edit.test.tsx` | **nenhum**: nenhum cita as classes das seções (conferido por `grep`) |
| `e2e/regressoes.spec.ts` ("fundos … textarea do cartão amarelo") | **nenhum**: mede o `background-color` calculado do campo amarelo contra `--on-pastel-soft` e o do editor da observação contra `--accent`; a Task 6 é quem os entrega |
| `e2e/cadastros.spec.ts:183` | **nenhum**: o "Nenhum item neste setor." dele é o da tela de Itens (`ItemsAdmin`), não o desta |

**Interfaces:**
- Consumes:
  - Task 3: `filledCount(lines: readonly { itemId: string }[], values: FieldValues): number` e `sectionCountLabel(filled: number, total: number): string` (`"2 de 3 com valor"`) de `@/features/handovers/handoverProgress`; a contagem usa `hasValue` (PD-E7: quantidade > 0 ou observação com texto depois do `trim`).
  - Task 6: `Textarea variant="surface" tone="accent" | "on-pastel"` (raio 20, 16px sem `md:text-sm`, `resize-y`, anel de 2px na tinta do tom), `EmptyCard` com `avatarSize={64}`.
  - Task 9: a semente `"vazio-itens"` em `AVATAR_ART_SEEDS` (a rota `/api/avatar/v1/vazio-itens` a aceita) e `avatarUrl("vazio-itens")` de `@/lib/avatarUrl`.
  - Task 11: as props `noteDrafts`, `onNoteConfirm`, `onNoteDelete` do `HandoverFields` (não mudam aqui).
- Produces: nenhum nome novo. `HandoverFields` mantém a API da Task 11; a Task 18 ainda lhe acrescenta `originals?: FieldValues | null`.

**Decisões desta tarefa:**
1. O cabeçalho do cartão do item é `title` à esquerda e a contagem mono 12 à direita (`flex-wrap` com `items-baseline`); sem itens na seção a seção não aparece (como hoje), então não há "0 de 0 com valor".
2. O padding do cartão de item é `28px 32px 12px` (22/22/8 no celular): o último item já traz o `py-4` da linha, o `12` de baixo só fecha o cartão. O dos cartões de texto é `28px 32px` (22 no celular).
3. A distância entre os cartões da coluna é 16 (`gap-4` no `FieldGroup`; era `gap-8`). O `gap-6` da coluna do `HandoverForm` (24, entre o cartão do setor, as solicitações e este bloco) é da Task 13/14.
4. A altura dos textareas vem de `rows={4}` e `min-h-30` (120; o protótipo mede 124 porque 4 linhas de 24 mais 14 de padding em cima e embaixo dão 124).
5. O vazio sem itens é o `EmptyCard` (`tone="card"` padrão, avatar 64, arte `vazio-itens`); o texto por papel e o link "Ir para Itens" só para o admin são os de hoje. O formulário de ocorrências e de próximo turno continua depois dele.

- [ ] **Step 1: Escrever os testes que falham**

(a) Em `src/components/passagens/HandoverFields.test.tsx`, acrescentar ao import de `@testing-library/react` o `within` (`import { render, screen, within } from "@testing-library/react";`) e, junto das constantes do topo (depois de `FITA`), os dois itens extras dos testes de contagem:

```tsx
const CINTA: ItemLine = {
  itemId: "a2",
  name: "Cinta azul",
  unit: "un",
  kind: "control",
  quantity: 0,
  note: "",
};
const TRAVA: ItemLine = {
  itemId: "a3",
  name: "Trava de segurança",
  unit: "un",
  kind: "control",
  quantity: 0,
  note: "",
};
```

(b) Substituir o `describe("HandoverFields — cards do handoff de passagem", …)` inteiro e o `describe("HandoverFields — cartão amarelo", …)` inteiro (os dois blocos que ficam logo depois do `setup`, antes de `describe("HandoverFields", …)`) por:

```tsx
function sectionOf(title: string): HTMLElement {
  const section = screen
    .getByRole("heading", { name: title })
    .closest("section");
  if (!section) throw new Error(`seção "${title}" ausente`);
  return section;
}

describe("HandoverFields — cartões do handoff #3", () => {
  it("o cartão do item tem raio 32, padding 28/32/12 (22/22/8 no celular) e título Satoshi 700 20", () => {
    setup();

    expect(sectionOf("Controles")).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "flex-col",
      "gap-1",
      "px-8",
      "pt-7",
      "pb-3",
      "max-md:px-5.5",
      "max-md:pt-5.5",
      "max-md:pb-2",
    );
    expect(screen.getByRole("heading", { name: "Controles" })).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-bold",
    );
  });

  it("os cartões de texto têm padding 28/32 (22 no celular)", () => {
    setup();

    const occurrences = screen
      .getByLabelText("Ocorrências do turno")
      .closest("section");
    expect(occurrences).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "px-8",
      "py-7",
      "max-md:p-5.5",
    );
  });

  it("a ajuda de cada seção tem 14px em muted-foreground", () => {
    setup();

    expect(
      screen.getByText("Soma no período, como redes danificadas."),
    ).toHaveClass("text-[14px]", "text-muted-foreground");
  });

  it("a coluna dos cartões tem 16px de distância (gap-4)", () => {
    setup();

    expect(sectionOf("Controles").parentElement).toHaveClass("gap-4");
  });

  it("o título de uma seção de item e o da textarea de ocorrências são Satoshi 700 20", () => {
    setup();

    expect(screen.getByText("Ocorrências do turno")).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-bold",
    );
  });
});

describe("HandoverFields — 'N de M com valor' no cabeçalho (PD-E7)", () => {
  it("tudo zerado e sem observação: 0 de M em cada seção", () => {
    setup();

    expect(within(sectionOf("Controles")).getByText("0 de 1 com valor")).toBeInTheDocument();
    expect(within(sectionOf("Estoque")).getByText("0 de 1 com valor")).toBeInTheDocument();
  });

  it("quantidade maior que zero conta o item na própria seção", () => {
    setup({ values: { ...EMPTY_VALUES, quantities: { a1: 3, b1: 0 } } });

    expect(within(sectionOf("Controles")).getByText("1 de 1 com valor")).toBeInTheDocument();
    expect(within(sectionOf("Estoque")).getByText("0 de 1 com valor")).toBeInTheDocument();
  });

  it("a observação com texto conta, mesmo com quantidade 0", () => {
    setup({
      values: { ...EMPTY_VALUES, notes: { a1: "", b1: "Pedir mais" } },
    });

    expect(within(sectionOf("Estoque")).getByText("1 de 1 com valor")).toBeInTheDocument();
  });

  it("a observação só de espaços não conta", () => {
    setup({ values: { ...EMPTY_VALUES, notes: { a1: "   ", b1: "" } } });

    expect(within(sectionOf("Controles")).getByText("0 de 1 com valor")).toBeInTheDocument();
  });

  it("o teto de 99.999 conta como um item com valor", () => {
    setup({ values: { ...EMPTY_VALUES, quantities: { a1: 99_999, b1: 0 } } });

    expect(within(sectionOf("Controles")).getByText("1 de 1 com valor")).toBeInTheDocument();
  });

  it("com três itens e dois com valor mostra '2 de 3 com valor'", () => {
    setup({
      controls: [REDE, CINTA, TRAVA],
      values: {
        ...EMPTY_VALUES,
        quantities: { a1: 5, a2: 0, a3: 1, b1: 0 },
        notes: { a1: "", a2: "", a3: "", b1: "" },
      },
    });

    expect(within(sectionOf("Controles")).getByText("2 de 3 com valor")).toBeInTheDocument();
  });

  it("o texto é mono 12 em muted-foreground, alinhado à direita do título", () => {
    setup();

    const count = within(sectionOf("Controles")).getByText("0 de 1 com valor");
    expect(count).toHaveClass(
      "font-mono",
      "text-[12px]",
      "text-muted-foreground",
      "tabular-nums",
    );
    expect(count.parentElement).toHaveClass("justify-between", "items-baseline");
  });

  it("uma seção sem itens não aparece, nem a contagem dela", () => {
    setup({ controls: [] });

    expect(screen.queryByRole("heading", { name: "Controles" })).toBeNull();
    expect(
      within(sectionOf("Estoque")).getByText("0 de 1 com valor"),
    ).toBeInTheDocument();
  });
});

describe("HandoverFields — textareas surface e cartão amarelo", () => {
  it("ocorrências e próximo turno: 4 linhas, mínimo de 120, 2.000 caracteres e sem md:text-sm", () => {
    setup();

    for (const name of ["Ocorrências do turno", "Fica para o próximo turno"]) {
      const field = screen.getByLabelText(name);
      expect(field).toHaveAttribute("rows", "4");
      expect(field).toHaveAttribute("maxlength", "2000");
      expect(field).toHaveClass("min-h-30");
      // 16px em todas as larguras: a variante surface não carrega o `md:text-sm` da base.
      expect(field).not.toHaveClass("md:text-sm");
    }
  });

  it("o campo do cartão amarelo tem o tom próprio, diferente do campo do cartão branco", () => {
    setup();

    const white = screen.getByLabelText("Ocorrências do turno");
    const yellow = screen.getByLabelText("Fica para o próximo turno");
    expect(yellow.className).not.toBe(white.className);
    // Os overrides locais de antes (fundo, borda e foco) saíram: o tom da Task 6 os entrega.
    expect(yellow).not.toHaveClass("border-0", "bg-on-pastel-soft");
  });

  it("o campo do cartão branco não leva o fundo do amarelo", () => {
    setup();

    expect(screen.getAllByRole("textbox").at(-2)).not.toHaveClass(
      "bg-on-pastel-soft",
    );
  });

  it("o cartão do próximo turno usa o amarelo, a tinta do cartão e o título 26/22 em Satoshi 900 com o alerta de 20px", () => {
    setup();

    const next = screen.getByText(/Fica para o próximo/).closest("section");
    expect(next).toHaveClass(
      "rounded-[32px]",
      "bg-highlight",
      "text-on-pastel",
      "px-8",
      "py-7",
    );
    expect(screen.getByText(/Fica para o próximo/)).toHaveClass(
      "items-center",
      "text-[26px]",
      "font-black",
      "max-md:text-[22px]",
    );
    expect(
      screen
        .getByText(/Fica para o próximo/)
        .querySelector("svg[aria-hidden='true']"),
    ).toHaveClass("size-5");
  });

  it("a ajuda do amarelo usa a tinta própria do amarelo", () => {
    setup();

    expect(
      screen.getByText("Opcional. O que quem recebe precisa saber primeiro."),
    ).toHaveClass("text-on-highlight-muted");
  });

  it("o contador de caracteres do amarelo usa a tinta do amarelo; o do branco, a muted-foreground", () => {
    setup({
      values: {
        ...EMPTY_VALUES,
        occurrencesText: "a".repeat(1800),
        nextShiftText: "b".repeat(1900),
      },
    });

    expect(screen.getByText("1.800 de 2.000 caracteres")).toHaveClass(
      "text-muted-foreground",
    );
    expect(screen.getByText("1.900 de 2.000 caracteres")).toHaveClass(
      "text-on-highlight-muted",
    );
  });
});
```

(c) No teste `it("o campo de texto limita 2.000 caracteres e usa fonte de 16px", …)` do `describe("HandoverFields", …)`: apagar o teste inteiro (a asserção `toHaveClass("text-base")` é trocada pela do `md:text-sm` do bloco acima; o `maxlength` continua provado lá).

(d) Criar `src/components/passagens/HandoverFields.empty.test.tsx`: o vazio sem itens é o `EmptyCard` com os props do handoff. O espião envolve o `EmptyCard` real, então o DOM continua o de verdade:

```tsx
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { FieldValues } from "@/features/handovers/types";
import { avatarUrl } from "@/lib/avatarUrl";
import { HandoverFields } from "./HandoverFields";
import { useNoteDrafts } from "./useNoteDrafts";

const captured = vi.hoisted(() => ({
  calls: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/components/app-shell/EmptyCard", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/app-shell/EmptyCard")>();
  return {
    ...actual,
    EmptyCard: (props: ComponentProps<typeof actual.EmptyCard>) => {
      captured.calls.push(props as unknown as Record<string, unknown>);
      return actual.EmptyCard(props);
    },
  };
});

const VALUES: FieldValues = {
  occurrencesText: "",
  nextShiftText: "",
  quantities: {},
  notes: {},
};

function Host({ canManageCatalog }: { canManageCatalog: boolean }) {
  const noteDrafts = useNoteDrafts();
  return (
    <HandoverFields
      controls={[]}
      stock={[]}
      values={VALUES}
      onChange={vi.fn()}
      onCommit={vi.fn()}
      noteDrafts={noteDrafts}
      onNoteConfirm={vi.fn()}
      onNoteDelete={vi.fn()}
      canManageCatalog={canManageCatalog}
      itemsHref="/admin/itens?setor=s1"
    />
  );
}

function renderEmpty(canManageCatalog: boolean) {
  render(
    <TooltipProvider>
      <Host canManageCatalog={canManageCatalog} />
    </TooltipProvider>,
  );
}

describe("HandoverFields — setor sem itens (EmptyCard)", () => {
  beforeEach(() => {
    captured.calls.length = 0;
  });

  it("é um EmptyCard de cartão (não do setor) com o avatar de 64 da arte 'vazio-itens'", () => {
    renderEmpty(false);

    const call = captured.calls.at(-1);
    expect(call).toMatchObject({
      title: "Nenhum item neste setor.",
      avatarSrc: avatarUrl("vazio-itens"),
      avatarSize: 64,
    });
    expect(call?.tone).not.toBe("sector");
    expect(
      screen.getByRole("heading", { name: "Nenhum item neste setor." }),
    ).toBeInTheDocument();
  });

  it("operador: pede ao administrador, ainda deixa entregar com ocorrências e não mostra o link", () => {
    renderEmpty(false);

    expect(
      screen.getByText(
        "Peça a um administrador para cadastrar os itens. Você ainda pode entregar o turno com as ocorrências.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ir para Itens" }),
    ).not.toBeInTheDocument();
    expect(captured.calls.at(-1)?.action).toBeUndefined();
    expect(screen.getByLabelText("Ocorrências do turno")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Fica para o próximo turno"),
    ).toBeInTheDocument();
  });

  it("admin: texto próprio e o link 'Ir para Itens' do setor, com a seta decorativa", () => {
    renderEmpty(true);

    expect(
      screen.getByText("Cadastre os itens do setor para contá-los na passagem."),
    ).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Ir para Itens" });
    expect(link).toHaveAttribute("href", "/admin/itens?setor=s1");
    expect(link.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("sem itens não há seção de item, nem contagem 'com valor'", () => {
    renderEmpty(true);

    expect(screen.queryByRole("heading", { name: "Controles" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Estoque" })).toBeNull();
    expect(screen.queryByText(/com valor/)).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverFields.empty.test.tsx` · Expected: FAIL (`gap-1`/`px-8`/`pt-7` ausentes; "0 de 1 com valor" não existe; `getByLabelText(...)` sem `min-h-30`; o vazio ainda é o `EmptyState`, então o espião do `EmptyCard` não recebe chamada).

- [ ] **Step 3: Implementar**

Substituir o conteúdo de `src/components/passagens/HandoverFields.tsx` por:

```tsx
"use client";

import { cn } from "cn";
import { ArrowRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useId } from "react";

import {
  EMPTY_CARD_ACTION_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  filledCount,
  sectionCountLabel,
} from "@/features/handovers/handoverProgress";
import { TEXT_MAX_LENGTH } from "@/features/handovers/limits";
import { formatQuantity } from "@/features/handovers/quantity";
import type {
  FieldChange,
  FieldValues,
  ItemLine,
} from "@/features/handovers/types";
import { avatarUrl } from "@/lib/avatarUrl";
import { ItemLineField } from "./ItemLineField";
import type { NoteDrafts } from "./useNoteDrafts";

const COUNTER_THRESHOLD = Math.floor(TEXT_MAX_LENGTH * 0.9);

function ItemSection({
  title,
  help,
  lines,
  values,
  onChange,
  onCommit,
  noteDrafts,
  onNoteConfirm,
  onNoteDelete,
  disabled,
}: {
  title: string;
  help: string;
  lines: readonly ItemLine[];
  values: FieldValues;
  onChange: (change: FieldChange) => void;
  onCommit: (change: FieldChange) => void;
  noteDrafts: NoteDrafts;
  onNoteConfirm: (itemId: string) => void;
  onNoteDelete: (itemId: string) => void;
  disabled: boolean;
}) {
  const headingId = useId();
  if (lines.length === 0) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-1 rounded-[32px] bg-card px-8 pt-7 pb-3 max-md:px-5.5 max-md:pt-5.5 max-md:pb-2"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2
          id={headingId}
          className="font-heading text-[20px] leading-none font-bold"
        >
          {title}
        </h2>
        <span className="font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums">
          {sectionCountLabel(filledCount(lines, values), lines.length)}
        </span>
      </div>
      <p className="mb-2 text-[14px] leading-[normal] text-muted-foreground">
        {help}
      </p>
      <ul className="flex flex-col">
        {lines.map((line) => {
          const note = values.notes[line.itemId] ?? "";
          return (
            <ItemLineField
              key={line.itemId}
              line={line}
              quantity={values.quantities[line.itemId] ?? 0}
              note={note}
              noteDraft={noteDrafts.drafts[line.itemId]}
              disabled={disabled}
              onQuantityChange={(value) =>
                onChange({ field: "quantity", itemId: line.itemId, value })
              }
              onQuantityCommit={(value) =>
                onCommit({ field: "quantity", itemId: line.itemId, value })
              }
              onNoteOpen={() => noteDrafts.open(line.itemId, note)}
              onNoteDraftChange={(text) => noteDrafts.change(line.itemId, text)}
              onNoteCancel={() => noteDrafts.cancel(line.itemId)}
              onNoteConfirm={() => onNoteConfirm(line.itemId)}
              onNoteDelete={() => onNoteDelete(line.itemId)}
            />
          );
        })}
      </ul>
    </section>
  );
}

function TextSection({
  title,
  description,
  value,
  onChange,
  onCommit,
  disabled,
  emphasized = false,
}: {
  title: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
  onCommit: (value: string) => void;
  disabled: boolean;
  emphasized?: boolean;
}) {
  const id = useId();
  return (
    <section
      className={cn(
        "flex flex-col gap-2.5 rounded-[32px] px-8 py-7 max-md:p-5.5",
        emphasized ? "bg-highlight text-on-pastel" : "bg-card",
      )}
    >
      <Field>
        <FieldLabel
          htmlFor={id}
          className={
            emphasized
              ? "items-center font-heading text-[26px] leading-none font-black tracking-[-0.025em] max-md:text-[22px]"
              : "font-heading text-[20px] leading-none font-bold"
          }
        >
          {emphasized && (
            <TriangleAlert aria-hidden="true" className="size-5" />
          )}
          {title}
        </FieldLabel>
        <FieldDescription
          className={cn(
            "text-[14px] leading-[normal]",
            emphasized && "text-on-highlight-muted",
          )}
        >
          {description}
        </FieldDescription>
        <Textarea
          id={id}
          variant="surface"
          tone={emphasized ? "on-pastel" : "accent"}
          rows={4}
          maxLength={TEXT_MAX_LENGTH}
          className="min-h-30"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onCommit(event.target.value)}
        />
        {value.length >= COUNTER_THRESHOLD && (
          <p
            className={cn(
              "text-xs tabular-nums",
              emphasized ? "text-on-highlight-muted" : "text-muted-foreground",
            )}
          >
            {formatQuantity(value.length)} de {formatQuantity(TEXT_MAX_LENGTH)}{" "}
            caracteres
          </p>
        )}
      </Field>
    </section>
  );
}

// Corpo do formulário da passagem, sem estado próprio: valores e eventos vêm
// do pai (que decide salvar sozinho ou só ao registrar a correção).
export function HandoverFields({
  controls,
  stock,
  values,
  onChange,
  onCommit,
  noteDrafts,
  onNoteConfirm,
  onNoteDelete,
  disabled = false,
  canManageCatalog,
  itemsHref,
  afterItems,
}: {
  controls: readonly ItemLine[];
  stock: readonly ItemLine[];
  values: FieldValues;
  onChange: (change: FieldChange) => void;
  onCommit: (change: FieldChange) => void;
  // As observações abertas (texto local, PD-E6) e o que fazer ao confirmar ou excluir uma. O pai grava.
  noteDrafts: NoteDrafts;
  onNoteConfirm: (itemId: string) => void;
  onNoteDelete: (itemId: string) => void;
  disabled?: boolean;
  canManageCatalog: boolean;
  itemsHref: string;
  // Seção extra entre os itens e as ocorrências (solicitações abertas, F4-13).
  afterItems?: ReactNode;
}) {
  const noItems = controls.length === 0 && stock.length === 0;

  return (
    <FieldGroup className="gap-4">
      {noItems ? (
        <EmptyCard
          title="Nenhum item neste setor."
          description={
            canManageCatalog
              ? "Cadastre os itens do setor para contá-los na passagem."
              : "Peça a um administrador para cadastrar os itens. Você ainda pode entregar o turno com as ocorrências."
          }
          avatarSrc={avatarUrl("vazio-itens")}
          avatarSize={64}
          action={
            canManageCatalog ? (
              <Link
                href={itemsHref}
                className={cn(EMPTY_CARD_ACTION_CLASS, "gap-2.5 px-[22px]")}
              >
                Ir para Itens
                <ArrowRight aria-hidden className="size-[18px]" />
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <ItemSection
            title="Controles"
            help="Soma no período, como redes danificadas."
            lines={controls}
            values={values}
            onChange={onChange}
            onCommit={onCommit}
            noteDrafts={noteDrafts}
            onNoteConfirm={onNoteConfirm}
            onNoteDelete={onNoteDelete}
            disabled={disabled}
          />
          <ItemSection
            title="Estoque"
            help="Contagem de agora. Vale a última, nunca a soma."
            lines={stock}
            values={values}
            onChange={onChange}
            onCommit={onCommit}
            noteDrafts={noteDrafts}
            onNoteConfirm={onNoteConfirm}
            onNoteDelete={onNoteDelete}
            disabled={disabled}
          />
        </>
      )}
      {afterItems}
      <TextSection
        title="Ocorrências do turno"
        description="Opcional. Conte o que saiu do normal."
        value={values.occurrencesText}
        disabled={disabled}
        onChange={(value) => onChange({ field: "occurrences", value })}
        onCommit={(value) => onCommit({ field: "occurrences", value })}
      />
      <TextSection
        title="Fica para o próximo turno"
        description="Opcional. O que quem recebe precisa saber primeiro."
        value={values.nextShiftText}
        disabled={disabled}
        emphasized
        onChange={(value) => onChange({ field: "nextShift", value })}
        onCommit={(value) => onCommit({ field: "nextShift", value })}
      />
    </FieldGroup>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverFields.empty.test.tsx` · Expected: PASS.

- [ ] **Step 5: Os testes vizinhos que montam o `HandoverFields` continuam verdes**

Run: `bunx vitest run src/components/passagens/HandoverForm.test.tsx src/components/passagens/CorrectionForm.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx` · Expected: PASS (nenhum cita a classe das seções).

- [ ] **Step 6: Registro de componentes**

Criar `.git/sdd/visual-passagem-de-turno/registry-task-12.mjs` com a ferramenta Write e rodar da raiz com `node .git/sdd/visual-passagem-de-turno/registry-task-12.mjs`:

```js
import { readFileSync, writeFileSync } from "node:fs";

import { editRegistryEntry } from "../../../scripts/visual/docs.mjs";

const file = ".context/ui-registry.md";
let text = readFileSync(file, "utf8");

text = editRegistryEntry(
  text,
  "HandoverFields",
  "historico",
  "2026-12-01 — Passagem de turno refeita (Task 12, PD-E7): o cartão do item fica com `28px 32px 12px` (22/22/8 no celular) e `gap-1`, com o cabeçalho \"título + N de M com valor\" (mono 12, `sectionCountLabel(filledCount(...))`: quantidade > 0 ou observação com texto depois do `trim`); as linhas são as do `ItemLineField` (`border-t py-4`). Os cartões de texto têm `28px 32px` e o `Textarea variant=\"surface\"` (4 linhas, mínimo 120; `tone=\"on-pastel\"` no amarelo, que agora tem o alerta de 20 e o contador na tinta do amarelo); os overrides locais de fundo e foco saíram. A coluna tem `gap-4` (era `gap-8`). Sem itens, o vazio é um `EmptyCard` de cartão com avatar de 64 (arte `vazio-itens`) e, para o admin, o link \"Ir para Itens\" com seta, no lugar do `EmptyState` tracejado.",
);
text = editRegistryEntry(
  text,
  "EmptyCard",
  "historico",
  "2026-12-01 — Passagem de turno refeita (Task 12): a lista de itens do formulário da passagem usa o `EmptyCard` de cartão com `avatarSize={64}` e a semente de arte `vazio-itens` (`HandoverFields`).",
);
writeFileSync(file, text);
console.log("ok");
```

Run: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS.

- [ ] **Step 7: Verificação da tarefa**

1. `bun run format` e `git diff --stat` (só os arquivos da tarefa).
2. `bun run check-types` · Expected: sem erro. (`<Textarea variant tone>` e `EmptyCard avatarSize={64}` vêm da Task 6; `avatarUrl("vazio-itens")` não tem restrição de tipo.)
3. `bun run lint` · Expected: sem erro.
4. `bunx vitest run src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverFields.empty.test.tsx src/components/passagens/HandoverForm.test.tsx src/components/passagens/CorrectionForm.test.tsx test/uiRegistryDoc.test.ts src/app/mutedBackground.test.ts` · Expected: tudo PASS (o `mutedBackground` confere que nenhum estado dentro de `card` usa `muted`).
5. `bun run visual:names --staged` depois do `git add` do Step 8 · Expected: código 0.

Nota para o passe de pixel (o controlador roda): `preenchendo-cheio`, `preenchendo-admin` (390), `sem-itens-admin` e `sem-itens-colega` (o título do `EmptyCard` é 28 e o protótipo mede 26/1.1 com avatar de 64: ver "Dúvidas").

- [ ] **Step 8: Commit**

Gravar a mensagem com a ferramenta Write em `.git/sdd/visual-passagem-de-turno/msg-task-12.txt`:

```
feat(passagens): seções de itens com "N de M com valor", textareas surface e vazio em cartão

Os cartões de Controles e Estoque ganham o padding e o cabeçalho do
protótipo, com a contagem "N de M com valor" (quantidade maior que zero ou
observação com texto, PD-E7). Ocorrências e próximo turno usam o Textarea
surface (o amarelo, no tom on-pastel). Sem itens, o setor mostra o
EmptyCard de 64 com a arte própria e o link para o admin.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run:

```bash
git add src/components/passagens/HandoverFields.tsx src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverFields.empty.test.tsx .context/ui-registry.md
git commit -F .git/sdd/visual-passagem-de-turno/msg-task-12.txt
```

---

### Task 13: Rail e barra por modo, autosave compacto, um `deliver()`

**Spec:** §6.2 (Rail, Barra fixa, Autosave), §6.4, §4.4 (o `sectorColor` sem padrão), PD-E3, PD-E6 · **Redator:** R6 · **Depende de:** T3, T8, T11, T12

**Files:**
- Create: `src/components/passagens/HandoverChecklist.tsx`
- Create: `src/components/passagens/HandoverActionCard.tsx`
- Create: `src/components/passagens/HandoverStickyBar.tsx`
- Create: `test/handoverRegions.ts` (helper de teste: escopa a consulta pelo `data-slot` do rail ou da barra)
- Create: `src/components/passagens/HandoverForm.regions.test.tsx`
- Modify: `src/components/passagens/AutosaveIndicator.tsx` (variante `compact`; "Tentar de novo" em `danger-soft`)
- Modify: `src/components/passagens/HandoverForm.tsx` (arquivo inteiro: `RailLayout`, checklist, cartão de ação, barra, `flushAll`, tipo das props)
- Modify: `src/components/passagens/NewHandover.tsx` (uma linha: `state.mode !== "draft"`, para o tipo do rascunho)
- Test: `src/components/passagens/HandoverChecklist.test.tsx`, `HandoverActionCard.test.tsx`, `HandoverStickyBar.test.tsx` (novos)
- Test (mudam): `AutosaveIndicator.test.tsx`, `HandoverForm.test.tsx`, `NewHandover.test.tsx`, `HandoverDetail.edit.test.tsx`
- Docs: `.context/ui-registry.md` (3 entradas novas, 2 `Histórico`)

**Interfaces:**
- Consumes (já existentes):
  - `handoverProgress(lines: { controls: readonly ItemLine[]; stock: readonly ItemLine[] }, values: FieldValues): ProgressRow[]` e `type ProgressRow = { key: ProgressKey; label: string; value: string; done: boolean }` (T3, `features/handovers/handoverProgress.ts`)
  - `initialValues(state)` e `applyChange(values, change)` (T1, `features/handovers/handoverValues.ts`)
  - `RailLayout({ children, rail?, bar?, railBelow?, className? })` (T8)
  - `useNoteDrafts(): NoteDrafts` com `confirm(itemId)`, `confirmAll()`, `cancel`, `hasOpen` (T11); `HandoverFields` com as props `noteDrafts`, `onNoteConfirm(itemId)`, `onNoteDelete(itemId)` (T11); `useHandoverAutosave` com a opção `hasLocalDraft?: boolean` (T11)
  - `showUndoToast({ message, onUndo })` (T7)
  - `Button variant="danger-soft"` (T5), `DashedTile radius="full"` (T6)
- Produces:
  - `HandoverChecklist({ rows: readonly ProgressRow[] }): JSX.Element`
  - `HandoverActionCard({ status: AutosaveStatus; lastSaved: SavedMark | null; onRetry(): void; error: string | null; children: ReactNode; hint?: string }): JSX.Element`
  - `HandoverStickyBar({ status: AutosaveStatus | null; lastSaved: SavedMark | null; onRetry(): void; error?: string | null; children: ReactNode }): JSX.Element` (o `error` opcional é a única prop além do contrato: ver "Dúvidas" 2)
  - `AutosaveIndicator({ status, lastSaved, onRetry, variant?: "full" | "compact" })`
  - `export type HandoverFormProps` (união: rascunho com `sectorColor: SectorColor`; `edit` com `sectorColor?: undefined`)
  - `region(slot: "rail" | "bar")` em `test/handoverRegions.ts`

**Testes existentes que mudam** (`grep -rl "Entregar turno\|Ver resumo\|Salvo às\|Nada salvo\|AutosaveIndicator\|HandoverForm" src e2e test`):
- `AutosaveIndicator.test.tsx`: o primeiro `describe` confere `bg-destructive/15`; vira `danger-soft`. Testes novos da variante compacta.
- `HandoverForm.test.tsx`: com o rail e a barra no DOM (jsdom não tem o CSS), todo texto de status e todo botão de ação aparece duas vezes. As consultas passam a escopar por região (`region("rail")`); a prova de "só um visível" fica no E2E (Task 20). O `STATE` passa a ser `mode: "draft"` (o tipo do rascunho) e o `renderForm` passa `sectorColor`.
- `NewHandover.test.tsx` (`getByRole("button", { name: "Entregar turno" })`) e `HandoverDetail.edit.test.tsx` (`getByRole("button", { name: "Ver resumo" })`): `getByRole` achava um só botão; agora há dois. Escopam por `region("rail")`.
- E2E (`e2e/passagem.spec.ts:289`, `getByRole("button", { name: "Entregar turno" })`): nenhuma mudança agora; no navegador a região escondida tem `display: none` e sai da árvore de acessibilidade, então o Playwright acha um botão só. A Task 20 prova isso por estilo computado.

- [ ] **Step 1: Escrever o teste que falha do `AutosaveIndicator`**

Em `src/components/passagens/AutosaveIndicator.test.tsx`, trocar o primeiro `describe` inteiro (o que começa em `describe("AutosaveIndicator — visual do handoff"`) por este (ferramenta Edit; o `old_string` é o bloco atual, linhas 14 a 33):

```tsx
describe("AutosaveIndicator — visual do handoff", () => {
  it("a região é 14px com gap 8 e, no erro, toda em --destructive", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "error", message: "Sem conexão." }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveClass(
      "gap-2",
      "text-[14px]",
      "text-destructive",
    );
    expect(screen.getByText("Não salvo.")).toHaveClass("font-bold");
  });

  it("fora do erro a região fica em --muted-foreground", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveClass("text-muted-foreground");
    expect(screen.getByRole("status")).not.toHaveClass("text-destructive");
  });

  it("o 'Tentar de novo' é o danger-soft de 40px (44 no celular), fora do <output>", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "error", message: "Sem conexão." }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );
    const retry = screen.getByRole("button", { name: "Tentar de novo" });
    expect(retry).toHaveClass(
      "bg-danger",
      "text-danger-foreground",
      "h-10",
      "max-md:h-11",
      "rounded-full",
      "font-heading",
      "font-bold",
    );
    expect(retry).not.toHaveClass("bg-destructive/15");
    expect(screen.getByRole("status")).not.toContainElement(retry);
  });
});

const LONG_NAME = "Carla Teste da Silva Albuquerque Nogueira de Oliveira";

describe("AutosaveIndicator — variante compact (barra fixa)", () => {
  const compact = (
    status: Parameters<typeof AutosaveIndicator>[0]["status"],
    lastSaved: Parameters<typeof AutosaveIndicator>[0]["lastSaved"] = null,
    onRetry = vi.fn(),
  ) =>
    render(
      <AutosaveIndicator
        variant="compact"
        status={status}
        lastSaved={lastSaved}
        onRetry={onRetry}
      />,
    );

  it("é uma região de status educada de 13.5px que ocupa o espaço que sobra", () => {
    compact({ kind: "idle" });
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveClass("min-w-0", "flex-1", "text-[13.5px]");
  });

  it("salvando: spinner decorativo e 'Salvando…'", () => {
    compact({ kind: "saving" });
    expect(screen.getByText("Salvando…")).toBeInTheDocument();
    const icon = screen.getByRole("status").querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("animate-spin");
  });

  it("salvo: check decorativo e 'Salvo às HH:mm' no fuso de São Paulo", () => {
    compact({ kind: "saved", at: spDate("2026-11-20", "23:59") });
    expect(screen.getByText("Salvo às 23:59")).toBeInTheDocument();
    expect(screen.getByRole("status").querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("parado com rascunho do servidor: 'Salvo às HH:mm por {nome}', sem ícone", () => {
    compact({ kind: "idle" }, LAST);
    expect(screen.getByText("Salvo às 09:10 por Bia Teste")).toBeInTheDocument();
    expect(screen.queryByText(/Último salvamento/)).not.toBeInTheDocument();
    expect(screen.getByRole("status").querySelector("svg")).toBeNull();
  });

  it("parado sem nada salvo: 'Nada salvo ainda.'", () => {
    compact({ kind: "idle" });
    expect(screen.getByText("Nada salvo ainda.")).toBeInTheDocument();
  });

  it("nome longo: o texto fica inteiro no DOM e leva o ellipsis do CSS (truncate)", () => {
    compact({ kind: "idle" }, { ...LAST, byName: LONG_NAME });
    const text = screen.getByText(`Salvo às 09:10 por ${LONG_NAME}`);
    expect(text).toHaveClass("truncate");
  });

  it("erro: o status vira o botão 'Não salvo · Tentar de novo' e a mensagem real fica para o leitor de tela", async () => {
    const onRetry = vi.fn();
    compact({ kind: "error", message: "Sem conexão." }, null, onRetry);

    const retry = screen.getByRole("button", {
      name: "Não salvo · Tentar de novo",
    });
    expect(retry).toHaveClass("bg-danger", "text-danger-foreground", "h-[34px]");
    expect(screen.getByText("Sem conexão.")).toHaveClass("sr-only");
    expect(screen.getByRole("status")).toContainElement(retry);

    await userEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ kind: "idle" }],
    [{ kind: "saving" }],
    [{ kind: "saved", at: spDate("2026-11-20", "09:10") }],
  ] as const)("fora do erro não há botão: %o", (status) => {
    compact(status);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/AutosaveIndicator.test.tsx`
Expected: FAIL. Os testes novos da variante compacta caem em `Unable to find an element with the text: Salvo às 09:10 por Bia Teste` (a prop `variant` ainda é ignorada) e o do `danger-soft` em `expect(element).toHaveClass("bg-danger", ...)`.

- [ ] **Step 3: Implementar o `AutosaveIndicator`**

Trocar `src/components/passagens/AutosaveIndicator.tsx` inteiro por:

```tsx
"use client";

import { cn } from "cn";
import { Check, Loader2, RotateCw, Save, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatTimeBR } from "@/features/handovers/saoPaulo";
import type { SavedMark } from "@/features/handovers/types";
import type { AutosaveStatus } from "./useHandoverAutosave";

type AutosaveIndicatorProps = {
  status: AutosaveStatus;
  lastSaved: SavedMark | null;
  onRetry: () => void;
  // `full` é o do cartão de ação (14px, ícone de 16, "Tentar de novo" abaixo); `compact` é o da barra
  // fixa (13.5px, uma linha com ellipsis, o erro vira o próprio botão).
  variant?: "full" | "compact";
};

// Estado do salvamento automático, sempre em texto (nunca só cor). O contêiner
// (<output>, papel status) é uma região viva fixa: o leitor de tela anuncia só o que muda.
export function AutosaveIndicator({
  status,
  lastSaved,
  onRetry,
  variant = "full",
}: AutosaveIndicatorProps) {
  if (variant === "compact") {
    return (
      <CompactStatus status={status} lastSaved={lastSaved} onRetry={onRetry} />
    );
  }

  const failed = status.kind === "error";
  return (
    <>
      <output
        aria-live="polite"
        className={cn(
          "flex flex-wrap items-center gap-2 text-[14px] text-muted-foreground",
          failed && "text-destructive",
        )}
      >
        {status.kind === "saving" && (
          <>
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            <span>Salvando…</span>
          </>
        )}
        {status.kind === "saved" && (
          <>
            <Check aria-hidden="true" className="size-4" />
            <span>Salvo às {formatTimeBR(status.at)}</span>
          </>
        )}
        {status.kind === "idle" && (
          <>
            <Save aria-hidden="true" className="size-4" />
            {lastSaved ? (
              <span>
                Último salvamento às {formatTimeBR(lastSaved.at)} por{" "}
                {lastSaved.byName}
              </span>
            ) : (
              <span>Nada salvo ainda.</span>
            )}
          </>
        )}
        {status.kind === "error" && (
          <>
            <TriangleAlert aria-hidden="true" className="size-4" />
            <span className="font-bold">Não salvo.</span>
            <span>{status.message}</span>
          </>
        )}
      </output>
      {failed && (
        <Button
          type="button"
          variant="danger-soft"
          className="h-10 self-start px-4 font-heading text-[14px] leading-[normal] font-bold max-md:h-11"
          onClick={onRetry}
        >
          Tentar de novo
        </Button>
      )}
    </>
  );
}

// A barra fixa tem uma linha só: ícone (só salvando e salvo), texto com ellipsis, e no erro o botão
// "Não salvo · Tentar de novo" no lugar do texto. A mensagem real do erro fica `sr-only` dentro da região
// viva: quem usa leitor de tela ouve o motivo sem a barra crescer.
function CompactStatus({
  status,
  lastSaved,
  onRetry,
}: Pick<AutosaveIndicatorProps, "status" | "lastSaved" | "onRetry">) {
  return (
    <output
      aria-live="polite"
      className="flex min-w-0 flex-1 items-center gap-2 text-[13.5px] leading-[normal] text-muted-foreground"
    >
      {status.kind === "saving" && (
        <>
          <Loader2
            aria-hidden="true"
            className="size-[15px] shrink-0 animate-spin"
          />
          <span className="truncate">Salvando…</span>
        </>
      )}
      {status.kind === "saved" && (
        <>
          <Check aria-hidden="true" className="size-[15px] shrink-0" />
          <span className="truncate">Salvo às {formatTimeBR(status.at)}</span>
        </>
      )}
      {status.kind === "idle" && (
        <span className="truncate">
          {lastSaved
            ? `Salvo às ${formatTimeBR(lastSaved.at)} por ${lastSaved.byName}`
            : "Nada salvo ainda."}
        </span>
      )}
      {status.kind === "error" && (
        <>
          <Button
            type="button"
            variant="danger-soft"
            className="h-[34px] shrink-0 gap-1.5 px-3 text-[13px] leading-[normal] font-bold max-md:h-11"
            onClick={onRetry}
          >
            <RotateCw aria-hidden="true" className="size-[13px]" />
            Não salvo · Tentar de novo
          </Button>
          <span className="sr-only">{status.message}</span>
        </>
      )}
    </output>
  );
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/AutosaveIndicator.test.tsx`
Expected: PASS (os 5 testes antigos de texto continuam verdes: "Nada salvo ainda.", "Último salvamento…", "Salvando…", "Salvo às 23:59", "Não salvo." + mensagem + botão).

- [ ] **Step 5: Escrever os testes que falham dos três componentes novos**

Criar `src/components/passagens/HandoverChecklist.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ProgressRow } from "@/features/handovers/handoverProgress";
import { HandoverChecklist } from "./HandoverChecklist";

const ROWS: ProgressRow[] = [
  { key: "controls", label: "Controles", value: "1 de 2", done: true },
  { key: "stock", label: "Estoque", value: "0 de 1", done: false },
  { key: "occurrences", label: "Ocorrências", value: "Vazio", done: false },
  {
    key: "nextShift",
    label: "Próximo turno",
    value: "Preenchido",
    done: true,
  },
];

describe("HandoverChecklist", () => {
  it("é uma região nomeada pelo título, com uma linha por entrada: rótulo e valor", () => {
    render(<HandoverChecklist rows={ROWS} />);

    const card = screen.getByRole("region", { name: "Antes de entregar" });
    expect(
      within(card).getByRole("heading", { level: 2, name: "Antes de entregar" }),
    ).toBeInTheDocument();
    const items = within(card).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("Controles");
    expect(items[0]).toHaveTextContent("1 de 2");
    expect(items[2]).toHaveTextContent("Ocorrências");
    expect(items[2]).toHaveTextContent("Vazio");
    expect(items[3]).toHaveTextContent("Preenchido");
  });

  it("só as linhas feitas levam o check; as outras levam o tracejado redondo", () => {
    render(<HandoverChecklist rows={ROWS} />);

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.getAttribute("data-done"))).toEqual([
      "true",
      "false",
      "false",
      "true",
    ]);
    expect(items[0]?.querySelector("svg")).not.toBeNull();
    expect(items[3]?.querySelector("svg")).not.toBeNull();
    expect(items[1]?.querySelector("svg")).toBeNull();
    expect(items[2]?.querySelector("svg")).toBeNull();
  });

  it("o indicador é decorativo (aria-hidden): o estado já está no texto do valor", () => {
    render(<HandoverChecklist rows={ROWS} />);

    for (const item of screen.getAllByRole("listitem")) {
      const indicator = item.firstElementChild;
      expect(indicator).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("a ordem das linhas é a recebida e o valor máximo cabe sem quebrar", () => {
    render(
      <HandoverChecklist
        rows={[
          { key: "controls", label: "Controles", value: "99.999 de 99.999", done: true },
          { key: "stock", label: "Estoque", value: "0 de 0", done: false },
        ]}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("99.999 de 99.999");
    expect(screen.getByText("99.999 de 99.999")).toHaveClass("whitespace-nowrap");
    expect(items[1]).toHaveTextContent("0 de 0");
  });

  it("sem linhas, o cartão e o título continuam e não há lista cheia", () => {
    render(<HandoverChecklist rows={[]} />);

    expect(
      screen.getByRole("heading", { name: "Antes de entregar" }),
    ).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
```

Criar `src/components/passagens/HandoverActionCard.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { spDate } from "../../../test/clock";
import { HandoverActionCard } from "./HandoverActionCard";

const LAST = {
  at: spDate("2026-11-20", "17:58"),
  byName: "Ana Teste",
  byId: "u-ana",
};

function renderCard(
  props: Partial<Parameters<typeof HandoverActionCard>[0]> = {},
) {
  return render(
    <HandoverActionCard
      status={{ kind: "idle" }}
      lastSaved={null}
      onRetry={vi.fn()}
      error={null}
      {...props}
    >
      <button type="button">Entregar turno</button>
    </HandoverActionCard>,
  );
}

describe("HandoverActionCard", () => {
  it("mostra o autosave completo, os botões recebidos e a ajuda, nessa ordem", () => {
    renderCard({
      lastSaved: LAST,
      hint: "Você ainda pode corrigir até alguém confirmar o recebimento.",
    });

    const status = screen.getByRole("status");
    const button = screen.getByRole("button", { name: "Entregar turno" });
    const hint = screen.getByText(
      "Você ainda pode corrigir até alguém confirmar o recebimento.",
    );
    expect(status).toHaveTextContent("Último salvamento às 17:58 por Ana Teste");
    expect(
      status.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      button.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sem a ajuda, nenhum parágrafo a mais", () => {
    const { container } = renderCard();
    expect(container.querySelector("p")).toBeNull();
  });

  it("sem erro, nenhum alerta; com erro, o alerta fica entre o status e os botões", () => {
    const { rerender } = renderCard();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(
      <HandoverActionCard
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
        error="Há alterações sem salvar."
      >
        <button type="button">Entregar turno</button>
      </HandoverActionCard>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Há alterações sem salvar.");
    expect(
      screen.getByRole("status").compareDocumentPosition(alert) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      alert.compareDocumentPosition(
        screen.getByRole("button", { name: "Entregar turno" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("no erro de salvamento mostra 'Não salvo.', a mensagem real e o 'Tentar de novo' que chama onRetry", async () => {
    const onRetry = vi.fn();
    renderCard({
      status: { kind: "error", message: "Sem conexão." },
      onRetry,
    });

    expect(screen.getByText("Não salvo.")).toBeInTheDocument();
    expect(screen.getByText("Sem conexão.")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("aceita mais de um botão (o cartão da correção traz 'Registrar' e 'Cancelar')", () => {
    render(
      <HandoverActionCard
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
        error={null}
      >
        <button type="button">Registrar correção</button>
        <button type="button">Cancelar</button>
      </HandoverActionCard>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});
```

Criar `src/components/passagens/HandoverStickyBar.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { spDate } from "../../../test/clock";
import { HandoverStickyBar } from "./HandoverStickyBar";

const LAST = {
  at: spDate("2026-11-20", "17:58"),
  byName: "Ana Teste",
  byId: "u-ana",
};

function renderBar(
  props: Partial<Parameters<typeof HandoverStickyBar>[0]> = {},
) {
  return render(
    <HandoverStickyBar
      status={{ kind: "idle" }}
      lastSaved={null}
      onRetry={vi.fn()}
      {...props}
    >
      <button type="button">Entregar turno</button>
    </HandoverStickyBar>,
  );
}

describe("HandoverStickyBar", () => {
  it("o status curto e o botão moram na mesma pílula --menu com a sombra da barra", () => {
    renderBar({ lastSaved: LAST });

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Salvo às 17:58 por Ana Teste");
    const pill = status.parentElement;
    expect(pill).toHaveClass("rounded-full", "bg-menu", "shadow-bar");
    expect(pill).toContainElement(
      screen.getByRole("button", { name: "Entregar turno" }),
    );
  });

  it.each([
    [{ kind: "saving" }, "Salvando…"],
    [{ kind: "saved", at: spDate("2026-11-20", "09:10") }, "Salvo às 09:10"],
    [{ kind: "idle" }, "Nada salvo ainda."],
  ] as const)("status %o mostra '%s'", (status, text) => {
    renderBar({ status });
    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("sem autosave (status null) não há região de status e os botões vão para a direita", () => {
    renderBar({ status: null });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Entregar turno" });
    expect(button.parentElement).toHaveClass("ml-auto");
  });

  it("aceita dois botões lado a lado (Cancelar e Registrar)", () => {
    render(
      <HandoverStickyBar status={null} lastSaved={null} onRetry={vi.fn()}>
        <button type="button">Cancelar</button>
        <button type="button">Registrar</button>
      </HandoverStickyBar>,
    );
    const [first, second] = screen.getAllByRole("button");
    expect(first?.parentElement).toBe(second?.parentElement);
  });

  it("no erro de salvamento o botão chama onRetry e a mensagem real fica para o leitor de tela", async () => {
    const onRetry = vi.fn();
    renderBar({ status: { kind: "error", message: "Sem conexão." }, onRetry });

    expect(screen.getByText("Sem conexão.")).toHaveClass("sr-only");
    await userEvent.click(
      screen.getByRole("button", { name: "Não salvo · Tentar de novo" }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("o erro do envio aparece como alerta acima da pílula, não dentro dela", () => {
    renderBar({ error: "Esta passagem já foi entregue por Bruno Teste às 14:05." });

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Esta passagem já foi entregue por Bruno Teste às 14:05.",
    );
    expect(alert).toHaveClass("bg-menu", "shadow-bar");
    expect(screen.getByRole("status").parentElement).not.toContainElement(alert);
    expect(
      alert.compareDocumentPosition(screen.getByRole("status")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("sem erro (null ou ausente) nenhum alerta", () => {
    const { rerender } = renderBar({ error: null });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(
      <HandoverStickyBar status={{ kind: "idle" }} lastSaved={null} onRetry={vi.fn()}>
        <button type="button">Entregar turno</button>
      </HandoverStickyBar>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/HandoverChecklist.test.tsx src/components/passagens/HandoverActionCard.test.tsx src/components/passagens/HandoverStickyBar.test.tsx`
Expected: FAIL nos três arquivos com `Failed to resolve import "./HandoverChecklist"` (e `./HandoverActionCard`, `./HandoverStickyBar`).

- [ ] **Step 7: Implementar os três componentes**

Criar `src/components/passagens/HandoverChecklist.tsx`:

```tsx
import { Check } from "lucide-react";
import { useId } from "react";

import { DashedTile } from "@/components/app-shell/DashedTile";
import type { ProgressRow } from "@/features/handovers/handoverProgress";

// "Antes de entregar": o guia do rail do rascunho (nada é obrigatório). Linhas de 44px com borda de
// 1px entre elas (`box-content`: o protótipo mede 44 na primeira e 45 nas outras); o indicador de 22px
// é o `primary` com o check quando a linha está feita (PD-E7) ou o tracejado redondo. O estado também
// está no texto do valor ("1 de 2", "Preenchido", "Vazio"), então o indicador é só decorativo.
export function HandoverChecklist({
  rows,
}: {
  rows: readonly ProgressRow[];
}) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-4.5 rounded-[28px] bg-card p-6"
    >
      <h2
        id={headingId}
        className="font-heading text-[18px] leading-[normal] font-bold"
      >
        Antes de entregar
      </h2>
      <ul className="flex flex-col">
        {rows.map((row) => (
          <li
            key={row.key}
            data-done={row.done}
            className="box-content flex min-h-11 items-center gap-3 border-t border-border first:border-t-0"
          >
            {row.done ? (
              <span
                aria-hidden="true"
                className="grid size-[22px] flex-none place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <Check className="size-3" strokeWidth={3} />
              </span>
            ) : (
              <DashedTile size={22} radius="full" />
            )}
            <span className="flex-1 text-[15px] leading-[normal] font-medium">
              {row.label}
            </span>
            <span className="font-mono text-[12px] leading-[normal] font-medium whitespace-nowrap text-muted-foreground">
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

Criar `src/components/passagens/HandoverActionCard.tsx`:

```tsx
import type { ReactNode } from "react";

import { FieldError } from "@/components/ui/field";
import type { SavedMark } from "@/features/handovers/types";

import { AutosaveIndicator } from "./AutosaveIndicator";
import type { AutosaveStatus } from "./useHandoverAutosave";

// O cartão de ação do rail (raio 28, padding 24, gap 14): o autosave completo, o erro do envio, o botão
// (ou os botões) e a ajuda. Quem usa passa os botões prontos: o rascunho põe "Entregar turno", a
// edição põe "Ver resumo".
export function HandoverActionCard({
  status,
  lastSaved,
  onRetry,
  error,
  children,
  hint,
}: {
  status: AutosaveStatus;
  lastSaved: SavedMark | null;
  onRetry: () => void;
  error: string | null;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[28px] bg-card p-6">
      <AutosaveIndicator
        status={status}
        lastSaved={lastSaved}
        onRetry={onRetry}
      />
      {error && <FieldError>{error}</FieldError>}
      {children}
      {hint && (
        <p className="text-[13px] leading-[1.45] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
```

Criar `src/components/passagens/HandoverStickyBar.tsx`:

```tsx
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { SavedMark } from "@/features/handovers/types";

import { AutosaveIndicator } from "./AutosaveIndicator";
import type { AutosaveStatus } from "./useHandoverAutosave";

// A pílula da barra fixa (abaixo de 1080 de área útil): o status curto do autosave à esquerda e os
// botões à direita. O `sticky`, o `bottom`, o `z-index` e o esconder a partir de 1080 são do `RailLayout`
// (região `bar`); aqui só o desenho: pílula `--menu`, padding `8px 8px 8px 18px`, `--shadow-bar`.
// `status` nulo = sem autosave (a correção com motivo): só os botões, à direita.
// O erro do envio (a mensagem do servidor ou "Há alterações sem salvar...") aparece como um alerta acima
// da pílula: no celular o rail está escondido, e sem isto a falha ficaria invisível.
export function HandoverStickyBar({
  status,
  lastSaved,
  onRetry,
  error = null,
  children,
}: {
  status: AutosaveStatus | null;
  lastSaved: SavedMark | null;
  onRetry: () => void;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[20px] bg-menu px-4 py-3 text-[14px] leading-[normal] text-foreground shadow-bar"
        >
          <TriangleAlert
            aria-hidden="true"
            className="mt-px size-4 shrink-0 text-destructive"
          />
          <span>{error}</span>
        </div>
      )}
      <div className="flex items-center gap-3 rounded-full bg-menu py-2 pr-2 pl-[18px] shadow-bar">
        {status !== null && (
          <AutosaveIndicator
            variant="compact"
            status={status}
            lastSaved={lastSaved}
            onRetry={onRetry}
          />
        )}
        <div className="ml-auto flex shrink-0 items-center gap-3">
          {children}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/HandoverChecklist.test.tsx src/components/passagens/HandoverActionCard.test.tsx src/components/passagens/HandoverStickyBar.test.tsx`
Expected: PASS (5 + 5 + 8 testes).

- [ ] **Step 9: Escrever o helper de região, o teste novo do formulário e as mudanças nos testes existentes**

Criar `test/handoverRegions.ts`:

```ts
import { within } from "@testing-library/react";

// O `RailLayout` põe o rail e a barra no DOM nas duas larguras e o CSS esconde um deles (PD-E3). O jsdom
// não tem o CSS: os dois aparecem, então todo texto de status e todo botão de ação existe duas vezes.
// Os testes de unidade escopam a consulta pela região; a prova de "só um visível" é do E2E.
export type RegionSlot = "rail" | "bar";

export function region(slot: RegionSlot) {
  const node = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!node) throw new Error(`a região "${slot}" não está no DOM`);
  return within(node);
}
```

Criar `src/components/passagens/HandoverForm.regions.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { fail, ok } from "@/features/admin/result";
import type { HandoverFormState } from "@/features/handovers/formState";
import { UNSAVED_DELIVER_MESSAGE } from "@/features/handovers/messages";
import type { SectorColor } from "@/features/sectors/colors";
import { spDate } from "../../../test/clock";
import { region } from "../../../test/handoverRegions";
import { HandoverForm, type HandoverFormProps } from "./HandoverForm";

// Rail e barra (PD-E3, PD-E6): o que cada região leva, o mesmo `deliver()` nas duas e a observação
// aberta confirmada antes de entregar, de ver o resumo e de trocar turno ou data.
const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  deliver: vi.fn(),
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/passagens/actions", () => ({
  saveHandoverFieldAction: mocks.save,
  deliverHandoverAction: mocks.deliver,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/components/ui/toast-undo", () => ({ showUndoToast: vi.fn() }));

const SECTOR_ID = "11111111-1111-4111-8111-111111111111";
const MANHA = "22222222-2222-4222-8222-222222222222";
const TARDE = "33333333-3333-4333-8333-333333333333";
const REDE_ID = "44444444-4444-4444-8444-444444444444";
const FITA_ID = "55555555-5555-4555-8555-555555555555";
const SHIFTS = [
  { id: MANHA, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  { id: TARDE, name: "Turno Tarde", startsAt: "14:00", endsAt: "22:00" },
];

const DRAFT: HandoverFormState & { mode: "draft" } = {
  ref: { sectorId: SECTOR_ID, shiftId: MANHA, operationalDate: "2026-11-20" },
  handoverId: null,
  status: null,
  sectorName: "ULD",
  shiftName: "Turno Manhã",
  occurrencesText: "",
  nextShiftText: "",
  controls: [
    {
      itemId: REDE_ID,
      name: "Rede de proteção",
      unit: "rolo",
      kind: "control",
      quantity: 0,
      note: "",
    },
  ],
  stock: [
    {
      itemId: FITA_ID,
      name: "Fita adesiva",
      unit: "rolo",
      kind: "stock",
      quantity: 0,
      note: "",
    },
  ],
  saved: null,
  deliveredByName: null,
  deliveredAt: null,
  mode: "draft",
};

const EDIT: HandoverFormState & { mode: "edit" } = {
  ...DRAFT,
  handoverId: "h1",
  status: "delivered",
  mode: "edit",
};

const common = {
  shifts: SHIFTS,
  today: "2026-11-20",
  minDate: "2026-10-20",
  canManageCatalog: false,
};

function renderDraft(sectorParam: string | null = null) {
  render(
    <TooltipProvider>
      <HandoverForm
        {...common}
        state={DRAFT}
        sectorColor="lilac"
        sectorParam={sectorParam}
      />
    </TooltipProvider>,
  );
}

function renderEdit(state: HandoverFormState & { mode: "edit" } = EDIT) {
  render(
    <TooltipProvider>
      <HandoverForm {...common} state={state} sectorParam={null} />
    </TooltipProvider>,
  );
}

const savedOk = (hour = "10:00") =>
  ok({
    handoverId: "h1",
    savedAt: spDate("2026-11-20", hour),
    savedByName: "Ana Teste",
    savedById: "u-ana",
  });

const openNote = async (text: string) => {
  await userEvent.click(
    screen.getByRole("button", {
      name: "Adicionar observação em Rede de proteção",
    }),
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
    text,
  );
};

describe("HandoverForm: rail e barra", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
  });

  it("rascunho: o rail leva checklist, autosave, 'Entregar turno' e a ajuda; a barra, só o status curto e 'Entregar turno'", () => {
    renderDraft();

    const rail = region("rail");
    expect(
      rail.getByRole("heading", { name: "Antes de entregar" }),
    ).toBeInTheDocument();
    for (const label of ["Controles", "Estoque", "Ocorrências", "Próximo turno"]) {
      expect(rail.getByText(label)).toBeInTheDocument();
    }
    expect(rail.getByText("Nada salvo ainda.")).toBeInTheDocument();
    expect(
      rail.getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
    expect(
      rail.getByText(
        "Você ainda pode corrigir até alguém confirmar o recebimento.",
      ),
    ).toBeInTheDocument();

    const bar = region("bar");
    expect(bar.getByText("Nada salvo ainda.")).toBeInTheDocument();
    expect(
      bar.getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
    expect(
      bar.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
    expect(
      bar.queryByText(
        "Você ainda pode corrigir até alguém confirmar o recebimento.",
      ),
    ).not.toBeInTheDocument();
  });

  it("o checklist acompanha os valores: 1 em Controles marca a linha; texto só de espaços não marca Ocorrências", async () => {
    renderDraft();
    const row = (label: string) => region("rail").getByText(label).closest("li");

    expect(row("Controles")).toHaveAttribute("data-done", "false");
    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(row("Controles")).toHaveAttribute("data-done", "true");
    expect(row("Controles")).toHaveTextContent("1 de 1");
    expect(row("Estoque")).toHaveAttribute("data-done", "false");

    fireEvent.change(screen.getByLabelText("Ocorrências do turno"), {
      target: { value: "   " },
    });
    expect(row("Ocorrências")).toHaveAttribute("data-done", "false");
    expect(row("Ocorrências")).toHaveTextContent("Vazio");

    fireEvent.change(screen.getByLabelText("Ocorrências do turno"), {
      target: { value: "Chuva no box 4" },
    });
    expect(row("Ocorrências")).toHaveAttribute("data-done", "true");
    expect(row("Ocorrências")).toHaveTextContent("Preenchido");
  });

  it("edição: o rail leva só o cartão de ação com 'Ver resumo' (sem checklist, sem ajuda); a barra, o mesmo botão", () => {
    renderEdit();

    const rail = region("rail");
    expect(
      rail.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
    expect(
      rail.getByRole("button", { name: "Ver resumo" }),
    ).toBeInTheDocument();
    expect(
      rail.queryByText(/Você ainda pode corrigir/),
    ).not.toBeInTheDocument();
    expect(
      region("bar").getByRole("button", { name: "Ver resumo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Entregar turno" }),
    ).not.toBeInTheDocument();
  });

  it("edição sem id da passagem: nenhum botão de ação (nada a abrir)", () => {
    renderEdit({ ...EDIT, handoverId: null });

    expect(
      screen.queryByRole("button", { name: "Ver resumo" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    "rail",
    "bar",
  ] as const)("'Entregar turno' da região %s entrega uma vez, navega e trava os dois botões", async (slot) => {
    renderDraft();

    await userEvent.click(
      region(slot).getByRole("button", { name: "Entregar turno" }),
    );

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
    expect(mocks.deliver).toHaveBeenCalledTimes(1);
    expect(
      region("rail").getByRole("button", { name: "Entregando…" }),
    ).toBeDisabled();
    expect(
      region("bar").getByRole("button", { name: "Entregando…" }),
    ).toBeDisabled();
  });

  it("um clique em cada região, em seguida, entrega uma vez só", async () => {
    renderDraft();

    fireEvent.click(region("rail").getByRole("button", { name: "Entregar turno" }));
    fireEvent.click(region("bar").getByRole("button", { name: /Entregar turno|Entregando…/ }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(mocks.deliver).toHaveBeenCalledTimes(1);
  });

  it("falha na entrega: a mensagem aparece no rail e acima da barra (no celular só a barra está visível) e o botão volta", async () => {
    mocks.deliver.mockResolvedValue(
      fail(
        "ALREADY_DELIVERED",
        "Esta passagem já foi entregue por Bruno Teste às 14:05.",
      ),
    );
    renderDraft();

    await userEvent.click(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    );

    const message = "Esta passagem já foi entregue por Bruno Teste às 14:05.";
    expect(await region("rail").findByText(message)).toBeInTheDocument();
    expect(await region("bar").findByRole("alert")).toHaveTextContent(message);
    expect(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    ).toBeEnabled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("erro de salvamento: a barra mostra 'Não salvo · Tentar de novo' e o botão reenvia", async () => {
    mocks.save.mockResolvedValueOnce(fail("INTERNAL", "Sem rede."));
    renderDraft();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(
      await region("bar").findByRole("button", {
        name: "Não salvo · Tentar de novo",
      }),
    );

    expect(await region("bar").findByText("Salvo às 10:00")).toBeInTheDocument();
    expect(region("rail").getByText("Salvo às 10:00")).toBeInTheDocument();
    expect(mocks.save).toHaveBeenCalledTimes(2);
  });

  it("entregar com falha de salvamento mostra o aviso nas duas regiões e não entrega", async () => {
    mocks.save.mockResolvedValue(fail("INTERNAL", "Sem rede."));
    renderDraft();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    );

    expect(
      await region("rail").findByText(UNSAVED_DELIVER_MESSAGE),
    ).toBeInTheDocument();
    expect(await region("bar").findByRole("alert")).toHaveTextContent(
      UNSAVED_DELIVER_MESSAGE,
    );
    expect(mocks.deliver).not.toHaveBeenCalled();
  });
});

describe("HandoverForm: observação aberta (PD-E6)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
  });

  it("entregar confirma a observação aberta (clique sem blur) e salva antes de entregar", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async (input: { field: string }) => {
      order.push(`save:${input.field}`);
      return savedOk();
    });
    mocks.deliver.mockImplementation(async () => {
      order.push("deliver");
      return ok({ id: "h1", deliveredAt: new Date() });
    });
    renderDraft();
    await openNote("box 4");

    // fireEvent não move o foco: o campo segue aberto e sem blur, como no toque no botão da barra.
    fireEvent.click(region("rail").getByRole("button", { name: "Entregar turno" }));

    await waitFor(() => expect(order).toEqual(["save:note", "deliver"]));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", itemId: REDE_ID, value: "box 4" }),
    );
  });

  it("o texto confirmado é o com trim, e a barra faz o mesmo", async () => {
    renderDraft();
    await openNote("  box 4  ");

    fireEvent.click(region("bar").getByRole("button", { name: "Entregar turno" }));

    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", value: "box 4" }),
    );
  });

  it("observação aberta e vazia não grava nada ao entregar", async () => {
    renderDraft();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );

    fireEvent.click(region("rail").getByRole("button", { name: "Entregar turno" }));

    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("'Ver resumo' confirma a observação aberta, espera o salvamento e só então navega", async () => {
    let finish: (value: ReturnType<typeof savedOk>) => void = () => {};
    mocks.save.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    renderEdit();
    await openNote("box 4");

    fireEvent.click(region("rail").getByRole("button", { name: "Ver resumo" }));

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({ field: "note", value: "box 4" }),
      ),
    );
    expect(mocks.push).not.toHaveBeenCalled();
    finish(savedOk());
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
  });

  it("trocar a data confirma a observação aberta antes de navegar", async () => {
    renderDraft(SECTOR_ID);
    await openNote("box 4");

    fireEvent.change(screen.getByLabelText("Data"), {
      target: { value: "2026-11-19" },
    });
    fireEvent.blur(screen.getByLabelText("Data"));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${MANHA}&data=2026-11-19&setor=${SECTOR_ID}`,
      ),
    );
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", value: "box 4" }),
    );
  });
});

describe("HandoverForm: tipos (PT-20)", () => {
  it("o rascunho exige sectorColor e a edição não o recebe", () => {
    type Draft = Extract<HandoverFormProps, { state: { mode: "draft" } }>;
    type Edit = Extract<HandoverFormProps, { state: { mode: "edit" } }>;
    expectTypeOf<Draft["sectorColor"]>().toEqualTypeOf<SectorColor>();
    expectTypeOf<Edit["sectorColor"]>().toEqualTypeOf<undefined>();
  });
});
```

Agora as mudanças em `src/components/passagens/HandoverForm.test.tsx` (ferramenta Edit, uma por vez; as strings abaixo são as do arquivo de hoje, e os `old_string` de uma linha só não dependem das mudanças das Tasks 11 e 12):

1. Imports. `old_string`:
```tsx
import type { FormMode } from "@/features/handovers/types";
import { spDate } from "../../../test/clock";
import { HandoverForm } from "./HandoverForm";
```
`new_string`:
```tsx
import { spDate } from "../../../test/clock";
import { region } from "../../../test/handoverRegions";
import { HandoverForm, type HandoverFormProps } from "./HandoverForm";
```
2. O `STATE` é o do rascunho. `old_string`: `const STATE: HandoverFormState & { mode: FormMode } = {` · `new_string`: `const STATE: HandoverFormState & { mode: "draft" } = {`
3. A assinatura do `renderForm`. `old_string`: `  state: HandoverFormState & { mode: FormMode } = STATE,` · `new_string`: `  state: HandoverFormProps["state"] = STATE,`
4. O corpo do `renderForm` (o tipo das props separa rascunho de edição). `old_string`:
```tsx
  render(
    <TooltipProvider>
      <HandoverForm
        state={state}
        shifts={SHIFTS}
        today="2026-11-20"
        minDate="2026-10-20"
        sectorParam={props.sectorParam ?? null}
        canManageCatalog={false}
        requestsSection={props.requestsSection}
      />
    </TooltipProvider>,
  );
```
`new_string`:
```tsx
  const common = {
    shifts: SHIFTS,
    today: "2026-11-20",
    minDate: "2026-10-20",
    sectorParam: props.sectorParam ?? null,
    canManageCatalog: false,
    requestsSection: props.requestsSection,
  };
  render(
    <TooltipProvider>
      {state.mode === "draft" ? (
        <HandoverForm {...common} state={state} sectorColor="lilac" />
      ) : (
        <HandoverForm {...common} state={state} />
      )}
    </TooltipProvider>,
  );
```
5. O botão de entregar do teste das ações (e todos os outros que usam `deliverButton()`) passa a ser o do rail. `old_string`:
```tsx
const deliverButton = () =>
  screen.getByRole("button", { name: /Entregar turno|Entregando…/ });
```
`new_string`:
```tsx
const deliverButton = () =>
  region("rail").getByRole("button", { name: /Entregar turno|Entregando…/ });
```
6. O teste do rail. `old_string`:
```tsx
describe("HandoverForm — rail do handoff", () => {
  it("mostra o checklist 'Antes de entregar' ao lado do formulário", () => {
    renderForm();
    expect(screen.getByText("Antes de entregar")).toBeInTheDocument();
    expect(screen.getByText("Próximo turno")).toBeInTheDocument();
    const rail = screen.getByRole("complementary");
    expect(rail).toHaveClass("@min-[1080px]/main:w-[340px]");
  });
});
```
`new_string`:
```tsx
describe("HandoverForm — rail do handoff", () => {
  it("mostra o checklist 'Antes de entregar' no rail do RailLayout (a coluna e o sticky são do layout)", () => {
    renderForm();
    const rail = screen.getByRole("complementary");
    expect(rail).toHaveAttribute("data-slot", "rail");
    expect(region("rail").getByText("Antes de entregar")).toBeInTheDocument();
    expect(region("rail").getByText("Próximo turno")).toBeInTheDocument();
  });
});
```
7. A pílula de 56. `old_string`: `    expect(screen.getByRole("button", { name: "Entregar turno" })).toHaveClass(` · `new_string`: `    expect(region("rail").getByRole("button", { name: "Entregar turno" })).toHaveClass(`
8. `old_string`: `    expect(screen.getByText("Nada salvo ainda.")).toBeInTheDocument();` · `new_string`: `    expect(region("rail").getByText("Nada salvo ainda.")).toBeInTheDocument();`
9. `replace_all` de `    expect(await screen.findByText("Salvo às 10:00")).toBeInTheDocument();` (2 ocorrências) por `    expect(await region("rail").findByText("Salvo às 10:00")).toBeInTheDocument();`
10. `old_string`: `    expect(screen.getByRole("button", { name: "Entregando…" })).toBeDisabled();` · `new_string`: `    expect(region("rail").getByRole("button", { name: "Entregando…" })).toBeDisabled();`
11. `old_string`: `      await screen.findByRole("button", { name: "Entregando…" }),` · `new_string`: `      await region("rail").findByRole("button", { name: "Entregando…" }),`
12. `old_string`: `      await screen.findByText(UNSAVED_DELIVER_MESSAGE),` · `new_string`: `      await region("rail").findByText(UNSAVED_DELIVER_MESSAGE),`
13. `old_string`: `    expect(screen.getByText("Não salvo.")).toBeInTheDocument();` · `new_string`: `    expect(region("rail").getByText("Não salvo.")).toBeInTheDocument();`
14. A segunda entrega. `old_string`:
```tsx
      await screen.findByText(
        "Esta passagem já foi entregue por Bia Teste às 14:05.",
      ),
```
`new_string`:
```tsx
      await region("rail").findByText(
        "Esta passagem já foi entregue por Bia Teste às 14:05.",
      ),
```
15. `replace_all` de `screen.getByRole("button", { name: "Ver resumo" })` (4 ocorrências no `describe` "passagem entregue" mais a do teste "'Ver resumo' (passagem entregue) com a observação aberta grava antes de abrir o resumo", que a Task 11 acrescentou no fim do arquivo: 5 no total; o `replace_all` pega todas) por `region("rail").getByRole("button", { name: "Ver resumo" })`
16. `old_string`: `    expect(await screen.findByText(UNSAVED_SUMMARY_MESSAGE)).toBeVisible();` · `new_string`: `    expect(await region("rail").findByText(UNSAVED_SUMMARY_MESSAGE)).toBeVisible();`

Em `src/components/passagens/NewHandover.test.tsx`:
- Depois da linha `} from "../../../test/fixtures";` acrescentar `import { region } from "../../../test/handoverRegions";` (Edit: `old_string` = a linha do `from`, `new_string` = ela mais a nova).
- `old_string`:
```tsx
    expect(
      screen.getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
```
`new_string`:
```tsx
    expect(
      region("rail").getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
```

Em `src/components/passagens/HandoverDetail.edit.test.tsx`:
- Depois de `} from "../../../test/fixtures";` acrescentar `import { region } from "../../../test/handoverRegions";`.
- `old_string`: `        screen.getByRole("button", { name: "Ver resumo" }),` · `new_string`: `        region("rail").getByRole("button", { name: "Ver resumo" }),`

- [ ] **Step 10: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/HandoverForm.regions.test.tsx src/components/passagens/HandoverForm.test.tsx`
Expected: FAIL. O `HandoverForm` de hoje não tem o `data-slot="rail"` (`a região "rail" não está no DOM`) nem o `HandoverFormProps` (`Module "./HandoverForm" has no exported member 'HandoverFormProps'` no `check-types`; em runtime o `region(...)` lança).

- [ ] **Step 11: Implementar o `HandoverForm`**

Trocar `src/components/passagens/HandoverForm.tsx` inteiro por este arquivo. O bloco "observação" (`commitNote`, `handleNoteConfirm`, `handleNoteDelete`) é a fiação da Task 11 (`valuesRef`, `mountedRef`, `hasTypedNote`), reproduzida igual aqui para o arquivo ficar completo; o que é novo desta tarefa é o `flushAll`/`confirmOpenNotes`, o `RailLayout` e as regiões.

```tsx
"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";

import {
  deliverHandoverAction,
  saveHandoverFieldAction,
} from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { RailLayout } from "@/components/app-shell/RailLayout";
import { Button } from "@/components/ui/button";
import { showUndoToast } from "@/components/ui/toast-undo";
import type { HandoverFormState } from "@/features/handovers/formState";
import { handoverProgress } from "@/features/handovers/handoverProgress";
import {
  applyChange,
  initialValues,
} from "@/features/handovers/handoverValues";
import {
  UNSAVED_DELIVER_MESSAGE,
  UNSAVED_SUMMARY_MESSAGE,
} from "@/features/handovers/messages";
import type { FieldChange, ShiftChoice } from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";
import type { SectorColor } from "@/features/sectors/colors";

import { HandoverActionCard } from "./HandoverActionCard";
import { HandoverChecklist } from "./HandoverChecklist";
import { HandoverFields } from "./HandoverFields";
import { HandoverHeader } from "./HandoverHeader";
import { HandoverStickyBar } from "./HandoverStickyBar";
import { useHandoverAutosave } from "./useHandoverAutosave";
import { useNoteDrafts } from "./useNoteDrafts";

type HandoverFormCommon = {
  shifts: readonly ShiftChoice[];
  today: string;
  minDate: string;
  sectorParam: string | null;
  canManageCatalog: boolean;
  // Seção "Solicitações abertas" (só no rascunho): vai para o slot do HandoverFields.
  requestsSection?: ReactNode;
};

// O rascunho tem o cartão do setor e por isso exige a cor (sem padrão silencioso: PT-20); a edição da
// entregue (`/passagens/[id]?editar=1`) não tem cartão do setor e não a recebe.
export type HandoverFormProps =
  | (HandoverFormCommon & {
      state: HandoverFormState & { mode: "draft" };
      sectorColor: SectorColor;
    })
  | (HandoverFormCommon & {
      state: HandoverFormState & { mode: "edit" };
      sectorColor?: undefined;
    });

// Formulário da passagem com salvamento automático por campo. O chamador põe
// `key={`${shiftId}:${operationalDate}`}` para remontar ao trocar turno/data.
// Rail (a partir de 1080 de área útil) e barra fixa (abaixo) existem no DOM nas duas larguras; o CSS do
// `RailLayout` esconde um deles. Os dois botões chamam o MESMO `deliver()` / `openSummary()`.
export function HandoverForm({
  state,
  shifts,
  sectorColor,
  today,
  minDate,
  sectorParam,
  canManageCatalog,
  requestsSection,
}: HandoverFormProps) {
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const [values, setValues] = useState(() => initialValues(state));
  const [delivering, setDelivering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const noteDrafts = useNoteDrafts();
  // Só texto digitado conta para o aviso de saída: o editor recém-aberto e vazio não perde nada (Task 11).
  const hasTypedNote = Object.values(noteDrafts.drafts).some(
    (text) => text.trim() !== "",
  );
  const autosave = useHandoverAutosave({
    ref: state.ref,
    save: saveHandoverFieldAction,
    initial: state.saved,
    hasLocalDraft: hasTypedNote,
  });
  const drafting = state.mode === "draft";

  // Os valores mais novos, lidos no mesmo evento em que mudam (confirmar uma observação decide se o
  // texto mudou olhando aqui, não o render anterior). Igual à Task 11.
  const valuesRef = useRef(values);
  // O "Desfazer" do toast sobrevive à navegação: depois de sair da tela ele não regrava nada.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function apply(change: FieldChange) {
    valuesRef.current = applyChange(valuesRef.current, change);
    setValues(valuesRef.current);
  }

  function handleChange(change: FieldChange) {
    apply(change);
    autosave.change(change);
  }

  function handleCommit(change: FieldChange) {
    apply(change);
    autosave.commit(change);
  }

  // Observação (Task 11, PD-E6): confirmar grava só se o texto mudou; excluir grava "" e oferece o
  // "Desfazer", que regrava o texto anterior.
  function commitNote(itemId: string, text: string) {
    if ((valuesRef.current.notes[itemId] ?? "") === text) return;
    handleCommit({ field: "note", itemId, value: text });
  }

  function handleNoteConfirm(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text === undefined) return;
    commitNote(itemId, text);
  }

  function handleNoteDelete(itemId: string) {
    const previous = valuesRef.current.notes[itemId] ?? "";
    if (previous === "") return;
    handleCommit({ field: "note", itemId, value: "" });
    showUndoToast({
      message: "Observação excluída.",
      onUndo: () => {
        if (!mountedRef.current) return;
        handleCommit({ field: "note", itemId, value: previous });
      },
    });
  }

  // Task 13 reaproveita a `confirmOpenNotes` da Task 11: nenhum caminho (entregar, ver o resumo, trocar
  // turno ou data) deixa texto aberto para trás. Confirma as observações abertas (com trim).
  function confirmOpenNotes() {
    for (const { itemId, value } of noteDrafts.confirmAll()) {
      commitNote(itemId, value);
    }
  }

  async function flushAll(): Promise<boolean> {
    confirmOpenNotes();
    return autosave.flush();
  }

  // Devolve a mensagem de falha, ou null quando entregou (e já navegou).
  async function submit(): Promise<string | null> {
    // Nada pendente fica para trás: entrega só depois de salvar tudo.
    if (!(await flushAll())) return UNSAVED_DELIVER_MESSAGE;
    const result = await run(() => deliverHandoverAction(state.ref), {
      showError: false,
      success: "Turno entregue.",
    });
    if (!result.ok) return result.message;
    router.push(handoverHref(result.id));
    return null;
  }

  // No modo de edição o resumo só abre depois que o salvamento terminou: uma
  // navegação passa na frente de uma action pendente e mostraria o valor velho.
  async function openSummary() {
    const handoverId = state.handoverId;
    if (delivering || !handoverId) return;
    setError(null);
    setDelivering(true);
    if (!(await flushAll())) {
      setError(UNSAVED_SUMMARY_MESSAGE);
      setDelivering(false);
      return;
    }
    router.push(handoverHref(handoverId));
  }

  async function deliver() {
    if (delivering || pending || switching) return;
    setError(null);
    setDelivering(true);
    const failure = await submit();
    // Com sucesso o botão fica travado até a navegação: sem segunda entrega.
    if (failure !== null) {
      setError(failure);
      setDelivering(false);
    }
  }

  const rows = handoverProgress(
    { controls: state.controls, stock: state.stock },
    values,
  );
  const busy = delivering || pending || switching;

  // O mesmo botão nas duas regiões: no rail é a pílula de 56 (ou 52) de largura inteira; na barra, a de
  // 48 com o texto de 15px.
  function actionButton(placement: "rail" | "bar"): ReactNode {
    const inBar = placement === "bar";
    if (drafting) {
      return (
        <Button
          type="button"
          size={inBar ? "pill" : "pill-lg"}
          className={
            inBar
              ? "shrink-0 gap-2 px-5 text-[15px] disabled:opacity-60"
              : "w-full text-[17px] disabled:opacity-60"
          }
          disabled={busy}
          onClick={deliver}
        >
          {delivering || pending ? "Entregando…" : "Entregar turno"}
          <ArrowRight aria-hidden="true" className={inBar ? "size-4" : undefined} />
        </Button>
      );
    }
    if (!state.handoverId) return null;
    return (
      <Button
        type="button"
        size={inBar ? "pill" : "pill-md"}
        className={inBar ? "shrink-0 px-5 text-[15px]" : "w-full"}
        disabled={delivering}
        onClick={openSummary}
      >
        Ver resumo
      </Button>
    );
  }

  return (
    <RailLayout
      railBelow="hide"
      rail={
        <>
          {drafting && <HandoverChecklist rows={rows} />}
          <HandoverActionCard
            status={autosave.status}
            lastSaved={autosave.lastSaved}
            onRetry={autosave.retry}
            error={error}
            hint={
              drafting
                ? "Você ainda pode corrigir até alguém confirmar o recebimento."
                : undefined
            }
          >
            {actionButton("rail")}
          </HandoverActionCard>
        </>
      }
      bar={
        <HandoverStickyBar
          status={autosave.status}
          lastSaved={autosave.lastSaved}
          onRetry={autosave.retry}
          error={error}
        >
          {actionButton("bar")}
        </HandoverStickyBar>
      }
    >
      {drafting && sectorColor && (
        <HandoverHeader
          sectorId={state.ref.sectorId}
          sectorName={state.sectorName}
          sectorColor={sectorColor}
          shifts={shifts}
          shiftId={state.ref.shiftId}
          operationalDate={state.ref.operationalDate}
          today={today}
          minDate={minDate}
          sectorParam={sectorParam}
          beforeNavigate={flushAll}
          onPendingChange={setSwitching}
        />
      )}

      <HandoverFields
        controls={state.controls}
        stock={state.stock}
        values={values}
        onChange={handleChange}
        onCommit={handleCommit}
        disabled={switching}
        canManageCatalog={canManageCatalog}
        itemsHref={`/admin/itens?setor=${state.ref.sectorId}`}
        afterItems={requestsSection}
        noteDrafts={noteDrafts}
        onNoteConfirm={handleNoteConfirm}
        onNoteDelete={handleNoteDelete}
      />
    </RailLayout>
  );
}
```

- [ ] **Step 12: Ajustar o `NewHandover` ao tipo do rascunho**

Em `src/components/passagens/NewHandover.tsx` (Edit): `old_string`:
```tsx
  if (state.mode === null) notFound();
```
`new_string`:
```tsx
  // Aqui só chega rascunho: a entregue e a confirmada foram para o resumo logo acima, e o tipo do
  // `HandoverForm` separa o rascunho (com `sectorColor`) da edição.
  if (state.mode !== "draft") notFound();
```
O `state={{ ...state, mode: state.mode }}` e o `sectorColor={sector.color}` que já existem passam a casar com o ramo do rascunho. Nenhum caminho alcançável muda: `mode` ser `edit` ou `correction` exige `status` entregue ou confirmada, e esses redirecionam antes.

- [ ] **Step 13: Rodar e ver passar (os arquivos tocados)**

Run: `bunx vitest run src/components/passagens/HandoverForm.regions.test.tsx src/components/passagens/HandoverForm.test.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx src/components/passagens/AutosaveIndicator.test.tsx src/components/passagens/HandoverChecklist.test.tsx src/components/passagens/HandoverActionCard.test.tsx src/components/passagens/HandoverStickyBar.test.tsx`
Expected: PASS em todos. (`HandoverDetail.edit.test.tsx` e `NewHandover*.test.tsx` usam o PGlite: levam alguns segundos.)

- [ ] **Step 14: Tipos e lint**

Run: `bunx biome check --write src/components/passagens test/handoverRegions.ts` (ordena os imports e quebra as linhas longas dos testes) e depois `bun run check-types` e `bun run lint`
Expected: sem erro. Se o `check-types` acusar `Property 'sectorColor' is missing` em outro chamador do `HandoverForm`, é o `HandoverDetail.tsx`: ele só renderiza a edição (`state.mode === "edit"`), então não passa `sectorColor` e compila; nenhum outro arquivo chama o formulário (`grep -rn "<HandoverForm" src`).

- [ ] **Step 15: Registrar no `ui-registry.md`**

Entradas novas, antes de `### NewHandover` (Edit em `.context/ui-registry.md`; o texto vai com acento, então a ferramenta Edit, não o shell). `old_string`:
```
### NewHandover
- **Status:** ✅ pronto (2026-11-21)
```
`new_string`:
```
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
- **Como funciona:** raio 28, padding 24, gap 14. `AutosaveIndicator` completo, o erro do envio (`FieldError`, `role="alert"`), os botões recebidos como `children` e a ajuda de 13px (`hint`, opcional). No rascunho leva "Entregar turno" (`pill-lg`, largura inteira) e a ajuda; na edição, "Ver resumo" (`pill-md`), sem ajuda. Server-safe (sem estado).
- **Usa:** `AutosaveIndicator`, `FieldError`, tokens `card`, `muted-foreground`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 13).

### HandoverStickyBar
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/HandoverStickyBar.tsx`
- **Propósito:** a pílula da barra fixa, abaixo de 1080 de área útil: "Entregar turno" sempre à mão.
- **Como funciona:** pílula `--menu` (`rounded-full`, padding `8px 8px 8px 18px`, `--shadow-bar`, gap 12): à esquerda o `AutosaveIndicator variant="compact"` (uma linha com ellipsis; no erro vira o botão "Não salvo · Tentar de novo"), à direita os botões. `status` nulo = sem autosave (só os botões, à direita). O `sticky`, o `bottom`, o `z-index` e o esconder a partir de 1080 são do `RailLayout` (região `data-slot="bar"`). `error` opcional: alerta acima da pílula, porque no celular o rail (onde fica o erro do envio) está escondido. Sem animação de entrada (existe desde a carga; PD-E3).
- **Usa:** `AutosaveIndicator`, `lucide-react`, tokens `menu`, `shadow-bar`, `foreground`, `destructive`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 13).

### NewHandover
- **Status:** ✅ pronto (2026-11-21)
```

Históricos (as frases vão num arquivo gravado com Write, por causa dos acentos, e o `registry.mjs` as lê). Gravar `.git/sdd/visual-passagem-de-turno/reg-13a.txt` com: `2026-12-01 — Passagem de turno refeita (Task 13): variante `compact` (13.5px, uma linha com ellipsis; o erro vira o botão "Não salvo · Tentar de novo"; a mensagem real fica `sr-only`) e o "Tentar de novo" do `full` passa a `Button danger-soft` de 40px (44 no celular), fora do `<output>`; no erro a região inteira fica em `--destructive`.` e `.git/sdd/visual-passagem-de-turno/reg-13b.txt` com: `2026-12-01 — Passagem de turno refeita (Task 13): usa o `RailLayout` (rail com `HandoverChecklist` + `HandoverActionCard`; barra com `HandoverStickyBar`); no modo `edit` o rail é só o cartão com "Ver resumo" e sem checklist. O mesmo `deliver()` e o mesmo `openSummary()` nos dois botões; `flushAll()` (confirma as observações abertas e faz o `flush`) vale também para o `beforeNavigate` do cabeçalho. O tipo das props separa o rascunho (`sectorColor` obrigatório, sem padrão) da edição (sem `sectorColor`). Os testes escopam por região (`region("rail")` / `region("bar")`, `test/handoverRegions.ts`).` Depois:
Run: `node scripts/visual/registry.mjs AutosaveIndicator historico "$(cat .git/sdd/visual-passagem-de-turno/reg-13a.txt)"` e `node scripts/visual/registry.mjs HandoverForm historico "$(cat .git/sdd/visual-passagem-de-turno/reg-13b.txt)"`
Expected: `ok: AutosaveIndicator (historico)` e `ok: HandoverForm (historico)`. Conferir com `git diff .context/ui-registry.md` que os acentos não saíram quebrados (se saíram, desfazer com `git checkout .context/ui-registry.md`, refazer a inserção das três entradas e usar a ferramenta Edit para os dois históricos).
Run: `bunx vitest run test/uiRegistryDoc.test.ts`
Expected: PASS (os três nomes novos estão no catálogo).

- [ ] **Step 16: Commit**

Gravar a mensagem com Write em `.git/sdd/visual-passagem-de-turno/msg-task-13.txt`:

```
feat(passagens): rail e barra por modo no formulário da passagem

O HandoverForm passa a usar o RailLayout. No rascunho o rail leva o
checklist "Antes de entregar" e o cartão de ação ("Entregar turno"); na
edição, só o cartão com "Ver resumo". Abaixo de 1080px a barra fixa repete
o botão com o status curto do autosave.

Os dois botões chamam o mesmo deliver()/openSummary(), que antes confirmam as
observações abertas (PD-E6); o beforeNavigate do cabeçalho também. O
AutosaveIndicator ganha a variante compact e o "Tentar de novo" vira
danger-soft. O sectorColor deixa de ter padrão: o tipo o exige no rascunho.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/AutosaveIndicator.tsx src/components/passagens/AutosaveIndicator.test.tsx src/components/passagens/HandoverChecklist.tsx src/components/passagens/HandoverChecklist.test.tsx src/components/passagens/HandoverActionCard.tsx src/components/passagens/HandoverActionCard.test.tsx src/components/passagens/HandoverStickyBar.tsx src/components/passagens/HandoverStickyBar.test.tsx src/components/passagens/HandoverForm.tsx src/components/passagens/HandoverForm.test.tsx src/components/passagens/HandoverForm.regions.test.tsx src/components/passagens/NewHandover.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx test/handoverRegions.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-13.txt`
Expected: o `pre-commit` (`check-names`) e o `commit-msg` passam; um achado é texto a trocar, nunca hook a contornar.

Registrar para o controlador (passe de pixel): `AutosaveIndicator`, `HandoverForm`, o `Button danger-soft` no "Tentar de novo" e o `DashedTile` redondo do checklist rodam de novo nos pares de Preenchendo.

> **Nota da montagem:** a fiação da observação reproduz a da Task 11, inclusive o `dismissUndoToast` na desmontagem (nota da Task 11).

---

### Task 14: Preenchendo composto: seletor `fit`, solicitações em cartão, vazios, esqueleto

**Spec:** §6.2 (Seletor de setor, Solicitações abertas, Vazios), §6.6, PD-E13 · **Redator:** R6 · **Depende de:** T6, T9, T10, T13

**Files:**
- Modify: `src/components/passagens/NewHandover.tsx` (`layout="fit"`, vazios por `EmptyCard`, o gatilho da solicitação)
- Modify: `src/components/solicitacoes/OpenRequestsNowSection.tsx` (o cartão da spec §6.2)
- Modify: `src/components/solicitacoes/NewRequestDialog.tsx` (`triggerClassName?`; `triggerVariant` aceita `ghost`)
- Modify: `src/app/(app)/passagens/nova/page.tsx` (esqueleto na grade do `RailLayout`)
- Create: `src/app/(app)/passagens/nova/page.test.tsx`
- Test (mudam): `src/components/passagens/NewHandover.test.tsx`, `src/components/passagens/NewHandover.requests.test.tsx`, `src/components/solicitacoes/OpenRequestsNowSection.test.tsx`, `src/components/solicitacoes/NewRequestDialog.test.tsx`
- Docs: `.context/ui-registry.md` (4 `Histórico`)

**Interfaces:**
- Consumes (já existentes):
  - `EmptyCard` com `tone?: "card" | "sector"`, `color?: SectorColor` (obrigatório com `sector`, por tipo), `avatarSize` 64 | 84 (T6); `EMPTY_CARD_ACTION_CLASS` (existe hoje)
  - `avatarUrl("vazio-turnos")` e `avatarUrl("vazio-lilac")`; `AVATAR_ART_SEEDS` com `"vazio-turnos"` (T9)
  - `RailLayout` (T8); `region()` de `test/handoverRegions.ts` (T13)
  - `HandoverHeader` com o campo do turno e da data lado a lado (T10) e `HandoverForm` (T13)
  - `SectorPicker layout="fit"` (já existe)
- Produces:
  - `NewRequestDialog({ sectors, initialSectorId, choices, originRef, triggerVariant?: "default" | "outline" | "ghost"; triggerClassName?: string })`
  - `OpenRequestsNowSection` com a mesma API de hoje (`data`, `allHref`, `newRequest`), agora um cartão

**Testes existentes que mudam** (`grep -rl "NewRequestDialog\|OpenRequestsNowSection\|NewHandover" src e2e`):
- `NewHandover.requests.test.tsx:289`: o espião do diálogo confere `triggerVariant: "outline"`; passa a conferir `"ghost"` e o `triggerClassName` com `bg-accent`.
- `NewHandover.test.tsx`: os testes de "sem turnos", "setor inativo" e "nenhum setor ativo" continuam (os textos e os links são os mesmos); entram os do seletor `fit` e os dos cartões novos.
- `OpenRequestsNowSection.test.tsx` e `NewRequestDialog.test.tsx`: continuam verdes; entram os do cartão e do `triggerClassName`.
- `e2e/`: nenhum E2E depende do texto do `EmptyState` antigo desses vazios (`grep -rn "Nenhum turno neste setor\|Seu setor está inativo\|Nenhum setor ativo" e2e` volta vazio).

- [ ] **Step 1: Escrever o teste que falha do `NewRequestDialog`**

Em `src/components/solicitacoes/NewRequestDialog.test.tsx` (Edit):

`old_string`: `function setup(triggerVariant?: "default" | "outline") {` · `new_string`:
```tsx
function setup(
  triggerVariant?: "default" | "outline" | "ghost",
  triggerClassName?: string,
) {
```
`old_string`: `        triggerVariant={triggerVariant}` · `new_string`:
```tsx
        triggerVariant={triggerVariant}
        triggerClassName={triggerClassName}
```
E, no fim do arquivo, `old_string`:
```tsx
    expect(trigger().className).toContain("border-input");
    expect(trigger().className).toContain("bg-background");
  });
});
```
`new_string`:
```tsx
    expect(trigger().className).toContain("border-input");
    expect(trigger().className).toContain("bg-background");
  });

  it("triggerClassName entra no gatilho e vence as classes do tamanho (a pílula de 44 sobre o cartão)", () => {
    setup("ghost", "h-11 border-0 bg-accent font-heading font-bold");

    expect(trigger()).toHaveClass(
      "h-11",
      "border-0",
      "bg-accent",
      "font-heading",
      "font-bold",
    );
    // O twMerge tirou o que o tamanho padrão tinha para as mesmas propriedades.
    expect(trigger()).not.toHaveClass("h-9", "font-medium");
  });

  it("sem triggerClassName o gatilho não ganha fundo nem altura próprios", () => {
    setup("ghost");

    expect(trigger()).not.toHaveClass("bg-accent");
    expect(trigger()).toHaveClass("h-9");
  });

  it("o gatilho com triggerClassName continua abrindo o diálogo", async () => {
    setup("ghost", "h-11 bg-accent");

    await userEvent.click(trigger());

    expect(dialog()).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/NewRequestDialog.test.tsx`
Expected: FAIL em "triggerClassName entra no gatilho..." com `expect(element).toHaveClass("h-11", "border-0", "bg-accent", ...)` (a prop ainda não existe).

- [ ] **Step 3: Implementar o `NewRequestDialog`**

Em `src/components/solicitacoes/NewRequestDialog.tsx` (Edit):

`old_string`:
```tsx
  originRef,
  triggerVariant = "default",
}: {
  sectors: readonly SectorChoice[] | null;
  initialSectorId: string;
  choices: RequestFormChoices;
  originRef: HandoverRef | null;
  triggerVariant?: "default" | "outline";
}) {
```
`new_string`:
```tsx
  originRef,
  triggerVariant = "default",
  triggerClassName,
}: {
  sectors: readonly SectorChoice[] | null;
  initialSectorId: string;
  choices: RequestFormChoices;
  originRef: HandoverRef | null;
  // `ghost` é a base sem fundo sobre a qual o chamador desenha o gatilho (a pílula de 44 em `bg-accent`
  // do cartão "Solicitações abertas" da passagem).
  triggerVariant?: "default" | "outline" | "ghost";
  triggerClassName?: string;
}) {
```
`old_string`: `      <DialogTrigger render={<Button type="button" variant={triggerVariant} />}>` · `new_string`:
```tsx
      <DialogTrigger
        render={
          <Button
            type="button"
            variant={triggerVariant}
            className={triggerClassName}
          />
        }
      >
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/solicitacoes/NewRequestDialog.test.tsx`
Expected: PASS (os 5 de antes e os 3 novos).

- [ ] **Step 5: Escrever o teste que falha do `OpenRequestsNowSection`**

Em `src/components/solicitacoes/OpenRequestsNowSection.test.tsx`, no fim (Edit; `old_string` são as últimas linhas do arquivo):
```tsx
    expect(
      screen.queryByRole("button", { name: "Nova solicitação" }),
    ).not.toBeInTheDocument();
  });
});
```
`new_string`:
```tsx
    expect(
      screen.queryByRole("button", { name: "Nova solicitação" }),
    ).not.toBeInTheDocument();
  });

  it("é um cartão (região nomeada pelo título) com o botão de nova antes do link de todas", () => {
    renderSection({
      newRequest: <button type="button">Nova solicitação</button>,
    });

    const card = screen.getByRole("region", { name: "Solicitações abertas" });
    expect(card).toHaveClass("rounded-[32px]", "bg-card");
    const button = within(card).getByRole("button", {
      name: "Nova solicitação",
    });
    const link = within(card).getByRole("link", {
      name: "Ver todas as solicitações",
    });
    expect(
      button.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("o título é Satoshi 700 de 20px e a descrição, 14px em --muted-foreground", () => {
    renderSection();

    expect(
      screen.getByRole("heading", { level: 2, name: "Solicitações abertas" }),
    ).toHaveClass("font-heading", "text-[20px]", "font-bold");
    expect(
      screen.getByText(
        "Do setor, agora. As paradas há mais tempo aparecem primeiro.",
      ),
    ).toHaveClass("text-[14px]", "text-muted-foreground");
  });

  it("'Ver todas as solicitações' é texto de 44px em --muted-foreground, sem fundo, e ganha a tinta no hover", () => {
    renderSection();

    const link = screen.getByRole("link", { name: "Ver todas as solicitações" });
    expect(link).toHaveClass(
      "h-11",
      "border-0",
      "font-heading",
      "text-[15px]",
      "font-bold",
      "text-muted-foreground",
      "hover:text-foreground",
      "hover:bg-transparent",
      "dark:hover:bg-transparent",
    );
  });

  it("o 'Mostrando N de M.' continua dentro do cartão, em números tabulares", () => {
    const rows = Array.from({ length: 20 }, () => openRequest());
    renderSection({ data: data({ rows, total: 21 }) });

    const card = screen.getByRole("region", { name: "Solicitações abertas" });
    expect(within(card).getByText("Mostrando 20 de 21.")).toHaveClass(
      "tabular-nums",
    );
  });

  it("sem abertas o cartão mostra o vazio e o pé, sem lista", () => {
    renderSection({
      data: data({ rows: [], total: 0 }),
      newRequest: <button type="button">Nova solicitação</button>,
    });

    const card = screen.getByRole("region", { name: "Solicitações abertas" });
    expect(within(card).getByText("Nenhuma solicitação aberta.")).toHaveClass(
      "text-muted-foreground",
    );
    expect(within(card).queryByRole("list")).not.toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Nova solicitação" }),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/OpenRequestsNowSection.test.tsx`
Expected: FAIL em "é um cartão..." com `expect(element).toHaveClass("rounded-[32px]", "bg-card")` (a seção de hoje é só `flex flex-col gap-3`).

- [ ] **Step 7: Implementar o cartão**

Trocar `src/components/solicitacoes/OpenRequestsNowSection.tsx` inteiro por:

```tsx
import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { OpenRequestsNow } from "@/features/requests/types";

import { OpenRequestItem } from "./OpenRequestItem";

// "Ver todas as solicitações": texto de 44px em --muted-foreground que ganha a tinta no hover (o
// protótipo muda só a cor, sem fundo). O `dark:hover:bg-transparent` repete o `dark:` do `ghost`, que
// senão vence o `hover:bg-transparent` no tema escuro.
const ALL_LINK_CLASS = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "border-0 px-4 font-heading text-[15px] leading-[normal] font-bold text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent",
);

// Seção "Solicitações abertas" do formulário do rascunho, em cartão (raio 32, padding `28 32`, 22 no
// celular, gap 14): as abertas de agora (até 20, as mais antigas no status primeiro) e o atalho para
// criar uma nova ligada a esta passagem. Server-safe: `newRequest` é o botão de cliente.
export function OpenRequestsNowSection({
  data,
  allHref,
  newRequest,
}: {
  data: OpenRequestsNow;
  allHref: string;
  newRequest: ReactNode | null;
}) {
  return (
    <section
      aria-labelledby="open-requests-now-heading"
      className="flex flex-col gap-3.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="open-requests-now-heading"
          className="font-heading text-[20px] leading-[normal] font-bold"
        >
          Solicitações abertas
        </h2>
        <p className="text-[14px] leading-[normal] text-muted-foreground">
          Do setor, agora. As paradas há mais tempo aparecem primeiro.
        </p>
      </div>
      {data.rows.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma solicitação aberta.</p>
      ) : (
        <ul className="flex flex-col">
          {data.rows.map((request) => (
            <OpenRequestItem key={request.id} request={request} />
          ))}
        </ul>
      )}
      {data.total > data.rows.length && (
        <p className="text-sm text-muted-foreground tabular-nums">
          Mostrando {data.rows.length} de {data.total}.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        {newRequest}
        <Link href={allHref} className={ALL_LINK_CLASS}>
          Ver todas as solicitações
        </Link>
      </div>
    </section>
  );
}
```

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/components/solicitacoes/OpenRequestsNowSection.test.tsx`
Expected: PASS (8 de antes e 5 novos).

- [ ] **Step 9: Escrever os testes que falham do `NewHandover`**

Em `src/components/passagens/NewHandover.requests.test.tsx` (Edit): `old_string`: `      triggerVariant: "outline",` · `new_string`:
```tsx
      triggerVariant: "ghost",
      triggerClassName: expect.stringContaining("bg-accent"),
```

Em `src/components/passagens/NewHandover.test.tsx`: no topo, o `import { SECTOR_COLOR_BG } from "@/features/sectors/colors";` entra junto dos outros imports de `@/` (Edit: `old_string` `import { handover } from "@/db/schema/handovers";` · `new_string` as duas linhas: ela e `import { SECTOR_COLOR_BG } from "@/features/sectors/colors";`). No fim do arquivo (Edit, `old_string` as últimas linhas):
```tsx
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
  });
});
```
`new_string`:
```tsx
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
  });

  it("admin: o seletor de setor é o `fit` de Passagens, sem a opção 'Todos'", async () => {
    const { uld } = await setup();
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderPage({ setor: uld.id });

    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "data-layout",
      "fit",
    );
    expect(
      screen.queryByRole("radio", { name: "Todos os setores" }),
    ).not.toBeInTheDocument();
  });

  it("sem turnos (admin): cartão na cor do setor com a arte dos turnos, o texto do papel e o link; o hero e o seletor ficam, o formulário não", async () => {
    const vazio = await insertSector(db, "Vazio", { color: "peach" });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderPage({ setor: vazio.id });

    const art = document.querySelector(
      'img[src="/api/avatar/v1/vazio-turnos"]',
    );
    expect(art).not.toBeNull();
    expect(art?.closest(`.${SECTOR_COLOR_BG.peach}`)).not.toBeNull();
    expect(
      screen.getByRole("heading", { level: 2, name: "Nenhum turno neste setor." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Cadastre os turnos do setor para começar a passagem."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para Turnos" })).toHaveAttribute(
      "href",
      `/admin/turnos?setor=${vazio.id}`,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Passagem de turno" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="rail"]')).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Entregar turno" }),
    ).not.toBeInTheDocument();
  });

  it("sem turnos (operador): o mesmo cartão, sem o link (só o admin cadastra turnos)", async () => {
    const uld = await insertSector(db, "ULD");
    const ana = await insertUser(db, { role: "operator", sectorId: uld.id });
    asOperator(ana.id, uld.id);

    await renderPage();

    expect(
      document.querySelector('img[src="/api/avatar/v1/vazio-turnos"]'),
    ).not.toBeNull();
    expect(
      screen.queryByRole("link", { name: "Ir para Turnos" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("radiogroup", { name: "Setor" }),
    ).not.toBeInTheDocument();
  });

  it("setor inativo: cartão comum com a arte do vazio, sem seletor, sem link e sem formulário", async () => {
    const parado = await insertSector(db, "Parado", { active: false });
    const ana = await insertUser(db, { role: "operator", sectorId: parado.id });
    asOperator(ana.id, parado.id);

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 2, name: "Seu setor está inativo." }),
    ).toBeInTheDocument();
    expect(
      document.querySelector('img[src="/api/avatar/v1/vazio-lilac"]'),
    ).not.toBeNull();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="rail"]')).toBeNull();
  });

  it("nenhum setor ativo (admin): cartão comum com a arte do vazio e o link para Setores", async () => {
    await insertSector(db, "Parado", { active: false });
    mocks.requireUser.mockResolvedValue(authzOf({ role: "admin" }));

    await renderPage();

    expect(
      screen.getByRole("heading", { level: 2, name: "Nenhum setor ativo." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Cadastre ou reative um setor para usar a passagem de turno.",
      ),
    ).toBeInTheDocument();
    expect(
      document.querySelector('img[src="/api/avatar/v1/vazio-lilac"]'),
    ).not.toBeNull();
    expect(document.querySelector(".border-dashed")).toBeNull();
  });
});
```

- [ ] **Step 10: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx`
Expected: FAIL. Os novos caem em `expect(element).toHaveAttribute("data-layout", "fit")` (recebido `"equal"`) e `expect(received).not.toBeNull()` para a arte `vazio-turnos`; o do espião do diálogo cai em `triggerVariant: "ghost"` (recebido `"outline"`).

- [ ] **Step 11: Implementar o `NewHandover`**

Em `src/components/passagens/NewHandover.tsx` (Edits, na ordem):

1. Imports. `old_string`:
```tsx
import { notFound, redirect } from "next/navigation";
import { EmptyState } from "@/components/admin/EmptyState";
import { PageHero } from "@/components/app-shell/PageHero";
import { NewRequestDialog } from "@/components/solicitacoes/NewRequestDialog";
```
`new_string`:
```tsx
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  EMPTY_CARD_ACTION_CLASS,
  EMPTY_CARD_ACTION_ON_PASTEL_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { NewRequestDialog } from "@/components/solicitacoes/NewRequestDialog";
```
e `old_string`: `import { db } from "@/db";` · `new_string`:
```tsx
import { db } from "@/db";
```
e `old_string`: `import { requireUser } from "@/lib/auth/session";` · `new_string`:
```tsx
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";
```
2. Constantes, logo depois do `type NewHandoverProps`. `old_string`:
```tsx
type NewHandoverProps = {
  searchParams: Promise<SearchParams>;
};
```
`new_string`:
```tsx
type NewHandoverProps = {
  searchParams: Promise<SearchParams>;
};

// "+ Nova solicitação" do cartão "Solicitações abertas": pílula de 44px em `--accent` (o `ghost` é a base
// sem fundo). `h-11` e `font-bold` vencem o tamanho padrão (twMerge); o hover repete o `dark:` do `ghost`.
const NEW_REQUEST_TRIGGER_CLASS =
  "h-11 gap-2 border-0 bg-accent pr-[18px] pl-3.5 font-heading text-[15px] leading-[normal] font-bold text-foreground hover:bg-accent hover:brightness-95 dark:hover:bg-accent dark:hover:brightness-110";
```
3. Os dois vazios do começo. `old_string`:
```tsx
        <PageTitle />
        <EmptyState
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
        />
```
`new_string`:
```tsx
        <PageTitle />
        <EmptyCard
          tone="card"
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
          avatarSrc={avatarUrl("vazio-lilac")}
        />
```
`old_string`:
```tsx
        <PageTitle />
        <EmptyState
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar a passagem de turno."
          action={{ label: "Ir para Setores", href: "/admin/setores" }}
        />
```
`new_string`:
```tsx
        <PageTitle />
        <EmptyCard
          tone="card"
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar a passagem de turno."
          avatarSrc={avatarUrl("vazio-lilac")}
          action={
            <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
              Ir para Setores
            </Link>
          }
        />
```
4. O seletor `fit`. `old_string`:
```tsx
        selectedId={screen.sectorParam}
        path="/passagens/nova"
      />
```
`new_string`:
```tsx
        selectedId={screen.sectorParam}
        path="/passagens/nova"
        layout="fit"
      />
```
5. Sem turnos. `old_string`:
```tsx
        <EmptyState
          title="Nenhum turno neste setor."
          description={
            isAdmin
              ? "Cadastre os turnos do setor para começar a passagem."
              : "Peça a um administrador para cadastrar os turnos do setor."
          }
          action={
            isAdmin
              ? {
                  label: "Ir para Turnos",
                  href: `/admin/turnos?setor=${sector.id}`,
                }
              : undefined
          }
        />
```
`new_string`:
```tsx
        <EmptyCard
          tone="sector"
          color={sector.color}
          title="Nenhum turno neste setor."
          description={
            isAdmin
              ? "Cadastre os turnos do setor para começar a passagem."
              : "Peça a um administrador para cadastrar os turnos do setor."
          }
          avatarSrc={avatarUrl("vazio-turnos")}
          avatarSize={84}
          action={
            isAdmin ? (
              <Link
                href={`/admin/turnos?setor=${sector.id}`}
                className={EMPTY_CARD_ACTION_ON_PASTEL_CLASS}
              >
                Ir para Turnos
              </Link>
            ) : undefined
          }
        />
```
6. O gatilho da solicitação. `old_string`: `            triggerVariant="outline"` · `new_string`:
```tsx
            triggerVariant="ghost"
            triggerClassName={NEW_REQUEST_TRIGGER_CLASS}
```

- [ ] **Step 12: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx`
Expected: PASS (os de antes, inclusive "setor sem turnos: operador vê o pedido ao administrador", "admin: setor sem turnos tem link para Turnos" e "admin sem setor ativo", mais os 5 novos).

- [ ] **Step 13: Escrever o teste que falha do esqueleto**

Criar `src/app/(app)/passagens/nova/page.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NewHandoverPage from "./page";

// O conteúdo real é async (sessão e banco); aqui nunca resolve, então o Suspense mantém o esqueleto.
vi.mock("@/components/passagens/NewHandover", () => ({
  NewHandover: () => {
    throw new Promise(() => {});
  },
}));

function renderPage() {
  return render(<NewHandoverPage searchParams={Promise.resolve({})} />);
}

const marks = (root: ParentNode, name: string) =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`));

describe("/passagens/nova (esqueleto)", () => {
  it("a raiz é a coluna da tela (gap 24, como o NewHandover) e o hero tem o pt-6 da tela real", () => {
    const { container } = renderPage();

    expect(container.firstElementChild).toHaveClass("flex", "flex-col", "gap-6");
    expect(container.querySelector("section")).toHaveClass(
      "gap-3.5",
      "pt-6",
      "max-md:pt-3",
    );
  });

  it("o título tem a altura do h1 nos três cortes (68, 57 e 42) e a descrição, a do subtítulo (26)", () => {
    const { container } = renderPage();

    expect(marks(container, "skeleton-title")[0]).toHaveClass(
      "h-[68px]",
      "md:@max-[899px]/main:h-[57px]",
      "max-md:h-[42px]",
    );
    expect(marks(container, "skeleton-description")[0]).toHaveClass("h-[26px]");
  });

  it("não desenha o seletor de setor (o fallback não sabe o papel)", () => {
    const { container } = renderPage();

    expect(marks(container, "skeleton-picker")).toHaveLength(0);
  });

  it("usa a grade do RailLayout: o cartão do setor e dois cartões na coluna principal, dois cartões no rail", () => {
    const { container } = renderPage();

    const main = container.querySelector('[data-slot="main"]');
    expect(main).not.toBeNull();
    const sector = marks(main as HTMLElement, "skeleton-sector-card");
    expect(sector).toHaveLength(1);
    expect(sector[0]).toHaveClass("h-[198px]", "max-md:h-[252px]", "rounded-[32px]");
    const cards = marks(main as HTMLElement, "skeleton-card");
    expect(cards).toHaveLength(2);
    for (const card of cards) expect(card).toHaveClass("rounded-[32px]");

    const rail = container.querySelector('[data-slot="rail"]');
    expect(rail).not.toBeNull();
    const railCards = marks(rail as HTMLElement, "skeleton-rail-card");
    expect(railCards.map((card) => card.className)).toEqual([
      expect.stringContaining("h-[269px]"),
      expect.stringContaining("h-[188px]"),
    ]);
    for (const card of railCards) expect(card).toHaveClass("rounded-[28px]");
  });

  it("o cartão do setor vem antes dos outros na coluna principal", () => {
    const { container } = renderPage();

    const [sector] = marks(container, "skeleton-sector-card");
    const [firstCard] = marks(container, "skeleton-card");
    expect(
      (sector as HTMLElement).compareDocumentPosition(firstCard as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("não tem barra fixa (o esqueleto não sabe se há o que entregar)", () => {
    const { container } = renderPage();

    expect(container.querySelector('[data-slot="bar"]')).toBeNull();
  });
});
```

- [ ] **Step 14: Rodar e ver falhar**

Run: `bunx vitest run "src/app/(app)/passagens/nova/page.test.tsx"`
Expected: FAIL em "usa a grade do RailLayout..." com `expect(received).not.toBeNull()` (não há `[data-slot="main"]`), e em "o título tem a altura do h1..." (`h-[72px] w-80` de hoje).

- [ ] **Step 15: Implementar o esqueleto**

Trocar `src/app/(app)/passagens/nova/page.tsx` inteiro por:

```tsx
import type { Metadata } from "next";
import { Suspense } from "react";

import { RailLayout } from "@/components/app-shell/RailLayout";
import { NewHandover } from "@/components/passagens/NewHandover";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Nova passagem" };

export default function NewHandoverPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewHandover searchParams={props.searchParams} />
    </Suspense>
  );
}

// A mesma grade da tela real (NewHandover): coluna com gap de 24, hero com o pt-6 e, no `RailLayout`, o
// cartão do setor e dois cartões na coluna principal e os dois cartões do rail (as alturas são as
// medidas no protótipo a 1440: 198, 382, 359, 269 e 188; 252 no celular, com o turno e a data
// empilhados). Sem o seletor de setor (PF-E6: o fallback do Suspense não sabe o papel) e sem a barra
// fixa: a página não pula quando o conteúdo chega. A altura do título segue o h1 (72, 60 com área útil
// abaixo de 900 e 44 no celular, vezes 0,95).
function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3.5 pt-6 max-md:pt-3">
        <Skeleton
          data-slot="skeleton-title"
          className="h-[68px] w-80 max-w-full rounded-2xl md:@max-[899px]/main:h-[57px] max-md:h-[42px]"
        />
        <Skeleton
          data-slot="skeleton-description"
          className="h-[26px] w-full max-w-lg"
        />
      </section>
      <RailLayout
        rail={
          <>
            <Skeleton
              data-slot="skeleton-rail-card"
              className="h-[269px] rounded-[28px]"
            />
            <Skeleton
              data-slot="skeleton-rail-card"
              className="h-[188px] rounded-[28px]"
            />
          </>
        }
      >
        <Skeleton
          data-slot="skeleton-sector-card"
          className="h-[198px] rounded-[32px] max-md:h-[252px]"
        />
        <Skeleton
          data-slot="skeleton-card"
          className="h-[382px] rounded-[32px]"
        />
        <Skeleton
          data-slot="skeleton-card"
          className="h-[359px] rounded-[32px]"
        />
      </RailLayout>
    </div>
  );
}
```

- [ ] **Step 16: Rodar e ver passar**

Run: `bunx vitest run "src/app/(app)/passagens/nova/page.test.tsx"`
Expected: PASS (6 testes). Conferir também o guarda de autenticação das páginas, que lê o import do componente: `bunx vitest run src/app/appPagesAuth.test.ts` · Expected: PASS (a página continua importando `NewHandover`, que chama `requireUser`).

- [ ] **Step 17: Tipos e lint**

Run: `bunx biome check --write src/components/passagens/NewHandover.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx src/components/solicitacoes "src/app/(app)/passagens/nova"` e depois `bun run check-types` e `bun run lint`
Expected: sem erro. O `check-types` confirma que `EmptyCard tone="sector"` exige o `color` (sem ele, o tipo da Task 6 recusa) e que `triggerVariant="ghost"` entra na união.

- [ ] **Step 18: Registrar no `ui-registry.md`**

Gravar com Write as frases (acento) e aplicar com o `registry.mjs`:
- `.git/sdd/visual-passagem-de-turno/reg-14a.txt` (para `OpenRequestsNowSection`): `2026-12-01 — Passagem de turno refeita (Task 14): a seção vira o cartão da spec §6.2 (raio 32, `bg-card`, padding `28 32` e 22 no celular, gap 14); título Satoshi 700 20 e descrição de 14px em `muted-foreground`; o pé com o `newRequest` e o link "Ver todas as solicitações" de 44px em `muted-foreground` (sem fundo, a tinta no hover). As linhas (`OpenRequestItem`), o vazio e o "Mostrando N de M." não mudam.`
- `.git/sdd/visual-passagem-de-turno/reg-14b.txt` (para `NewRequestDialog`): `2026-12-01 — Passagem de turno refeita (Task 14): `triggerVariant` aceita `ghost` e a prop `triggerClassName` entra no gatilho (twMerge: vence o tamanho padrão). A passagem desenha a pílula de 44px em `bg-accent` por aí, sem variante nova no `Button`.`
- `.git/sdd/visual-passagem-de-turno/reg-14c.txt` (para `NewHandover`): `2026-12-01 — Passagem de turno refeita (Task 14): `SectorPicker layout="fit"` (PD-E13); os vazios saem do `EmptyState` e viram `EmptyCard`: sem turnos em `tone="sector"` na cor do setor com a arte `vazio-turnos` (84px, "Ir para Turnos" só para o admin, botão `on-pastel`), setor inativo e nenhum setor ativo em `tone="card"` com a arte `vazio-lilac`; o gatilho da solicitação é o `ghost` com `triggerClassName` (pílula de 44 em `bg-accent`). Só chega rascunho ao formulário (`state.mode !== "draft"` é 404), que casa com o tipo de `HandoverForm`.`
- O esqueleto da rota não é componente e não tem entrada no catálogo.

Run: `node scripts/visual/registry.mjs OpenRequestsNowSection historico "$(cat .git/sdd/visual-passagem-de-turno/reg-14a.txt)"`, `node scripts/visual/registry.mjs NewRequestDialog historico "$(cat .git/sdd/visual-passagem-de-turno/reg-14b.txt)"`, `node scripts/visual/registry.mjs NewHandover historico "$(cat .git/sdd/visual-passagem-de-turno/reg-14c.txt)"`
Expected: `ok: <Componente> (historico)` nas três; `git diff .context/ui-registry.md` sem acento quebrado (se quebrou, `git checkout .context/ui-registry.md` e usar a ferramenta Edit). Atualizar também, com `troca`, a descrição de `triggerVariant` da entrada do `NewRequestDialog`: gravar `reg-14e.txt` (de) e `reg-14f.txt` (para) com `` `triggerVariant` `default` ou `outline`, o da passagem `` e `` `triggerVariant` `default`, `outline` ou `ghost` (a passagem usa `ghost` com `triggerClassName`) `` e rodar `node scripts/visual/registry.mjs NewRequestDialog troca "$(cat .git/sdd/visual-passagem-de-turno/reg-14e.txt)" "$(cat .git/sdd/visual-passagem-de-turno/reg-14f.txt)"`.
Expected: `ok: NewRequestDialog (troca)`.

- [ ] **Step 19: Commit**

Gravar com Write em `.git/sdd/visual-passagem-de-turno/msg-task-14.txt`:

```
feat(passagens): Preenchendo com seletor fit, solicitações em cartão e vazios

O seletor de setor do admin em /passagens/nova passa a layout="fit", o de
Passagens (PD-E13). A seção "Solicitações abertas" vira o cartão da spec,
com a pílula "Nova solicitação" de 44px em --accent (NewRequestDialog ganha
triggerClassName e a base ghost) e o link "Ver todas" em texto. Os vazios
(sem turnos, setor inativo, nenhum setor ativo) saem do EmptyState e viram
EmptyCard; o de sem turnos fica na cor do setor. O esqueleto de
/passagens/nova desenha a mesma grade do RailLayout.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/NewHandover.tsx src/components/passagens/NewHandover.test.tsx src/components/passagens/NewHandover.requests.test.tsx src/components/solicitacoes/OpenRequestsNowSection.tsx src/components/solicitacoes/OpenRequestsNowSection.test.tsx src/components/solicitacoes/NewRequestDialog.tsx src/components/solicitacoes/NewRequestDialog.test.tsx "src/app/(app)/passagens/nova/page.tsx" "src/app/(app)/passagens/nova/page.test.tsx" .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-14.txt`
Expected: o `pre-commit` (`check-names`) e o `commit-msg` passam.

Registrar para o controlador (passe de pixel, "Mexeu em peça já verificada no pixel"): `EmptyCard` (usado em `tone="card"` e `tone="sector"` aqui) e o `ui/select` não foram tocados por esta tarefa; os pares de Preenchendo (`preenchendo-admin`, `preenchendo-erro`, `preenchendo-cheio`, `sem-turnos-admin`, `sem-turnos-colega`) rodam de novo.

---

### C2: E2E completo com build, na metade do plano (controlador)

**Depende de:** Task 14

- [ ] Igual ao C1. Atenção a `e2e/passagem.spec.ts` (a observação em três estados, a barra e o rail no mesmo DOM), ao
      `e2e/hydration.spec.ts` (o `RailLayout` e o `ToastOffsetMarker`: nenhum erro #418 e nada de ids `_r_` onde deveria
      haver `_R_`) e ao `e2e/touch-targets.spec.ts` (o contador com área de 44).

---

### Task 15: Resumo, parte 1 (cartão do setor, aviso, seções, acordeão, grade, esqueleto)

**Spec:** §6.3, §6.6, PD-E9 · **Redator:** R7 · **Depende de:** T2, T5, T6, T8, T9

**Files:**
- Create: `src/components/passagens/HandoverSummaryCard.tsx`
- Create: `src/components/passagens/ZeroedItems.tsx`
- Create: `src/components/passagens/HandoverDetailSkeleton.tsx`
- Modify: `src/components/passagens/HandoverStatusBlock.tsx` (o tom `unconfirmed`)
- Modify: `src/components/passagens/ReadOnlySectorNotice.tsx` (cartão em vez de `Alert`)
- Modify: `src/components/solicitacoes/OpenRequestsAtDeliverySection.tsx` (cartão)
- Modify: `src/components/passagens/SummaryItemList.tsx` (cabeçalho e valor na medida do protótipo)
- Modify: `src/components/passagens/HandoverDetail.tsx` (só o resumo: grade do `RailLayout`, cartão do setor, seções em cartão, acordeão; o rail de hoje vai para o `rail` sem mudar)
- Modify: `src/app/(app)/passagens/[id]/page.tsx` (esqueleto na grade)
- Modify: `.context/ui-registry.md` (no mesmo commit)
- Test: `src/components/passagens/HandoverStatusBlock.test.tsx`, `src/app/themeContrast.test.ts`,
  `src/components/passagens/ReadOnlySectorNotice.test.tsx`, `src/components/passagens/HandoverSummaryCard.test.tsx` (novo),
  `src/components/solicitacoes/OpenRequestsAtDeliverySection.test.tsx`, `src/components/passagens/SummaryItemList.test.tsx`,
  `src/components/passagens/ZeroedItems.test.tsx` (novo), `src/components/passagens/HandoverDetailSkeleton.test.tsx` (novo),
  `src/components/passagens/HandoverDetail.test.tsx`

**Testes existentes que mudam** (conferidos com `grep -rl <nome> src test e2e`):
- `SummaryItemList.test.tsx`: o teste "a seção é um card de 32px…" confere `gap-1.5`; passa a `gap-3` (a classe é o contrato; o
  título agora tem altura de linha `normal` e 12px até a lista, como o protótipo). Mudança mostrada no Step 17.
- `ReadOnlySectorNotice.test.tsx`: as duas asserções de hoje continuam valendo (papel `alert`, textos, ícone decorativo, sem cor
  crua); ganha asserções do cartão. O `RequestDetail.test.tsx` (usa o aviso) não muda: procura só pelo texto.
- `HandoverDetail.test.tsx`: nenhum teste de hoje quebra (os textos, a ordem dos títulos e as classes do cartão amarelo e do
  rail são os mesmos); ganha os testes novos dentro do `describe("HandoverDetail")`, que tem o `beforeEach` que zera o banco.
- E2E (`e2e/passagem.spec.ts`): nada quebra nesta tarefa ("Aguardando recebimento" continua uma vez só: o bloco de status
  substitui o selo). O conflito de "Aguardando recebimento" aparece na Task 16 (a linha do tempo ganha "Aguardando recebimento.").

**Interfaces:**
- Consumes: `HandoverStatusBlock`, `STATUS_TONE`, `HandoverStatusTone` (T2); `Badge variant="on-pastel" size="xl"` (T5); `RailLayout`
  (`{ children, rail?, bar?, railBelow?: "hide" | "stack", className? }`, T8); `HandoverSummary` com `sectorColor`,
  `shiftStartsAt`, `shiftEndsAt`, `deliveredById`, `confirmedById` (T9); `HandoverSectorCard` (já existe:
  `{ color, sectorName, eyebrow?, badges?, children?, className? }`); `chevronMotion`, `usePrefersReducedMotion` (já existem).
- Produces: `HandoverSummaryCard(props: { summary: HandoverSummary })` (servidor); `ZeroedItems(props: { count: number; items: readonly { itemId: string; name: string }[] })`
  (`"use client"`, `<details>` com chevron do Motion); `HandoverDetailSkeleton()` (servidor); `STATUS_TONE.unconfirmed`;
  `ReadOnlySectorNotice()` sem props (igual à API de hoje).

#### 15.1 O tom `unconfirmed` do bloco de status (PD-E9)

- [ ] **Step 1: Escrever os testes que falham**

Acrescente ao fim de `src/components/passagens/HandoverStatusBlock.test.tsx` (se o import do topo ainda não trouxer
`HandoverStatusBlock` e `STATUS_TONE`, some os dois ao import que a Task 2 deixou; `render` e `screen` já estão importados):

```tsx
describe("HandoverStatusBlock — não confirmada (PD-E9)", () => {
  it("usa o fundo e a tinta fixos do aviso e o TriangleAlert, com o texto", () => {
    const { container } = render(
      <HandoverStatusBlock tone="unconfirmed">Não confirmada</HandoverStatusBlock>,
    );

    const block = screen.getByText("Não confirmada");
    expect(block.tagName).toBe("P");
    expect(block).toHaveClass(
      "bg-on-pastel-warning-soft",
      "text-on-pastel-warning",
    );
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("o tom não usa o --warning do tema (ele muda no escuro; o aviso é fixo nos cinco pastéis)", () => {
    expect(STATUS_TONE.unconfirmed.className).not.toMatch(
      /(?:^|\s)(?:bg|text)-warning(?:-foreground)?(?:\s|$)/,
    );
  });

  it("os três tons existem, cada um com classe e ícone", () => {
    expect(Object.keys(STATUS_TONE).sort()).toEqual([
      "confirmed",
      "pending",
      "unconfirmed",
    ]);
    for (const tone of Object.values(STATUS_TONE)) {
      expect(tone.className).not.toBe("");
      expect(tone.Icon).toBeTruthy();
    }
  });
});
```

Em `src/app/themeContrast.test.ts`, no `describe("blocos de status do cartão de turno: o guarda mede o que o componente
desenha")`, troque o teste do "Confirmada" por ele mais o do "Não confirmada" (`SECTOR_TOKENS` e `OVERLAY_CASES` são
constantes do próprio arquivo, definidas antes deste bloco):

old_string:

```ts
  it("o 'Confirmada' usa os tokens on-pastel-success-soft e on-pastel-success (os de OVERLAY_CASES)", () => {
    expect(STATUS_TONE.confirmed.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    ]);
  });
```

new_string:

```ts
  it("o 'Confirmada' usa os tokens on-pastel-success-soft e on-pastel-success (os de OVERLAY_CASES)", () => {
    expect(STATUS_TONE.confirmed.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    ]);
  });

  it("o 'Não confirmada' usa on-pastel-warning-soft e on-pastel-warning, e o guarda mede esse par nos cinco setores", () => {
    expect(STATUS_TONE.unconfirmed.className.split(/\s+/).sort()).toEqual([
      "bg-on-pastel-warning-soft",
      "text-on-pastel-warning",
    ]);
    for (const base of SECTOR_TOKENS) {
      expect(
        OVERLAY_CASES,
        `falta medir on-pastel-warning sobre o bloco em ${base}`,
      ).toContainEqual(["on-pastel-warning", "on-pastel-warning-soft", base]);
    }
  });
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverStatusBlock.test.tsx src/app/themeContrast.test.ts`
  · Expected: FAIL com "Cannot read properties of undefined (reading 'className')" (o `STATUS_TONE.unconfirmed` não existe).

- [ ] **Step 3: Implementar**

Em `src/components/passagens/HandoverStatusBlock.tsx` (criado na Task 2): some `TriangleAlert` ao import do `lucide-react` e a chave
nova ao fim do objeto `STATUS_TONE` (depois de `confirmed`; o resto do arquivo não muda):

```tsx
import { CircleCheck, Clock, TriangleAlert } from "lucide-react";
```

```tsx
  // "Não confirmada" (PD-E9): o aviso fixo, igual nos dois temas. `--warning` muda com o tema e
  // não foi medido sobre os pastéis; estes dois tokens foram (themeContrast.test.ts, cinco setores).
  unconfirmed: {
    className: "bg-on-pastel-warning-soft text-on-pastel-warning",
    Icon: TriangleAlert,
  },
```

Confira que o guarda mede o par: `grep -n "on-pastel-warning" src/app/themeContrast.test.ts`. A Task 5 deve ter posto as cinco linhas
`["on-pastel-warning", "on-pastel-warning-soft", base]` em `OVERLAY_CASES`. Se o grep não mostrar essas linhas em `OVERLAY_CASES`,
acrescente-as ao fim do array (depois do bloco "Confirmada"):

old_string:

```ts
  ...SECTOR_TOKENS.map((base): [string, string, string] => [
    "on-pastel-success",
    "on-pastel-success-soft",
    base,
  ]),
];
```

new_string:

```ts
  ...SECTOR_TOKENS.map((base): [string, string, string] => [
    "on-pastel-success",
    "on-pastel-success-soft",
    base,
  ]),
  // Bloco "Não confirmada" do resumo (PD-E9), sobre a cor de cada setor.
  ...SECTOR_TOKENS.map((base): [string, string, string] => [
    "on-pastel-warning",
    "on-pastel-warning-soft",
    base,
  ]),
];
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverStatusBlock.test.tsx src/app/themeContrast.test.ts src/components/passagens/MyShiftCard.test.tsx`
  · Expected: PASS (o `MyShiftCard` continua com `pending` e `confirmed`, nada nele mudou).

#### 15.2 `ReadOnlySectorNotice` em cartão

- [ ] **Step 5: Escrever o teste que falha**

Substitua `src/components/passagens/ReadOnlySectorNotice.test.tsx` inteiro (as duas asserções de hoje ficam; entram as do cartão):

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ReadOnlySectorNotice } from "./ReadOnlySectorNotice";

describe("ReadOnlySectorNotice", () => {
  it("avisa que o setor está inativo e o que fazer, com ícone e texto", () => {
    const { container } = render(<ReadOnlySectorNotice />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Setor inativo: só leitura.");
    expect(alert).toHaveTextContent("Peça a um administrador para reativá-lo.");
    // O ícone é decorativo: o texto já diz tudo.
    const icon = container.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("usa só tokens de cor, sem cor crua", () => {
    const { container } = render(<ReadOnlySectorNotice />);

    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("é um cartão de raio 24, com contorno de 1px, e o cadeado fica num tile de 36", () => {
    const { container } = render(<ReadOnlySectorNotice />);

    expect(screen.getByRole("alert")).toHaveClass(
      "rounded-[24px]",
      "bg-card",
      "shadow-[inset_0_0_0_1px_var(--border)]",
    );
    const tile = container.querySelector("svg")?.parentElement;
    expect(tile).toHaveClass("size-9", "rounded-[12px]", "bg-accent");
  });

  it("o título é Satoshi 700 16 e a descrição, 14px em muted-foreground", () => {
    render(<ReadOnlySectorNotice />);

    expect(screen.getByText("Setor inativo: só leitura.")).toHaveClass(
      "font-heading",
      "text-base",
      "font-bold",
    );
    expect(
      screen.getByText("Peça a um administrador para reativá-lo."),
    ).toHaveClass("text-sm", "text-muted-foreground");
  });

  it("só informa: não oferece botão nem link", () => {
    render(<ReadOnlySectorNotice />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/ReadOnlySectorNotice.test.tsx`
  · Expected: FAIL no teste do cartão ("expected element to have class: rounded-[24px], bg-card, shadow-[inset_0_0_0_1px_var(--border)]").

- [ ] **Step 7: Implementar**

Substitua `src/components/passagens/ReadOnlySectorNotice.tsx` inteiro:

```tsx
import { Lock } from "lucide-react";

// Setor inativo é só leitura: quem abre o resumo (ou o detalhe da solicitação) de um
// setor desativado lê tudo, mas nenhuma ação de escrita é oferecida. Cartão do handoff #3
// (raio 24, contorno de 1px em `--border`, tile de 36 em `--accent` com o cadeado). Sem
// props: quem usa decide quando mostrar. A Solicitação reaproveita este mesmo aviso.
export function ReadOnlySectorNotice() {
  return (
    <div
      role="alert"
      className="flex items-start gap-3.5 rounded-[24px] bg-card px-5 py-[18px] shadow-[inset_0_0_0_1px_var(--border)]"
    >
      <span className="grid size-9 flex-none place-items-center rounded-[12px] bg-accent">
        <Lock aria-hidden="true" strokeWidth={2.2} className="size-4" />
      </span>
      <div className="flex min-w-0 flex-col gap-[3px]">
        <p className="font-heading text-base leading-[normal] font-bold">
          Setor inativo: só leitura.
        </p>
        <p className="text-sm leading-[normal] text-muted-foreground">
          Peça a um administrador para reativá-lo.
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/ReadOnlySectorNotice.test.tsx src/components/solicitacoes/RequestDetail.test.tsx`
  · Expected: PASS (a Solicitação só procura o texto do aviso).

#### 15.3 `HandoverSummaryCard`

- [ ] **Step 9: Escrever o teste que falha**

Crie `src/components/passagens/HandoverSummaryCard.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HandoverSummary } from "@/features/handovers/summary";
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import { spDate } from "../../../test/clock";
import { HandoverSummaryCard } from "./HandoverSummaryCard";

function summary(overrides: Partial<HandoverSummary> = {}): HandoverSummary {
  return {
    id: "h-1",
    ref: {
      sectorId: "s-1",
      shiftId: "t-1",
      operationalDate: "2026-11-26",
    },
    status: "delivered",
    situation: "awaiting",
    corrected: false,
    sectorName: "ULD",
    sectorColor: "lilac",
    sectorActive: true,
    shiftName: "Turno 2",
    shiftStartsAt: "14:00",
    shiftEndsAt: "22:00",
    nextShiftText: "",
    occurrencesText: "",
    highlighted: { controls: [], stock: [] },
    zeroed: { count: 0, items: [] },
    deliveredByName: "Bruno Teste",
    deliveredById: "u-bruno",
    deliveredAt: spDate("2026-11-26", "21:52"),
    confirmedByName: null,
    confirmedById: null,
    confirmedAt: null,
    confirmationNote: null,
    corrections: [],
    capabilities: {
      canView: true,
      canEditDirectly: false,
      canDeliver: false,
      canConfirm: true,
      canCorrectWithReason: false,
    },
    ...overrides,
  };
}

function card(container: HTMLElement): HTMLElement {
  const found = container.querySelector<HTMLElement>('[data-slot="card"]');
  if (!found) throw new Error("sem cartão");
  return found;
}

describe("HandoverSummaryCard", () => {
  it("mostra o setor, o turno, o horário grande do turno e a data", () => {
    render(<HandoverSummaryCard summary={summary()} />);

    expect(screen.getByText("Setor")).toBeInTheDocument();
    expect(screen.getByText("ULD")).toBeInTheDocument();
    expect(screen.getByText("Turno 2")).toHaveClass(
      "font-heading",
      "text-xl",
      "font-bold",
    );
    const time = screen.getByText("14:00–22:00");
    expect(time).toHaveClass(
      "font-heading",
      "text-[56px]",
      "font-black",
      "tabular-nums",
      "max-md:text-[44px]",
    );
    expect(screen.getByText("26/11/2026")).toHaveClass(
      "font-mono",
      "text-sm",
      "text-on-pastel-muted",
    );
  });

  it.each(
    SECTOR_COLORS,
  )("o cartão usa a cor do setor (%s), nunca outra", (color) => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ sectorColor: color })} />,
    );

    expect(card(container)).toHaveClass(SECTOR_COLOR_BG[color]);
  });

  it("Aguardando: bloco pendente com o rótulo da situação", () => {
    render(<HandoverSummaryCard summary={summary()} />);

    expect(screen.getByText("Aguardando recebimento")).toHaveClass(
      "bg-on-pastel/10",
      "text-on-pastel",
    );
  });

  it("Confirmada com nome: 'Confirmada por {nome}' no bloco verde", () => {
    render(
      <HandoverSummaryCard
        summary={summary({
          status: "confirmed",
          situation: "confirmed",
          confirmedByName: "Carla Teste",
          confirmedById: "u-carla",
          confirmedAt: spDate("2026-11-26", "22:06"),
        })}
      />,
    );

    expect(screen.getByText("Confirmada por Carla Teste")).toHaveClass(
      "bg-on-pastel-success-soft",
      "text-on-pastel-success",
    );
  });

  it("Confirmada sem nome (pessoa removida): só 'Confirmada'", () => {
    render(
      <HandoverSummaryCard
        summary={summary({
          status: "confirmed",
          situation: "confirmed",
          confirmedByName: null,
        })}
      />,
    );

    expect(screen.getByText("Confirmada")).toBeInTheDocument();
  });

  it("Não confirmada: bloco de aviso com os tokens fixos e ícone decorativo", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ situation: "unconfirmed" })} />,
    );

    const block = screen.getByText("Não confirmada");
    expect(block).toHaveClass(
      "bg-on-pastel-warning-soft",
      "text-on-pastel-warning",
    );
    expect(block.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(card(container)).toContainElement(block);
  });

  it("sem situação (nunca no resumo, mas o tipo permite): não escreve o bloco de status", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ situation: null })} />,
    );

    expect(container.querySelector("p")).toBeNull();
  });

  it("com correções: o selo Corrigida fica dentro do cartão, com ícone decorativo", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ corrected: true })} />,
    );

    const badge = screen.getByText("Corrigida");
    expect(card(container)).toContainElement(badge);
    expect(badge.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("sem correções: nenhum selo", () => {
    render(<HandoverSummaryCard summary={summary({ corrected: false })} />);

    expect(screen.queryByText("Corrigida")).not.toBeInTheDocument();
  });

  it("limites: turno que atravessa a meia-noite, nome de turno longo e setor longo não estouram nem somem", () => {
    const longShift = "Turno da madrugada com um nome bem comprido para testar";
    const { container } = render(
      <HandoverSummaryCard
        summary={summary({
          sectorName: "Operações aeroportuárias de carga especial",
          shiftName: longShift,
          shiftStartsAt: "22:00",
          shiftEndsAt: "06:00",
        })}
      />,
    );

    const inside = within(card(container));
    expect(inside.getByText("22:00–06:00")).toBeInTheDocument();
    expect(inside.getByText(longShift)).toHaveClass("break-words");
    expect(
      inside.getByText("Operações aeroportuárias de carga especial"),
    ).toBeInTheDocument();
  });

  it("usa só tokens de cor", () => {
    const { container } = render(
      <HandoverSummaryCard summary={summary({ corrected: true })} />,
    );

    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverSummaryCard.test.tsx`
  · Expected: FAIL com "Failed to resolve import "./HandoverSummaryCard"".

- [ ] **Step 11: Implementar**

Crie `src/components/passagens/HandoverSummaryCard.tsx`:

```tsx
import { PencilLine } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatDateBR } from "@/features/handovers/saoPaulo";
import {
  CORRECTED_LABEL,
  situationLabel,
} from "@/features/handovers/status";
import type { HandoverSummary } from "@/features/handovers/summary";

import { HandoverSectorCard } from "./HandoverSectorCard";
import {
  HandoverStatusBlock,
  type HandoverStatusTone,
} from "./HandoverStatusBlock";

// Cartão do setor do resumo (spec §6.3): o setor e, à direita, o selo "Corrigida"; o turno, o
// horário grande e a data; e o bloco de status. Servidor. O horário é o do turno de HOJE (T17,
// P34: a passagem não guarda o horário do dia em que foi feita).
const SITUATION_TONE = {
  awaiting: "pending",
  confirmed: "confirmed",
  unconfirmed: "unconfirmed",
} as const satisfies Record<
  NonNullable<HandoverSummary["situation"]>,
  HandoverStatusTone
>;

// 56px; 44px no celular. `tabular-nums`: os dígitos não mudam de largura entre turnos.
const TIME_CLASS =
  "font-heading text-[56px] leading-none font-black tracking-[-0.035em] tabular-nums max-md:text-[44px]";

export function HandoverSummaryCard({ summary }: { summary: HandoverSummary }) {
  const { situation } = summary;
  return (
    <HandoverSectorCard
      color={summary.sectorColor}
      sectorName={summary.sectorName}
      badges={
        summary.corrected ? (
          <Badge variant="on-pastel" size="xl">
            <PencilLine aria-hidden="true" />
            {CORRECTED_LABEL}
          </Badge>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-1.5">
        <span className="font-heading text-xl leading-[normal] font-bold break-words">
          {summary.shiftName}
        </span>
        <span className={TIME_CLASS}>
          {`${summary.shiftStartsAt}–${summary.shiftEndsAt}`}
        </span>
        <span className="mt-1 font-mono text-sm leading-[normal] font-medium text-on-pastel-muted">
          {formatDateBR(summary.ref.operationalDate)}
        </span>
      </div>
      {situation ? (
        <HandoverStatusBlock tone={SITUATION_TONE[situation]}>
          {situationLabel(situation, summary.confirmedByName)}
        </HandoverStatusBlock>
      ) : null}
    </HandoverSectorCard>
  );
}
```

- [ ] **Step 12: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverSummaryCard.test.tsx src/components/passagens/HandoverSectorCard.test.tsx`
  · Expected: PASS.

#### 15.4 Solicitações do resumo em cartão

- [ ] **Step 13: Escrever o teste que falha**

Acrescente ao fim de `src/components/solicitacoes/OpenRequestsAtDeliverySection.test.tsx`:

```tsx
describe("OpenRequestsAtDeliverySection — cartão do handoff", () => {
  const sectionOf = () => {
    const section = screen
      .getByRole("heading", { level: 2, name: "Solicitações abertas" })
      .closest("section");
    if (!section) throw new Error("seção não encontrada");
    return section;
  };

  it("é um cartão de raio 32 com o título em Satoshi 700 20 e a ajuda em 14px", () => {
    renderSection();

    expect(sectionOf()).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "gap-3.5",
      "px-8",
      "py-7",
      "max-md:p-5.5",
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Solicitações abertas" }),
    ).toHaveClass("font-heading", "text-[20px]", "font-bold");
    expect(
      screen.getByText("Como estavam na entrega, em 20/11/2026 às 14:05."),
    ).toHaveClass("text-sm", "text-muted-foreground");
  });

  it("'Ver todas as solicitações' é um texto de 44px em muted-foreground, sem fundo", () => {
    renderSection();

    const link = screen.getByRole("link", { name: "Ver todas as solicitações" });
    expect(link).toHaveClass("h-11", "rounded-full", "text-muted-foreground");
    expect(link).not.toHaveClass("bg-accent", "bg-card");
  });

  it("o vazio é uma frase em muted-foreground dentro do cartão, e o link continua", () => {
    renderSection({ data: data({ rows: [], total: 0 }) });

    expect(
      within(sectionOf()).getByText("Nenhuma solicitação aberta na entrega."),
    ).toHaveClass("text-muted-foreground");
    expect(
      within(sectionOf()).getByRole("link", {
        name: "Ver todas as solicitações",
      }),
    ).toBeInTheDocument();
  });

  it("resumo de entrega não oferece criar solicitação (permissão: só leitura)", () => {
    renderSection();

    expect(
      screen.queryByRole("button", { name: /Nova solicitação/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Nova solicitação/ }),
    ).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 14: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/OpenRequestsAtDeliverySection.test.tsx`
  · Expected: FAIL no "é um cartão de raio 32…" ("expected element to have class: rounded-[32px], bg-card, …").

- [ ] **Step 15: Implementar**

Substitua `src/components/solicitacoes/OpenRequestsAtDeliverySection.tsx` inteiro (a lógica é a mesma; muda só a casca):

```tsx
import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  formatDateBR,
  formatTimeBR,
  saoPauloParts,
} from "@/features/handovers/saoPaulo";
import type { OpenRequestsAtDelivery } from "@/features/requests/types";

import { OpenRequestItem } from "./OpenRequestItem";

// "Ver todas as solicitações": texto em `muted-foreground`, pílula de 44 sem fundo (handoff #3).
// `dark:hover:bg-transparent` repete o `dark:` do `ghost` (um `dark:hover:bg-*` da base venceria).
const SEE_ALL_CLASS = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "border-0 px-4 font-heading text-[15px] leading-[normal] font-bold text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent",
);

// Seção "Solicitações abertas" do resumo da passagem, no cartão do handoff #3 (raio 32, padding
// 28/32): como estavam no instante da entrega (status e "parada" daquele instante), com
// "Agora: …" quando o status mudou depois. Só leitura: criar é no formulário e na tela própria.
export function OpenRequestsAtDeliverySection({
  data,
  allHref,
}: {
  data: OpenRequestsAtDelivery;
  allHref: string;
}) {
  const when = `${formatDateBR(saoPauloParts(data.deliveredAt).date)} às ${formatTimeBR(data.deliveredAt)}`;
  return (
    <section
      aria-labelledby="open-requests-delivery-heading"
      className="flex flex-col gap-3.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="open-requests-delivery-heading"
          className="font-heading text-[20px] leading-[normal] font-bold"
        >
          Solicitações abertas
        </h2>
        <p className="text-sm leading-[normal] text-muted-foreground">
          {`Como estavam na entrega, em ${when}.`}
        </p>
      </div>
      {data.rows.length === 0 ? (
        <p className="text-muted-foreground">
          Nenhuma solicitação aberta na entrega.
        </p>
      ) : (
        <ul className="flex flex-col">
          {data.rows.map((request) => (
            <OpenRequestItem
              key={request.id}
              request={request}
              statusNow={request.statusNow}
            />
          ))}
        </ul>
      )}
      {data.total > data.rows.length && (
        <p className="text-sm text-muted-foreground tabular-nums">
          Mostrando {data.rows.length} de {data.total}.
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <Link href={allHref} className={SEE_ALL_CLASS}>
          Ver todas as solicitações
        </Link>
      </div>
    </section>
  );
}
```

- [ ] **Step 16: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/OpenRequestsAtDeliverySection.test.tsx`
  · Expected: PASS (os 7 testes de hoje e os 4 novos).

#### 15.5 `SummaryItemList` na medida do protótipo

- [ ] **Step 17: Escrever o teste que falha**

Em `src/components/passagens/SummaryItemList.test.tsx`, troque o primeiro teste:

old_string:

```tsx
  it("a seção é um card de 32px e o valor é Satoshi 900/24", () => {
    const { container } = render(
      <SummaryItemList title="Controles" items={[line()]} />,
    );
    expect(container.firstElementChild).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "gap-1.5",
    );
    expect(screen.getByRole("heading", { name: "Controles" })).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-bold",
    );
    const value = screen.getByText("3");
    expect(value).toHaveClass("font-heading", "text-[24px]", "font-black");
  });
```

new_string:

```tsx
  it("a seção é um card de 32px, com 12px do título à lista, e o valor é Satoshi 900/24", () => {
    const { container } = render(
      <SummaryItemList title="Controles" items={[line()]} />,
    );
    expect(container.firstElementChild).toHaveClass(
      "rounded-[32px]",
      "bg-card",
      "gap-3",
    );
    expect(screen.getByRole("heading", { name: "Controles" })).toHaveClass(
      "font-heading",
      "text-[20px]",
      "leading-[normal]",
      "font-bold",
    );
    const value = screen.getByText("3");
    expect(value).toHaveClass(
      "font-heading",
      "text-[24px]",
      "leading-[normal]",
      "font-black",
    );
  });
```

- [ ] **Step 18: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/SummaryItemList.test.tsx`
  · Expected: FAIL ("expected element to have class: gap-3").

- [ ] **Step 19: Implementar**

Em `src/components/passagens/SummaryItemList.tsx` troque três classes (o resto do arquivo não muda). Medidas do protótipo
(`medidas.md §5.5`): título de 27px de altura (linha `normal`), 12px até a primeira linha, valor de 30px de altura.

old_string:

```tsx
      className="flex flex-col gap-1.5 rounded-[32px] bg-card px-8 pt-7 pb-3 max-md:px-5.5 max-md:pt-5.5 max-md:pb-2"
    >
      <h2
        id={headingId}
        className="font-heading text-[20px] leading-none font-bold"
      >
```

new_string:

```tsx
      className="flex flex-col gap-3 rounded-[32px] bg-card px-8 pt-7 pb-3 max-md:px-5.5 max-md:pt-5.5 max-md:pb-2"
    >
      <h2
        id={headingId}
        className="font-heading text-[20px] leading-[normal] font-bold"
      >
```

old_string:

```tsx
              <span className="font-heading text-[24px] leading-none font-black tabular-nums">
```

new_string:

```tsx
              <span className="font-heading text-[24px] leading-[normal] font-black tabular-nums">
```

- [ ] **Step 20: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/SummaryItemList.test.tsx`
  · Expected: PASS.

#### 15.6 `ZeroedItems`: o acordeão "Demais itens: 0 (N)"

- [ ] **Step 21: Escrever o teste que falha**

Crie `src/components/passagens/ZeroedItems.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import { ZeroedItems } from "./ZeroedItems";

const CHEVRON = '[data-slot="zeroed-chevron"]';

const ITEMS = [
  { itemId: "a", name: "Cinta azul" },
  { itemId: "b", name: "Stretch" },
];

function renderZeroed(props: Partial<Parameters<typeof ZeroedItems>[0]> = {}) {
  return render(
    <MotionTree>
      <ZeroedItems count={ITEMS.length} items={ITEMS} {...props} />
    </MotionTree>,
  );
}

function chevron(): HTMLElement {
  const found = document.querySelector<HTMLElement>(CHEVRON);
  if (!found) throw new Error("chevron ausente");
  return found;
}

function rotateOf(transform: string): number {
  const match = /rotate\((-?[\d.]+)deg\)/i.exec(transform);
  return match ? Number(match[1]) : 0;
}

function detailsOf(): HTMLDetailsElement {
  const found = screen.getByText(/^Demais itens: 0 /).closest("details");
  if (!found) throw new Error("sem <details>");
  return found;
}

describe("ZeroedItems", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("sem itens zerados não escreve nada", () => {
    const { container } = renderZeroed({ count: 0, items: [] });

    expect(container).toBeEmptyDOMElement();
  });

  it("o rótulo diz quantos são, começa recolhido e guarda os nomes na ordem recebida", () => {
    renderZeroed();

    expect(screen.getByText("Demais itens: 0 (2)")).toBeInTheDocument();
    expect(detailsOf()).not.toHaveAttribute("open");
    const names = within(detailsOf())
      .getAllByRole("listitem")
      .map((row) => row.textContent);
    expect(names).toEqual(["Cinta azul", "Stretch"]);
  });

  it("clicar no rótulo abre e fecha", () => {
    renderZeroed();
    const label = screen.getByText("Demais itens: 0 (2)");

    fireEvent.click(label);
    expect(detailsOf()).toHaveAttribute("open");
    fireEvent.click(label);
    expect(detailsOf()).not.toHaveAttribute("open");
  });

  it("é um cartão de raio 24 com o rótulo de 56px de altura mínima e o chevron decorativo", () => {
    renderZeroed();

    expect(detailsOf()).toHaveClass("rounded-[24px]", "bg-card");
    const summary = detailsOf().querySelector("summary");
    expect(summary).toHaveClass(
      "min-h-14",
      "font-heading",
      "text-base",
      "font-bold",
    );
    expect(chevron().querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("limite: nome de item muito longo quebra linha, sem estourar o cartão", () => {
    const long = "Capa plástica de proteção para palete de carga especial ".repeat(
      4,
    );
    renderZeroed({ count: 1, items: [{ itemId: "x", name: long.trim() }] });

    expect(screen.getByText(long.trim())).toHaveClass("break-words");
  });

  it("o chevron não anima na carga e gira até 180° passando por valores no meio", async () => {
    restoreMedia = stubReducedMotion(false);
    renderZeroed();
    expect(rotateOf(chevron().style.transform)).toBe(0);

    const seen = await recordStyle(chevron(), "transform", 700, () => {
      fireEvent.click(screen.getByText("Demais itens: 0 (2)"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.some((angle) => angle > 0 && angle < 180)).toBe(true);
    // A mola assenta no fim; o fim se espera, não se cronometra (a suíte inteira roda em paralelo).
    await waitFor(() => expect(rotateOf(chevron().style.transform)).toBe(180), {
      timeout: 3000,
    });
  });

  it("com movimento reduzido, o chevron troca na hora (nenhum valor no meio)", async () => {
    restoreMedia = stubReducedMotion(true);
    renderZeroed();

    const seen = await recordStyle(chevron(), "transform", 300, () => {
      fireEvent.click(screen.getByText("Demais itens: 0 (2)"));
    });
    const angles = seen.map(rotateOf);
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 0 && angle < 180)).toEqual([]);
  });

  it("usa só tokens de cor", () => {
    const { container } = renderZeroed();

    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
```

- [ ] **Step 22: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/ZeroedItems.test.tsx`
  · Expected: FAIL com "Failed to resolve import "./ZeroedItems"".

- [ ] **Step 23: Implementar**

Crie `src/components/passagens/ZeroedItems.tsx`. Mantém o `<details>` nativo (teclado, leitor de tela e o teste de hoje do
`HandoverDetail` que acha o `details`); o estado `open` vem do evento `toggle`, que também dispara na busca da página e com o
Enter no rótulo. Só o chevron anima (spec §4.5), pelo `chevronMotion`.

```tsx
"use client";

import { ChevronDown } from "lucide-react";
import * as m from "motion/react-m";
import { useState } from "react";

import { chevronMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

// "Demais itens: 0 (N)": os itens zerados e sem observação do resumo, recolhidos num acordeão
// (raio 24, 56px de altura mínima, chevron que gira). O `<details>` é o nativo; a lista fica no
// DOM mesmo recolhida. Só o chevron tem movimento: nada anima na carga, e com movimento
// reduzido ele troca na hora.
export function ZeroedItems({
  count,
  items,
}: {
  count: number;
  items: readonly { itemId: string; name: string }[];
}) {
  const reduce = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  if (count === 0) return null;

  const chevron = chevronMotion(open, reduce);
  return (
    <details
      data-slot="zeroed-items"
      className="overflow-hidden rounded-[24px] bg-card"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-[22px] font-heading text-base leading-[normal] font-bold outline-none select-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span>{`Demais itens: 0 (${count})`}</span>
        <m.span
          data-slot="zeroed-chevron"
          className="flex text-muted-foreground"
          initial={false}
          animate={chevron.animate}
          transition={chevron.transition}
        >
          <ChevronDown aria-hidden="true" strokeWidth={2.4} className="size-4" />
        </m.span>
      </summary>
      <ul className="flex flex-col gap-1.5 px-[22px] pb-4 text-muted-foreground">
        {items.map((line) => (
          <li key={line.itemId} className="min-w-0 break-words">
            {line.name}
          </li>
        ))}
      </ul>
    </details>
  );
}
```

- [ ] **Step 24: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/ZeroedItems.test.tsx`
  · Expected: PASS (os eventos `toggle` do jsdom chegam depois do clique; o teste de abrir e fechar lê o atributo `open`, que o
  jsdom troca na hora, e os de movimento esperam o gatilho com `recordStyle`/`waitFor`).

#### 15.7 Esqueleto da rota do resumo

- [ ] **Step 25: Escrever o teste que falha**

Crie `src/components/passagens/HandoverDetailSkeleton.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HandoverDetailSkeleton } from "./HandoverDetailSkeleton";

function slot(container: HTMLElement, name: string): HTMLElement | null {
  return container.querySelector<HTMLElement>(`[data-slot="${name}"]`);
}

describe("HandoverDetailSkeleton", () => {
  it("desenha a grade do resumo: o rail e a coluna principal com os cartões", () => {
    const { container } = render(<HandoverDetailSkeleton />);

    const rail = slot(container, "rail");
    expect(rail).not.toBeNull();
    expect(rail?.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(1);
    const all = container.querySelectorAll('[data-slot="skeleton"]');
    // 3 do hero (voltar, título, subtítulo) + 4 cartões da coluna + 1 do rail.
    expect(all).toHaveLength(8);
  });

  it("não tem barra fixa (o resumo não tem) e nenhum texto para ler", () => {
    const { container } = render(<HandoverDetailSkeleton />);

    expect(slot(container, "bar")).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("os cartões têm os raios do resumo (32 na coluna, 28 no rail)", () => {
    const { container } = render(<HandoverDetailSkeleton />);

    const rail = slot(container, "rail");
    expect(rail?.querySelector('[data-slot="skeleton"]')).toHaveClass(
      "rounded-[28px]",
    );
    expect(container.querySelectorAll(".rounded-\\[32px\\]")).toHaveLength(4);
  });
});
```

- [ ] **Step 26: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverDetailSkeleton.test.tsx`
  · Expected: FAIL com "Failed to resolve import "./HandoverDetailSkeleton"".

- [ ] **Step 27: Implementar**

Crie `src/components/passagens/HandoverDetailSkeleton.tsx` (arquivo de página do Next não pode exportar nada além do
contrato da rota; por isso o esqueleto mora num componente, como o `HandoverDetail`):

```tsx
import { RailLayout } from "@/components/app-shell/RailLayout";
import { Skeleton } from "@/components/ui/skeleton";

// Esqueleto do resumo (`/passagens/[id]`): a mesma grade do `RailLayout` (hero, cartão do setor,
// três cartões e o rail) para a página não pular ao carregar (spec §6.6). Alturas do protótipo
// em 1440: cartão do setor 329, próximo turno 182, solicitações ~200, itens 150, rail ~270.
// Sem texto e sem o seletor de setor (PF-E6).
export function HandoverDetailSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3.5 pt-6 max-md:pt-3">
        <Skeleton className="h-9 w-28 rounded-full max-md:h-11" />
        <Skeleton className="h-[72px] w-80 max-md:h-11" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      <RailLayout
        railBelow="stack"
        rail={<Skeleton className="h-[270px] w-full rounded-[28px]" />}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <Skeleton className="h-[329px] w-full rounded-[32px]" />
          <Skeleton className="h-[182px] w-full rounded-[32px]" />
          <Skeleton className="h-[200px] w-full rounded-[32px]" />
          <Skeleton className="h-[150px] w-full rounded-[32px]" />
        </div>
      </RailLayout>
    </div>
  );
}
```

Substitua `src/app/(app)/passagens/[id]/page.tsx` inteiro:

```tsx
import type { Metadata } from "next";
import { Suspense } from "react";

import { HandoverDetail } from "@/components/passagens/HandoverDetail";
import { HandoverDetailSkeleton } from "@/components/passagens/HandoverDetailSkeleton";

export const metadata: Metadata = { title: "Passagem" };

type HandoverPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// params e searchParams são dinâmicos: só se leem dentro do <Suspense>. A
// validação do id (uuid) e o 404 de passagem inexistente ou de outro setor
// ficam no HandoverDetail.
export default function HandoverPage({
  params,
  searchParams,
}: HandoverPageProps) {
  return (
    <Suspense fallback={<HandoverDetailSkeleton />}>
      <HandoverContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function HandoverContent({ params, searchParams }: HandoverPageProps) {
  const { id } = await params;
  return <HandoverDetail id={id} searchParams={searchParams} />;
}
```

- [ ] **Step 28: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverDetailSkeleton.test.tsx src/app/routeStructure.test.ts`
  · Expected: PASS.

#### 15.8 `HandoverDetail`: a grade, o cartão do setor e as seções

- [ ] **Step 29: Escrever os testes que falham**

Em `src/components/passagens/HandoverDetail.test.tsx`: some `fireEvent` ao import de `@testing-library/react`
(`import { fireEvent, render, screen, within } from "@testing-library/react";`) e acrescente o bloco abaixo **dentro** do
`describe("HandoverDetail", …)`, logo depois do `describe("setor inativo: só leitura (P37)", …)` (é ele que tem o `beforeEach`
que zera o banco e os mocks). Âncora para o `Edit`:

old_string:

```tsx
    it("setor ativo: sem aviso e com as ações de sempre", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Confirmar recebimento" }),
      ).toBeInTheDocument();
    });
  });
});
```

new_string:

```tsx
    it("setor ativo: sem aviso e com as ações de sempre", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Confirmar recebimento" }),
      ).toBeInTheDocument();
    });
  });

  describe("cartão do setor, aviso e seções em cartão (Task 15)", () => {
    const cardOf = () => {
      const found = screen
        .getByText("ULD")
        .closest<HTMLElement>('[data-slot="card"]');
      if (!found) throw new Error("sem cartão do setor");
      return found;
    };

    it("o cartão do setor traz setor, turno, horário atual, data e o bloco de status", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const card = within(cardOf());
      expect(card.getByText("Manhã")).toBeInTheDocument();
      expect(card.getByText("06:00–14:00")).toBeInTheDocument();
      expect(card.getByText("20/11/2026")).toBeInTheDocument();
      expect(card.getByText("Aguardando recebimento")).toHaveClass(
        "bg-on-pastel/10",
      );
    });

    it("confirmada e corrigida: 'Confirmada por {nome}' e o selo Corrigida dentro do cartão", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await insertHandoverCorrection(db, {
        handoverId: id,
        field: "item_quantity",
        itemId: world.nets.id,
        oldValue: "1",
        newValue: "2",
        reason: "Contagem refeita com a doca",
        correctedBy: world.admin.id,
        correctedAt: spDate("2026-11-20", "08:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      const card = within(cardOf());
      expect(card.getByText(/^Confirmada por /)).toHaveClass(
        "bg-on-pastel-success-soft",
      );
      expect(card.getByText("Corrigida")).toBeInTheDocument();
    });

    it("não confirmada: o bloco de aviso fixo, dentro do cartão", async () => {
      const world = await seed();
      const old = await deliveredHandover(world);
      await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        operationalDate: "2026-11-21",
        status: "delivered",
        deliveredBy: world.ana.id,
        deliveredAt: spDate("2026-11-21", "14:05"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(old);

      expect(within(cardOf()).getByText("Não confirmada")).toHaveClass(
        "bg-on-pastel-warning-soft",
        "text-on-pastel-warning",
      );
    });

    it("setor inativo: o aviso é um cartão logo abaixo do cartão do setor", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await db
        .update(sector)
        .set({ active: false })
        .where(eq(sector.id, world.sector.id));
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(cardOf().nextElementSibling).toBe(screen.getByRole("alert"));
    });

    it("o rail 'Entrega' fica no slot do rail, depois da coluna principal; as seções, fora dele", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const rail = document.querySelector<HTMLElement>('[data-slot="rail"]');
      if (!rail) throw new Error("sem rail");
      expect(
        within(rail).getByRole("heading", { name: "Entrega" }),
      ).toBeInTheDocument();
      expect(
        within(rail).queryByRole("heading", { name: "Controles" }),
      ).not.toBeInTheDocument();
      expect(
        within(rail).queryByRole("heading", {
          name: "Fica para o próximo turno",
        }),
      ).not.toBeInTheDocument();
      const occurrences = screen.getByRole("heading", {
        name: "Ocorrências do turno",
      });
      expect(
        occurrences.compareDocumentPosition(rail) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("'Fica para o próximo turno': o texto vai num bloco de raio 22, com as quebras de linha", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
        nextShiftText: "Conferir as capas da posição 6.\nRepor stretch no box 2.",
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      const block = screen.getByText(/Conferir as capas da posição 6\./);
      expect(block).toHaveClass(
        "rounded-[22px]",
        "bg-on-pastel-soft",
        "whitespace-pre-wrap",
        "leading-[1.55]",
      );
      expect(block.textContent).toBe(
        "Conferir as capas da posição 6.\nRepor stretch no box 2.",
      );
    });

    it("próximo turno vazio: a frase de vazio na tinta suave do amarelo, sem pre-wrap", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      const empty = screen.getByText("Nada registrado para o próximo turno.");
      expect(empty).toHaveClass("text-on-highlight-soft", "bg-on-pastel-soft");
      expect(empty).not.toHaveClass("whitespace-pre-wrap");
    });

    it("ocorrências: cartão de raio 32 com o texto em pre-wrap; vazio em muted-foreground", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const section = screen
        .getByRole("heading", { name: "Ocorrências do turno" })
        .closest("section");
      expect(section).toHaveClass("rounded-[32px]", "bg-card");
      expect(
        within(section as HTMLElement).getByText("Chuva forte no pátio."),
      ).toHaveClass("whitespace-pre-wrap");
    });

    it("sem nada registrado: 'Nenhuma ocorrência registrada.' em muted-foreground", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(screen.getByText("Nenhuma ocorrência registrada.")).toHaveClass(
        "text-muted-foreground",
      );
    });

    it("os itens zerados ficam num acordeão que abre ao clicar no rótulo", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const details = screen
        .getByText("Demais itens: 0 (1)")
        .closest("details") as HTMLDetailsElement;
      expect(details).toHaveClass("rounded-[24px]", "bg-card");
      fireEvent.click(screen.getByText("Demais itens: 0 (1)"));
      expect(details).toHaveAttribute("open");
    });

    it("sem destaque: a frase solta vem com 4px de respiro e o acordeão continua", async () => {
      const world = await seed();
      const created = await insertHandover(db, {
        sectorId: world.sector.id,
        shiftId: world.shift.id,
        status: "delivered",
        deliveredBy: world.ana.id,
      });
      await insertHandoverItem(db, {
        handoverId: created.id,
        itemId: world.nets.id,
        snapshot: true,
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(created.id);

      expect(
        screen.getByText("Nenhum item com valor ou observação."),
      ).toHaveClass("px-1", "text-muted-foreground");
      expect(screen.getByText("Demais itens: 0 (1)")).toBeInTheDocument();
    });

    it("operador de outro setor continua sem ver nada (404)", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      const other = await insertSector(db, "Rampa");
      const stranger = await insertUser(db, {
        role: "operator",
        sectorId: other.id,
        name: "Diego Teste",
      });
      mocks.requireUser.mockResolvedValue(
        authzOf({ role: "operator", userId: stranger.id, sectorId: other.id }),
      );

      await expect(
        HandoverDetail({ id, searchParams: Promise.resolve({}) }),
      ).rejects.toBe(NOT_FOUND);
    });
  });
});
```

- [ ] **Step 30: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverDetail.test.tsx`
  · Expected: FAIL nos testes novos ("Unable to find an element with the text: Manhã" dentro do cartão / "expected … to have class: rounded-[24px]"), porque o `HandoverDetail` ainda desenha a coluna única de hoje.

- [ ] **Step 31: Implementar**

(a) Imports de `src/components/passagens/HandoverDetail.tsx`, em quatro `Edit` pequenos (cada âncora é uma linha única):

1. old: `import Link from "next/link";` → new:

```tsx
import { cn } from "cn";
import Link from "next/link";
```

2. old: `import { PageHero } from "@/components/app-shell/PageHero";` → new:

```tsx
import { PageHero } from "@/components/app-shell/PageHero";
import { RailLayout } from "@/components/app-shell/RailLayout";
```

3. old: `import { HandoverStatusBadge } from "./HandoverStatusBadge";` → new:

```tsx
import { HandoverSummaryCard } from "./HandoverSummaryCard";
```

4. old: `import { SummaryItemList } from "./SummaryItemList";` → new:

```tsx
import { SummaryItemList } from "./SummaryItemList";
import { ZeroedItems } from "./ZeroedItems";
```

(b) O resumo (tudo do comentário "Setor inativo é só leitura" até o fim do arquivo) é trocado por um script, porque o que está antes
(o `EditShell`, a decisão do `?editar=1` e as chamadas dos formulários) é de outras tarefas e não pode ser tocado. Grave com a
ferramenta Write `.git/sdd/visual-passagem-de-turno/splice-handover-detail.mjs`:

```js
// Troca o resumo do HandoverDetail (tudo a partir do comentário do setor inativo até o fim do arquivo)
// pelo texto de um arquivo de cauda. O que vem antes do marcador (imports, EditShell, a decisão do
// modo ?editar=1) não é tocado.
// Uso, na raiz do repositório:
//   node .git/sdd/visual-passagem-de-turno/splice-handover-detail.mjs <arquivo-da-cauda>
import { readFileSync, writeFileSync } from "node:fs";

const TARGET = "src/components/passagens/HandoverDetail.tsx";
const MARKER = "  // Setor inativo é só leitura (P37)";

const tailPath = process.argv[2];
if (!tailPath) {
  console.error("uso: node splice-handover-detail.mjs <arquivo-da-cauda>");
  process.exit(2);
}

const source = readFileSync(TARGET, "utf8");
const first = source.indexOf(MARKER);
if (first < 0 || source.indexOf(MARKER, first + 1) >= 0) {
  console.error(`o marcador deve aparecer uma vez só em ${TARGET}`);
  process.exit(1);
}
const tail = readFileSync(tailPath, "utf8");
if (!tail.startsWith(MARKER)) {
  console.error("a cauda deve começar pelo comentário do marcador");
  process.exit(1);
}
writeFileSync(TARGET, source.slice(0, first) + tail);
console.log(`ok: ${TARGET} (cauda de ${tailPath})`);
```

Grave com Write `.git/sdd/visual-passagem-de-turno/tail-task-15.tsx` (o texto novo do resumo; o rail é o de hoje, só movido para
o `rail` do `RailLayout`, e a Task 16 o refaz; as "Correções" seguem sem cartão no fim da coluna, também até a Task 16):

```tsx
  // Setor inativo é só leitura (P37): nenhuma ação de escrita é oferecida.
  const writable = summary.sectorActive;
  const { capabilities } = summary;
  // As abertas NA ENTREGA (D-F4-2): o retrato do instante `delivered_at`, com o
  // status daquele instante calculado pelos eventos. Só aqui (resumo): o
  // formulário de edição e a correção não mostram a seção.
  const openAtDelivery =
    summary.deliveredAt === null
      ? null
      : await listOpenRequestsAtDelivery(db, actor, {
          sectorId: summary.ref.sectorId,
          deliveredAt: summary.deliveredAt,
        });
  const hasHighlighted =
    summary.highlighted.controls.length > 0 ||
    summary.highlighted.stock.length > 0;
  const nextShiftEmpty = summary.nextShiftText === "";

  return (
    <div className="flex flex-col gap-8">
      <PageHero
        title="Passagem de turno"
        subtitle={`${summary.sectorName} · ${summary.shiftName} · ${formatDateBR(summary.ref.operationalDate)}`}
        backHref="/passagens"
        backLabel="Passagens"
      />
      <RailLayout
        railBelow="stack"
        rail={
          <div className="flex flex-col gap-4">
            <section
              aria-labelledby="delivery-heading"
              className="flex flex-col gap-4.5 rounded-[28px] bg-card p-6"
            >
              <h2
                id="delivery-heading"
                className="font-heading text-[20px] leading-none font-bold"
              >
                Entrega
              </h2>
              <ol className="flex flex-col">
                {summary.deliveredAt && (
                  <li className="flex gap-3 pb-4.5">
                    <div className="relative flex w-10 flex-none justify-center">
                      <span className="absolute top-11 bottom-0.5 w-0.5 rounded-sm bg-border" />
                      <span className="size-10 rounded-[14px] border-2 border-dashed border-muted-foreground/60" />
                    </div>
                    <div className="flex flex-col gap-0.75 pt-0.5">
                      <span className="font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase text-muted-foreground">
                        Entregue
                      </span>
                      <span className="text-[15px] leading-[1.4]">
                        {`Entregue por ${summary.deliveredByName ?? "—"} em ${formatDateAtTimeBR(summary.deliveredAt)}.`}
                      </span>
                    </div>
                  </li>
                )}
                {summary.confirmedAt && (
                  <li className="flex gap-3">
                    <div className="flex w-10 flex-none justify-center">
                      <span className="size-10 rounded-[14px] bg-on-pastel-success-soft" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.75 pt-0.5">
                      <span className="font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase text-muted-foreground">
                        Recebimento
                      </span>
                      <span className="text-[15px] leading-[1.4]">
                        {`Recebido por ${summary.confirmedByName ?? "—"} em ${formatDateAtTimeBR(summary.confirmedAt)}.`}
                      </span>
                      {summary.confirmationNote && (
                        <span className="mt-1.5 rounded-[16px] bg-accent p-3.5 text-[14px] leading-[1.45] whitespace-pre-wrap">
                          {`Observação do recebimento: ${summary.confirmationNote}`}
                        </span>
                      )}
                    </div>
                  </li>
                )}
              </ol>
              {writable && capabilities.canConfirm && (
                <ConfirmReceiptForm id={summary.id} />
              )}
              {writable &&
                summary.status === "delivered" &&
                !capabilities.canConfirm && (
                  <p className="text-muted-foreground">
                    Você entregou este turno. Outra pessoa do setor confirma o
                    recebimento.
                  </p>
                )}
            </section>
            <div className="flex flex-wrap gap-3">
              {writable &&
                summary.status === "delivered" &&
                capabilities.canEditDirectly && (
                  <Link
                    href={handoverHref(summary.id, { edit: true })}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Corrigir
                  </Link>
                )}
              {writable && capabilities.canCorrectWithReason && (
                <Link
                  href={handoverHref(summary.id, { edit: true })}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Corrigir com motivo
                </Link>
              )}
              <Link
                href="/passagens"
                className={buttonVariants({ variant: "ghost" })}
              >
                Ver todas as passagens
              </Link>
            </div>
          </div>
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          <HandoverSummaryCard summary={summary} />

          {!writable && <ReadOnlySectorNotice />}

          <section
            aria-labelledby="next-shift-heading"
            className="flex flex-col gap-2.5 rounded-[32px] bg-highlight px-8 py-7 text-on-pastel max-md:p-5.5"
          >
            <h2
              id="next-shift-heading"
              className="font-heading text-[26px] leading-none font-black tracking-[-0.025em] max-md:text-[22px]"
            >
              Fica para o próximo turno
            </h2>
            <p
              className={cn(
                "rounded-[22px] bg-on-pastel-soft px-[22px] py-5 text-[16px] leading-[1.55] text-pretty",
                nextShiftEmpty
                  ? "text-on-highlight-soft"
                  : "whitespace-pre-wrap",
              )}
            >
              {nextShiftEmpty
                ? "Nada registrado para o próximo turno."
                : summary.nextShiftText}
            </p>
          </section>

          {openAtDelivery && (
            <OpenRequestsAtDeliverySection
              data={openAtDelivery}
              allHref={requestsHref(
                isAdmin(actor) ? summary.ref.sectorId : null,
              )}
            />
          )}

          <SummaryItemList
            title="Controles"
            items={summary.highlighted.controls}
          />
          <SummaryItemList title="Estoque" items={summary.highlighted.stock} />
          {!hasHighlighted && (
            <p className="px-1 text-muted-foreground">
              Nenhum item com valor ou observação.
            </p>
          )}
          <ZeroedItems
            count={summary.zeroed.count}
            items={summary.zeroed.items}
          />

          <section
            aria-labelledby="occurrences-heading"
            className="flex flex-col gap-2.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
          >
            <h2
              id="occurrences-heading"
              className="font-heading text-[20px] leading-[normal] font-bold"
            >
              Ocorrências do turno
            </h2>
            {summary.occurrencesText === "" ? (
              <p className="text-[16px] leading-[1.55] text-muted-foreground">
                Nenhuma ocorrência registrada.
              </p>
            ) : (
              <p className="whitespace-pre-wrap text-[16px] leading-[1.55]">
                {summary.occurrencesText}
              </p>
            )}
          </section>

          {summary.corrections.length > 0 && (
            <section
              aria-labelledby="corrections-heading"
              className="flex flex-col gap-3"
            >
              <h2 id="corrections-heading" className="text-lg font-semibold">
                Correções
              </h2>
              <CorrectionsTimeline corrections={summary.corrections} />
            </section>
          )}
        </div>
      </RailLayout>
    </div>
  );
}
```

Aplique: `node .git/sdd/visual-passagem-de-turno/splice-handover-detail.mjs .git/sdd/visual-passagem-de-turno/tail-task-15.tsx`
· Expected: `ok: src/components/passagens/HandoverDetail.tsx (cauda de …)`.

- [ ] **Step 32: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverDetail.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx src/components/solicitacoes/RequestDetail.test.tsx`
  · Expected: PASS (o rail de hoje, as classes do cartão amarelo, a ordem dos títulos, os 42 testes de hoje e os 11 novos).

#### 15.9 Registro, verificação e commit

- [ ] **Step 33: Registrar no `ui-registry.md` (mesmo commit)**

Grave com Write `.git/sdd/visual-passagem-de-turno/registry-task-15.mjs` (usa a mesma função que o `scripts/visual/registry.mjs`, com
as frases num arquivo UTF-8; rode **uma vez** só):

```js
import { readFileSync, writeFileSync } from "node:fs";

import { editRegistryEntry } from "../../../scripts/visual/docs.mjs";

const file = new URL("../../../.context/ui-registry.md", import.meta.url);
let text = readFileSync(file, "utf8");

/** [componente, operação, a, b] */
const edits = [
  [
    "HandoverStatusBlock",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 15): o tom `unconfirmed` (`TriangleAlert`, `bg-on-pastel-warning-soft` e `text-on-pastel-warning`, fixos nos dois temas, PD-E9), com o par medido nos cinco pastéis no `themeContrast.test.ts`.",
  ],
  [
    "ReadOnlySectorNotice",
    "troca",
    "`<Alert>` com o ícone `Lock` (decorativo), título",
    "cartão `role=\"alert\"` (`bg-card`, raio 24, contorno `inset 0 0 0 1px --border`, padding 18/20) com um tile de 36 em `bg-accent` (raio 12) e o ícone `Lock` (decorativo), título",
  ],
  [
    "ReadOnlySectorNotice",
    "troca",
    "ícone `Lock` (lucide).",
    "ícone `Lock` (lucide), tokens `card`, `accent`, `border`, `muted-foreground`.",
  ],
  [
    "ReadOnlySectorNotice",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 15): sai o `Alert`, entra o cartão do handoff #3; mesma API (sem props) e mesmos textos. A Solicitação (`RequestDetail`) herda o desenho: a F confere o par dela.",
  ],
  [
    "OpenRequestsAtDeliverySection",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 15): a seção vira o cartão do handoff #3 (raio 32, padding 28/32, título Satoshi 700 20, \"Ver todas as solicitações\" em texto de 44px); lógica, textos e `OpenRequestItem` iguais.",
  ],
  [
    "SummaryItemList",
    "troca",
    "`gap-1.5`; `<h2>` Satoshi 700 20px.",
    "`gap-3` (12px do título à lista, como o protótipo); `<h2>` Satoshi 700 20px com altura de linha `normal`.",
  ],
  [
    "SummaryItemList",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 15): título com `leading-[normal]` e `gap-3`, valor com `leading-[normal]` (medidas do protótipo: título 27px, valor 30px).",
  ],
  [
    "HandoverDetail",
    "troca",
    "com `HandoverStatusBadge` (+ selo \"Corrigida\")",
    "com o `HandoverSummaryCard` (setor, selo \"Corrigida\", horário atual do turno, data e `HandoverStatusBlock`)",
  ],
  [
    "HandoverDetail",
    "troca",
    "(borda `border-warning`)",
    "(cartão `bg-highlight` com o texto num bloco `bg-on-pastel-soft`)",
  ],
  [
    "HandoverDetail",
    "troca",
    "`CorrectionForm`, `HandoverStatusBadge`, `buttonVariants`",
    "`CorrectionForm`, `HandoverSummaryCard`, `ZeroedItems`, `RailLayout`, `buttonVariants`",
  ],
  [
    "HandoverDetail",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 15): o resumo vira a grade do `RailLayout` (`railBelow=\"stack\"`: o rail desce para o fim abaixo de 1080 de área útil); cartão do setor (`HandoverSummaryCard`) no topo, `ReadOnlySectorNotice` em cartão logo abaixo, ocorrências em cartão, os itens zerados em `ZeroedItems`; o rail de entrega é o de hoje, movido (a Task 16 o refaz). Esqueleto da rota na mesma grade (`HandoverDetailSkeleton`).",
  ],
];

for (const [name, op, a, b] of edits) {
  text = editRegistryEntry(text, name, op, a, b);
}

const entries = `

### HandoverSummaryCard
- **Status:** ✅ pronto (2026-12-01)
- **Local:** \`src/components/passagens/HandoverSummaryCard.tsx\` (server-safe)
- **Propósito:** o cartão do setor do resumo \`/passagens/[id]\`.
- **Como funciona:** \`HandoverSectorCard\` na cor do setor (\`summary.sectorColor\`) com o selo \`Badge variant="on-pastel" size="xl"\` "Corrigida" (\`PencilLine\`) à direita do nome quando há correções; embaixo, o turno (Satoshi 700 20), o horário do turno de hoje em Satoshi 900 56 (44 no celular, \`tabular-nums\`, "HH:mm–HH:mm") e a data (mono 14 em \`on-pastel-muted\`); depois o \`HandoverStatusBlock\` da situação (Aguardando, "Confirmada por {nome}", Não confirmada). Sem situação, não escreve o bloco. Sem movimento próprio (a troca de cor é do \`SectorColorFade\`, spec §4.5).
- **Usa:** \`HandoverSectorCard\`, \`HandoverStatusBlock\`, \`Badge\`, \`situationLabel\`, \`formatDateBR\`, tokens \`on-pastel*\`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 15).

### ZeroedItems
- **Status:** ✅ pronto (2026-12-01)
- **Local:** \`src/components/passagens/ZeroedItems.tsx\` (\`"use client"\`)
- **Propósito:** o acordeão "Demais itens: 0 (N)" do resumo, com os itens zerados e sem observação.
- **Como funciona:** \`<details>\` nativo (cartão \`bg-card\`, raio 24) com o rótulo (\`summary\` de 56px de altura mínima, Satoshi 700 16) e o chevron decorativo, que gira 180° pelo \`chevronMotion\` (\`m.span\`, \`initial={false}\`: nada anima na carga; movimento reduzido troca na hora). O estado \`open\` vem do evento \`toggle\`. A lista (\`muted-foreground\`, nomes que quebram linha) fica no DOM recolhida. Com \`count\` 0 não escreve nada.
- **Usa:** \`chevronMotion\`, \`usePrefersReducedMotion\`, \`motion/react-m\`, \`ChevronDown\`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 15); substitui o \`<details>\` solto do \`HandoverDetail\`.

### HandoverDetailSkeleton
- **Status:** ✅ pronto (2026-12-01)
- **Local:** \`src/components/passagens/HandoverDetailSkeleton.tsx\` (server-safe)
- **Propósito:** o esqueleto de \`/passagens/[id]\` enquanto o resumo carrega (o \`fallback\` do \`Suspense\` da rota).
- **Como funciona:** a mesma grade do \`RailLayout\` (\`railBelow="stack"\`): o hero (voltar, título, subtítulo), a coluna principal com quatro \`Skeleton\` de raio 32 (cartão do setor 329, próximo turno 182, solicitações 200, itens 150, alturas do protótipo a 1440) e o rail com um de raio 28. Sem texto e sem seletor de setor.
- **Usa:** \`RailLayout\`, \`Skeleton\`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 15); antes o esqueleto era uma pilha de blocos dentro do \`page.tsx\`.
`;

writeFileSync(file, `${text.replace(/\s*$/, "")}${entries}`);
console.log("ok: ui-registry.md");
```

Run: `node .git/sdd/visual-passagem-de-turno/registry-task-15.mjs` · Expected: `ok: ui-registry.md`. Se uma `troca` recusar
("aparece 0 vezes na entrada"), leia a entrada no `ui-registry.md`, ajuste o trecho de origem dessa `troca` e rode de novo
(o script não grava nada quando recusa). Depois: `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS.

- [ ] **Step 34: Verificação da tarefa** — Run: `bun run check-types` · Expected: sem erros. Run: `bun run lint` · Expected: sem erros novos
  (`bun run format` grava o que o Biome reformatar; rode os testes da tarefa de novo depois). Run:
  `bunx vitest run src/components/passagens src/components/solicitacoes/OpenRequestsAtDeliverySection.test.tsx src/app/themeContrast.test.ts src/app/rawColors.test.ts src/app/motionUsage.test.ts test/uiRegistryDoc.test.ts`
  · Expected: PASS. Registre para o passe de pixel (o controlador roda): pares do Início (o `MyShiftCard` não mudou, mas o
  `STATUS_TONE` ganhou uma chave), `resumo-*` e a Solicitação (o `ReadOnlySectorNotice` é compartilhado).

- [ ] **Step 35: Commit** — Write em `.git/sdd/visual-passagem-de-turno/msg-task-15.txt`:

```
feat(passagens): resumo com cartão do setor, status e seções em cartão

O resumo vira a grade do RailLayout. Cartão do setor com o horário do
turno e o bloco de status (aguardando, confirmada, não confirmada), aviso
de setor inativo em cartão, solicitações da entrega e ocorrências em
cartão, itens zerados num acordeão com chevron do Motion e esqueleto na
mesma grade. O rail de entrega segue como estava; a próxima tarefa o refaz.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/HandoverSummaryCard.tsx src/components/passagens/HandoverSummaryCard.test.tsx src/components/passagens/ZeroedItems.tsx src/components/passagens/ZeroedItems.test.tsx src/components/passagens/HandoverDetailSkeleton.tsx src/components/passagens/HandoverDetailSkeleton.test.tsx src/components/passagens/HandoverStatusBlock.tsx src/components/passagens/HandoverStatusBlock.test.tsx src/components/passagens/ReadOnlySectorNotice.tsx src/components/passagens/ReadOnlySectorNotice.test.tsx src/components/passagens/SummaryItemList.tsx src/components/passagens/SummaryItemList.test.tsx src/components/passagens/HandoverDetail.tsx src/components/passagens/HandoverDetail.test.tsx src/components/solicitacoes/OpenRequestsAtDeliverySection.tsx src/components/solicitacoes/OpenRequestsAtDeliverySection.test.tsx "src/app/(app)/passagens/[id]/page.tsx" src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-15.txt`
· Expected: o `pre-commit` (`visual:names --staged`) e o `commit-msg` passam; um achado é texto a trocar, nunca hook a contornar.

---

### Task 16: Resumo, parte 2 (rail "Entrega", recebimento, ações, correções com avatar)

**Spec:** §6.3 · **Redator:** R7 · **Depende de:** T8, T15

**Files:**
- Create: `src/components/passagens/DeliveryTimeline.tsx`
- Modify: `src/components/passagens/CorrectionsTimeline.tsx` (sobre o `TimelineStep`, com avatar)
- Modify: `src/components/passagens/ConfirmReceiptForm.tsx` (divisória, `Textarea surface`, `Check`)
- Modify: `src/components/passagens/HandoverDetail.tsx` (rail "Entrega" e as correções em cartão)
- Modify: `e2e/passagem.spec.ts` (dois seletores que passam a ter duas ocorrências)
- Modify: `.context/ui-registry.md` (no mesmo commit)
- Test: `src/components/passagens/DeliveryTimeline.test.tsx` (novo), `src/components/passagens/CorrectionsTimeline.test.tsx`,
  `src/components/passagens/ConfirmReceiptForm.test.tsx`, `src/components/passagens/HandoverDetail.test.tsx`

**Testes existentes que mudam** (conferidos com `grep -rl <nome> src test e2e`):
- `CorrectionsTimeline.test.tsx`: o teste "visual do handoff" confere as classes do `<li>` de hoje e as que citam `"3 → 5"`, `"(vazio) → Chuva forte"`
  procuram o par antigo → novo num texto só; agora o antigo (`<del>`, riscado) e o novo (`<ins>`, peso 600) são elementos
  separados com a seta entre eles. O arquivo é reescrito inteiro (Step 5) por comportamento, com os mesmos casos de hoje. O
  helper `correction()` ganha `correctedById` (campo que a Task 9 pôs no tipo).
- `ConfirmReceiptForm.test.tsx`: "usa o botão de 56px e a textarea em superfície de 84px" confere `bg-accent` e o "16px" confere
  `text-base md:text-base`; a `Textarea surface` não tem `md:text-sm` nem precisa do `md:text-base`, e o fundo é da variante: os
  dois testes passam a conferir `min-h-21`, `rounded-[18px]`, `rows`, e a ausência do `md:text-sm` (o estilo calculado, 16px e
  fundo, é do E2E da Task 20). Mudança mostrada no Step 9.
- `HandoverDetail.test.tsx`: o teste "a entrega é um card de raio 28" continua valendo sem mudança (a seção e a lista seguem
  iguais); nenhum outro depende do rail antigo (todos buscam por texto e papel).
- `e2e/passagem.spec.ts`, linhas ~291 e ~332: `text(page, "Aguardando recebimento")` usa `getByText` por substring e agora acha duas
  linhas (o bloco do cartão do setor e "Aguardando recebimento." da linha do tempo): o `toBeVisible()` falha por modo estrito.
  Passa a `{ exact: true }` (Step 17).

**Interfaces:**
- Consumes: `TimelineStep(props: { marker: ReactNode; children: ReactNode; last?: boolean; className?: string })` (T8);
  `DashedTile` com `radius` (T6); `Textarea variant="surface"` (T6); `UserAvatar` (`size` 36 e 40); `avatarUrl(seed)`
  (`src/lib/avatarUrl.ts`); `HandoverSummary.deliveredById`/`confirmedById` e `SummaryCorrection.correctedById` (T9);
  `HandoverSummaryCard`, `ZeroedItems` e o `RailLayout` já no `HandoverDetail` (T15).
- Produces: `TimelinePerson = { name: string; avatarSrc: string | null }`;
  `DeliveryTimeline(props: { deliveredBy: TimelinePerson; deliveredAt: Date; confirmedBy: TimelinePerson | null; confirmedAt: Date | null; confirmationNote: string | null })`;
  `TimelineCorrection = SummaryCorrection & { avatarSrc?: string | null }` e
  `CorrectionsTimeline(props: { corrections: readonly TimelineCorrection[] })`.

#### 16.1 `DeliveryTimeline`

- [ ] **Step 1: Escrever o teste que falha**

Crie `src/components/passagens/DeliveryTimeline.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { avatarUrl } from "@/lib/avatarUrl";
import { spDate } from "../../../test/clock";
import { DeliveryTimeline } from "./DeliveryTimeline";

const BRUNO = { name: "Bruno Teste", avatarSrc: avatarUrl("u-bruno") };
const CARLA = { name: "Carla Teste", avatarSrc: avatarUrl("u-carla") };
const DELIVERED_AT = spDate("2026-11-26", "21:52");
const CONFIRMED_AT = spDate("2026-11-26", "22:06");

function renderTimeline(
  props: Partial<Parameters<typeof DeliveryTimeline>[0]> = {},
) {
  return render(
    <DeliveryTimeline
      deliveredBy={BRUNO}
      deliveredAt={DELIVERED_AT}
      confirmedBy={null}
      confirmedAt={null}
      confirmationNote={null}
      {...props}
    />,
  );
}

const confirmed = {
  confirmedBy: CARLA,
  confirmedAt: CONFIRMED_AT,
} as const;

function avatars(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-slot="user-avatar"]'),
  );
}

describe("DeliveryTimeline", () => {
  it("aguardando: o passo de entrega com o texto e o recebimento tracejado com o texto de espera", () => {
    renderTimeline();

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0] as HTMLElement).getByText("Entregue")).toHaveClass(
      "font-mono",
      "uppercase",
    );
    expect(
      within(rows[0] as HTMLElement).getByText(
        "Entregue por Bruno Teste em 26/11/2026 às 21:52.",
      ),
    ).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getByText("Recebimento"),
    ).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getByText("Aguardando recebimento."),
    ).toHaveClass("text-muted-foreground");
    expect(screen.queryByText(/Recebido por/)).not.toBeInTheDocument();
  });

  it("aguardando: só um avatar (quem entregou), inclinado −4°", () => {
    renderTimeline();

    expect(avatars()).toHaveLength(1);
    expect(avatars()[0]?.style.transform).toBe("rotate(-4deg)");
    expect(avatars()[0]?.querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v1/u-bruno",
    );
  });

  it("confirmada: 'Recebido por {nome} em {data} às {hora}.' e o avatar de quem recebeu, inclinado +3°", () => {
    renderTimeline(confirmed);

    expect(
      screen.getByText("Recebido por Carla Teste em 26/11/2026 às 22:06."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Aguardando recebimento.")).not.toBeInTheDocument();
    expect(avatars()).toHaveLength(2);
    expect(avatars()[1]?.style.transform).toBe("rotate(3deg)");
    expect(avatars()[1]?.querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v1/u-carla",
    );
  });

  it("a observação do recebimento vai num bloco accent de raio 16, com o prefixo de sempre", () => {
    renderTimeline({ ...confirmed, confirmationNote: "Conferido com a doca norte." });

    expect(
      screen.getByText(
        "Observação do recebimento: Conferido com a doca norte.",
      ),
    ).toHaveClass("rounded-[16px]", "bg-accent", "whitespace-pre-wrap");
  });

  it("sem observação (nula ou vazia) não escreve o bloco", () => {
    const { unmount } = renderTimeline({ ...confirmed, confirmationNote: null });
    expect(screen.queryByText(/Observação do recebimento:/)).not.toBeInTheDocument();
    unmount();

    renderTimeline({ ...confirmed, confirmationNote: "" });
    expect(screen.queryByText(/Observação do recebimento:/)).not.toBeInTheDocument();
  });

  it("observação só existe com recebimento: aguardando ignora o texto", () => {
    renderTimeline({ confirmationNote: "Sobrou texto de uma passagem antiga" });

    expect(screen.queryByText(/Observação do recebimento:/)).not.toBeInTheDocument();
  });

  it("pessoa sem avatar (sem id): o marcador é um tile neutro, nunca um avatar vazio", () => {
    renderTimeline({
      ...confirmed,
      deliveredBy: { name: "Bruno Teste", avatarSrc: null },
      confirmedBy: { name: "Carla Teste", avatarSrc: null },
    });

    expect(avatars()).toHaveLength(0);
    expect(
      document.querySelectorAll('[data-slot="timeline-marker-fallback"]'),
    ).toHaveLength(2);
    expect(
      screen.getByText("Entregue por Bruno Teste em 26/11/2026 às 21:52."),
    ).toBeInTheDocument();
  });

  it("recebimento sem pessoa (removida): 'Recebido por — em …' e o tile neutro", () => {
    renderTimeline({ confirmedBy: null, confirmedAt: CONFIRMED_AT });

    expect(
      screen.getByText("Recebido por — em 26/11/2026 às 22:06."),
    ).toBeInTheDocument();
    expect(avatars()).toHaveLength(1);
  });

  it("a hora é a de São Paulo mesmo depois da meia-noite UTC", () => {
    renderTimeline({ deliveredAt: spDate("2026-11-26", "23:30") });

    expect(
      screen.getByText("Entregue por Bruno Teste em 26/11/2026 às 23:30."),
    ).toBeInTheDocument();
  });

  it("limite: nome de pessoa muito longo quebra linha dentro do rail", () => {
    const name = "Pessoa Com Um Nome Extremamente Comprido Sem Espaços".replace(
      / /g,
      "",
    ).repeat(3);
    renderTimeline({ deliveredBy: { name, avatarSrc: null } });

    expect(
      screen.getByText(`Entregue por ${name} em 26/11/2026 às 21:52.`),
    ).toHaveClass("break-words");
  });

  it("é uma lista ordenada de dois passos e usa só tokens de cor", () => {
    const { container } = renderTimeline(confirmed);

    expect(screen.getByRole("list").tagName).toBe("OL");
    expect(container.innerHTML).not.toMatch(
      /\b(?:text|bg|border)-(?:red|green|blue|yellow|orange|amber|slate|gray)-\d/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/DeliveryTimeline.test.tsx`
  · Expected: FAIL com "Failed to resolve import "./DeliveryTimeline"".

- [ ] **Step 3: Implementar**

Crie `src/components/passagens/DeliveryTimeline.tsx`:

```tsx
import { cn } from "cn";
import { Clock } from "lucide-react";
import type { ReactNode } from "react";

import { DashedTile } from "@/components/app-shell/DashedTile";
import { TimelineStep } from "@/components/app-shell/TimelineStep";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";

// Quem aparece na linha do tempo: o nome sempre; o avatar só quando a pessoa tem id (a
// rota `/api/avatar/v1/<id>`, PD-E1). Id nulo nunca vira semente vazia: sem `avatarSrc`, o
// marcador é um tile neutro.
export type TimelinePerson = { name: string; avatarSrc: string | null };

// Inclinação por posição (T18): −4° quem entregou, +3° quem recebeu.
const DELIVERED_TILT = -4;
const CONFIRMED_TILT = 3;

const LABEL_CLASS =
  "font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase text-muted-foreground";
const TEXT_CLASS = "text-[15px] leading-[1.4] break-words";

function PersonMarker({
  person,
  tilt,
}: {
  person: TimelinePerson | null;
  tilt: number;
}) {
  if (person?.avatarSrc) {
    return <UserAvatar src={person.avatarSrc} size={40} tilt={tilt} />;
  }
  return (
    <span
      aria-hidden="true"
      data-slot="timeline-marker-fallback"
      className="block size-10 flex-none rounded-[14px] bg-accent"
    />
  );
}

function StepText({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[3px] pt-0.5">
      {children}
    </div>
  );
}

// O rail "Entrega" do resumo (spec §6.3): dois passos, "Entregue" e "Recebimento". Sem recebimento,
// o segundo passo é o tile tracejado com o relógio e "Aguardando recebimento.". Servidor.
export function DeliveryTimeline({
  deliveredBy,
  deliveredAt,
  confirmedBy,
  confirmedAt,
  confirmationNote,
}: {
  deliveredBy: TimelinePerson;
  deliveredAt: Date;
  confirmedBy: TimelinePerson | null;
  confirmedAt: Date | null;
  confirmationNote: string | null;
}) {
  return (
    <ol className="flex flex-col">
      <TimelineStep
        className="gap-3 pb-[18px]"
        marker={<PersonMarker person={deliveredBy} tilt={DELIVERED_TILT} />}
      >
        <StepText>
          <span className={LABEL_CLASS}>Entregue</span>
          <span className={TEXT_CLASS}>
            {`Entregue por ${deliveredBy.name} em ${formatDateAtTimeBR(deliveredAt)}.`}
          </span>
        </StepText>
      </TimelineStep>
      <TimelineStep
        last
        className="gap-3"
        marker={
          confirmedAt === null ? (
            <DashedTile
              size={40}
              radius={14}
              className="grid place-items-center text-muted-foreground"
            >
              <Clock aria-hidden="true" strokeWidth={2.4} className="size-4" />
            </DashedTile>
          ) : (
            <PersonMarker person={confirmedBy} tilt={CONFIRMED_TILT} />
          )
        }
      >
        <StepText>
          <span className={LABEL_CLASS}>Recebimento</span>
          {confirmedAt === null ? (
            <span className={cn(TEXT_CLASS, "text-muted-foreground")}>
              Aguardando recebimento.
            </span>
          ) : (
            <span className={TEXT_CLASS}>
              {`Recebido por ${confirmedBy?.name ?? "—"} em ${formatDateAtTimeBR(confirmedAt)}.`}
            </span>
          )}
          {confirmedAt !== null && confirmationNote ? (
            <span className="mt-1.5 rounded-[16px] bg-accent px-3.5 py-2.5 text-[14px] leading-[1.45] break-words whitespace-pre-wrap">
              {`Observação do recebimento: ${confirmationNote}`}
            </span>
          ) : null}
        </StepText>
      </TimelineStep>
    </ol>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/DeliveryTimeline.test.tsx`
  · Expected: PASS.

#### 16.2 `CorrectionsTimeline` sobre o `TimelineStep`

- [ ] **Step 5: Escrever o teste que falha**

Substitua `src/components/passagens/CorrectionsTimeline.test.tsx` inteiro (os cinco casos de comportamento de hoje continuam; o
"visual do handoff" vira o do novo desenho):

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SummaryCorrection } from "@/features/handovers/summary";
import { avatarUrl } from "@/lib/avatarUrl";
import { spDate } from "../../../test/clock";
import {
  CorrectionsTimeline,
  type TimelineCorrection,
} from "./CorrectionsTimeline";

function correction(
  overrides: Partial<TimelineCorrection> = {},
): TimelineCorrection {
  const base: SummaryCorrection = {
    id: "c-1",
    field: "item_quantity",
    itemName: "Rede de proteção",
    oldValue: "3",
    newValue: "5",
    reason: "Contagem refeita com a doca",
    correctedByName: "Ana Teste",
    correctedById: "u-ana",
    correctedAt: spDate("2026-11-21", "09:30"),
  };
  return { ...base, avatarSrc: avatarUrl("u-ana"), ...overrides };
}

describe("CorrectionsTimeline — visual do handoff", () => {
  it("o antigo vem riscado, depois a seta e o novo em peso 600", () => {
    const { container } = render(
      <CorrectionsTimeline corrections={[correction()]} />,
    );

    const row = screen.getByRole("listitem");
    const old = within(row).getByText("3");
    const next = within(row).getByText("5");
    expect(old.tagName).toBe("DEL");
    expect(old).toHaveClass("line-through", "text-muted-foreground");
    expect(next.tagName).toBe("INS");
    expect(next).toHaveClass("font-semibold", "no-underline");
    expect(
      old.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const arrow = container.querySelector("li svg");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("o marcador é o avatar de 36 de quem corrigiu, inclinado −3°", () => {
    render(<CorrectionsTimeline corrections={[correction()]} />);

    const avatar = document.querySelector<HTMLElement>(
      '[data-slot="user-avatar"]',
    );
    expect(avatar).not.toBeNull();
    expect(avatar?.style.transform).toBe("rotate(-3deg)");
    expect(avatar?.querySelector("img")).toHaveAttribute(
      "src",
      "/api/avatar/v1/u-ana",
    );
  });

  it("sem avatar (pessoa sem id ou entrada antiga): a moldura neutra de sempre, nunca um avatar vazio", () => {
    render(
      <CorrectionsTimeline corrections={[correction({ avatarSrc: null })]} />,
    );

    expect(document.querySelector('[data-slot="user-avatar"]')).toBeNull();
    expect(
      document.querySelector('[data-slot="timeline-marker-fallback"]'),
    ).toHaveClass("size-9", "rounded-[12px]", "bg-frame");
  });

  it("sem a prop avatarSrc também usa a moldura neutra (o tipo a deixa opcional)", () => {
    const { avatarSrc: _unused, ...withoutAvatar } = correction();
    render(<CorrectionsTimeline corrections={[withoutAvatar]} />);

    expect(
      document.querySelector('[data-slot="timeline-marker-fallback"]'),
    ).not.toBeNull();
  });

  it("o rótulo é Satoshi 700 16 e a linha do autor, mono 12", () => {
    render(<CorrectionsTimeline corrections={[correction()]} />);

    expect(screen.getByText("Rede de proteção: quantidade")).toHaveClass(
      "font-heading",
      "text-[16px]",
      "font-bold",
    );
    expect(
      screen.getByText("Ana Teste · 21/11/2026, 09:30"),
    ).toHaveClass("font-mono", "text-[12px]", "text-muted-foreground");
  });
});

describe("CorrectionsTimeline", () => {
  it("mostra campo, antigo → novo, motivo, quem e quando", () => {
    render(<CorrectionsTimeline corrections={[correction()]} />);

    const row = screen.getByRole("listitem");
    expect(
      within(row).getByText("Rede de proteção: quantidade"),
    ).toBeInTheDocument();
    expect(within(row).getByText("3")).toBeInTheDocument();
    expect(within(row).getByText("5")).toBeInTheDocument();
    expect(
      within(row).getByText("Motivo: Contagem refeita com a doca"),
    ).toBeInTheDocument();
    expect(
      within(row).getByText("Ana Teste · 21/11/2026, 09:30"),
    ).toBeInTheDocument();
  });

  it("valor vazio aparece como (vazio)", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({
            field: "occurrences_text",
            itemName: null,
            oldValue: "",
            newValue: "Rampa parada por 40 minutos por causa do vento.",
          }),
        ]}
      />,
    );

    expect(screen.getByText("Ocorrências do turno")).toBeInTheDocument();
    expect(screen.getByText("(vazio)")).toHaveClass("line-through");
    expect(
      screen.getByText("Rampa parada por 40 minutos por causa do vento."),
    ).toBeInTheDocument();
  });

  it("texto de várias linhas mantém as quebras nos dois lados (pre-wrap) e quebra palavra longa", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({
            field: "next_shift_text",
            itemName: null,
            oldValue: "Conferir as capas da posição 6.\nRepor stretch no box 2.",
            newValue: "Conferir as capas da posição 6.",
          }),
        ]}
      />,
    );

    const old = screen.getByText(/Repor stretch no box 2\./);
    expect(old).toHaveClass("whitespace-pre-wrap", "break-words");
    expect(old.textContent).toBe(
      "Conferir as capas da posição 6.\nRepor stretch no box 2.",
    );
  });

  it("usa o rótulo do texto do próximo turno e o da observação do item", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({
            id: "c-2",
            field: "next_shift_text",
            itemName: null,
            oldValue: "a",
            newValue: "b",
          }),
          correction({
            id: "c-3",
            field: "item_note",
            oldValue: "",
            newValue: "Uma com defeito",
          }),
        ]}
      />,
    );

    expect(screen.getByText("Fica para o próximo turno")).toBeInTheDocument();
    expect(
      screen.getByText("Rede de proteção: observação"),
    ).toBeInTheDocument();
  });

  it("é uma lista ordenada e mantém a ordem recebida", () => {
    render(
      <CorrectionsTimeline
        corrections={[
          correction({ id: "c-1", reason: "Primeira" }),
          correction({ id: "c-2", reason: "Segunda" }),
        ]}
      />,
    );

    const reasons = screen
      .getAllByRole("listitem")
      .map((row) => within(row).getByText(/^Motivo: /).textContent);
    expect(reasons).toEqual(["Motivo: Primeira", "Motivo: Segunda"]);
    expect(screen.getByRole("list").tagName).toBe("OL");
  });

  it("não escreve nada sem correções", () => {
    const { container } = render(<CorrectionsTimeline corrections={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/CorrectionsTimeline.test.tsx`
  · Expected: FAIL ("Unable to find an element with the text: 3" dentro do item: o texto de hoje é um só, `3 → 5`).

- [ ] **Step 7: Implementar**

Substitua `src/components/passagens/CorrectionsTimeline.tsx` inteiro:

```tsx
import { ArrowRight } from "lucide-react";

import { TimelineStep } from "@/components/app-shell/TimelineStep";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import {
  correctionFieldLabel,
  displayCorrectionValue,
} from "@/features/handovers/diff";
import type { SummaryCorrection } from "@/features/handovers/summary";
import { formatDateTimeBR } from "@/lib/dateTime";

// A correção como a tela a desenha: o `avatarSrc` (a rota `/api/avatar/v1/<id>` de quem
// corrigiu, PD-E1) é montado por quem usa; sem ele o marcador é a moldura neutra.
export type TimelineCorrection = SummaryCorrection & {
  avatarSrc?: string | null;
};

// Inclinação por posição (T18): −3° nas correções.
const CORRECTION_TILT = -3;

function Marker({ src }: { src: string | null | undefined }) {
  if (src) return <UserAvatar src={src} size={36} tilt={CORRECTION_TILT} />;
  return (
    <span
      aria-hidden="true"
      data-slot="timeline-marker-fallback"
      className="block size-9 flex-none rounded-[12px] bg-frame p-0.5"
    >
      <span className="block size-full rounded-[10px] bg-accent" />
    </span>
  );
}

// Linha do tempo (dado ordenado no tempo não é tabela): uma entrada por campo. O valor antigo
// vem riscado, a seta e o novo em peso 600; o texto de várias linhas mantém as quebras.
export function CorrectionsTimeline({
  corrections,
}: {
  corrections: readonly TimelineCorrection[];
}) {
  if (corrections.length === 0) return null;

  return (
    <ol className="flex flex-col">
      {corrections.map((correction, index) => (
        <TimelineStep
          key={correction.id}
          marker={<Marker src={correction.avatarSrc} />}
          last={index === corrections.length - 1}
          className={index === corrections.length - 1 ? "gap-3.5" : "gap-3.5 pb-4"}
        >
          <div className="flex min-w-0 flex-col gap-1 pt-0.5">
            <span className="font-heading text-[16px] leading-[1.3] font-bold">
              {correctionFieldLabel(correction.field, correction.itemName)}
            </span>
            <span className="flex flex-wrap items-center gap-2 text-[15px] leading-[1.4]">
              <del className="min-w-0 break-words whitespace-pre-wrap text-muted-foreground line-through">
                {displayCorrectionValue(correction.oldValue)}
              </del>
              <ArrowRight
                aria-hidden="true"
                strokeWidth={2.4}
                className="size-3.5 flex-none text-muted-foreground"
              />
              <ins className="min-w-0 font-semibold break-words whitespace-pre-wrap no-underline">
                {displayCorrectionValue(correction.newValue)}
              </ins>
            </span>
            <span className="text-[14px] leading-[normal] text-muted-foreground">
              {`Motivo: ${correction.reason}`}
            </span>
            <span className="font-mono text-[12px] leading-[normal] text-muted-foreground">
              {`${correction.correctedByName} · ${formatDateTimeBR(correction.correctedAt)}`}
            </span>
          </div>
        </TimelineStep>
      ))}
    </ol>
  );
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/CorrectionsTimeline.test.tsx`
  · Expected: PASS.

#### 16.3 `ConfirmReceiptForm`: divisória, campo `surface` e `Check`

- [ ] **Step 9: Escrever o teste que falha**

Em `src/components/passagens/ConfirmReceiptForm.test.tsx`, troque o bloco "visual do handoff" inteiro:

old_string:

```tsx
describe("ConfirmReceiptForm — visual do handoff", () => {
  it("usa o botão de 56px e a textarea em superfície de 84px", () => {
    render(<ConfirmReceiptForm id="h1" />);
    expect(
      screen.getByRole("button", { name: "Confirmar recebimento" }),
    ).toHaveClass("h-14", "rounded-full", "font-heading", "font-bold");
    expect(
      screen.getByRole("textbox", {
        name: "Observação do recebimento (opcional)",
      }),
    ).toHaveClass("min-h-21", "rounded-[18px]", "bg-accent");
  });

  it("a observação tem 16px em todos os breakpoints", () => {
    render(<ConfirmReceiptForm id="h1" />);
    const field = screen.getByRole("textbox", {
      name: "Observação do recebimento (opcional)",
    });
    expect(field).toHaveClass("text-base", "md:text-base");
    expect(field).not.toHaveClass("text-[15px]");
  });
});
```

new_string:

```tsx
describe("ConfirmReceiptForm — visual do handoff", () => {
  it("usa o botão de 56px com o ícone de check e a textarea de 84px mínimos, raio 18, três linhas", () => {
    render(<ConfirmReceiptForm id="h1" />);
    const button = screen.getByRole("button", {
      name: "Confirmar recebimento",
    });
    expect(button).toHaveClass(
      "h-14",
      "rounded-full",
      "font-heading",
      "font-bold",
    );
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const field = noteField();
    expect(field).toHaveClass("min-h-21", "rounded-[18px]");
    expect(field).toHaveAttribute("rows", "3");
    expect(field).toHaveAttribute("maxlength", "500");
  });

  it("a observação não herda o md:text-sm da textarea comum (16px em todas as larguras: a prova do estilo calculado é do E2E)", () => {
    render(<ConfirmReceiptForm id="h1" />);

    expect(noteField()).not.toHaveClass("md:text-sm");
    expect(noteField()).not.toHaveClass("text-[15px]");
  });

  it("o formulário abre com a divisória de cima, separando-o da linha do tempo", () => {
    const { container } = render(<ConfirmReceiptForm id="h1" />);

    expect(container.querySelector("form")).toHaveClass("border-t", "pt-[18px]");
  });

  it("enquanto confirma, o botão mantém o ícone e troca o texto", async () => {
    mocks.confirmHandoverAction.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    render(<ConfirmReceiptForm id={HANDOVER_ID} />);

    await user.click(submit());

    await waitFor(() => expect(submit()).toHaveTextContent("Confirmando…"));
    expect(submit().querySelector("svg")).not.toBeNull();
  });
});
```

(o `mocks.confirmHandoverAction` do último teste fica zerado pelo `beforeEach` do `describe("ConfirmReceiptForm")`; para este
`describe`, que fica antes dele, a função `vi.fn()` já existe, e a promessa que nunca resolve não vaza: o arquivo termina
depois dela. Se o Biome apontar o teste como dependente de ordem, mova-o para dentro do `describe("ConfirmReceiptForm")`.)

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/ConfirmReceiptForm.test.tsx`
  · Expected: FAIL ("expected element to have class: border-t, pt-[18px]" e `svg` nulo no botão).

- [ ] **Step 11: Implementar**

Em `src/components/passagens/ConfirmReceiptForm.tsx` (a lógica de envio não muda):

1. Imports: some o `Check`.

old_string:

```tsx
import { type FormEvent, useId, useState } from "react";
```

new_string:

```tsx
import { Check } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
```

2. O `return` inteiro (do `const noteError` até o fim do componente):

old_string:

```tsx
  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup className="gap-2.5">
        <Field data-invalid={noteError ? true : undefined}>
          <FieldLabel
            htmlFor={`${uid}-note`}
            className="text-[14px] font-semibold"
          >
            Observação do recebimento (opcional)
          </FieldLabel>
          <Textarea
            id={`${uid}-note`}
            maxLength={CONFIRMATION_NOTE_MAX_LENGTH}
            className="min-h-21 rounded-[18px] bg-accent dark:bg-accent dark:disabled:bg-accent p-3.5 text-base md:text-base leading-[1.5] outline-none"
            value={note}
```

new_string:

```tsx
  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border-t pt-[18px]"
    >
      <FieldGroup className="gap-2.5">
        <Field data-invalid={noteError ? true : undefined}>
          <FieldLabel
            htmlFor={`${uid}-note`}
            className="text-[14px] font-semibold"
          >
            Observação do recebimento (opcional)
          </FieldLabel>
          <Textarea
            id={`${uid}-note`}
            variant="surface"
            rows={3}
            maxLength={CONFIRMATION_NOTE_MAX_LENGTH}
            className="min-h-21 rounded-[18px] px-3.5 py-3 leading-[1.5]"
            value={note}
```

old_string:

```tsx
          disabled={pending}
        >
          {pending ? "Confirmando…" : "Confirmar recebimento"}
        </Button>
```

new_string:

```tsx
          disabled={pending}
        >
          <Check aria-hidden="true" strokeWidth={2.6} />
          {pending ? "Confirmando…" : "Confirmar recebimento"}
        </Button>
```

- [ ] **Step 12: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/ConfirmReceiptForm.test.tsx`
  · Expected: PASS (os 10 testes de hoje, com os dois de classe reescritos, e os 2 novos).

#### 16.4 `HandoverDetail`: o rail "Entrega" e as correções em cartão

- [ ] **Step 13: Escrever os testes que falham**

Em `src/components/passagens/HandoverDetail.test.tsx`, acrescente um `describe` **dentro** do `describe("HandoverDetail", …)`, logo
depois do `describe("cartão do setor, aviso e seções em cartão (Task 15)", …)` (a âncora é o fim do arquivo):

old_string:

```tsx
      await expect(
        HandoverDetail({ id, searchParams: Promise.resolve({}) }),
      ).rejects.toBe(NOT_FOUND);
    });
  });
});
```

(esse trecho final aparece só no último teste do bloco da Task 15, que termina o arquivo; se o `Edit` recusar por haver mais
de uma ocorrência, inclua na âncora a linha `name: "Diego Teste",` que vem antes.)

new_string:

```tsx
      await expect(
        HandoverDetail({ id, searchParams: Promise.resolve({}) }),
      ).rejects.toBe(NOT_FOUND);
    });
  });

  describe("rail 'Entrega' e correções (Task 16)", () => {
    const railOf = () => {
      const found = document.querySelector<HTMLElement>('[data-slot="rail"]');
      if (!found) throw new Error("sem rail");
      return found;
    };
    const avatarSources = (root: ParentNode) =>
      Array.from(
        root.querySelectorAll<HTMLImageElement>(
          '[data-slot="user-avatar"] img',
        ),
      ).map((img) => img.getAttribute("src"));

    it("entregue: o avatar de quem entregou vem da rota, e o recebimento espera no tile tracejado", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      expect(avatarSources(railOf())).toEqual([
        `/api/avatar/v1/${world.ana.id}`,
      ]);
      expect(
        within(railOf()).getByText("Aguardando recebimento."),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Recebido por/)).not.toBeInTheDocument();
    });

    it("confirmada: os dois avatares, quem entregou e depois quem recebeu, e a observação no bloco", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      expect(avatarSources(railOf())).toEqual([
        `/api/avatar/v1/${world.ana.id}`,
        `/api/avatar/v1/${world.bia.id}`,
      ]);
      expect(
        within(railOf()).getByText("Observação do recebimento: Tudo conferido"),
      ).toHaveClass("rounded-[16px]", "bg-accent");
    });

    it("as correções vão num cartão de raio 32 e cada uma traz o avatar de quem corrigiu", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      await insertHandoverCorrection(db, {
        handoverId: id,
        field: "item_quantity",
        itemId: world.nets.id,
        oldValue: "1",
        newValue: "2",
        reason: "Contagem refeita com a doca",
        correctedBy: world.admin.id,
        correctedAt: spDate("2026-11-20", "08:00"),
      });
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const section = screen
        .getByRole("heading", { name: "Correções" })
        .closest("section") as HTMLElement;
      expect(section).toHaveClass("rounded-[32px]", "bg-card");
      expect(avatarSources(section)).toEqual([
        `/api/avatar/v1/${world.admin.id}`,
      ]);
      expect(within(section).getByText("1")).toHaveClass("line-through");
      expect(within(section).getByText("2")).toBeInTheDocument();
      expect(avatarSources(railOf())).not.toContain(
        `/api/avatar/v1/${world.admin.id}`,
      );
    });

    it("quem entregou lê o aviso em bloco info, e o rail não tem o formulário de confirmar", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAna);

      await renderDetail(id);

      expect(
        within(railOf()).getByText(
          "Você entregou este turno. Outra pessoa do setor confirma o recebimento.",
        ),
      ).toHaveClass("rounded-[16px]", "bg-info", "text-info-foreground");
      expect(
        within(railOf()).queryByRole("textbox"),
      ).not.toBeInTheDocument();
    });

    it("o formulário de confirmar fica dentro do rail, depois da linha do tempo", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      mocks.requireUser.mockResolvedValue(world.asBia);

      await renderDetail(id);

      const field = within(railOf()).getByRole("textbox", {
        name: "Observação do recebimento (opcional)",
      });
      const timeline = within(railOf()).getByRole("list");
      expect(
        timeline.compareDocumentPosition(field) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("as ações são pílulas de 44 no rail e 'Ver todas as passagens' é o texto de baixo", async () => {
      const world = await seed();
      const id = await confirmedHandover(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      const correct = within(railOf()).getByRole("link", {
        name: "Corrigir com motivo",
      });
      expect(correct).toHaveClass("h-11", "rounded-full", "bg-accent");
      expect(correct).toHaveAttribute("href", `/passagens/${id}?editar=1`);
      const all = within(railOf()).getByRole("link", {
        name: "Ver todas as passagens",
      });
      expect(all).toHaveClass("h-11", "text-muted-foreground");
      expect(all).not.toHaveClass("bg-accent");
      expect(
        correct.compareDocumentPosition(all) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("entregue, quem entregou: 'Corrigir' é uma pílula do rail; operador de outro turno não a vê", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);

      mocks.requireUser.mockResolvedValue(world.asAna);
      await renderDetail(id);
      expect(
        within(railOf()).getByRole("link", { name: "Corrigir" }),
      ).toHaveClass("bg-accent");
    });

    it("setor inativo: o rail só tem a linha do tempo e 'Ver todas as passagens' (nada de escrita)", async () => {
      const world = await seed();
      const id = await deliveredHandover(world);
      await db
        .update(sector)
        .set({ active: false })
        .where(eq(sector.id, world.sector.id));
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id);

      const links = within(railOf())
        .getAllByRole("link")
        .map((link) => link.textContent);
      expect(links).toEqual(["Ver todas as passagens"]);
      expect(within(railOf()).queryByRole("textbox")).not.toBeInTheDocument();
      expect(within(railOf()).queryByRole("button")).not.toBeInTheDocument();
      expect(
        within(railOf()).getByText("Aguardando recebimento."),
      ).toBeInTheDocument();
    });
  });
});
```

- [ ] **Step 14: Rodar e ver falhar** — Run: `bunx vitest run src/components/passagens/HandoverDetail.test.tsx`
  · Expected: FAIL nos testes novos ("expected [] to deeply equal ['/api/avatar/v1/…']": o rail de hoje não tem avatares).

- [ ] **Step 15: Implementar**

(a) Imports de `src/components/passagens/HandoverDetail.tsx`, em `Edit`s pequenos (âncoras de uma linha, únicas):

1. old: `import { cn } from "cn";` → new:

```tsx
import { cn } from "cn";
import { PencilLine } from "lucide-react";
```

2. old: `import { getHandoverSummary } from "@/features/handovers/summary";` → new:

```tsx
import {
  getHandoverSummary,
  type HandoverSummary,
} from "@/features/handovers/summary";
```

3. old (no import de `saoPaulo`): a linha `  formatDateAtTimeBR,` (com o `\n` do fim) → new: vazio (o `formatDateAtTimeBR` agora é
   do `DeliveryTimeline`; o `HandoverDetail` não o usa mais).

4. old: `import { requireUser } from "@/lib/auth/session";` → new:

```tsx
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";
```

5. old: `import { CorrectionsTimeline } from "./CorrectionsTimeline";` → new:

```tsx
import { CorrectionsTimeline } from "./CorrectionsTimeline";
import { DeliveryTimeline, type TimelinePerson } from "./DeliveryTimeline";
```

(b) O resumo troca de novo pela cauda, com o mesmo script do Task 15 (`.git/sdd/visual-passagem-de-turno/splice-handover-detail.mjs`,
já gravado). Grave com Write `.git/sdd/visual-passagem-de-turno/tail-task-16.tsx`. Diferenças para a cauda da Task 15: o `rail` é o
componente `DeliveryRail` (linha do tempo com avatares, aviso e ações novos), as correções ganham o cartão e o avatar, e o
`DeliveryRail`, as duas classes das ações e o `timelinePerson` moram depois do `HandoverDetail`, no nível do módulo:

```tsx
  // Setor inativo é só leitura (P37): nenhuma ação de escrita é oferecida.
  const writable = summary.sectorActive;
  // As abertas NA ENTREGA (D-F4-2): o retrato do instante `delivered_at`, com o
  // status daquele instante calculado pelos eventos. Só aqui (resumo): o
  // formulário de edição e a correção não mostram a seção.
  const openAtDelivery =
    summary.deliveredAt === null
      ? null
      : await listOpenRequestsAtDelivery(db, actor, {
          sectorId: summary.ref.sectorId,
          deliveredAt: summary.deliveredAt,
        });
  const hasHighlighted =
    summary.highlighted.controls.length > 0 ||
    summary.highlighted.stock.length > 0;
  const nextShiftEmpty = summary.nextShiftText === "";
  // O avatar de cada correção é a rota de quem corrigiu (PD-E1): o id vem do `innerJoin` com o
  // usuário, então nunca é nulo aqui.
  const corrections = summary.corrections.map((correction) => ({
    ...correction,
    avatarSrc: avatarUrl(correction.correctedById),
  }));

  return (
    <div className="flex flex-col gap-8">
      <PageHero
        title="Passagem de turno"
        subtitle={`${summary.sectorName} · ${summary.shiftName} · ${formatDateBR(summary.ref.operationalDate)}`}
        backHref="/passagens"
        backLabel="Passagens"
      />
      <RailLayout
        railBelow="stack"
        rail={<DeliveryRail summary={summary} writable={writable} />}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <HandoverSummaryCard summary={summary} />

          {!writable && <ReadOnlySectorNotice />}

          <section
            aria-labelledby="next-shift-heading"
            className="flex flex-col gap-2.5 rounded-[32px] bg-highlight px-8 py-7 text-on-pastel max-md:p-5.5"
          >
            <h2
              id="next-shift-heading"
              className="font-heading text-[26px] leading-none font-black tracking-[-0.025em] max-md:text-[22px]"
            >
              Fica para o próximo turno
            </h2>
            <p
              className={cn(
                "rounded-[22px] bg-on-pastel-soft px-[22px] py-5 text-[16px] leading-[1.55] text-pretty",
                nextShiftEmpty
                  ? "text-on-highlight-soft"
                  : "whitespace-pre-wrap",
              )}
            >
              {nextShiftEmpty
                ? "Nada registrado para o próximo turno."
                : summary.nextShiftText}
            </p>
          </section>

          {openAtDelivery && (
            <OpenRequestsAtDeliverySection
              data={openAtDelivery}
              allHref={requestsHref(
                isAdmin(actor) ? summary.ref.sectorId : null,
              )}
            />
          )}

          <SummaryItemList
            title="Controles"
            items={summary.highlighted.controls}
          />
          <SummaryItemList title="Estoque" items={summary.highlighted.stock} />
          {!hasHighlighted && (
            <p className="px-1 text-muted-foreground">
              Nenhum item com valor ou observação.
            </p>
          )}
          <ZeroedItems
            count={summary.zeroed.count}
            items={summary.zeroed.items}
          />

          <section
            aria-labelledby="occurrences-heading"
            className="flex flex-col gap-2.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
          >
            <h2
              id="occurrences-heading"
              className="font-heading text-[20px] leading-[normal] font-bold"
            >
              Ocorrências do turno
            </h2>
            {summary.occurrencesText === "" ? (
              <p className="text-[16px] leading-[1.55] text-muted-foreground">
                Nenhuma ocorrência registrada.
              </p>
            ) : (
              <p className="whitespace-pre-wrap text-[16px] leading-[1.55]">
                {summary.occurrencesText}
              </p>
            )}
          </section>

          {corrections.length > 0 && (
            <section
              aria-labelledby="corrections-heading"
              className="flex flex-col gap-4 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
            >
              <h2
                id="corrections-heading"
                className="font-heading text-[20px] leading-[normal] font-bold"
              >
                Correções
              </h2>
              <CorrectionsTimeline corrections={corrections} />
            </section>
          )}
        </div>
      </RailLayout>
    </div>
  );
}

// Pílula de 44 em `accent` ("Corrigir", "Corrigir com motivo"). O `surface` traz `bg-card`, que
// no cartão do rail some: o `bg-accent` vem depois. Sem `dark:` na base do `surface`, então o
// `bg-accent` vence nos dois temas.
const ACTION_PILL_CLASS = cn(
  buttonVariants({ variant: "surface", size: "lg" }),
  "gap-2 border-0 bg-accent pr-[18px] pl-3.5 font-heading text-[15px] leading-[normal] font-bold hover:bg-accent hover:brightness-95 dark:hover:brightness-110 [&_svg:not([class*='size-'])]:size-[15px]",
);

// "Ver todas as passagens": texto em `muted-foreground`, 44 de altura, sem fundo. O `ghost` tem
// `dark:hover:bg-accent/50`: o `dark:hover:bg-transparent` repete a variante para vencê-lo.
const TEXT_LINK_CLASS = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "border-0 px-3.5 font-heading text-[15px] leading-[normal] font-bold text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent",
);

// Id nulo (pessoa removida) nunca vira semente: sem avatar, o marcador é o tile neutro.
function timelinePerson(name: string | null, id: string | null): TimelinePerson {
  return { name: name ?? "—", avatarSrc: id === null ? null : avatarUrl(id) };
}

// O rail "Entrega" (spec §6.3): a linha do tempo, o formulário de confirmar (quem pode) ou o
// aviso de quem entregou, e as ações. Setor inativo: só a linha do tempo e o link de saída.
function DeliveryRail({
  summary,
  writable,
}: {
  summary: HandoverSummary;
  writable: boolean;
}) {
  const { capabilities } = summary;
  return (
    <section
      aria-labelledby="delivery-heading"
      className="flex flex-col gap-4.5 rounded-[28px] bg-card p-6"
    >
      <h2
        id="delivery-heading"
        className="font-heading text-[20px] leading-[normal] font-bold"
      >
        Entrega
      </h2>
      {summary.deliveredAt && (
        <DeliveryTimeline
          deliveredBy={timelinePerson(
            summary.deliveredByName,
            summary.deliveredById,
          )}
          deliveredAt={summary.deliveredAt}
          confirmedBy={
            summary.confirmedAt === null
              ? null
              : timelinePerson(summary.confirmedByName, summary.confirmedById)
          }
          confirmedAt={summary.confirmedAt}
          confirmationNote={summary.confirmationNote}
        />
      )}
      {writable && capabilities.canConfirm && (
        <ConfirmReceiptForm id={summary.id} />
      )}
      {writable &&
        summary.status === "delivered" &&
        !capabilities.canConfirm && (
          <p className="rounded-[16px] bg-info px-3.5 py-3 text-[14px] leading-[1.45] text-info-foreground">
            Você entregou este turno. Outra pessoa do setor confirma o
            recebimento.
          </p>
        )}
      <div className="flex flex-wrap gap-2">
        {writable &&
          summary.status === "delivered" &&
          capabilities.canEditDirectly && (
            <Link
              href={handoverHref(summary.id, { edit: true })}
              className={ACTION_PILL_CLASS}
            >
              <PencilLine aria-hidden="true" strokeWidth={2.4} />
              Corrigir
            </Link>
          )}
        {writable && capabilities.canCorrectWithReason && (
          <Link
            href={handoverHref(summary.id, { edit: true })}
            className={ACTION_PILL_CLASS}
          >
            <PencilLine aria-hidden="true" strokeWidth={2.4} />
            Corrigir com motivo
          </Link>
        )}
        <Link href="/passagens" className={TEXT_LINK_CLASS}>
          Ver todas as passagens
        </Link>
      </div>
    </section>
  );
}
```

Aplique: `node .git/sdd/visual-passagem-de-turno/splice-handover-detail.mjs .git/sdd/visual-passagem-de-turno/tail-task-16.tsx`
· Expected: `ok: src/components/passagens/HandoverDetail.tsx (cauda de …)`. Confira: `grep -n "formatDateAtTimeBR\|HandoverStatusBadge" src/components/passagens/HandoverDetail.tsx`
· Expected: nenhuma linha.

- [ ] **Step 16: Rodar e ver passar** — Run: `bunx vitest run src/components/passagens/HandoverDetail.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx`
  · Expected: PASS (os de hoje, os 11 da Task 15 e os 8 novos).

#### 16.5 E2E, registro, verificação e commit

- [ ] **Step 17: Ajustar o E2E que passa a achar duas linhas**

Em `e2e/passagem.spec.ts` as linhas `await expect(text(page, "Aguardando recebimento")).toBeVisible();` (cenários (a), depois de
entregar, e (b), no resumo; localize por esse texto, os números de linha mudam) viram, nas duas ocorrências (`replace_all`):

old_string:

```ts
  await expect(text(page, "Aguardando recebimento")).toBeVisible();
```

new_string:

```ts
  await expect(
    text(page, "Aguardando recebimento", { exact: true }),
  ).toBeVisible();
```

(`exact` acha só o bloco do cartão do setor; "Aguardando recebimento." da linha do tempo tem o ponto final. O E2E não roda aqui: o
controlador o roda no C2.)

- [ ] **Step 18: Registrar no `ui-registry.md` (mesmo commit)**

Grave com Write `.git/sdd/visual-passagem-de-turno/registry-task-16.mjs` e rode **uma vez**:

```js
import { readFileSync, writeFileSync } from "node:fs";

import { editRegistryEntry } from "../../../scripts/visual/docs.mjs";

const file = new URL("../../../.context/ui-registry.md", import.meta.url);
let text = readFileSync(file, "utf8");

/** [componente, operação, a, b] */
const edits = [
  [
    "CorrectionsTimeline",
    "troca",
    "marcador de 36px (moldura `bg-frame`/raio 12, bloco interno `bg-accent`/raio 10) com divisória vertical entre entradas",
    "`TimelineStep` com o avatar de 36px de quem corrigiu (`avatarSrc`, rota `/api/avatar/v1/<id>`, inclinado −3°; sem `avatarSrc`, a moldura neutra `bg-frame` com bloco `bg-accent`) e a divisória vertical do `TimelineStep`",
  ],
  [
    "CorrectionsTimeline",
    "troca",
    "`antigo → novo` em 15px (`(vazio)` para texto vazio)",
    "o valor antigo riscado (`<del>`, `muted-foreground`), `ArrowRight` e o novo em peso 600 (`<ins>`), em 15px com as quebras de linha preservadas (`(vazio)` para texto vazio)",
  ],
  [
    "CorrectionsTimeline",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 16): vira lista sobre o `TimelineStep`, com avatar por correção (`TimelineCorrection = SummaryCorrection & { avatarSrc?: string | null }`) e o antigo riscado; o `HandoverDetail` o põe num cartão de raio 32 e monta o `avatarSrc` com `avatarUrl(correctedById)`.",
  ],
  [
    "ConfirmReceiptForm",
    "troca",
    "Hotfix: a textarea tem `bg-accent` e 16px (`text-base md:text-base`).",
    "A textarea é `Textarea variant=\"surface\"` (16px em todas as larguras, `rows={3}`, mínimo de 84, raio 18); o formulário abre com a divisória `border-t` (18px de respiro) e o botão leva o ícone `Check`.",
  ],
  [
    "ConfirmReceiptForm",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 16): `Textarea variant=\"surface\"` no lugar das classes do hotfix (`bg-accent`, `dark:bg-accent`, `md:text-base`), divisória de cima e `Check` no botão; lógica, validação e mensagens iguais.",
  ],
  [
    "HandoverDetail",
    "historico",
    "2026-12-01 — visual refeito de Passagem de turno (Task 16): o rail \"Entrega\" é o `DeliveryRail` (`DeliveryTimeline` com os avatares da rota, o `ConfirmReceiptForm` ou o aviso em bloco `info`, e as ações em pílulas de 44 `accent` + \"Ver todas as passagens\" em texto); as \"Correções\" ganham cartão de raio 32 e o avatar de quem corrigiu. O `HandoverStatusBadge` sai do resumo (o histórico e o dashboard o seguem usando).",
  ],
];

for (const [name, op, a, b] of edits) {
  text = editRegistryEntry(text, name, op, a, b);
}

const entry = `

### DeliveryTimeline
- **Status:** ✅ pronto (2026-12-01)
- **Local:** \`src/components/passagens/DeliveryTimeline.tsx\` (server-safe)
- **Propósito:** os dois passos do rail "Entrega" do resumo: quem entregou e o recebimento.
- **Como funciona:** \`<ol>\` de dois \`TimelineStep\`, cada um com o rótulo mono 11 em caixa alta ("Entregue", "Recebimento") e o texto em 15px (\`break-words\`): "Entregue por {nome} em {dd/mm/aaaa} às {HH:mm}." (avatar de 40 inclinado −4°) e "Recebido por {nome} em … às …." (avatar de 40 a +3°) com a observação do recebimento num bloco \`bg-accent\` de raio 16 ("Observação do recebimento: …"). Sem recebimento: \`DashedTile\` de 40 (raio 14) com \`Clock\` e "Aguardando recebimento." em \`muted-foreground\`; a observação só aparece com recebimento. \`TimelinePerson = { name, avatarSrc }\`: sem \`avatarSrc\` (id nulo) o marcador é um tile neutro \`bg-accent\`, nunca um avatar vazio; sem pessoa no recebimento, "Recebido por —". Hora de São Paulo (\`formatDateAtTimeBR\`). Sem movimento próprio (spec §4.5).
- **Usa:** \`TimelineStep\`, \`UserAvatar\` (40), \`DashedTile\`, \`formatDateAtTimeBR\`, tokens \`accent\`, \`muted-foreground\`.
- **Histórico:** 2026-12-01 — criado no visual refeito de Passagem de turno (Task 16); substitui a lista feita à mão dentro do \`HandoverDetail\`.
`;

writeFileSync(file, `${text.replace(/\s*$/, "")}${entry}`);
console.log("ok: ui-registry.md");
```

Run: `node .git/sdd/visual-passagem-de-turno/registry-task-16.mjs` · Expected: `ok: ui-registry.md` (mesma regra do Task 15 se uma `troca`
recusar). Depois: `bunx vitest run test/uiRegistryDoc.test.ts test/visual/docs.test.ts` · Expected: PASS.

- [ ] **Step 19: Verificação da tarefa** — Run: `bun run check-types` · Expected: sem erros (o `correctedById` do helper do
  `CorrectionsTimeline.test.tsx` e o `TimelineCorrection` fecham o tipo). Run: `bun run lint` · Expected: sem erros novos. Run:
  `bunx vitest run src/components/passagens src/components/solicitacoes src/app/rawColors.test.ts src/app/motionUsage.test.ts src/app/mutedBackground.test.ts test/uiRegistryDoc.test.ts`
  · Expected: PASS. Registre para o passe de pixel (o controlador roda): `resumo-aguardando`, `resumo-voce-entregou`,
  `resumo-confirmada`, `resumo-corrigida`, `resumo-inativo` e o par `demais-itens`, a 1440 e 390, nos dois temas, e a 1280 em
  `resumo-aguardando` e `resumo-corrigida`; o E2E (a) e (b) no C2.

- [ ] **Step 20: Commit** — Write em `.git/sdd/visual-passagem-de-turno/msg-task-16.txt`:

```
feat(passagens): rail Entrega com avatares e correções em linha do tempo

O rail do resumo vira o DeliveryTimeline: quem entregou e o recebimento
com avatar da rota, o tile tracejado enquanto aguarda, o formulário de
confirmar com divisória, campo surface e check, o aviso de quem entregou
em bloco info e as ações em pílulas de 44. As correções ganham cartão e
o avatar de quem corrigiu, com o valor antigo riscado. O E2E passa a
usar o texto exato de "Aguardando recebimento".

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/DeliveryTimeline.tsx src/components/passagens/DeliveryTimeline.test.tsx src/components/passagens/CorrectionsTimeline.tsx src/components/passagens/CorrectionsTimeline.test.tsx src/components/passagens/ConfirmReceiptForm.tsx src/components/passagens/ConfirmReceiptForm.test.tsx src/components/passagens/HandoverDetail.tsx src/components/passagens/HandoverDetail.test.tsx e2e/passagem.spec.ts .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-16.txt`
· Expected: o `pre-commit` e o `commit-msg` passam.

---

### Task 17: Corrigir (hero com contexto, leitura única do `?editar=1`)

**Spec:** §6.4, §5 · **Redator:** R8 · **Depende de:** T13, T15

**Files:**
- Modify: `src/components/passagens/HandoverDetail.tsx` (o `EditShell` usa o `PageHero`; o ramo `?editar=1` decide o modo antes do resumo)
- Modify: `src/components/passagens/HandoverDetail.edit.test.tsx` (espiões de leitura, helper de região, testes novos, um teste escopado por região)
- Modify: `.context/ui-registry.md` (`Histórico` datado do `HandoverDetail`, pelo `registry.mjs`)

**Interfaces:**
- Consumes: `PageHero` (`title`, `subtitle`, `context`, `backHref`, `backLabel`; já existe); `getHandoverFormStateById(db, actor, id)` (já existe); `RailLayout` com `data-slot="rail"` e `data-slot="bar"` (T8); `HandoverForm` em `edit` com "Ver resumo" no rail e na barra, sem checklist (T13).
- Produces: `EditShell({ description, context, backHref, children })` (interno ao `HandoverDetail.tsx`); o `HandoverDetail` com `?editar=1` que, quando o formulário abre, nunca chama `getHandoverSummary` e lê a passagem uma vez (`findHandoverById` uma vez).

Testes existentes que mudam (`grep -rln "HandoverDetail" src test e2e`: só `HandoverDetail.test.tsx` e `HandoverDetail.edit.test.tsx`; o primeiro não abre `?editar=1`, não muda):
`HandoverDetail.edit.test.tsx`, o caso "quem entregou vê o formulário com o que já foi salvo" acha "Ver resumo" com `screen.getByRole`; com o rail e a barra no DOM (PD-E3) são dois botões. Se a Task 13 ainda não escopou, o Step 2 faz.

- [ ] **Step 1: Rede de segurança, os dois arquivos verdes antes de mexer**

Run: `bunx vitest run src/components/passagens/HandoverDetail.edit.test.tsx src/components/passagens/HandoverDetail.test.tsx` · Expected: PASS.

- [ ] **Step 2: Escrever o teste que falha** — em `src/components/passagens/HandoverDetail.edit.test.tsx`

(a) Troque a importação do Testing Library (linha 2) para trazer o `within`:

```ts
import { render, screen, waitFor, within } from "@testing-library/react";
```

(b) Troque o bloco do `vi.hoisted` (hoje com `requireUser`, `saveHandoverFieldAction` e `client`) por este, e acrescente os dois `vi.mock` de espiões logo depois do `vi.mock("@/db", …)`. Os espiões repassam para o código de verdade; só contam as chamadas.

```ts
const mocks = vi.hoisted(
  (): {
    requireUser: Mock;
    saveHandoverFieldAction: Mock;
    getHandoverSummary: Mock;
    findHandoverById: Mock;
    client: PGlite | undefined;
  } => ({
    requireUser: vi.fn(),
    saveHandoverFieldAction: vi.fn(),
    getHandoverSummary: vi.fn(),
    findHandoverById: vi.fn(),
    client: undefined,
  }),
);
```

```ts
// Espiões que repassam para o código de verdade: contam as leituras que o ?editar=1 faz.
vi.mock("@/features/handovers/summary", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/handovers/summary")>();
  mocks.getHandoverSummary.mockImplementation(actual.getHandoverSummary);
  return { ...actual, getHandoverSummary: mocks.getHandoverSummary };
});
vi.mock("@/features/handovers/loaders", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/handovers/loaders")>();
  mocks.findHandoverById.mockImplementation(actual.findHandoverById);
  return { ...actual, findHandoverById: mocks.findHandoverById };
});
```

(c) No `beforeEach` do `describe("HandoverDetail com ?editar=1", …)`, depois do `mocks.saveHandoverFieldAction.mockReset();`, acrescente (o `mockClear` zera as chamadas e mantém o repasse):

```ts
    mocks.getHandoverSummary.mockClear();
    mocks.findHandoverById.mockClear();
```

(d) Depois da constante `isEditPage` (antes do primeiro `describe`), acrescente o helper de região (o rail e a barra existem juntos no jsdom, sem CSS). Ele se chama `regionNode` e devolve o elemento: a Task 13 já importou neste arquivo o `region` de `test/handoverRegions` (que devolve as consultas do `within`), e os dois nomes não podem colidir:

```ts
// O RailLayout desenha o rail e a barra no DOM nas duas larguras (PD-E3): no jsdom os dois
// aparecem, então o teste escolhe a região.
const regionNode = (slot: "rail" | "bar"): HTMLElement => {
  const element = document.querySelector<HTMLElement>(
    `[data-slot="${slot}"]`,
  );
  if (!element) throw new Error(`região ${slot} ausente`);
  return element;
};
```

(e) No caso "quem entregou vê o formulário com o que já foi salvo", troque este trecho (se a Task 13 já o escopou, não há o que trocar):

```ts
      expect(
        screen.getByRole("button", { name: "Ver resumo" }),
      ).toBeInTheDocument();
```

por:

```ts
      expect(
        within(regionNode("rail")).getByRole("button", { name: "Ver resumo" }),
      ).toBeInTheDocument();
```

(f) No fim do arquivo (depois do `describe` principal), acrescente:

```ts
const follows = (before: Node, after: Node) =>
  Boolean(before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("HandoverDetail com ?editar=1: hero e leitura única", () => {
  beforeEach(async () => {
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
    mocks.saveHandoverFieldAction.mockReset();
    mocks.getHandoverSummary.mockClear();
    mocks.findHandoverById.mockClear();
  });

  it("entregue: o hero tem o voltar 'Resumo' (para o resumo), o título, o subtítulo e a linha de contexto, nessa ordem", async () => {
    const world = await seed();
    const id = await delivered(world);
    mocks.requireUser.mockResolvedValue(world.asAna);

    await renderDetail(id, EDIT);

    const back = screen.getByRole("link", { name: "Resumo" });
    expect(back).toHaveAttribute("href", `/passagens/${id}`);
    const title = screen.getByRole("heading", {
      level: 1,
      name: "Corrigir passagem",
    });
    const subtitle = screen.getByText(
      "As alterações valem na hora. Quem recebe vê a versão atual.",
    );
    const context = screen.getByText("ULD · Manhã · 20/11/2026");
    expect(follows(back, title)).toBe(true);
    expect(follows(title, subtitle)).toBe(true);
    expect(follows(subtitle, context)).toBe(true);
  });

  it("confirmada (admin): o mesmo hero, com o subtítulo da correção com motivo", async () => {
    const world = await seed();
    const id = await confirmed(world);
    mocks.requireUser.mockResolvedValue(world.asAdmin);

    await renderDetail(id, EDIT);

    expect(screen.getByRole("link", { name: "Resumo" })).toHaveAttribute(
      "href",
      `/passagens/${id}`,
    );
    expect(
      screen.getByText(
        "Esta passagem já foi confirmada. A correção fica registrada com o motivo.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("ULD · Manhã · 19/11/2026")).toBeInTheDocument();
  });

  it("entregue: 'Ver resumo' no rail e na barra, e nenhum checklist 'Antes de entregar'", async () => {
    const world = await seed();
    const id = await delivered(world);
    mocks.requireUser.mockResolvedValue(world.asAna);

    await renderDetail(id, EDIT);

    expect(
      within(regionNode("rail")).getByRole("button", { name: "Ver resumo" }),
    ).toBeInTheDocument();
    expect(
      within(regionNode("bar")).getByRole("button", { name: "Ver resumo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Entregar turno" }),
    ).not.toBeInTheDocument();
  });

  it("entregue: o formulário abre sem montar o resumo e lê a passagem uma vez", async () => {
    const world = await seed();
    const id = await delivered(world);
    mocks.requireUser.mockResolvedValue(world.asAna);

    await renderDetail(id, EDIT);

    isEditPage();
    expect(mocks.getHandoverSummary).not.toHaveBeenCalled();
    expect(mocks.findHandoverById).toHaveBeenCalledTimes(1);
  });

  it("confirmada (admin): a correção abre sem montar o resumo e lê a passagem uma vez", async () => {
    const world = await seed();
    const id = await confirmed(world);
    mocks.requireUser.mockResolvedValue(world.asAdmin);

    await renderDetail(id, EDIT);

    isEditPage();
    expect(mocks.getHandoverSummary).not.toHaveBeenCalled();
    expect(mocks.findHandoverById).toHaveBeenCalledTimes(1);
  });

  it("quem não pode editar cai no resumo, que é montado uma vez", async () => {
    const world = await seed();
    const id = await delivered(world);
    mocks.requireUser.mockResolvedValue(world.asBia);

    await renderDetail(id, EDIT);

    isSummary();
    expect(mocks.getHandoverSummary).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("textbox", { name: "Ocorrências do turno" }),
    ).not.toBeInTheDocument();
  });

  it("sem ?editar o resumo continua sendo montado uma vez", async () => {
    const world = await seed();
    const id = await delivered(world);
    mocks.requireUser.mockResolvedValue(world.asAna);

    await renderDetail(id, {});

    isSummary();
    expect(mocks.getHandoverSummary).toHaveBeenCalledTimes(1);
    expect(mocks.findHandoverById).toHaveBeenCalledTimes(1);
  });

  it("rascunho com ?editar=1 redireciona sem montar o resumo", async () => {
    const world = await seed();
    const draft = await insertHandover(db, {
      sectorId: world.sector.id,
      shiftId: world.shift.id,
      operationalDate: "2026-11-18",
    });
    mocks.requireUser.mockResolvedValue(world.asAdmin);

    await expect(
      HandoverDetail({ id: draft.id, searchParams: Promise.resolve(EDIT) }),
    ).rejects.toThrow("NEXT_REDIRECT;/passagens/nova?turno=");
    expect(mocks.getHandoverSummary).not.toHaveBeenCalled();
  });

  it("id malformado: 404 sem consultar a passagem", async () => {
    const world = await seed();
    mocks.requireUser.mockResolvedValue(world.asAna);

    await expect(
      HandoverDetail({ id: "nao-e-um-uuid", searchParams: Promise.resolve(EDIT) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(mocks.findHandoverById).not.toHaveBeenCalled();
    expect(mocks.getHandoverSummary).not.toHaveBeenCalled();
  });

  it("passagem que não existe: 404 mesmo com ?editar=1", async () => {
    const world = await seed();
    mocks.requireUser.mockResolvedValue(world.asAdmin);

    await expect(
      HandoverDetail({
        id: "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b",
        searchParams: Promise.resolve(EDIT),
      }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/HandoverDetail.edit.test.tsx` · Expected: FAIL. Falham os casos do hero ("Unable to find an accessible element with the role "link" and name "Resumo""), os dois de "sem montar o resumo" (`expected "spy" to not be called at all`) e o do rascunho (o resumo é montado antes do redirecionamento). Os de rail e barra, o do resumo uma vez e os de 404 já passam (trava de regressão).

- [ ] **Step 4: Implementar** — em `src/components/passagens/HandoverDetail.tsx`

Troque o `EditShell` (hoje um `<header>` com `h1 text-2xl`) por este. Nenhuma importação nova: `PageHero` e `ReactNode` já estão no arquivo.

```tsx
function EditShell({
  description,
  context,
  backHref,
  children,
}: {
  description: string;
  context: string;
  backHref: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHero
        title="Corrigir passagem"
        subtitle={description}
        context={context}
        backHref={backHref}
        backLabel="Resumo"
      />
      {children}
    </div>
  );
}
```

Troque o começo da função `HandoverDetail`, do `const actor = await requireUser();` até o `}` que fecha o ramo `if (params.editar === "1") { … }` (hoje o `getHandoverSummary` vem antes do ramo), por este trecho. Mantenha as props do `<HandoverForm>` como a Task 13 as deixou (abaixo, as de hoje: `key`, `state`, `shifts`, `today`, `minDate`, `sectorParam`, `canManageCatalog`). O resto da função (da linha `// Setor inativo é só leitura (P37)` em diante) não muda.

```tsx
export async function HandoverDetail({
  id,
  searchParams,
}: HandoverDetailProps) {
  const actor = await requireUser();
  // Id malformado nem chega ao banco (uuid inválido estouraria no Postgres).
  if (!idSchema.safeParse(id).success) notFound();

  // ?editar=1: o modo se decide ANTES do resumo, só pelo estado do formulário (uma
  // leitura da passagem). O formulário só aparece para quem pode (quem entregou e o
  // admin na entregue; só o admin, com motivo, na confirmada). Quem não pode, e o
  // setor inativo, caem no resumo logo abaixo, sem aviso de que a opção existe.
  const params = await searchParams;
  if (params.editar === "1") {
    const editable = await getHandoverFormStateById(db, actor, id);
    if (editable.ok) {
      const { state } = editable;
      // Rascunho não tem resumo: o lugar dele é o formulário daquele turno e dia.
      if (state.mode === "draft") {
        redirect(newHandoverHref(state.ref, state.ref.sectorId));
      }
      const context = `${state.sectorName} · ${state.shiftName} · ${formatDateBR(state.ref.operationalDate)}`;
      const summaryHref = handoverHref(id);
      if (state.mode === "edit") {
        const today = todayInSaoPaulo(new Date());
        return (
          <EditShell
            description="As alterações valem na hora. Quem recebe vê a versão atual."
            context={context}
            backHref={summaryHref}
          >
            <HandoverForm
              key={`${state.ref.shiftId}:${state.ref.operationalDate}`}
              state={{ ...state, mode: state.mode }}
              shifts={[]}
              today={today}
              minDate={addDays(today, -MAX_DAYS_BACK)}
              sectorParam={null}
              canManageCatalog={isAdmin(actor)}
            />
          </EditShell>
        );
      }
      if (state.mode === "correction") {
        return (
          <EditShell
            description="Esta passagem já foi confirmada. A correção fica registrada com o motivo."
            context={context}
            backHref={summaryHref}
          >
            <CorrectionForm state={{ ...state, mode: state.mode }} />
          </EditShell>
        );
      }
    }
  }

  const result = await getHandoverSummary(db, actor, id);
  if (!result.ok) notFound();
  const { summary } = result;

  // Rascunho não tem resumo: o lugar dele é o formulário daquele turno e dia.
  if (summary.status === "draft") {
    redirect(newHandoverHref(summary.ref, summary.ref.sectorId));
  }
```

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/HandoverDetail.edit.test.tsx src/components/passagens/HandoverDetail.test.tsx` · Expected: PASS (o `HandoverDetail.test.tsx` não muda: sem `?editar` a ordem das leituras é a de antes).

- [ ] **Step 6: Registrar no `ui-registry.md`** — a frase vai num arquivo gravado com a ferramenta Write (acento no argumento do shell quebra nesta máquina)

Grave `.git/sdd/visual-passagem-de-turno/reg-17-HandoverDetail.txt` com:

```
2026-12-01 — Passagem de turno refeita (Task 17): o `EditShell` usa o `PageHero` (voltar "Resumo" para o resumo da passagem, subtítulo e a linha de contexto mono, h1 72/60/44) em vez do `h1 text-2xl`; o `?editar=1` decide o modo só pelo `getHandoverFormStateById` (uma leitura da passagem), sem o `getHandoverSummary` antes; só quem cai no resumo (sem permissão, setor inativo) paga a leitura do resumo; rascunho com `?editar=1` redireciona sem montar o resumo.
```

Run: `node scripts/visual/registry.mjs HandoverDetail historico "$(cat .git/sdd/visual-passagem-de-turno/reg-17-HandoverDetail.txt)"` · Expected: `ok: HandoverDetail (historico)`.

- [ ] **Step 7: Tipos e lint**

Run: `bunx biome check --write src/components/passagens/HandoverDetail.tsx src/components/passagens/HandoverDetail.edit.test.tsx` · Expected: sem erro (o Biome grava o formato).
Run: `bun run check-types` · Expected: sem erro.
Run: `bun run lint` · Expected: sem erro.
Run: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS.

- [ ] **Step 8: Commit** — grave `.git/sdd/visual-passagem-de-turno/msg-task-17.txt` com a ferramenta Write:

```
feat(passagens): Corrigir com hero de contexto e leitura única do ?editar=1

O EditShell passa a usar o PageHero (voltar "Resumo", subtítulo e linha de
contexto) e o ?editar=1 decide o modo só pelo getHandoverFormStateById, sem
rodar o getHandoverSummary antes: o formulário lê a passagem uma vez. Quem
cai no resumo continua montando o resumo.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/passagens/HandoverDetail.tsx src/components/passagens/HandoverDetail.edit.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-17.txt` · Expected: commit criado, `pre-commit` (`visual:names`) e `commit-msg` passam.

---

### Task 18: Corrigir com motivo (alterações, selos "Era X", rail em dois cartões, erro do motivo, barra, saída protegida)

**Spec:** §6.5, PD-E8, PD-E14, PD-E17 · **Redator:** R8 · **Depende de:** T1, T5, T11, T12, T13, T17

**Files:**
- Create: `src/features/handovers/handoverChanges.ts`
- Create: `src/components/passagens/CorrectionChangesCard.tsx`
- Modify: `src/components/app-shell/PageHero.tsx` (slot `back` e a classe do voltar exportada)
- Modify: `src/components/passagens/ItemLineField.tsx` (o selo "Era X", Badge `info` `sm`)
- Modify: `src/components/passagens/HandoverFields.tsx` (`originals`, repassa o `changedFrom`)
- Modify: `src/components/passagens/CorrectionForm.tsx` (reescrito: `RailLayout`, cartão do motivo com erro, barra, hero próprio com o voltar protegido, `beforeunload`)
- Modify: `src/components/passagens/HandoverDetail.tsx` (a correção deixa o `EditShell` e passa o `hero` ao formulário)
- Modify: `src/components/passagens/CorrectionForm.test.tsx` (reescrito)
- Modify: `src/components/passagens/HandoverDetail.edit.test.tsx` (dois casos escopados por região, um caso novo)
- Modify: `.context/ui-registry.md` (entrada nova `CorrectionChangesCard`; `Histórico` do `CorrectionForm`, `PageHero`, `ItemLineField`, `HandoverFields`, `HandoverDetail`)
- Test (novos): `src/features/handovers/handoverChanges.test.ts`, `src/components/passagens/CorrectionChangesCard.test.tsx`, `src/components/app-shell/PageHero.back.test.tsx`, `src/components/passagens/ItemLineField.changed.test.tsx`, `src/components/passagens/HandoverFields.originals.test.tsx`

**Interfaces:**
- Consumes: `FieldValues`, `ItemLine` (`types.ts`); `normalizeFreeText`, `normalizeItemNote` (`fieldRules.ts`); `correctionFieldLabel` (`diff.ts`); `formatQuantity` (`quantity.ts`); `initialValues`, `applyChange`, `sameValues` (T1); `Badge variant="info" size="sm"` (T5); `Textarea variant="surface"` (T6); `showUndoToast` (T7); `RailLayout` (T8); `useNoteDrafts` / `NoteDrafts`, `ItemLineField` com `changedFrom?` e `HandoverFields` com `noteDrafts`, `onNoteConfirm`, `onNoteDelete` (T11); `HandoverStickyBar` com `status={null}` (T13); `EditShell` (T17).
- Produces:
  - `HandoverChangeRow = { key: string; label: string; detail: string }`, `handoverChanges(original, current, items): HandoverChangeRow[]`, `changedFrom(original, current, itemId): string | null`, `changesTitle(count): string` (`handoverChanges.ts`);
  - `CorrectionChangesCard({ rows })`;
  - `PageHero` com `back?: ReactNode` e `export const PAGE_HERO_BACK_CLASS`;
  - `HandoverFields` com `originals?: FieldValues | null`;
  - `CorrectionForm({ state, hero })` com `hero: { subtitle: string; context: string }`.

Testes existentes que mudam (`grep -rln "CorrectionForm\|Registrar correção\|Motivo da correção" src test e2e`):
- `CorrectionForm.test.tsx`: o rail e a barra repetem "Cancelar" e "Registrar correção" (e "Registrando…"), então os achados passam a escopar por região; o caso "o motivo tem 16px" vira teste do `Textarea surface` (sem `md:text-sm`); o caso da observação salva usa o bloco "Editar observação de …"; os casos do "Cancelar" ficam, com o link do rail. Por isso o arquivo é reescrito inteiro (Step 20).
- `HandoverDetail.edit.test.tsx`: o caso "admin vê o formulário de correção com os valores vigentes" acha o botão e o link por `screen`; escopar pelo rail (Step 22).
- `e2e/passagem.spec.ts` (caso e, `:496` e `:504`): `getByRole("button", { name: "Registrar correção" })` casa o rail (1440) ou a barra (1280, o padrão do Playwright), porque o botão da barra tem `aria-label="Registrar correção"`; a região escondida por CSS não entra no `getByRole`. Nenhuma mudança agora; a Task 20 confere a 1280 e a 1440.

- [ ] **Step 1: Rede de segurança, os arquivos tocados verdes antes de mexer**

Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx src/components/passagens/HandoverFields.test.tsx src/components/passagens/ItemLineField.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx src/components/app-shell/PageHero.test.tsx` · Expected: PASS.

- [ ] **Step 2: Escrever o teste que falha, as alterações** — `src/features/handovers/handoverChanges.test.ts`

```ts
import { describe, expect, it } from "vitest";

import {
  changedFrom,
  changesTitle,
  type HandoverChangeRow,
  handoverChanges,
} from "./handoverChanges";
import type { FieldValues, ItemLine } from "./types";

const REDE: ItemLine = {
  itemId: "i-rede",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 18,
  note: "",
};
const CINTA: ItemLine = {
  itemId: "i-cinta",
  name: "Cinta azul",
  unit: "unidade",
  kind: "control",
  quantity: 0,
  note: "Uma com defeito",
};
const STRETCH: ItemLine = {
  itemId: "i-stretch",
  name: "Stretch",
  unit: "rolo",
  kind: "stock",
  quantity: 15,
  note: "",
};
const ITEMS = [REDE, CINTA, STRETCH];

const ORIGINAL: FieldValues = {
  occurrencesText: "Rampa parada.",
  nextShiftText: "Conferir as capas da posição 6.",
  quantities: { "i-rede": 18, "i-cinta": 0, "i-stretch": 15 },
  notes: { "i-rede": "", "i-cinta": "Uma com defeito", "i-stretch": "" },
};

function changed(patch: Partial<FieldValues>): FieldValues {
  return { ...ORIGINAL, ...patch };
}

describe("handoverChanges", () => {
  it("sem nenhuma diferença: nenhuma linha", () => {
    expect(handoverChanges(ORIGINAL, ORIGINAL, ITEMS)).toEqual([]);
  });

  it("quantidade: uma linha 'antes → depois' com o nome do item", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 20 },
    });
    expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
      HandoverChangeRow[]
    >([{ key: "quantity:i-rede", label: "Rede de proteção", detail: "18 → 20" }]);
  });

  it("só a observação: uma linha 'observação' (o servidor registra, PD-E8)", () => {
    const current = changed({
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
      HandoverChangeRow[]
    >([{ key: "note:i-rede", label: "Rede de proteção", detail: "observação" }]);
  });

  it("quantidade e observação do mesmo item: duas linhas com chaves diferentes", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 19 },
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    const rows = handoverChanges(ORIGINAL, current, ITEMS);
    expect(rows.map((row) => row.key)).toEqual([
      "quantity:i-rede",
      "note:i-rede",
    ]);
    expect(new Set(rows.map((row) => row.key)).size).toBe(2);
  });

  it("texto das ocorrências e do próximo turno entram como 'texto', depois dos itens", () => {
    const current = changed({
      occurrencesText: "Rampa parada por 40 minutos por causa do vento.",
      nextShiftText: "",
      quantities: { ...ORIGINAL.quantities, "i-stretch": 14 },
    });
    expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
      HandoverChangeRow[]
    >([
      { key: "quantity:i-stretch", label: "Stretch", detail: "15 → 14" },
      { key: "occurrences", label: "Ocorrências do turno", detail: "texto" },
      { key: "nextShift", label: "Fica para o próximo turno", detail: "texto" },
    ]);
  });

  it("voltar ao original tira a linha", () => {
    const edited = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 20 },
    });
    expect(handoverChanges(ORIGINAL, edited, ITEMS)).toHaveLength(1);
    expect(handoverChanges(ORIGINAL, ORIGINAL, ITEMS)).toHaveLength(0);
  });

  it("segue a ordem dos itens recebidos, não a das chaves", () => {
    const current = changed({
      quantities: { "i-rede": 1, "i-cinta": 2, "i-stretch": 3 },
    });
    const rows = handoverChanges(ORIGINAL, current, [STRETCH, REDE, CINTA]);
    expect(rows.map((row) => row.label)).toEqual([
      "Stretch",
      "Rede de proteção",
      "Cinta azul",
    ]);
  });

  describe("a mesma normalização do servidor (PD-E8)", () => {
    it("observação com espaço duplicado, de borda ou só espaços não é alteração", () => {
      const current = changed({
        notes: {
          ...ORIGINAL.notes,
          "i-cinta": "  Uma   com\ndefeito ",
          "i-rede": "   ",
        },
      });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });

    it("observação ausente no mapa é o mesmo que vazia", () => {
      const current = changed({ notes: { "i-cinta": "Uma com defeito" } });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });

    it("quebra de linha CRLF nos textos livres é a mesma LF", () => {
      const original = changed({ occurrencesText: "linha 1\nlinha 2" });
      const current = changed({ occurrencesText: "linha 1\r\nlinha 2" });
      expect(handoverChanges(original, current, ITEMS)).toEqual([]);
    });

    it("espaço de borda no texto livre CONTA: o servidor o grava (sem trim)", () => {
      const current = changed({ occurrencesText: "Rampa parada. " });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual<
        HandoverChangeRow[]
      >([{ key: "occurrences", label: "Ocorrências do turno", detail: "texto" }]);
    });

    it("quantidade ausente no mapa é 0", () => {
      const current = changed({ quantities: { "i-rede": 18, "i-stretch": 15 } });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });
  });

  describe("limites", () => {
    it("sem itens: só os textos entram", () => {
      const current = changed({ nextShiftText: "Outro" });
      expect(handoverChanges(ORIGINAL, current, [])).toEqual<
        HandoverChangeRow[]
      >([{ key: "nextShift", label: "Fica para o próximo turno", detail: "texto" }]);
    });

    it("quantidade máxima e zero aparecem formatadas em pt-BR", () => {
      const original = changed({
        quantities: { ...ORIGINAL.quantities, "i-rede": 0 },
      });
      const current = changed({
        quantities: { ...ORIGINAL.quantities, "i-rede": 99999 },
      });
      expect(handoverChanges(original, current, ITEMS)[0]?.detail).toBe(
        "0 → 99.999",
      );
    });

    it("valor de item que não está na lista é ignorado", () => {
      const current = changed({
        quantities: { ...ORIGINAL.quantities, "i-fantasma": 7 },
      });
      expect(handoverChanges(ORIGINAL, current, ITEMS)).toEqual([]);
    });
  });
});

describe("changedFrom (o selo 'Era X')", () => {
  it("quantidade diferente: o valor de antes", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 20 },
    });
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBe("18");
  });

  it("valor de antes em pt-BR", () => {
    const original = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 1234 },
    });
    expect(changedFrom(original, ORIGINAL, "i-rede")).toBe("1.234");
  });

  it("antes zero: 'Era 0'", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-cinta": 3 },
    });
    expect(changedFrom(ORIGINAL, current, "i-cinta")).toBe("0");
  });

  it("só a observação mudou: 'outra obs.'", () => {
    const current = changed({
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBe("outra obs.");
  });

  it("quantidade e observação mudaram: vale a quantidade", () => {
    const current = changed({
      quantities: { ...ORIGINAL.quantities, "i-rede": 19 },
      notes: { ...ORIGINAL.notes, "i-rede": "Rasgada" },
    });
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBe("18");
  });

  it("igual ao original, ou só espaço na observação: nenhum selo", () => {
    const current = changed({
      notes: { ...ORIGINAL.notes, "i-rede": "   ", "i-cinta": "Uma  com defeito" },
    });
    expect(changedFrom(ORIGINAL, ORIGINAL, "i-rede")).toBeNull();
    expect(changedFrom(ORIGINAL, current, "i-rede")).toBeNull();
    expect(changedFrom(ORIGINAL, current, "i-cinta")).toBeNull();
  });

  it("item que não existe nos valores: nenhum selo", () => {
    expect(changedFrom(ORIGINAL, ORIGINAL, "i-fantasma")).toBeNull();
  });
});

describe("changesTitle", () => {
  it.each([
    [0, "Nenhuma alteração ainda"],
    [1, "1 campo alterado"],
    [2, "2 campos alterados"],
    [12, "12 campos alterados"],
  ])("%i → %s", (count, title) => {
    expect(changesTitle(count)).toBe(title);
  });

  it("contagem negativa não quebra: cai em 'Nenhuma alteração ainda'", () => {
    expect(changesTitle(-1)).toBe("Nenhuma alteração ainda");
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/features/handovers/handoverChanges.test.ts` · Expected: FAIL com "Failed to resolve import "./handoverChanges""

- [ ] **Step 4: Implementar** — `src/features/handovers/handoverChanges.ts`

```ts
import { correctionFieldLabel } from "./diff";
import { normalizeFreeText, normalizeItemNote } from "./fieldRules";
import { formatQuantity } from "./quantity";
import type { FieldValues, ItemLine } from "./types";

// O que o formulário da "Corrigir com motivo" mudou em relação à passagem confirmada, para o rail
// ("N campos alterados") e para o selo "Era X" de cada item. A comparação usa a MESMA normalização
// do servidor (`diffHandover`: espaço duplicado, só espaços e observação ausente = vazia), para o
// rail nunca prometer uma alteração que o servidor descarta nem esconder uma que ele grava
// (PD-E8). Puro: sem `server-only`, o cliente importa.

/** `detail`: "18 → 20" (quantidade), "observação" ou "texto". */
export type HandoverChangeRow = { key: string; label: string; detail: string };

const OTHER_NOTE = "outra obs.";

function quantityOf(values: FieldValues, itemId: string): number {
  return values.quantities[itemId] ?? 0;
}

function noteOf(values: FieldValues, itemId: string): string {
  return normalizeItemNote(values.notes[itemId] ?? "") ?? "";
}

/**
 * Uma linha por campo alterado: cada item na ordem de `items` (quantidade, depois observação), e
 * então as ocorrências e o próximo turno (a ordem do protótipo). Valor de item fora de `items` é
 * ignorado.
 */
export function handoverChanges(
  original: FieldValues,
  current: FieldValues,
  items: readonly ItemLine[],
): HandoverChangeRow[] {
  const rows: HandoverChangeRow[] = [];

  for (const line of items) {
    const before = quantityOf(original, line.itemId);
    const after = quantityOf(current, line.itemId);
    if (before !== after) {
      rows.push({
        key: `quantity:${line.itemId}`,
        label: line.name,
        detail: `${formatQuantity(before)} → ${formatQuantity(after)}`,
      });
    }
    if (noteOf(original, line.itemId) !== noteOf(current, line.itemId)) {
      rows.push({
        key: `note:${line.itemId}`,
        label: line.name,
        detail: "observação",
      });
    }
  }

  if (
    normalizeFreeText(original.occurrencesText) !==
    normalizeFreeText(current.occurrencesText)
  ) {
    rows.push({
      key: "occurrences",
      label: correctionFieldLabel("occurrences_text", null),
      detail: "texto",
    });
  }
  if (
    normalizeFreeText(original.nextShiftText) !==
    normalizeFreeText(current.nextShiftText)
  ) {
    rows.push({
      key: "nextShift",
      label: correctionFieldLabel("next_shift_text", null),
      detail: "texto",
    });
  }

  return rows;
}

/**
 * O que vai depois de "Era " no selo do item: o valor de antes quando a quantidade mudou, "outra
 * obs." quando só a observação mudou, null quando nada mudou (sem selo).
 */
export function changedFrom(
  original: FieldValues,
  current: FieldValues,
  itemId: string,
): string | null {
  const before = quantityOf(original, itemId);
  if (before !== quantityOf(current, itemId)) return formatQuantity(before);
  if (noteOf(original, itemId) !== noteOf(current, itemId)) return OTHER_NOTE;
  return null;
}

/** O título do cartão de alterações. */
export function changesTitle(count: number): string {
  if (count <= 0) return "Nenhuma alteração ainda";
  if (count === 1) return "1 campo alterado";
  return `${count} campos alterados`;
}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run src/features/handovers/handoverChanges.test.ts` · Expected: PASS.

- [ ] **Step 6: Escrever o teste que falha, o cartão de alterações** — `src/components/passagens/CorrectionChangesCard.test.tsx`

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { HandoverChangeRow } from "@/features/handovers/handoverChanges";
import { CorrectionChangesCard } from "./CorrectionChangesCard";

const ROWS: HandoverChangeRow[] = [
  { key: "quantity:a", label: "Rede de proteção", detail: "18 → 20" },
  { key: "note:a", label: "Rede de proteção", detail: "observação" },
  { key: "occurrences", label: "Ocorrências do turno", detail: "texto" },
];

describe("CorrectionChangesCard", () => {
  it("sem linhas: o título e a ajuda, sem lista", () => {
    render(<CorrectionChangesCard rows={[]} />);

    expect(
      screen.getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Altere os valores ao lado. O servidor registra só o que mudou.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("uma linha: 'campo alterado' no singular", () => {
    render(<CorrectionChangesCard rows={ROWS.slice(0, 1)} />);

    expect(
      screen.getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/O servidor registra só o que mudou/),
    ).not.toBeInTheDocument();
  });

  it("várias linhas: o título conta, e cada linha tem o campo e o detalhe", () => {
    render(<CorrectionChangesCard rows={ROWS} />);

    expect(
      screen.getByRole("heading", { name: "3 campos alterados" }),
    ).toBeInTheDocument();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Rede de proteção");
    expect(items[0]).toHaveTextContent("18 → 20");
    expect(items[1]).toHaveTextContent("observação");
    expect(items[2]).toHaveTextContent("Ocorrências do turno");
    expect(items[2]).toHaveTextContent("texto");
  });

  it("o campo é cortado com reticências (não empurra o detalhe) e o detalhe é mono e alinhado", () => {
    render(
      <CorrectionChangesCard
        rows={[
          {
            key: "quantity:a",
            label: "Rede de proteção de carga especial internacional com nome muito longo",
            detail: "99.999 → 0",
          },
        ]}
      />,
    );

    expect(
      screen.getByText(/Rede de proteção de carga especial/),
    ).toHaveClass("min-w-0", "truncate");
    expect(screen.getByText("99.999 → 0")).toHaveClass(
      "flex-none",
      "font-mono",
      "tabular-nums",
    );
  });

  it("é um cartão de raio 28 rotulado pelo título", () => {
    render(<CorrectionChangesCard rows={ROWS} />);

    const card = screen.getByRole("region", { name: "3 campos alterados" });
    expect(card).toHaveClass("rounded-[28px]", "bg-card", "p-6");
  });
});
```

- [ ] **Step 7: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/CorrectionChangesCard.test.tsx` · Expected: FAIL com "Failed to resolve import "./CorrectionChangesCard""

- [ ] **Step 8: Implementar** — `src/components/passagens/CorrectionChangesCard.tsx`

```tsx
import { useId } from "react";

import {
  changesTitle,
  type HandoverChangeRow,
} from "@/features/handovers/handoverChanges";

const EMPTY_HELP =
  "Altere os valores ao lado. O servidor registra só o que mudou.";

// Cartão "N campos alterados" do rail da Corrigir com motivo (README §4). Só desenha o que
// `handoverChanges` calcula; sem estado.
export function CorrectionChangesCard({
  rows,
}: {
  rows: readonly HandoverChangeRow[];
}) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-[28px] bg-card p-6"
    >
      <h2
        id={headingId}
        className="font-heading text-[18px] leading-[normal] font-bold"
      >
        {changesTitle(rows.length)}
      </h2>
      {rows.length === 0 ? (
        <p className="text-[14px] leading-[normal] text-muted-foreground">
          {EMPTY_HELP}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex justify-between gap-2.5 text-[14px] leading-[normal]"
            >
              <span className="min-w-0 truncate">{row.label}</span>
              <span className="flex-none font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums">
                {row.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
```

- [ ] **Step 9: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/CorrectionChangesCard.test.tsx` · Expected: PASS.

- [ ] **Step 10: Escrever o teste que falha, o voltar substituível do hero** — `src/components/app-shell/PageHero.back.test.tsx`

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PAGE_HERO_BACK_CLASS, PageHero } from "./PageHero";

describe("PageHero: voltar substituível (a Corrigir com motivo protege a saída)", () => {
  it("o slot `back` entra no lugar do link e o backHref é ignorado", () => {
    render(
      <PageHero
        title="Corrigir passagem"
        backHref="/passagens"
        backLabel="Resumo"
        back={
          <a href="/passagens/x" className={PAGE_HERO_BACK_CLASS}>
            Resumo
          </a>
        }
      />,
    );

    const links = screen.getAllByRole("link", { name: "Resumo" });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/passagens/x");
  });

  it("sem o slot o link de sempre continua igual", () => {
    render(<PageHero title="Resumo" backHref="/passagens" backLabel="Voltar" />);

    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute(
      "href",
      "/passagens",
    );
  });

  it("sem `back` nem `backHref` não desenha nenhum voltar", () => {
    render(<PageHero title="Resumo" />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("a classe exportada é a do voltar de 36px (44 no celular), pílula, Satoshi 700", () => {
    expect(PAGE_HERO_BACK_CLASS.split(" ")).toEqual(
      expect.arrayContaining([
        "h-9",
        "max-md:h-11",
        "rounded-full",
        "border-0",
        "bg-card",
        "font-heading",
        "font-bold",
        "pl-2.5",
        "pr-3.5",
      ]),
    );
  });
});
```

- [ ] **Step 11: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/PageHero.back.test.tsx` · Expected: FAIL com "PAGE_HERO_BACK_CLASS is not exported" (ou `undefined` na importação).

- [ ] **Step 12: Implementar** — `src/components/app-shell/PageHero.tsx`

(a) Logo depois da constante `HEADING_CLASS`, acrescente a classe do voltar (a mesma string que hoje está dentro do `cn` do `<Link>`):

```tsx
// O voltar do protótipo: pílula de 36px com texto (44 no celular). Exportada para quem troca o link
// pelo slot `back` (a Corrigir com motivo, que passa a saída por um diálogo) e precisa do mesmo visual.
export const PAGE_HERO_BACK_CLASS = cn(
  buttonVariants({ variant: "surface", size: "default" }),
  "h-9 gap-1.5 border-0 pl-2.5 pr-3.5 font-heading font-bold max-md:h-11",
  "[&_svg:not([class*='size-'])]:size-4",
);
```

(b) No tipo `PageHeroProps`, depois de `backLabel?: string;`, acrescente:

```tsx
  /** Substitui o link de voltar (`backHref` e `backLabel` são ignorados): telas que interceptam a saída. */
  back?: ReactNode;
```

(c) Na desestruturação das props, depois de `backLabel = "Voltar",`, acrescente `back,`.

(d) Troque o bloco `{backHref ? ( <Link …>…</Link> ) : null}` por:

```tsx
        {back ??
          (backHref ? (
            <Link href={backHref} className={PAGE_HERO_BACK_CLASS}>
              <ChevronLeft aria-hidden />
              {backLabel}
            </Link>
          ) : null)}
```

- [ ] **Step 13: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/PageHero.back.test.tsx src/components/app-shell/PageHero.test.tsx` · Expected: PASS (o `PageHero.test.tsx` não muda: o link tem as mesmas classes).

- [ ] **Step 14: Escrever o teste que falha, o selo "Era X"** — `src/components/passagens/ItemLineField.changed.test.tsx`

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { ItemLine } from "@/features/handovers/types";
import { ItemLineField } from "./ItemLineField";

const LINE: ItemLine = {
  itemId: "a1",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 18,
  note: "",
};

function renderLine(changedFrom?: string | null) {
  render(
    <TooltipProvider>
      <ul>
        <ItemLineField
          line={LINE}
          quantity={20}
          note=""
          noteDraft={undefined}
          onQuantityChange={vi.fn()}
          onQuantityCommit={vi.fn()}
          onNoteOpen={vi.fn()}
          onNoteDraftChange={vi.fn()}
          onNoteCancel={vi.fn()}
          onNoteConfirm={vi.fn()}
          onNoteDelete={vi.fn()}
          changedFrom={changedFrom}
        />
      </ul>
    </TooltipProvider>,
  );
}

describe("ItemLineField: o selo 'Era X' (Corrigir com motivo)", () => {
  it("quantidade alterada: 'Era 18', depois do nome e antes do contador", () => {
    renderLine("18");

    const badge = screen.getByText("Era 18");
    const name = screen.getByText("Rede de proteção", { selector: "span" });
    const counter = screen.getByRole("group", { name: "Rede de proteção" });
    const follows = (before: Node, after: Node) =>
      Boolean(
        before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING,
      );
    expect(follows(name, badge)).toBe(true);
    expect(follows(badge, counter)).toBe(true);
  });

  it("só a observação mudou: 'Era outra obs.'", () => {
    renderLine("outra obs.");

    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();
  });

  it("o selo é o Badge info de 22px com o lápis decorativo e não é um controle", () => {
    renderLine("18");

    const badge = screen.getByText("Era 18");
    expect(badge).toHaveClass("bg-info", "text-info-foreground");
    expect(badge.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(
      screen.queryByRole("button", { name: /Era 18/ }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ["sem a prop", undefined],
    ["null", null],
    ["vazia", ""],
  ])("%s: nenhum selo", (_label, value) => {
    renderLine(value);

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("nome longo quebra linha dentro do mesmo bloco, sem empurrar o contador", () => {
    render(
      <TooltipProvider>
        <ul>
          <ItemLineField
            line={{
              ...LINE,
              name: "Rede de proteção de carga especial internacional com nome muito longo",
            }}
            quantity={20}
            note=""
            noteDraft={undefined}
            onQuantityChange={vi.fn()}
            onQuantityCommit={vi.fn()}
            onNoteOpen={vi.fn()}
            onNoteDraftChange={vi.fn()}
            onNoteCancel={vi.fn()}
            onNoteConfirm={vi.fn()}
            onNoteDelete={vi.fn()}
            changedFrom="18"
          />
        </ul>
      </TooltipProvider>,
    );

    const badge = screen.getByText("Era 18");
    expect(badge.parentElement).toHaveClass("flex-wrap", "min-w-0");
  });
});
```

- [ ] **Step 15: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/ItemLineField.changed.test.tsx` · Expected: FAIL com "Unable to find an element with the text: Era 18".

- [ ] **Step 16: Implementar** — `src/components/passagens/ItemLineField.tsx`

(a) Acrescente `PencilLine` à importação do `lucide-react` que já existe no arquivo e importe o selo:

```tsx
import { PencilLine } from "lucide-react"; // junte ao import do lucide-react existente (Check, Plus, X, …)
import { Badge } from "@/components/ui/badge";
```

(b) A prop `changedFrom?: string | null` já está no tipo das props desde a Task 11; leia-a na desestruturação, com o padrão `null`:

```tsx
  changedFrom = null,
```

(c) No JSX, o bloco do nome que a Task 11 deixou (`<div className="flex min-w-0 flex-[1_1_200px] flex-wrap items-center gap-2.5">`, com o `<span>` do nome) já é o `flex-wrap` com gap 10 da spec §6.5: o selo entra **dentro dele**, logo depois do `<span>` do nome, sem novo `div`. Trecho que existe hoje (Task 11):

```tsx
        <div className="flex min-w-0 flex-[1_1_200px] flex-wrap items-center gap-2.5">
          <span className="font-heading text-[16px] leading-[1.3] font-bold break-words">
            {line.name}
          </span>
        </div>
```

Troque por:

```tsx
        <div className="flex min-w-0 flex-[1_1_200px] flex-wrap items-center gap-2.5">
          <span className="font-heading text-[16px] leading-[1.3] font-bold break-words">
            {line.name}
          </span>
          {changedFrom ? (
            <Badge variant="info" size="sm">
              <PencilLine aria-hidden="true" />
              {`Era ${changedFrom}`}
            </Badge>
          ) : null}
        </div>
```

- [ ] **Step 17: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/ItemLineField.changed.test.tsx src/components/passagens/ItemLineField.test.tsx` · Expected: PASS.

- [ ] **Step 18: Escrever o teste que falha, `originals` no `HandoverFields`** — `src/components/passagens/HandoverFields.originals.test.tsx`

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { FieldValues, ItemLine } from "@/features/handovers/types";
import { HandoverFields } from "./HandoverFields";
import { useNoteDrafts } from "./useNoteDrafts";

const REDE: ItemLine = {
  itemId: "i-rede",
  name: "Rede de proteção",
  unit: "unidade",
  kind: "control",
  quantity: 18,
  note: "",
};
const STRETCH: ItemLine = {
  itemId: "i-stretch",
  name: "Stretch",
  unit: "rolo",
  kind: "stock",
  quantity: 15,
  note: "",
};

const ORIGINAL: FieldValues = {
  occurrencesText: "",
  nextShiftText: "",
  quantities: { "i-rede": 18, "i-stretch": 15 },
  notes: { "i-rede": "", "i-stretch": "" },
};

function Harness({
  values,
  originals,
}: {
  values: FieldValues;
  originals?: FieldValues | null;
}) {
  const noteDrafts = useNoteDrafts();
  return (
    <TooltipProvider>
      <HandoverFields
        controls={[REDE]}
        stock={[STRETCH]}
        values={values}
        onChange={vi.fn()}
        onCommit={vi.fn()}
        canManageCatalog={false}
        itemsHref="/admin/itens?setor=s1"
        noteDrafts={noteDrafts}
        onNoteConfirm={vi.fn()}
        onNoteDelete={vi.fn()}
        originals={originals}
      />
    </TooltipProvider>
  );
}

describe("HandoverFields com `originals` (Corrigir com motivo)", () => {
  it("sem `originals` (Preenchendo e Corrigir direto) nenhum selo aparece", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 25, "i-stretch": 1 } }}
      />,
    );

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("`originals: null` é o mesmo que ausente", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 25, "i-stretch": 1 } }}
        originals={null}
      />,
    );

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("o selo aparece só no item alterado, com o valor de antes", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 20, "i-stretch": 15 } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.getByText("Era 18")).toBeInTheDocument();
    expect(screen.getAllByText(/^Era /)).toHaveLength(1);
  });

  it("os dois itens alterados, um em cada seção: um selo em cada", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, quantities: { "i-rede": 0, "i-stretch": 16 } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.getByText("Era 18")).toBeInTheDocument();
    expect(screen.getByText("Era 15")).toBeInTheDocument();
  });

  it("só a observação mudou: 'Era outra obs.'", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, notes: { "i-rede": "Rasgada", "i-stretch": "" } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();
  });

  it("igual ao original (ou só espaços na observação): nenhum selo", () => {
    render(
      <Harness
        values={{ ...ORIGINAL, notes: { "i-rede": "   ", "i-stretch": "" } }}
        originals={ORIGINAL}
      />,
    );

    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 19: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/HandoverFields.originals.test.tsx` · Expected: FAIL com "Unable to find an element with the text: Era 18" (os casos "nenhum selo" já passam).

- [ ] **Step 20: Implementar** — `src/components/passagens/HandoverFields.tsx`

(a) Importe a função (o nome do atributo `changedFrom` do JSX não conflita com o da função):

```tsx
import { changedFrom } from "@/features/handovers/handoverChanges";
```

(b) No `ItemSection` (a função de duas seções que a Task 12 deixou), duas edições:

1. Na desestruturação, depois de `onNoteDelete,` (e antes de `disabled,`), acrescente `originals,`; no tipo, depois de `onNoteDelete: (itemId: string) => void;` e antes de `disabled: boolean;`:

```tsx
  originals?: FieldValues | null;
```

2. No `<ItemLineField …>` do `lines.map`, depois da linha `onNoteDelete={() => onNoteDelete(line.itemId)}`:

```tsx
              changedFrom={
                originals ? changedFrom(originals, values, line.itemId) : null
              }
```

(c) No `HandoverFields`: na desestruturação, depois de `onNoteDelete,` e antes de `disabled = false,`, acrescente `originals = null,`; no tipo, depois de `onNoteDelete: (itemId: string) => void;` (o do `HandoverFields`, não o do `ItemSection`) e antes de `disabled?: boolean;`:

```tsx
  // Os valores da passagem confirmada: só a Corrigir com motivo os passa (os selos "Era X").
  originals?: FieldValues | null;
```

e nas duas chamadas de `ItemSection` (Controles e Estoque), depois de `onNoteDelete={onNoteDelete}` e antes de `disabled={disabled}`:

```tsx
            originals={originals}
```

- [ ] **Step 21: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/HandoverFields.originals.test.tsx src/components/passagens/HandoverFields.test.tsx` · Expected: PASS.

- [ ] **Step 22: Escrever o teste que falha, o `CorrectionForm`** — substitua o arquivo inteiro `src/components/passagens/CorrectionForm.test.tsx` por:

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
import { fail, ok } from "@/features/admin/result";
import type { HandoverFormState } from "@/features/handovers/formState";
import { CorrectionForm } from "./CorrectionForm";

const HANDOVER_ID = "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b";
const NETS_ID = "7a2e3b4c-5d6e-4f70-8b9c-1d2e3f4a5b6c";
const TAPE_ID = "8b3f4c5d-6e7f-4081-9cad-2e3f4a5b6c7d";

const mocks = vi.hoisted(() => ({
  correctHandoverAction: vi.fn(),
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  showUndoToast: vi.fn(),
}));

vi.mock("@/app/(app)/passagens/actions", () => ({
  correctHandoverAction: mocks.correctHandoverAction,
  saveHandoverFieldAction: vi.fn(),
  deliverHandoverAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
}));

type CorrectionState = HandoverFormState & { mode: "correction" };

const HERO = {
  subtitle:
    "Esta passagem já foi confirmada. A correção fica registrada com o motivo.",
  context: "ULD · Manhã · 19/11/2026",
};

function makeState(overrides: Partial<CorrectionState> = {}): CorrectionState {
  return {
    ref: {
      sectorId: "9c4a5d6e-7f80-4192-8dbe-3f4a5b6c7d8e",
      shiftId: "ad5b6e7f-8091-42a3-9ecf-4a5b6c7d8e9f",
      operationalDate: "2026-11-19",
    },
    handoverId: HANDOVER_ID,
    status: "confirmed",
    sectorName: "ULD",
    shiftName: "Manhã",
    occurrencesText: "Chuva forte",
    nextShiftText: "Conferir as redes",
    controls: [
      {
        itemId: NETS_ID,
        name: "Rede de proteção",
        unit: "unidade",
        kind: "control",
        quantity: 2,
        note: "",
      },
    ],
    stock: [
      {
        itemId: TAPE_ID,
        name: "Fita adesiva",
        unit: "rolo",
        kind: "stock",
        quantity: 10,
        note: "Pedir mais",
      },
    ],
    saved: null,
    deliveredByName: "Ana Teste",
    deliveredAt: new Date("2026-11-19T17:05:00Z"),
    mode: "correction",
    ...overrides,
  };
}

function setup(state: CorrectionState = makeState()) {
  const user = userEvent.setup();
  const { container, unmount } = render(
    <TooltipProvider>
      <CorrectionForm state={state} hero={HERO} />
    </TooltipProvider>,
  );
  return { user, container, unmount };
}

// O RailLayout desenha o rail e a barra no DOM nas duas larguras (PD-E3): no jsdom os dois
// aparecem, então o teste escolhe a região.
const region = (slot: "rail" | "bar"): HTMLElement => {
  const element = document.querySelector<HTMLElement>(
    `[data-slot="${slot}"]`,
  );
  if (!element) throw new Error(`região ${slot} ausente`);
  return element;
};

const reasonField = () =>
  screen.getByRole("textbox", { name: "Motivo da correção" });
const occurrencesField = () =>
  screen.getByRole("textbox", { name: "Ocorrências do turno" });
const nextShiftField = () =>
  screen.getByRole("textbox", { name: "Fica para o próximo turno" });
const quantityField = (name: string) =>
  screen.getByRole("textbox", { name: `Quantidade de ${name}` });
const submit = () =>
  within(region("rail")).getByRole("button", {
    name: /^Registrar correção$|^Registrando…$/,
  });
const barSubmit = () =>
  within(region("bar")).getByRole("button", {
    name: /^Registrar correção$|^Registrando…$/,
  });
const cancelLink = () =>
  within(region("rail")).getByRole("link", { name: "Cancelar" });
const barCancelLink = () =>
  within(region("bar")).getByRole("link", { name: "Cancelar" });
const backLink = () => screen.getByRole("link", { name: "Resumo" });
const rail = () => within(region("rail"));

describe("CorrectionForm: visual do handoff", () => {
  it("o motivo é um cartão e os botões do rail são 52/48px", () => {
    setup();
    expect(
      screen.getByText("Motivo da correção").closest("section"),
    ).toHaveClass("rounded-[32px]", "bg-card");
    expect(
      rail().getByRole("button", { name: "Registrar correção" }),
    ).toHaveClass("h-[52px]", "rounded-full", "font-heading", "font-bold");
    expect(cancelLink()).toHaveClass("h-12", "rounded-full", "bg-accent");
  });

  it("o hero é o da correção: h1, subtítulo, contexto e o voltar 'Resumo' para o resumo", () => {
    setup();

    expect(
      screen.getByRole("heading", { level: 1, name: "Corrigir passagem" }),
    ).toBeInTheDocument();
    expect(screen.getByText(HERO.subtitle)).toBeInTheDocument();
    expect(screen.getByText(HERO.context)).toBeInTheDocument();
    expect(backLink()).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
  });
});

describe("CorrectionForm: campos", () => {
  it("o motivo é o Textarea surface: 16px sem o md:text-sm, 3 linhas", () => {
    setup();
    expect(reasonField()).toHaveAttribute("data-slot", "textarea");
    expect(reasonField()).toHaveAttribute("rows", "3");
    expect(reasonField()).not.toHaveClass("md:text-sm");
    expect(reasonField()).not.toHaveClass("text-[15px]");
  });
});

describe("CorrectionForm", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("começa com os valores vigentes, o motivo vazio e o botão com o nome do resultado", () => {
    setup();

    expect(occurrencesField()).toHaveValue("Chuva forte");
    expect(nextShiftField()).toHaveValue("Conferir as redes");
    expect(quantityField("Rede de proteção")).toHaveValue("2");
    expect(quantityField("Fita adesiva")).toHaveValue("10");
    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
    expect(reasonField()).toHaveValue("");
    expect(reasonField()).toHaveAttribute("maxlength", "500");
    expect(
      screen.getByText("Obrigatório. Aparece na lista de correções."),
    ).toBeInTheDocument();
    expect(submit()).toHaveTextContent("Registrar correção");
    expect(cancelLink()).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
  });

  it("sem motivo: erro no campo, a action não é chamada e o digitado fica", async () => {
    const { user } = setup();

    await user.type(occurrencesField(), " e granizo");
    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.click(submit());

    expect(
      await screen.findByText("Informe o motivo da correção."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute("aria-invalid", "true");
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
    expect(occurrencesField()).toHaveValue("Chuva forte e granizo");
    expect(quantityField("Rede de proteção")).toHaveValue("3");
  });

  it("motivo só com espaços também é recusado", async () => {
    const { user } = setup();

    await user.type(reasonField(), "     ");
    await user.click(submit());

    expect(
      await screen.findByText("Informe o motivo da correção."),
    ).toBeInTheDocument();
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("envia o estado completo desejado e o motivo; sucesso mostra o toast e volta ao resumo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 2 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.clear(nextShiftField());
    await user.type(nextShiftField(), "Nada pendente");
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`),
    );
    expect(mocks.correctHandoverAction).toHaveBeenCalledWith({
      id: HANDOVER_ID,
      reason: "Contagem errada",
      occurrencesText: "Chuva forte",
      nextShiftText: "Nada pendente",
      items: [
        { itemId: NETS_ID, quantity: 3, note: "" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Correção registrada.");
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("a observação do item entra na correção, mesmo sem tocar no ✓ (o texto aberto é confirmado ao registrar)", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    await user.type(reasonField(), "Faltou anotar");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "Rasgada" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("o X da observação descarta o texto digitado: nada dele vai na correção", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
    );
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "" },
        { itemId: TAPE_ID, quantity: 11, note: "Pedir mais" },
      ],
    });
  });

  it("NO_CHANGES: mostra a mensagem, não navega e mantém tudo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail(
        "NO_CHANGES",
        "Nada foi alterado. Mude algum campo para registrar a correção.",
      ),
    );
    const { user } = setup();

    await user.type(reasonField(), "Só conferindo");
    await user.click(submit());

    expect(
      await screen.findByText(
        "Nada foi alterado. Mude algum campo para registrar a correção.",
      ),
    ).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(reasonField()).toHaveValue("Só conferindo");
    expect(submit()).toBeEnabled();
  });

  it("erro do servidor no motivo aparece no campo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail("INVALID_INPUT", "O motivo pode ter no máximo 500 caracteres.", {
        reason: "O motivo pode ter no máximo 500 caracteres.",
      }),
    );
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(
      await screen.findByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute("aria-invalid", "true");
    expect(reasonField()).toHaveValue("Motivo");
  });

  it("recusa de domínio (FORBIDDEN) aparece inline e o digitado fica", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail(
        "FORBIDDEN",
        "Só um administrador pode corrigir uma passagem confirmada.",
      ),
    );
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
    );
    await user.type(reasonField(), "Tentativa");
    await user.click(submit());

    expect(
      await screen.findByText(
        "Só um administrador pode corrigir uma passagem confirmada.",
      ),
    ).toBeInTheDocument();
    expect(quantityField("Fita adesiva")).toHaveValue("11");
    expect(reasonField()).toHaveValue("Tentativa");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("exceção da action vira a mensagem genérica, sem vazar o texto", async () => {
    mocks.correctHandoverAction.mockRejectedValue(new Error("rede caiu"));
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(
      await screen.findByText("Não foi possível concluir. Tente de novo."),
    ).toBeInTheDocument();
    expect(screen.queryByText("rede caiu")).not.toBeInTheDocument();
  });

  it("enquanto registra: 'Registrando…' desabilitado, no rail e na barra, e um envio só", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.correctHandoverAction.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    await waitFor(() => expect(submit()).toHaveTextContent("Registrando…"));
    expect(submit()).toBeDisabled();
    expect(barSubmit()).toHaveTextContent("Registrando…");
    expect(barSubmit()).toBeDisabled();
    await user.click(submit());
    expect(mocks.correctHandoverAction).toHaveBeenCalledTimes(1);

    finish(ok({ changes: 1 }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  });

  it("sem itens no setor: corrige só os textos", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup(makeState({ controls: [], stock: [] }));

    await user.clear(occurrencesField());
    await user.type(occurrencesField(), "Sem ocorrências");
    await user.type(reasonField(), "Texto errado");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      occurrencesText: "Sem ocorrências",
      items: [],
    });
  });

  it("sem id de passagem (estado impossível): recusa sem chamar a action", async () => {
    const { user } = setup(makeState({ handoverId: null }));

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(
      await screen.findByText("Passagem não encontrada. Atualize a página."),
    ).toBeInTheDocument();
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
    expect(cancelLink()).toHaveAttribute("href", "/passagens");
    expect(backLink()).toHaveAttribute("href", "/passagens");
  });
});

describe("CorrectionForm: rail com as alterações e os selos 'Era X'", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("o rail tem o cartão de alterações e o de ação, sem o checklist", () => {
    setup();

    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(
      rail().getByText(
        "Altere os valores ao lado. O servidor registra só o que mudou.",
      ),
    ).toBeInTheDocument();
    expect(
      rail().getByRole("button", { name: "Registrar correção" }),
    ).toBeInTheDocument();
    expect(cancelLink()).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
  });

  it("mexer na quantidade põe a linha no rail e o selo 'Era 2'; voltar ao original tira os dois", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(
      rail().getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(rail().getByText("Rede de proteção")).toBeInTheDocument();
    expect(rail().getByText("2 → 3")).toBeInTheDocument();
    expect(screen.getByText("Era 2")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Diminuir Rede de proteção" }),
    );
    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Era 2")).not.toBeInTheDocument();
  });

  it("só a observação mudou: 'observação' no rail e 'Era outra obs.' no item", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Uma com defeito{Enter}",
    );

    expect(
      rail().getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(rail().getByText("observação")).toBeInTheDocument();
    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();
  });

  it("o que o servidor descarta não vira alteração (espaço duplicado na observação)", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    );
    const field = screen.getByRole("textbox", {
      name: "Observação de Fita adesiva",
    });
    await user.clear(field);
    await user.type(field, "Pedir  mais{Enter}");

    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("os textos entram como 'texto' e o título conta os campos", async () => {
    const { user } = setup();

    await user.type(occurrencesField(), " e granizo");
    await user.type(nextShiftField(), " hoje");

    expect(
      rail().getByRole("heading", { name: "2 campos alterados" }),
    ).toBeInTheDocument();
    expect(rail().getAllByText("texto")).toHaveLength(2);
    expect(rail().getByText("Ocorrências do turno")).toBeInTheDocument();
    expect(rail().getByText("Fica para o próximo turno")).toBeInTheDocument();
  });

  it("excluir a observação mostra o aviso com 'Desfazer'; desfazer repõe o texto e zera as alterações", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Excluir observação de Fita adesiva" }),
    );

    expect(
      screen.queryByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    ).toBeInTheDocument();
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    const [options] = mocks.showUndoToast.mock.calls[0] ?? [];
    expect(options).toMatchObject({ message: "Observação excluída." });
    expect(
      rail().getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();

    act(() => options.onUndo());

    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
  });
});

describe("CorrectionForm: erro do motivo (PD-E17)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  const reasonCard = () => reasonField().closest("section");

  it("sem erro o cartão não tem contorno nem alerta", () => {
    setup();

    expect(reasonCard()).not.toHaveAttribute("data-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("motivo vazio (caminho do cliente): contorno, alerta e foco no campo", async () => {
    const { user } = setup();

    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o motivo da correção.",
    );
    expect(reasonCard()).toHaveAttribute("data-invalid", "true");
    expect(reasonField()).toHaveFocus();
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("motivo vazio pelo botão da barra: o mesmo erro e o mesmo foco", async () => {
    const { user } = setup();

    await user.click(barSubmit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o motivo da correção.",
    );
    expect(reasonField()).toHaveFocus();
  });

  it("erro do servidor no motivo (caminho do servidor): contorno e foco no campo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail("INVALID_INPUT", "O motivo pode ter no máximo 500 caracteres.", {
        reason: "O motivo pode ter no máximo 500 caracteres.",
      }),
    );
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O motivo pode ter no máximo 500 caracteres.",
    );
    expect(reasonCard()).toHaveAttribute("data-invalid", "true");
    await waitFor(() => expect(reasonField()).toHaveFocus());
  });

  it("digitar o motivo tira o erro e o contorno", async () => {
    const { user } = setup();

    await user.click(submit());
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    await user.type(reasonField(), "Contagem errada");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(reasonCard()).not.toHaveAttribute("data-invalid");
  });

  it("sem motivo E sem alteração: o motivo vem primeiro (o NO_CHANGES do servidor não é chamado)", async () => {
    const { user } = setup();

    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o motivo da correção.",
    );
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("o Registrar fica habilitado mesmo sem alteração e sem motivo", () => {
    setup();

    expect(submit()).toBeEnabled();
    expect(barSubmit()).toBeEnabled();
  });
});

describe("CorrectionForm: a barra (abaixo de 1080)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("tem 'Cancelar' e 'Registrar' (nome acessível 'Registrar correção')", () => {
    setup();

    expect(barCancelLink()).toHaveAttribute(
      "href",
      `/passagens/${HANDOVER_ID}`,
    );
    expect(barSubmit()).toHaveTextContent(/^Registrar$/);
    expect(
      within(region("bar")).getByRole("button", { name: "Registrar correção" }),
    ).toBe(barSubmit());
  });

  it("'Registrar' da barra envia a correção como o do rail", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.type(reasonField(), "Contagem errada");
    await user.click(barSubmit());

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`),
    );
    expect(mocks.correctHandoverAction).toHaveBeenCalledTimes(1);
  });

  it("'Cancelar' da barra, com alteração, abre o mesmo diálogo", async () => {
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");
    await user.click(barCancelLink());

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });

  it("não tem status de salvamento (a correção não tem autosave)", () => {
    setup();

    expect(within(region("bar")).queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/Salvo às/)).not.toBeInTheDocument();
  });
});

describe("CorrectionForm: Cancelar", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("sem alteração e sem motivo navega direto, sem diálogo", async () => {
    setup();
    // `fireEvent.click` devolve false quando alguém chamou preventDefault: aqui o navegador tem de seguir o link.
    expect(fireEvent.click(cancelLink())).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelLink()).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
  });

  it("ctrl+clique com alteração deixa o navegador abrir em outra aba, sem diálogo", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    expect(fireEvent.click(cancelLink(), { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(cancelLink(), { metaKey: true })).toBe(true);
    expect(fireEvent.click(cancelLink(), { shiftKey: true })).toBe(true);
    expect(fireEvent.click(cancelLink(), { button: 1 })).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("com o envio pendente o Cancelar não abre o diálogo", async () => {
    mocks.correctHandoverAction.mockReturnValue(new Promise(() => {}));
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());
    await waitFor(() => expect(submit()).toBeDisabled());
    expect(fireEvent.click(cancelLink())).toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelLink()).toHaveAttribute("aria-disabled", "true");
    // Visual de desabilitado: só vale com o aria-disabled, que some quando não está pendente.
    expect(cancelLink()).toHaveClass(
      "aria-disabled:opacity-60",
      "aria-disabled:pointer-events-none",
    );
  });

  it("com o envio pendente o Descartar correção fica desabilitado", async () => {
    mocks.correctHandoverAction.mockReturnValue(new Promise(() => {}));
    const { user, container } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());
    const discard = await screen.findByRole("button", {
      name: "Descartar correção",
    });
    expect(discard).toBeEnabled();
    const form = container.querySelector("form");
    if (!form) throw new Error("form ausente");
    fireEvent.submit(form);
    await waitFor(() => expect(discard).toBeDisabled());
    await user.click(discard);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("com motivo digitado abre o diálogo e Continuar mantém o texto", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("As alterações e o motivo digitados serão perdidos."),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Continuar corrigindo" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(reasonField()).toHaveValue("Contagem errada");
    expect(mocks.push).not.toHaveBeenCalled();
    await waitFor(() => expect(cancelLink()).toHaveFocus());
  });

  it("Descartar correção navega para o resumo", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());
    await user.click(
      await screen.findByRole("button", { name: "Descartar correção" }),
    );
    expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`);
  });

  it("alteração de quantidade sem motivo também pede confirmação", async () => {
    const { user } = setup();
    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.click(cancelLink());
    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });

  it("motivo só com espaços não conta como texto", async () => {
    const { user } = setup();
    await user.type(reasonField(), "   ");
    await user.click(cancelLink());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("observação digitada e ainda aberta pede confirmação; o editor aberto e vazio não", async () => {
    const { user } = setup();
    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    expect(fireEvent.click(cancelLink())).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    await user.click(cancelLink());
    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });
});

describe("CorrectionForm: o voltar 'Resumo' do hero (PD-E14)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("sem alteração e sem motivo segue o link, sem diálogo", () => {
    setup();

    expect(fireEvent.click(backLink())).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("com alteração abre o diálogo 'Descartar a correção?' e Descartar leva ao resumo", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.click(backLink());

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Descartar correção" }));
    expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`);
  });

  it("com motivo digitado e 'Continuar corrigindo' mantém o texto", async () => {
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");
    await user.click(backLink());
    await user.click(
      await screen.findByRole("button", { name: "Continuar corrigindo" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(reasonField()).toHaveValue("Contagem errada");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("ctrl+clique deixa o navegador abrir em outra aba, sem diálogo", async () => {
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");

    expect(fireEvent.click(backLink(), { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(backLink(), { button: 1 })).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("com o envio pendente não navega nem abre o diálogo", async () => {
    mocks.correctHandoverAction.mockReturnValue(new Promise(() => {}));
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());
    await waitFor(() => expect(submit()).toBeDisabled());

    expect(fireEvent.click(backLink())).toBe(false);
    expect(backLink()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("CorrectionForm: aviso ao fechar a aba (beforeunload, PD-E14)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  // Devolve true quando alguém pediu o aviso (preventDefault).
  function closeTab(): boolean {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it("sem alteração e sem motivo não avisa", () => {
    setup();

    expect(closeTab()).toBe(false);
  });

  it("com quantidade alterada avisa; voltar ao original para de avisar", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(closeTab()).toBe(true);

    await user.click(
      screen.getByRole("button", { name: "Diminuir Rede de proteção" }),
    );
    expect(closeTab()).toBe(false);
  });

  it("com motivo digitado avisa; só espaços não", async () => {
    const { user } = setup();

    await user.type(reasonField(), "   ");
    expect(closeTab()).toBe(false);

    await user.type(reasonField(), "Contagem errada");
    expect(closeTab()).toBe(true);
  });

  it("com texto de observação aberto e não confirmado avisa; editor aberto e vazio não", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    expect(closeTab()).toBe(false);

    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    expect(closeTab()).toBe(true);
  });

  it("ao desmontar o aviso sai", async () => {
    const { user, unmount } = setup();

    await user.type(reasonField(), "Contagem errada");
    expect(closeTab()).toBe(true);

    unmount();
    expect(closeTab()).toBe(false);
  });
});
```

- [ ] **Step 23: Rodar e ver falhar**

Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx` · Expected: FAIL. Hoje o `CorrectionForm` não aceita `hero`, não tem `data-slot="rail"` nem `data-slot="bar"` ("região rail ausente"), nem o voltar "Resumo", nem o cartão de alterações.

- [ ] **Step 24: Implementar** — substitua o arquivo inteiro `src/components/passagens/CorrectionForm.tsx` por este. A Task 11 já ligou o formulário a `useNoteDrafts` e aos handlers de observação com estado local; este arquivo reúne tudo (confira com um diff contra o que a Task 11 deixou: nada além do que está abaixo deve se perder).

```tsx
"use client";

import { cn } from "cn";
import { ChevronLeft, CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { correctHandoverAction } from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import {
  PAGE_HERO_BACK_CLASS,
  PageHero,
} from "@/components/app-shell/PageHero";
import { RailLayout } from "@/components/app-shell/RailLayout";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { showUndoToast } from "@/components/ui/toast-undo";
import {
  type FieldErrors,
  INVALID_INPUT_MESSAGE,
} from "@/features/admin/result";
import { firstFieldErrors } from "@/features/admin/schemas";
import { normalizeItemNote } from "@/features/handovers/fieldRules";
import type { HandoverFormState } from "@/features/handovers/formState";
import { handoverChanges } from "@/features/handovers/handoverChanges";
import {
  applyChange,
  initialValues,
  sameValues,
} from "@/features/handovers/handoverValues";
import { REASON_MAX_LENGTH } from "@/features/handovers/limits";
import { HANDOVER_NOT_FOUND_MESSAGE } from "@/features/handovers/messages";
import { correctHandoverSchema } from "@/features/handovers/schemas";
import type { FieldValues } from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";

import { CorrectionChangesCard } from "./CorrectionChangesCard";
import { HandoverFields } from "./HandoverFields";
import { HandoverStickyBar } from "./HandoverStickyBar";
import { useNoteDrafts } from "./useNoteDrafts";

// Sem o clique enquanto envia: o link sai da tela por aria-disabled, não por `disabled`.
const EXIT_LINK_DISABLED =
  "aria-disabled:pointer-events-none aria-disabled:opacity-60";

// Correção de passagem confirmada (D13): sem salvamento automático. Tudo vai
// de uma vez, com o motivo, e é o servidor que calcula o que mudou. O formulário
// monta o próprio hero porque o voltar "Resumo" passa pelo mesmo diálogo do
// "Cancelar" (PD-E14).
export function CorrectionForm({
  state,
  hero,
}: {
  state: HandoverFormState & { mode: "correction" };
  hero: { subtitle: string; context: string };
}) {
  const uid = useId();
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const noteDrafts = useNoteDrafts();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  // O que a passagem tem hoje: a base do "Era X", da lista de alterações e do `dirty`.
  const [original] = useState(() => initialValues(state));
  const [values, setValues] = useState<FieldValues>(original);
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  // Sobe a cada erro do motivo: o efeito abaixo foca o campo DEPOIS do commit (o campo fica
  // desabilitado enquanto envia, e só foca habilitado).
  const [reasonFocus, setReasonFocus] = useState(0);

  const lines = [...state.controls, ...state.stock];
  const backHref = state.handoverId
    ? handoverHref(state.handoverId)
    : "/passagens";
  const changes = handoverChanges(original, values, lines);

  // Texto de observação aberto que difere do salvo: ainda não está em `values`, mas se perde se
  // a pessoa sair (PT-D1). O editor aberto e vazio não conta.
  const openNoteText = Object.entries(noteDrafts.drafts).some(
    ([itemId, text]) =>
      (normalizeItemNote(text) ?? "") !== (values.notes[itemId] ?? ""),
  );
  // Há o que perder: algum valor mudou, o motivo tem texto (só espaços não conta) ou há
  // observação digitada e ainda aberta.
  const dirty =
    !sameValues(values, original) || reason.trim() !== "" || openNoteText;

  useEffect(() => {
    if (reasonFocus > 0) reasonRef.current?.focus();
  }, [reasonFocus]);

  // Recarregar ou fechar a aba com alteração, motivo ou observação aberta pede confirmação.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Observação: confirmar grava só se o texto mudou; excluir apaga e oferece "Desfazer".
  // Sem autosave: os dois só mexem no estado local.
  function confirmNote(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text === undefined) return;
    setValues((current) =>
      (current.notes[itemId] ?? "") === text
        ? current
        : applyChange(current, { field: "note", itemId, value: text }),
    );
  }

  function deleteNote(itemId: string) {
    const previous = values.notes[itemId] ?? "";
    noteDrafts.cancel(itemId);
    setValues((current) =>
      applyChange(current, { field: "note", itemId, value: "" }),
    );
    showUndoToast({
      message: "Observação excluída.",
      onUndo: () =>
        setValues((current) =>
          applyChange(current, { field: "note", itemId, value: previous }),
        ),
    });
  }

  // O "Resumo" do hero, o "Cancelar" do rail e o da barra: o mesmo guarda de saída.
  function guardExit(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    if (pending) {
      event.preventDefault();
      return;
    }
    if (!dirty) return;
    event.preventDefault();
    setDiscardOpen(true);
  }
  const exitLink = {
    href: backHref,
    "aria-disabled": pending || undefined,
    onClick: guardExit,
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFieldErrors({});
    setFormError(null);

    // Nenhum texto digitado fica para trás: as observações abertas entram antes de validar
    // (PD-E6). Ficam também em `values`, para um erro não fazê-las voltar ao salvo.
    const confirmed = noteDrafts.confirmAll();
    const submitted = confirmed.reduce<FieldValues>(
      (acc, { itemId, value }) =>
        applyChange(acc, { field: "note", itemId, value }),
      values,
    );
    if (confirmed.length > 0) setValues(submitted);

    const id = state.handoverId;
    if (id === null) {
      setFormError(HANDOVER_NOT_FOUND_MESSAGE);
      return;
    }

    const input = {
      id,
      reason,
      occurrencesText: submitted.occurrencesText,
      nextShiftText: submitted.nextShiftText,
      items: lines.map((line) => ({
        itemId: line.itemId,
        quantity: submitted.quantities[line.itemId] ?? line.quantity,
        note: submitted.notes[line.itemId] ?? "",
      })),
    };
    const parsed = correctHandoverSchema.safeParse(input);
    if (!parsed.success) {
      const errors = firstFieldErrors(parsed.error);
      setFieldErrors(errors);
      setFormError(
        errors.reason
          ? null
          : (parsed.error.issues[0]?.message ?? INVALID_INPUT_MESSAGE),
      );
      if (errors.reason) setReasonFocus((tick) => tick + 1);
      return;
    }

    const result = await run(() => correctHandoverAction(input), {
      showError: false,
      success: "Correção registrada.",
    });
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors?.reason ? null : result.message);
      if (result.fieldErrors?.reason) setReasonFocus((tick) => tick + 1);
      return;
    }
    router.push(handoverHref(id));
  }

  const reasonError = fieldErrors.reason;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <PageHero
        title="Corrigir passagem"
        subtitle={hero.subtitle}
        context={hero.context}
        back={
          <Link
            {...exitLink}
            className={cn(PAGE_HERO_BACK_CLASS, EXIT_LINK_DISABLED)}
          >
            <ChevronLeft aria-hidden />
            Resumo
          </Link>
        }
      />

      <RailLayout
        rail={
          <div className="flex flex-col gap-4">
            <CorrectionChangesCard rows={changes} />
            <section className="flex flex-col gap-3.5 rounded-[28px] bg-card p-6">
              <Button
                type="submit"
                size="pill-md"
                className="w-full"
                disabled={pending}
              >
                {pending ? "Registrando…" : "Registrar correção"}
              </Button>
              <Link
                {...exitLink}
                className={cn(
                  buttonVariants({ variant: "surface", size: "pill" }),
                  "w-full bg-accent",
                  EXIT_LINK_DISABLED,
                )}
              >
                Cancelar
              </Link>
            </section>
          </div>
        }
        bar={
          <HandoverStickyBar status={null} lastSaved={null} onRetry={() => {}}>
            <Link
              {...exitLink}
              className={cn(
                buttonVariants({ variant: "surface", size: "pill" }),
                "bg-accent px-4",
                EXIT_LINK_DISABLED,
              )}
            >
              Cancelar
            </Link>
            <Button
              type="submit"
              size="pill"
              className="px-[18px]"
              aria-label={pending ? undefined : "Registrar correção"}
              disabled={pending}
            >
              {pending ? "Registrando…" : "Registrar"}
            </Button>
          </HandoverStickyBar>
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          <HandoverFields
            controls={state.controls}
            stock={state.stock}
            values={values}
            onChange={(change) =>
              setValues((current) => applyChange(current, change))
            }
            onCommit={() => {}}
            disabled={pending}
            canManageCatalog={false}
            itemsHref={`/admin/itens?setor=${state.ref.sectorId}`}
            noteDrafts={noteDrafts}
            onNoteConfirm={confirmNote}
            onNoteDelete={deleteNote}
            originals={original}
          />

          <section
            data-invalid={reasonError ? "true" : undefined}
            className="flex flex-col gap-2 rounded-[32px] bg-card p-8 max-md:p-5.5 data-invalid:inset-ring-2 data-invalid:inset-ring-destructive"
          >
            <Field data-invalid={reasonError ? true : undefined}>
              <FieldLabel
                htmlFor={`${uid}-reason`}
                className="font-heading text-[20px] leading-[normal] font-bold"
              >
                Motivo da correção
              </FieldLabel>
              <FieldDescription className="text-[14px]">
                Obrigatório. Aparece na lista de correções.
              </FieldDescription>
              <Textarea
                ref={reasonRef}
                id={`${uid}-reason`}
                variant="surface"
                rows={3}
                maxLength={REASON_MAX_LENGTH}
                className="min-h-24"
                value={reason}
                disabled={pending}
                onChange={(event) => {
                  setReason(event.target.value);
                  // Digitar o motivo tira o erro (o protótipo faz o mesmo).
                  if (fieldErrors.reason) {
                    setFieldErrors((current) => ({
                      ...current,
                      reason: undefined,
                    }));
                  }
                }}
                aria-invalid={reasonError ? true : undefined}
                aria-describedby={
                  reasonError ? `${uid}-reason-error` : undefined
                }
              />
              {reasonError && (
                <FieldError
                  id={`${uid}-reason-error`}
                  className="flex items-center gap-1.5 text-[14px] font-semibold"
                >
                  <CircleAlert aria-hidden className="size-3.5 flex-none" />
                  {reasonError}
                </FieldError>
              )}
            </Field>
          </section>

          {formError && <FieldError>{formError}</FieldError>}
        </div>
      </RailLayout>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Descartar a correção?</DialogTitle>
            <DialogDescription>
              As alterações e o motivo digitados serão perdidos.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Continuar corrigindo
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => router.push(backHref)}
            >
              Descartar correção
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
```

- [ ] **Step 25: Ligar o `HandoverDetail` ao novo formulário** — `src/components/passagens/HandoverDetail.tsx`

O `CorrectionForm` monta o próprio hero: a correção sai do `EditShell` (que continua só para a edição direta). Troque o ramo `if (state.mode === "correction") { … }` (o que a Task 17 deixou, com `<EditShell>…<CorrectionForm …/></EditShell>`) por:

```tsx
      if (state.mode === "correction") {
        return (
          <CorrectionForm
            state={{ ...state, mode: state.mode }}
            hero={{
              subtitle:
                "Esta passagem já foi confirmada. A correção fica registrada com o motivo.",
              context,
            }}
          />
        );
      }
```

- [ ] **Step 26: Os testes de `HandoverDetail.edit.test.tsx` que mudam** — `src/components/passagens/HandoverDetail.edit.test.tsx`

(a) No caso "admin vê o formulário de correção com os valores vigentes", troque este trecho:

```ts
      expect(
        screen.getByRole("button", { name: "Registrar correção" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute(
        "href",
        `/passagens/${id}`,
      );
```

por:

```ts
      expect(
        within(regionNode("rail")).getByRole("button", {
          name: "Registrar correção",
        }),
      ).toBeInTheDocument();
      expect(
        within(regionNode("rail")).getByRole("link", { name: "Cancelar" }),
      ).toHaveAttribute("href", `/passagens/${id}`);
```

(b) No `describe("passagem confirmada (correção com motivo, só admin)")`, acrescente este caso depois de "a correção com motivo não mostra a seção de solicitações":

```ts
    it("a correção tem o rail em dois cartões e a barra com Cancelar e Registrar", async () => {
      const world = await seed();
      const id = await confirmed(world);
      mocks.requireUser.mockResolvedValue(world.asAdmin);

      await renderDetail(id, EDIT);

      const rail = within(regionNode("rail"));
      expect(
        rail.getByRole("heading", { name: "Nenhuma alteração ainda" }),
      ).toBeInTheDocument();
      expect(
        rail.getByRole("button", { name: "Registrar correção" }),
      ).toBeInTheDocument();
      const bar = within(regionNode("bar"));
      expect(bar.getByRole("link", { name: "Cancelar" })).toHaveAttribute(
        "href",
        `/passagens/${id}`,
      );
      expect(
        bar.getByRole("button", { name: "Registrar correção" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Antes de entregar" }),
      ).not.toBeInTheDocument();
    });
```

- [ ] **Step 27: Rodar e ver passar**

Run: `bunx vitest run src/components/passagens/CorrectionForm.test.tsx src/components/passagens/HandoverDetail.edit.test.tsx src/components/passagens/HandoverDetail.test.tsx src/components/passagens/HandoverFields.test.tsx src/components/passagens/HandoverFields.originals.test.tsx src/components/passagens/ItemLineField.changed.test.tsx src/components/app-shell/PageHero.back.test.tsx src/features/handovers/handoverChanges.test.ts src/components/passagens/CorrectionChangesCard.test.tsx` · Expected: PASS.

Se o caso "o voltar 'Resumo'… com o envio pendente" ou o do foco do servidor ficar intermitente, confira que o `Textarea` repassa o `ref` (React 19: o `ref` entra por `props`, e o `Textarea` espalha `{...props}` no `<textarea>`).

- [ ] **Step 28: Registrar no `ui-registry.md`**

(a) Entrada nova, antes do cabeçalho `### Solicitações — \`src/components/solicitacoes/*\` (Fase 4)`. Use a ferramenta Edit em `.context/ui-registry.md` com `old_string` = `### Solicitações — \`src/components/solicitacoes/*\` (Fase 4)` e `new_string` = o bloco abaixo seguido de uma linha vazia e do mesmo cabeçalho:

```
### CorrectionChangesCard
- **Status:** ✅ pronto (2026-12-01)
- **Local:** `src/components/passagens/CorrectionChangesCard.tsx`
- **Propósito:** o cartão "N campos alterados" do rail da Corrigir com motivo: mostra o que o servidor vai registrar, antes de o admin registrar.
- **Como funciona:** props `{ rows: readonly HandoverChangeRow[] }` (as linhas vêm de `handoverChanges`, `features/handovers/handoverChanges.ts`). Cartão de raio 28, `bg-card`, padding 24, gap 12; título Satoshi 700 18 (`changesTitle`: "Nenhuma alteração ainda", "1 campo alterado", "N campos alterados"); sem linhas, a ajuda 14 em `muted-foreground` ("Altere os valores ao lado. O servidor registra só o que mudou."); com linhas, uma por campo: o nome à esquerda com reticências (`min-w-0 truncate`) e, à direita, Geist Mono 12 com `tabular-nums` ("18 → 20", "observação" ou "texto"). A comparação usa a mesma normalização do servidor (PD-E8). Sem estado e sem `"use client"`.
- **Usa:** `HandoverChangeRow`, `changesTitle`, tokens `card`, `muted-foreground`.
- **Histórico:** 2026-12-01 — criado na Passagem de turno refeita (Task 18).
```

(b) `Histórico` das entradas que mudaram. Grave cada frase com a ferramenta Write no arquivo indicado e rode o comando ao lado:

- `.git/sdd/visual-passagem-de-turno/reg-18-CorrectionForm.txt`:
```
2026-12-01 — Passagem de turno refeita (Task 18): reescrito sobre o `RailLayout` (`railBelow="hide"`): o rail tem o `CorrectionChangesCard` ("N campos alterados", sem checklist) e o cartão de ação ("Registrar correção" `pill-md`, "Cancelar" `pill` 48 `bg-accent`), a barra (abaixo de 1080) tem "Cancelar" e "Registrar" (o botão da barra leva `aria-label="Registrar correção"`) sobre o `HandoverStickyBar` sem status; monta o próprio hero (`PageHero` com `back`): o voltar "Resumo", o "Cancelar" do rail e o da barra passam pelo mesmo diálogo "Descartar a correção?" (PD-E14); `beforeunload` com alteração, motivo ou observação aberta e digitada; as observações abertas entram ao registrar (PT-D1); erro do motivo (PD-E17): contorno `inset-ring` de 2px em `--destructive` no cartão (`data-invalid`), mensagem com `role="alert"` e foco no campo pelos dois caminhos (cliente e servidor), e digitar o motivo tira o erro; o motivo é `Textarea variant="surface"` (3 linhas, mínimo 96). Prop nova `hero: { subtitle, context }`.
```
Run: `node scripts/visual/registry.mjs CorrectionForm historico "$(cat .git/sdd/visual-passagem-de-turno/reg-18-CorrectionForm.txt)"`

- `.git/sdd/visual-passagem-de-turno/reg-18-PageHero.txt`:
```
2026-12-01 — Passagem de turno refeita (Task 18): prop `back?: ReactNode` substitui o link de voltar (`backHref` e `backLabel` são ignorados) para a tela que protege a saída (a Corrigir com motivo); a classe do voltar sai como `PAGE_HERO_BACK_CLASS`, a mesma de antes.
```
Run: `node scripts/visual/registry.mjs PageHero historico "$(cat .git/sdd/visual-passagem-de-turno/reg-18-PageHero.txt)"`

- `.git/sdd/visual-passagem-de-turno/reg-18-ItemLineField.txt`:
```
2026-12-01 — Passagem de turno refeita (Task 18): `changedFrom` desenha o selo "Era X" (`Badge info sm` com `PencilLine` 11) logo depois do nome, no mesmo `flex-wrap` (gap 10) e antes do contador; "Era outra obs." quando só a observação mudou. Só a Corrigir com motivo o passa.
```
Run: `node scripts/visual/registry.mjs ItemLineField historico "$(cat .git/sdd/visual-passagem-de-turno/reg-18-ItemLineField.txt)"`

- `.git/sdd/visual-passagem-de-turno/reg-18-HandoverFields.txt`:
```
2026-12-01 — Passagem de turno refeita (Task 18): prop `originals?: FieldValues | null` (só a Corrigir com motivo): cada linha de item recebe `changedFrom(originals, values, itemId)` para o selo "Era X". Sem `originals` nenhum selo.
```
Run: `node scripts/visual/registry.mjs HandoverFields historico "$(cat .git/sdd/visual-passagem-de-turno/reg-18-HandoverFields.txt)"`

- `.git/sdd/visual-passagem-de-turno/reg-18-HandoverDetail.txt`:
```
2026-12-01 — Passagem de turno refeita (Task 18): a correção com motivo sai do `EditShell` (que fica só para a edição direta): o `CorrectionForm` recebe `hero` (subtítulo e contexto) e monta o próprio hero, com o voltar "Resumo" protegido pelo diálogo de descarte.
```
Run: `node scripts/visual/registry.mjs HandoverDetail historico "$(cat .git/sdd/visual-passagem-de-turno/reg-18-HandoverDetail.txt)"`

Expected em cada comando: `ok: <Componente> (historico)`.

- [ ] **Step 29: Guardas, tipos e lint**

Run: `bunx biome check --write src/features/handovers/handoverChanges.ts src/features/handovers/handoverChanges.test.ts src/components/passagens/CorrectionChangesCard.tsx src/components/passagens/CorrectionChangesCard.test.tsx src/components/app-shell/PageHero.tsx src/components/app-shell/PageHero.back.test.tsx src/components/passagens/ItemLineField.tsx src/components/passagens/ItemLineField.changed.test.tsx src/components/passagens/HandoverFields.tsx src/components/passagens/HandoverFields.originals.test.tsx src/components/passagens/CorrectionForm.tsx src/components/passagens/CorrectionForm.test.tsx src/components/passagens/HandoverDetail.tsx src/components/passagens/HandoverDetail.edit.test.tsx` · Expected: sem erro.
Run: `bun run check-types` · Expected: sem erro (o `CorrectionForm` exige `hero`; o `HandoverDetail` o passa).
Run: `bun run lint` · Expected: sem erro.
Run: `bunx vitest run src/app/rawColors.test.ts src/app/mutedBackground.test.ts src/app/motionUsage.test.ts test/uiRegistryDoc.test.ts` · Expected: PASS (só tokens; nenhum `bg-muted`; nenhuma transição literal; `CorrectionChangesCard` está no registro).

- [ ] **Step 30: Commit** — grave `.git/sdd/visual-passagem-de-turno/msg-task-18.txt` com a ferramenta Write:

```
feat(passagens): Corrigir com motivo com alterações, selos "Era X" e saída protegida

Função pura handoverChanges (mesma normalização do servidor) alimenta o
cartão "N campos alterados" do rail e o selo "Era X" de cada item. O
CorrectionForm vira RailLayout com o cartão de ação e a barra (Cancelar e
Registrar), o erro do motivo ganha contorno, alerta e foco pelos dois
caminhos, e o voltar "Resumo" do hero passa pelo diálogo de descarte, com
beforeunload quando há alteração, motivo ou observação aberta. PageHero
ganha o slot back.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/handovers/handoverChanges.ts src/features/handovers/handoverChanges.test.ts src/components/passagens/CorrectionChangesCard.tsx src/components/passagens/CorrectionChangesCard.test.tsx src/components/app-shell/PageHero.tsx src/components/app-shell/PageHero.back.test.tsx src/components/passagens/ItemLineField.tsx src/components/passagens/ItemLineField.changed.test.tsx src/components/passagens/HandoverFields.tsx src/components/passagens/HandoverFields.originals.test.tsx src/components/passagens/CorrectionForm.tsx src/components/passagens/CorrectionForm.test.tsx src/components/passagens/HandoverDetail.tsx src/components/passagens/HandoverDetail.edit.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-18.txt` · Expected: commit criado, `pre-commit` (`visual:names`) e `commit-msg` passam.

Registro para o passe de pixel (o controlador roda; a tarefa só registra): mexeu no `PageHero` (a classe do voltar foi movida, sem mudar valor), no `ItemLineField` e no `HandoverFields`: rodar de novo os pares de Passagens (`preenchendo-*`) além dos de `corrigir` e `corrigir-motivo`; o selo "Era X", o erro do motivo e a lista de alterações não têm medida do protótipo (`medidas.md §6`): valem as do README e entram nos estados `motivo-alterado` e `motivo-erro` da §10.2.

> **Nota da montagem:** a fiação da observação no `CorrectionForm` segue a da Task 11, inclusive o `dismissUndoToast` na desmontagem (nota da Task 11).

---

### Task 19: Seed visual e configuração de tela da D

**Spec:** §10.1, §10.2 · **Redator:** R9 · **Depende de:** Task 9

**Files:**
- Modify: `scripts/visual/vocabulary.mjs` (`history.receiptNote` e `history.countReason`)
- Modify: `scripts/visual/seed/world.ts` (`resetVariable` reativa itens e setores)
- Modify: `scripts/visual/seed/states/index.ts` (`StateSeeder` pode devolver `{ handover }`; `StateFile.handover`; `seedState` espalha o retorno)
- Modify: `scripts/visual/seed/states/passagem-de-turno.ts` (reescrito: os 12 estados da spec §10.1)
- Modify: `scripts/visual/screens/passagem-de-turno.mjs` (reescrito: promovido de `.git/sdd/visual-passagem-de-turno/screen.mjs`)
- Modify: `scripts/visual/screen.mjs` (só o JSDoc do `StateFile`)
- Test: `test/visual/vocabulary.test.ts`, `test/visual/seed.test.ts`, `test/visual/screens.test.ts`

**Interfaces:**
- Consumes: `insertHandover`, `insertHandoverItem`, `insertHandoverCorrection`, `insertRequest`, `insertRequestEvent` (`test/fixtures.ts`);
  `suggestedTarget` (`seed/states/inicio.ts`); `saoPauloAt`, `saoPauloDate`, `sectorIdByName`, `userIdByEmail`,
  `destinationIdByName` (`seed/world.ts`); `getHandoverSummary` (Task 9) e `listOpenRequestsAtDelivery` só nos testes.
- Produces:
  - `VISUAL_TEXTS.history.receiptNote = "Conferido com a doca norte."` e `VISUAL_TEXTS.history.countReason = "Contagem refeita com a doca"`.
  - `StateSeeder = (db, ctx) => Promise<void | { handover?: string }>`; `StateFile.handover?: string` (o id da passagem que o par abre;
    `resolvePath` de `screen.mjs` já troca `{handover}` pelo campo de mesmo nome).
  - Os estados `passagem-de-turno:` `preenchendo`, `preenchendo-cheio`, `sem-itens`, `sem-turnos`, `resumo-aguardando`,
    `resumo-voce-entregou`, `resumo-confirmada`, `resumo-corrigida`, `resumo-inativo`, `resumo-nao-confirmada`, `corrigir`,
    `corrigir-motivo`. Os oito últimos devolvem `{ handover }`.
  - A tela `passagem-de-turno` (43 estados: 15 cópias do protótipo × 2 temas, 11 de interação, `resumo-nao-confirmada` nos dois temas sem cópia).

**Testes existentes que mudam** (`grep -rn "passagem-de-turno" test`, só `test/visual/seed.test.ts` cita o estado):
- `seed.test.ts`, "STATES tem os seis do Início e o rico": a lista ganha os 11 nomes novos (o `preenchendo` já está nela).
- `seed.test.ts`, bloco "passagem-de-turno:preenchendo — faz o que o comentário promete": os dois casos de hoje partem de um
  `preenchendo` que tinha ocorrência, uma observação e dois turnos desligados; o novo não tem texto nem desliga turno. O bloco é
  substituído pelos blocos novos do Step 9 (o "estado seguinte herda tudo ativo" continua, agora cobrindo turnos, itens e setores).
- `screens.test.ts`: o primeiro bloco (lê a pasta inteira) já valida a configuração nova e a semente de cada estado; só entram um
  `import` e um bloco novo.

- [ ] **Step 1: Escrever o teste do vocabulário que falha**

Em `test/visual/vocabulary.test.ts`, dentro de `describe("textos", ...)`, logo depois do caso "a correção vai do texto antigo para o
de ocorrências, que são diferentes":

```ts
  it("a observação do recebimento e o motivo da contagem (Passagem de turno) são textos próprios, sem repetir os outros", () => {
    const { history } = VISUAL_TEXTS;
    expect(history.receiptNote).toBe("Conferido com a doca norte.");
    expect(history.countReason).toBe("Contagem refeita com a doca");
    const others = [
      history.occurrences,
      history.nextShift,
      history.note,
      history.correctionOld,
      history.correctionReason,
    ];
    expect(others).not.toContain(history.receiptNote);
    expect(others).not.toContain(history.countReason);
    expect(history.receiptNote).not.toBe(history.countReason);
  });
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run test/visual/vocabulary.test.ts` · Expected: FAIL com "expected undefined to be 'Conferido com a doca norte.'"

- [ ] **Step 3: Implementar o vocabulário**

Em `scripts/visual/vocabulary.mjs`, a linha do `@typedef` de `history`:

```js
 * @property {{ occurrences: string, nextShift: string, note: string, correctionOld: string, correctionReason: string }} history
```

vira:

```js
 * @property {{ occurrences: string, nextShift: string, note: string, correctionOld: string, correctionReason: string, receiptNote: string, countReason: string }} history
```

e, no objeto `VISUAL_TEXTS`, o bloco `history` ganha as duas linhas depois de `correctionReason`:

```js
  history: {
    occurrences: "Rampa parada por 40 minutos por causa do vento.",
    nextShift: "Conferir as capas da posição 6.\nRepor stretch no box 2.",
    note: "Uma com defeito",
    correctionOld: "Rampa parada.",
    correctionReason: "Faltou o tempo de parada",
    receiptNote: "Conferido com a doca norte.",
    countReason: "Contagem refeita com a doca",
  },
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run test/visual/vocabulary.test.ts` · Expected: PASS (os dois casos contra a lista de nomes proibidos
  rodam se `.git/sdd/nomes-proibidos.txt` existe; um achado é texto a trocar, nunca teste a pular)

- [ ] **Step 5: Escrever o teste do `resetVariable` que falha**

Em `test/visual/seed.test.ts`, logo antes do bloco `describe("passagem-de-turno:preenchendo — faz o que o comentário promete", ...)`
(o Step 9 o troca), um bloco novo:

```ts
describe("resetVariable — itens e setores desligados por um estado voltam", () => {
  it("reativa todos os itens e todos os setores (sem-itens e resumo-inativo não vazam para o estado seguinte)", async () => {
    await db.update(item).set({ active: false });
    await db.update(sector).set({ active: false });
    expect(await db.$count(item, eq(item.active, true))).toBe(0);
    expect(await db.$count(sector, eq(sector.active, true))).toBe(0);

    await seedState(db, "inicio:primeiro", { now: NOW });

    expect(await db.$count(item, eq(item.active, false))).toBe(0);
    expect(await db.$count(sector, eq(sector.active, false))).toBe(0);
    expect(await db.$count(item)).toBe(9);
    expect(await db.$count(sector)).toBe(4);
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run test/visual/seed.test.ts -t "reativa todos os itens"` · Expected: FAIL com "expected 9 to be +0" (os itens continuam desligados)

- [ ] **Step 7: Implementar o `resetVariable`**

Em `scripts/visual/seed/world.ts`, o comentário e o corpo de `resetVariable` (o resto da função não muda):

```ts
/**
 * A parte variável, zerada antes de cada estado: passagens, solicitações e o histórico delas; todos
 * os turnos ativos e com o `createdAt` do mundo base (os estados o mexem para limitar os pares da
 * fonte e o próximo não pode herdar); todos os setores e itens ativos (`sem-itens` e `resumo-inativo`
 * da Passagem de turno os desligam); todas as pessoas ativas; os itens de volta a `control` em
 * `unidade`; os convites pendentes cancelados (o primeiro acesso exige zero pendentes).
 */
export async function resetVariable(db: SeedDb): Promise<void> {
  await db.delete(requestComment);
  await db.delete(requestStatusEvent);
  await db.delete(requestItem);
  await db.delete(request);
  await db.delete(handoverCorrection);
  await db.delete(handoverItem);
  await db.delete(handover);
  await db.update(shift).set({ active: true, createdAt: SHIFTS_CREATED_AT });
  await db.update(sector).set({ active: true });
  await db.update(user).set({ deactivatedAt: null });
  await db
    .update(item)
    .set({ kind: "control", unit: "unidade", active: true });
  await db
    .update(invite)
    .set({ cancelledAt: new Date() })
    .where(and(isNull(invite.usedAt), isNull(invite.cancelledAt)));
}
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run test/visual/seed.test.ts -t "reativa todos os itens"` · Expected: PASS

- [ ] **Step 9: Escrever os testes dos estados (substituem o bloco "passagem-de-turno:preenchendo")**

(a) Em `test/visual/seed.test.ts`, os imports. Acrescente `getHandoverSummary` e `listOpenRequestsAtDelivery` e `userIdByEmail`:

```ts
import {
  type HistoryFilters,
  parseHistoryFilters,
} from "@/features/handovers/historyFilters";
import { getHandoverSummary } from "@/features/handovers/summary";
import { STALE_AFTER_MS } from "@/features/requests/limits";
import { listOpenRequestsAtDelivery } from "@/features/requests/open";
import { isStale } from "@/features/requests/stale";
```

```ts
import {
  type PersonKey,
  saoPauloAt,
  saoPauloDate,
  seedBase,
  userIdByEmail,
  type WorldFile,
} from "../../scripts/visual/seed/world";
```

(b) No caso "STATES tem os seis do Início e o rico", a lista de chaves (ordenada) troca a linha
`"passagem-de-turno:preenchendo",` por estas doze, na ordem:

```ts
      "passagem-de-turno:corrigir",
      "passagem-de-turno:corrigir-motivo",
      "passagem-de-turno:preenchendo",
      "passagem-de-turno:preenchendo-cheio",
      "passagem-de-turno:resumo-aguardando",
      "passagem-de-turno:resumo-confirmada",
      "passagem-de-turno:resumo-corrigida",
      "passagem-de-turno:resumo-inativo",
      "passagem-de-turno:resumo-nao-confirmada",
      "passagem-de-turno:resumo-voce-entregou",
      "passagem-de-turno:sem-itens",
      "passagem-de-turno:sem-turnos",
```

(c) O bloco inteiro `describe("passagem-de-turno:preenchendo — faz o que o comentário promete", ...)` (dois casos) é apagado e,
no lugar dele, entram estes dois blocos:

```ts
// Passagem de turno (handoff #3, spec §10.1). 18:05 de uma sexta em São Paulo: o relógio visual sai das 18:00 e o turno
// sugerido é o Turno 2. Às 18:00 em ponto o Turno 1 (que já terminou) empata a distância com o Turno 2 e vence; o seed
// roda minutos depois da subida do app visual, então o instante do teste fica fora do empate.
const D_NOW = new Date("2026-11-27T21:05:00Z");
const ADMIN = authzOf({ role: "admin" });
const idOf = (key: PersonKey) => userIdByEmail(db, VISUAL_PEOPLE[key].email);

async function itemsOf(handoverId: string) {
  return db
    .select({
      name: item.name,
      quantity: handoverItem.quantity,
      note: handoverItem.note,
    })
    .from(handoverItem)
    .innerJoin(item, eq(item.id, handoverItem.itemId))
    .where(eq(handoverItem.handoverId, handoverId))
    .orderBy(item.sortOrder);
}

async function handoverById(id: string | undefined) {
  if (id === undefined) throw new Error("teste: o estado não devolveu a passagem");
  const [row] = await db.select().from(handover).where(eq(handover.id, id));
  if (!row) throw new Error("teste: a passagem do estado não existe");
  return row;
}

async function summaryOf(id: string | undefined) {
  const row = await handoverById(id);
  const result = await getHandoverSummary(db, ADMIN, row.id);
  if (!result.ok) throw new Error(`teste: ${result.message}`);
  return result.summary;
}

describe("passagem-de-turno — Preenchendo (os estados da spec §10.1)", () => {
  it("preenchendo: o rascunho de hoje no Turno 2 (Rede 3, Stretch 12, Cinta 1), sem textos, salvo às 17:58 pela Ana", async () => {
    const file = await seedState(db, "passagem-de-turno:preenchendo", {
      now: D_NOW,
    });
    expect(file.handover).toBeUndefined();
    const rows = await db.select().from(handover);
    expect(rows).toHaveLength(1);
    const [draft] = rows;
    if (!draft) throw new Error("teste: sem rascunho");
    expect(draft).toMatchObject({
      status: "draft",
      operationalDate: "2026-11-27",
      occurrencesText: "",
      nextShiftText: "",
      updatedBy: await idOf("ana"),
    });
    expect(draft.updatedAt.toISOString()).toBe("2026-11-27T20:58:00.000Z");
    const [turn] = await db
      .select({ name: shift.name })
      .from(shift)
      .where(eq(shift.id, draft.shiftId));
    expect(turn?.name).toBe("Turno 2");
    expect(await itemsOf(draft.id)).toEqual([
      { name: "Rede de proteção", quantity: 3, note: null },
      { name: "Stretch", quantity: 12, note: null },
      { name: "Cinta azul", quantity: 1, note: null },
    ]);
    // O Stretch é estoque em rolo em todo estado (como no `geral:rico`).
    const [stretch] = await db
      .select({ kind: item.kind, unit: item.unit })
      .from(item)
      .where(eq(item.name, "Stretch"));
    expect(stretch).toEqual({ kind: "stock", unit: "rolo" });
  });

  it("preenchendo: as duas solicitações abertas (a 1ª solicitada desde 22/11 21:00, a 2ª em separação desde 23/11 21:00), as duas paradas", async () => {
    await seedState(db, "passagem-de-turno:preenchendo", { now: D_NOW });
    const rows = await db
      .select({
        status: request.status,
        description: request.description,
        statusChangedAt: request.statusChangedAt,
      })
      .from(request)
      .orderBy(request.statusChangedAt);
    expect(rows.map((r) => [r.status, r.description])).toEqual([
      ["requested", VISUAL_TEXTS.staleRequests[0]?.description],
      ["in_transit", VISUAL_TEXTS.staleRequests[1]?.description],
    ]);
    expect(rows.map((r) => r.statusChangedAt.toISOString())).toEqual([
      "2026-11-23T00:00:00.000Z",
      "2026-11-24T00:00:00.000Z",
    ]);
    for (const row of rows) {
      expect(isStale(row.status, row.statusChangedAt, D_NOW)).toBe(true);
    }
  });

  it("preenchendo-cheio: o mesmo rascunho, com a observação na Rede e os dois textos", async () => {
    await seedState(db, "passagem-de-turno:preenchendo-cheio", {
      now: D_NOW,
    });
    const [draft] = await db.select().from(handover);
    if (!draft) throw new Error("teste: sem rascunho");
    expect(draft.occurrencesText).toBe(VISUAL_TEXTS.history.occurrences);
    expect(draft.nextShiftText).toBe(VISUAL_TEXTS.history.nextShift);
    expect(await itemsOf(draft.id)).toEqual([
      {
        name: "Rede de proteção",
        quantity: 3,
        note: VISUAL_TEXTS.history.note,
      },
      { name: "Stretch", quantity: 12, note: null },
      { name: "Cinta azul", quantity: 1, note: null },
    ]);
  });

  it("sem-itens: os três itens do ULD desligados (os dos outros setores não), com o rascunho salvo", async () => {
    await seedState(db, "passagem-de-turno:sem-itens", { now: D_NOW });
    const uld = sectorOf("ULD");
    expect(
      await db.$count(
        item,
        and(eq(item.sectorId, uld), eq(item.active, false)),
      ),
    ).toBe(3);
    expect(await db.$count(item, eq(item.active, true))).toBe(6);
    expect(await db.$count(handover, eq(handover.status, "draft"))).toBe(1);
  });

  it("sem-turnos: os três turnos do ULD desligados (os dos outros setores não) e nenhum rascunho", async () => {
    await seedState(db, "passagem-de-turno:sem-turnos", { now: D_NOW });
    const uld = sectorOf("ULD");
    expect(
      await db.$count(
        shift,
        and(eq(shift.sectorId, uld), eq(shift.active, false)),
      ),
    ).toBe(3);
    expect(await db.$count(shift, eq(shift.active, true))).toBe(9);
    expect(await db.$count(handover)).toBe(0);
  });

  it("funciona em outro setor (--setor=Carga, só dois itens) e o rascunho é desse setor", async () => {
    const file = await seedState(db, "passagem-de-turno:preenchendo", {
      sector: "Carga",
      now: D_NOW,
    });
    expect(file.sector).toBe("Carga");
    const [draft] = await db.select().from(handover);
    expect(draft?.sectorId).toBe(sectorOf("Carga"));
    expect(
      (await itemsOf(draft?.id ?? "")).map((line) => line.quantity),
    ).toEqual([3, 12]);
  });

  it("setor desconhecido lança antes de apagar qualquer coisa", async () => {
    await seedState(db, "passagem-de-turno:preenchendo", { now: D_NOW });
    await expect(
      seedState(db, "passagem-de-turno:sem-itens", {
        sector: "Nada",
        now: D_NOW,
      }),
    ).rejects.toThrow("setor Nada não existe");
    expect(await db.$count(handover)).toBe(1);
  });

  it("o estado seguinte herda turnos, itens e setores ativos (sem-turnos, sem-itens e resumo-inativo não vazam)", async () => {
    for (const name of ["sem-turnos", "sem-itens", "resumo-inativo"]) {
      await seedState(db, `passagem-de-turno:${name}`, { now: D_NOW });
      await seedState(db, "inicio:admin", { now: D_NOW });
      expect(await db.$count(shift, eq(shift.active, false)), name).toBe(0);
      expect(await db.$count(item, eq(item.active, false)), name).toBe(0);
      expect(await db.$count(sector, eq(sector.active, false)), name).toBe(0);
      expect(await db.$count(handoverItem), name).toBe(0);
    }
  });
});

describe("passagem-de-turno — Resumo e Corrigir (os estados da spec §10.1)", () => {
  const DETAIL_STATES = [
    "resumo-aguardando",
    "resumo-voce-entregou",
    "resumo-confirmada",
    "resumo-corrigida",
    "resumo-inativo",
    "resumo-nao-confirmada",
    "corrigir",
    "corrigir-motivo",
  ] as const;

  it.each(
    DETAIL_STATES,
  )("%s devolve o id da entrega de 26/11 do Turno 2 (Rede 20 com observação, Stretch 15, Cinta 0, entregue às 21:52)", async (name) => {
    const file = await seedState(db, `passagem-de-turno:${name}`, {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row).toMatchObject({
      operationalDate: "2026-11-26",
      shiftNameSnapshot: "Turno 2",
      occurrencesText: VISUAL_TEXTS.history.occurrences,
      nextShiftText: VISUAL_TEXTS.history.nextShift,
    });
    expect(row.deliveredAt?.toISOString()).toBe("2026-11-27T00:52:00.000Z");
    expect(await itemsOf(row.id)).toEqual([
      {
        name: "Rede de proteção",
        quantity: 20,
        note: VISUAL_TEXTS.history.note,
      },
      { name: "Stretch", quantity: 15, note: null },
      { name: "Cinta azul", quantity: 0, note: null },
    ]);
    // O snapshot da entrega leva o Stretch em rolo.
    const [stretch] = await db
      .select({
        kind: handoverItem.itemKindSnapshot,
        unit: handoverItem.itemUnitSnapshot,
      })
      .from(handoverItem)
      .innerJoin(item, eq(item.id, handoverItem.itemId))
      .where(
        and(eq(handoverItem.handoverId, row.id), eq(item.name, "Stretch")),
      );
    expect(stretch).toEqual({ kind: "stock", unit: "rolo" });
  });

  it("resumo-aguardando: entregue pelo Bruno, sem confirmação, situação 'awaiting', o admin pode confirmar", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-aguardando", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row).toMatchObject({
      status: "delivered",
      deliveredBy: await idOf("bruno"),
      confirmedBy: null,
    });
    const summary = await summaryOf(file.handover);
    expect(summary.situation).toBe("awaiting");
    expect(summary.corrected).toBe(false);
    expect(summary.capabilities.canConfirm).toBe(true);
  });

  it("resumo-voce-entregou: a mesma entrega, entregue pelo Diego (quem olha)", async () => {
    const file = await seedState(
      db,
      "passagem-de-turno:resumo-voce-entregou",
      { now: D_NOW },
    );
    const row = await handoverById(file.handover);
    expect(row.status).toBe("delivered");
    expect(row.deliveredBy).toBe(await idOf("diego"));
  });

  it("resumo-confirmada: confirmada pela Carla às 22:06 com a observação do recebimento, sem correção", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-confirmada", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    expect(row).toMatchObject({
      status: "confirmed",
      deliveredBy: await idOf("bruno"),
      confirmedBy: await idOf("carla"),
      confirmationNote: VISUAL_TEXTS.history.receiptNote,
    });
    expect(row.confirmedAt?.toISOString()).toBe("2026-11-27T01:06:00.000Z");
    expect(await db.$count(handoverCorrection)).toBe(0);
    const summary = await summaryOf(file.handover);
    expect(summary.situation).toBe("confirmed");
    expect(summary.corrected).toBe(false);
  });

  it("resumo-corrigida: a confirmada com as duas correções da Ana em 27/11 às 09:10, na ordem do protótipo", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-corrigida", {
      now: D_NOW,
    });
    const corrections = await db
      .select({
        field: handoverCorrection.field,
        oldValue: handoverCorrection.oldValue,
        newValue: handoverCorrection.newValue,
        reason: handoverCorrection.reason,
        correctedBy: handoverCorrection.correctedBy,
        correctedAt: handoverCorrection.correctedAt,
      })
      .from(handoverCorrection)
      .orderBy(handoverCorrection.correctedAt);
    expect(
      corrections.map((c) => [c.field, c.oldValue, c.newValue, c.reason]),
    ).toEqual([
      ["item_quantity", "18", "20", VISUAL_TEXTS.history.countReason],
      [
        "occurrences_text",
        VISUAL_TEXTS.history.correctionOld,
        VISUAL_TEXTS.history.occurrences,
        VISUAL_TEXTS.history.correctionReason,
      ],
    ]);
    const ana = await idOf("ana");
    for (const c of corrections) expect(c.correctedBy).toBe(ana);
    expect(corrections[0]?.correctedAt.toISOString()).toBe(
      "2026-11-27T12:10:00.000Z",
    );
    const summary = await summaryOf(file.handover);
    expect(summary.corrected).toBe(true);
    expect(summary.situation).toBe("confirmed");
  });

  it("resumo-inativo: só o ULD fica inativo, a entrega continua legível", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-inativo", {
      now: D_NOW,
    });
    expect(await db.$count(sector, eq(sector.active, false))).toBe(1);
    expect(
      await db.$count(
        sector,
        and(eq(sector.id, sectorOf("ULD")), eq(sector.active, false)),
      ),
    ).toBe(1);
    const summary = await summaryOf(file.handover);
    expect(summary.sectorActive).toBe(false);
    expect(summary.situation).toBe("awaiting");
  });

  it("resumo-nao-confirmada: a de 26/11 aguardando e uma mais nova do ULD (27/11, Turno 1), então 'unconfirmed'", async () => {
    const file = await seedState(
      db,
      "passagem-de-turno:resumo-nao-confirmada",
      { now: D_NOW },
    );
    const summary = await summaryOf(file.handover);
    expect(summary.situation).toBe("unconfirmed");
    expect(await db.$count(handover)).toBe(2);
    const [newer] = await db
      .select()
      .from(handover)
      .where(eq(handover.operationalDate, "2026-11-27"));
    expect(newer).toMatchObject({
      status: "delivered",
      shiftNameSnapshot: "Turno 1",
      deliveredBy: await idOf("carla"),
    });
    expect(newer?.deliveredAt?.toISOString()).toBe("2026-11-27T16:52:00.000Z");
    expect(file.handover).not.toBe(newer?.id);
  });

  it("corrigir: entregue e sem confirmação, o admin edita direto; corrigir-motivo: confirmada, o admin corrige com motivo", async () => {
    const edit = await seedState(db, "passagem-de-turno:corrigir", {
      now: D_NOW,
    });
    expect((await handoverById(edit.handover)).status).toBe("delivered");
    expect((await summaryOf(edit.handover)).capabilities.canEditDirectly).toBe(
      true,
    );
    const reason = await seedState(db, "passagem-de-turno:corrigir-motivo", {
      now: D_NOW,
    });
    expect((await handoverById(reason.handover)).status).toBe("confirmed");
    expect(await db.$count(handoverCorrection)).toBe(0);
    expect(
      (await summaryOf(reason.handover)).capabilities.canCorrectWithReason,
    ).toBe(true);
  });

  it("o retrato das abertas na entrega tem as duas solicitações; hoje a 1ª continua solicitada e a 2ª está entregue", async () => {
    const file = await seedState(db, "passagem-de-turno:resumo-aguardando", {
      now: D_NOW,
    });
    const row = await handoverById(file.handover);
    const snapshot = await listOpenRequestsAtDelivery(db, ADMIN, {
      sectorId: row.sectorId,
      deliveredAt: row.deliveredAt ?? D_NOW,
    });
    expect(snapshot.total).toBe(2);
    expect(snapshot.staleCount).toBe(2);
    expect(
      snapshot.rows.map((r) => [r.status, r.statusNow, r.daysInStatus]),
    ).toEqual([
      ["requested", "requested", 4],
      ["in_transit", "delivered", 3],
    ]);
    const [moved] = await db
      .select({ at: request.statusChangedAt })
      .from(request)
      .where(eq(request.status, "delivered"));
    expect(moved?.at.toISOString()).toBe("2026-11-27T11:00:00.000Z");
  });

  it("o estado seguinte desfaz o anterior (passagens, correções e solicitações somem)", async () => {
    await seedState(db, "passagem-de-turno:resumo-corrigida", { now: D_NOW });
    await seedState(db, "inicio:primeiro", { now: D_NOW });
    expect(await db.$count(handover)).toBe(0);
    expect(await db.$count(handoverCorrection)).toBe(0);
    expect(await db.$count(request)).toBe(0);
  });
});
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run test/visual/seed.test.ts` · Expected: FAIL (a lista de `STATES` não tem os 11 nomes novos;
  os casos `passagem-de-turno:...` lançam "estado desconhecido: passagem-de-turno:preenchendo-cheio" e o `preenchendo` de hoje ainda
  tem ocorrência e desliga dois turnos)

- [ ] **Step 11: Implementar o retorno `{ handover }` no registro dos estados**

Em `scripts/visual/seed/states/index.ts`. Os tipos (o `StateContext` não muda):

```ts
export type StateContext = { sector: string; now: Date };
// Os seeders de lista não devolvem nada; os de detalhe (resumo e correção da Passagem de turno) devolvem o id da passagem
// que o par abre, e o `seedState` o grava no `state.json` como `handover` (o `{handover}` do caminho da tela).
// biome-ignore lint/suspicious/noConfusingVoidType: o seeder sem retorno e o que devolve o id são o mesmo tipo
type StateResult = void | { handover?: string };
export type StateSeeder = (
  db: SeedDb,
  ctx: StateContext,
) => Promise<StateResult>;
export type StateFile = {
  state: string;
  sector: string;
  sectorId: string;
  sectors: Record<string, string>;
  users: Record<PersonKey, string>;
  at: string;
  // Id da primeira solicitação semeada (estados de detalhe).
  request?: string;
  // Id da passagem que o estado de resumo ou de correção abre (a Passagem de turno).
  handover?: string;
};
```

E o fim do `seedState` (a transação e o retorno):

```ts
  let produced: { handover?: string } = {};
  await db.transaction(async (tx) => {
    await resetVariable(tx);
    const result = await seeder(tx, { sector, now });
    if (typeof result === "object") produced = result;
  });
  const firstRequest = await db.query.request.findFirst({
    orderBy: (r, { asc }) => [asc(r.createdAt), asc(r.id)],
  });
  return {
    state: name,
    sector,
    sectorId,
    sectors,
    users,
    at: now.toISOString(),
    request: firstRequest?.id,
    ...produced,
  };
}
```

- [ ] **Step 12: Reescrever os estados da Passagem de turno**

`scripts/visual/seed/states/passagem-de-turno.ts` (arquivo inteiro; o `preenchendo` de hoje some):

```ts
// Estados visuais do fluxo de passagem de turno (handoff #3, spec §10.1): só pessoas, turnos e textos
// inventados do vocabulário. As datas são relativas a `ctx.now` (o relógio visual, 27/11/2026 18:00 em
// São Paulo). Os estados de resumo e de correção devolvem o id da passagem que o par abre (`{handover}`).
// Em todo estado o Stretch é `stock` em `rolo` (como no `geral:rico`) e as duas solicitações abertas do
// ULD são as mesmas do snapshot da entrega.
import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { handover } from "@/db/schema/handovers";
import { request } from "@/db/schema/requests";
import { sector } from "@/db/schema/sectors";

import {
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertRequest,
  insertRequestEvent,
} from "../../../../test/fixtures";
import {
  VISUAL_PEOPLE,
  VISUAL_SHIFTS,
  VISUAL_TEXTS,
} from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type PersonKey,
  type SeedDb,
  saoPauloAt,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";
import { suggestedTarget } from "./inicio";

const DAY_MS = 24 * 60 * 60 * 1000;
// O item que vira estoque em rolo (spec §10.1).
const STOCK_ITEM = "Stretch";
// Quantidades na ordem do mundo base (sort_order): Rede de proteção, Stretch, Cinta azul. Um setor com menos itens
// usa só as primeiras (o `--setor` de outro setor continua funcionando).
const DRAFT_QUANTITIES = [3, 12, 1] as const;
const DELIVERED_QUANTITIES = [20, 15, 0] as const;
// A quantidade da Rede antes da correção da Ana (Rede 18 → 20).
const CORRECTED_FROM = "18";
// Índices em VISUAL_SHIFTS: a entrega de 26/11 é do Turno 2; a mais nova de `resumo-nao-confirmada`, do Turno 1.
const DELIVERED_SHIFT = 1;
const NEWER_SHIFT = 0;

function personId(db: SeedDb, key: PersonKey): Promise<string> {
  return userIdByEmail(db, VISUAL_PEOPLE[key].email);
}

/** O instante `hhmm` (São Paulo) do dia visual andado `daysAgo` dias para trás. */
function at(ctx: StateContext, daysAgo: number, hhmm: string): Date {
  return saoPauloAt(hhmm, new Date(ctx.now.getTime() - daysAgo * DAY_MS));
}

async function sectorItems(db: SeedDb, sectorId: string) {
  return db
    .select({ id: item.id, name: item.name })
    .from(item)
    .where(eq(item.sectorId, sectorId))
    .orderBy(item.sortOrder, item.id);
}

async function shiftAt(db: SeedDb, sectorId: string, index: number) {
  const name = VISUAL_SHIFTS[index]?.name;
  if (!name) throw new Error(`o vocabulário não tem o turno nº ${index + 1}`);
  const [row] = await db
    .select({ id: shift.id, name: shift.name })
    .from(shift)
    .where(and(eq(shift.sectorId, sectorId), eq(shift.name, name)));
  if (!row) throw new Error(`o setor não tem o turno ${name}`);
  return row;
}

async function stretchAsStock(db: SeedDb, sectorId: string): Promise<void> {
  await db
    .update(item)
    .set({ kind: "stock", unit: "rolo" })
    .where(and(eq(item.sectorId, sectorId), eq(item.name, STOCK_ITEM)));
}

/**
 * As duas solicitações abertas do ULD (as duas primeiras paradas do vocabulário): a 1ª solicitada desde 22/11 às
 * 21:00 (parada há 4 dias), a 2ª em separação desde 23/11 às 21:00 (há 3). Com `delivered`, a 2ª foi entregue em
 * 27/11 às 08:00 (depois da entrega da passagem: no resumo ela aparece "Agora: Entregue").
 */
async function seedOpenRequests(
  db: SeedDb,
  ctx: StateContext,
  options: { delivered: boolean },
): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const [first, second] = VISUAL_TEXTS.staleRequests;
  if (!first || !second) {
    throw new Error("o vocabulário não tem as duas solicitações paradas");
  }
  const ana = await personId(db, "ana");
  await insertRequest(db, {
    sectorId,
    createdBy: await personId(db, "bruno"),
    destinationId: await destinationIdByName(db, first.destination),
    description: first.description,
    status: "requested",
    createdAt: at(ctx, 5, "21:00"),
  });
  const moving = await insertRequest(db, {
    sectorId,
    createdBy: await personId(db, "carla"),
    destinationId: await destinationIdByName(db, second.destination),
    description: second.description,
    status: "in_transit",
    createdAt: at(ctx, 6, "12:00"),
    statusChangedAt: at(ctx, 4, "21:00"),
    statusChangedBy: ana,
  });
  if (!options.delivered) return;
  const deliveredAt = at(ctx, 0, "08:00");
  await db
    .update(request)
    .set({ status: "delivered", statusChangedAt: deliveredAt })
    .where(eq(request.id, moving.id));
  await insertRequestEvent(db, {
    requestId: moving.id,
    fromStatus: "in_transit",
    toStatus: "delivered",
    changedBy: ana,
    changedAt: deliveredAt,
  });
}

/**
 * O rascunho do turno sugerido (o Turno 2 às 18:05), salvo às 17:58 pela Ana: Rede 3, Stretch 12, Cinta 1. Com `full`,
 * a observação na Rede e os dois textos preenchidos (`preenchendo-cheio`).
 */
async function seedDraft(
  db: SeedDb,
  ctx: StateContext,
  options: { full: boolean },
): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  await stretchAsStock(db, sectorId);
  const target = await suggestedTarget(db, sectorId, ctx.now);
  const { history } = VISUAL_TEXTS;
  const created = await insertHandover(db, {
    sectorId,
    shiftId: target.shiftId,
    operationalDate: target.operationalDate,
    status: "draft",
    updatedBy: await personId(db, "ana"),
    ...(options.full
      ? {
          occurrencesText: history.occurrences,
          nextShiftText: history.nextShift,
        }
      : {}),
  });
  for (const [index, line] of (await sectorItems(db, sectorId)).entries()) {
    await insertHandoverItem(db, {
      handoverId: created.id,
      itemId: line.id,
      quantity: DRAFT_QUANTITIES[index] ?? 0,
      note: options.full && index === 0 ? history.note : null,
    });
  }
  await db
    .update(handover)
    .set({ updatedAt: at(ctx, 0, "17:58") })
    .where(eq(handover.id, created.id));
  await seedOpenRequests(db, ctx, { delivered: false });
}

/**
 * A entrega de 26/11 do Turno 2: Rede 20 (com a observação), Stretch 15, Cinta 0, os dois textos, entregue às 21:52.
 * Com `confirmedBy`, confirmada às 22:06 com a observação do recebimento; com `corrected`, as duas correções da Ana em
 * 27/11 às 09:10 (Rede 18 → 20 e a ocorrência). Devolve o id da passagem.
 */
async function seedDelivery(
  db: SeedDb,
  ctx: StateContext,
  options: { by: PersonKey; confirmedBy?: PersonKey; corrected?: boolean },
): Promise<string> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  await stretchAsStock(db, sectorId);
  const turn = await shiftAt(db, sectorId, DELIVERED_SHIFT);
  const by = await personId(db, options.by);
  const confirmer = options.confirmedBy
    ? await personId(db, options.confirmedBy)
    : undefined;
  const { history } = VISUAL_TEXTS;
  const created = await insertHandover(db, {
    sectorId,
    shiftId: turn.id,
    operationalDate: saoPauloDate(ctx.now, -1),
    status: confirmer ? "confirmed" : "delivered",
    shiftNameSnapshot: turn.name,
    occurrencesText: history.occurrences,
    nextShiftText: history.nextShift,
    deliveredBy: by,
    deliveredAt: at(ctx, 1, "21:52"),
    updatedBy: by,
    ...(confirmer
      ? {
          confirmedBy: confirmer,
          confirmedAt: at(ctx, 1, "22:06"),
          confirmationNote: history.receiptNote,
        }
      : {}),
  });
  const lines = await sectorItems(db, sectorId);
  for (const [index, line] of lines.entries()) {
    await insertHandoverItem(db, {
      handoverId: created.id,
      itemId: line.id,
      quantity: DELIVERED_QUANTITIES[index] ?? 0,
      note: index === 0 ? history.note : null,
      snapshot: true,
    });
  }
  if (options.corrected) {
    const first = lines[0];
    if (!first) throw new Error("o setor não tem item para a correção");
    const ana = await personId(db, "ana");
    const correctedAt = at(ctx, 0, "09:10");
    await insertHandoverCorrection(db, {
      handoverId: created.id,
      field: "item_quantity",
      itemId: first.id,
      oldValue: CORRECTED_FROM,
      newValue: String(DELIVERED_QUANTITIES[0]),
      reason: history.countReason,
      correctedBy: ana,
      correctedAt,
    });
    await insertHandoverCorrection(db, {
      handoverId: created.id,
      field: "occurrences_text",
      oldValue: history.correctionOld,
      newValue: history.occurrences,
      reason: history.correctionReason,
      correctedBy: ana,
      // Trinta segundos depois: a ordem da lista (correctedAt, id) fica a do protótipo.
      correctedAt: new Date(correctedAt.getTime() + 30_000),
    });
  }
  await seedOpenRequests(db, ctx, { delivered: true });
  return created.id;
}

/** Uma entrega mais nova do mesmo setor (27/11, Turno 1, entregue pela Carla às 13:52): a de 26/11 vira "Não confirmada". */
async function seedNewerDelivery(
  db: SeedDb,
  ctx: StateContext,
): Promise<void> {
  const sectorId = await sectorIdByName(db, ctx.sector);
  const turn = await shiftAt(db, sectorId, NEWER_SHIFT);
  const carla = await personId(db, "carla");
  await insertHandover(db, {
    sectorId,
    shiftId: turn.id,
    operationalDate: saoPauloDate(ctx.now, 0),
    status: "delivered",
    shiftNameSnapshot: turn.name,
    deliveredBy: carla,
    deliveredAt: at(ctx, 0, "13:52"),
    updatedBy: carla,
  });
}

export const PASSAGEM_DE_TURNO_STATES: Record<string, StateSeeder> = {
  preenchendo: (db, ctx) => seedDraft(db, ctx, { full: false }),
  "preenchendo-cheio": (db, ctx) => seedDraft(db, ctx, { full: true }),
  // Os itens do setor desligados; o rascunho continua salvo ("Último salvamento às 17:58").
  "sem-itens": async (db, ctx) => {
    await seedDraft(db, ctx, { full: false });
    const sectorId = await sectorIdByName(db, ctx.sector);
    await db
      .update(item)
      .set({ active: false })
      .where(eq(item.sectorId, sectorId));
  },
  // Os turnos do setor desligados (sem rascunho: não há turno para sugerir).
  "sem-turnos": async (db, ctx) => {
    const sectorId = await sectorIdByName(db, ctx.sector);
    await seedOpenRequests(db, ctx, { delivered: false });
    await db
      .update(shift)
      .set({ active: false })
      .where(eq(shift.sectorId, sectorId));
  },
  "resumo-aguardando": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, { by: "bruno" }),
  }),
  "resumo-voce-entregou": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, { by: "diego" }),
  }),
  "resumo-confirmada": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, {
      by: "bruno",
      confirmedBy: "carla",
    }),
  }),
  "resumo-corrigida": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, {
      by: "bruno",
      confirmedBy: "carla",
      corrected: true,
    }),
  }),
  "resumo-inativo": async (db, ctx) => {
    const id = await seedDelivery(db, ctx, { by: "bruno" });
    const sectorId = await sectorIdByName(db, ctx.sector);
    await db
      .update(sector)
      .set({ active: false })
      .where(eq(sector.id, sectorId));
    return { handover: id };
  },
  "resumo-nao-confirmada": async (db, ctx) => {
    const id = await seedDelivery(db, ctx, { by: "bruno" });
    await seedNewerDelivery(db, ctx);
    return { handover: id };
  },
  // A entrega aguardando (o admin corrige direto) e a confirmada (o admin corrige com motivo), abertas pela Ana.
  corrigir: async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, { by: "bruno" }),
  }),
  "corrigir-motivo": async (db, ctx) => ({
    handover: await seedDelivery(db, ctx, {
      by: "bruno",
      confirmedBy: "carla",
    }),
  }),
};
```

- [ ] **Step 13: Rodar e ver passar** — Run: `bunx vitest run test/visual/seed.test.ts` · Expected: PASS (todos os casos antigos e os novos)

- [ ] **Step 14: Escrever os testes da configuração de tela (que falham)**

Em `test/visual/screens.test.ts`: os imports ganham `resolvePath` e a configuração nova (em ordem alfabética):

```ts
import { resolvePath, validateScreen } from "../../scripts/visual/screen.mjs";
import inicio from "../../scripts/visual/screens/inicio.mjs";
import legibilidade from "../../scripts/visual/screens/legibilidade.mjs";
import passagemDeTurno from "../../scripts/visual/screens/passagem-de-turno.mjs";
import passagens from "../../scripts/visual/screens/passagens.mjs";
import provas from "../../scripts/visual/screens/provas.mjs";
```

e o import do vocabulário ganha `VISUAL_TEXTS`:

```ts
import {
  VISUAL_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_SHIFTS,
  VISUAL_TEXTS,
} from "../../scripts/visual/vocabulary.mjs";
```

e, no fim do arquivo, o bloco novo (a função `parses`, do alto do arquivo, é reaproveitada):

```ts
describe("screens/passagem-de-turno.mjs (handoff #3, spec §10.2)", () => {
  type Step = {
    kind: string;
    target?: { role?: string; name?: string; css?: string; text?: string };
    value?: string;
  };
  const NOVA = "/passagens/nova?setor={setor}";
  const RESUMO = "/passagens/{handover}";
  const CORRIGIR = "/passagens/{handover}?editar=1";
  const THEMES = [
    ["escuro", "dark"],
    ["claro", "light"],
  ] as const;
  // [cópia do protótipo, semente, pessoa, caminho]: o que a spec §10.1 e §10.2 pedem de cada par de base.
  const PAIRS = [
    ["preenchendo-admin", "preenchendo", "ana", NOVA],
    ["preenchendo-colega", "preenchendo", "diego", NOVA],
    ["preenchendo-erro", "preenchendo", "ana", NOVA],
    ["preenchendo-cheio", "preenchendo-cheio", "ana", NOVA],
    ["sem-itens-admin", "sem-itens", "ana", NOVA],
    ["sem-itens-colega", "sem-itens", "diego", NOVA],
    ["sem-turnos-admin", "sem-turnos", "ana", NOVA],
    ["sem-turnos-colega", "sem-turnos", "diego", NOVA],
    ["resumo-aguardando", "resumo-aguardando", "ana", RESUMO],
    ["resumo-voce-entregou", "resumo-voce-entregou", "diego", RESUMO],
    ["resumo-confirmada", "resumo-confirmada", "ana", RESUMO],
    ["resumo-corrigida", "resumo-corrigida", "ana", RESUMO],
    ["resumo-inativo", "resumo-inativo", "ana", RESUMO],
    ["corrigir", "corrigir", "ana", CORRIGIR],
    ["corrigir-motivo", "corrigir-motivo", "ana", CORRIGIR],
  ] as const;
  const WITH_1280 = [
    "preenchendo-admin",
    "preenchendo-erro",
    "preenchendo-cheio",
    "corrigir",
    "corrigir-motivo",
    "resumo-aguardando",
    "resumo-corrigida",
  ];
  const stepsOf = (name: string, side: "app" | "proto") =>
    (passagemDeTurno.states[name]?.steps?.[side] ?? []) as Step[];

  it("é válida", () => {
    expect(validateScreen(passagemDeTurno)).toEqual([]);
  });

  it("tem 43 estados: 30 pares de base, 11 de interação e o resumo-nao-confirmada nos dois temas", () => {
    const names = Object.keys(passagemDeTurno.states);
    expect(names).toHaveLength(43);
    expect(new Set(names).size).toBe(43);
    for (const [base] of PAIRS) {
      for (const [suffix] of THEMES) expect(names).toContain(`${base}-${suffix}`);
    }
    expect(names).toEqual(
      expect.arrayContaining([
        "observacao-editando-escuro",
        "observacao-editando-claro",
        "menu-turno-escuro",
        "menu-turno-claro",
        "motivo-alterado-escuro",
        "motivo-alterado-claro",
        "motivo-erro-escuro",
        "motivo-erro-claro",
        "demais-itens-escuro",
        "demais-itens-claro",
        "sidebar-recolhida-escuro",
        "resumo-nao-confirmada-escuro",
        "resumo-nao-confirmada-claro",
      ]),
    );
  });

  it("cada par de base usa a semente, a pessoa e o caminho da spec, no tema do nome, com a cópia de mesmo nome", () => {
    for (const [base, seed, person, path] of PAIRS) {
      for (const [suffix, theme] of THEMES) {
        expect(passagemDeTurno.states[`${base}-${suffix}`], base).toMatchObject({
          seed: `passagem-de-turno:${seed}`,
          person,
          theme,
          path,
          proto: `${base}-${suffix}`,
        });
      }
    }
  });

  it("os 30 pares usam as 30 cópias do protótipo, sem repetir (os estados de interação reaproveitam cópias de propósito)", () => {
    const pairNames = PAIRS.flatMap(([base]) =>
      THEMES.map(([suffix]) => `${base}-${suffix}`),
    );
    expect(pairNames).toHaveLength(30);
    const copies = pairNames.map((name) => passagemDeTurno.states[name]?.proto);
    expect(copies).toEqual(pairNames);
    expect(new Set(copies).size).toBe(30);
  });

  it("o 1280 (PD-E15) só nos sete pares da spec, com as três larguras; os outros ficam no padrão", () => {
    for (const [base] of PAIRS) {
      for (const [suffix] of THEMES) {
        const sizes = passagemDeTurno.states[`${base}-${suffix}`]?.sizes;
        if (WITH_1280.includes(base)) expect(sizes, base).toEqual([1440, 390, 1280]);
        else expect(sizes, base).toBeUndefined();
      }
    }
  });

  it("todo caminho de resumo e de correção usa {handover}, e a semente dele devolve a passagem", () => {
    for (const [, state] of Object.entries(passagemDeTurno.states)) {
      if (!state.path.includes("{handover}")) continue;
      expect(state.seed).toMatch(
        /^passagem-de-turno:(resumo-[a-z-]+|corrigir|corrigir-motivo)$/,
      );
      expect(Object.keys(STATES)).toContain(state.seed);
    }
    expect(resolvePath(RESUMO, { sectorId: "s-1", handover: "h-1" })).toBe(
      "/passagens/h-1",
    );
    expect(resolvePath(CORRIGIR, { sectorId: "s-1", handover: "h-1" })).toBe(
      "/passagens/h-1?editar=1",
    );
    expect(() => resolvePath(RESUMO, { sectorId: "s-1" })).toThrow(
      "marcador sem valor: {handover}",
    );
  });

  it("o resumo-nao-confirmada não tem cópia do protótipo (entra na legibilidade e no E2E, não no pixel)", () => {
    for (const name of [
      "resumo-nao-confirmada-escuro",
      "resumo-nao-confirmada-claro",
    ]) {
      expect(passagemDeTurno.states[name]).toMatchObject({
        seed: "passagem-de-turno:resumo-nao-confirmada",
        person: "ana",
        path: RESUMO,
        proto: null,
      });
    }
  });

  it("o preenchendo-erro: o app falha as ações e clica Aumentar e Diminuir; a cópia já abre com o erro (equivalence)", () => {
    for (const [suffix] of THEMES) {
      const state = passagemDeTurno.states[`preenchendo-erro-${suffix}`];
      expect(state?.equivalence).toMatch(/salvamento/);
      expect(stepsOf(`preenchendo-erro-${suffix}`, "proto")).toEqual([]);
      const kinds = stepsOf(`preenchendo-erro-${suffix}`, "app").map((s) => s.kind);
      expect(kinds).toEqual(["failRequests", "click", "click", "wait"]);
    }
  });

  it("os estados de interação (spec §10.2): os dois lados interagem, no mesmo estado de seed", () => {
    const cases = [
      ["observacao-editando", "passagem-de-turno:preenchendo-cheio", "preenchendo-cheio", 2],
      ["menu-turno", "passagem-de-turno:preenchendo", "preenchendo-admin", 1],
      ["motivo-alterado", "passagem-de-turno:corrigir-motivo", "corrigir-motivo", 1],
      ["motivo-erro", "passagem-de-turno:corrigir-motivo", "corrigir-motivo", 1],
      ["demais-itens", "passagem-de-turno:resumo-aguardando", "resumo-aguardando", 1],
    ] as const;
    for (const [name, seed, copy, interactions] of cases) {
      for (const [suffix, theme] of THEMES) {
        const state = passagemDeTurno.states[`${name}-${suffix}`];
        expect(state, name).toMatchObject({ seed, theme, proto: `${copy}-${suffix}` });
        for (const side of ["app", "proto"] as const) {
          const real = stepsOf(`${name}-${suffix}`, side).filter((s) =>
            ["click", "fill"].includes(s.kind),
          );
          expect(real, `${name} ${side}`).toHaveLength(interactions);
        }
        expect(state?.equivalence, name).toBeUndefined();
      }
    }
  });

  it("observacao-editando clica 'Adicionar observação em Cinta azul' e digita o texto do vocabulário", () => {
    const [click, fill] = stepsOf("observacao-editando-escuro", "app");
    expect(click?.target).toEqual({
      role: "button",
      name: "Adicionar observação em Cinta azul",
    });
    expect(fill?.target).toEqual({
      role: "textbox",
      name: "Observação de Cinta azul",
      exact: true,
    });
    expect(fill?.value).toBe(VISUAL_TEXTS.history.note);
    expect(stepsOf("observacao-editando-escuro", "proto")).toEqual(
      stepsOf("observacao-editando-escuro", "app"),
    );
  });

  it("o menu do turno abre pelo combobox 'Turno' no app e pelo botão do listbox no protótipo; a sidebar recolhida usa o nome de cada lado", () => {
    expect(stepsOf("menu-turno-escuro", "app")[0]?.target).toEqual({
      role: "combobox",
      name: "Turno",
    });
    expect(stepsOf("menu-turno-escuro", "proto")[0]?.target).toEqual({
      css: 'button[aria-haspopup="listbox"]',
    });
    const sidebar = passagemDeTurno.states["sidebar-recolhida-escuro"];
    expect(sidebar).toMatchObject({
      seed: "passagem-de-turno:preenchendo-cheio",
      sizes: [1440],
      proto: "preenchendo-cheio-escuro",
    });
    expect(stepsOf("sidebar-recolhida-escuro", "app")[0]?.target?.name).toBe(
      "Alternar menu",
    );
    expect(stepsOf("sidebar-recolhida-escuro", "proto")[0]?.target?.name).toBe(
      "Alternar barra lateral",
    );
  });

  it("nenhum passo nomeia pessoa; o único texto digitado é o do vocabulário", () => {
    const text = JSON.stringify(passagemDeTurno);
    for (const person of Object.values(VISUAL_PEOPLE)) {
      expect(text).not.toContain(person.name);
      expect(text).not.toContain(person.email);
    }
    expect(text).not.toContain("Teste");
    const typed = Object.keys(passagemDeTurno.states).flatMap((name) =>
      (["app", "proto"] as const).flatMap((side) =>
        stepsOf(name, side)
          .filter((step) => step.kind === "fill")
          .map((step) => step.value),
      ),
    );
    expect(typed.length).toBeGreaterThan(0);
    for (const value of typed) expect(value).toBe(VISUAL_TEXTS.history.note);
  });

  it("as máscaras são JavaScript que o navegador lê e cobrem o shell, as imagens e o 'Salvo às…' da barra da correção", () => {
    expect(parses(passagemDeTurno.masks ?? "")).toBe(true);
    expect(passagemDeTurno.masks).toContain("img");
    expect(passagemDeTurno.masks).toContain("76");
    expect(passagemDeTurno.masks).toContain("Registrar");
  });
});
```

- [ ] **Step 15: Rodar e ver falhar** — Run: `bunx vitest run test/visual/screens.test.ts` · Expected: FAIL com "expected 4 to have a length of 43" (a configuração de hoje tem 4 estados)

- [ ] **Step 16: Implementar a configuração da tela**

`scripts/visual/screens/passagem-de-turno.mjs` (arquivo inteiro; é o rascunho da Etapa 0.6, `.git/sdd/visual-passagem-de-turno/screen.mjs`,
promovido, com o seed, a pessoa e o caminho de cada estado e os de interação):

```js
// Configuração da tela Passagem de turno (handoff #3, spec §10.2): os 15 pares do protótipo em dois temas, os estados de
// interação e o `resumo-nao-confirmada` (sem cópia). O nome do arquivo é o nome da tela; as cópias do protótipo ficam em
// .git/sdd/visual-passagem-de-turno/proto/ (fora do git), feitas com as pessoas e os textos de vocabulary.mjs. Cada
// seed de resumo ou de correção devolve o id da passagem no state.json, e o `{handover}` do caminho o usa.
import { VISUAL_ITEMS, VISUAL_TEXTS } from "../vocabulary.mjs";

const REDE = VISUAL_ITEMS.ULD?.[0] ?? "";
const CINTA = VISUAL_ITEMS.ULD?.[2] ?? "";

const NOVA = "/passagens/nova?setor={setor}";
const RESUMO = "/passagens/{handover}";
const CORRIGIR = "/passagens/{handover}?editar=1";
// PD-E15: a 1280 a barra fixa aparece no desktop e o rail do resumo desce.
const WITH_1280 = [1440, 390, 1280];
const THEMES = /** @type {const} */ ([
  ["escuro", "dark"],
  ["claro", "light"],
]);

/** [cópia do protótipo (base), semente, pessoa, caminho, larguras (omitidas = as padrão)]. */
const PAIRS = [
  ["preenchendo-admin", "preenchendo", "ana", NOVA, WITH_1280],
  ["preenchendo-colega", "preenchendo", "diego", NOVA],
  ["preenchendo-erro", "preenchendo", "ana", NOVA, WITH_1280],
  ["preenchendo-cheio", "preenchendo-cheio", "ana", NOVA, WITH_1280],
  ["sem-itens-admin", "sem-itens", "ana", NOVA],
  ["sem-itens-colega", "sem-itens", "diego", NOVA],
  ["sem-turnos-admin", "sem-turnos", "ana", NOVA],
  ["sem-turnos-colega", "sem-turnos", "diego", NOVA],
  ["resumo-aguardando", "resumo-aguardando", "ana", RESUMO, WITH_1280],
  ["resumo-voce-entregou", "resumo-voce-entregou", "diego", RESUMO],
  ["resumo-confirmada", "resumo-confirmada", "ana", RESUMO],
  ["resumo-corrigida", "resumo-corrigida", "ana", RESUMO, WITH_1280],
  ["resumo-inativo", "resumo-inativo", "ana", RESUMO],
  ["corrigir", "corrigir", "ana", CORRIGIR, WITH_1280],
  ["corrigir-motivo", "corrigir-motivo", "ana", CORRIGIR, WITH_1280],
];

// O protótipo abre já no estado de erro do salvamento (`salvamento: "Erro"`); no app o erro vem de uma falha de
// rede nas ações, provocada por um Aumentar seguido de um Diminuir (o valor volta a 3, como na cópia).
const ERRO = {
  steps: {
    app: [
      {
        kind: "failRequests",
        match: { method: "POST", header: "next-action" },
      },
      { kind: "click", target: { role: "button", name: `Aumentar ${REDE}` } },
      { kind: "click", target: { role: "button", name: `Diminuir ${REDE}` } },
      { kind: "wait", ms: 2000 },
    ],
  },
  equivalence:
    'a cópia preenchendo-erro já abre com `salvamento: "Erro"`; no app a falha de rede nas ações leva ao mesmo estado',
};

const states = {};
for (const [base, seed, person, path, sizes] of PAIRS) {
  for (const [suffix, theme] of THEMES) {
    states[`${base}-${suffix}`] = {
      seed: `passagem-de-turno:${seed}`,
      person,
      theme,
      path,
      ...(sizes ? { sizes } : {}),
      proto: `${base}-${suffix}`,
      ...(base === "preenchendo-erro" ? ERRO : {}),
    };
  }
}

// O resumo "Não confirmada" não tem cópia do protótipo (o README não o desenha, PD-E9): vai só ao app.
for (const [suffix, theme] of THEMES) {
  states[`resumo-nao-confirmada-${suffix}`] = {
    seed: "passagem-de-turno:resumo-nao-confirmada",
    person: "ana",
    theme,
    path: RESUMO,
    proto: null,
  };
}

const click = (target) => ({ kind: "click", target });
const both = (steps) => ({ app: steps, proto: steps });

// Estados de interação (spec §10.2): passos nos dois lados. Os rótulos da observação e dos botões são os do protótipo
// (PD-E18); o turno e a sidebar têm um nome em cada lado.
const INTERACTIONS = [
  {
    name: "observacao-editando",
    seed: "preenchendo-cheio",
    copy: "preenchendo-cheio",
    path: NOVA,
    steps: both([
      click({ role: "button", name: `Adicionar observação em ${CINTA}` }),
      {
        kind: "fill",
        target: { role: "textbox", name: `Observação de ${CINTA}`, exact: true },
        value: VISUAL_TEXTS.history.note,
      },
    ]),
  },
  {
    name: "menu-turno",
    seed: "preenchendo",
    copy: "preenchendo-admin",
    path: NOVA,
    steps: {
      app: [
        click({ role: "combobox", name: "Turno" }),
        { kind: "waitFor", target: { css: '[role="listbox"]' } },
      ],
      proto: [
        click({ css: 'button[aria-haspopup="listbox"]' }),
        { kind: "waitFor", target: { css: '[role="listbox"]' } },
      ],
    },
  },
  {
    name: "motivo-alterado",
    seed: "corrigir-motivo",
    copy: "corrigir-motivo",
    path: CORRIGIR,
    steps: both([click({ role: "button", name: `Aumentar ${REDE}` })]),
  },
  {
    name: "motivo-erro",
    seed: "corrigir-motivo",
    copy: "corrigir-motivo",
    path: CORRIGIR,
    // "Registrar" casa "Registrar correção" (o rail, ≥ 1080) e "Registrar" (a barra, abaixo).
    steps: both([click({ role: "button", name: "Registrar" })]),
  },
  {
    name: "demais-itens",
    seed: "resumo-aguardando",
    copy: "resumo-aguardando",
    path: RESUMO,
    steps: both([click({ text: "Demais itens" })]),
  },
];

for (const { name, seed, copy, path, steps } of INTERACTIONS) {
  for (const [suffix, theme] of THEMES) {
    states[`${name}-${suffix}`] = {
      seed: `passagem-de-turno:${seed}`,
      person: "ana",
      theme,
      path,
      proto: `${copy}-${suffix}`,
      steps,
    };
  }
}

// A sidebar recolhida: o botão tem um nome em cada lado.
states["sidebar-recolhida-escuro"] = {
  seed: "passagem-de-turno:preenchendo-cheio",
  person: "ana",
  theme: "dark",
  path: NOVA,
  sizes: [1440],
  proto: "preenchendo-cheio-escuro",
  steps: {
    app: [click({ role: "button", name: "Alternar menu" })],
    proto: [click({ role: "button", name: "Alternar barra lateral" })],
  },
};

// Máscaras (nos dois lados, a união): a sidebar, as imagens e o cabeçalho do shell (76px), como em Passagens, e o
// "Salvo às…" que o protótipo deixa na barra do Corrigir com motivo (o app não tem autosave ali, PD-E14).
function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  document.querySelectorAll('aside, [data-slot="sidebar"], img').forEach(add);
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  document.querySelectorAll("output").forEach((status) => {
    const registers = [
      ...(status.parentElement?.querySelectorAll("button") ?? []),
    ].some((button) => button.textContent.trim() === "Registrar");
    if (registers) add(status);
  });
  return out;
}

/** @type {import("../screen.mjs").ScreenConfig} */
const passagemDeTurno = {
  name: "passagem-de-turno",
  ready: "main",
  masks: `(${masks})()`,
  states,
};

export default passagemDeTurno;
```

Em `scripts/visual/screen.mjs`, o typedef do `StateFile` (só o comentário de tipo; nenhuma lógica muda) ganha os dois campos
opcionais que o `seedState` já devolve:

```js
/** @typedef {{ state: string, sector: string, sectorId: string, sectors: Record<string, string>, users: Record<PersonKey, string>, at: string, request?: string, handover?: string }} StateFile */
```

- [ ] **Step 17: Rodar e ver passar** — Run: `bunx vitest run test/visual/screens.test.ts test/visual/seed.test.ts test/visual/vocabulary.test.ts` · Expected: PASS
  (o primeiro bloco do `screens.test.ts` confere que o `passagem-de-turno.mjs` é válido e que cada semente existe em `STATES`)

- [ ] **Step 18: Tipos, lint e formato** — Run: `bun run format` (reordena imports e quebra as linhas longas dos testes), depois
  `bun run check-types` e `bun run lint` · Expected: sem erro. Se o Biome apontar `noConfusingVoidType` em `index.ts` o `biome-ignore` do
  Step 11 já cobre; se apontar `useLiteralKeys` ou `noUselessElse`, é texto a ajustar, não regra a desligar.

- [ ] **Step 19: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-19.txt`:

```
chore(visual): estados do seed e configuração de tela da Passagem de turno

O seed ganha os 12 estados da spec §10.1 (preenchendo, preenchendo-cheio, sem-itens, sem-turnos, os cinco
resumos, corrigir e corrigir-motivo), com a entrega de 26/11 do Turno 2, as duas solicitações abertas do ULD e
as correções da Ana. Os estados de detalhe devolvem o id da passagem no state.json (campo handover, o
{handover} do caminho da tela). O resetVariable reativa itens e setores. O vocabulário ganha a observação do
recebimento e o motivo da contagem. A configuração de tela passa a ter os 15 pares do protótipo em dois
temas, os estados de interação e o resumo-nao-confirmada sem cópia.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

  `git add scripts/visual/vocabulary.mjs scripts/visual/seed/world.ts scripts/visual/seed/states/index.ts scripts/visual/seed/states/passagem-de-turno.ts scripts/visual/screens/passagem-de-turno.mjs scripts/visual/screen.mjs test/visual/vocabulary.test.ts test/visual/seed.test.ts test/visual/screens.test.ts && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-19.txt`
  (o `pre-commit` roda o `check-names`: um achado é texto a trocar, nunca hook a contornar)

---

### Task 20: E2E: passagem padrão (PT-D15), toque, hidratação e provas de estilo

**Spec:** §9, §13 · **Redator:** R9 · **Depende de:** Task 18, Task 19

**Files:**
- Create: `test/styleProbe.ts` (puro: cor, composição, contraste e anel de foco a partir do texto que o navegador devolve)
- Create: `e2e/estilo.ts` (as leituras da página: token resolvido, contraste, anel, distância da borda)
- Create: `e2e/passagem-padrao.spec.ts` (PT-D15: o mesmo arquivo roda na `main` e na branch)
- Modify: `e2e/db.ts` (`handoverItemsOf`)
- Modify: `e2e/passagem.spec.ts` (rótulos da observação, estado "salva", barra no celular, toast, "Era X", erro do motivo com foco, diálogos do "Cancelar" e do voltar, provas de estilo)
- Modify: `e2e/touch-targets.spec.ts` (o admin em `/passagens/nova`, o resumo e as correções; o guarda aceita a área de toque por pseudo-elemento)
- Modify: `e2e/hydration.spec.ts` (`/passagens/nova`, `/passagens/[id]` e as duas correções, no desktop e no celular)
- Test: `test/styleProbe.test.ts`, `test/e2eDb.test.ts`

**Interfaces:**
- Consumes (já existentes depois das Tasks 1 a 19): os rótulos do PD-E18 (`Adicionar observação em`, `Observação de`, `Editar observação de`,
  `Cancelar observação de`, `Salvar observação de`, `Excluir observação de` + `{item}`); o toast `Observação excluída.` com o botão `Desfazer`
  (`showUndoToast`); `RailLayout` com `data-slot="rail"` e `data-slot="bar"`; o cartão de ação ("Entregar turno" no rascunho, "Ver resumo" no
  `edit`); o rail "Antes de entregar" só no rascunho; o selo `Era {valor}`; "N campos alterados", "1 campo alterado" e "Nenhuma alteração ainda";
  o erro do motivo (`role="alert"`, foco na textarea); o diálogo "Descartar a correção?" com "Continuar corrigindo" e "Descartar correção";
  o voltar "Resumo" do hero da correção; o bloco "Não confirmada" (`--on-pastel-warning`); o toast em pílula (`[data-sonner-toast]`,
  48px, `--toast-offset`); `Input`/`Textarea surface` com anel de 2px; a variável `--toast-offset` do `ToastOffsetMarker`.
- Produces:
  - `parseCssColor`, `compositeOver`, `flattenBackground`, `contrastRatio`, `hasRing`, `RingStyle`, `Rgba` (`test/styleProbe.ts`).
  - `tokenColor`, `contrastOf`, `ringOf`, `distanceFromBottom`, `setStoredTheme` (`e2e/estilo.ts`).
  - `handoverItemsOf(db, handoverId): Promise<{ itemId: string; quantity: number; note: string | null }[]>` (`e2e/db.ts`).
  - `e2e/passagem-padrao.spec.ts`: imprime `PT-D15 {"acoes":11,"tempoMs":…}` e grava o mesmo número num anexo do teste.

**Testes existentes que mudam** (`grep -rn "Adicionar observação\|Observação de\|2 rolo\|3 rolo\|2 → 3\|Salvo às\|Último salvamento\|Registrar correção\|Entregar turno" e2e`):
- `e2e/passagem.spec.ts` (a): a observação passa a ser confirmada pelo ✓ e a recarga mostra o bloco "salva", não o campo aberto; o status
  completo e o rail só existem a partir de 1080 de área útil, então o teste fixa 1440. (e): o selo, o rail, o erro do motivo com foco e a
  linha do tempo restilizada (o "2 → 3" vira o valor antigo, o ícone e o novo em elementos separados); fixa 1440 (a 1280 o botão da barra é
  "Registrar"). (f): fixa 1440 pelo mesmo motivo. (b): `2 rolo` vira regex (o valor e a unidade podem estar em irmãos).
- `e2e/regressoes.spec.ts` e `e2e/solicitacoes.spec.ts` citam os mesmos rótulos da observação e do turno (`Adicionar observação em`,
  `Observação de … exact`, `getByLabel("Turno", { exact: true })`), que não mudam: nenhuma edição aqui; quem quebrar no C1, C2 ou C3 é do
  controlador (as asserções de foco do gatilho do turno dependem da Task 10).

- [ ] **Step 1: Escrever o teste das provas puras (que falha)**

`test/styleProbe.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  compositeOver,
  contrastRatio,
  flattenBackground,
  hasRing,
  parseCssColor,
} from "./styleProbe";

describe("parseCssColor", () => {
  it("lê rgb, rgba e color(srgb) como o Chromium devolve", () => {
    expect(parseCssColor("rgb(28, 27, 25)")).toEqual([28, 27, 25, 1]);
    expect(parseCssColor("rgba(0, 0, 0, 0.35)")).toEqual([0, 0, 0, 0.35]);
    expect(parseCssColor("rgba(0, 0, 0, 0)")).toEqual([0, 0, 0, 0]);
    expect(parseCssColor("color(srgb 1 0 0 / 0.5)")).toEqual([255, 0, 0, 0.5]);
    expect(parseCssColor("  rgb(1,2,3)  ")).toEqual([1, 2, 3, 1]);
  });

  it("lança para o que não é cor (nunca devolve NaN em silêncio)", () => {
    expect(() => parseCssColor("transparent")).toThrow(
      'cor não reconhecida: "transparent"',
    );
    expect(() => parseCssColor("")).toThrow("cor não reconhecida");
    expect(() => parseCssColor("oklch(0.5 0.1 200)")).toThrow(
      "cor não reconhecida",
    );
  });
});

describe("compositeOver e flattenBackground", () => {
  it("alfa 1 cobre o fundo e alfa 0 deixa o fundo", () => {
    expect(compositeOver([10, 20, 30, 1], [200, 200, 200, 1])).toEqual([
      10, 20, 30, 1,
    ]);
    expect(compositeOver([10, 20, 30, 0], [200, 100, 50, 1])).toEqual([
      200, 100, 50, 1,
    ]);
  });

  it("meio a meio sobre branco dá o cinza do meio", () => {
    const [r, g, b, a] = compositeOver([0, 0, 0, 0.5], [255, 255, 255, 1]);
    expect([r, g, b, a]).toEqual([127.5, 127.5, 127.5, 1]);
  });

  it("compõe da raiz até o elemento: o bloco rgba sobre o cartão opaco; sem nada por baixo, é branco", () => {
    const [r, g, b, a] = flattenBackground([
      "rgba(196, 120, 0, 0.24)",
      "rgb(179, 166, 230)",
      "rgba(0, 0, 0, 0)",
    ]);
    expect(r).toBeCloseTo(183.08, 5);
    expect(g).toBeCloseTo(154.96, 5);
    expect(b).toBeCloseTo(174.8, 5);
    expect(a).toBe(1);
    expect(flattenBackground(["rgba(0, 0, 0, 0)"])).toEqual([255, 255, 255, 1]);
    expect(flattenBackground([])).toEqual([255, 255, 255, 1]);
  });
});

describe("contrastRatio", () => {
  it("preto sobre branco é 21 e igual sobre igual é 1, nos dois sentidos", () => {
    expect(contrastRatio([0, 0, 0, 1], [255, 255, 255, 1])).toBeCloseTo(21, 5);
    expect(contrastRatio([255, 255, 255, 1], [0, 0, 0, 1])).toBeCloseTo(21, 5);
    expect(contrastRatio([9, 9, 9, 1], [9, 9, 9, 1])).toBeCloseTo(1, 5);
  });

  it("o texto com alfa é composto sobre o fundo antes de medir (preto a 50% sobre branco)", () => {
    expect(contrastRatio([0, 0, 0, 0.5], [255, 255, 255, 1])).toBeCloseTo(
      3.98,
      1,
    );
  });

  it("a tinta do bloco 'Não confirmada' sobre o lilás passa de 4,5 (contraste.md: 5,21)", () => {
    const background = flattenBackground([
      "rgba(196, 120, 0, 0.24)",
      "rgb(179, 166, 230)",
    ]);
    const ratio = contrastRatio(parseCssColor("rgb(69, 43, 0)"), background);
    expect(ratio).toBeGreaterThan(5.1);
    expect(ratio).toBeLessThan(5.3);
  });
});

describe("hasRing", () => {
  const ink = "rgb(28, 27, 25)";
  const none = {
    boxShadow: "none",
    outlineStyle: "none",
    outlineWidth: "0px",
    outlineColor: ink,
  };

  it("reconhece o anel de 2px por box-shadow, mesmo entre outras sombras", () => {
    expect(
      hasRing({ ...none, boxShadow: "rgb(28, 27, 25) 0px 0px 0px 2px" }, ink),
    ).toBe(true);
    expect(
      hasRing(
        {
          ...none,
          boxShadow:
            "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(28, 27, 25) 0px 0px 0px 2px",
        },
        ink,
      ),
    ).toBe(true);
  });

  it("reconhece o contorno sólido de 2px da mesma cor", () => {
    expect(
      hasRing(
        { ...none, outlineStyle: "solid", outlineWidth: "2px", outlineColor: ink },
        ink,
      ),
    ).toBe(true);
  });

  it("recusa sem anel, de outra cor, de outra largura e a sombra de elevação", () => {
    expect(hasRing(none, ink)).toBe(false);
    expect(
      hasRing({ ...none, boxShadow: "rgb(255, 0, 0) 0px 0px 0px 2px" }, ink),
    ).toBe(false);
    expect(
      hasRing({ ...none, boxShadow: "rgb(28, 27, 25) 0px 0px 0px 3px" }, ink),
    ).toBe(false);
    expect(
      hasRing({ ...none, boxShadow: "rgb(28, 27, 25) 0px 16px 40px 0px" }, ink),
    ).toBe(false);
    expect(
      hasRing(
        { ...none, outlineStyle: "solid", outlineWidth: "3px", outlineColor: ink },
        ink,
      ),
    ).toBe(false);
    expect(
      hasRing(
        {
          ...none,
          outlineStyle: "solid",
          outlineWidth: "2px",
          outlineColor: "rgb(1, 2, 3)",
        },
        ink,
      ),
    ).toBe(false);
    expect(hasRing({ ...none, outlineWidth: "2px" }, ink)).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run test/styleProbe.test.ts` · Expected: FAIL com "Failed to resolve import "./styleProbe""

- [ ] **Step 3: Implementar as provas puras**

`test/styleProbe.ts`:

```ts
// Provas de estilo do E2E (spec §9), puras: o navegador devolve cor, sombra e contorno como texto, e o contraste e o anel se
// conferem aqui, testados em test/styleProbe.test.ts. O Vitest (jsdom, sem o CSS do Tailwind) prova comportamento; cor, foco,
// tamanho e posição se provam no E2E pelo estilo computado. O que lê a página fica em e2e/estilo.ts.

export type Rgba = readonly [number, number, number, number];
export type RingStyle = {
  boxShadow: string;
  outlineStyle: string;
  outlineWidth: string;
  outlineColor: string;
};

const RGB =
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/;
const SRGB =
  /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/;

function alphaOf(raw: string | undefined): number {
  if (raw === undefined) return 1;
  return raw.endsWith("%") ? Number(raw.slice(0, -1)) / 100 : Number(raw);
}

/** `rgb(…)`, `rgba(…)` ou `color(srgb …)` (o que o Chromium devolve do estilo computado). Lança para outra coisa. */
export function parseCssColor(css: string): Rgba {
  const text = css.trim();
  const rgb = RGB.exec(text);
  if (rgb) {
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alphaOf(rgb[4])];
  }
  const srgb = SRGB.exec(text);
  if (srgb) {
    return [
      Math.round(Number(srgb[1]) * 255),
      Math.round(Number(srgb[2]) * 255),
      Math.round(Number(srgb[3]) * 255),
      alphaOf(srgb[4]),
    ];
  }
  throw new Error(`cor não reconhecida: "${css}"`);
}

/** `top` desenhada sobre `below` (a composição de alfa de sempre). */
export function compositeOver(top: Rgba, below: Rgba): Rgba {
  const alpha = top[3] + below[3] * (1 - top[3]);
  if (alpha === 0) return [0, 0, 0, 0];
  const channel = (index: 0 | 1 | 2) =>
    (top[index] * top[3] + below[index] * below[3] * (1 - top[3])) / alpha;
  return [channel(0), channel(1), channel(2), alpha];
}

/**
 * O fundo real de um elemento: as camadas de `background-color` do elemento até a raiz (`layers[0]` é o elemento),
 * compostas da raiz para o elemento sobre o branco.
 */
export function flattenBackground(layers: readonly string[]): Rgba {
  let base: Rgba = [255, 255, 255, 1];
  for (const layer of [...layers].reverse()) {
    base = compositeOver(parseCssColor(layer), base);
  }
  return base;
}

function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(color: Rgba): number {
  return (
    0.2126 * linear(color[0]) +
    0.7152 * linear(color[1]) +
    0.0722 * linear(color[2])
  );
}

/** Contraste WCAG 2.x do texto `foreground` (o alfa é composto sobre o fundo) contra o fundo opaco `background`. */
export function contrastRatio(foreground: Rgba, background: Rgba): number {
  const text = compositeOver(foreground, background);
  const a = luminance(text);
  const b = luminance(background);
  const [light, dark] = a >= b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
}

/**
 * O campo mostra o anel de foco: `box-shadow` com a cor do token a 0 0 0 {width}px, ou contorno sólido dessa largura e cor.
 * `color` é o valor resolvido do token (`rgb(…)`), como o navegador o devolve.
 */
export function hasRing(style: RingStyle, color: string, widthPx = 2): boolean {
  const shadow = style.boxShadow.includes(`${color} 0px 0px 0px ${widthPx}px`);
  const outline =
    style.outlineStyle !== "none" &&
    style.outlineWidth === `${widthPx}px` &&
    style.outlineColor === color;
  return shadow || outline;
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run test/styleProbe.test.ts` · Expected: PASS

- [ ] **Step 5: Escrever o teste do helper do E2E (que falha)**

Em `test/e2eDb.test.ts`: os imports ganham `handoverItemsOf`, `insertHandoverItem` e `insertItem`:

```ts
import {
  commentsOf,
  countCorrections,
  countRequestEvents,
  countSessionsByEmail,
  handoverItemsOf,
  handoverOf,
  requestByDescription,
  requestOf,
  userIdByEmail,
} from "../e2e/db";
import { createTestDb, resetDb, type TestDb } from "./db";
import {
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertSector,
  insertSession,
  insertShift,
  insertUser,
} from "./fixtures";
```

e, dentro de `describe("helpers da passagem no E2E", ...)`, depois do caso `countCorrections conta só as correções daquela passagem`:

```ts
  it("handoverItemsOf lista a quantidade e a observação de cada linha, só daquela passagem", async () => {
    const { sector, shift } = await seed();
    const net = await insertItem(db, {
      sectorId: sector.id,
      name: "Rede de proteção",
    });
    const tape = await insertItem(db, { sectorId: sector.id, name: "Fita" });
    const first = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-20",
    });
    const second = await insertHandover(db, {
      sectorId: sector.id,
      shiftId: shift.id,
      operationalDate: "2026-11-19",
    });
    await insertHandoverItem(db, {
      handoverId: first.id,
      itemId: net.id,
      quantity: 3,
      note: "Rasgada",
    });
    await insertHandoverItem(db, {
      handoverId: first.id,
      itemId: tape.id,
      quantity: 0,
    });
    await insertHandoverItem(db, {
      handoverId: second.id,
      itemId: net.id,
      quantity: 9,
    });

    const rows = await handoverItemsOf(db, first.id);
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(
      expect.arrayContaining([
        { itemId: net.id, quantity: 3, note: "Rasgada" },
        { itemId: tape.id, quantity: 0, note: null },
      ]),
    );
    expect(await handoverItemsOf(db, second.id)).toEqual([
      { itemId: net.id, quantity: 9, note: null },
    ]);
    expect(
      await handoverItemsOf(db, "00000000-0000-4000-8000-000000000000"),
    ).toEqual([]);
  });
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run test/e2eDb.test.ts` · Expected: FAIL com "handoverItemsOf is not a function"

- [ ] **Step 7: Implementar `handoverItemsOf` e rodar**

Em `e2e/db.ts`, o import do schema ganha `handoverItem` (ordem alfabética do Biome):

```ts
import {
  type HandoverStatus,
  handover,
  handoverCorrection,
  handoverItem,
  invite,
  type RequestStatus,
  request,
  requestComment,
  requestStatusEvent,
  session,
  user,
} from "@/db/schema";
```

e, depois de `countCorrections`:

```ts
// As linhas de item de uma passagem como o banco as guarda: quantidade e observação (null = sem observação).
export async function handoverItemsOf(
  db: Db,
  handoverId: string,
): Promise<{ itemId: string; quantity: number; note: string | null }[]> {
  return db
    .select({
      itemId: handoverItem.itemId,
      quantity: handoverItem.quantity,
      note: handoverItem.note,
    })
    .from(handoverItem)
    .where(eq(handoverItem.handoverId, handoverId))
    .orderBy(asc(handoverItem.itemId));
}
```

Run: `bunx vitest run test/e2eDb.test.ts` · Expected: PASS

- [ ] **Step 8: Criar as leituras de estilo da página**

`e2e/estilo.ts`:

```ts
import type { Locator, Page } from "@playwright/test";

import { THEME_STORAGE_KEY } from "@/lib/theme";

import {
  contrastRatio,
  flattenBackground,
  parseCssColor,
  type RingStyle,
} from "../test/styleProbe";

// Leituras da página para as provas de estilo do E2E (spec §9). A parte pura (cor, composição, contraste, anel) está em
// test/styleProbe.ts, com teste no Vitest; aqui só o que depende do navegador.

/** O valor de um token de cor como o navegador o resolve (`rgb(…)`/`rgba(…)`), na página e no tema de agora. */
export async function tokenColor(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
}

/** Grava o tema no localStorage; vale no próximo carregamento (o tema é lido antes da primeira pintura). */
export async function setStoredTheme(
  page: Page,
  theme: "dark" | "light",
): Promise<void> {
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [THEME_STORAGE_KEY, theme],
  );
}

/** O contraste do texto do elemento contra o fundo real (as camadas de fundo até a raiz, compostas). */
export async function contrastOf(target: Locator): Promise<number> {
  const probe = await target.evaluate((element) => {
    const layers: string[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      layers.push(getComputedStyle(node).backgroundColor);
    }
    return { color: getComputedStyle(element).color, layers };
  });
  return contrastRatio(
    parseCssColor(probe.color),
    flattenBackground(probe.layers),
  );
}

/** O que o campo mostra no foco: a sombra e o contorno computados (o campo precisa estar com o foco). */
export async function ringOf(target: Locator): Promise<RingStyle> {
  return target.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
    };
  });
}

/** Quantos px faltam entre a borda de baixo do elemento e a de baixo da janela (o toast: 24 ou 96). */
export async function distanceFromBottom(target: Locator): Promise<number> {
  return target.evaluate(
    (element) => window.innerHeight - element.getBoundingClientRect().bottom,
  );
}
```

- [ ] **Step 9: Escrever a passagem padrão (PT-D15)**

`e2e/passagem-padrao.spec.ts`:

```ts
import { expect, type Locator } from "@playwright/test";
import { asc, eq } from "drizzle-orm";
import type { Pool } from "pg";

import { handoverItem } from "@/db/schema";
import type { Db } from "@/db/types";

import { handoverOf, insertItem, openE2eDb } from "./db";
import { seedSector, signUpOperator, test } from "./helpers";

// PT-D15 (spec §9 e §13; roteiro §4.4): a regra de ouro medida. A "passagem padrão" é a que um operador faz todo turno: três
// itens com valor, duas observações, uma ocorrência e a entrega. O teste conta as ações (cliques, teclas e campos preenchidos) e o
// tempo, e grava os dois num anexo do teste, no console ("PT-D15 {...}") e na anotação do relatório.
//
// O MESMO ARQUIVO roda na `main` (antes) e na branch (depois): só usa helpers e rótulos que existem nos dois lados (`./db`,
// `./helpers`, "Quantidade de …", "Adicionar observação em …", "Observação de …", "Ocorrências do turno", "Entregar turno") e o
// Enter para confirmar a observação (na `main` o Enter salva; na branch, o Enter e o ✓ são o mesmo gesto). O número de ações da
// branch NÃO pode ser maior que o da `main`; o tempo, nesta máquina, só informa (oscila demais para comparar duas rodadas).
// Para rodar na `main`, veja a nota no fim da Task 20 do plano.
const EXPECTED_ACTIONS = 11;

let pool: Pool;
let db: Db;

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeAll(() => {
  ({ pool, db } = openE2eDb());
});

test.afterAll(async () => {
  await pool.end();
});

const HANDOVER_PATH = /\/passagens\/[0-9a-f-]{36}$/;

// Cada gesto da pessoa passa por aqui: o contador soma depois que o gesto deu certo.
class ActionCounter {
  readonly log: string[] = [];

  get total(): number {
    return this.log.length;
  }

  async click(target: Locator, what: string): Promise<void> {
    await target.click();
    this.log.push(`clique · ${what}`);
  }

  async fill(target: Locator, value: string, what: string): Promise<void> {
    await target.fill(value);
    this.log.push(`campo · ${what}`);
  }

  async press(target: Locator, key: string, what: string): Promise<void> {
    await target.press(key);
    this.log.push(`tecla · ${key} · ${what}`);
  }
}

// As linhas de item como o banco as guarda. Local de propósito: o arquivo precisa rodar na `main`, que não tem o helper de `./db`.
async function itemLines(handoverId: string) {
  return db
    .select({
      itemId: handoverItem.itemId,
      quantity: handoverItem.quantity,
      note: handoverItem.note,
    })
    .from(handoverItem)
    .where(eq(handoverItem.handoverId, handoverId))
    .orderBy(asc(handoverItem.itemId));
}

test("PT-D15: a passagem padrão (3 itens com valor, 2 observações, uma ocorrência e a entrega) e o número de ações", async ({
  page,
}, testInfo) => {
  const world = await seedSector(db);
  const tape = await insertItem(db, {
    sectorId: world.sector.id,
    name: "Fita de arqueação",
    unit: "unidade",
    kind: "control",
  });
  await signUpOperator(page, db, world.sector.id, "Ana Teste");

  await page.goto(`/passagens/nova?turno=${world.shift.id}&data=${world.today}`);
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "0",
  );

  const run = new ActionCounter();
  const startedAt = Date.now();

  // Os três itens com valor: duas contagens de controle e o estoque.
  await run.fill(
    page.getByLabel("Quantidade de Rede de proteção"),
    "3",
    "Rede de proteção = 3",
  );
  await run.fill(
    page.getByLabel("Quantidade de Fita de arqueação"),
    "1",
    "Fita de arqueação = 1",
  );
  await run.fill(page.getByLabel("Quantidade de Stretch"), "12", "Stretch = 12");

  // As duas observações: abrir, digitar e confirmar com Enter.
  for (const [item, note] of [
    ["Rede de proteção", "Rasgada na ponta"],
    ["Stretch", "Conferir o rolo da doca"],
  ] as const) {
    await run.click(
      page.getByRole("button", { name: `Adicionar observação em ${item}` }),
      `abrir a observação de ${item}`,
    );
    const field = page.getByRole("textbox", {
      name: `Observação de ${item}`,
      exact: true,
    });
    await run.fill(field, note, `observação de ${item}`);
    await run.press(field, "Enter", `confirmar a observação de ${item}`);
  }

  // A ocorrência.
  await run.fill(
    page.getByLabel("Ocorrências do turno"),
    "Carga atrasada no portão 3",
    "ocorrências do turno",
  );

  // A entrega.
  await run.click(
    page.getByRole("button", { name: "Entregar turno" }),
    "Entregar turno",
  );
  await expect(page).toHaveURL(HANDOVER_PATH);
  const elapsedMs = Date.now() - startedAt;

  // Nada digitado se perdeu: o banco tem a entrega com tudo.
  const delivered = await handoverOf(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
  });
  expect(delivered?.status).toBe("delivered");
  expect(delivered?.occurrencesText).toBe("Carga atrasada no portão 3");
  const lines = await itemLines(delivered?.id ?? "");
  const lineOf = (itemId: string) => lines.find((line) => line.itemId === itemId);
  expect(lineOf(world.net.id)).toMatchObject({
    quantity: 3,
    note: "Rasgada na ponta",
  });
  expect(lineOf(tape.id)).toMatchObject({ quantity: 1 });
  expect(lineOf(world.stretch.id)).toMatchObject({
    quantity: 12,
    note: "Conferir o rolo da doca",
  });

  // O resultado: no console (a saída do `list`), no anexo e na anotação do relatório.
  const result = { acoes: run.total, tempoMs: elapsedMs };
  console.log(`PT-D15 ${JSON.stringify(result)}`);
  testInfo.annotations.push({
    type: "PT-D15",
    description: `${run.total} ações em ${elapsedMs} ms`,
  });
  await testInfo.attach("passagem-padrao.json", {
    body: JSON.stringify({ ...result, passos: run.log }, null, 2),
    contentType: "application/json",
  });

  expect(run.total).toBe(EXPECTED_ACTIONS);
});
```

- [ ] **Step 10: Conferir que o Playwright lê o arquivo e os tipos fecham** — Run: `bunx playwright test e2e/passagem-padrao.spec.ts --list` ·
  Expected: lista 1 teste `PT-D15: a passagem padrão …` (o `--list` não sobe banco nem build); depois `bun run check-types` · Expected: sem erro.
  A rodada de verdade (build + banco) é do controlador no C3, na branch e na `main` (nota no fim desta tarefa).

- [ ] **Step 11: Atualizar o `passagem.spec.ts`: imports, helpers e o cenário (a)**

(a) Em `e2e/passagem.spec.ts`, os imports do topo:

```ts
import { addDays, todayInSaoPaulo } from "@/features/handovers/saoPaulo";

import { hasRing } from "../test/styleProbe";
import {
  buildInviteUrl,
  countCorrections,
  E2E_BASE_URL,
  handoverItemsOf,
  handoverOf,
  insertHandover,
  insertHandoverItem,
  insertInvite,
  insertItem,
  insertSector,
  insertShift,
  insertUser,
  openE2eDb,
  userIdByEmail,
} from "./db";
import {
  contrastOf,
  distanceFromBottom,
  ringOf,
  setStoredTheme,
  tokenColor,
} from "./estilo";
```

(b) Depois da função `newHandoverPath` e da constante `HANDOVER_PATH`, os helpers novos:

```ts
// "2 rolo": no resumo restilizado o valor e a unidade podem ser elementos irmãos, com ou sem espaço entre eles.
function quantity(page: Page, value: number, unit: string) {
  return text(page, new RegExp(`^${value}\\s*${unit}$`));
}

type Ref = Parameters<typeof handoverOf>[1];

// A observação de um item como o banco a guarda: undefined = a passagem ainda não existe; null = sem observação (null e "" são o mesmo).
async function noteOf(
  ref: Ref,
  itemId: string,
): Promise<string | null | undefined> {
  const found = await handoverOf(db, ref);
  if (!found) return undefined;
  const line = (await handoverItemsOf(db, found.id)).find(
    (row) => row.itemId === itemId,
  );
  return line?.note ? line.note : null;
}

// Rascunho de hoje já salvo, com a observação na Rede de proteção (o estado "salva" da observação).
async function seedDraftWithNote(
  data: Awaited<ReturnType<typeof seedSector>>,
  note: string,
  updatedBy: string,
) {
  const draft = await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
    status: "draft",
    updatedBy,
  });
  await insertHandoverItem(db, {
    handoverId: draft.id,
    itemId: data.net.id,
    quantity: 2,
    note,
  });
  return draft;
}
```

(c) O cenário (a) inteiro é substituído por:

```ts
test("(a) operador preenche, recarrega e vê tudo salvo (a observação já como 'salva'), e entrega o turno", async ({
  page,
}) => {
  // O rail e o status completo ("Último salvamento às…") só aparecem com 1080 de área útil: 1440 de janela.
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };

  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();
  // Abrir o formulário não cria nada (GET nunca escreve) e nada começa vazio.
  await expect(page.getByRole("status")).toContainText("Nada salvo ainda.");
  expect(await handoverOf(db, ref)).toBeNull();
  const net = page.getByLabel("Quantidade de Rede de proteção");
  await expect(net).toHaveValue("0");
  await expect(
    page.getByRole("button", { name: "Diminuir Rede de proteção" }),
  ).toBeDisabled();

  // Controle: −/+ e observação (o ✓ confirma e o campo vira o bloco "salva").
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Diminuir Rede de proteção" }).click();
  await expect(net).toHaveValue("2");
  await page
    .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
    .click();
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Rasgada na ponta");
  await page
    .getByRole("button", { name: "Salvar observação de Rede de proteção" })
    .click();
  const savedNote = page.getByLabel("Editar observação de Rede de proteção", {
    exact: true,
  });
  await expect(savedNote).toContainText("Rasgada na ponta");

  // Estoque: digitado, e o campo vazio ao sair vira 0.
  const stretch = page.getByLabel("Quantidade de Stretch");
  await stretch.fill("12");
  await stretch.blur();
  const tape = page.getByLabel("Quantidade de Fita de arqueação");
  await tape.fill("");
  await tape.blur();
  await expect(tape).toHaveValue("0");

  // Os dois textos.
  await page
    .getByLabel("Ocorrências do turno")
    .fill("Carga atrasada no portão 3");
  const nextShift = page.getByLabel("Fica para o próximo turno");
  await nextShift.fill("Conferir o lacre do ULD 12");
  await nextShift.blur();
  await expect(page.getByRole("status")).toContainText("Salvo às");

  // Salvou de verdade: o banco já tem o rascunho com os textos e a observação.
  await expect
    .poll(async () => (await handoverOf(db, ref))?.nextShiftText)
    .toBe("Conferir o lacre do ULD 12");
  expect((await handoverOf(db, ref))?.status).toBe("draft");
  await expect
    .poll(() => noteOf(ref, data.net.id))
    .toBe("Rasgada na ponta");

  // Recarrega: tudo continua lá, e a observação volta no estado "salva" (nunca como campo aberto).
  await page.reload();
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "2",
  );
  await expect(savedNote).toContainText("Rasgada na ponta");
  await expect(
    page.getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Quantidade de Stretch")).toHaveValue("12");
  await expect(page.getByLabel("Ocorrências do turno")).toHaveValue(
    "Carga atrasada no portão 3",
  );
  await expect(page.getByLabel("Fica para o próximo turno")).toHaveValue(
    "Conferir o lacre do ULD 12",
  );
  await expect(page.getByRole("status")).toContainText("Último salvamento às");

  // Entrega: o toast, o resumo na ordem do briefing.
  await page.getByRole("button", { name: "Entregar turno" }).click();
  await expect(text(page, "Turno entregue.")).toBeVisible();
  await expect(page).toHaveURL(HANDOVER_PATH);
  // `exact: true` (Task 16): o rail "Entrega" também diz "Aguardando recebimento.", e `getByText` por substring acharia dois.
  await expect(
    text(page, "Aguardando recebimento", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Fica para o próximo turno" }),
  ).toBeVisible();
  await expect(text(page, "Conferir o lacre do ULD 12")).toBeVisible();
  await expect(text(page, "Rasgada na ponta")).toBeVisible();
  await expect(text(page, "Carga atrasada no portão 3")).toBeVisible();
  // O item zerado fica recolhido.
  await expect(text(page, "Demais itens: 0 (1)")).toBeVisible();

  const delivered = await handoverOf(db, ref);
  expect(delivered?.status).toBe("delivered");
  expect(delivered?.deliveredBy).toBe(await userIdByEmail(db, email));
  // A observação e as quantidades foram junto.
  const lines = await handoverItemsOf(db, delivered?.id ?? "");
  expect(lines.find((line) => line.itemId === data.net.id)).toMatchObject({
    quantity: 2,
    note: "Rasgada na ponta",
  });
  expect(lines.find((line) => line.itemId === data.stretch.id)).toMatchObject({
    quantity: 12,
  });
});
```

- [ ] **Step 12: Atualizar os cenários (b), (e) e (f)**

(b) No cenário (b), a linha

```ts
  await expect(text(page, "2 rolo", { exact: true })).toBeVisible();
```

vira

```ts
  await expect(quantity(page, 2, "rolo")).toBeVisible();
```

(e) No cenário (e): a primeira linha do corpo passa a fixar o desktop (a 1280 o botão do rail vira "Registrar" na barra):

```ts
test("(e) admin escolhe o setor, corrige a confirmada com motivo e o histórico mostra 'Corrigida'", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
```

e o trecho de `// Corrigir com motivo: sem o motivo a correção não passa e o digitado fica.` até `expect(await countCorrections(db, created.id)).toBe(2);`
(o último `expect` do bloco do resumo) é substituído por:

```ts
  // Corrigir com motivo: o hero, o rail sem alteração, o selo "Era 2" e o erro do motivo com foco; o digitado fica.
  await page.getByRole("link", { name: "Corrigir com motivo" }).click();
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  await expect(text(page, "Nenhuma alteração ainda")).toBeVisible();
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(text(page, "Era 2", { exact: true })).toBeVisible();
  await expect(text(page, "1 campo alterado")).toBeVisible();
  await page
    .getByLabel("Fica para o próximo turno")
    .fill("Lacre do ULD 12 conferido");
  await expect(text(page, "2 campos alterados")).toBeVisible();
  await page.getByRole("button", { name: "Registrar correção" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Informe o motivo da correção." }),
  ).toBeVisible();
  // O foco vai ao motivo (PD-E17) e o que foi digitado continua lá.
  await expect(page.getByLabel("Motivo da correção")).toBeFocused();
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "3",
  );
  expect(await countCorrections(db, created.id)).toBe(0);

  await page.getByLabel("Motivo da correção").fill("Contagem errada");
  await page.getByRole("button", { name: "Registrar correção" }).click();
  await expect(text(page, "Correção registrada.")).toBeVisible();
  await expect(page).toHaveURL(`/passagens/${created.id}`);

  // O resumo mostra os valores corrigidos, o selo e a linha do tempo.
  await expect(text(page, "Corrigida", { exact: true })).toBeVisible();
  await expect(quantity(page, 3, "rolo")).toBeVisible();
  await expect(text(page, "Lacre do ULD 12 conferido").first()).toBeVisible();
  const entry = page
    .getByRole("listitem")
    .filter({ hasText: "Rede de proteção: quantidade" });
  await expect(entry).toContainText(/2\s*(→\s*)?3/);
  await expect(text(page, "Motivo: Contagem errada").first()).toBeVisible();
  expect(await countCorrections(db, created.id)).toBe(2);
```

(f) No cenário (f), a primeira linha do corpo fixa o desktop (o status completo vem do rail):

```ts
test("(f) o cartão do Início vai de 'Começar passagem' a 'Continuar passagem' depois do primeiro salvamento", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
```

- [ ] **Step 13: Escrever os cenários (g) e (h): texto digitado nunca se perde (PT-D1)**

No fim de `e2e/passagem.spec.ts`:

```ts
test("(g) PT-D1: a observação digitada sem ✓ nem Enter vai junto ao entregar, e recarregar avisa", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Adicionar observação em Rede de proteção" })
    .click();
  await page
    .getByRole("textbox", {
      name: "Observação de Rede de proteção",
      exact: true,
    })
    .fill("Digitada e nunca confirmada");

  // Recarregar ou fechar a aba com texto ainda não confirmado avisa (PD-E6).
  const warning = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await warning;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  expect(page.isClosed()).toBe(false);

  // Entregar confirma o que estiver aberto: nada do que foi digitado se perde.
  await page.getByRole("button", { name: "Entregar turno" }).click();
  await expect(page).toHaveURL(HANDOVER_PATH);
  await expect(text(page, "Digitada e nunca confirmada")).toBeVisible();
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  expect((await handoverOf(db, ref))?.status).toBe("delivered");
  expect(await noteOf(ref, data.net.id)).toBe("Digitada e nunca confirmada");
});

test("(h) PT-D1: o X e o Esc descartam sem gravar, o ✓ salva e excluir apaga com 'Desfazer'", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  await page.goto(newHandoverPath(data));
  const add = page.getByRole("button", {
    name: "Adicionar observação em Rede de proteção",
  });
  const field = page.getByRole("textbox", {
    name: "Observação de Rede de proteção",
    exact: true,
  });
  const saved = page.getByLabel("Editar observação de Rede de proteção", {
    exact: true,
  });

  // O X descarta o que foi digitado e nunca grava (o clique de verdade tira o foco do campo antes do clique).
  await add.click();
  await field.fill("Descartada pelo X");
  await page
    .getByRole("button", { name: "Cancelar observação de Rede de proteção" })
    .click();
  await expect(field).toHaveCount(0);
  await expect(add).toBeVisible();
  // Um salvamento de verdade (a quantidade) prova que o texto descartado não foi junto.
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(page.getByRole("status")).toContainText("Salvo às");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe(null);

  // O ✓ salva e o campo vira o bloco "salva".
  await add.click();
  await field.fill("Rasgada na ponta");
  await page
    .getByRole("button", { name: "Salvar observação de Rede de proteção" })
    .click();
  await expect(saved).toContainText("Rasgada na ponta");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");

  // O Esc descarta a edição: o texto salvo continua.
  await saved.click();
  await field.fill("Rasgada na ponta e mais um pouco");
  await field.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(saved).toHaveText("Rasgada na ponta");

  // Excluir apaga na hora (vai ao autosave) e o "Desfazer" repõe o texto anterior.
  await page
    .getByRole("button", { name: "Excluir observação de Rede de proteção" })
    .click();
  await expect(saved).toHaveCount(0);
  await expect(text(page, "Observação excluída.")).toBeVisible();
  await expect.poll(() => noteOf(ref, data.net.id)).toBe(null);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(saved).toContainText("Rasgada na ponta");
  await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");
});
```

- [ ] **Step 14: Escrever os cenários (i), (j) e (k): rail, barra e toast**

```ts
test("(i) o rail e a barra: só um aparece, o rail a 1440 e a barra a 1280 e a 390, sem recarregar a página", async ({
  page,
}) => {
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(newHandoverPath(data));
  await expect(
    page.getByRole("heading", { name: "Passagem de turno" }),
  ).toBeVisible();

  const rail = page.locator('[data-slot="rail"]');
  const bar = page.locator('[data-slot="bar"]');
  // O corte é CSS (PD-E3): trocar a largura da janela troca a região visível na hora, sem recarregar.
  const steps = [
    { width: 1440, height: 900, railVisible: true },
    { width: 1280, height: 900, railVisible: false },
    { width: 390, height: 844, railVisible: false },
    { width: 1440, height: 900, railVisible: true },
  ];
  for (const step of steps) {
    await page.setViewportSize({ width: step.width, height: step.height });
    const where = `a ${step.width}`;
    await expect(rail, `rail ${where}`).toBeVisible({
      visible: step.railVisible,
    });
    await expect(bar, `barra ${where}`).toBeVisible({
      visible: !step.railVisible,
    });
    // Um botão e um status na árvore de acessibilidade: o escondido sai dela (`display: none`).
    await expect(
      page.getByRole("button", { name: "Entregar turno" }),
      `botão ${where}`,
    ).toHaveCount(1);
    await expect(page.getByRole("status"), `status ${where}`).toHaveCount(1);
    await expect(
      (step.railVisible ? rail : bar).getByRole("button", {
        name: "Entregar turno",
      }),
    ).toBeVisible();
    // O checklist "Antes de entregar" mora no rail do rascunho.
    await expect(
      page.getByRole("heading", { name: "Antes de entregar" }),
      `checklist ${where}`,
    ).toHaveCount(step.railVisible ? 1 : 0);
  }
});

test("(j) o toast em pílula: 48px, as cores do tema, a 24px da borda a 1440 e a 96px com a barra a 1280 e a 390", async ({
  page,
}) => {
  test.slow();
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  await seedDraftWithNote(
    data,
    "Rasgada na ponta",
    await userIdByEmail(db, email),
  );
  const ref = {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
  };
  const saved = page.getByLabel("Editar observação de Rede de proteção", {
    exact: true,
  });
  // Excluir a observação dispara o toast com "Desfazer" (7s: dá tempo de medir); o "Desfazer" repõe o texto para a volta seguinte.
  async function showToast() {
    await page.goto(newHandoverPath(data));
    await expect(saved).toContainText("Rasgada na ponta");
    await page
      .getByRole("button", { name: "Excluir observação de Rede de proteção" })
      .click();
    const toast = page
      .locator("[data-sonner-toast]")
      .filter({ hasText: "Observação excluída." });
    await expect(toast).toBeVisible();
    return toast;
  }
  async function undo() {
    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(saved).toContainText("Rasgada na ponta");
    // O texto de volta ao banco antes da volta seguinte recarregar a página.
    await expect.poll(() => noteOf(ref, data.net.id)).toBe("Rasgada na ponta");
  }

  // O deslocamento: 24px sem a barra (1440); 96px com ela (1280 e 390).
  for (const { width, height, offset } of [
    { width: 1440, height: 900, offset: 24 },
    { width: 1280, height: 900, offset: 96 },
    { width: 390, height: 844, offset: 96 },
  ]) {
    await page.setViewportSize({ width, height });
    const toast = await showToast();
    await expect
      .poll(
        async () => Math.abs((await distanceFromBottom(toast)) - offset),
        { message: `o toast a ${width}px de janela`, timeout: 5_000 },
      )
      .toBeLessThanOrEqual(2);
    await undo();
  }

  // O visual, nos dois temas: 48px, --primary sobre --primary-foreground, a sombra do toast e o contraste de texto normal.
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    const toast = await showToast();
    const style = await toast.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        background: computed.backgroundColor,
        color: computed.color,
        shadow: computed.boxShadow,
        height: element.getBoundingClientRect().height,
      };
    });
    expect(style.background, `fundo (${theme})`).toBe(
      await tokenColor(page, "--primary"),
    );
    expect(style.color, `texto (${theme})`).toBe(
      await tokenColor(page, "--primary-foreground"),
    );
    expect(style.shadow, `sombra (${theme})`).toMatch(/0px 16px 40px/);
    expect(Math.abs(style.height - 48), `altura (${theme})`).toBeLessThanOrEqual(
      1,
    );
    expect(await contrastOf(toast), `contraste (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    await undo();
  }
});

test("(k) celular: a barra repousa depois do último campo e não cobre o campo em foco, nem com o teclado aberto", async ({
  page,
}) => {
  const data = await seedSector();
  await signUpOperator(page, data.sector.id, "Ana Teste");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(newHandoverPath(data));
  const bar = page.locator('[data-slot="bar"]');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button", { name: "Entregar turno" })).toBeVisible();

  const last = page.getByLabel("Fica para o próximo turno");
  // O Chromium sem cabeça não abre teclado: 480 de altura aproxima a janela com o teclado virtual aberto (spec §7, risco 6).
  for (const height of [844, 480]) {
    await page.setViewportSize({ width: 390, height });
    await last.focus();
    await expect(last).toBeFocused();
    await page.waitForTimeout(300); // a rolagem do foco
    const field = await last.boundingBox();
    const bottom = await bar.boundingBox();
    if (!field || !bottom) throw new Error("sem caixa do campo ou da barra");
    const overlaps =
      field.y < bottom.y + bottom.height && field.y + field.height > bottom.y;
    expect(overlaps, `a barra cobre o campo em foco a ${height}px de altura`).toBe(
      false,
    );
    expect(field.y + field.height).toBeLessThanOrEqual(height);
  }
});
```

- [ ] **Step 15: Escrever os cenários (l), (m) e (n): Corrigir, Corrigir com motivo e "Não confirmada"**

```ts
test("(l) Corrigir (entregue): hero, rail só com 'Ver resumo' (sem checklist), autosave e a barra no celular", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const email = await signUpOperator(page, data.sector.id, "Ana Teste");
  const created = await seedDeliveredHandover(
    data,
    await userIdByEmail(db, email),
  );

  await page.goto(`/passagens/${created.id}`);
  await page.getByRole("link", { name: "Corrigir", exact: true }).click();
  await expect(page).toHaveURL(`/passagens/${created.id}?editar=1`);
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  // O rail do modo edit: só o cartão de ação, sem o checklist do rascunho e sem "Entregar turno".
  const rail = page.locator('[data-slot="rail"]');
  await expect(
    page.getByRole("heading", { name: "Antes de entregar" }),
  ).toHaveCount(0);
  await expect(rail.getByRole("button", { name: "Ver resumo" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Entregar turno" }),
  ).toHaveCount(0);

  // As alterações valem na hora (autosave) e o "Ver resumo" leva ao resumo já com o valor novo.
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await expect(page.getByRole("status")).toContainText("Salvo às");
  await rail.getByRole("button", { name: "Ver resumo" }).click();
  await expect(page).toHaveURL(`/passagens/${created.id}`);
  await expect(quantity(page, 3, "rolo")).toBeVisible();

  // No celular a barra leva o mesmo botão e o rail some.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/passagens/${created.id}?editar=1`);
  await expect(
    page.locator('[data-slot="bar"]').getByRole("button", { name: "Ver resumo" }),
  ).toBeVisible();
  await expect(rail).toBeHidden();
});

test("(m) Corrigir com motivo: com alteração, o voltar 'Resumo' e o 'Cancelar' pedem confirmação e recarregar avisa; sem alteração, saem direto", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const data = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Ana Teste",
  });
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Bruno Teste",
  });
  const created = await seedDeliveredHandover(data, ana.id, {
    confirmedBy: bruno.id,
  });
  await signUpAdmin(page, "Carla Teste");
  const correction = `/passagens/${created.id}?editar=1`;
  const summary = `/passagens/${created.id}`;
  const dialog = page.getByRole("dialog", { name: "Descartar a correção?" });
  const back = text(page, "Resumo", { exact: true });

  // Sem alteração: o voltar do hero sai direto, sem diálogo.
  await page.goto(correction);
  await expect(
    page.getByRole("heading", { name: "Corrigir passagem", level: 1 }),
  ).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(summary);
  await expect(dialog).toHaveCount(0);

  // Com alteração: o voltar abre o diálogo; "Continuar corrigindo" fica e mantém o valor.
  await page.goto(correction);
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await back.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Continuar corrigindo" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(correction);
  await expect(page.getByLabel("Quantidade de Rede de proteção")).toHaveValue(
    "3",
  );

  // O "Cancelar" usa o mesmo diálogo; "Descartar correção" volta ao resumo e nada foi gravado.
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Descartar correção" }).click();
  await expect(page).toHaveURL(summary);
  expect(await countCorrections(db, created.id)).toBe(0);
  await expect(quantity(page, 2, "rolo")).toBeVisible();

  // Só o motivo digitado já conta: recarregar ou fechar a aba avisa (PD-E14).
  await page.goto(correction);
  await page.getByLabel("Motivo da correção").fill("Só o motivo");
  const warning = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const native = await warning;
  expect(native.type()).toBe("beforeunload");
  await native.dismiss();
  expect(page.isClosed()).toBe(false);
});

test("(n) 'Não confirmada': o bloco mantém a tinta do token e o contraste de texto normal nos temas escuro e claro", async ({
  page,
}) => {
  test.slow();
  const data = await seedSector();
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: data.sector.id,
    name: "Ana Teste",
  });
  // Uma entregue de ontem e outra mais nova de hoje no mesmo setor: a de ontem é "Não confirmada".
  const older = await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: addDays(data.today, -1),
    status: "delivered",
    deliveredBy: ana.id,
    deliveredAt: new Date(Date.now() - 2 * 24 * 3_600_000),
    shiftNameSnapshot: "Turno Dia",
  });
  await insertHandover(db, {
    sectorId: data.sector.id,
    shiftId: data.shift.id,
    operationalDate: data.today,
    status: "delivered",
    deliveredBy: ana.id,
    deliveredAt: new Date(Date.now() - 3_600_000),
    shiftNameSnapshot: "Turno Dia",
  });
  await signUpOperator(page, data.sector.id, "Bruno Teste");

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.goto(`/passagens/${older.id}`);
    const block = text(page, "Não confirmada", { exact: true });
    await expect(block).toBeVisible();
    expect(
      await block.evaluate((element) => getComputedStyle(element).color),
      `tinta do bloco (${theme})`,
    ).toBe(await tokenColor(page, "--on-pastel-warning"));
    expect(await contrastOf(block), `contraste (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
  }
});
```

- [ ] **Step 16: Escrever o cenário (o): campos `surface` com 16px e o anel de foco**

```ts
for (const viewport of [
  { name: "celular", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const) {
  test(`(o) campos surface (${viewport.name}): 16px e o anel de foco de 2px na tinta do tom, nos dois temas`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    const data = await seedSector();
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: data.sector.id,
      name: "Ana Teste",
    });
    // Ontem: no dia de hoje o /passagens/nova já levaria para a passagem entregue.
    const delivered = await insertHandover(db, {
      sectorId: data.sector.id,
      shiftId: data.shift.id,
      operationalDate: addDays(data.today, -1),
      status: "delivered",
      deliveredBy: ana.id,
      shiftNameSnapshot: "Turno Dia",
    });
    await signUpOperator(page, data.sector.id, "Bruno Teste");

    for (const theme of ["dark", "light"] as const) {
      await setStoredTheme(page, theme);
      await page.goto(newHandoverPath(data));
      await expect(
        page.getByRole("heading", { name: "Passagem de turno" }),
      ).toBeVisible();
      const ink = await tokenColor(page, "--foreground");
      const onPastel = await tokenColor(page, "--on-pastel");

      await page
        .getByRole("button", {
          name: "Adicionar observação em Rede de proteção",
        })
        .click();
      const fields = [
        {
          label: "a observação do item",
          field: page.getByRole("textbox", {
            name: "Observação de Rede de proteção",
            exact: true,
          }),
          ring: ink,
        },
        {
          label: "as ocorrências",
          field: page.getByLabel("Ocorrências do turno"),
          ring: ink,
        },
        {
          label: "o próximo turno (cartão amarelo)",
          field: page.getByLabel("Fica para o próximo turno"),
          ring: onPastel,
        },
      ];
      for (const { label, field, ring } of fields) {
        await expect(field, `${label} (${theme})`).toHaveCSS(
          "font-size",
          "16px",
        );
        await field.focus();
        expect(
          hasRing(await ringOf(field), ring),
          `anel de 2px de ${label} (${theme})`,
        ).toBe(true);
      }

      await page.goto(`/passagens/${delivered.id}`);
      const receipt = page
        .getByLabel("Observação do recebimento (opcional)")
        .filter({ visible: true });
      await expect(receipt).toHaveCSS("font-size", "16px");
      await receipt.focus();
      expect(
        hasRing(await ringOf(receipt), ink),
        `anel de 2px da observação do recebimento (${theme})`,
      ).toBe(true);
    }
  });
}
```

- [ ] **Step 17: Atualizar o `touch-targets.spec.ts`**

(a) O guarda `smallTargets` aceita a área de toque que um pseudo-elemento absoluto amplia sem mudar o desenho (os botões do contador, PD-E16:
desenho de 40, área de 44). A Task 11 (R5) já pôs aqui uma isenção por texto de classe (`after:-inset-0.5`); esta tarefa a **troca** pela leitura do
estilo computado (o guarda mede o que o navegador desenha, não a classe). Em `e2e/touch-targets.spec.ts`, na função `smallTargets`, `old_string` (o que a Task 11 deixou):

```ts
      // O contador desenha o botão com 40px e amplia a área para 44px com `after:-inset-0.5` (2px por
      // lado, PD-E16): a caixa medida soma essa folga.
      const grow = (el.getAttribute("class") ?? "").includes("after:-inset-0.5")
        ? 4
        : 0;
      if (rect.width + grow >= min && rect.height + grow >= min) continue;
```

`new_string`:

```ts
      if (rect.width >= min && rect.height >= min) continue;
      // O desenho pode ter menos de 44px quando um pseudo-elemento absoluto amplia só a área de toque (os botões do contador,
      // PD-E16: desenho de 40, área de 44): vale a caixa dele, desde que comece no elemento ou além dele.
      const stretched = ["::before", "::after"].some((pseudo) => {
        const area = getComputedStyle(el, pseudo);
        return (
          area.position === "absolute" &&
          area.content !== "none" &&
          Number.parseFloat(area.width) >= min &&
          Number.parseFloat(area.height) >= min &&
          Number.parseFloat(area.top) <= 0 &&
          Number.parseFloat(area.left) <= 0
        );
      });
      if (stretched) continue;
```

(b) Os imports de `./db` ganham `insertHandoverCorrection`:

```ts
import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertInvite,
  insertRequest,
  insertRequestItem,
  insertUser,
  isolateFirstAccess,
  openE2eDb,
} from "./db";
```

(c) Depois do teste `admin: /passagens tem alvos de toque de 44px`, o teste novo:

```ts
test("admin: Passagem de turno (turno, observação e barra), resumo e correções têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  // Um segundo setor ativo: o seletor de setor aparece em /passagens/nova.
  await seedSector(db);
  const carla = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Carla Teste",
  });
  const diego = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Diego Teste",
  });
  // O item zerado cria o acordeão "Demais itens" no resumo.
  async function withLines(handoverId: string) {
    await insertHandoverItem(db, {
      handoverId,
      itemId: world.net.id,
      quantity: 2,
      note: "Rasgada",
      snapshot: true,
    });
    await insertHandoverItem(db, {
      handoverId,
      itemId: world.stretch.id,
      quantity: 0,
      snapshot: true,
    });
  }
  const confirmed = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -2),
    status: "confirmed",
    deliveredBy: carla.id,
    deliveredAt: ago(2 * 24 * 3_600_000),
    confirmedBy: diego.id,
    shiftNameSnapshot: "Turno Dia",
    occurrencesText: "Carga atrasada no portão 3",
    nextShiftText: "Conferir o lacre do ULD 12",
  });
  await withLines(confirmed.id);
  await insertHandoverCorrection(db, {
    handoverId: confirmed.id,
    field: "item_quantity",
    itemId: world.net.id,
    oldValue: "1",
    newValue: "2",
    reason: "Contagem errada",
    correctedBy: diego.id,
  });
  const awaiting = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "delivered",
    deliveredBy: carla.id,
    deliveredAt: ago(24 * 3_600_000),
    shiftNameSnapshot: "Turno Dia",
    nextShiftText: "Conferir o lacre do ULD 12",
  });
  await withLines(awaiting.id);
  // O rascunho de hoje, com a observação já salva (o estado "salva" e o excluir).
  const draft = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: carla.id,
  });
  await insertHandoverItem(db, {
    handoverId: draft.id,
    itemId: world.net.id,
    quantity: 2,
    note: "Rasgada",
  });
  await signUpAdmin(page, db, "Ana Teste");

  // O formulário do admin: o cartão do setor, o turno, as solicitações, a observação salva, aberta e o menu do turno.
  await expectTouchSized(
    page,
    `/passagens/nova?setor=${world.sector.id}&turno=${world.shift.id}&data=${world.today}`,
  );
  await page
    .getByLabel("Editar observação de Rede de proteção", { exact: true })
    .click();
  expect.soft(await smallTargets(page), "observação aberta (X e ✓)").toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("combobox", { name: "Turno" }).click();
  expect.soft(await smallTargets(page), "menu do turno aberto").toEqual([]);
  await page.keyboard.press("Escape");

  // O resumo (aguardando e confirmada com correção) e as duas correções, com a barra do celular.
  for (const path of [
    `/passagens/${awaiting.id}`,
    `/passagens/${confirmed.id}`,
    `/passagens/${awaiting.id}?editar=1`,
    `/passagens/${confirmed.id}?editar=1`,
  ]) {
    await expectTouchSized(page, path);
  }

  // O acordeão "Demais itens" aberto e o diálogo do "Cancelar" da correção alterada.
  await page.goto(`/passagens/${confirmed.id}`);
  await page.getByText("Demais itens").first().click();
  expect.soft(await smallTargets(page), "Demais itens aberto").toEqual([]);
  await page.goto(`/passagens/${confirmed.id}?editar=1`);
  await page.getByRole("button", { name: "Aumentar Rede de proteção" }).click();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Descartar a correção?" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "diálogo Descartar a correção?")
    .toEqual([]);
});
```

- [ ] **Step 18: Atualizar o `hydration.spec.ts`**

Depois do teste `(e) celular: entrar com a janela larga…`, no fim de `e2e/hydration.spec.ts`:

```ts
// A Passagem de turno refeita (D): o formulário, o resumo e as duas correções. O rail e a barra existem no DOM nas duas larguras
// (PD-E3), então a hidratação não pode depender da largura, e o ToastOffsetMarker só age depois dela.
async function seedPassagemPages() {
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const author = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const reviewer = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Carla Teste",
  });
  async function lines(handoverId: string) {
    await insertHandoverItem(db, {
      handoverId,
      itemId: world.net.id,
      quantity: 2,
      note: "Rasgada",
      snapshot: true,
    });
    await insertHandoverItem(db, {
      handoverId,
      itemId: world.stretch.id,
      quantity: 12,
      snapshot: true,
    });
  }
  const awaiting = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -1),
    status: "delivered",
    deliveredBy: author.id,
    deliveredAt: ago(DAY_MS),
    shiftNameSnapshot: "Turno Dia",
    nextShiftText: "Conferir o lacre do ULD 12",
  });
  await lines(awaiting.id);
  const confirmed = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: addDays(world.today, -2),
    status: "confirmed",
    deliveredBy: author.id,
    deliveredAt: ago(2 * DAY_MS),
    confirmedBy: reviewer.id,
    shiftNameSnapshot: "Turno Dia",
    occurrencesText: "Carga atrasada no portão 3",
  });
  await lines(confirmed.id);
  const checks: PageCheck[] = [
    {
      label: "/passagens/nova?setor=<id>",
      url: `/passagens/nova?setor=${world.sector.id}`,
      h1: 1,
    },
    { label: "/passagens/<aguardando>", url: `/passagens/${awaiting.id}`, h1: 1 },
    { label: "/passagens/<confirmada>", url: `/passagens/${confirmed.id}`, h1: 1 },
    {
      label: "/passagens/<aguardando>?editar=1",
      url: `/passagens/${awaiting.id}?editar=1`,
      h1: 1,
    },
    {
      label: "/passagens/<confirmada>?editar=1",
      url: `/passagens/${confirmed.id}?editar=1`,
      h1: 1,
    },
  ];
  return checks;
}

test("(f) admin: Passagem de turno, resumo e as duas correções", async ({
  page,
}) => {
  test.slow();
  const checks = await seedPassagemPages();
  await signUpAdmin(page, db, "Ana Teste");
  await expectHydrated(page, checks);
});

test("(g) celular: a Passagem de turno com a barra fixa, o resumo e as correções, com a sessão aberta na janela larga", async ({
  page,
}) => {
  test.slow();
  const checks = await seedPassagemPages();
  await signUpAdmin(page, db, "Ana Teste");
  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHydrated(page, checks);
});
```

- [ ] **Step 19: Tipos, lint, formato e a listagem dos E2E** — Run, nesta ordem: `bun run format` (reordena imports e quebra as linhas longas), `bun run check-types`,
  `bun run lint`, `bunx vitest run test/styleProbe.test.ts test/e2eDb.test.ts`, e
  `bunx playwright test e2e/passagem.spec.ts e2e/passagem-padrao.spec.ts e2e/touch-targets.spec.ts e2e/hydration.spec.ts --list` ·
  Expected: sem erro; a listagem mostra os cenários (a) a (o) e o PT-D15 sem erro de importação. Nenhum E2E roda aqui (build e banco só nos
  portões C1 a C3). Se o `bun run lint` apontar `noNonNullAssertion` ou `useAwait`, é texto a ajustar.

- [ ] **Step 20: Commit** — gravar com Write `.git/sdd/visual-passagem-de-turno/msg-task-20.txt`:

```
test(e2e): passagem padrão (PT-D15), toque, hidratação e provas de estilo da Passagem de turno

O e2e/passagem-padrao.spec.ts conta as ações (cliques, teclas e campos) e o tempo da passagem padrão e é o mesmo
arquivo na main e na branch. O passagem.spec.ts passa aos rótulos e ao estado "salva" da observação e ganha a barra
no celular, o toast, o selo "Era X", o erro do motivo com foco, os diálogos da correção e as provas por estilo
computado (16px, anel de foco, contraste do toast e do bloco "Não confirmada", rail e barra, 24px e 96px do toast).
O touch-targets mede o admin no formulário, no resumo e nas correções (o guarda aceita a área de toque por
pseudo-elemento) e o hydration cobre as duas rotas no desktop e no celular. As provas puras de cor e contraste
ficam em test/styleProbe.ts, com teste.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

  `git add test/styleProbe.ts test/styleProbe.test.ts test/e2eDb.test.ts e2e/estilo.ts e2e/db.ts e2e/passagem-padrao.spec.ts e2e/passagem.spec.ts e2e/touch-targets.spec.ts e2e/hydration.spec.ts && git commit -F .git/sdd/visual-passagem-de-turno/msg-task-20.txt`

**Nota para o controlador (C3, fora dos passos): medir a PT-D15 na `main` e na branch.** O arquivo `e2e/passagem-padrao.spec.ts` só importa `./db`
(`handoverOf`, `insertItem`, `openE2eDb`), `./helpers` e `@/db/schema`, que existem na `main`. Na branch, com o build e o banco do Playwright:
`bunx playwright test e2e/passagem-padrao.spec.ts` e anotar a linha `PT-D15 {"acoes":…,"tempoMs":…}`. Na `main`: `git switch main`,
`git checkout feat/visual-passagem-de-turno-refeita -- e2e/passagem-padrao.spec.ts`, o mesmo comando, anotar a linha, e desfazer com
`git reset -q HEAD e2e/passagem-padrao.spec.ts && rm e2e/passagem-padrao.spec.ts && git switch feat/visual-passagem-de-turno-refeita`. Critério de
pronto (spec §13): `acoes` da branch ≤ `acoes` da `main` (os dois dão 11 com o roteiro do arquivo; se a branch exigisse um gesto a mais, o
teste falharia no banco ou no contador). O número e o tempo vão ao PR e à `Atualização` da P72.

> **Nota da montagem:** acrescente ao E2E (com o mesmo padrão dos cenários do arquivo onde couber): (1) as artes `vazio-itens` e `vazio-turnos` respondem 200 com sessão; (2) no cartão do setor, turno e data na mesma linha a 1440 e empilhados a 390; (3) no Corrigir (`?editar=1`), digitar uma observação e tocar no voltar "Resumo" sem confirmar: o resumo mostra a observação (PT-D1).

---

### C3: E2E completo com build, antes dos passes visuais; a PT-D15 na `main` (controlador)

**Depende de:** Task 20

- [ ] Igual ao C1, agora com o `e2e/passagem-padrao.spec.ts` da Task 20.
- [ ] PT-D15 na `main`: `git worktree add .git/sdd/visual-passagem-de-turno/wt-main 012e5e8`, copiar o
      `e2e/passagem-padrao.spec.ts` da branch para ele e rodar só esse arquivo (`bun run test:e2e -- e2e/passagem-padrao.spec.ts`)
      a 1440 e a 390; depois `git worktree remove`. Registrar no `pixel.md` e no ledger o número de ações e o tempo
      dos dois lados. Critério (spec §13): o número de ações na branch não é maior que na `main`.

---

### C4: Pixel perfect (controlador; Etapa 5 da skill, `templates/pixel-brief.md`)

**Depende de:** C3

- [ ] Cópias do protótipo: o `proto.config.mjs` passa a ler `history.receiptNote` e `history.countReason` do
      vocabulário (Task 19); `bun run visual:proto --config=visual-passagem-de-turno/proto.config.mjs` sem sobra.
- [ ] `bun run visual:db` e `bun run visual:app` em segundo plano; `bun run visual:seed avatars`.
- [ ] `bun run visual:pairs --screen=passagem-de-turno --out=visual-passagem-de-turno --sufixo=-antes`; `measure.mjs`
      nas diferenças; correções como `fix(visual): …`; meta de 0,1 a 0,2% por par, resíduos explicados em `pixel.md`
      (os desvios da §2.4 da spec). Larguras 1440, 390 e 1280 (PD-E15), a sidebar recolhida num estado, os estados de
      interação da §10.2, e os pares do Início (`--screen=inicio`) e de Passagens (`--screen=passagens`), que a D toca
      (o `HandoverStatusBlock`, o `ui/select`, o toast, o `EmptyCard`, o `Badge`).
- [ ] Derrubar os servidores pelo PID no fim.

---

### C5: Legibilidade (controlador; Etapa 6, `templates/legibilidade-brief.md`)

**Depende de:** C4

- [ ] `bun run visual:audit --screen=legibilidade --out=visual-passagem-de-turno --only=<as duas rotas da D, com o
      resumo não confirmado, e as vizinhas: Início, Passagens, Solicitações e a solicitação (o `ReadOnlySectorNotice`), e
      uma tela do admin com toast>` a 1440, 820 e 390, nos dois temas; correções como `fix(visual)`; `legibilidade.md`.

---

### C6: Revisão final em 3 lentes e rodada de correções (controlador; Etapas 7 e 8)

**Depende de:** C5

- [ ] `review-final.diff` (`012e5e8..HEAD`, sem `docs/superpowers` e sem `bun.lock`); lentes A (dados, servidor e
      segurança: o resumo, a rota de avatar com as artes novas, a correção D13), B (interface, acessibilidade, movimento,
      hidratação e regras de UI) e C (testes, documentação, aderência ao plano e a triagem dos Minor do ledger), com
      verificação adversarial; `final-fixes-brief.md` com F1 a Fn (RED por estilo computado onde for foco, contraste ou
      tamanho) e a re-revisão do delta.

---

### C7: Documentos e portão (controlador; Etapas 9 e 10)

**Depende de:** C6

- [ ] Documentos da spec §11 (`ui-registry.md`, `ui-tokens.md`, `ui-rules.md` com a regra "texto digitado nunca se
      perde", `library-docs.md`, `architecture.md`, `pendencias.md` com P121 resolvida, as `Atualização` de P34, P36,
      P67, P72 e P127 e a pendência nova da PD-E14, `progress-tracker.md`, `memory.md`);
      `node scripts/visual/registry-diff.mjs 012e5e8` com 0; guardas `uiRegistryDoc` e `pendenciasDoc` verdes.
- [ ] Portão: `check-types`, `lint`, Vitest em seis partes, contagem de arquivos de teste, `test:e2e`, `build`,
      `visual:names --range=main...HEAD`, nenhum arquivo do handoff no git, árvore limpa.
- [ ] Walkthrough didático no chat (`code-standards.md §9`); PR com `templates/pr-body.md`; o dono faz o merge. Depois
      do merge: o roteiro §2 e §3 (com o nome do par "Não confirmada", spec §4.1).

---
