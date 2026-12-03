# Solicitação completa, preview e Dialog global refeitos: plano de implementação

> **Aviso (2026-12-03):** o `avatarDataUri` e a rota `/api/avatar/v1/<semente>` citados abaixo foram trocados no PR de Configurar perfil: o avatar de toda pessoa vem da rota `/api/avatar/v2/<id>` (`avatarUrl(seed, version?)`, com `ETag`), `avatarDataUri` não existe mais e o `v1` saiu (`.context/architecture.md §10`, PA-D3; `.context/library-docs.md §19`). O texto abaixo é o do plano ou da spec na data dele.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar o detalhe da solicitação ao desenho novo (handoff #5 inteiro e o §8 do #4), sem mudar regra de negócio: a
página `/solicitacoes/[id]` com cabeçalho próprio e duas colunas a 940 de área útil, o preview em painel flutuante e bottom
sheet com o cancelamento inline, e uma casca só para todo Dialog do app; fechando P47, P54 e a parte da F na P122.

**Architecture:** Duas extrações `refactor` (o `CancelReasonForm` do `CancelRequestDialog` e o `avatarTilt` para `lib/`) vêm
antes das mudanças. Depois a fundação (sombras de diálogo e de preview, `Card panel`, `Badge 2xl`, `UserAvatar` 30, `Button`
`danger-solid`/`accent`/`pill-sm`/`pill-dialog`, `TimelineStep spacing`), o Dialog global com os consumidores, os dados (quem
criou, cor do setor, autor do comentário) e as funções puras. A página ganha o cabeçalho, a grade com a ordem do celular, os
cartões e as peles por `layout` de cada filho (Mudar status, cancelar, linha do tempo, comentários, esqueleto); o preview ganha
o painel, a barra com o "Fechar" fixo e o corpo, mais o `error.tsx` do segmento. Por fim o seed e a configuração visual e o
E2E; o controlador roda o E2E completo três vezes, o pixel, a legibilidade, a revisão final e os documentos.

**Tech Stack:** Next.js 16.4 (Cache Components, rotas paralelas e interceptadas, `error.tsx` com `retry`), React 19, Base UI
(`Dialog`, `Sheet`, `Tooltip`), Tailwind 4 com tokens e container queries, Motion 14 (`m`), sonner 2.0.8, Drizzle + PGlite nos
testes, Vitest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-02-visual-solicitacao-detalhe-refeita-design.md`.

## Global Constraints

- A spec manda (`docs/superpowers/specs/2026-12-02-visual-solicitacao-detalhe-refeita-design.md`). Quando a spec e o
  protótipo renderizado divergirem num valor fino, o protótipo manda (`.git/sdd/visual-solicitacao-detalhe/medidas.md`,
  `medidas/*.json` e as capturas `ref/`). O protótipo se lê pelas **cópias** com dados inventados
  (`.git/sdd/visual-solicitacao-detalhe/proto/*.html` para a página; `.git/sdd/visual-solicitacoes/proto/*.html` para o
  preview); os `handoff-*/*.dc.html`, os `support.js` (nos handoffs e nas pastas `proto/`) e as screenshots dos handoffs nunca.
- Só tokens: nenhum hex, `rgb()` ou `rgba()` nem classe de cor crua do Tailwind em `.tsx` (exceção: `src/lib/avatar.ts`).
  Sombra e véu são tokens (`shadow-dialog`, `shadow-preview`, `shadow-toast`, `bg-scrim`). Tema claro **e** escuro em todo
  componente.
- O tema é o do projeto (`src/lib/theme.ts`). Componente client acima de `Suspense` fica sem `<script>`; nada de
  `matchMedia`, `Date.now()`, `new Date()` ou `Math.random()` no render das telas com HTML do servidor (hidratação); a
  largura nunca é lida em JS para decidir o layout da página (PD-E3): a grade de duas colunas, a ordem do celular e os
  tamanhos de fonte são CSS (`@container/main`). Exceção registrada: o preview só monta em navegação no cliente (a rota
  interceptada) e escolhe a direção da entrada por `useIsMobile()` (SF-E16).
- "Celular" é abaixo de **860px** de viewport (`max-md:`; `--breakpoint-md: 53.75rem`). Abaixo disso, todo controle tem
  44px (T7: "Ver comentários anteriores", "Apagar", "Fechar", "Abrir página completa", o link de Origem, os botões de mover);
  controle só com ícone tem `aria-label` e tooltip; ícones `aria-hidden`.
- Os cortes da página são de **área útil** (`@container/main`; a área útil inclui o padding de 40px): duas colunas com área
  útil ≥ **940** (`@min-[940px]/main`); `h1` 60 com área útil ≥ 900, 48 abaixo (`@max-[900px]/main` ou o equivalente), 36
  abaixo de 860 de viewport.
- A pele de cada peça do detalhe vem da prop (`layout: "page" | "sheet"` nos filhos; `variant` no `RequestDetail`; o eixo
  `"dialog" | "inline"` no `CancelReasonForm`), nunca de CSS por contêiner nem de `useIsSheet` (SF-E1). Tamanho novo de peça
  compartilhada (`MoveStatusButton`, os selos, `TimelineStep`, `Button`, `Badge`, `Card`, `UserAvatar`) é **opt-in**: o padrão
  de quem já usa não muda (Quadro, Lista, Tabela, Início, Passagem de turno, Passagens, admin).
- Movimento: componente novo ou restilizado nasce com Motion (`ui-rules.md §9`, `library-docs.md §23`): só `m`
  (`import * as m from "motion/react-m"`) e os tokens de `src/lib/motion.ts` (`dialogMotion` novo, `overlayMotion`,
  `sheetMotion`, `PENDING_OPACITY`, `pendingTransition`); nada anima na carga nem na hidratação; com
  `prefers-reduced-motion`, nada desliza, escala nem usa mola: no máximo um fade curto (`MOTION_DURATION.instant`) ou a
  troca na hora; os dois ramos testados com a `MotionTree` e o `stubReducedMotion` (`test/motion.tsx`). Nenhuma duração,
  curva ou transição literal em classe. Um dono por propriedade (CSS e Motion não animam a mesma).
- Regra de negócio igual: `requestCapabilities`, `canDeleteComment` (só o autor, nunca o motivo, nunca em setor inativo),
  `moveTargets`, as server actions, a checagem de conflito, `?comentarios=`, os limites (`COMMENT_MAX_LENGTH` 2000,
  `CANCEL_REASON_MAX_LENGTH` 500, `TIMELINE_LIMIT` 200, `COMMENTS_PAGE_SIZE` 50). Só campos a mais no `select` (§5 da spec);
  nenhuma migração. Contadores contam pontos de código (`codePointLength`, o mesmo dos schemas).
- **Texto digitado** (`ui-rules.md §2.7`): o compositor e o motivo ficam no erro do servidor e na troca de estado do painel;
  o primeiro Esc com o bloco de cancelamento inline aberto fecha só o bloco (SF-E24); fechar o painel descarta de propósito.
- Avatar de pessoa pela rota `/api/avatar/v1/<id>` (`avatarUrl(id)`, SF-E10); inclinação: −3° fixo no "Criada por" da página,
  `avatarTilt(detail.id)` no do preview, `avatarTilt(comment.id)` nos comentários (`src/lib/avatarTilt.ts` depois do refactor).
- A Satoshi mora fora do git (`bun run fonts` no `predev`/`prebuild`).
- Pessoas e textos: só Ana Teste, Bruno Teste, Carla Teste e Diego Teste e o vocabulário de
  `scripts/visual/vocabulary.mjs`, em teste, seed, commit e mensagem. Nada do handoff entra no repositório.
- `bunx vitest run <arquivo>` (o runner do Bun fica de fora). Porta 3000 nunca. Segredo e `.env.local` nunca impressos.
- Commits: mensagem gravada com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-<N>.txt` e `git commit -F`,
  terminando com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. O `pre-commit` roda o `check-names` e o
  `commit-msg` confere a mensagem: um achado é texto a trocar, nunca hook a contornar.
- Toda tarefa termina com `bun run check-types`, `bun run lint` e os testes tocados verdes (cada arquivo de teste que a
  tarefa cria ou muda, mais os que importam o que ela mudou: `grep -rl <nome> src test`). Componente visual novo ou
  mudado atualiza o `ui-registry.md` no mesmo commit (entrada nova ou `Histórico` datado 2026-12-02, terminado em ponto; o
  `node scripts/visual/registry.mjs <Componente> historico "<frase>"` edita uma entrada sem tocar nas outras).
- Peça compartilhada: consulte o §3 do roteiro (`.git/sdd/roadmap/roteiro.md`, com as Atualizações de C, D e E) e o
  `ui-registry.md` antes de criar; acrescente variante em vez de duplicar.
- Mexeu em peça já verificada no pixel (`Dialog`, `Badge`, `Button`, `UserAvatar`, `Card`, `ReadOnlySectorNotice`,
  `TimelineStep`, os selos, o `MoveStatusButton`, o toast)? Os pares da tela dona (Passagens, Passagem de turno, Início,
  Solicitações) rodam de novo no passe de pixel (o controlador roda; a tarefa só registra no relatório).
- Extrair uma peça que já existe é tarefa `refactor` própria, antes da feature, com testes verdes antes e depois e nenhum
  valor visual mudando; testes que citam o nome antigo mudam no mesmo commit.
- Testes que hoje conferem só a classe ou o DOM antigo e quebram com a troca são reescritos por comportamento ou por estilo
  computado, no mesmo commit; nunca apagados sem substituto. Texto que o E2E procura num nó só (`12 rolo`, `Motivo: …`,
  `/Ana Teste cancelou/`, `Solicitação para {destino}`) continua num nó.
- Texto que o protótipo deixa sem `line-height` declarado usa `leading-[normal]`, escrito **depois** de qualquer
  `text-*` na mesma string.
- Pílula e selo vão sem borda transparente (`border-0` no tamanho).
- Fundo de estado dentro de `card` é `accent` (`muted` = `card` na paleta; `src/app/mutedBackground.test.ts`).
- Foco por contorno, com `outline-none` na base, leva `focus-visible:outline-solid`. Foco, contraste e tamanho se
  provam por estilo computado no E2E; o Vitest (jsdom, sem o CSS do Tailwind) prova comportamento e a presença da classe.
- Contraste medido sobre cada fundo real da peça e nos estados hover, active e disabled (`themeContrast.test.ts`);
  `.git/sdd/visual-solicitacao-detalhe/contraste.md` tem os pares.
- Armadilhas do Tailwind 4 e do twMerge: `outline-solid`; `ring-0` depois do `ring-3`; `leading` antes do `text-*`
  some; `buttonVariants` cru fora do `cn` soma classes; um `dark:bg-*` da base vence o `bg-*` do consumidor (repita o
  `dark:`); `md:text-sm` da base sobrevive ao lado de `text-[20px]`; classe montada por template não é lida (mapa de classes
  inteiras).
- Página nova em `src/app/(app)` ganha a página nula do slot `@detalhe` no mesmo caminho (`library-docs.md §1` e `§14`);
  esta branch não cria página nova, só o `error.tsx` do segmento interceptado.

## Convenção dos passos em arquivos compartilhados

Vários arquivos são tocados por mais de uma tarefa (`RequestDetail.tsx`, `RequestDetail.test.tsx`,
`CancelRequestDialog.tsx`, `CancelReasonForm.tsx`, `ui/dialog.tsx`, `ui/button.tsx`, `ConfirmDialog.tsx`,
`DeleteCommentButton.tsx`, `TimelineStep.tsx`, `RequestSheet.tsx`, `RequestDetailSkeleton.tsx`, `types.ts`,
`globals.css`, `themeContrast.test.ts`, `lib/motion.ts`, `ui-registry.md`, `e2e/solicitacoes.spec.ts`). Cada tarefa
parte do estado em que as anteriores deixaram o repositório: o passo mostra o trecho ancorado (antes e depois) ou o arquivo
inteiro esperado. **Leia o arquivo como está antes de editar.** Se uma âncora "antes" não for achada literalmente, ache o
trecho equivalente e aplique o "depois" sem desfazer o que as tarefas anteriores puseram. Números de linha citados são da
base `2e123ca`.

## Decisões tomadas na montagem do plano

- Trailer `Claude Sonnet 5.5` nos commits das tarefas; os commits do controlador levam `Claude Opus 5.5`.
- Dependências acertadas: a Task 6 depende de 3 e 4 (`shadow-dialog`, `accent`, `pill-dialog`); a Task 9 de 3 e 4 (`pill-sm`).
- `CancelReasonForm` ganha `onPendingChange?(pending)` (sem ela, Esc e véu fechariam o diálogo com o envio em voo); no
  caminho de tela velha o formulário chama `onDone()` e depois `router.refresh()`, como hoje.
- O `EditDialog` não muda de código (o rodapé é dos formulários filhos); o "Voltar" do `ConfirmDialog` com
  `danger-solid` usa a variante `accent`.
- O preview ganha `RequestSheetDetail.tsx` (servidor; o `RequestDetail variant="sheet"` devolve ele) e
  `RequestSheetStatus.tsx` (o lugar dos selos na barra, cliente).
- Linha do `TimelineStep` com `my-1` (o protótipo) e `ml-1` entre o selo e "N dias neste status": conferidos no pixel (C4).
- O voltar ao topo usa `smooth` fora do movimento reduzido e `auto` nele (SC-D6).
- O toast leva `z-100!` explícito (o sonner já usa um valor alto; a classe deixa a regra testável).
- Textos novos de teste e de E2E são inventados e genéricos; os nomes antigos dos E2E que as tarefas não tocam ficam.
- Relatórios da montagem: `.git/sdd/visual-solicitacao-detalhe/consistency-report.md` e `audit-report.md`.

## Tarefas e ordem

| # | Tarefa | Spec | Redator | Depende de | Commit |
|---|---|---|---|---|---|
| 1 | `CancelReasonForm` extraído do `CancelRequestDialog`, sem mudar desenho nem comportamento | §4.3.1, SF-E14 | R1 | — | `refactor(solicitacoes): …` |
| 2 | `avatarTilt` para `src/lib/avatarTilt.ts` | §4.3.2, SF-E21 | R1 | — | `refactor: …` |
| 3 | Tokens `--shadow-dialog`/`--shadow-preview`; `Card variant="panel"`; `Badge size="2xl"`; `UserAvatar` 30 | §4.1, §4.2, SF-E5, SF-E6, SF-E9, SF-E18 | R2 | — | `feat(ui): …` |
| 4 | `Button`: `danger-solid`, `accent`, `pill-sm`, `pill-dialog` (com os pares do guarda) | §4.2, SF-E7 | R2 | — | `feat(ui): …` |
| 5 | `TimelineStep spacing="request" \| "request-sheet"` (o padrão da D sem mudança) | §4.2, SF-E25 | R3 | — | `feat(ui): …` |
| 6 | Dialog global: a casca do `ui/dialog.tsx`, `dialogMotion`, véu `overlayMotion`, X com tooltip, rodapé sem faixa, toast acima | §6.5, SF-E15 | R3 | 3, 4 | `feat(ui): …` |
| 7 | Consumidores do Dialog: `ConfirmDialog confirmVariant`, `EditDialog`, `PasswordResetLinkButton`, o diálogo de descartar do `CorrectionForm`, `CancelRequestDialog` e `NewRequestDialog` (só a casca) | §6.5, SF-E15, SF-E19, SF-D1 | R4 | 1, 4, 6 | `feat(ui): …` |
| 8 | Dados e puros: `createdById`, `sectorColor`, `authorId`; `statusAgeLabel`; `requestHref` com a âncora | §5, SF-E10, SF-E11, SF-E13 | R4 | — | `feat(solicitacoes): …` |
| 9 | Selos `xl`/`2xl` (`RequestStatusBadge`, `StaleBadge`); `MoveStatusButton size="page" \| "sheet"` | §4.2, SF-E6, SF-E8 | R5 | 3, 4 | `feat(solicitacoes): …` |
| 10 | `RequestPageHeader` (o cabeçalho da página) e o `RequestDetail` da página usando ele | §6.1, SF-E2, SF-E3, SF-D2 | R5 | 4, 8, 9 | `feat(solicitacoes): …` |
| 11 | `RequestDetailBody` (grade, ordem, sticky), `RequestData` (Dados, nas duas peles) e `RequestItems` (Itens, nas duas peles) | §6.2, §6.4, SF-E4, SF-E5, SF-E10 | R6 | 2, 3, 8, 10 | `feat(solicitacoes): …` |
| 12 | `CancelReasonForm` nas duas peles (`dialog`, `inline`), contador por pontos de código, erro no lugar do "Obrigatório." | §6.3, SF-E14 | R6 | 1, 4, 7 | `feat(solicitacoes): …` |
| 13 | `RequestStatusActions layout` (página: blocos de 52 e o Dialog; preview: 44 e o cancelamento inline com a regra do Esc) e voltar ao topo | §6.2, §6.4, §7, SF-E8, SF-E12, SF-E24 | R7 | 9, 12 | `feat(solicitacoes): …` |
| 14 | `RequestTimeline layout` sobre o `TimelineStep spacing` | §6.2, §6.4, SF-E25 | R7 | 5 | `feat(solicitacoes): …` |
| 15 | `RequestComments`, `DeleteCommentButton` e `CommentComposer` com `layout` (avatar, "Apagar", eyebrow, âncora, contador, desabilitado) | §6.2, §6.4, SF-E13 | R8 | 2, 3, 4, 7, 8 | `feat(solicitacoes): …` |
| 16 | `RequestDetailSkeleton layout` | §6.6, SF-E23 | R8 | 3, 11 | `feat(solicitacoes): …` |
| 17 | Preview: `RequestSheet` (painel, bottom sheet, alça, "Fechar" fixo, o lugar dos selos), o `RequestDetail variant="sheet"` (barra, cabeçalho, corpo), topo ao trocar de id | §6.4, SF-E16, SF-E17 | R9 | 3, 4, 9, 11, 13, 14, 15, 16 | `feat(solicitacoes): …` |
| 18 | `error.tsx` do segmento `@detalhe/(.)solicitacoes/[id]` (P54) | §6.6, SF-E20, SF-D3 | R9 | 17 | `feat(solicitacoes): …` |
| 19 | Seed visual (`solicitacao-detalhe:*` com `DETAIL_EXAMPLES` no vocabulário) e a configuração de tela (substitui a `solicitacao-completa`) | §10.1, §10.2 | R10 | 8, 17 | `chore(visual): …` |
| 20 | E2E: `solicitacoes.spec.ts` (b) e (d) reescritos e os cenários novos; `cadastros`, `touch-targets`, `hydration`; provas de estilo | §9, §7 | R11 | 13, 15, 17, 18, 19 | `test(e2e): …` |
| C1 | E2E completo com build, depois da fundação, do Dialog e dos dados | — | controlador | 9 | nenhum |
| C2 | E2E completo com build, na metade (a página pronta) | — | controlador | 16 | nenhum |
| C3 | E2E completo com build, antes dos passes visuais | §9 | controlador | 20 | nenhum |
| C4 | Pixel perfect (Etapa 5) | §10.2 | controlador | C3 | `fix(visual): …` |
| C5 | Legibilidade (Etapa 6) | §10.3 | controlador | C4 | `fix(visual): …` |
| C6 | Revisão final em 3 lentes e correções (Etapas 7 e 8) | — | controlador | C5 | `fix(…): …` |
| C7 | Documentos e portão (Etapas 9 e 10), PR | §11, §13 | controlador | C6 | `docs: …` |

---

### Task 1: `CancelReasonForm` extraído do `CancelRequestDialog`

**Spec:** §4.3.1, SF-E14 · **Redator:** R1 · **Depende de:** —

Refactor puro: nenhum valor visual e nenhum comportamento muda. O formulário de hoje (campo, erros, pendente, stale, botões)
sai de `CancelRequestDialog.tsx:44-95` e `:109-146` para `CancelReasonForm.tsx`; o diálogo fica com o gatilho, a casca e o
estado `open`. Os 10 casos de `CancelRequestDialog.test.tsx` ficam **sem mudar uma asserção** e rodam verdes antes e depois.

**Files:**
- Create: `src/components/solicitacoes/CancelReasonForm.tsx`
- Modify: `src/components/solicitacoes/CancelRequestDialog.tsx` (monta o `CancelReasonForm` dentro do `DialogContent`)
- Modify: `.context/ui-registry.md` (entrada nova `CancelReasonForm`; `Histórico` e `Usa` do `CancelRequestDialog`)
- Test: `src/components/solicitacoes/CancelReasonForm.test.tsx` (novo), `src/components/solicitacoes/CancelRequestDialog.test.tsx` (um caso a mais: Esc durante o envio)

**Interfaces:**
- Consumes: `cancelRequestAction`, `useAdminAction`, `cancelRequestSchema`, `isStaleScreenCode`, `CANCEL_REASON_MAX_LENGTH` (todos já existem).
- Produces:
  ```ts
  export function CancelReasonForm(props: {
    requestId: string;
    from: RequestStatus;
    onDone(): void;                              // sucesso, ou a tela estava velha (toast + refresh): o dono fecha
    onCancel(): void;                            // "Voltar"
    onPendingChange?(pending: boolean): void;    // ACRÉSCIMO ao contrato (ver "Dúvidas"): o diálogo continua bloqueando Esc e véu durante o envio
  }): JSX.Element;
  ```

**Testes existentes que mudam:** nenhum muda de asserção. `grep -rl CancelRequestDialog src test e2e` acha só
`RequestStatusActions.tsx` (importa o diálogo, que não muda de API) e o próprio `CancelRequestDialog.test.tsx`. O
`RequestStatusActions.test.tsx` abre o diálogo pelo nome "Cancelar solicitação" e continua igual.

- [ ] **Step 1: Rodar a rede de segurança (antes de mexer)** — Run: `bunx vitest run src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx` · Expected: PASS (10 e 9 casos). Este é o "verde antes".

- [ ] **Step 2: Escrever o teste do formulário (falha: o arquivo não existe)**

Criar `src/components/solicitacoes/CancelReasonForm.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import { CancelReasonForm } from "./CancelReasonForm";

const mocks = vi.hoisted(() => ({
  cancelRequestAction: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  cancelRequestAction: mocks.cancelRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ID = "11111111-1111-4111-8111-111111111111";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup() {
  const onDone = vi.fn();
  const onCancel = vi.fn();
  const onPendingChange = vi.fn();
  render(
    <CancelReasonForm
      requestId={ID}
      from="in_transit"
      onDone={onDone}
      onCancel={onCancel}
      onPendingChange={onPendingChange}
    />,
  );
  return { onDone, onCancel, onPendingChange };
}

const reasonField = () => screen.getByLabelText("Motivo do cancelamento");
const confirm = () =>
  screen.getByRole("button", { name: /Cancelar solicitação|Cancelando/ });
const back = () => screen.getByRole("button", { name: "Voltar" });

describe("CancelReasonForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("nasce com o campo vazio, limitado a 500, e a dica 'Obrigatório.'", () => {
    setup();

    expect(reasonField()).toHaveValue("");
    expect(reasonField()).toHaveAttribute("maxlength", "500");
    expect(reasonField().className).toContain("text-base");
    expect(screen.getByText("Obrigatório.")).toBeInTheDocument();
    expect(back()).toBeEnabled();
    expect(confirm()).toBeEnabled();
  });

  it("sem motivo: erro no campo, a action e o onDone não são chamados", async () => {
    const { onDone } = setup();

    await userEvent.click(confirm());

    expect(
      screen.getByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute("aria-invalid", "true");
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("só espaços também é motivo vazio", async () => {
    setup();

    await userEvent.type(reasonField(), "   ");
    await userEvent.click(confirm());

    expect(
      screen.getByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("500 pontos de código passam; 501 dão erro sem chamar a action", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup();

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(501) } });
    await userEvent.click(confirm());
    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(500) } });
    await userEvent.click(confirm());
    expect(mocks.cancelRequestAction).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("sucesso: manda id, status visto e motivo, avisa e chama onDone uma vez", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup();

    await userEvent.type(reasonField(), "Pedido duplicado");
    await userEvent.click(confirm());

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "in_transit",
      reason: "Pedido duplicado",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("erro do campo vindo do servidor fica no campo, com o texto mantido e sem onDone", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INVALID_INPUT", "Informe o motivo do cancelamento.", {
        reason: "Informe o motivo do cancelamento.",
      }),
    );
    const { onDone } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([
    [
      "SECTOR_INACTIVE",
      "Este setor está inativo. Peça a um administrador para reativá-lo.",
    ],
    ["INTERNAL", "Não foi possível concluir. Tente de novo."],
  ] as const)("%s fica no pé do formulário, com o texto mantido", async (code, message) => {
    mocks.cancelRequestAction.mockResolvedValue(fail(code, message));
    const { onDone } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(reasonField()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it.each([
    "STATUS_CONFLICT",
    "NO_CHANGES",
    "NOT_FOUND",
  ] as const)("%s: toast, onDone e refresh da tela", async (code) => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail(code, "Esta solicitação mudou para Entregue por Bruno Teste."),
    );
    const { onDone } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Esta solicitação mudou para Entregue por Bruno Teste.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("pendente: 'Cancelando…' e 'Voltar' desativados, um envio só, e avisa quem escuta", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    const { onPendingChange } = setup();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm());

    expect(confirm()).toHaveTextContent("Cancelando…");
    expect(confirm()).toBeDisabled();
    expect(back()).toBeDisabled();
    expect(reasonField()).toBeDisabled();
    expect(mocks.cancelRequestAction).toHaveBeenCalledTimes(1);
    expect(onPendingChange).toHaveBeenLastCalledWith(true);

    pending.resolve(ok());
    await vi.waitFor(() =>
      expect(onPendingChange).toHaveBeenLastCalledWith(false),
    );
  });

  it("Voltar chama onCancel e não chama a action", async () => {
    const { onCancel, onDone } = setup();
    await userEvent.type(reasonField(), "texto");

    await userEvent.click(back());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/CancelReasonForm.test.tsx` · Expected: FAIL com "Failed to resolve import "./CancelReasonForm"".

- [ ] **Step 4: Criar o `CancelReasonForm`** (o corpo do formulário de hoje, linha a linha; só o fechamento sai por callback)

Criar `src/components/solicitacoes/CancelReasonForm.tsx`:

```tsx
"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { cancelRequestAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { CANCEL_REASON_MAX_LENGTH } from "@/features/requests/limits";
import { cancelRequestSchema } from "@/features/requests/schemas";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import type { RequestStatus } from "@/lib/requestStatuses";

// O formulário do motivo de cancelamento (≤ 500). Não sabe onde mora: o dono
// (o `CancelRequestDialog` hoje) fecha no `onDone` e no `onCancel`. Só chama
// `onDone` no sucesso e quando a tela estava velha (toast + refresh); qualquer
// outra falha fica aqui, com o texto digitado.
export function CancelReasonForm({
  requestId,
  from,
  onDone,
  onCancel,
  onPendingChange,
}: {
  requestId: string;
  from: RequestStatus;
  onDone: () => void;
  onCancel: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const router = useRouter();
  const fieldId = useId();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [footerError, setFooterError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = cancelRequestSchema.safeParse({
      id: requestId,
      from,
      reason,
    });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setReasonError(null);
    setFooterError(null);
    const result = await run(
      () => cancelRequestAction({ id: requestId, from, reason }),
      { showError: false, success: "Solicitação cancelada." },
    );
    if (result.ok) {
      onDone();
      return;
    }
    if (isStaleScreenCode(result.code)) {
      toast.error(result.message);
      onDone();
      router.refresh();
      return;
    }
    if (result.fieldErrors?.reason) {
      setReasonError(result.fieldErrors.reason);
      return;
    }
    setFooterError(result.message);
  }

  return (
    <form
      id={`${fieldId}-form`}
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
      noValidate
    >
      <Field data-invalid={reasonError ? "true" : undefined}>
        <FieldLabel htmlFor={fieldId}>Motivo do cancelamento</FieldLabel>
        <Textarea
          id={fieldId}
          className="text-base md:text-base"
          rows={3}
          maxLength={CANCEL_REASON_MAX_LENGTH}
          value={reason}
          disabled={pending}
          aria-invalid={reasonError ? true : undefined}
          onChange={(event) => setReason(event.target.value)}
        />
        <FieldDescription>Obrigatório.</FieldDescription>
        {reasonError && <FieldError>{reasonError}</FieldError>}
      </Field>
      <FieldError>{footerError}</FieldError>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onCancel}
        >
          Voltar
        </Button>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? "Cancelando…" : "Cancelar solicitação"}
        </Button>
      </DialogFooter>
    </form>
  );
}
```

- [ ] **Step 5: Rodar o teste novo e ver passar** — Run: `bunx vitest run src/components/solicitacoes/CancelReasonForm.test.tsx` · Expected: PASS (13 casos com os `it.each` expandidos).

- [ ] **Step 6: Escrever o caso novo do diálogo (o que o refactor poderia perder: Esc e véu bloqueados durante o envio)**

Em `src/components/solicitacoes/CancelRequestDialog.test.tsx`, acrescentar ao fim do `describe` (depois do caso "Voltar fecha sem chamar a action…"), sem tocar nos outros:

```tsx
  it("durante o envio o Esc não fecha o diálogo e o motivo continua lá", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    const dialog = await openDialog();

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(confirm(dialog));
    await vi.waitFor(() => expect(confirm(dialog)).toBeDisabled());

    await userEvent.keyboard("{Escape}");

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(reasonField()).toHaveValue("texto");

    pending.resolve(ok());
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
```

- [ ] **Step 7: Rodar e ver falhar o caso novo? Não: ele passa hoje** — Run: `bunx vitest run src/components/solicitacoes/CancelRequestDialog.test.tsx` · Expected: PASS (11 casos). O caso novo é de **caracterização**: passa antes do refactor (o `pending` mora no diálogo) e precisa continuar passando depois. Se falhar aqui, o Esc durante o envio já fechava o diálogo hoje; pare e registre em "Dúvidas" em vez de seguir.

- [ ] **Step 8: Trocar o corpo do `CancelRequestDialog` pelo `CancelReasonForm`**

Substituir **o arquivo inteiro** `src/components/solicitacoes/CancelRequestDialog.tsx` por:

```tsx
"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { RequestStatus } from "@/lib/requestStatuses";

import { CancelReasonForm } from "./CancelReasonForm";

// Cancelar exige motivo (≤ 500). Só fecha sozinho no sucesso; qualquer outra
// falha fica no diálogo, com o texto digitado. O formulário é do
// `CancelReasonForm`; aqui ficam o gatilho, a casca e o bloqueio de fechar
// enquanto o envio está em voo.
export function CancelRequestDialog({
  requestId,
  from,
  disabled = false,
}: {
  requestId: string;
  from: RequestStatus;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  // O formulário nasce do zero a cada abertura: o motivo não volta.
  const [session, setSession] = useState(0);

  function handleOpenChange(next: boolean) {
    if (pending) return;
    if (next) setSession((current) => current + 1);
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        disabled={disabled}
        render={<Button type="button" variant="destructive" />}
      >
        Cancelar solicitação
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Cancelar solicitação</DialogTitle>
          <DialogDescription>
            O motivo fica na linha do tempo e nos comentários.
          </DialogDescription>
        </DialogHeader>
        <CancelReasonForm
          key={session}
          requestId={requestId}
          from={from}
          onDone={() => setOpen(false)}
          onCancel={() => handleOpenChange(false)}
          onPendingChange={setPending}
        />
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 9: Rodar o "verde depois"** — Run: `bunx vitest run src/components/solicitacoes/CancelReasonForm.test.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx` · Expected: PASS (13 + 11 + 9), e **nenhuma asserção dos 10 casos antigos mudou** (`git diff src/components/solicitacoes/CancelRequestDialog.test.tsx` mostra só o caso acrescentado).

- [ ] **Step 10: Registro (`ui-registry.md`, no mesmo commit)**

Run (a frase e a troca; a entrada nova entra com o Edit abaixo):

```bash
node scripts/visual/registry.mjs CancelRequestDialog historico "2026-12-02 — Solicitação completa refeita (Task 1): o formulário (campo, erros, pendente, tela velha, botões) sai para o \`CancelReasonForm\`, sem mudar desenho nem comportamento; o diálogo fica com o gatilho, a casca e o bloqueio de fechar durante o envio (\`onPendingChange\`); o formulário nasce do zero a cada abertura."
node scripts/visual/registry.mjs CancelRequestDialog troca '- **Usa:** `Dialog`, `Textarea`, `Field*`, `useAdminAction`, `cancelRequestSchema`.' '- **Usa:** `Dialog`, `CancelReasonForm`.'
```

Depois, com a ferramenta Edit em `.context/ui-registry.md`, inserir a entrada nova **logo antes** de `### RequestTimeline` (a linha seguinte ao `Histórico` do `CancelRequestDialog`): `old_string` = `### RequestTimeline\n- **Status:** ✅ pronto (2026-11-24)`, `new_string`:

```markdown
### CancelReasonForm
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/CancelReasonForm.tsx`
- **Propósito:** o formulário do motivo de cancelamento (≤ 500 pontos de código), sem saber onde mora: hoje dentro do `CancelRequestDialog`.
- **Como funciona:** `"use client"`; props `{ requestId, from, onDone, onCancel, onPendingChange? }`. `Textarea` "Motivo do cancelamento" (`maxLength` 500) com "Obrigatório."; valida com `cancelRequestSchema` antes da action (erro no campo, sem chamar o servidor); "Voltar" chama `onCancel`. `onDone` só no sucesso (toast "Solicitação cancelada.") e em `STATUS_CONFLICT`/`NO_CHANGES`/`NOT_FOUND` (toast + `router.refresh()`); `fieldErrors.reason` fica no campo e qualquer outra falha no pé do formulário, com o texto mantido. `onPendingChange` avisa o dono do envio em voo (o diálogo bloqueia Esc e véu).
- **Usa:** `Textarea`, `Field*`, `DialogFooter`, `Button`, `useAdminAction`, `cancelRequestSchema`, `isStaleScreenCode`.
- **Histórico:** 2026-12-02 — Solicitação completa refeita (Task 1): extraído do `CancelRequestDialog` (refactor, mesmo desenho e mesmo comportamento).

### RequestTimeline
- **Status:** ✅ pronto (2026-11-24)
```

- [ ] **Step 11: Verificação final da tarefa** — Run: `bun run check-types && bun run lint` · Expected: sem erro. Se o Biome reclamar da ordem de imports ou da formatação, `bun run format` e conferir que só os arquivos desta tarefa mudaram (`git status --short`).

- [ ] **Step 12: Commit** — gravar a mensagem com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-1.txt`:

```text
refactor(solicitacoes): extrai o CancelReasonForm do CancelRequestDialog

O formulário do motivo (campo, erros, pendente, tela velha, botões) vira o
CancelReasonForm, sem mudar desenho nem comportamento. O diálogo fica com o
gatilho, a casca e o bloqueio de fechar durante o envio. Os 10 casos do
CancelRequestDialog seguem sem mudar asserção; entram o teste do formulário
e um caso de caracterização do Esc durante o envio.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/CancelReasonForm.tsx src/components/solicitacoes/CancelReasonForm.test.tsx src/components/solicitacoes/CancelRequestDialog.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-1.txt`

---

### Task 2: `avatarTilt` para `src/lib/avatarTilt.ts`

**Spec:** §4.3.2, SF-E21 · **Redator:** R1 · **Depende de:** —

Refactor puro: o corpo da função não muda uma vírgula; só o lugar. Em commit próprio (nunca junto de feature).

**Files:**
- Create: `src/lib/avatarTilt.ts`
- Create: `src/lib/avatarTilt.test.ts` (os 2 casos de hoje, movidos sem mudar asserção)
- Modify: `src/features/handovers/historyPresentation.ts` (sai a função e o trecho do comentário de cabeçalho)
- Modify: `src/features/handovers/historyPresentation.test.ts` (sai o `describe("avatarTilt")` e o import)
- Modify: `src/components/solicitacoes/RequestCard.tsx`, `RequestListRow.tsx`, `RequestTable.tsx`, `src/components/passagens/HistoryRowItem.tsx` (import)
- Modify: `src/components/solicitacoes/RequestCard.test.tsx`, `src/components/passagens/HistoryRowItem.test.tsx` (import)
- Modify: `.context/ui-registry.md` (Histórico de `HistoryRowItem`, `RequestCard`, `RequestListRow`, `RequestTable`)

**Interfaces:**
- Consumes: —
- Produces: `export function avatarTilt(key: string): string` em `@/lib/avatarTilt` ("−4deg" a "4deg", uma casa decimal; o `RequestDetail` e os comentários das tasks seguintes importam daqui).

**Testes existentes que mudam:** `grep -rl avatarTilt src test e2e scripts` acha 9 arquivos: os 4 componentes, `HistoryRowItem.test.tsx` (importa para calcular o ângulo esperado), `RequestCard.test.tsx` (idem), `RequestListRow.test.tsx` e `RequestTable.test.tsx` (só citam o nome em comentário, não importam: não mudam) e `historyPresentation.test.ts` (o `describe("avatarTilt")` vai para `src/lib/avatarTilt.test.ts`). Nenhuma asserção muda.

- [ ] **Step 1: Verde antes** — Run: `bunx vitest run src/features/handovers/historyPresentation.test.ts src/components/passagens/HistoryRowItem.test.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestListRow.test.tsx src/components/solicitacoes/RequestTable.test.tsx` · Expected: PASS.

- [ ] **Step 2: Escrever o teste no lugar novo (os 2 casos de hoje, com um limite a mais)**

Criar `src/lib/avatarTilt.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { avatarTilt } from "./avatarTilt";

describe("avatarTilt", () => {
  it("é estável para a mesma chave e muda entre chaves diferentes", () => {
    expect(avatarTilt("sector:shift:2026-11-20")).toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
    expect(avatarTilt("outra:chave:2026-11-20")).not.toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
  });

  it("fica entre -4 e 4 graus, com uma casa decimal", () => {
    for (let i = 0; i < 200; i++) {
      const value = Number.parseFloat(avatarTilt(`linha-${i}`));
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(-4);
      expect(value).toBeLessThanOrEqual(4);
      expect(avatarTilt(`linha-${i}`)).toMatch(/^-?\d(\.\d)?deg$/);
    }
  });

  it("chave vazia e chave muito longa também dão um ângulo válido", () => {
    expect(avatarTilt("")).toMatch(/^-?\d(\.\d)?deg$/);
    const long = avatarTilt("x".repeat(10_000));
    expect(long).toMatch(/^-?\d(\.\d)?deg$/);
    expect(Math.abs(Number.parseFloat(long))).toBeLessThanOrEqual(4);
  });
});
```

- [ ] **Step 3: Rodar e ver falhar** — Run: `bunx vitest run src/lib/avatarTilt.test.ts` · Expected: FAIL com "Failed to resolve import "./avatarTilt"".

- [ ] **Step 4: Criar `src/lib/avatarTilt.ts`** (o corpo é o de `historyPresentation.ts:85-93`, sem mudança)

```ts
/** Inclinação estável por linha (−4° a 4°), derivada da chave: nunca `Math.random()`. */
export function avatarTilt(key: string): string {
  let hash = 0;
  for (let index = 0; index < key.length; index++) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  const tenths = (hash >>> 0) % 81;
  return `${(tenths - 40) / 10}deg`;
}
```

- [ ] **Step 5: Rodar o teste novo** — Run: `bunx vitest run src/lib/avatarTilt.test.ts` · Expected: PASS (3 casos).

- [ ] **Step 6: Tirar a função de `historyPresentation.ts`**

Em `src/features/handovers/historyPresentation.ts`, com Edit:

1. `old_string`:
```ts

/** Inclinação estável por linha (−4° a 4°), derivada da chave: nunca `Math.random()`. */
export function avatarTilt(key: string): string {
  let hash = 0;
  for (let index = 0; index < key.length; index++) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }
  const tenths = (hash >>> 0) % 81;
  return `${(tenths - 40) / 10}deg`;
}
```
`new_string`: (vazio; o arquivo termina em `activeFilterCount`).

2. O comentário de cabeçalho: `old_string`
```ts
// Apresentação pura do histórico (spec §5.2): agrupamento por dia, janela de páginas,
// contagem de filtros ativos e inclinação estável do avatar. Sem I/O e sem relógio escondido:
```
`new_string`
```ts
// Apresentação pura do histórico (spec §5.2): agrupamento por dia, janela de páginas e
// contagem de filtros ativos. Sem I/O e sem relógio escondido:
```

- [ ] **Step 7: Tirar o `describe("avatarTilt")` do teste de `historyPresentation`**

Em `src/features/handovers/historyPresentation.test.ts`:

1. `old_string`:
```ts
import {
  activeFilterCount,
  avatarTilt,
  groupHistoryByDay,
} from "./historyPresentation";
```
`new_string`:
```ts
import { activeFilterCount, groupHistoryByDay } from "./historyPresentation";
```

2. `old_string` (do fim do arquivo):
```ts

describe("avatarTilt", () => {
  it("é estável para a mesma chave e muda entre chaves diferentes", () => {
    expect(avatarTilt("sector:shift:2026-11-20")).toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
    expect(avatarTilt("outra:chave:2026-11-20")).not.toBe(
      avatarTilt("sector:shift:2026-11-20"),
    );
  });

  it("fica entre -4 e 4 graus, com uma casa decimal", () => {
    for (let i = 0; i < 200; i++) {
      const value = Number.parseFloat(avatarTilt(`linha-${i}`));
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(-4);
      expect(value).toBeLessThanOrEqual(4);
      expect(avatarTilt(`linha-${i}`)).toMatch(/^-?\d(\.\d)?deg$/);
    }
  });
});
```
`new_string`: (vazio). Conferir com `tail -5 src/features/handovers/historyPresentation.test.ts` que o arquivo termina com o `});` do `describe("activeFilterCount")` e uma quebra de linha.

- [ ] **Step 8: Trocar o import nos quatro componentes** (cada um com Edit; o Biome ordena `@/lib/avatarTilt` antes de `@/lib/avatarUrl`)

`src/components/passagens/HistoryRowItem.tsx`:
- `old_string`: `import { avatarTilt } from "@/features/handovers/historyPresentation";\n` → `new_string`: vazio.
- `old_string`: `import { avatarUrl } from "@/lib/avatarUrl";` → `new_string`: `import { avatarTilt } from "@/lib/avatarTilt";\nimport { avatarUrl } from "@/lib/avatarUrl";`

`src/components/solicitacoes/RequestCard.tsx`:
- `old_string`: `import { avatarTilt } from "@/features/handovers/historyPresentation";\n` → vazio.
- `old_string`: `import { avatarUrl } from "@/lib/avatarUrl";` → `import { avatarTilt } from "@/lib/avatarTilt";\nimport { avatarUrl } from "@/lib/avatarUrl";`

`src/components/solicitacoes/RequestListRow.tsx`: as mesmas duas trocas.

`src/components/solicitacoes/RequestTable.tsx`: as mesmas duas trocas.

Conferir: `grep -rn "avatarTilt" src --include=*.tsx --include=*.ts | grep import` mostra 6 imports, todos de `@/lib/avatarTilt` (4 componentes + 2 testes + o teste novo é relativo `./avatarTilt`).

- [ ] **Step 9: Trocar o import nos dois testes que o usam**

`src/components/passagens/HistoryRowItem.test.tsx`: `old_string`:
```ts
import type { HistoryRow } from "@/features/handovers/history";
import { avatarTilt } from "@/features/handovers/historyPresentation";
```
`new_string`:
```ts
import type { HistoryRow } from "@/features/handovers/history";
import { avatarTilt } from "@/lib/avatarTilt";
```

`src/components/solicitacoes/RequestCard.test.tsx`: `old_string`: `import { avatarTilt } from "@/features/handovers/historyPresentation";` → `new_string`: `import { avatarTilt } from "@/lib/avatarTilt";`. Se o Biome pedir outra ordem em relação aos imports vizinhos (`@/features/...` abaixo do `@/components/...`), rode `bun run format`.

- [ ] **Step 10: Verde depois + varredura** — Run:

```bash
grep -rn "historyPresentation" src --include=*.ts --include=*.tsx | grep -i tilt
bunx vitest run src/lib/avatarTilt.test.ts src/features/handovers/historyPresentation.test.ts src/components/passagens/HistoryRowItem.test.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestListRow.test.tsx src/components/solicitacoes/RequestTable.test.tsx
bun run check-types && bun run lint
```

Expected: o `grep` não imprime nada; os testes PASS (as mesmas contagens de antes, menos 2 casos em `historyPresentation.test.ts` e mais 3 em `avatarTilt.test.ts`); tipos e lint verdes.

- [ ] **Step 11: Registro (`ui-registry.md`, no mesmo commit)** — Run (uma frase por entrada; o valor visual não muda):

```bash
for c in HistoryRowItem RequestCard RequestListRow RequestTable; do
  node scripts/visual/registry.mjs "$c" historico "2026-12-02 — Solicitação completa refeita (Task 2): \`avatarTilt\` agora vem de \`src/lib/avatarTilt.ts\` (movida sem mudar o corpo); só o import mudou."
done
```

- [ ] **Step 12: Commit** — gravar com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-2.txt`:

```text
refactor: move avatarTilt para src/lib/avatarTilt.ts

A inclinação estável do avatar sai de features/handovers/historyPresentation
para src/lib (a Solicitação completa é a quinta tela que a usa). O corpo da
função não muda; os quatro componentes e os dois testes só trocam o import, e
o teste da função vai junto, com um caso de limite a mais (chave vazia e
chave longa).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/lib/avatarTilt.ts src/lib/avatarTilt.test.ts src/features/handovers/historyPresentation.ts src/features/handovers/historyPresentation.test.ts src/components/passagens/HistoryRowItem.tsx src/components/passagens/HistoryRowItem.test.tsx src/components/solicitacoes/RequestCard.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestListRow.tsx src/components/solicitacoes/RequestTable.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-2.txt`

---

### Task 3: Tokens de sombra, `Card variant="panel"`, `Badge size="2xl"` e `UserAvatar` 30

**Spec:** §4.1, §4.2, SF-E5, SF-E6, SF-E9, SF-E18 · **Redator:** R2 · **Depende de:** nenhuma

**Files:**
- Modify: `src/app/globals.css` (`@theme`: `--shadow-dialog` e `--shadow-preview`)
- Modify: `src/components/ui/card.tsx` (variante `panel`)
- Modify: `src/components/ui/badge.tsx` (`size="2xl"`)
- Modify: `src/components/app-shell/UserAvatar.tsx` (tamanho 30)
- Modify: `.context/ui-registry.md` (`Card`, `Badge`, `UserAvatar`: `Histórico` datado e a lista de tamanhos do `UserAvatar`)
- Test: `src/app/themeContrast.test.ts`, `src/app/themeTokens.test.ts`, `src/components/ui/card.test.tsx`, `src/components/ui/badge.test.tsx`, `src/components/app-shell/UserAvatar.test.tsx`

**Interfaces:**
- Consumes: nada (a tarefa não depende de outra).
- Produces:
  - classes `shadow-dialog` e `shadow-preview` (tokens `--shadow-dialog: 0 30px 80px rgba(0, 0, 0, 0.45)` e `--shadow-preview: 0 30px 80px rgba(0, 0, 0, 0.4)` no `@theme`);
  - `Card`: `variant?: "default" | "feature" | "panel"` (`data-variant="panel"`: raio 30, padding 26 e 20 abaixo de 860, gap 14, fundo `--card`, sem anel, borda nem sombra);
  - `Badge`: `size` ganha `"2xl"` (`h-[30px]`, `pl-[10px] pr-[13px]`, `gap-[7px]`, Geist 600 13,5, ícone 15, `border-0`, `leading-[normal]` depois do `text-*`);
  - `UserAvatarSize`: `26 | 30 | 34 | 36 | 40 | 44 | 52 | 64 | 84` (30: moldura 30, `p-[2px]`, raio 10, imagem de 26 com raio 8).

Valores finos: `medidas.md` §1 (selo: altura 30, ícone 15 em x+10, texto em x+32 = gap 7, padding direito 13, Geist 600 13,5), §4 (cartão: raio 30, padding 26 e 20 no celular, gap 14) e as cópias do preview (`.git/sdd/visual-solicitacoes/proto/varias-admin-escuro.html`: avatar do "Criada por" `30px` com `padding:2px` e `border-radius:10px`). Nenhuma das três peças muda o padrão de quem já usa: tamanho e variante novos são opt-in (Global Constraints).

- [ ] **Step 1: Escrever os testes dos tokens (falham: os tokens não existem)**

Em `src/app/themeContrast.test.ts`, no `describe("estrutura do globals.css", ...)`, antes do teste `--shadow-card (os cartões do Quadro): ...`, use a ferramenta Edit:

old_string:
```ts
  it("--shadow-card (os cartões do Quadro): sombra sutil no claro, nenhuma no escuro, pela ponte do @theme inline", () => {
```

new_string:
```ts
  it("o @theme tem --shadow-dialog e --shadow-preview (SF-E18): os valores do protótipo, literais só aqui", () => {
    const theme = blockOf(css, "@theme");
    expect(theme).toMatch(
      /--shadow-dialog:\s*0 30px 80px rgba\(0, 0, 0, 0?\.45\)\s*;/,
    );
    expect(theme).toMatch(
      /--shadow-preview:\s*0 30px 80px rgba\(0, 0, 0, 0?\.4\)\s*;/,
    );
    // O véu continua o `--color-scrim` de .45 (SC-D9) e a sombra da folha de filtros não mudou.
    expect(theme).toMatch(/--color-scrim:\s*rgba\(0, 0, 0, 0?\.45\)\s*;/);
    expect(theme).toMatch(
      /--shadow-sheet:\s*0 -20px 60px rgba\(0, 0, 0, 0?\.35\)\s*;/,
    );
  });

  it("--shadow-dialog e --shadow-preview são as mesmas nos dois temas: o .dark não as redefine", () => {
    expect(blockOf(css, ".dark")).not.toMatch(/--shadow-(?:dialog|preview):/);
    expect(blockOf(css, "@theme inline")).not.toMatch(
      /--shadow-(?:dialog|preview):/,
    );
  });

  it("--shadow-card (os cartões do Quadro): sombra sutil no claro, nenhuma no escuro, pela ponte do @theme inline", () => {
```

Em `src/app/themeTokens.test.ts`, no `describe("regra (a): ...")`, antes do teste `aceita os tokens do Quadro de Solicitações`, use Edit:

old_string:
```ts
  it("aceita os tokens do Quadro de Solicitações: a coluna e a sombra do cartão", () => {
```

new_string:
```ts
  it("aceita as sombras do Dialog e do preview (SF-E18) e recusa o nome do protótipo, que não existe no app", () => {
    expect(
      deadColorClasses(
        `<i className="shadow-dialog shadow-preview" />`,
        generatesCss,
      ),
    ).toEqual([]);
    expect(
      deadColorClasses(
        `<i className="shadow-dlgSh shadow-previewSh" />`,
        generatesCss,
      ),
    ).toEqual(["shadow-dlgSh", "shadow-previewSh"]);
  });

  it("aceita os tokens do Quadro de Solicitações: a coluna e a sombra do cartão", () => {
```

- [ ] **Step 2: Escrever o teste do `Card variant="panel"`**

Em `src/components/ui/card.test.tsx`, use Edit para incluir a variante no laço dos subcomponentes:

old_string:
```tsx
    for (const variant of ["default", "feature"] as const) {
```
new_string:
```tsx
    for (const variant of ["default", "feature", "panel"] as const) {
```

e Edit para acrescentar o `describe` novo antes do `describe("Card — subcomponentes", ...)`:

old_string:
```tsx
describe("Card — subcomponentes", () => {
```

new_string:
```tsx
describe("Card — variante panel (a Solicitação completa, handoff #5)", () => {
  it("tem raio 30px, padding 26px (20px abaixo de 860px), gap 14px e fundo card", () => {
    render(<Card variant="panel">Conteúdo</Card>);
    const el = card();
    expect(el).toHaveAttribute("data-variant", "panel");
    expect(el).toHaveClass(
      "rounded-[30px]",
      "gap-3.5",
      "p-(--card-spacing)",
      "[--card-spacing:--spacing(6.5)]",
      "max-md:[--card-spacing:--spacing(5)]",
      "bg-card",
      "flex-col",
    );
  });

  it("não tem anel, borda nem sombra: separa-se da página só pela cor", () => {
    render(<Card variant="panel">Conteúdo</Card>);
    const { className } = card();
    expect(className).not.toMatch(/\bring(?:-\d|\b)/);
    expect(className).not.toMatch(/\bshadow/);
    expect(className).not.toMatch(/\bborder/);
  });

  it("não carrega nada do default nem do feature (a pele da página não vaza)", () => {
    render(<Card variant="panel">Conteúdo</Card>);
    expect(card()).not.toHaveClass(
      "rounded-xl",
      "rounded-[32px]",
      "gap-0",
      "gap-(--card-spacing)",
      "py-(--card-spacing)",
      "[--card-spacing:--spacing(4)]",
      "[--card-spacing:--spacing(8)]",
      "max-md:[--card-spacing:--spacing(5.5)]",
    );
  });

  it("o padding do celular troca só o --card-spacing: um dono por propriedade", () => {
    render(<Card variant="panel">Conteúdo</Card>);
    const names = card().className.split(/\s+/);
    expect(names.filter((name) => /^p[xytblr]?-/.test(name))).toEqual([
      "p-(--card-spacing)",
    ]);
  });

  it("className de quem usa vence o fundo e o gap (o cartão de estado, a lateral)", () => {
    render(
      <Card variant="panel" className="bg-accent gap-0">
        Conteúdo
      </Card>,
    );
    expect(card()).toHaveClass("bg-accent", "gap-0");
    expect(card()).not.toHaveClass("bg-card", "gap-3.5");
  });

  it("o variant default e o feature seguem iguais ao lado do panel", () => {
    const { unmount } = render(<Card>Padrão</Card>);
    expect(card()).toHaveAttribute("data-variant", "default");
    expect(card()).toHaveClass("rounded-xl", "ring-1");
    unmount();
    render(<Card variant="feature">Grande</Card>);
    expect(card()).toHaveAttribute("data-variant", "feature");
    expect(card()).toHaveClass("rounded-[32px]", "gap-0");
  });

  it("não declara hex cru nem cor crua do Tailwind", () => {
    render(<Card variant="panel">Conteúdo</Card>);
    expect(card().className).not.toMatch(
      /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
    );
  });
});

describe("Card — subcomponentes", () => {
```

- [ ] **Step 3: Escrever os testes do `Badge size="2xl"`**

Em `src/components/ui/badge.test.tsx`, quatro Edits.

(a) O teste do tamanho novo, antes da tabela da escala. old_string:
```tsx
  it.each([
    ["default", "h-5"],
```
new_string:
```tsx
  it("size=2xl tem 30px, padding 10px e 13px, 13,5px/600, gap de 7px e ícone de 15px (o selo de status da página)", () => {
    render(<Badge size="2xl">Em separação</Badge>);
    const el = badge("Em separação");
    expect(el).toHaveClass(
      "h-[30px]",
      "gap-[7px]",
      "pl-[10px]",
      "pr-[13px]",
      "text-[13.5px]",
      "font-semibold",
      "border-0",
      "leading-[normal]",
      "[&>svg]:size-[15px]!",
    );
    for (const name of [
      "h-5",
      "h-6",
      "h-7",
      "h-[26px]",
      "px-2",
      "px-2.5",
      "px-3",
      "text-xs",
      "text-[13px]",
      "gap-1",
      "gap-1.5",
    ]) {
      expect(el, name).not.toHaveClass(name);
    }
  });

  it("size=2xl tem o padding assimétrico em pl e pr: nenhum px-* na string crua (sem twMerge)", () => {
    const names = badgeVariants({ size: "2xl" }).split(/\s+/);
    expect(names.filter((name) => /^px-/.test(name))).toEqual([]);
    expect(names.filter((name) => /^p[lr]-/.test(name))).toEqual([
      "pl-[10px]",
      "pr-[13px]",
    ]);
  });

  it("className de quem usa troca a altura do 2xl sem somar duas", () => {
    render(
      <Badge size="2xl" className="h-8">
        Parada há 4 dias
      </Badge>,
    );
    const el = badge("Parada há 4 dias");
    expect(el).toHaveClass("h-8");
    expect(el).not.toHaveClass("h-[30px]");
  });

  it("o xl continua o selo 'Corrigida' de 28px: o 2xl não mexe nele", () => {
    render(<Badge size="xl">Corrigida</Badge>);
    expect(badge("Corrigida")).toHaveClass("h-7", "px-3", "text-[13px]");
    expect(badge("Corrigida")).not.toHaveClass("h-[30px]", "pl-[10px]");
  });

  it.each([
    ["default", "h-5"],
```

(b) A escala. old_string:
```tsx
    ["xl", "h-7"],
  ] as const)("a escala 20 · 22 · 24 · 26 · 28: size=%s tem uma altura só (%s), mesmo sem twMerge", (size, height) => {
```
new_string:
```tsx
    ["xl", "h-7"],
    ["2xl", "h-[30px]"],
  ] as const)("a escala 20 · 22 · 24 · 26 · 28 · 30: size=%s tem uma altura só (%s), mesmo sem twMerge", (size, height) => {
```

(c) O que saiu da base. old_string:
```tsx
    for (const size of ["sm", "xl"] as const) {
```
new_string:
```tsx
    for (const size of ["sm", "xl", "2xl"] as const) {
```

(d) A ordem do `leading`. old_string:
```tsx
    const order = (size: "sm" | "xl", text: string) => {
```
new_string:
```tsx
    const order = (size: "sm" | "xl" | "2xl", text: string) => {
```
e old_string:
```tsx
    expect(order("xl", "text-[13px]")).toBe(true);
```
new_string:
```tsx
    expect(order("xl", "text-[13px]")).toBe(true);
    expect(order("2xl", "text-[13.5px]")).toBe(true);
```

- [ ] **Step 4: Escrever os testes do `UserAvatar` 30**

Em `src/components/app-shell/UserAvatar.test.tsx`, dois Edits.

(a) A tabela de tamanhos. old_string:
```tsx
    [34, "size-[34px]", "p-[2.5px]", "rounded-[11px]", "rounded-[9px]", 29],
```
new_string:
```tsx
    [30, "size-[30px]", "p-[2px]", "rounded-[10px]", "rounded-[8px]", 26],
    [34, "size-[34px]", "p-[2.5px]", "rounded-[11px]", "rounded-[9px]", 29],
```

(b) O bloco do 30, antes do `describe("UserAvatar — imagem decorativa", ...)`. old_string:
```tsx
describe("UserAvatar — imagem decorativa", () => {
```
new_string:
```tsx
describe("UserAvatar — 30px (o 'Criada por' do preview, handoff #4 §8)", () => {
  it("a moldura de 30 tem 2px de padding e a imagem 26px: 30 = 2 + 26 + 2, com raios 10 e 8", () => {
    const { container } = render(<UserAvatar src={SRC} size={30} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass(
      "size-[30px]",
      "p-[2px]",
      "rounded-[10px]",
      "bg-frame",
      "flex-none",
    );
    expect(img).toHaveClass("rounded-[8px]", "size-full");
    expect(Number(img.getAttribute("width")) + 2 * 2).toBe(30);
    expect(img).toHaveAttribute("height", "26");
  });

  it.each([
    [-4, "rotate(-4deg)"],
    [3, "rotate(3deg)"],
    [4, "rotate(4deg)"],
  ])("a inclinação estável de %s° (o avatarTilt do cartão, de -4° a 4°) gira a moldura", (tilt, transform) => {
    const { container } = render(
      <UserAvatar src={SRC} size={30} tilt={tilt} />,
    );
    expect(parts(container).frame.style.transform).toBe(transform);
  });

  it("sem inclinação (ou com 0) não escreve transform e a className de quem usa entra sem perder as classes fixas", () => {
    const { container, rerender } = render(
      <UserAvatar src={SRC} size={30} className="mt-px" />,
    );
    expect(parts(container).frame.style.transform).toBe("");
    expect(parts(container).frame).toHaveClass("mt-px", "size-[30px]");
    rerender(<UserAvatar src={SRC} size={30} tilt={0} />);
    expect(parts(container).frame.style.transform).toBe("");
  });

  it("os vizinhos 26 e 34 não mudam: cada tamanho tem uma moldura só", () => {
    const { container, rerender } = render(<UserAvatar src={SRC} size={26} />);
    expect(parts(container).frame).toHaveClass("size-[26px]");
    expect(parts(container).frame).not.toHaveClass("size-[30px]");
    rerender(<UserAvatar src={SRC} size={34} />);
    expect(parts(container).frame).toHaveClass("size-[34px]");
    expect(parts(container).frame).not.toHaveClass("size-[30px]");
  });
});

describe("UserAvatar — imagem decorativa", () => {
```

- [ ] **Step 5: Rodar e ver falhar**

Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/ui/card.test.tsx src/components/ui/badge.test.tsx src/components/app-shell/UserAvatar.test.tsx`

Expected: FAIL. `themeContrast.test.ts`: o regex de `--shadow-dialog` não casa (o `@theme` não tem o token). `themeTokens.test.ts`: `shadow-dialog` e `shadow-preview` voltam em `deadColorClasses` (a lista não fica vazia). `card.test.tsx`: `expected element to have class "rounded-[30px]"` (o `variant="panel"` cai no default). `badge.test.tsx`: `expected element to have class "h-[30px]"` e a escala com `[]` no lugar de `["h-[30px]"]`. `UserAvatar.test.tsx`: `Cannot read properties of undefined` no tamanho 30 (a moldura não existe). Os testes que não citam o novo continuam verdes.

- [ ] **Step 6: Implementar os tokens**

Em `src/app/globals.css`, Edit:

old_string:
```css
  --shadow-toast: 0 16px 40px rgba(0, 0, 0, 0.35);
  --color-scrim: rgba(0, 0, 0, 0.45);
}
```

new_string:
```css
  --shadow-toast: 0 16px 40px rgba(0, 0, 0, 0.35);
  /* Solicitação completa (F): o painel do Dialog global e o do preview em painel. O véu continua o --color-scrim. */
  --shadow-dialog: 0 30px 80px rgba(0, 0, 0, 0.45);
  --shadow-preview: 0 30px 80px rgba(0, 0, 0, 0.4);
  --color-scrim: rgba(0, 0, 0, 0.45);
}
```

- [ ] **Step 7: Implementar `Card variant="panel"`**

Em `src/components/ui/card.tsx`, três Edits.

(a) A constante nova, depois da `CARD_FEATURE`. old_string:
```tsx
const CARD_FEATURE =
  "gap-0 rounded-[32px] p-(--card-spacing) [--card-spacing:--spacing(8)] max-md:[--card-spacing:--spacing(5.5)]";
```
new_string:
```tsx
const CARD_FEATURE =
  "gap-0 rounded-[32px] p-(--card-spacing) [--card-spacing:--spacing(8)] max-md:[--card-spacing:--spacing(5.5)]";

// Cartões da Solicitação completa (handoff #5): raio 30px, padding 26px (20px abaixo de 860px), gap 14px,
// sem anel, borda nem sombra (separam-se da página pela cor). O padding mora todo no `--card-spacing`
// (um dono por propriedade): quem usa só empilha os filhos, sem CardHeader/CardContent.
const CARD_PANEL =
  "gap-3.5 rounded-[30px] p-(--card-spacing) [--card-spacing:--spacing(6.5)] max-md:[--card-spacing:--spacing(5)]";
```

(b) O tipo e a escolha. old_string:
```tsx
  size?: "default" | "sm";
  variant?: "default" | "feature";
}) {
  return (
    <div
      data-slot="card"
      data-size={size}
      data-variant={variant}
      className={cn(
        CARD_SHARED,
        variant === "feature" ? CARD_FEATURE : CARD_DEFAULT,
        className,
      )}
```
new_string:
```tsx
  size?: "default" | "sm";
  variant?: "default" | "feature" | "panel";
}) {
  return (
    <div
      data-slot="card"
      data-size={size}
      data-variant={variant}
      className={cn(CARD_SHARED, CARD_BY_VARIANT[variant], className)}
```

(c) O mapa de classes inteiras (classe montada por template não é lida), logo antes da função `Card`. old_string:
```tsx
function Card({
  className,
```
new_string:
```tsx
const CARD_BY_VARIANT = {
  default: CARD_DEFAULT,
  feature: CARD_FEATURE,
  panel: CARD_PANEL,
} as const;

function Card({
  className,
```

- [ ] **Step 8: Implementar `Badge size="2xl"`**

Em `src/components/ui/badge.tsx`, Edit:

old_string:
```tsx
        xl: "h-7 gap-1.5 border-0 px-3 text-[13px] leading-[normal] font-semibold [&>svg]:size-[14px]!",
      },
```
new_string:
```tsx
        xl: "h-7 gap-1.5 border-0 px-3 text-[13px] leading-[normal] font-semibold [&>svg]:size-[14px]!",
        // Selo de status da página da Solicitação (handoff #5): 30px, padding 10px à esquerda e 13px à direita
        // (o ícone aproxima o lado esquerdo), gap 7, Geist 13,5/600 e ícone de 15px; sem a borda da base e com
        // o `leading-[normal]` depois do `text-*`. O padding vai em `pl`/`pr` (nenhum `px-*` na string).
        "2xl":
          "h-[30px] gap-[7px] border-0 pr-[13px] pl-[10px] text-[13.5px] leading-[normal] font-semibold [&>svg]:size-[15px]!",
      },
```

- [ ] **Step 9: Implementar `UserAvatar` 30**

Em `src/components/app-shell/UserAvatar.tsx`, dois Edits.

(a) old_string:
```tsx
export type UserAvatarSize = 26 | 34 | 36 | 40 | 44 | 52 | 64 | 84;
```
new_string:
```tsx
export type UserAvatarSize = 26 | 30 | 34 | 36 | 40 | 44 | 52 | 64 | 84;
```

(b) A entrada do 30, entre a do 26 e a do 34. old_string:
```tsx
    inner: 22,
  },
  34: {
```
new_string:
```tsx
    inner: 22,
  },
  // "Criada por" do preview em painel (handoff #4 §8): moldura 30 com 2px de padding e raios 10/8 (valor do
  // protótipo renderizado; a imagem tem 26px de lado).
  30: {
    frame: "size-[30px] p-[2px] rounded-[10px]",
    image: "rounded-[8px]",
    inner: 26,
  },
  34: {
```

- [ ] **Step 10: Rodar e ver passar**

Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/app/rawColors.test.ts src/components/ui/card.test.tsx src/components/ui/badge.test.tsx src/components/app-shell/UserAvatar.test.tsx`
Expected: PASS em todos (o `themeTokens.test.ts` compila o Tailwind e demora alguns segundos).

Quem usa as peças e pode ser afetado (tudo é opt-in: o padrão não mudou). Confirme que os testes vizinhos continuam verdes:
Run: `grep -rl "components/ui/card\|components/ui/badge\|UserAvatar" src test e2e --include=*.test.tsx --include=*.test.ts`, depois `bunx vitest run` nos arquivos listados que estão em `src/components/ui/` e `src/components/app-shell/` (`AvatarStack.test.tsx`, `EmptyCard.test.tsx`, `InviteTeamCard.test.tsx`, `AdminOverview.test.tsx`).
Expected: PASS, sem mudar asserção.

Testes existentes que mudam nesta tarefa (todos acrescentam, nenhuma asserção antiga muda): `card.test.tsx` (o laço dos subcomponentes passa a incluir `panel`), `badge.test.tsx` (a escala, o laço do que saiu da base e a ordem do `leading` incluem o `2xl`; a escala renomeada para "20 · 22 · 24 · 26 · 28 · 30"), `UserAvatar.test.tsx` (uma linha na tabela de tamanhos).

- [ ] **Step 11: Registrar no `ui-registry.md` (mesmo commit)**

Use a ferramenta Edit (não o `registry.mjs` com a frase na linha de comando: o texto leva acento e o argumento quebra nesta máquina). Antes de cada Edit, confira que a âncora é única: `grep -c "<âncora>" .context/ui-registry.md` devolve `1`.

`Card`, Histórico. old_string:
```
(era `bg-muted/50`: o rodapé não se separava do corpo).
```
new_string:
```
(era `bg-muted/50`: o rodapé não se separava do corpo). 2026-12-02 — Solicitação completa refeita (Task 3, SF-E5): variante `panel` (`data-variant="panel"`: raio 30px, padding 26px e 20px abaixo de 860px pelo `--card-spacing`, gap 14px, fundo `card`, sem anel, borda nem sombra), para os cartões da página `/solicitacoes/[id]`; `default` e `feature` não mudam.
```

`Card`, Como funciona. old_string:
```
aceita `variant="default" | "feature"` (escreve
```
new_string:
```
aceita `variant="default" | "feature" | "panel"` (escreve
```

`Badge`, Histórico. old_string:
```
o par é medido nos pastéis pelo `themeContrast.test.ts`.
```
new_string:
```
o par é medido nos pastéis pelo `themeContrast.test.ts`. 2026-12-02 — Solicitação completa refeita (Task 3, SF-E6): `size="2xl"` (30px, `pl-[10px] pr-[13px]`, `gap-[7px]`, Geist 13,5/600, ícone de 15px, `border-0`, `leading-[normal]` depois do `text-*`) para o selo de status da página; a escala fica default 20 · sm 22 · md 24 · lg 26 · xl 28 · 2xl 30.
```

`UserAvatar`, Histórico. old_string:
```
valores do protótipo renderizado (README: padding 2, raio 9). Os outros tamanhos não mudam.
```
new_string:
```
valores do protótipo renderizado (README: padding 2, raio 9). Os outros tamanhos não mudam. 2026-12-02 — Solicitação completa refeita (Task 3, SF-E9): tamanho 30 (moldura `rounded-[10px]` com `p-[2px]`, imagem `rounded-[8px]` de 26px de lado) para o "Criada por" do preview; valores do protótipo renderizado.
```

`UserAvatar`, Como funciona (a lista de tamanhos), dois Edits. old_string:
```
size: 26 | 34 | 36 | 40 | 44 | 52 | 64 | 84
```
new_string:
```
size: 26 | 30 | 34 | 36 | 40 | 44 | 52 | 64 | 84
```
e old_string:
```
(26 → 2px e 9px; 34 → 2,5px e 11px;
```
new_string:
```
(26 → 2px e 9px; 30 → 2px e 10px; 34 → 2,5px e 11px;
```

- [ ] **Step 12: Tipos, lint e formatação**

Run: `bunx biome check --write src/app/globals.css src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/ui/card.tsx src/components/ui/card.test.tsx src/components/ui/badge.tsx src/components/ui/badge.test.tsx src/components/app-shell/UserAvatar.tsx src/components/app-shell/UserAvatar.test.tsx`
Run: `bun run check-types` · Expected: sem erro.
Run: `bun run lint` · Expected: sem erro.
Run: `bunx vitest run src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/ui/card.test.tsx src/components/ui/badge.test.tsx src/components/app-shell/UserAvatar.test.tsx` outra vez · Expected: PASS (a formatação não muda comportamento).

Peça verificada no pixel mexida: `Card`, `Badge` e `UserAvatar` (só tamanho e variante novos, opt-in). Registrar no relatório: os pares das telas donas (Passagens, Passagem de turno, Início, Solicitações) rodam de novo no passe de pixel do controlador.

- [ ] **Step 13: Commit**

Grave a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-3.txt`:

```
feat(ui): sombras do Dialog e do preview, Card panel, Badge 2xl e UserAvatar 30

Fundação da Solicitação completa (spec §4.1 e §4.2): os tokens
--shadow-dialog e --shadow-preview no @theme, a variante panel do Card
(raio 30, padding 26 e 20 no celular, gap 14), o tamanho 2xl do Badge
(30px, o selo de status da página) e o tamanho 30 do UserAvatar (o
"Criada por" do preview). Tudo é opt-in: o padrão de quem já usa não
muda. Testes de classe e de token; ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/app/globals.css src/app/themeContrast.test.ts src/app/themeTokens.test.ts src/components/ui/card.tsx src/components/ui/card.test.tsx src/components/ui/badge.tsx src/components/ui/badge.test.tsx src/components/app-shell/UserAvatar.tsx src/components/app-shell/UserAvatar.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-3.txt`
Expected: o `pre-commit` (`check-names`) e o `commit-msg` passam; um achado deles é texto a trocar, nunca hook a contornar.

---

### Task 4: `Button`: `danger-solid`, `accent`, `pill-sm` e `pill-dialog`

**Spec:** §4.2, SF-E7 · **Redator:** R2 · **Depende de:** nenhuma

**Files:**
- Modify: `src/components/ui/button.tsx` (duas variantes e dois tamanhos)
- Modify: `.context/ui-registry.md` (`Button`: `Histórico` datado)
- Test: `src/components/ui/button.variants.test.ts`, `src/components/ui/button.test.ts`, `src/components/ui/button.test.tsx`, `src/app/themeContrast.test.ts`

**Interfaces:**
- Consumes: nada (a tarefa não depende de outra). O `--danger-foreground`, o `--card`, o `--accent` e o `--foreground` já existem nos dois temas.
- Produces (as classes são o contrato; as tarefas 6, 7, 10, 12, 13, 15 e 17 as usam):
  - `variant: … | "danger-solid"`: `border-transparent bg-danger-foreground text-card hover:brightness-[1.08] disabled:opacity-45`;
  - `variant: … | "accent"`: `border-transparent bg-accent text-foreground hover:brightness-[1.08]`;
  - `size: … | "pill-sm"`: `h-11 gap-2 border-0 px-[18px] font-heading text-sm font-bold` (44px, Satoshi 700 14, ícone de 16px que é o padrão da base, `rounded-full` da base);
  - `size: … | "pill-dialog"`: `h-12 gap-2 border-0 px-5 font-heading text-[15px] font-bold` (48px, Satoshi 700 15).
  Os de hoje (`pill` 48 com 16, `pill-md` 52, `pill-lg` 56, `icon-pill`, `danger-soft`, `surface`) não mudam.

Valores finos: `medidas.md` §1 ("Ver todas as solicitações": 44, padding `0 18 0 12`, Satoshi 700 14, `ArrowLeft` 16, gap 8; o `0 18 0 12` do ícone é `pl-3` por `className` do consumidor) e §10 (botões do diálogo: 48, padding `0 20`, Satoshi 700 15, gap 8 entre eles; "Voltar" em `surface2` = `accent`; destrutivo em `dangInk` sobre `surface` = `--danger-foreground` sobre `--card`, 7,00 e 6,91). O contraste e o hover (`brightness(1.08)`, que multiplica os canais sRGB do botão inteiro) vêm de `contraste.md` §2.1: `danger-solid` 7,00 / 6,91 em repouso e 7,30 / 6,14 no hover; `accent` 11,01 / 13,95 e 11,87 / 16,07 (escuro / claro). O desabilitado a .45 (1,5 a 2,0) é isento (WCAG 1.4.3 e 1.4.11, componente inativo): o atributo `disabled` fica e o texto de ajuda do formulário diz o motivo.

- [ ] **Step 1: Escrever os testes das variantes e dos tamanhos (classes)**

Em `src/components/ui/button.variants.test.ts`, quatro Edits.

(a) As listas. old_string:
```ts
  "danger-soft",
] as const;
```
new_string:
```ts
  "danger-soft",
  "danger-solid",
  "accent",
] as const;
```
old_string:
```ts
  "pill-lg",
  "icon-pill",
] as const;
```
new_string:
```ts
  "pill-lg",
  "pill-sm",
  "pill-dialog",
  "icon-pill",
] as const;
```

(b) O teste "cada size declara o seu tamanho de texto" passa a reconhecer o `text-[15px]` do `pill-dialog`. old_string:
```ts
        /^text-(?:xs|sm|base|lg|\[0\.8rem\])$/.test(name),
```
new_string:
```ts
        /^text-(?:xs|sm|base|lg|\[0\.8rem\]|\[15px\])$/.test(name),
```

(c) Os blocos novos, antes do `describe("buttonVariants — outline legível nos dois temas", ...)`. old_string:
```ts
describe("buttonVariants — outline legível nos dois temas", () => {
```
new_string:
```ts
describe("buttonVariants — pill-sm e pill-dialog (handoff #5, SF-E7)", () => {
  it("pill-sm: 44px, Satoshi 14px/700, px 18px, gap 8px, sem a borda da base", () => {
    expect(classesOf({ size: "pill-sm" })).toEqual(
      expect.arrayContaining([
        "h-11",
        "gap-2",
        "border-0",
        "px-[18px]",
        "font-heading",
        "text-sm",
        "font-bold",
        "rounded-full",
      ]),
    );
  });

  it("pill-dialog: 48px, Satoshi 15px/700, px 20px, gap 8px, sem a borda da base", () => {
    expect(classesOf({ size: "pill-dialog" })).toEqual(
      expect.arrayContaining([
        "h-12",
        "gap-2",
        "border-0",
        "px-5",
        "font-heading",
        "text-[15px]",
        "font-bold",
        "rounded-full",
      ]),
    );
  });

  it.each([
    "pill-sm",
    "pill-dialog",
  ] as const)("size=%s tem uma altura, um padding horizontal e nenhum max-md: de altura (já é alvo de toque)", (size) => {
    const names = classesOf({ size });
    expect(names.filter((name) => /^(?:max-md:)?h-/.test(name))).toHaveLength(
      1,
    );
    expect(names.filter((name) => /^px-/.test(name))).toHaveLength(1);
  });

  it("o padding do pill-sm troca pelo cn (o 'Ver todas' tem 12px do lado do ícone), sem dois paddings", () => {
    const names = cn(
      buttonVariants({ variant: "surface", size: "pill-sm" }),
      "pl-3",
    ).split(/\s+/);
    expect(names).toContain("pl-3");
    expect(names).toContain("px-[18px]");
    expect(names.indexOf("pl-3")).toBeGreaterThan(names.indexOf("px-[18px]"));
  });

  it("o padding do pill-dialog troca pelo cn sem dois paddings", () => {
    const names = cn(
      buttonVariants({ variant: "accent", size: "pill-dialog" }),
      "px-4",
    ).split(/\s+/);
    expect(names).toContain("px-4");
    expect(names).not.toContain("px-5");
  });
});

describe("buttonVariants — danger-solid e accent (handoff #5, SF-E7)", () => {
  it("danger-solid: fundo danger-foreground, texto card, hover em filtro e desabilitado a .45", () => {
    expect(classesOf({ variant: "danger-solid" })).toEqual(
      expect.arrayContaining([
        "border-transparent",
        "bg-danger-foreground",
        "text-card",
        "hover:brightness-[1.08]",
        "disabled:opacity-45",
      ]),
    );
  });

  it("accent: fundo accent, texto foreground e o mesmo hover em filtro", () => {
    expect(classesOf({ variant: "accent" })).toEqual(
      expect.arrayContaining([
        "border-transparent",
        "bg-accent",
        "text-foreground",
        "hover:brightness-[1.08]",
      ]),
    );
  });

  it.each([
    "danger-solid",
    "accent",
  ] as const)("variant=%s mexe no hover só pelo filtro: nenhum hover:bg-* (o guarda de contraste mede o filtro)", (variant) => {
    expect(
      classesOf({ variant }).filter((name) => /(?:^|:)hover:bg-/.test(name)),
    ).toEqual([]);
  });

  it.each([
    "danger-solid",
    "accent",
  ] as const)("variant=%s não redefine fundo nem tinta para o tema escuro (os tokens já mudam com o tema)", (variant) => {
    expect(
      classesOf({ variant }).filter((name) =>
        /^dark:(?:hover:)?(?:bg|text)-/.test(name),
      ),
    ).toEqual([]);
  });

  it("pelo cn, o danger-solid fica com o desabilitado a .45 e não soma o .50 da base", () => {
    const names = cn(buttonVariants({ variant: "danger-solid" })).split(/\s+/);
    expect(names).toContain("disabled:opacity-45");
    expect(names).not.toContain("disabled:opacity-50");
  });

  it("o accent mantém o desabilitado a .50 da base", () => {
    const names = cn(buttonVariants({ variant: "accent" })).split(/\s+/);
    expect(names).toContain("disabled:opacity-50");
    expect(names).not.toContain("disabled:opacity-45");
  });

  it("só tokens: nenhuma das duas variantes usa hex cru nem cor crua do Tailwind", () => {
    for (const variant of ["danger-solid", "accent"] as const) {
      expect(buttonVariants({ variant })).not.toMatch(
        /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
      );
    }
  });

  it("os nomes de hoje continuam: danger-soft e surface seguem como eram", () => {
    expect(classesOf({ variant: "danger-soft" })).toEqual(
      expect.arrayContaining(["bg-danger", "text-danger-foreground"]),
    );
    expect(classesOf({ variant: "surface" })).toEqual(
      expect.arrayContaining(["bg-card", "hover:bg-accent"]),
    );
  });
});

describe("buttonVariants — outline legível nos dois temas", () => {
```

Em `src/components/ui/button.test.ts` (alvos de toque, `ui-rules §1.4`), três Edits.

old_string:
```ts
  "pill",
  "icon-pill",
] as const;
```
new_string:
```ts
  "pill",
  "pill-sm",
  "pill-dialog",
  "icon-pill",
] as const;
```
old_string:
```ts
const ALWAYS_TOUCH_SIZED = ["lg", "icon-lg", "icon-pill"] as const;
```
new_string:
```ts
const ALWAYS_TOUCH_SIZED = ["lg", "icon-lg", "icon-pill", "pill-sm"] as const;
```
old_string:
```ts
const FIXED_SIZES = [...ALWAYS_TOUCH_SIZED, "pill"] as readonly string[];
```
new_string:
```ts
const FIXED_SIZES = [
  ...ALWAYS_TOUCH_SIZED,
  "pill",
  "pill-dialog",
] as readonly string[];
```
e, depois do teste `size=pill tem 48px em qualquer tela`, o teste novo. old_string:
```ts
  it("override de altura em className não remove o alvo de toque do celular", () => {
```
new_string:
```ts
  it("size=pill-sm tem 44px e size=pill-dialog 48px em qualquer tela, sem o modificador max-md", () => {
    const small = buttonVariants({ size: "pill-sm" });
    const dialog = buttonVariants({ size: "pill-dialog" });
    expect(heightUnit(small, "")).toBe(TOUCH_UNIT);
    expect(heightUnit(small, "max-md:")).toBeNull();
    expect(heightUnit(dialog, "")).toBe(PILL_HEIGHT_UNIT);
    expect(heightUnit(dialog, "max-md:")).toBeNull();
  });

  it("override de altura em className não remove o alvo de toque do celular", () => {
```

- [ ] **Step 2: Escrever os testes de comportamento do `Button`**

Em `src/components/ui/button.test.tsx`, Edit para acrescentar o `describe` antes do `describe("Button", ...)`:

old_string:
```tsx
describe("Button", () => {
```
new_string:
```tsx
describe("Button — danger-solid, accent e os tamanhos pill-sm e pill-dialog (handoff #5)", () => {
  it("danger-solid pill-dialog: botão sólido de 48px com o texto do cartão", () => {
    render(
      <Button variant="danger-solid" size="pill-dialog">
        Cancelar solicitação
      </Button>,
    );
    const button = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(button).toHaveClass(
      "bg-danger-foreground",
      "text-card",
      "hover:brightness-[1.08]",
      "h-12",
      "px-5",
      "rounded-full",
    );
    expect(button).not.toHaveClass("bg-danger", "disabled:opacity-50");
  });

  it("danger-solid desabilitado (a .45, como o 'Cancelar solicitação' sem texto) não dispara onClick", async () => {
    const onClick = vi.fn();
    render(
      <Button
        variant="danger-solid"
        size="pill-sm"
        disabled
        onClick={onClick}
      >
        Cancelar solicitação
      </Button>,
    );
    const button = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("disabled:opacity-45");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("danger-solid habilitado dispara onClick uma vez", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="danger-solid" size="pill-dialog" onClick={onClick}>
        Apagar comentário
      </Button>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Apagar comentário" }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("accent pill-dialog (o 'Voltar' dos diálogos) dispara onClick e fica acessível", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="accent" size="pill-dialog" onClick={onClick}>
        Voltar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Voltar" });
    expect(button).toHaveClass("bg-accent", "text-foreground", "h-12");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("accent desabilitado não dispara onClick e fica a .50 da base", async () => {
    const onClick = vi.fn();
    render(
      <Button variant="accent" size="pill-sm" disabled onClick={onClick}>
        Fechar
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Fechar" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("disabled:opacity-50", "h-11");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("pill-sm leva o ícone de 16px da base (o 'Ver todas as solicitações' com ArrowLeft), sem classe de tamanho própria", () => {
    render(
      <Button variant="surface" size="pill-sm" className="pl-3">
        <svg aria-hidden="true" data-testid="icone" />
        Ver todas as solicitações
      </Button>,
    );
    const button = screen.getByRole("button", {
      name: "Ver todas as solicitações",
    });
    expect(button).toHaveClass("pl-3", "px-[18px]", "gap-2", "h-11");
    expect(button.className).toContain(
      "[&_svg:not([class*='size-'])]:size-4",
    );
    expect(button.className).not.toContain("size-[18px]");
  });
});

describe("Button", () => {
```

- [ ] **Step 3: Escrever os testes do guarda de contraste (`themeContrast.test.ts`)**

Dois Edits.

(a) Os pares de superfície da F, no fim da lista `SURFACE_PAIRS`. old_string:
```ts
  ["foreground", "column"],
  ["muted-foreground", "column"],
];
```
new_string:
```ts
  ["foreground", "column"],
  ["muted-foreground", "column"],
  // A Solicitação completa (handoff #5, spec §4.1): a mensagem de erro do motivo no painel do diálogo
  // (`card`: 7,00 e 6,91) e sobre o textarea (`accent`: 5,93 e 5,60). O "Apagar" em hover
  // (`danger-foreground` sobre `danger`), o contador (`muted-foreground` sobre `card` e `accent`) e o
  // texto do bloco `--danger` com o textarea `--card` (`foreground` sobre `card`) já estão acima.
  ["danger-foreground", "card"],
  ["danger-foreground", "accent"],
];
```

(b) O bloco novo dos botões, antes do guarda das peças da D. old_string:
```ts
// ---------------------------------------------------------------- pares da D que já moram em SURFACE_PAIRS
```
new_string:
```ts
// ---------------------------------------------------------------- botões danger-solid e accent (handoff #5, SF-E7)
/**
 * `danger-solid` (fundo `--danger-foreground`, tinta `--card`) e `accent` (fundo `--accent`, tinta
 * `--foreground`), lidos das classes das variantes (nenhum token escrito à mão aqui). O hover das duas é
 * `filter: brightness(1.08)`, que multiplica os canais sRGB do elemento inteiro (fundo e tinta) e corta
 * em 255: `brighten` faz o mesmo nos dois antes de medir. O desabilitado (opacidade .45 no
 * `danger-solid`) é isento (WCAG 1.4.3 e 1.4.11: componente inativo): o atributo `disabled` fica e o
 * texto de ajuda do formulário ("Obrigatório.", o contador) diz o motivo.
 */
const DANGER_SOLID = classesOfVariant(
  buttonVariants({ variant: "danger-solid" }),
);
const ACCENT_BUTTON = classesOfVariant(buttonVariants({ variant: "accent" }));

/** O fator do `hover:brightness-[N]` das classes: `null` sem a classe, lança com duas. */
function hoverBrightness(classes: readonly string[]): number | null {
  const hits = classes.flatMap((name) => {
    const hit = /^hover:brightness-\[(\d+(?:\.\d+)?)\]$/.exec(name);
    return hit?.[1] ? [Number(hit[1])] : [];
  });
  if (hits.length > 1) {
    throw new Error(
      `mais de um hover:brightness nas classes: ${classes.join(" ")}`,
    );
  }
  return hits[0] ?? null;
}

/** `filter: brightness(f)` sobre uma cor opaca: cada canal sRGB vezes `f`, cortado em 1. */
function brighten(rgb: Rgb, factor: number): Rgb {
  const channel = (value: number) => Math.min(1, value * factor);
  return [channel(rgb[0]), channel(rgb[1]), channel(rgb[2])];
}

describe("brighten e hoverBrightness — o guarda do hover em filtro", () => {
  it("o fator 1 não muda a cor e um fator alto corta em 1 (255)", () => {
    expect(brighten([0.2, 0.5, 0.8], 1)).toEqual([0.2, 0.5, 0.8]);
    expect(brighten([0.5, 0.9, 1], 1.5)).toEqual([0.75, 1, 1]);
    expect(brighten([0, 0, 0], 1.08)).toEqual([0, 0, 0]);
  });

  it("lê o fator da classe, devolve null sem ela e lança com duas", () => {
    expect(hoverBrightness(["hover:brightness-[1.08]", "rounded-full"])).toBe(
      1.08,
    );
    expect(hoverBrightness(["rounded-full", "hover:bg-accent"])).toBeNull();
    expect(() =>
      hoverBrightness(["hover:brightness-[1.08]", "hover:brightness-[1.1]"]),
    ).toThrow("mais de um hover:brightness");
  });
});

describe("botões danger-solid e accent — o guarda mede o que a variante desenha", () => {
  it("danger-solid: fundo danger-foreground, tinta card, hover só em filtro de 1,08 e desabilitado a .45", () => {
    expect(fillWith(DANGER_SOLID, "")).toEqual({
      token: "danger-foreground",
      alpha: 1,
    });
    expect(fillWith(DANGER_SOLID, "", "text")).toEqual({
      token: "card",
      alpha: 1,
    });
    expect(fillWith(DANGER_SOLID, "hover:")).toBeNull();
    expect(hoverBrightness(DANGER_SOLID)).toBe(1.08);
    expect(DANGER_SOLID).toContain("disabled:opacity-45");
  });

  it("accent: fundo accent, tinta foreground e hover só em filtro de 1,08", () => {
    expect(fillWith(ACCENT_BUTTON, "")).toEqual({ token: "accent", alpha: 1 });
    expect(fillWith(ACCENT_BUTTON, "", "text")).toEqual({
      token: "foreground",
      alpha: 1,
    });
    expect(fillWith(ACCENT_BUTTON, "hover:")).toBeNull();
    expect(hoverBrightness(ACCENT_BUTTON)).toBe(1.08);
  });

  it("nenhuma das duas redefine fundo ou tinta para o tema escuro (os tokens já mudam com o tema)", () => {
    for (const classes of [DANGER_SOLID, ACCENT_BUTTON]) {
      expect(
        classes.filter((name) => /^dark:(?:hover:)?(?:bg|text)-/.test(name)),
      ).toEqual([]);
    }
  });

  it("os pares da F continuam em SURFACE_PAIRS (o guarda das superfícies os mede nos dois temas)", () => {
    for (const pair of [
      ["foreground", "accent"],
      ["foreground", "card"],
      ["muted-foreground", "card"],
      ["muted-foreground", "accent"],
      ["danger-foreground", "danger"],
      ["danger-foreground", "card"],
      ["danger-foreground", "accent"],
    ] as const) {
      expect(SURFACE_PAIRS).toContainEqual([...pair]);
    }
  });
});

/** O contraste medido de cada botão, por tema e estado (`contraste.md` §2.1, 2 casas). */
const SOLID_BUTTON_RATIOS = {
  "danger-solid": {
    ".dark": { repouso: 7.0, hover: 7.3 },
    ":root": { repouso: 6.91, hover: 6.14 },
  },
  accent: {
    ".dark": { repouso: 11.01, hover: 11.87 },
    ":root": { repouso: 13.95, hover: 16.07 },
  },
} as const;

for (const [theme, selector] of THEMES) {
  describe(`contraste dos botões danger-solid e accent — tema ${theme}`, () => {
    const token = (name: string) => solid(readToken(css, selector, name), name);
    const measure = (
      classes: readonly string[],
      state: "repouso" | "hover",
    ): number => {
      const fill = fillIn(classes, selector, "");
      const ink = fillIn(classes, selector, "", "text");
      if (!fill || !ink) throw new Error("botão sem fundo ou sem tinta");
      const factor = state === "hover" ? (hoverBrightness(classes) ?? 1) : 1;
      const background = brighten(paint(fill, selector, token("card")), factor);
      const text = brighten(token(ink.token), factor);
      return contrast(text, background);
    };

    for (const [name, classes] of [
      ["danger-solid", DANGER_SOLID],
      ["accent", ACCENT_BUTTON],
    ] as const) {
      it.each([
        "repouso",
        "hover",
      ] as const)(`${name}: a tinta sobre o fundo em %s (≥4,5:1)`, (state) => {
        const ratio = measure(classes, state);
        expect(ratio, `${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(TEXT_MIN);
      });

      it.each([
        "repouso",
        "hover",
      ] as const)(`${name}: o valor medido de %s é o do contraste.md (a troca de token ou de fator aparece aqui)`, (state) => {
        expect(measure(classes, state)).toBeCloseTo(
          SOLID_BUTTON_RATIOS[name][selector][state],
          1,
        );
      });
    }
  });
}

describe("caso negativo: o guarda reprova o par errado do danger-solid (texto muted sobre danger-foreground)", () => {
  it.each(THEMES)("tema %s", (_theme, selector) => {
    const muted = solid(readToken(css, selector, "muted-foreground"), "muted");
    const fill = solid(readToken(css, selector, "danger-foreground"), "danger");
    expect(contrast(muted, fill)).toBeLessThan(TEXT_MIN);
  });
});

// ---------------------------------------------------------------- pares da D que já moram em SURFACE_PAIRS
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/components/ui/button.test.tsx src/app/themeContrast.test.ts`

Expected: FAIL. `button.variants.test.ts`: `variant=danger-solid mantém a pílula e o anel de foco` com `expected [...] to include 'rounded-full'` (a variante não existe: o `cva` devolve só a base, sem `rounded-full` do tamanho `pill-sm`) e `expect(...).toEqual(expect.arrayContaining(["h-11", ...]))` no `pill-sm`. `button.test.ts`: `heightUnit(...)` devolve `null` para `pill-sm` e `pill-dialog`. `button.test.tsx`: `expected element to have class "bg-danger-foreground"`. `themeContrast.test.ts`: `fillWith(DANGER_SOLID, "")` devolve `null` (nenhum `bg-danger-foreground`) e `hoverBrightness` devolve `null`; os testes de contraste lançam `botão sem fundo ou sem tinta`.

- [ ] **Step 5: Implementar as variantes e os tamanhos**

Em `src/components/ui/button.tsx`, dois Edits.

(a) As variantes, depois do `danger-soft`. old_string:
```tsx
        "danger-soft":
          "border-transparent bg-danger text-danger-foreground hover:bg-danger-hover",
```
new_string:
```tsx
        "danger-soft":
          "border-transparent bg-danger text-danger-foreground hover:bg-danger-hover",
        // Ação perigosa sólida (handoff #5, SF-E7): o "Cancelar solicitação" do diálogo e o "Apagar
        // comentário". Fundo `--danger-foreground`, tinta `--card` (7,00 no escuro, 6,91 no claro) e hover em
        // `brightness(1.08)` (7,30 e 6,14): o filtro age no botão inteiro, então o guarda de contraste
        // (`themeContrast.test.ts`) lê o fator desta classe e o aplica nos dois. Desabilitado a .45 (isento do
        // contraste: componente inativo). `--danger*` só em Solicitações (SC-D4); o admin segue no `destructive`.
        "danger-solid":
          "border-transparent bg-danger-foreground text-card hover:brightness-[1.08] disabled:opacity-45",
        // Ação neutra sobre o cartão ou o painel (o "Voltar" dos diálogos, o "Fechar" e o "Abrir página
        // completa" do preview, o "Ver comentários anteriores"): `--accent`, que se separa do `--card` (o
        // `surface` é o próprio `--card` e some sobre o painel). Hover em `brightness(1.08)`, medido no guarda.
        accent:
          "border-transparent bg-accent text-foreground hover:brightness-[1.08]",
```

(b) Os tamanhos, depois do `pill-lg`. old_string:
```tsx
        "pill-lg":
          "h-14 gap-2.5 border-0 px-[22px] font-heading text-base font-bold [&_svg:not([class*='size-'])]:size-[18px]",
```
new_string:
```tsx
        "pill-lg":
          "h-14 gap-2.5 border-0 px-[22px] font-heading text-base font-bold [&_svg:not([class*='size-'])]:size-[18px]",
        // Pílula de 44px da Solicitação completa (handoff #5): "Ver todas as solicitações", os botões do
        // cancelamento inline do preview. Satoshi 14/700, padding 18, gap 8; o ícone de 16px é o da base.
        // Já é alvo de toque (44px) em qualquer tela. `border-0`, como as outras pílulas. Quem tem ícone à
        // esquerda troca o padding por `pl-3` no `className`.
        "pill-sm":
          "h-11 gap-2 border-0 px-[18px] font-heading text-sm font-bold",
        // Botões do rodapé do Dialog global (handoff #5): 48px, Satoshi 15/700, padding 20, gap 8 entre os
        // botões. O 48 está acima do alvo de toque. Sem a borda da base, como as outras pílulas.
        "pill-dialog":
          "h-12 gap-2 border-0 px-5 font-heading text-[15px] font-bold",
```

- [ ] **Step 6: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/components/ui/button.test.tsx src/app/themeContrast.test.ts src/app/mutedBackground.test.ts src/app/rawColors.test.ts src/app/themeTokens.test.ts`
Expected: PASS. Se o `toBeCloseTo` de `SOLID_BUTTON_RATIOS` falhar por 0,05 ou mais, não afrouxe o teste: confira `contraste.md` §2.1 e a fórmula do `brighten` (canais sRGB, corte em 1), e registre a diferença em "Dúvidas para o controlador" no relatório.

Quem usa o `Button` e os testes vizinhos (o padrão não mudou, só entram nomes novos): `grep -rl "buttonVariants\|components/ui/button" src --include=*.test.tsx --include=*.test.ts` devolve a lista; rode `bunx vitest run src/components/ui` (os tamanhos e as variantes de hoje não mudam).
Expected: PASS, sem mudar asserção.

Testes existentes que mudam nesta tarefa (todos só acrescentam): `button.variants.test.ts` (as listas `VARIANTS` e `SIZES` ganham os nomes novos, e o regex do tamanho de texto aceita o `text-[15px]` do `pill-dialog`), `button.test.ts` (o `pill-sm` entra nos tamanhos que já são 44px, o `pill-dialog` entra nos fixos de 48px), `themeContrast.test.ts` (dois pares no fim do `SURFACE_PAIRS`).

- [ ] **Step 7: Registrar no `ui-registry.md` (mesmo commit)**

Ferramenta Edit (o texto leva acento). Confira que a âncora é única: `grep -c "lendo as classes desta variante\." .context/ui-registry.md` devolve `1`.

`Button`, Histórico. old_string:
```
o `themeContrast.test.ts` mede a tinta sobre o fundo em repouso e no hover, lendo as classes desta variante.
```
new_string:
```
o `themeContrast.test.ts` mede a tinta sobre o fundo em repouso e no hover, lendo as classes desta variante. 2026-12-02 — Solicitação completa refeita (Task 4, SF-E7): variantes `danger-solid` (`border-transparent bg-danger-foreground text-card hover:brightness-[1.08] disabled:opacity-45`, o "Cancelar solicitação" do diálogo e o "Apagar comentário"; 7,00 e 6,91 de contraste, 7,30 e 6,14 no hover) e `accent` (`bg-accent text-foreground hover:brightness-[1.08]`, o "Voltar" dos diálogos, o "Fechar" e o "Abrir página completa" do preview; o `surface` é o `--card` e some sobre o painel), e tamanhos `pill-sm` (44px, Satoshi 14/700, `px-[18px]`, gap 8, ícone de 16px da base) e `pill-dialog` (48px, Satoshi 15/700, `px-5`, gap 8), os dois com `border-0`; os de hoje não mudam. O `themeContrast.test.ts` lê as classes das duas variantes e o fator do filtro, e mede repouso e hover nos dois temas; o desabilitado a .45 é isento (componente inativo).
```

- [ ] **Step 8: Tipos, lint e formatação**

Run: `bunx biome check --write src/components/ui/button.tsx src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/components/ui/button.test.tsx src/app/themeContrast.test.ts`
Run: `bun run check-types` · Expected: sem erro (`variant="danger-solid"`, `variant="accent"`, `size="pill-sm"` e `size="pill-dialog"` entram pelo `VariantProps`).
Run: `bun run lint` · Expected: sem erro.
Run: `bunx vitest run src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/components/ui/button.test.tsx src/app/themeContrast.test.ts` outra vez · Expected: PASS.

Peça verificada no pixel mexida: `Button` (só variantes e tamanhos novos, opt-in; nenhuma classe de hoje mudou). Registrar no relatório: os pares das telas donas (Passagens, Passagem de turno, Início, Solicitações) rodam de novo no passe de pixel do controlador. O hover em filtro não tem `transition` (a base do `Button` lista as propriedades sem o `filter`): a troca é na hora, como no protótipo (`brightness(1.08)` sem transição).

- [ ] **Step 9: Commit**

Grave a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-4.txt`:

```
feat(ui): Button danger-solid, accent, pill-sm e pill-dialog

Variantes e tamanhos da Solicitação completa (spec §4.2, SF-E7):
danger-solid (fundo --danger-foreground, texto --card, hover em
brightness 1,08, desabilitado a .45) e accent (fundo --accent) para os
botões dos diálogos e do preview; pill-sm (44px, Satoshi 14) e
pill-dialog (48px, Satoshi 15, padding 20). Tudo opt-in: os nomes de
hoje não mudam. O guarda de contraste lê as classes e o fator do filtro
e mede repouso e hover nos dois temas; ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/ui/button.tsx src/components/ui/button.variants.test.ts src/components/ui/button.test.ts src/components/ui/button.test.tsx src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-4.txt`
Expected: o `pre-commit` (`check-names`) e o `commit-msg` passam; um achado deles é texto a trocar, nunca hook a contornar.

---

### Task 5: `TimelineStep spacing="request" | "request-sheet"` (o padrão da D não muda)

**Spec:** §4.2, SF-E25 · **Redator:** R3 · **Depende de:** nenhuma (arquivo próprio; a D já existe)

**Files:**
- Modify: `src/components/app-shell/TimelineStep.tsx` (prop `spacing`, três mapas de classes inteiras; o padrão fica byte a byte o de hoje)
- Test: `src/components/app-shell/TimelineStep.test.tsx` (um `describe` novo no fim; os 9 casos de hoje não mudam)
- Modify: `.context/ui-registry.md` (entrada `TimelineStep`: `Como funciona` e `Histórico`, no mesmo commit)

**Interfaces:**
- Consumes: nada de tarefa anterior.
- Produces: `TimelineStep` com `spacing?: "default" | "request" | "request-sheet"` (padrão `"default"`) e o tipo exportado `TimelineStepSpacing`. Quem usa (Task 14, `RequestTimeline`): `spacing="request"` na página e `spacing="request-sheet"` no preview, com o círculo de 30 ou 28 como `marker`.

Valores (do protótipo renderizado, `proto/separacao-admin-escuro.html` e `visual-solicitacoes/proto/varias-admin-escuro.html`):

| `spacing` | gap marcador-texto | `<li>` | linha vertical | conteúdo |
|---|---|---|---|---|
| `default` (D, hoje) | 14 (`gap-3.5`) | `pb-4`, `pb-0` no último | `mt-1 -mb-1 w-0.5 flex-1` | `pt-0.5` |
| `request` (página) | 14 | `pb-0` sempre | `my-1 min-h-3.5 w-0.5 flex-1` (2px, 4 de margem em cima e embaixo, mínimo 14) | `pt-1 pb-5` (4/0/20; o último **mantém** os 20) |
| `request-sheet` (preview) | 14 | `pb-0` sempre | `my-1 min-h-3 w-0.5 flex-1` (mínimo 12) | `pt-[3px] pb-[18px]` (3/0/18) |

No `request` e no `request-sheet` o respiro entre passos mora no conteúdo (não no `<li>`), por isso a coluna do marcador estica até o fim do passo e a linha acompanha, sem vão até o círculo seguinte além dos 4px de margem do protótipo. O último passo continua sem linha e mantém o padding do conteúdo (o cartão termina 20 ou 18 mais embaixo, como no protótipo).

- [ ] **Step 1: Escrever o teste que falha**

Acrescentar no **fim** de `src/components/app-shell/TimelineStep.test.tsx` (depois do `});` que fecha o `describe("TimelineStep", ...)`; `render`, `screen`, `within` e `line()` já existem no arquivo):

```tsx
type Spacing = "default" | "request" | "request-sheet";

/** Dois passos (o segundo é o último) com o `spacing` pedido; devolve os dois `<li>`. */
function twoSteps(spacing?: Spacing): [HTMLElement, HTMLElement] {
  render(
    <ol>
      <TimelineStep marker={<span />} spacing={spacing}>
        Primeiro
      </TimelineStep>
      <TimelineStep marker={<span />} spacing={spacing} last>
        Último
      </TimelineStep>
    </ol>,
  );
  const [first, last] = screen.getAllByRole("listitem");
  return [first as HTMLElement, last as HTMLElement];
}

/** A coluna do texto (o último filho do `<li>`). */
function textColumn(item: HTMLElement): HTMLElement {
  return item.lastElementChild as HTMLElement;
}

describe("TimelineStep — spacing (a Solicitação, SF-E25)", () => {
  it("sem spacing é o padrão da D, classe por classe (a Passagem de turno não muda)", () => {
    const [first, last] = twoSteps();

    expect(first.className).toBe("flex gap-3.5 pb-4");
    expect(last.className).toBe("flex gap-3.5 pb-0");
    expect(line(first)?.className).toBe(
      "mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border",
    );
    expect(textColumn(first).className).toBe("min-w-0 flex-1 pt-0.5");
    expect(textColumn(last).className).toBe("min-w-0 flex-1 pt-0.5");
    expect(line(last)).toBeNull();
  });

  it('spacing="default" é igual a não passar spacing', () => {
    const [explicitFirst, explicitLast] = twoSteps("default");

    expect(explicitFirst.className).toBe("flex gap-3.5 pb-4");
    expect(explicitLast.className).toBe("flex gap-3.5 pb-0");
    expect(textColumn(explicitFirst).className).toBe("min-w-0 flex-1 pt-0.5");
    expect(line(explicitFirst)?.className).toBe(
      "mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border",
    );
  });

  it("as chamadas da Passagem de turno (Entrega e Correções) seguem iguais, com o className delas", () => {
    render(
      <ol>
        <TimelineStep marker={<span />} className="gap-3 pb-[18px]">
          Entrega
        </TimelineStep>
        <TimelineStep marker={<span />} className="gap-3 pb-[18px]" last>
          Recebimento
        </TimelineStep>
        <TimelineStep marker={<span />} className="gap-3.5 pb-5">
          Correção
        </TimelineStep>
      </ol>,
    );

    const [delivery, receipt, correction] = screen.getAllByRole("listitem");
    expect(delivery).toHaveClass("gap-3", "pb-[18px]");
    expect(delivery).not.toHaveClass("gap-3.5", "pb-4");
    expect(receipt).toHaveClass("gap-3", "pb-[18px]");
    expect(correction).toHaveClass("gap-3.5", "pb-5");
    for (const item of [delivery, receipt, correction]) {
      expect(textColumn(item as HTMLElement).className).toBe(
        "min-w-0 flex-1 pt-0.5",
      );
    }
  });

  it("request (página): o respiro mora no texto (4/0/20), o <li> não tem padding embaixo e a linha vai até o fim do passo", () => {
    const [first] = twoSteps("request");

    expect(first.className).toBe("flex gap-3.5 pb-0");
    expect(first).not.toHaveClass("pb-4");
    expect(textColumn(first).className).toBe("min-w-0 flex-1 pt-1 pb-5");
    const drawn = line(first);
    expect(drawn).toHaveAttribute("aria-hidden", "true");
    expect(drawn?.className).toBe(
      "my-1 min-h-3.5 w-0.5 flex-1 rounded-sm bg-border",
    );
    expect(drawn).not.toHaveClass("-mb-1");
  });

  it("request: o último passo não tem linha mas mantém os 20 de padding do texto", () => {
    const [, last] = twoSteps("request");

    expect(line(last)).toBeNull();
    expect(last).toHaveClass("pb-0");
    expect(textColumn(last).className).toBe("min-w-0 flex-1 pt-1 pb-5");
  });

  it("request-sheet (preview): texto 3/0/18 e linha de no mínimo 12", () => {
    const [first, last] = twoSteps("request-sheet");

    expect(first.className).toBe("flex gap-3.5 pb-0");
    expect(textColumn(first).className).toBe(
      "min-w-0 flex-1 pt-[3px] pb-[18px]",
    );
    expect(line(first)?.className).toBe(
      "my-1 min-h-3 w-0.5 flex-1 rounded-sm bg-border",
    );
    expect(line(last)).toBeNull();
    expect(textColumn(last)).toHaveClass("pb-[18px]");
  });

  it("o className de quem usa troca o gap sem duplicar e sem desfazer o spacing", () => {
    render(
      <ol>
        <TimelineStep marker={<span />} spacing="request" className="gap-3">
          Com gap próprio
        </TimelineStep>
      </ol>,
    );

    const item = screen.getByRole("listitem");
    expect(item).toHaveClass("gap-3", "pb-0");
    expect(item).not.toHaveClass("gap-3.5");
    expect(textColumn(item).className).toBe("min-w-0 flex-1 pt-1 pb-5");
  });

  it("200 passos (o limite da linha do tempo): 199 linhas e nenhuma no último", () => {
    render(
      <ol>
        {Array.from({ length: 200 }, (_, index) => (
          <TimelineStep
            // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa do teste
            key={index}
            marker={<span />}
            spacing="request"
            last={index === 199}
          >
            {`Passo ${index + 1}`}
          </TimelineStep>
        ))}
      </ol>,
    );

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(200);
    expect(
      document.querySelectorAll('[data-slot="timeline-line"]'),
    ).toHaveLength(199);
    expect(line(items[199] as HTMLElement)).toBeNull();
    expect(
      within(items[199] as HTMLElement).getByText("Passo 200"),
    ).toBeInTheDocument();
  });

  it("texto longo sem espaço continua dentro da coluna (min-w-0) nas duas peles", () => {
    const long = "a".repeat(300);
    for (const spacing of ["request", "request-sheet"] as const) {
      const { unmount } = render(
        <ol>
          <TimelineStep marker={<span />} spacing={spacing}>
            {long}
          </TimelineStep>
        </ol>,
      );
      expect(screen.getByText(long)).toHaveClass("min-w-0", "flex-1");
      unmount();
    }
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/app-shell/TimelineStep.test.tsx`
Expected: FAIL nos casos `request` e `request-sheet` (por exemplo `expected 'flex gap-3.5 pb-4' to be 'flex gap-3.5 pb-0'`: o `spacing` ainda é ignorado); os 9 casos de hoje e os dois casos do padrão da D passam.

- [ ] **Step 3: Implementar**

Substituir o arquivo `src/components/app-shell/TimelineStep.tsx` inteiro por:

```tsx
import { cn } from "cn";
import type { ReactNode } from "react";

/**
 * O respiro do passo. `default` é o da D (Entrega e Correções da Passagem de turno): `pb-4` no
 * `<li>`, a linha entra 4px no respiro (`-mb-1`) e o texto desce 2px. `request` e `request-sheet` são
 * da Solicitação (SF-E25): o respiro mora no conteúdo, o `<li>` fica sem padding e a coluna do
 * marcador estica até o fim do passo; a linha tem 4px de margem em cima e embaixo e um mínimo.
 */
export type TimelineStepSpacing = "default" | "request" | "request-sheet";

// Mapa de classes inteiras (o Tailwind só lê o que está escrito por inteiro no código).
const SPACING: Record<
  TimelineStepSpacing,
  { item: string; line: string; content: string }
> = {
  default: {
    item: "pb-4",
    line: "mt-1 -mb-1 w-0.5 flex-1 rounded-sm bg-border",
    content: "min-w-0 flex-1 pt-0.5",
  },
  request: {
    item: "pb-0",
    line: "my-1 min-h-3.5 w-0.5 flex-1 rounded-sm bg-border",
    content: "min-w-0 flex-1 pt-1 pb-5",
  },
  "request-sheet": {
    item: "pb-0",
    line: "my-1 min-h-3 w-0.5 flex-1 rounded-sm bg-border",
    content: "min-w-0 flex-1 pt-[3px] pb-[18px]",
  },
};

/**
 * Um passo de linha do tempo (`<li>`; quem usa envolve em `<ol>`): o marcador (avatar ou `DashedTile`) à
 * esquerda, a linha vertical de 2px em `--border` descendo do marcador até o próximo passo e o conteúdo à
 * direita. O último passo (`last`) não tem linha; no padrão também não tem respiro embaixo, e em
 * `request` e `request-sheet` mantém o padding do conteúdo. A linha é decorativa (`aria-hidden`).
 *
 * Medidas do protótipo (`spacing="default"`): gap marcador-texto 14 (correções) ou 12 (entrega:
 * `className="gap-3"`), respiro embaixo 16 (entrega: `pb-[18px]`), a linha começa 4px abaixo do marcador
 * e termina 4px abaixo do conteúdo, o texto desce 2px do topo do marcador. `request` (a página da
 * Solicitação, círculo de 30): texto com padding 4/0/20, linha com 4px de margem e mínimo de 14.
 * `request-sheet` (o preview, círculo de 28): texto 3/0/18, mínimo de 12. Os dois guardam gap 14.
 */
export function TimelineStep({
  marker,
  children,
  last = false,
  spacing = "default",
  className,
}: {
  marker: ReactNode;
  children: ReactNode;
  last?: boolean;
  spacing?: TimelineStepSpacing;
  className?: string;
}) {
  const classes = SPACING[spacing];
  return (
    <li
      data-slot="timeline-step"
      className={cn("flex gap-3.5", last ? "pb-0" : classes.item, className)}
    >
      <div className="flex flex-none flex-col items-center">
        {marker}
        {!last && (
          <span
            aria-hidden="true"
            data-slot="timeline-line"
            className={classes.line}
          />
        )}
      </div>
      <div className={classes.content}>{children}</div>
    </li>
  );
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/components/app-shell/TimelineStep.test.tsx src/components/passagens/DeliveryTimeline.test.tsx src/components/passagens/CorrectionsTimeline.test.tsx src/components/passagens/HandoverDetail.test.tsx`
Expected: PASS em todos (os 9 casos antigos do `TimelineStep` sem mudar asserção; o `DeliveryTimeline` e o `CorrectionsTimeline` seguem iguais, pois não passam `spacing`).

- [ ] **Step 5: Atualizar o `ui-registry.md` (mesmo commit)**

Com a ferramenta Edit em `.context/ui-registry.md` (acentos: nunca pelo Bash). Três trocas na entrada `### TimelineStep`:

1. `old_string`: ``- **Como funciona:** props `{ marker, children, last?, className? }`; é um `<li>``
   `new_string`: ``- **Como funciona:** props `{ marker, children, last?, spacing?, className? }`; é um `<li>``
2. `old_string`: ``a entrega passa `className="gap-3 pb-[18px]"` (o `cn` troca, não soma).``
   `new_string`: ``a entrega passa `className="gap-3 pb-[18px]"` (o `cn` troca, não soma). `spacing` (padrão `"default"`, o de cima, sem mudança) tem duas peles da Solicitação (SF-E25): `"request"` (a página, círculo de 30) com o `<li>` sem padding, o texto `pt-1 pb-5` (4/0/20; o último passo mantém os 20) e a linha `my-1 min-h-3.5` (4px de margem nos dois lados, mínimo 14); `"request-sheet"` (o preview, círculo de 28) com o texto `pt-[3px] pb-[18px]` (3/0/18) e a linha `my-1 min-h-3` (mínimo 12). O gap marcador-texto é 14 nos três. Mapa de classes inteiras; o `className` de quem usa ainda troca o gap.``
3. `old_string` (uma linha só, mais a linha vazia e o cabeçalho seguinte, para ser única):
   ```
   - **Histórico:** 2026-12-01 - criado na Passagem de turno refeita (Task 8).

   ### SectorChip
   ```
   `new_string`: o mesmo texto com a frase nova no fim da linha do Histórico:
   ```
   - **Histórico:** 2026-12-01 - criado na Passagem de turno refeita (Task 8). 2026-12-02 - Solicitação refeita (Task 5): prop `spacing` (`"request"` e `"request-sheet"`, opt-in; o padrão e as chamadas da Entrega e das Correções não mudam, com teste); os pares de Passagens (a tela dona) rodam de novo no passe de pixel.

   ### SectorChip
   ```

Conferir: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS.

- [ ] **Step 6: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erro. Se o Biome reclamar da ordem de uma importação ou da formatação, `bun run format` e conferir de novo.

- [ ] **Step 7: Commit**

Gravar com a ferramenta Write `.git/sdd/visual-solicitacao-detalhe/msg-task-5.txt`:

```
feat(ui): TimelineStep ganha spacing request e request-sheet

Variante opt-in para a linha do tempo da Solicitação (SF-E25): respiro no
texto (4/0/20 na página, 3/0/18 no preview), o último passo mantém o
padding e a linha vai até o fim do passo com 4px de margem. O padrão da D
e as chamadas da Entrega e das Correções não mudam (teste classe por
classe). ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/app-shell/TimelineStep.tsx src/components/app-shell/TimelineStep.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-5.txt`
Expected: commit criado; o `pre-commit` (`check-names`) e o `commit-msg` passam. Registrar no relatório: Passagens (a tela dona do `TimelineStep`) entra nos pares do passe de pixel.

---

### Task 6: Dialog global (a casca, `dialogMotion`, véu, X com tooltip, rodapé sem faixa, toast acima)

**Spec:** §6.5, SF-E15, SF-E18 (o uso do token) · **Redator:** R3 · **Depende de:** Task 4 (`Button` `accent` e `pill-dialog`); também usa o token `shadow-dialog` da Task 3 (a classe só pinta com ele)

**Files:**
- Modify: `src/lib/motion.ts` (`dialogMotion`)
- Modify: `src/lib/motion.test.ts` (os casos de `dialogMotion`)
- Modify: `src/components/ui/dialog.tsx` (a casca nova; as mesmas exportações)
- Modify (test): `src/components/ui/dialog.test.tsx` (reescrito: o teste de hoje fixa a faixa `bg-accent/50`, P83, que sai)
- Modify: `src/components/ui/sonner.tsx` (o z-index da lista de toasts, declarado)
- Modify (test): `src/components/ui/sonner.test.tsx` (o z-index)
- Modify (test): `src/app/themeContrast.test.ts` (o rodapé do diálogo deixa de ter fundo: sai o guarda dele)
- Modify: `.context/ui-registry.md` (entradas `Dialog` e `Sonner (Toaster)`)

**Interfaces:**
- Consumes: Task 4: `Button variant="accent"` e `size="pill-dialog"`; Task 3: a classe `shadow-dialog`; já existentes: `overlayMotion`, `MOTION_SPRING`, `MOTION_DURATION`, `usePrefersReducedMotion`, `Tooltip*`, `bg-scrim`.
- Produces: `dialogMotion(reduce: boolean): PopupMotion` em `lib/motion.ts` (fade e 8px de subida; reduzido: só o fade curto). `ui/dialog.tsx` com as mesmas exportações (`Dialog`, `DialogTrigger`, `DialogPortal`, `DialogClose`, `DialogOverlay`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`) e `DialogContent` com `showCloseButton` (padrão `true`, como hoje). A casca vale para todo diálogo do app; a Task 7 ajusta os consumidores.

A casca (SF-E15; valores do protótipo `proto/*-escuro.html` e de `medidas.md` §10): véu `bg-scrim` sem blur, animado pelo `overlayMotion`; painel `--card`, raio 32, padding 24, gap 18, `shadow-dialog`, `ring-1 ring-foreground/10` (no escuro o painel fica a 1,28:1 contra o véu, `contraste.md` §2.2); 480 de largura, centrado, de 860 (`md:`) em diante; abaixo, preso a 12 das bordas embaixo, `max-h-[calc(100dvh-24px)]` e `overflow-y-auto`; título Satoshi 900 26 `-0.02em` (`leading-[normal]` depois do `text-[26px]`, 32 de altura); descrição 15 com line-height 1,5 em `--muted-foreground`; `DialogHeader` com gap 6; `DialogFooter` à direita, gap 8, sem faixa; o X (só onde existe hoje: `EditDialog`, `PasswordResetLinkButton`) com `aria-label` e tooltip "Fechar" (fecha a P47). Sem classes `animate-in`/`zoom-in` de CSS: o movimento é do Motion (um dono por propriedade); o centramento usa a propriedade `translate` do Tailwind, que não conflita com o `transform` do Motion.

- [ ] **Step 1: Escrever o teste que falha (`dialogMotion`)**

Em `src/lib/motion.test.ts`: (a) na lista de importações de `./motion`, acrescentar `dialogMotion,` logo depois de `chevronMotion,` (a ordem do Biome agrupa por letra, maiúsculas antes); (b) acrescentar este bloco logo depois do `describe("overlayMotion", ...)` (antes do `describe("popupMotion", ...)`):

```ts
describe("dialogMotion", () => {
  it("o painel sobe 8px com fade: entra pela mola do painel (a opacidade num fade curto) e sai pela opacidade", () => {
    const preset = dialogMotion(false);
    expect(preset.initial).toEqual({ opacity: 0, y: 8 });
    expect(preset.open).toEqual({
      opacity: 1,
      y: 0,
      transition: {
        default: MOTION_SPRING.panel,
        opacity: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
      },
    });
    expect(preset.closed).toEqual({ opacity: 0, y: 8, transition: EXIT });
  });

  it("só anda no y e pouco: nada de x nem de escala", () => {
    const { initial, open, closed } = dialogMotion(false);
    for (const target of [initial, open, closed]) {
      expect(target).not.toHaveProperty("x");
      expect(target).not.toHaveProperty("scale");
    }
    expect(Math.abs(initial.y as number)).toBeLessThanOrEqual(8);
  });

  it("a saída é mais curta que a entrada e as duas cabem no teto (o Base UI espera a opacidade para desmontar)", () => {
    const { open, closed } = dialogMotion(false);
    const enter = (open.transition as { opacity: { duration: number } }).opacity
      .duration;
    const exit = (closed.transition as { duration: number }).duration;
    expect(exit).toBeGreaterThan(0);
    expect(exit).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
    expect(enter).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
  });

  it("com movimento reduzido, só o fade curto (sem y)", () => {
    const preset = dialogMotion(true);
    expect(preset).toEqual(FADE_ONLY);
    expect(preset.initial).not.toHaveProperty("y");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/lib/motion.test.ts`
Expected: FAIL com "dialogMotion is not a function" nos quatro casos novos; os de hoje passam.

- [ ] **Step 3: Implementar `dialogMotion`**

Em `src/lib/motion.ts`, com a ferramenta Edit: `old_string` = `const POPUP_FROM_SCALE = 0.96;` (única no arquivo) e `new_string` =

```ts
const DIALOG_RISE_PX = 8;

/**
 * Entrada e saída do painel do Dialog global (SF-E15): sobe 8px com fade, pela mola `panel` (a opacidade
 * num fade curto); a saída leva a opacidade a 0 (é por ela que o Base UI espera antes de desmontar). Com
 * movimento reduzido, só o fade curto: nada sobe. O véu é o `overlayMotion`.
 */
export function dialogMotion(reduce: boolean): PopupMotion {
  if (reduce) return FADE_ONLY;
  return {
    initial: { opacity: 0, y: DIALOG_RISE_PX },
    open: {
      opacity: 1,
      y: 0,
      transition: { default: MOTION_SPRING.panel, opacity: ENTER_FADE },
    },
    closed: { opacity: 0, y: DIALOG_RISE_PX, transition: EXIT },
  };
}

const POPUP_FROM_SCALE = 0.96;
```

- [ ] **Step 4: Rodar e ver passar**

Run: `bunx vitest run src/lib/motion.test.ts src/app/motionUsage.test.ts`
Expected: PASS (o guarda `motionUsage` não reclama: `motion.ts` é o arquivo dos números).

- [ ] **Step 5: Reescrever o teste do Dialog (falha)**

Substituir `src/components/ui/dialog.test.tsx` inteiro por (o teste de hoje, "rodapé em accent (P83)", some: o rodapé perde a faixa; o substituto é o caso "rodapé sem faixa"):

```tsx
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  MotionTree,
  stubReducedMotion,
  styleOnInsert,
  translateOf,
} from "../../../test/motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";

// A casca global (SF-E15). O Vitest roda no jsdom, sem o CSS do Tailwind: aqui se prova o que o componente
// decide (as classes são o contrato da casca, o X e o tooltip, o rodapé, o movimento). Raio, sombra, a
// posição e a rolagem por estilo calculado: e2e/solicitacoes.spec.ts e e2e/cadastros.spec.ts.

const POPUP = '[data-slot="dialog-content"]';
const OVERLAY = '[data-slot="dialog-overlay"]';

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} ausente`);
  return found;
}

function hover(target: HTMLElement) {
  fireEvent.pointerEnter(target, { pointerType: "mouse" });
  fireEvent.mouseEnter(target);
  fireEvent.pointerMove(target, { pointerType: "mouse" });
  fireEvent.mouseMove(target);
}

function view({
  onOpenChange,
  showCloseButton,
  className,
  children,
  footer,
}: {
  onOpenChange?: (open: boolean) => void;
  showCloseButton?: boolean;
  className?: string;
  children?: ReactNode;
  footer?: ReactNode;
} = {}) {
  return render(
    <MotionTree>
      <TooltipProvider>
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent
            showCloseButton={showCloseButton}
            className={className}
          >
            <DialogHeader>
              <DialogTitle>Cancelar solicitação</DialogTitle>
              <DialogDescription>
                O motivo fica na linha do tempo e nos comentários.
              </DialogDescription>
            </DialogHeader>
            {children}
            {footer}
          </DialogContent>
        </Dialog>
      </TooltipProvider>
    </MotionTree>,
  );
}

describe("DialogContent — a casca", () => {
  it("painel em --card, raio 32, padding 24, gap 18, a sombra do token e o anel de 1px (o escuro fica a 1,28:1 do véu)", () => {
    view();

    const popup = element(POPUP);
    expect(popup).toHaveClass(
      "bg-card",
      "rounded-[32px]",
      "p-6",
      "gap-[18px]",
      "shadow-dialog",
      "ring-1",
      "ring-foreground/10",
    );
    expect(popup.className).not.toMatch(
      /\bbg-popover\b|\brounded-xl\b|animate-in|zoom-in|fade-in/,
    );
  });

  it("480 centrado de 860 em diante; abaixo, preso a 12px das bordas, embaixo", () => {
    view();

    const popup = element(POPUP);
    expect(popup).toHaveClass("fixed", "inset-x-3", "bottom-3");
    expect(popup).toHaveClass(
      "md:w-[480px]",
      "md:top-1/2",
      "md:left-1/2",
      "md:inset-x-auto",
      "md:bottom-auto",
      "md:-translate-x-1/2",
      "md:-translate-y-1/2",
    );
  });

  it("altura máxima de 100dvh menos 24 e rolagem interna; a coluna não cresce com texto sem espaço", () => {
    view({
      children: Array.from({ length: 60 }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: lista fixa do teste
        <p key={index}>{`Linha ${index + 1} do formulário`}</p>
      )),
    });

    const popup = element(POPUP);
    expect(popup).toHaveClass(
      "max-h-[calc(100dvh-24px)]",
      "overflow-y-auto",
      "overscroll-contain",
      "grid-cols-[minmax(0,1fr)]",
    );
    expect(popup.className).not.toMatch(/(?:^|\s)max-h-\[calc\(100vh/);
    expect(screen.getByText("Linha 1 do formulário")).toBeInTheDocument();
    expect(screen.getByText("Linha 60 do formulário")).toBeInTheDocument();
  });

  it("o className de quem usa vence a base (um só w no md, sem duplicar)", () => {
    view({ className: "md:w-[560px]" });

    const popup = element(POPUP);
    expect(popup).toHaveClass("md:w-[560px]");
    expect(popup).not.toHaveClass("md:w-[480px]");
  });

  it("título Satoshi 900 de 26, descrição de 15 em muted-foreground e o cabeçalho com gap 6", () => {
    view();

    const title = screen.getByText("Cancelar solicitação");
    expect(title).toHaveAttribute("data-slot", "dialog-title");
    expect(title).toHaveClass(
      "font-heading",
      "text-[26px]",
      "leading-[normal]",
      "font-black",
      "tracking-[-0.02em]",
      "break-words",
    );
    expect(title.className.indexOf("text-[26px]")).toBeLessThan(
      title.className.indexOf("leading-[normal]"),
    );
    const description = screen.getByText(
      "O motivo fica na linha do tempo e nos comentários.",
    );
    expect(description).toHaveClass(
      "text-[15px]",
      "leading-[1.5]",
      "text-muted-foreground",
      "break-words",
    );
    expect(description.parentElement).toHaveAttribute(
      "data-slot",
      "dialog-header",
    );
    expect(description.parentElement).toHaveClass("flex-col", "gap-1.5");
  });

  it("o título e a descrição nomeiam o diálogo (role=dialog)", () => {
    view();

    const dialog = screen.getByRole("dialog", { name: "Cancelar solicitação" });
    expect(dialog).toHaveAccessibleDescription(
      "O motivo fica na linha do tempo e nos comentários.",
    );
  });
});

describe("DialogOverlay — o véu", () => {
  it("é o bg-scrim, sem o preto a 10% e sem desfoque", () => {
    view();

    const classes = element(OVERLAY).className.split(" ");
    expect(classes).toContain("bg-scrim");
    expect(classes).toContain("supports-backdrop-filter:backdrop-blur-none");
    expect(classes).not.toContain("bg-black/10");
    expect(classes).not.toContain("supports-backdrop-filter:backdrop-blur-xs");
    expect(classes.some((name) => /^backdrop-blur-(?!none)/.test(name))).toBe(
      false,
    );
  });
});

describe("DialogContent — o X (P47)", () => {
  it("existe por padrão com o nome 'Fechar' e o alvo de 44px abaixo de 860", () => {
    view();

    const close = screen.getByRole("button", { name: "Fechar" });
    expect(close).toHaveAttribute("aria-label", "Fechar");
    expect(close.className).toContain("max-md:size-11");
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("ganha o tooltip 'Fechar' ao passar o mouse (e não o mostra antes)", async () => {
    view();
    const close = screen.getByRole("button", { name: "Fechar" });
    expect(
      document.querySelector('[data-slot="tooltip-content"]'),
    ).not.toBeInTheDocument();

    hover(close);

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Fechar"),
    );
  });

  it("clicar fecha: onOpenChange(false)", async () => {
    const onOpenChange = vi.fn();
    view({ onOpenChange });

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("o cabeçalho reserva espaço para o X quando ele existe (título longo não passa por baixo)", () => {
    view();

    expect(element(POPUP)).toHaveClass(
      "[&_[data-slot=dialog-header]]:pr-10",
    );
  });

  it("showCloseButton={false} tira o X e a reserva do cabeçalho", () => {
    view({ showCloseButton: false });

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
    expect(element(POPUP)).not.toHaveClass(
      "[&_[data-slot=dialog-header]]:pr-10",
    );
  });

  it("Esc fecha", async () => {
    const onOpenChange = vi.fn();
    view({ onOpenChange });

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything()),
    );
  });
});

describe("DialogFooter — sem faixa", () => {
  it("botões à direita com gap 8 e nenhum fundo, borda nem sangria (P83: a faixa sai)", () => {
    view({
      footer: (
        <DialogFooter>
          <button type="button">Voltar</button>
          <button type="button">Cancelar solicitação</button>
        </DialogFooter>
      ),
    });

    const footer = screen.getByText("Voltar").parentElement as HTMLElement;
    expect(footer).toHaveAttribute("data-slot", "dialog-footer");
    expect(footer).toHaveClass("flex", "flex-wrap", "justify-end", "gap-2");
    expect(footer.className).not.toMatch(
      /bg-accent|bg-muted|border-t|-mx-4|-mb-4|rounded-b|\bp-4\b|flex-col-reverse/,
    );
  });

  it("showCloseButton acrescenta um 'Fechar' que fecha o diálogo", async () => {
    const onOpenChange = vi.fn();
    view({
      onOpenChange,
      showCloseButton: false,
      footer: <DialogFooter showCloseButton>Ações</DialogFooter>,
    });

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });
});

describe("Dialog — o toast fica acima do véu e do painel (risco 7)", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("a lista de toasts declara um z-index maior que o do véu e o do painel", async () => {
    render(
      <MotionTree>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Cancelar solicitação</DialogTitle>
            <DialogDescription>O motivo fica na linha do tempo.</DialogDescription>
          </DialogContent>
        </Dialog>
        <Toaster />
      </MotionTree>,
    );
    act(() => {
      toast.error("Não foi possível cancelar.");
    });
    await waitFor(() =>
      expect(document.querySelector("[data-sonner-toaster]")).not.toBeNull(),
    );

    const z = (selector: string): number => {
      const match = /(?:^|\s)z-(\d+)!?(?=\s|$)/.exec(
        element(selector).getAttribute("class") ?? "",
      );
      if (!match) throw new Error(`${selector} sem z-index declarado`);
      return Number(match[1]);
    };
    expect(z("[data-sonner-toaster]")).toBeGreaterThan(z(OVERLAY));
    expect(z("[data-sonner-toaster]")).toBeGreaterThan(z(POPUP));
  });
});

describe("DialogContent — entrada (Motion)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o painel sobe 8px com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    view();

    const start = await first;
    expect(translateOf(start.transform ?? "", "Y")).toEqual({
      value: 8,
      unit: "px",
    });
    expect(start.opacity).toBe("0");
    await waitFor(() => {
      expect(element(POPUP).style.transform).toBe("none");
      expect(element(POPUP).style.opacity).toBe("1");
    });
  });

  it("o véu entra em fade", async () => {
    restoreMedia = stubReducedMotion(false);
    const first = styleOnInsert(OVERLAY, ["opacity"]);
    view();

    expect((await first).opacity).toBe("0");
    await waitFor(() => expect(element(OVERLAY).style.opacity).toBe("1"));
  });

  it("com movimento reduzido: só o fade, sem deslocamento (painel e véu)", async () => {
    restoreMedia = stubReducedMotion(true);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    view();

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
    await waitFor(() => expect(element(OVERLAY).style.opacity).toBe("1"));
  });
});
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/dialog.test.tsx`
Expected: FAIL (por exemplo `expected ... to have class "bg-card"`, "o véu ... bg-scrim", "Unable to find an accessible element with the role button and name Fechar" no caso do tooltip por falta do `aria-label`, e `translateY(8px)` ausente); `showCloseButton={false}` e Esc podem passar já.

- [ ] **Step 7: Implementar a casca**

Substituir `src/components/ui/dialog.tsx` inteiro por:

```tsx
"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import type * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { dialogMotion, overlayMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

// O véu e o painel são do Motion (library-docs §23), como no Sheet: o `render` do Base UI recebe o
// estado, e o `m.div` vai ao alvo aberto ou fechado (presets de src/lib/motion.ts). A saída leva
// opacidade: é por ela que o Base UI espera a animação antes de desmontar. Com movimento reduzido, só um
// fade curto. Sem classes de transição de CSS (`animate-in`, `zoom-in`): elas correriam atrás do Motion.
// O véu é o `--scrim` (.45, SC-D9) e não desfoca o fundo.
function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  const reduce = usePrefersReducedMotion();
  const preset = overlayMotion(reduce);
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-scrim supports-backdrop-filter:backdrop-blur-none",
        className,
      )}
      {...props}
      render={(backdropProps, state) => (
        <m.div
          {...(backdropProps as HTMLMotionProps<"div">)}
          initial={preset.initial}
          animate={state.open ? preset.open : preset.closed}
        />
      )}
    />
  );
}

// A casca global (SF-E15): painel `--card`, raio 32, padding 24, gap 18, a sombra do token e o anel de
// 1px (no escuro o painel fica a 1,28:1 contra o véu: quem o separa é a sombra e o anel). De 860 (`md:`)
// em diante, 480 de largura centrado pelas propriedades `top`/`left` e `translate` do Tailwind (o
// `translate` não conflita com o `transform` do Motion); abaixo, preso a 12px das bordas embaixo. A
// altura máxima é em `dvh` (nunca `vh`) com rolagem interna, e a única coluna do grid é `minmax(0,1fr)`
// para uma URL longa não alargar o painel. Com o X, o cabeçalho reserva o espaço dele.
const CONTENT_CLASS =
  "fixed inset-x-3 bottom-3 z-50 grid max-h-[calc(100dvh-24px)] grid-cols-[minmax(0,1fr)] gap-[18px] overflow-y-auto overscroll-contain rounded-[32px] bg-card p-6 text-sm text-card-foreground shadow-dialog ring-1 ring-foreground/10 outline-none md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[480px] md:-translate-x-1/2 md:-translate-y-1/2";
const WITH_CLOSE_CLASS = "[&_[data-slot=dialog-header]]:pr-10";

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean;
}) {
  const reduce = usePrefersReducedMotion();
  const preset = dialogMotion(reduce);
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          CONTENT_CLASS,
          showCloseButton && WITH_CLOSE_CLASS,
          className,
        )}
        {...props}
        render={(popupProps, state) => (
          <m.div
            {...(popupProps as HTMLMotionProps<"div">)}
            initial={preset.initial}
            animate={state.open ? preset.open : preset.closed}
          />
        )}
      >
        {children}
        {showCloseButton && (
          <Tooltip>
            <TooltipTrigger
              render={
                <DialogPrimitive.Close
                  data-slot="dialog-close"
                  render={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Fechar"
                      className="absolute top-4 right-4"
                    />
                  }
                />
              }
            >
              <XIcon aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="bottom">Fechar</TooltipContent>
          </Tooltip>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

// Sem a faixa de antes (`border-t bg-accent/50`, P83): o painel e o rodapé são o mesmo fundo; os botões
// ficam à direita com gap 8 (`pill-dialog`, 48) e quebram para a linha de baixo se o rótulo não couber.
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-wrap justify-end gap-2", className)}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close
          render={<Button variant="accent" size="pill-dialog" />}
        >
          Fechar
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-[26px] leading-[normal] font-black tracking-[-0.02em] break-words",
        className,
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-[15px] leading-[1.5] break-words text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
```

Nota para quem executa: se o caso do tooltip falhar por causa do aninhamento `TooltipTrigger` → `DialogPrimitive.Close` → `Button`, inverter a ordem (`DialogPrimitive.Close` por fora, com `render={<TooltipTrigger render={<Button … />}>…</TooltipTrigger>}`); o contrato do teste (nome "Fechar", tooltip "Fechar", clique fecha) não muda.

- [ ] **Step 8: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/dialog.test.tsx src/components/ui/ptBrLabels.test.tsx src/components/ui/touchTargets.test.tsx src/app/motionUsage.test.ts src/app/rawColors.test.ts src/app/mutedBackground.test.ts`
Expected: PASS. (O caso do toast só passa depois do Step 11; se rodar agora, ele falha com "sem z-index declarado": é esperado e é o vermelho do passo seguinte.)

- [ ] **Step 9: Teste do z-index do toast (falha)**

Em `src/components/ui/sonner.test.tsx`, dentro do `describe("Toaster", ...)`, logo depois do caso "a região se chama 'Notificações'", acrescentar:

```tsx
  it("a lista declara z-100: fica acima do véu e do painel do Dialog (z-50), que preso embaixo cobriria o toast", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    expect(toaster()).toHaveClass("z-100!");
  });
```

- [ ] **Step 10: Rodar e ver falhar**

Run: `bunx vitest run src/components/ui/sonner.test.tsx src/components/ui/dialog.test.tsx`
Expected: FAIL: `expected ... to have class "z-100!"` e, no `dialog.test.tsx`, "sem z-index declarado".

- [ ] **Step 11: Implementar o z-index do toast**

Em `src/components/ui/sonner.tsx`, com Edit:

`old_string`: `      className="toaster group"`
`new_string`: `      className="toaster group z-100!"`

E, no comentário do topo, acrescentar uma linha: `old_string`: `// por isso as propriedades que ele também declara levam `!`. As cores vêm das variáveis `--normal-*` do` e `new_string`: 
```
// por isso as propriedades que ele também declara levam `!`. O `z-100!` da lista é o que põe o toast acima do
// véu e do painel do Dialog (`z-50`, SF-E15): o diálogo preso embaixo a 12px cobriria o toast a 24px do fundo.
// As cores vêm das variáveis `--normal-*` do
```

- [ ] **Step 12: Rodar e ver passar**

Run: `bunx vitest run src/components/ui/sonner.test.tsx src/components/ui/dialog.test.tsx`
Expected: PASS.

- [ ] **Step 13: O guarda de contraste deixa de medir o rodapé do diálogo**

O rodapé não tem mais fundo (`bg-accent/50` saiu): o guarda não tem o que ler. Em `src/app/themeContrast.test.ts`, com Edit, cinco remoções e dois ajustes de comentário (a sobreposição dos botões sobre o fundo do diálogo já é medida em `--card`, que as listas já têm):

1. Remover a linha `import { DialogFooter } from "@/components/ui/dialog";`.
2. Remover a linha `const DIALOG_FOOTER = slotClasses(createElement(DialogFooter), "dialog-footer");`.
3. No objeto `UNDER`, remover a entrada:
```ts
  "rodapé do DialogFooter": (selector: string) =>
    paint(
      fillIn(DIALOG_FOOTER, selector, ""),
      selector,
      solid(readToken(css, selector, "popover"), "popover"),
    ),
```
4. Em `DESTRUCTIVE_BUTTON_SURFACES`, remover a linha `  "rodapé do DialogFooter",`.
5. Em `STATE_CASES`, remover os dois casos:
```ts
  {
    name: "Button outline no hover, sobre o rodapé do DialogFooter (o Cancelar dos diálogos)",
    classes: OUTLINE,
    state: "hover:",
    under: "rodapé do DialogFooter",
    belowFloor: [":root"],
  },
```
e
```ts
  {
    name: "rodapé do DialogFooter, dentro do diálogo",
    classes: DIALOG_FOOTER,
    state: null,
    under: "--popover",
    belowFloor: [".dark"],
  },
```
6. Comentário do `UNDER`: trocar ``Os rodapés são o fundo\n * do `CardFooter` (sobre o card) e do `DialogFooter` (sobre o popover), com o token e o alfa lidos\n * da classe de cada um.`` por ``O rodapé é o fundo\n * do `CardFooter` (sobre o card), com o token e o alfa lidos da classe dele; o `DialogFooter` não tem\n * fundo desde o Dialog global (SF-E15).``
7. Comentário de `destructiveButtonAlphas`: trocar ``e sobre o card ou o\n * diálogo (`popover` tem o valor do card) e, no `DialogFooter` e no `CardFooter`, sobre o fundo do\n * rodapé composto no popover e no card (o alfa do rodapé sai da classe dele).`` por ``e sobre o card ou o\n * diálogo (`popover` tem o valor do card) e, no `CardFooter`, sobre o fundo do rodapé composto no\n * card (o alfa do rodapé sai da classe dele).``

(Se o `bun run check-types` ou o Biome acusar import ou constante sem uso depois disso, remover o que sobrou: `slotClasses` e `createElement` continuam usados pelo `CARD_FOOTER`.)

- [ ] **Step 14: Rodar os guardas e os consumidores do Dialog**

Run: `bunx vitest run src/app/themeContrast.test.ts src/components/ui src/components/admin src/components/solicitacoes src/components/passagens/CorrectionForm.test.tsx test/uiRegistryDoc.test.ts`
Expected: PASS. Os consumidores (`ConfirmDialog`, `EditDialog`, `PasswordResetLinkButton`, `CancelRequestDialog`, `NewRequestDialog`, `DeleteCommentButton`, os `*RowActions`) seguem verdes sem mudar asserção: eles procuram o diálogo por papel e nome, o "Fechar" por papel e nome (agora pelo `aria-label`) e nenhum fixa a classe da casca antiga.

- [ ] **Step 15: Atualizar o `ui-registry.md` (mesmo commit)**

Com a ferramenta Edit em `.context/ui-registry.md`:

Entrada `### Dialog`:
1. `old_string`: ``(botão `Fechar` `sr-only` com `size="icon-sm"`, 44px no celular; `showCloseButton={false}` o remove)``
   `new_string`: ``(a casca global, SF-E15: painel `bg-card` de raio 32, padding 24, gap 18, `shadow-dialog` e `ring-1 ring-foreground/10`; 480 centrado de 860 (`md:`) em diante e, abaixo, preso a 12px das bordas embaixo com `max-h-[calc(100dvh-24px)]`, `overflow-y-auto` e coluna `minmax(0,1fr)`; o véu é o `bg-scrim` sem desfoque, animado pelo `overlayMotion`, e o painel pelo `dialogMotion` (sobe 8px com fade; só fade com movimento reduzido), ambos por `m` com o ramo reduzido; o X é um `Button ghost icon-sm` com `aria-label` "Fechar" e tooltip "Fechar", 44px no celular, e o cabeçalho reserva o espaço dele; `showCloseButton={false}` o remove)``
2. `old_string`: ``, `DialogFooter` (`showCloseButton` acrescenta um "Fechar" `outline`)``
   `new_string`: ``, `DialogFooter` (sem faixa: botões à direita, gap 8, quebram se não couberem; os botões são `pill-dialog` de 48; `showCloseButton` acrescenta um "Fechar" `accent` `pill-dialog`)``
3. `old_string`:
   ```
   - **Usa:** `Button`; tokens `popover`, `accent`.
   - **Histórico:** 2026-11-21 — `shadcn add dialog`
   ```
   `new_string`:
   ```
   - **Usa:** `Button`, `Tooltip`, `dialogMotion`, `overlayMotion`, `usePrefersReducedMotion`; tokens `card`, `scrim`, `shadow-dialog`, `muted-foreground`.
   - **Histórico:** 2026-11-21 — `shadcn add dialog`
   ```
4. `old_string`: ``(era `bg-muted/50`; o `popover` tem o valor do card e o rodapé não se separava).``
   `new_string`: ``(era `bg-muted/50`; o `popover` tem o valor do card e o rodapé não se separava). 2026-12-02 — Solicitação refeita (Task 6, SF-E15): a casca global para todo diálogo do app (raio 32, 480 centrado, preso embaixo no celular com altura máxima e rolagem, `shadow-dialog` e o anel de 1px), véu `bg-scrim` sem desfoque e movimento pelo Motion (`dialogMotion`, `overlayMotion`; saem as classes `animate-in`), título Satoshi 900 de 26 e descrição de 15, o X com `aria-label` e tooltip "Fechar" (fecha a P47) e o rodapé sem a faixa `bg-accent/50` (o teste da P83 vira "rodapé sem faixa" e o guarda de contraste do rodapé sai). As exportações e o `showCloseButton` seguem; os consumidores ajustam na Task 7. Os pares de Passagens, Passagem de turno, Início e Solicitações e a legibilidade do admin rodam de novo no passe de pixel.``

Entrada `### Sonner (Toaster)`: `old_string`: `Desvio declarado: pelo CSS do sonner, não por Motion.` · `new_string`: `Desvio declarado: pelo CSS do sonner, não por Motion. 2026-12-02 — Solicitação refeita (Task 6): a lista declara `z-100!` (o sonner já trazia 999999999; agora é explícito e testado) para ficar acima do véu e do painel do Dialog global (`z-50`), que preso embaixo a 12px cobriria o toast a 24px do fundo.`

Conferir: `bunx vitest run test/uiRegistryDoc.test.ts` · Expected: PASS.

- [ ] **Step 16: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erro. O `check-types` exige as Tasks 3 e 4 (o `Button` com `accent` e `pill-dialog`). Se o Biome acusar a formatação ou a ordem das importações (por exemplo a linha longa do `DialogDescription` no teste), `bun run format` e conferir de novo.

- [ ] **Step 17: Commit**

Gravar com a ferramenta Write `.git/sdd/visual-solicitacao-detalhe/msg-task-6.txt`:

```
feat(ui): Dialog global com a casca nova e o X com tooltip

A casca da SF-E15 para todo diálogo do app: painel de raio 32 em --card
com padding 24 e gap 18, sombra e anel, 480 centrado de 860 em diante e
preso embaixo a 12px das bordas no celular, com altura máxima em dvh e
rolagem interna. Véu bg-scrim sem desfoque; entrada pelo Motion
(dialogMotion novo: sobe 8px com fade, só fade com movimento reduzido).
Título Satoshi 900 de 26, rodapé sem a faixa, X com aria-label e tooltip
"Fechar" (fecha a P47) e o toast com z-index declarado acima do painel.
O guarda de contraste do rodapé do diálogo sai junto com o fundo dele.
Os consumidores ajustam na tarefa seguinte. ui-registry atualizado.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/lib/motion.ts src/lib/motion.test.ts src/components/ui/dialog.tsx src/components/ui/dialog.test.tsx src/components/ui/sonner.tsx src/components/ui/sonner.test.tsx src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-6.txt`
Expected: commit criado; hooks passam. Registrar no relatório do passe de pixel: o Dialog é peça verificada no pixel, então os pares das telas donas (Passagens, Passagem de turno, Início, Solicitações) rodam de novo, e a legibilidade mede o admin com o `EditDialog` e o `ConfirmDialog` abertos.

> **Nota da montagem:** a tarefa também depende da Task 3 (`shadow-dialog`). Acrescente ao Step 6 dois casos que provam o aninhamento do X (`TooltipTrigger > DialogPrimitive.Close > Button`): clicar no X fecha o diálogo (`onOpenChange(false)`), e focar o X mostra o tooltip "Fechar". Se algum falhar, aplique o plano B do próprio rascunho (inverter a ordem do aninhamento) antes do commit.

---

### Task 7: Consumidores do Dialog (a pílula de 48 e a casca nova nas telas que já usam o Dialog)

**Spec:** §6.5, §6.3, SF-E15, SF-E19, SF-D1, SF-E7 · **Redator:** R4 · **Depende de:** Task 1, Task 4, Task 6

**Files:**
- Modify: `src/components/admin/ConfirmDialog.tsx` (prop `confirmVariant`; os dois botões em `size="pill-dialog"`; o "Voltar" vira `accent` só com `danger-solid`)
- Modify: `src/components/admin/team/PasswordResetLinkButton.tsx` ("Copiar link" e "Compartilhar" em `pill-dialog`; o corpo com `min-w-0` para a URL longa)
- Modify: `src/components/passagens/CorrectionForm.tsx` (o diálogo "Descartar a correção?": os dois botões em `pill-dialog`, variantes de hoje)
- Modify: `src/components/solicitacoes/CancelReasonForm.tsx` (o arquivo da Task 1: os dois botões do rodapé em `pill-dialog`, variantes de hoje; a pele nova do formulário é da Task 12)
- Modify: `src/components/solicitacoes/NewRequestDialog.tsx` (sai o `className` do `DialogContent`: a casca nova dá largura, altura máxima e rolagem)
- Sem mudança de código: `src/components/admin/EditDialog.tsx` (não tem rodapé próprio: a casca nova vale e os botões moram nos formulários filhos, que o criar do cadastro também usa; fica o teste)
- Modify: `.context/ui-registry.md` (as seis entradas, pelo `registry.mjs` e por Edit)
- Test: `src/components/admin/ConfirmDialog.test.tsx`, `src/components/admin/EditDialog.test.tsx`, `src/components/admin/team/PasswordResetLinkButton.test.tsx`, `src/components/passagens/CorrectionForm.test.tsx`, `src/components/solicitacoes/CancelRequestDialog.test.tsx`, `src/components/solicitacoes/NewRequestDialog.test.tsx`

**Interfaces:**
- Consumes: `Button` com `size="pill-dialog"` (h-12, `px-5`, Satoshi 700 15, `border-0`) e as variantes `danger-solid` (`bg-danger-foreground`) e `accent` (`bg-accent`) (Task 4); a casca do `ui/dialog.tsx` (painel `max-h-[calc(100dvh-24px)]` com `overflow-y-auto`, X "Fechar" com tooltip, rodapé sem faixa) (Task 6); `CancelReasonForm` com o rodapé do formulário de hoje (Task 1).
- Produces: `ConfirmDialog` com `confirmVariant?: "destructive" | "danger-solid"` (sem ela, o comportamento de hoje, inclusive o `destructive?: boolean`; com ela, ela vence o `destructive`); a Task 15 usa `confirmVariant="danger-solid"` no `DeleteCommentButton`. Os outros quatro consumidores não exportam nada novo.

**Testes existentes que mudam:** nenhum quebra (os seis arquivos procuram botão e diálogo por papel e nome, e as classes de hoje nos botões não são conferidas). `grep -rl "ConfirmDialog\|EditDialog\|PasswordResetLinkButton\|CancelRequestDialog\|NewRequestDialog" src --include=*.test.tsx` dá os seis mais `NewHandover.requests.test.tsx`, que só abre o `NewRequestDialog` e roda no passo 13. O teste que fixa o rodapé com faixa (`ui/dialog.test.tsx`, P83) é da Task 6, não daqui.

- [ ] **Step 1: Teste do `ConfirmDialog` (a variante e a pílula de 48)**

Em `src/components/admin/ConfirmDialog.test.tsx`, primeiro o `setup` aceita a prop nova (Edit):

```tsx
// old_string
  props: { cancelLabel?: string; destructive?: boolean } = {},
// new_string
  props: {
    cancelLabel?: string;
    destructive?: boolean;
    confirmVariant?: "destructive" | "danger-solid";
  } = {},
```

Depois os testes novos entram antes do último teste do arquivo (Edit na linha de abertura dele):

```tsx
// old_string
  it("Esc fecha sem agir", async () => {
// new_string
  it("sem variante: os dois botões usam a pílula de 48 do diálogo e o de confirmar é o primário", async () => {
    const trigger = setup(vi.fn());
    await openDialog(trigger);

    const confirm = screen.getByRole("button", { name: "Desativar" });
    const back = screen.getByRole("button", { name: "Voltar" });

    for (const button of [confirm, back]) {
      expect(button).toHaveClass("h-12", "px-5");
    }
    expect(confirm).toHaveClass("bg-primary");
    expect(back).toHaveClass("border-input");
  });

  it("destructive (o do admin, de hoje) continua a variante suave, agora na pílula de 48", async () => {
    const trigger = setup(vi.fn(), { destructive: true });
    await openDialog(trigger);

    const confirm = screen.getByRole("button", { name: "Desativar" });
    const back = screen.getByRole("button", { name: "Voltar" });

    expect(confirm).toHaveClass("bg-destructive/10", "h-12", "px-5");
    expect(confirm).not.toHaveClass("bg-danger-foreground");
    expect(back).toHaveClass("border", "border-input", "h-12", "px-5");
  });

  it("confirmVariant danger-solid pinta o confirmar de sólido e troca o Voltar para accent", async () => {
    const trigger = setup(vi.fn(), { confirmVariant: "danger-solid" });
    await openDialog(trigger);

    const confirm = screen.getByRole("button", { name: "Desativar" });
    const back = screen.getByRole("button", { name: "Voltar" });

    expect(confirm).toHaveClass("bg-danger-foreground", "h-12", "px-5");
    expect(confirm).not.toHaveClass("bg-destructive/10");
    expect(back).toHaveClass("bg-accent", "h-12", "px-5");
    expect(back).not.toHaveClass("border-input");
  });

  it.each([
    [{ destructive: true, confirmVariant: "danger-solid" }, "bg-danger-foreground"],
    [{ destructive: false, confirmVariant: "destructive" }, "bg-destructive/10"],
  ] as const)("confirmVariant vence o destructive (%j)", async (props, expected) => {
    const trigger = setup(vi.fn(), props);
    await openDialog(trigger);

    expect(screen.getByRole("button", { name: "Desativar" })).toHaveClass(
      expected,
    );
  });

  it("danger-solid: a falha fica no diálogo, a ação roda uma vez e dá para tentar de novo", async () => {
    const onConfirm = vi
      .fn()
      .mockResolvedValueOnce(fail("INTERNAL", "Não foi possível concluir."))
      .mockResolvedValueOnce(ok());
    const trigger = setup(onConfirm, { confirmVariant: "danger-solid" });
    const dialog = await openDialog(trigger);

    await userEvent.click(screen.getByRole("button", { name: "Desativar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir.",
    );
    expect(dialog).toBeInTheDocument();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Desativar" })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Desativar" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("danger-solid: enquanto a ação roda os dois botões ficam travados e o clique duplo não repete", async () => {
    let finish: (value: ReturnType<typeof ok>) => void = () => {};
    const onConfirm = vi.fn(
      () =>
        new Promise<ReturnType<typeof ok>>((resolve) => {
          finish = resolve;
        }),
    );
    const trigger = setup(onConfirm, { confirmVariant: "danger-solid" });
    await openDialog(trigger);

    const confirm = screen.getByRole("button", { name: "Desativar" });
    await userEvent.click(confirm);
    await userEvent.click(confirm);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(confirm).toBeDisabled();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();

    finish(ok());
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("Esc fecha sem agir", async () => {
```

- [ ] **Step 2: Teste do `PasswordResetLinkButton` (pílula de 48 e a URL longa)**

Em `src/components/admin/team/PasswordResetLinkButton.test.tsx`, antes do teste "fechar o diálogo descarta o link" (Edit na linha de abertura dele):

```tsx
// old_string
  it("fechar o diálogo descarta o link: gerar de novo chama a action outra vez", async () => {
// new_string
  it("'Copiar link' e 'Compartilhar' usam a pílula de 48 do diálogo, com as variantes de hoje", async () => {
    defineNavigator("share", mocks.share);
    const { user } = renderButton();
    await user.click(screen.getByRole("button", GENERATE));

    const copy = await screen.findByRole("button", { name: "Copiar link" });
    const share = await screen.findByRole("button", { name: "Compartilhar" });

    expect(copy).toHaveClass("h-12", "px-5", "bg-primary");
    expect(share).toHaveClass("h-12", "px-5", "border", "border-input");
  });

  it("link comprido (600 caracteres sem espaço) fica inteiro no campo e o corpo do diálogo pode encolher", async () => {
    const longUrl = `https://closery.example.test/redefinir-senha#token=${"a".repeat(600)}`;
    mocks.createPasswordResetLinkAction.mockResolvedValue({
      ok: true,
      url: longUrl,
      expiresAt: EXPIRES_AT,
    });
    const { user } = renderButton();
    await user.click(screen.getByRole("button", GENERATE));

    const field = await screen.findByLabelText("Link para copiar");

    expect(field).toHaveValue(longUrl);
    // Sem o `min-w-0` o filho da grade do painel cresce até o tamanho do texto e o diálogo rola na horizontal.
    expect(field.parentElement).toHaveClass("min-w-0");
  });

  it("fechar o diálogo descarta o link: gerar de novo chama a action outra vez", async () => {
```

- [ ] **Step 3: Teste do `CorrectionForm` (o diálogo de descartar)**

Em `src/components/passagens/CorrectionForm.test.tsx`, dentro do `describe("CorrectionForm: Cancelar")`, antes do teste "Descartar correção navega para o resumo" (Edit):

```tsx
// old_string
  it("Descartar correção navega para o resumo", async () => {
// new_string
  it("o diálogo de descartar usa a pílula de 48 e mantém as variantes de hoje (outline e destrutiva)", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());

    const keep = await screen.findByRole("button", {
      name: "Continuar corrigindo",
    });
    const discard = screen.getByRole("button", { name: "Descartar correção" });

    expect(keep).toHaveClass("h-12", "px-5", "border", "border-input");
    expect(discard).toHaveClass("h-12", "px-5", "bg-destructive/10");
  });

  it("Descartar correção navega para o resumo", async () => {
```

- [ ] **Step 4: Teste do `CancelRequestDialog` (o rodapé do formulário)**

Em `src/components/solicitacoes/CancelRequestDialog.test.tsx`, antes do teste "sem motivo: erro no campo e a action não é chamada" (Edit). O teste vale com o rodapé onde estiver (o `CancelReasonForm` da Task 1 monta dentro do diálogo):

```tsx
// old_string
  it("sem motivo: erro no campo e a action não é chamada", async () => {
// new_string
  // Só o tamanho: a variante e o gatilho mudam nas Tasks 12 e 13 (accent e danger-solid; danger-soft), e este
  // caso continua valendo nelas (os dois botões do rodapé seguem em `pill-dialog`).
  it("os botões do rodapé usam a pílula de 48 (pill-dialog)", async () => {
    render(<CancelRequestDialog requestId={ID} from="in_transit" />);
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Cancelar solicitação",
    });

    expect(within(dialog).getByRole("button", { name: "Voltar" })).toHaveClass(
      "h-12",
      "px-5",
    );
    expect(confirm(dialog)).toHaveClass("h-12", "px-5");
  });

  it("sem motivo: erro no campo e a action não é chamada", async () => {
```

- [ ] **Step 5: Teste do `NewRequestDialog` (só a casca, SF-D1 e SF-E19)**

Em `src/components/solicitacoes/NewRequestDialog.test.tsx`, antes do teste "sucesso: fecha o diálogo e mostra o toast" (Edit):

```tsx
// old_string
  it("sucesso: fecha o diálogo e mostra o toast 'Solicitação criada.'", async () => {
// new_string
  it("a casca é a do Dialog global: o conteúdo não leva largura nem altura próprias", async () => {
    setup();
    await userEvent.click(trigger());

    const content = dialog();

    expect(content.className).not.toContain("sm:max-w-lg");
    expect(content.className).not.toContain("100dvh-2rem");
    // O que prende o painel a 12px das bordas e rola por dentro vem da casca (a altura do teclado virtual).
    expect(content).toHaveClass("max-h-[calc(100dvh-24px)]", "overflow-y-auto");
  });

  it("sucesso: fecha o diálogo e mostra o toast 'Solicitação criada.'", async () => {
```

- [ ] **Step 6: Teste do `EditDialog` (o X com tooltip, P47)**

Em `src/components/admin/EditDialog.test.tsx` (sem código novo no componente: o teste prova a casca nova numa tela do admin). Os imports:

```tsx
// old_string
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { EditDialog } from "./EditDialog";
// new_string
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { MotionTree } from "../../../test/motion";
import { EditDialog } from "./EditDialog";

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}
```

E o teste, depois do "o botão 'Fechar' fecha sem salvar" (Edit na abertura do teste seguinte):

```tsx
// old_string
  it("ao abrir de novo o formulário volta ao valor salvo", async () => {
// new_string
  it("o X é o 'Fechar' do Dialog global e mostra o tooltip 'Fechar' (P47)", async () => {
    render(
      <MotionTree>
        <TooltipProvider>
          <EditDialog title="Editar setor" name="Almoxarifado">
            {() => <p>Formulário</p>}
          </EditDialog>
        </TooltipProvider>
      </MotionTree>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Editar Almoxarifado" }),
    );
    await screen.findByRole("dialog", { name: "Editar setor" });

    hover(screen.getByRole("button", { name: "Fechar" }));

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Fechar"),
    );
  });

  it("nome de 80 caracteres sem espaço entra inteiro na descrição do diálogo", async () => {
    const longName = "A".repeat(80);
    render(
      <EditDialog title="Editar setor" name={longName}>
        {() => <p>Formulário</p>}
      </EditDialog>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: `Editar ${longName}` }),
    );

    const dialog = await screen.findByRole("dialog", { name: "Editar setor" });

    expect(dialog).toHaveAccessibleDescription(longName);
  });

  it("ao abrir de novo o formulário volta ao valor salvo", async () => {
```

- [ ] **Step 7: Rodar e ver falhar**

Run: `bunx vitest run src/components/admin/ConfirmDialog.test.tsx src/components/admin/team/PasswordResetLinkButton.test.tsx src/components/passagens/CorrectionForm.test.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/NewRequestDialog.test.tsx src/components/admin/EditDialog.test.tsx`
Expected: FAIL nos testes novos de classe: "Expected the element to have class: h-12 px-5" (ConfirmDialog, PasswordResetLinkButton, CorrectionForm, CancelRequestDialog); "Expected the element to have class: bg-danger-foreground" e "bg-accent" (as duas variantes do ConfirmDialog); `expect(received).not.toContain("sm:max-w-lg")` (NewRequestDialog); "min-w-0" (PasswordResetLinkButton). Os dois testes novos do `EditDialog` já passam (a casca é da Task 6): eles prendem o comportamento. Os testes de hoje continuam verdes.

- [ ] **Step 8: Implementar o `ConfirmDialog`**

Arquivo inteiro de `src/components/admin/ConfirmDialog.tsx` (Write):

```tsx
"use client";

import { type ReactElement, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import {
  type AdminResult,
  fail,
  INTERNAL_ERROR_MESSAGE,
} from "@/features/admin/result";

// Confirmação de ação sem volta fácil. Só fecha no sucesso: se o servidor
// recusar, a mensagem aparece aqui dentro e a pessoa decide o que fazer.
// `confirmVariant` escolhe a pele do botão de confirmar: sem ela vale o
// `destructive` de hoje (o admin, SC-D4: o `--danger` só existe em Solicitações);
// `danger-solid` é o vermelho sólido do "Apagar comentário" e leva o "Voltar" em
// `accent` (SF-E7). Os dois botões são a pílula de 48 do diálogo (SF-E15).
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  cancelLabel = "Voltar",
  destructive = false,
  confirmVariant,
  onConfirm,
}: {
  trigger: ReactElement;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  confirmVariant?: "destructive" | "danger-solid";
  onConfirm: () => Promise<AdminResult>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmButtonVariant =
    confirmVariant ?? (destructive ? "destructive" : "default");
  const cancelButtonVariant =
    confirmVariant === "danger-solid" ? "accent" : "outline";

  function handleOpenChange(next: boolean) {
    if (pending) return;
    if (next) setError(null);
    setOpen(next);
  }

  async function handleConfirm() {
    if (pending) return;
    setPending(true);
    setError(null);
    let result: AdminResult;
    try {
      result = await onConfirm();
    } catch {
      result = fail("INTERNAL", INTERNAL_ERROR_MESSAGE);
    }
    setPending(false);
    if (result.ok) {
      setOpen(false);
    } else {
      setError(result.message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <FieldError>{error}</FieldError>
        <DialogFooter>
          <DialogClose
            disabled={pending}
            render={
              <Button
                type="button"
                variant={cancelButtonVariant}
                size="pill-dialog"
                className={cancelButtonVariant === "outline" ? "border" : undefined}
              />
            }
          >
            {cancelLabel}
          </DialogClose>
          <Button
            type="button"
            variant={confirmButtonVariant}
            size="pill-dialog"
            disabled={pending}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 9: Implementar o `PasswordResetLinkButton`**

Dois Edits em `src/components/admin/team/PasswordResetLinkButton.tsx`:

```tsx
// old_string
    <div className="flex flex-col gap-4">
      <Input
// new_string
    <div className="flex min-w-0 flex-col gap-4">
      <Input
```

```tsx
// old_string
        <Button type="button" onClick={copy}>
          Copiar link
        </Button>
        {canShare && (
          <Button type="button" variant="outline" onClick={share}>
            Compartilhar
          </Button>
        )}
// new_string
        <Button type="button" size="pill-dialog" onClick={copy}>
          Copiar link
        </Button>
        {canShare && (
          <Button
            type="button"
            variant="outline"
            size="pill-dialog"
            className="border"
            onClick={share}
          >
            Compartilhar
          </Button>
        )}
```

- [ ] **Step 10: Implementar o diálogo de descartar do `CorrectionForm`**

Edit em `src/components/passagens/CorrectionForm.tsx`:

```tsx
// old_string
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
// new_string
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="pill-dialog"
                  className="border"
                />
              }
            >
              Continuar corrigindo
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              size="pill-dialog"
              disabled={pending}
              onClick={() => router.push(backHref)}
            >
              Descartar correção
            </Button>
```

- [ ] **Step 11: Implementar o rodapé do `CancelReasonForm`**

O `CancelReasonForm.tsx` é o da Task 1 (o formulário de hoje do `CancelRequestDialog`, com o `onCancel` no "Voltar"). Confirme que cada fragmento aparece uma vez só: `grep -c 'variant="outline"' src/components/solicitacoes/CancelReasonForm.tsx` (esperado 1) e `grep -c '<Button type="submit" variant="destructive" disabled={pending}>' src/components/solicitacoes/CancelReasonForm.tsx` (esperado 1). Dois Edits:

```tsx
// old_string
variant="outline"
// new_string
variant="outline"
              size="pill-dialog"
              className="border"
```

```tsx
// old_string
<Button type="submit" variant="destructive" disabled={pending}>
// new_string
<Button
              type="submit"
              variant="destructive"
              size="pill-dialog"
              disabled={pending}
            >
```

O `bunx biome format --write` do passo 14 acerta a indentação.

- [ ] **Step 12: Implementar o `NewRequestDialog` (só a casca, SF-D1)**

Edit em `src/components/solicitacoes/NewRequestDialog.tsx`:

```tsx
// old_string
      <DialogContent
        showCloseButton={false}
        finalFocus={trigger === "hero" ? heroRef : undefined}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
// new_string
      <DialogContent
        showCloseButton={false}
        finalFocus={trigger === "hero" ? heroRef : undefined}
      >
```

O formulário, o texto e o rodapé do `RequestForm` ficam como estão (o desenho não chegou). O foco devolvido ao gatilho e a altura do teclado virtual a 390 são conferidos no E2E da Task 20.

- [ ] **Step 13: Rodar e ver passar (os seis e quem importa os componentes)**

Run: `bunx vitest run src/components/admin src/components/passagens/CorrectionForm.test.tsx src/components/passagens/NewHandover.requests.test.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/NewRequestDialog.test.tsx src/components/solicitacoes/DeleteCommentButton.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx`
Expected: PASS (os testes novos e os de hoje, inclusive os 10 do `CancelRequestDialog` e os 54 do `CorrectionForm`).

- [ ] **Step 14: Formatar, tipos, lint e guardas**

Run: `bunx biome format --write src/components/admin/ConfirmDialog.tsx src/components/admin/EditDialog.test.tsx src/components/admin/ConfirmDialog.test.tsx src/components/admin/team/PasswordResetLinkButton.tsx src/components/admin/team/PasswordResetLinkButton.test.tsx src/components/passagens/CorrectionForm.tsx src/components/passagens/CorrectionForm.test.tsx src/components/solicitacoes/CancelReasonForm.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/NewRequestDialog.tsx src/components/solicitacoes/NewRequestDialog.test.tsx`
Run: `bun run check-types && bun run lint`
Run: `bunx vitest run src/app/rawColors.test.ts src/app/mutedBackground.test.ts src/app/motionUsage.test.ts`
Expected: tudo verde (nenhuma cor crua, nenhum movimento novo).

- [ ] **Step 15: Registrar no `ui-registry.md` (mesmo commit)**

Pelo PowerShell (o acento vai certo; as frases não levam aspas duplas):

```powershell
node scripts/visual/registry.mjs ConfirmDialog troca '(`destructive` opcional)' '(`destructive` opcional; ou `confirmVariant`, `destructive` ou `danger-solid`, que vence o `destructive`; com `danger-solid` o Voltar fica `accent`; os dois botões em `pill-dialog`, 48)'
node scripts/visual/registry.mjs ConfirmDialog historico '2026-12-02 — Solicitação completa refeita (Task 7, SF-E15, SF-E7): prop `confirmVariant` (`destructive` ou `danger-solid`) para o Apagar comentário; os dois botões do rodapé em `pill-dialog`; o admin mantém o `destructive` e o `outline`.'
node scripts/visual/registry.mjs EditDialog historico '2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): sem mudança de código; vale a casca nova do Dialog global (raio 32, 480 centrado, preso embaixo no celular, X com tooltip Fechar, P47); os botões moram nos formulários filhos.'
node scripts/visual/registry.mjs PasswordResetLinkButton historico '2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): Copiar link e Compartilhar em `pill-dialog` (48), variantes de hoje; o corpo do diálogo com `min-w-0` para o link comprido não gerar rolagem horizontal.'
node scripts/visual/registry.mjs CorrectionForm historico '2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): o diálogo Descartar a correção? com os dois botões em `pill-dialog` (48), variantes de hoje (outline e destrutiva); nada mais muda.'
node scripts/visual/registry.mjs CancelRequestDialog historico '2026-12-02 — Solicitação completa refeita (Task 7, SF-E15): os botões do rodapé do formulário em `pill-dialog` (48), variantes de hoje; a pele nova do formulário e do gatilho vem na Task 12 e na Task 13.'
node scripts/visual/registry.mjs NewRequestDialog troca '`max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg`' 'sem classe própria de largura nem de altura: a casca do Dialog global dá os 480, o `max-h-[calc(100dvh-24px)]` e a rolagem'
node scripts/visual/registry.mjs NewRequestDialog historico '2026-12-02 — Solicitação completa refeita (Task 7, SF-D1, SF-E19): só a casca do Dialog global; sai o `max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg` do conteúdo. O formulário e o foco devolvido ao gatilho ficam como estão.'
```

Run: `bunx vitest run test/uiRegistryDoc.test.ts`
Expected: PASS. (O registro de cada componente é de arquivos que mudaram nesta tarefa; o `CancelReasonForm` ganha a própria entrada na Task 1.)

- [ ] **Step 16: Commit** — Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-7.txt`:

```
feat(ui): consumidores do Dialog global com a pílula de 48

ConfirmDialog ganha confirmVariant (destructive ou danger-solid, que vence o
destructive e troca o Voltar para accent) e os botões do rodapé do
ConfirmDialog, do link de nova senha, do descartar da correção e do cancelar
solicitação passam ao pill-dialog, com as variantes de hoje. O Nova solicitação
perde a largura e a altura próprias e fica só com a casca do Dialog global.
EditDialog não muda; o teste prova o X com tooltip (P47).

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/admin/ConfirmDialog.tsx src/components/admin/ConfirmDialog.test.tsx src/components/admin/EditDialog.test.tsx src/components/admin/team/PasswordResetLinkButton.tsx src/components/admin/team/PasswordResetLinkButton.test.tsx src/components/passagens/CorrectionForm.tsx src/components/passagens/CorrectionForm.test.tsx src/components/solicitacoes/CancelReasonForm.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/NewRequestDialog.tsx src/components/solicitacoes/NewRequestDialog.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-7.txt`

> **Nota da montagem:** o `EditDialog` não tem rodapé próprio (os botões moram nos formulários filhos, que o "Novo …" do cadastro também usa): a tarefa não muda o código dele, só o teste do X com tooltip e o registro. Os botões desses formulários seguem como estão (decisão da montagem).

---

### Task 8: Dados e puros (`createdById`, `sectorColor`, `authorId`, `statusAgeLabel`, `requestHref` com a âncora)

**Spec:** §5, SF-E10, SF-E11, SF-E13 · **Redator:** R4 · **Depende de:** nenhuma

**Files:**
- Modify: `src/features/requests/types.ts` (`RequestDetailView` ganha `sectorColor` e `createdById`; `RequestComment` ganha `authorId`)
- Modify: `src/features/requests/detail.ts` (os dois campos novos no objeto devolvido; sem consulta nova)
- Modify: `src/features/requests/comments.ts` (o `authorId` no `map`; já estava no `select`)
- Modify: `src/features/requests/stale.ts` (`statusAgeLabel`)
- Modify: `src/features/requests/urls.ts` (`requestHref` com `anchor`)
- Test: `src/features/requests/detail.test.ts`, `src/features/requests/comments.test.ts`, `src/features/requests/stale.test.ts`, `src/features/requests/urls.test.ts`, `src/components/solicitacoes/RequestComments.test.tsx` (a fixture `comment()` ganha o `authorId`)

**Interfaces:**
- Consumes: `SectorColor` (`@/features/sectors/colors`, já importado em `types.ts`); `loadSector` (`owner.color`, já devolvido); `pluralize` (`@/lib/plural`).
- Produces (nomes exatos que as Tasks 10, 11, 15 e 17 usam):
  - `RequestDetailView.createdById: string` e `RequestDetailView.sectorColor: SectorColor`
  - `RequestComment.authorId: string`
  - `export function statusAgeLabel(daysInStatus: number): string` em `src/features/requests/stale.ts` ("Mudou hoje", "1 dia neste status", "{n} dias neste status")
  - `requestHref(id: string, options?: { comments?: number; anchor?: "comentarios" }): string` em `src/features/requests/urls.ts`

**Testes existentes que mudam:** `grep -rn "RequestDetailView\|RequestComment\b" src test e2e scripts` acha só dois montadores à mão: `RequestComment` na fixture `comment()` de `src/components/solicitacoes/RequestComments.test.tsx` (ganha o `authorId`, passo 2) e nenhum de `RequestDetailView` (o detalhe só sai de `getRequestDetail`). `detail.test.ts` confere por `toMatchObject` (não por `toEqual` literal): o primeiro teste ganha os dois campos; `comments.test.ts` não tem `toEqual` das linhas. Nenhum teste de tela quebra: os campos são aditivos.

- [ ] **Step 1: Testes dos puros (`statusAgeLabel` e `requestHref`)**

Em `src/features/requests/stale.test.ts`, o import e o `describe` novo (Edits):

```ts
// old_string
import { daysInStatus, isStale, staleLabel } from "./stale";
// new_string
import { daysInStatus, isStale, staleLabel, statusAgeLabel } from "./stale";
```

```ts
// old_string
describe("staleLabel", () => {
// new_string
describe("statusAgeLabel", () => {
  it("0 dias é 'Mudou hoje'", () => {
    expect(statusAgeLabel(0)).toBe("Mudou hoje");
  });

  it("1 dia fica no singular", () => {
    expect(statusAgeLabel(1)).toBe("1 dia neste status");
  });

  it.each([
    [2, "2 dias neste status"],
    [3, "3 dias neste status"],
    [30, "30 dias neste status"],
    [1000, "1000 dias neste status"],
  ])("%i dias usa o plural", (days, expected) => {
    expect(statusAgeLabel(days)).toBe(expected);
  });

  it("número negativo ou fração abaixo de 1 nunca quebra: 'Mudou hoje'", () => {
    expect(statusAgeLabel(-1)).toBe("Mudou hoje");
    expect(statusAgeLabel(0.5)).toBe("Mudou hoje");
  });

  it("combina com o daysInStatus: 23 h 59 é hoje, 24 h exatas é 1 dia", () => {
    expect(statusAgeLabel(daysInStatus(ago(24 * HOUR - 60_000), NOW))).toBe(
      "Mudou hoje",
    );
    expect(statusAgeLabel(daysInStatus(ago(24 * HOUR), NOW))).toBe(
      "1 dia neste status",
    );
  });
});

describe("staleLabel", () => {
```

Em `src/features/requests/urls.test.ts`, dentro do `describe("requestHref")` (Edit no fim do segundo teste):

```ts
// old_string
    expect(requestHref(ID, { comments: COMMENTS_MAX_LIMIT })).toBe(
      `/solicitacoes/${ID}?comentarios=500`,
    );
  });
});
// new_string
    expect(requestHref(ID, { comments: COMMENTS_MAX_LIMIT })).toBe(
      `/solicitacoes/${ID}?comentarios=500`,
    );
  });

  it("a âncora #comentarios só entra quando pedida", () => {
    expect(requestHref(ID, { anchor: "comentarios" })).toBe(
      `/solicitacoes/${ID}#comentarios`,
    );
    expect(requestHref(ID, { anchor: undefined })).toBe(`/solicitacoes/${ID}`);
    expect(requestHref(ID, {})).toBe(`/solicitacoes/${ID}`);
  });

  it("com a âncora, a query vem antes do # e a primeira página continua sem query", () => {
    expect(requestHref(ID, { comments: 100, anchor: "comentarios" })).toBe(
      `/solicitacoes/${ID}?comentarios=100#comentarios`,
    );
    expect(
      requestHref(ID, { comments: COMMENTS_MAX_LIMIT, anchor: "comentarios" }),
    ).toBe(`/solicitacoes/${ID}?comentarios=500#comentarios`);
    expect(
      requestHref(ID, { comments: COMMENTS_PAGE_SIZE, anchor: "comentarios" }),
    ).toBe(`/solicitacoes/${ID}#comentarios`);
    expect(requestHref(ID, { comments: 0, anchor: "comentarios" })).toBe(
      `/solicitacoes/${ID}#comentarios`,
    );
  });

  it("o valor de ?comentarios= arredonda para baixo, com e sem âncora", () => {
    expect(requestHref(ID, { comments: 100.9 })).toBe(
      `/solicitacoes/${ID}?comentarios=100`,
    );
    expect(requestHref(ID, { comments: 100.9, anchor: "comentarios" })).toBe(
      `/solicitacoes/${ID}?comentarios=100#comentarios`,
    );
  });
});
```

- [ ] **Step 2: Testes dos dados (`detail`, `comments` e a fixture)**

Em `src/features/requests/detail.test.ts`, o primeiro teste confere os dois campos (Edit):

```ts
// old_string
        createdByName: "Ana Teste",
        createdAt: T0,
// new_string
        createdById: ana.id,
        createdByName: "Ana Teste",
        sectorColor: "lilac",
        createdAt: T0,
```

E os testes novos, antes do "comentários respeitam commentsLimit e trazem o total" (Edit na linha de abertura):

```ts
// old_string
    it("comentários respeitam commentsLimit e trazem o total", async () => {
// new_string
    it("sectorColor é a cor do setor dono; o admin vê a do setor da solicitação", async () => {
      const { ana, adminAuthz } = await setup();
      const carga = await insertSector(db, "Carga", { color: "pink" });
      const created = await insertRequest(db, {
        sectorId: carga.id,
        createdBy: ana.id,
      });

      const detail = await detailOf(adminAuthz, created.id);

      expect(detail).toMatchObject({
        sectorId: carga.id,
        sectorColor: "pink",
        createdById: ana.id,
      });
    });

    it("createdById é de quem criou, não de quem olha", async () => {
      const { uld, bia, anaAuthz } = await setup();
      const created = await insertRequest(db, {
        sectorId: uld.id,
        createdBy: bia.id,
      });

      const detail = await detailOf(anaAuthz, created.id);

      expect(detail.createdById).toBe(bia.id);
      expect(detail.createdById).not.toBe(anaAuthz.userId);
    });

    it("setor inativo continua legível, com a cor e o criador, e sem nenhuma ação", async () => {
      const { uld, ana, anaAuthz } = await setup();
      const created = await insertRequest(db, {
        sectorId: uld.id,
        createdBy: ana.id,
      });
      await deactivateSector(db, uld.id);

      const detail = await detailOf(anaAuthz, created.id);

      expect(detail).toMatchObject({
        sectorActive: false,
        sectorColor: "lilac",
        createdById: ana.id,
      });
      expect(detail.capabilities).toEqual({
        canView: true,
        canMove: false,
        canCancel: false,
        canComment: false,
      });
    });

    it("os comentários do detalhe trazem o authorId, e o canDelete só no próprio", async () => {
      const { uld, ana, bia, anaAuthz } = await setup();
      const created = await insertRequest(db, {
        sectorId: uld.id,
        createdBy: ana.id,
      });
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: ana.id,
        body: "a",
        createdAt: new Date(T0.getTime() + 1000),
      });
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: bia.id,
        body: "b",
        createdAt: new Date(T0.getTime() + 2000),
      });

      const detail = await detailOf(anaAuthz, created.id);

      expect(
        detail.comments.rows.map((row) => [
          row.body,
          row.authorId,
          row.canDelete,
        ]),
      ).toEqual([
        ["a", ana.id, true],
        ["b", bia.id, false],
      ]);
    });

    it("comentários respeitam commentsLimit e trazem o total", async () => {
```

E o de permissão negada, no fim do `describe("permissões")` (Edit na abertura do teste "operador de outro setor"):

```ts
// old_string
    it("operador de outro setor e id inexistente: NOT_FOUND", async () => {
// new_string
    it("operador de outro setor não recebe nada do detalhe: nem o criador nem a cor do setor", async () => {
      const { uld, ana, caioAuthz } = await setup();
      const created = await insertRequest(db, {
        sectorId: uld.id,
        createdBy: ana.id,
      });

      const stranger = await getRequestDetail(
        db,
        caioAuthz,
        { id: created.id, commentsLimit: 50 },
        T0,
      );

      expect(stranger.ok).toBe(false);
      expect(stranger).not.toHaveProperty("detail");
    });

    it("operador de outro setor e id inexistente: NOT_FOUND", async () => {
```

Em `src/features/requests/comments.test.ts`, dentro do `describe("listRequestComments")`, antes do teste "canDelete e isCancelReason por linha" (Edit):

```ts
// old_string
    it("canDelete e isCancelReason por linha; setor inativo tira o Apagar de todos", async () => {
// new_string
    it("cada linha traz o authorId de quem comentou (o avatar da tela)", async () => {
      const { anaAuthz, ana, bia, requestId } = await setup();
      await insertRequestComment(db, {
        requestId,
        authorId: bia.id,
        body: "Do colega",
        createdAt: spDate("2026-11-21", "11:00"),
      });
      await insertRequestComment(db, {
        requestId,
        authorId: ana.id,
        body: "Meu",
        createdAt: spDate("2026-11-21", "12:00"),
      });

      const page = await listRequestComments(db, anaAuthz, {
        requestId,
        limit: 50,
        sectorActive: true,
      });

      expect(page.rows.map((row) => [row.body, row.authorId])).toEqual([
        ["Do colega", bia.id],
        ["Meu", ana.id],
      ]);
    });

    it("o comentário do motivo do cancelamento traz o authorId de quem cancelou, e o apagado não aparece", async () => {
      const { anaAuthz, uld, ana, bia } = await setup();
      const cancelled = await insertRequest(db, {
        sectorId: uld.id,
        createdBy: ana.id,
        createdAt: T0,
        status: "cancelled",
        statusChangedAt: T0,
        statusChangedBy: bia.id,
      });
      await insertRequestComment(db, {
        requestId: cancelled.id,
        authorId: ana.id,
        body: "Apagado",
        createdAt: spDate("2026-11-21", "13:00"),
        deletedAt: NOW,
      });

      const page = await listRequestComments(db, anaAuthz, {
        requestId: cancelled.id,
        limit: 50,
        sectorActive: true,
      });

      expect(
        page.rows.map((row) => [row.isCancelReason, row.authorId]),
      ).toEqual([[true, bia.id]]);
    });

    it("canDelete e isCancelReason por linha; setor inativo tira o Apagar de todos", async () => {
```

Em `src/components/solicitacoes/RequestComments.test.tsx`, a fixture ganha o campo obrigatório (Edits):

```tsx
// old_string
const ID = "11111111-1111-4111-8111-111111111111";

function comment(overrides: Partial<RequestComment> = {}): RequestComment {
  return {
    id: crypto.randomUUID(),
    authorName: "Ana Teste",
// new_string
const ID = "11111111-1111-4111-8111-111111111111";
const AUTHOR_ID = "22222222-2222-4222-8222-222222222222";

function comment(overrides: Partial<RequestComment> = {}): RequestComment {
  return {
    id: crypto.randomUUID(),
    authorId: AUTHOR_ID,
    authorName: "Ana Teste",
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/features/requests/stale.test.ts src/features/requests/urls.test.ts src/features/requests/detail.test.ts src/features/requests/comments.test.ts`
Expected: FAIL. `stale.test.ts`: "statusAgeLabel is not a function"; `urls.test.ts`: "expected '/solicitacoes/…' to be '/solicitacoes/…#comentarios'"; `detail.test.ts`: "expected { …(18) } to match object { createdById: …, sectorColor: 'lilac' }" (e os de `sectorColor: 'pink'`, `createdById`, `authorId`: "expected undefined to be …"); `comments.test.ts`: "expected [ [ 'Do colega', undefined ], … ] to deeply equal [ [ 'Do colega', '<id>' ], … ]". O `bun run check-types` também falha na fixture até o passo 5 (o campo ainda não existe no tipo).

- [ ] **Step 4: Implementar os puros**

Em `src/features/requests/stale.ts`, no fim do arquivo (Edit):

```ts
// old_string
/** "Parada há 1 dia", "Parada há 5 dias". */
export function staleLabel(days: number): string {
  return `Parada há ${pluralize(days, "dia", "dias")}`;
}
// new_string
/** "Parada há 1 dia", "Parada há 5 dias". */
export function staleLabel(days: number): string {
  return `Parada há ${pluralize(days, "dia", "dias")}`;
}

/** A idade do status no cabeçalho da página: "Mudou hoje", "1 dia neste status", "5 dias neste status". */
export function statusAgeLabel(daysInStatus: number): string {
  if (daysInStatus < 1) return "Mudou hoje";
  return `${pluralize(daysInStatus, "dia", "dias")} neste status`;
}
```

Em `src/features/requests/urls.ts`, o `requestHref` inteiro (Edit):

```ts
// old_string
/** `/solicitacoes/{id}`; `?comentarios=N` só quando N pede mais que a primeira página de comentários. */
export function requestHref(
  id: string,
  options: { comments?: number } = {},
): string {
  const base = `${REQUESTS_PATH}/${id}`;
  const comments = options.comments;
  return comments !== undefined && comments > COMMENTS_PAGE_SIZE
    ? `${base}?comentarios=${Math.floor(comments)}`
    : base;
}
// new_string
/**
 * `/solicitacoes/{id}`; `?comentarios=N` só quando N pede mais que a primeira página de comentários;
 * `#comentarios` só quando a âncora é pedida (o "Ver comentários anteriores" da página, SF-E13).
 */
export function requestHref(
  id: string,
  options: { comments?: number; anchor?: "comentarios" } = {},
): string {
  const base = `${REQUESTS_PATH}/${id}`;
  const comments = options.comments;
  const path =
    comments !== undefined && comments > COMMENTS_PAGE_SIZE
      ? `${base}?comentarios=${Math.floor(comments)}`
      : base;
  return options.anchor ? `${path}#${options.anchor}` : path;
}
```

- [ ] **Step 5: Implementar os dados (tipos, `detail.ts`, `comments.ts`)**

Em `src/features/requests/types.ts` (três Edits):

```ts
// old_string
export type RequestComment = {
  id: string;
  authorName: string;
// new_string
export type RequestComment = {
  id: string;
  authorId: string; // o avatar do comentário (avatarUrl) e o tilt
  authorName: string;
```

```ts
// old_string
  sectorId: string;
  sectorName: string;
  sectorActive: boolean;
  description: string;
  destinationName: string;
// new_string
  sectorId: string;
  sectorName: string;
  sectorColor: SectorColor; // a bolinha do setor em "Dados" (admin)
  sectorActive: boolean;
  description: string;
  destinationName: string;
```

```ts
// old_string
  status: RequestStatus;
  createdByName: string;
  createdAt: Date;
  statusChangedAt: Date;
  daysInStatus: number;
// new_string
  status: RequestStatus;
  createdById: string; // o avatar de "Criada por" (avatarUrl)
  createdByName: string;
  createdAt: Date;
  statusChangedAt: Date;
  daysInStatus: number;
```

Em `src/features/requests/detail.ts` (Edits; `owner.color` já vem do `loadSector`, sem consulta nova):

```ts
// old_string
      sectorName: owner.name,
      sectorActive: owner.active,
// new_string
      sectorName: owner.name,
      sectorColor: owner.color,
      sectorActive: owner.active,
```

```ts
// old_string
      createdByName: names.get(row.createdBy) ?? "",
// new_string
      createdById: row.createdBy,
      createdByName: names.get(row.createdBy) ?? "",
```

Em `src/features/requests/comments.ts` (Edit; o `authorId` já está no `select`):

```ts
// old_string
  const rows = latest.reverse().map((row) => ({
    id: row.id,
    authorName: row.authorName,
// new_string
  const rows = latest.reverse().map((row) => ({
    id: row.id,
    authorId: row.authorId,
    authorName: row.authorName,
```

- [ ] **Step 6: Rodar e ver passar (os arquivos e quem importa o que mudou)**

Run: `bunx vitest run src/features/requests src/components/solicitacoes/RequestComments.test.tsx src/components/solicitacoes/RequestDetail.test.tsx`
Run: `bunx vitest run "src/app/(app)/solicitacoes"`
Expected: PASS (os quatro arquivos com os casos novos; `stale.parity.test.ts`, `lists.test.ts`, `boardMove.test.ts` e as telas continuam verdes: só campos a mais).

- [ ] **Step 7: Tipos e lint**

Run: `bunx biome format --write src/features/requests/types.ts src/features/requests/detail.ts src/features/requests/comments.ts src/features/requests/stale.ts src/features/requests/urls.ts src/features/requests/detail.test.ts src/features/requests/comments.test.ts src/features/requests/stale.test.ts src/features/requests/urls.test.ts src/components/solicitacoes/RequestComments.test.tsx`
Run: `bun run check-types && bun run lint`
Expected: verde (o `check-types` confirma que nenhum outro lugar monta um `RequestComment` ou um `RequestDetailView` à mão).

- [ ] **Step 8: Commit** — Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-8.txt`:

```
feat(solicitacoes): createdById, sectorColor, authorId, statusAgeLabel e a âncora do requestHref

O detalhe devolve quem criou (createdById) e a cor do setor (sectorColor) e
cada comentário traz o authorId, para os avatares pela rota e a bolinha do
setor, sem consulta nova nem migração. statusAgeLabel dá a idade do status do
cabeçalho (Mudou hoje, 1 dia neste status, n dias neste status) e requestHref
aceita a âncora comentarios, depois da query. Campos aditivos: nenhuma tela muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/features/requests/types.ts src/features/requests/detail.ts src/features/requests/comments.ts src/features/requests/stale.ts src/features/requests/urls.ts src/features/requests/detail.test.ts src/features/requests/comments.test.ts src/features/requests/stale.test.ts src/features/requests/urls.test.ts src/components/solicitacoes/RequestComments.test.tsx && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-8.txt`

(Nenhum componente muda nesta tarefa: não há entrada nova nem `Histórico` no `ui-registry.md`. Os helpers de `features/requests/` não entram no catálogo.)

---

### Task 9: Selos `xl`/`2xl` e `MoveStatusButton size="page" | "sheet"`

**Spec:** §4.2, SF-E6, SF-E7, SF-E8 · **Redator:** R5 · **Depende de:** T3 (e, para o `sheet`, a `pill-sm` da T4)

**Files:**
- Modify: `src/components/solicitacoes/RequestStatusBadge.tsx` (`size` ganha `"xl"` e `"2xl"`)
- Modify: `src/components/solicitacoes/StaleBadge.tsx` (idem)
- Modify: `src/components/solicitacoes/MoveStatusButton.tsx` (`size` ganha `"page"` e `"sheet"`; seta só na página)
- Test: `src/components/solicitacoes/RequestStatusBadge.test.tsx`
- Test: `src/components/solicitacoes/StaleBadge.test.tsx`
- Test: `src/components/solicitacoes/MoveStatusButton.test.tsx`
- Modify: `.context/ui-registry.md` (`Histórico` datado de `RequestStatusBadge`, `StaleBadge` e `MoveStatusButton`, mais uma troca no "Como funciona" do `MoveStatusButton`)

**Interfaces:**
- Consumes: `Badge size="xl"` (já existe: `h-7`, 28) e `Badge size="2xl"` (T3: `h-[30px]`, `pl-[10px] pr-[13px]`, Geist 600 13,5, ícone 15); `Button size="pill-md"` (já existe: `h-[52px]`, Satoshi 700, ícone 18) e `Button size="pill-sm"` (T4: `h-11`, `px-[18px]`, Satoshi 700 14, ícone 16, `border-0`).
- Produces:
  - `RequestStatusBadge({ status, showIcon?, size?: "md" | "lg" | "xl" | "2xl", className? })` e `StaleBadge({ days, showIcon?, size?: "md" | "lg" | "xl" | "2xl", className? })` (padrão `md`; quem já usa não muda);
  - `MoveStatusButton({ to, onClick, disabled?, size?: "sm" | "default" | "page" | "sheet", className? })`. `page`: `min-h-[52px]`, largura toda, padding `0 18 0 16`, Satoshi 700 15, ícone 18, rótulo `flex-1` que quebra, `ArrowRight` 16 a .7 à direita. `sheet`: 44, padding `0 18 0 14`, Satoshi 700 14, ícone 16, sem seta, sem quebra. `sm` e `default` ficam como hoje (rótulo `min-w-0 truncate`, sem seta).

Os usos do `xl` (o preview: `className="pl-[9px] pr-3 gap-1.5 text-[13px]"` e ícone 14) e do `2xl` (a página) chegam nas Tasks 10 e 17; aqui só o tamanho vira possível e testado.

- [ ] **Step 1: Escrever os testes dos selos**

Em `src/components/solicitacoes/RequestStatusBadge.test.tsx`, acrescente estes casos no fim do `describe` (antes do `});` final):

```tsx
  it('size="xl" é a pílula de 28 do preview, com a mesma cor, o ícone e o rótulo mais longo num nó só', () => {
    const { container } = render(
      <RequestStatusBadge status="in_transit" size="xl" />,
    );

    const badge = screen.getByText("Em separação / Trânsito");
    expect(badge).toHaveClass(
      "h-7",
      "rounded-full",
      "whitespace-nowrap",
      "bg-info",
      "text-info-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-[26px]");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it('size="xl" deixa o preview acertar o padding por className (pl-[9px] pr-3) sem perder a altura', () => {
    render(
      <RequestStatusBadge
        status="delivered"
        size="xl"
        className="pl-[9px] pr-3"
      />,
    );

    expect(screen.getByText("Entregue")).toHaveClass(
      "h-7",
      "pl-[9px]",
      "pr-3",
      "bg-success",
    );
  });

  it('size="2xl" é a pílula de 30 da página, com a mesma cor e o ícone decorativo', () => {
    const { container } = render(
      <RequestStatusBadge status="delivered" size="2xl" />,
    );

    const badge = screen.getByText("Entregue");
    expect(badge).toHaveClass(
      "h-[30px]",
      "rounded-full",
      "whitespace-nowrap",
      "bg-success",
      "text-success-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-7");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it.each([
    ["requested", "Solicitada"],
    ["in_transit", "Em separação / Trânsito"],
    ["delivered", "Entregue"],
    ["cancelled", "Cancelada"],
  ] as const)('size="2xl" mostra o rótulo de %s inteiro, num nó só', (status, label) => {
    render(<RequestStatusBadge status={status} size="2xl" />);

    expect(screen.getByText(label)).toHaveClass("h-[30px]");
  });

  it('size="2xl" com showIcon={false} mostra só o texto', () => {
    const { container } = render(
      <RequestStatusBadge status="cancelled" size="2xl" showIcon={false} />,
    );

    expect(screen.getByText("Cancelada")).toHaveClass("h-[30px]");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("os tamanhos novos não mexem nos de hoje: sem size segue em 24 e lg em 26", () => {
    const { unmount } = render(<RequestStatusBadge status="requested" />);
    expect(screen.getByText("Solicitada")).toHaveClass("h-6");
    unmount();
    render(<RequestStatusBadge status="requested" size="lg" />);
    expect(screen.getByText("Solicitada")).toHaveClass("h-[26px]");
  });
```

Em `src/components/solicitacoes/StaleBadge.test.tsx`, acrescente no fim do `describe`:

```tsx
  it('size="xl" é a pílula de 28 do preview, com a cor warning e o ícone', () => {
    const { container } = render(<StaleBadge days={5} size="xl" />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass(
      "h-7",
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

  it('size="xl" repassa o className do preview (pl-[9px] pr-3)', () => {
    render(<StaleBadge days={3} size="xl" className="pl-[9px] pr-3" />);

    expect(screen.getByText("Parada há 3 dias")).toHaveClass(
      "h-7",
      "pl-[9px]",
      "pr-3",
    );
  });

  it('size="2xl" é a pílula de 30 da página, com a cor warning e o ícone', () => {
    const { container } = render(<StaleBadge days={5} size="2xl" />);

    const badge = screen.getByText("Parada há 5 dias");
    expect(badge).toHaveClass(
      "h-[30px]",
      "whitespace-nowrap",
      "bg-warning",
      "text-warning-foreground",
    );
    expect(badge).not.toHaveClass("h-6");
    expect(badge).not.toHaveClass("h-7");
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it('size="2xl" mantém o singular, o zero e um número grande', () => {
    const { unmount: first } = render(<StaleBadge days={1} size="2xl" />);
    expect(screen.getByText("Parada há 1 dia")).toHaveClass("h-[30px]");
    first();
    const { unmount: second } = render(<StaleBadge days={0} size="2xl" />);
    expect(screen.getByText("Parada há 0 dias")).toHaveClass("h-[30px]");
    second();
    render(<StaleBadge days={365} size="2xl" />);
    expect(screen.getByText("Parada há 365 dias")).toHaveClass("h-[30px]");
  });

  it('size="2xl" com showIcon={false} mostra só o texto', () => {
    const { container } = render(
      <StaleBadge days={4} size="2xl" showIcon={false} />,
    );

    expect(screen.getByText("Parada há 4 dias")).toHaveClass("h-[30px]");
    expect(container.querySelector("svg")).toBeNull();
  });
```

- [ ] **Step 2: Escrever os testes do `MoveStatusButton`**

Em `src/components/solicitacoes/MoveStatusButton.test.tsx`, acrescente no fim do arquivo (depois do `describe` existente):

```tsx
describe("MoveStatusButton: tamanhos do detalhe", () => {
  const LONG = "Mover para Em separação / Trânsito";

  it.each([
    "default",
    "sm",
  ] as const)('size="%s" (o cartão do Quadro e a Lista) não ganha seta nem largura toda', (size) => {
    const { container } = render(
      <MoveStatusButton to="in_transit" onClick={() => {}} size={size} />,
    );

    const button = screen.getByRole("button", { name: LONG });
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(button).not.toHaveClass("w-full");
    expect(button).not.toHaveClass("min-h-[52px]");
    expect(screen.getByText(LONG)).toHaveClass("min-w-0", "truncate");
  });

  it("sem size continua o botão de hoje (h-9, rótulo que corta com reticências)", () => {
    render(<MoveStatusButton to="delivered" onClick={() => {}} />);

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toHaveClass("h-9");
  });

  it('size="page": bloco de 52 de altura mínima, largura toda, padding 0 18 0 16 e Satoshi 15', () => {
    render(<MoveStatusButton to="delivered" onClick={() => {}} size="page" />);

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toHaveClass(
      "min-h-[52px]",
      "h-auto",
      "w-full",
      "justify-start",
      "pl-4",
      "pr-[18px]",
      "text-[15px]",
      "rounded-full",
    );
    // A altura fixa da pill-md sai (twMerge): o botão cresce quando o rótulo quebra.
    expect(button).not.toHaveClass("h-[52px]");
    // A cor do destino e o hover em brilho vêm do status (nunca o primary/80 do Button).
    expect(button).toHaveClass(
      "bg-success",
      "text-success-foreground",
      "hover:brightness-[1.08]",
    );
  });

  it('size="page": o ícone do status fica à esquerda e a seta de 16 a .7 à direita, ambos decorativos', () => {
    const { container } = render(
      <MoveStatusButton to="in_transit" onClick={() => {}} size="page" />,
    );

    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(2);
    for (const icon of icons) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
    expect(icons[0]).toBe(container.querySelector("button svg"));
    expect(icons[1]).toHaveClass("size-4", "opacity-70");
    // A seta é a última coisa do botão: vem depois do rótulo.
    const label = screen.getByText(LONG);
    expect(
      label.compareDocumentPosition(icons[1] as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('size="page": o rótulo ocupa o espaço (flex-1) e quebra em vez de cortar a 390', () => {
    render(<MoveStatusButton to="in_transit" onClick={() => {}} size="page" />);

    const label = screen.getByText(LONG);
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveClass("min-w-0", "flex-1", "break-words", "text-left");
    expect(label).not.toHaveClass("truncate");
    expect(screen.getByRole("button", { name: LONG })).toHaveClass(
      "whitespace-normal",
    );
    expect(screen.getByRole("button", { name: LONG })).not.toHaveClass(
      "whitespace-nowrap",
    );
  });

  it('size="page": o nome acessível é só o rótulo (a seta é decorativa)', () => {
    render(<MoveStatusButton to="requested" onClick={() => {}} size="page" />);

    expect(
      screen.getByRole("button", { name: "Mover para Solicitada" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["in_transit", "bg-info"],
    ["delivered", "bg-success"],
    ["requested", "bg-accent"],
  ] as const)('size="page" destino %s: a cor do destino e o hover sem trocar o fundo', (to, token) => {
    render(<MoveStatusButton to={to} onClick={() => {}} size="page" />);

    const button = screen.getByRole("button", { name: /^Mover para/ });
    expect(button).toHaveClass(token, `hover:${token}`, "hover:brightness-[1.08]");
    expect(button.className).not.toMatch(/hover:bg-[a-z-]+\/\d+/);
  });

  it('size="page": clica uma vez e desativado não chama onClick', async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <MoveStatusButton to="delivered" onClick={onClick} size="page" />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MoveStatusButton to="delivered" onClick={onClick} size="page" disabled />,
    );
    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('size="page" aceita className extra por último (o "Cancelar" não usa; quem usa soma)', () => {
    render(
      <MoveStatusButton
        to="delivered"
        onClick={() => {}}
        size="page"
        className="mt-1.5"
      />,
    );

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toHaveClass("mt-1.5", "w-full");
  });

  it('size="sheet": 44 de altura, padding 0 18 0 14, sem quebra, sem seta e sem largura toda', () => {
    const { container } = render(
      <MoveStatusButton to="in_transit" onClick={() => {}} size="sheet" />,
    );

    const button = screen.getByRole("button", { name: LONG });
    expect(button).toHaveClass("h-11", "pl-3.5", "whitespace-nowrap");
    expect(button).not.toHaveClass("w-full");
    expect(button).not.toHaveClass("min-h-[52px]");
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // O rótulo mantém o corte com reticências quando o painel é estreito demais.
    expect(screen.getByText(LONG)).toHaveClass("min-w-0", "truncate");
  });

  it('size="sheet": a cor do destino, o hover em brilho e o clique', async () => {
    const onClick = vi.fn();
    render(
      <MoveStatusButton to="delivered" onClick={onClick} size="sheet" />,
    );

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toHaveClass(
      "bg-success",
      "text-success-foreground",
      "hover:brightness-[1.08]",
    );
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('size="sheet" desativado não chama onClick', async () => {
    const onClick = vi.fn();
    render(
      <MoveStatusButton
        to="delivered"
        onClick={onClick}
        size="sheet"
        disabled
      />,
    );

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
```

(Quem prova a quebra a 390 e a altura que cresce é o estilo computado do E2E, Tasks 13 e 20: o Vitest, sem o CSS do Tailwind, prova a presença das classes.)

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/StaleBadge.test.tsx`

Expected: o `MoveStatusButton` falha nos casos `page` e `sheet` (`expected ... to have class "min-h-[52px]"`, `Expected length: 2, received length: 1`). Os casos `xl` e `2xl` dos selos **passam em tempo de execução** (o `Badge` já recebe o `size` que o selo repassa); o vermelho deles é de tipos:

Run: `bun run check-types`

Expected: FAIL com `Type '"xl"' is not assignable to type '"md" | "lg" | undefined'` (e o mesmo com `"2xl"`) em `RequestStatusBadge.test.tsx` e `StaleBadge.test.tsx`, e `Type '"page"' is not assignable to type '"sm" | "default" | undefined'` em `MoveStatusButton.test.tsx`.

- [ ] **Step 4: Implementar os dois selos**

Em `src/components/solicitacoes/RequestStatusBadge.tsx`, troque o comentário do topo e o tipo de `size`. O arquivo inteiro fica:

```tsx
import { Badge } from "@/components/ui/badge";
import { REQUEST_STATUS_LABEL } from "@/features/requests/status";
import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

// Status nunca só cor: o texto vem sempre e, por padrão, o ícone junto.
// `showIcon={false}` só nas linhas do cartão do Início (o protótipo não tem
// ícone ali; o texto continua dizendo o status). Pílula que nunca quebra
// linha; a cor vem do `statusStyle`. `size` (SE-E22, SF-E6): `md` (24, o de
// hoje: Início e passagem), `lg` (26: Quadro, Lista e Tabela), `xl` (28: o
// preview da solicitação, que acerta o padding por `className`) ou `2xl`
// (30: o cabeçalho da página da solicitação).
export function RequestStatusBadge({
  status,
  showIcon = true,
  size = "md",
  className,
}: {
  status: RequestStatus;
  showIcon?: boolean;
  size?: "md" | "lg" | "xl" | "2xl";
  className?: string;
}) {
  const { icon: Icon, badgeClass } = REQUEST_STATUS_STYLE[status];
  return (
    <Badge
      variant="secondary"
      size={size}
      className={cn(badgeClass, className)}
    >
      {showIcon && <Icon aria-hidden="true" />}
      {REQUEST_STATUS_LABEL[status]}
    </Badge>
  );
}
```

Em `src/components/solicitacoes/StaleBadge.tsx`, o arquivo inteiro fica:

```tsx
import { ClockAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { staleLabel } from "@/features/requests/stale";

// "Parada há N dias": o texto sempre, o ícone por padrão (nunca só cor).
// `showIcon={false}` só nas linhas do cartão do Início, como no protótipo.
// `size` (SE-E22, SF-E6): `md` (24, o de hoje), `lg` (26: Quadro, Lista e
// Tabela), `xl` (28: o preview) ou `2xl` (30: o cabeçalho da página).
export function StaleBadge({
  days,
  showIcon = true,
  size = "md",
  className,
}: {
  days: number;
  showIcon?: boolean;
  size?: "md" | "lg" | "xl" | "2xl";
  className?: string;
}) {
  return (
    <Badge variant="warning" size={size} className={className}>
      {showIcon && <ClockAlert aria-hidden="true" />}
      {staleLabel(days)}
    </Badge>
  );
}
```

- [ ] **Step 5: Implementar o `MoveStatusButton`**

Substitua o arquivo `src/components/solicitacoes/MoveStatusButton.tsx` por:

```tsx
"use client";

import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { moveLabel } from "@/features/requests/status";
import type { BoardStatus } from "@/features/requests/types";
import { cn } from "@/lib/utils";

import { REQUEST_STATUS_STYLE } from "./statusStyle";

type MoveStatusButtonSize = "sm" | "default" | "page" | "sheet";

// A pele de cada tamanho, em classes inteiras (o Tailwind não lê classe montada
// por template). `sm` e `default` são os do cartão do Quadro e da Lista e não
// mudam; `page` (a página da solicitação, SF-E8) e `sheet` (o preview) são
// opt-in. O `className` do chamador entra por último.
const SIZE: Readonly<
  Record<
    MoveStatusButtonSize,
    {
      button: "sm" | "default" | "pill-md" | "pill-sm";
      className: string;
      label: string;
    }
  >
> = {
  sm: { button: "sm", className: "", label: "min-w-0 truncate" },
  default: { button: "default", className: "", label: "min-w-0 truncate" },
  // 52 de altura mínima (cresce se o rótulo quebrar a 390), largura toda, padding
  // 0 18 0 16, Satoshi 700 15 (o `leading-[normal]` vem depois do `text-[15px]`).
  page: {
    button: "pill-md",
    className:
      "h-auto min-h-[52px] w-full justify-start gap-2.5 py-2 pl-4 pr-[18px] text-[15px] leading-[normal] whitespace-normal",
    label: "min-w-0 flex-1 text-left break-words",
  },
  // 44, padding 0 18 0 14, gap 8, Satoshi 700 14, ícone 16 (o da `pill-sm`), sem quebra.
  sheet: {
    button: "pill-sm",
    className: "gap-2 pl-3.5 pr-[18px] whitespace-nowrap",
    label: "min-w-0 truncate",
  },
};

// Ação que muda status: o texto nomeia o resultado e a cor é a do status de
// destino (ui-rules §2.4). `size="page"` põe a seta à direita (a pele da página).
export function MoveStatusButton({
  to,
  onClick,
  disabled = false,
  size = "default",
  className,
}: {
  to: BoardStatus;
  onClick: () => void;
  disabled?: boolean;
  size?: MoveStatusButtonSize;
  className?: string;
}) {
  const { icon: Icon, buttonClass } = REQUEST_STATUS_STYLE[to];
  const skin = SIZE[size];
  return (
    <Button
      type="button"
      size={skin.button}
      className={cn(buttonClass, skin.className, className)}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon aria-hidden="true" />
      <span className={skin.label}>{moveLabel(to)}</span>
      {size === "page" && (
        <ArrowRight aria-hidden="true" className="size-4 opacity-70" />
      )}
    </Button>
  );
}
```

- [ ] **Step 6: Rodar e ver passar (os três arquivos e quem usa as peças)**

Run: `bunx vitest run src/components/solicitacoes/MoveStatusButton.test.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/StaleBadge.test.tsx`

Expected: PASS em todos (os 5 casos antigos do `MoveStatusButton` seguem verdes sem mudar asserção).

Run: `bunx vitest run src/components/solicitacoes/OpenRequestItem.test.tsx src/components/solicitacoes/RequestCard.test.tsx src/components/solicitacoes/RequestListRow.test.tsx src/components/solicitacoes/RequestTable.test.tsx src/components/solicitacoes/RequestStatusActions.test.tsx src/components/solicitacoes/RequestsHomeCard.test.tsx`

Expected: PASS sem mudar nenhum desses testes (o `OpenRequestItem` continua em 24; o botão do cartão e o da Lista continuam em `default`/`sm` com o rótulo que corta).

- [ ] **Step 7: Tipos e lint**

Run: `bun run check-types && bun run lint`

Expected: sem erros (se o Biome reclamar só de formato nos arquivos tocados, `bun run format` e rode de novo).

- [ ] **Step 8: `ui-registry.md` no mesmo commit**

Run (os textos vão entre aspas simples, sem apóstrofo; se a ferramenta trocar um acento, use a ferramenta Edit com o mesmo texto):

```bash
node scripts/visual/registry.mjs RequestStatusBadge historico '2026-12-02 — Solicitação completa refeita (Task 9, SF-E6): `size` ganha `xl` (28, o selo do preview, que acerta o padding por className) e `2xl` (30, o cabeçalho da página). O padrão segue `md`; o Início, a passagem, o Quadro, a Lista e a Tabela não mudam.'
node scripts/visual/registry.mjs StaleBadge historico '2026-12-02 — Solicitação completa refeita (Task 9, SF-E6): `size` ganha `xl` (28, o preview) e `2xl` (30, a página). O padrão segue `md`.'
node scripts/visual/registry.mjs MoveStatusButton troca '`size` `default` ou `sm`;' '`size` `default` ou `sm` (os do cartão e da Lista) e, no detalhe, `page` (bloco de 52 de altura mínima, largura toda, padding 0 18 0 16, Satoshi 15, rótulo que quebra e `ArrowRight` de 16 a .7 à direita) ou `sheet` (44, padding 0 18 0 14, Satoshi 14, sem seta);'
node scripts/visual/registry.mjs MoveStatusButton historico '2026-12-02 — Solicitação completa refeita (Task 9, SF-E8): `size` ganha `page` e `sheet`, opt-in (o cartão e a Lista seguem em `default` e `sm`); a pele vem de um mapa de classes inteiras e o `className` do chamador entra por último.'
```

Expected: `ok: <Componente> (historico)` / `ok: MoveStatusButton (troca)` nas quatro. Depois `bunx vitest run test/uiRegistryDoc.test.ts` passa.

- [ ] **Step 9: Commit**

Grave a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-9.txt`:

```
feat(solicitacoes): selos xl e 2xl e o MoveStatusButton de página e de preview

RequestStatusBadge e StaleBadge ganham os tamanhos xl (28, preview) e 2xl
(30, página). O MoveStatusButton ganha size="page" (bloco de 52 com a seta
à direita e rótulo que quebra) e size="sheet" (44). Tudo opt-in: Quadro,
Lista, Tabela, Início e passagem seguem nos tamanhos de hoje.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestStatusBadge.tsx src/components/solicitacoes/RequestStatusBadge.test.tsx src/components/solicitacoes/StaleBadge.tsx src/components/solicitacoes/StaleBadge.test.tsx src/components/solicitacoes/MoveStatusButton.tsx src/components/solicitacoes/MoveStatusButton.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-9.txt`

Expected: o `pre-commit` (`visual:names --staged`) e o `commit-msg` passam; um achado é texto a trocar, nunca hook a contornar. No relatório da tarefa, registrar: os pares do Quadro e da Lista (Solicitações) rodam de novo no passe de pixel, porque o `MoveStatusButton` e os selos são compartilhados.

> **Nota da montagem:** a tarefa também depende da Task 4 (o `size="sheet"` usa a `pill-sm`).

---

### C1: E2E completo com build, depois da fundação, do Dialog e dos dados (controlador)

**Depende de:** Task 9

- [ ] `netstat -ano | grep LISTEN` (nada na 3200 e na 54329; a 3000 é de outro projeto e não se toca).
- [ ] `bun run test:e2e` (build de produção, banco efêmero). Esperado: tudo verde, inclusive `e2e/cadastros.spec.ts` (o Dialog
      global no admin), `e2e/solicitacoes.spec.ts` (o diálogo de cancelar e o de apagar na casca nova), `e2e/hydration.spec.ts` e
      `e2e/touch-targets.spec.ts`. Vermelho: `superpowers:systematic-debugging` antes de corrigir; a correção volta como tarefa ao
      implementador da tarefa que quebrou, com revisão.
- [ ] Ledger: `C1: E2E <n> verdes (<data>)`.

---

### Task 10: `RequestPageHeader` e o `RequestDetail` da página usando ele

**Spec:** §6.1, SF-E2, SF-E3, SF-D2 · **Redator:** R5 · **Depende de:** T4, T8, T9

**Files:**
- Create: `src/components/solicitacoes/RequestPageHeader.tsx`
- Test: `src/components/solicitacoes/RequestPageHeader.test.tsx`
- Modify: `src/components/solicitacoes/RequestDetail.tsx` (a página monta o `RequestPageHeader`; a linha "Status" e o aviso de setor inativo saem das propriedades da página; o preview fica como hoje)
- Test: `src/components/solicitacoes/RequestDetail.test.tsx` (o teste do P12 é reescrito; casos novos)
- Modify: `.context/ui-registry.md` (entrada nova `RequestPageHeader`; `Histórico` e uma troca no `RequestDetail`)

**Interfaces:**
- Consumes: `statusAgeLabel(daysInStatus: number): string` de `@/features/requests/stale` (T8: "Mudou hoje", "1 dia neste status", "{n} dias neste status"); `RequestStatusBadge`/`StaleBadge` com `size="2xl"` (T9); `buttonVariants({ variant: "surface", size: "pill-sm" })` (T4: 44, `px-[18px]`, Satoshi 700 14, ícone 16; o `surface` é `bg-card` com hover `accent`); `requestsHref` (já existe); `ReadOnlySectorNotice` (sem props, da D).
- Produces:

```ts
// src/components/solicitacoes/RequestPageHeader.tsx (servidor, sem "use client")
export function RequestPageHeader(props: {
  backHref: string;        // requestsHref(admin ? sectorId : null)
  status: RequestStatus;
  stale: boolean; daysInStatus: number;
  title: string;           // "Solicitação para {destino}"
  description: string;
  readOnly: boolean;       // o ReadOnlySectorNotice da D, com max-w-[880px]
}): JSX.Element;
```

O `<header data-slot="request-page-header">` é o cabeçalho da página: `padding 20 0 36` (8 0 24 no celular), coluna com gap 18 entre o link e o bloco; o bloco (linha de status, `h1`, descrição) tem `max-w-[880px]` e gap 14.

- [ ] **Step 1: Escrever o teste do cabeçalho**

Crie `src/components/solicitacoes/RequestPageHeader.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";

import { RequestPageHeader } from "./RequestPageHeader";

type Props = ComponentProps<typeof RequestPageHeader>;

const BASE: Props = {
  backHref: "/solicitacoes",
  status: "in_transit",
  stale: false,
  daysInStatus: 2,
  title: "Solicitação para Doca 3",
  description: "Rolos para a doca",
  readOnly: false,
};

function renderHeader(overrides: Partial<Props> = {}) {
  return render(<RequestPageHeader {...BASE} {...overrides} />);
}

describe("RequestPageHeader", () => {
  it("o 'Ver todas as solicitações' é uma pílula de 44 com a seta decorativa, no href recebido", () => {
    renderHeader({ backHref: "/solicitacoes?setor=setor-1" });

    const link = screen.getByRole("link", { name: "Ver todas as solicitações" });
    expect(link).toHaveAttribute("href", "/solicitacoes?setor=setor-1");
    expect(link).toHaveClass("h-11", "w-fit", "rounded-full", "bg-card", "pl-3");
    expect(link).not.toHaveClass("underline");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("o href sem setor (operador) é a lista pura", () => {
    renderHeader();

    expect(
      screen.getByRole("link", { name: "Ver todas as solicitações" }),
    ).toHaveAttribute("href", "/solicitacoes");
  });

  it("a ordem do DOM é o link, a linha de status, o h1 e a descrição", () => {
    renderHeader();

    const link = screen.getByRole("link", { name: "Ver todas as solicitações" });
    const badge = screen.getByText("Em separação / Trânsito");
    const h1 = screen.getByRole("heading", { level: 1 });
    const description = screen.getByText("Rolos para a doca");
    const follows = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

    expect(follows(link, badge)).toBe(true);
    expect(follows(badge, h1)).toBe(true);
    expect(follows(h1, description)).toBe(true);
  });

  it("o cabeçalho tem o padding 20 0 36 (8 0 24 no celular) e gap 18 até o bloco", () => {
    const { container } = renderHeader();

    const header = container.querySelector('[data-slot="request-page-header"]');
    expect(header?.tagName).toBe("HEADER");
    expect(header).toHaveClass(
      "flex",
      "flex-col",
      "gap-[18px]",
      "pt-5",
      "pb-9",
      "max-md:pt-2",
      "max-md:pb-6",
    );
  });

  it("a linha de status, o h1 e a descrição ficam num bloco de 880 com gap 14", () => {
    renderHeader();

    const block = screen.getByRole("heading", { level: 1 }).parentElement;
    expect(block).toHaveClass("max-w-[880px]", "flex", "flex-col", "gap-3.5");
    expect(screen.getByText("Rolos para a doca").parentElement).toBe(block);
    expect(screen.getByText("Em separação / Trânsito").parentElement?.parentElement).toBe(
      block,
    );
  });

  it.each([
    ["requested", "Solicitada"],
    ["in_transit", "Em separação / Trânsito"],
    ["delivered", "Entregue"],
    ["cancelled", "Cancelada"],
  ] as const)("o selo de %s é o de 30, com o rótulo inteiro num nó e o ícone decorativo", (status, label) => {
    const { container } = renderHeader({ status });

    const badge = screen.getByText(label);
    expect(badge).toHaveClass("h-[30px]", "rounded-full", "whitespace-nowrap");
    expect(badge.querySelector("svg") ?? container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("sem parada não há o selo de parada", () => {
    renderHeader({ stale: false, daysInStatus: 9 });

    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("parada: o selo de 30 em warning com os dias, depois do selo do status", () => {
    renderHeader({ stale: true, daysInStatus: 5 });

    const stale = screen.getByText("Parada há 5 dias");
    expect(stale).toHaveClass(
      "h-[30px]",
      "bg-warning",
      "text-warning-foreground",
    );
    expect(
      screen
        .getByText("Em separação / Trânsito")
        .compareDocumentPosition(stale) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("parada há 1 dia usa o singular", () => {
    renderHeader({ stale: true, daysInStatus: 1 });

    expect(screen.getByText("Parada há 1 dia")).toBeInTheDocument();
  });

  it.each([
    [0, "Mudou hoje"],
    [1, "1 dia neste status"],
    [2, "2 dias neste status"],
    [365, "365 dias neste status"],
  ] as const)("com %i dias no status a linha diz %s, em Geist Mono 13 e muted", (days, text) => {
    renderHeader({ daysInStatus: days });

    const age = screen.getByText(text);
    expect(age).toHaveClass(
      "font-mono",
      "text-[13px]",
      "font-medium",
      "text-muted-foreground",
    );
    // Na mesma linha (que quebra a 390) do selo.
    expect(age.parentElement).toBe(
      screen.getByText("Em separação / Trânsito").parentElement,
    );
    expect(age.parentElement).toHaveClass("flex-wrap", "gap-1.5");
  });

  it("o h1 é o título num nó só, com 60, 48 e 36 por CSS (nunca por largura lida em JS)", () => {
    renderHeader({ title: "Solicitação para Galpão Anexo" });

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Solicitação para Galpão Anexo");
    expect(h1).toHaveClass(
      "font-heading",
      "text-[60px]",
      "leading-none",
      "font-black",
      "tracking-[-0.035em]",
      "text-balance",
      "break-words",
      "max-md:text-[36px]",
      "md:@max-[899px]/main:text-[48px]",
    );
  });

  it("destino de 80 caracteres e sem espaço não estoura: o h1 quebra a palavra", () => {
    const destination = "D".repeat(80);
    renderHeader({ title: `Solicitação para ${destination}` });

    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe(`Solicitação para ${destination}`);
    expect(h1).toHaveClass("break-words");
  });

  it("a descrição mantém as quebras de linha, 18 (16,5 no celular), line-height 1,55 e text-pretty", () => {
    renderHeader({ description: "Linha 1\nLinha 2" });

    const description = screen.getByText(/Linha 1/);
    expect(description.textContent).toBe("Linha 1\nLinha 2");
    expect(description).toHaveClass(
      "text-[18px]",
      "leading-[1.55]",
      "whitespace-pre-wrap",
      "break-words",
      "text-pretty",
      "max-md:text-[16.5px]",
    );
  });

  it("descrição de 500 caracteres sem espaço fica inteira e quebra a palavra", () => {
    const description = "A".repeat(500);
    renderHeader({ description });

    const node = screen.getByText(description);
    expect(node.textContent).toHaveLength(500);
    expect(node).toHaveClass("break-words");
  });

  it("sem readOnly não há o aviso de setor inativo", () => {
    renderHeader({ readOnly: false });

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("Setor inativo: só leitura.")).toBeNull();
  });

  it("readOnly mostra o aviso da D, depois da descrição, limitado a 880", () => {
    renderHeader({ readOnly: true });

    const alert = screen.getByRole("alert");
    expect(within(alert).getByText("Setor inativo: só leitura.")).toBeInTheDocument();
    expect(
      within(alert).getByText("Peça a um administrador para reativá-lo."),
    ).toBeInTheDocument();
    expect(alert.parentElement).toHaveClass("max-w-[880px]");
    expect(
      screen
        .getByText("Rolos para a doca")
        .compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("usa só tokens de cor (sem classe crua do Tailwind, hex nem rgb)", () => {
    const { container } = renderHeader({ stale: true, readOnly: true });

    expect(container.innerHTML).not.toMatch(
      /\b(?:bg|text|border)-(?:red|green|blue|yellow|amber|orange|gray|slate|zinc)-\d+/,
    );
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(container.innerHTML).not.toMatch(/rgba?\(/);
  });
});
```

- [ ] **Step 2: Mudar o `RequestDetail.test.tsx`**

Em `src/components/solicitacoes/RequestDetail.test.tsx`:

(a) **Reescreva** o teste do P12 (`"página: 'Ver todas as solicitações' tem alvo de toque de 44px no celular e a classe do desktop continua (P12)"`). O texto antigo confere a classe do link sublinhado (`max-md:inline-flex max-md:min-h-11`), que sai com o cabeçalho novo; o contrato de agora é a pílula de 44 em qualquer largura. Troque o bloco inteiro por:

```tsx
  it("página: 'Ver todas as solicitações' é a pílula de 44 (alvo de toque também no celular, P12/T7), com ícone decorativo", async () => {
    const { sector, ana, doca } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const link = screen.getByRole("link", {
      name: "Ver todas as solicitações",
    });
    expect(link).toHaveClass("h-11", "w-fit", "rounded-full", "bg-card");
    expect(link).not.toHaveClass("underline");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // O link mora no cabeçalho novo, antes do h1.
    expect(link.closest('[data-slot="request-page-header"]')).not.toBeNull();
  });
```

(b) **Acrescente**, antes do `it("setor inativo: aviso, só leitura, ...` (ou no fim do `describe`), os casos novos:

```tsx
  it("página: o selo do status (30) e o texto de dias moram no cabeçalho, e a linha Status sai das propriedades", async () => {
    const { sector, ana, doca } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
      status: "in_transit",
      createdAt: new Date(NOW.getTime() - 10 * DAY),
      statusChangedAt: new Date(NOW.getTime() - 2 * DAY),
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const header = screen
      .getByRole("heading", { level: 1 })
      .closest('[data-slot="request-page-header"]') as HTMLElement;
    expect(header).not.toBeNull();
    expect(within(header).getByText("Em separação / Trânsito")).toHaveClass(
      "h-[30px]",
    );
    expect(within(header).getByText("2 dias neste status")).toBeInTheDocument();
    expect(screen.queryByText(/^Parada há \d+ dias?$/)).toBeNull();
    // A linha "Status" da <dl> some na página (o selo subiu para o cabeçalho).
    expect(screen.queryByText("Status")).toBeNull();
    // O h1 e a descrição continuam num nó só.
    expect(
      within(header).getByRole("heading", {
        level: 1,
        name: "Solicitação para Doca 3",
      }),
    ).toBeInTheDocument();
  });

  it.each([
    [0, "Mudou hoje"],
    [1, "1 dia neste status"],
    [2, "2 dias neste status"],
  ] as const)("página: com o status mudado há %i dia(s) o cabeçalho diz %s", async (daysAgo, text) => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "in_transit",
      createdAt: new Date(NOW.getTime() - 10 * DAY),
      statusChangedAt: new Date(NOW.getTime() - daysAgo * DAY),
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("página: parada há 400 dias mostra o selo de parada de 30 e o texto de dias, os dois no cabeçalho", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      status: "in_transit",
      createdAt: new Date(NOW.getTime() - 401 * DAY),
      statusChangedAt: new Date(NOW.getTime() - 400 * DAY),
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const header = screen
      .getByRole("heading", { level: 1 })
      .closest('[data-slot="request-page-header"]') as HTMLElement;
    expect(within(header).getByText("Parada há 400 dias")).toHaveClass(
      "h-[30px]",
    );
    expect(within(header).getByText("400 dias neste status")).toBeInTheDocument();
  });

  it("página: o aviso de setor inativo mora no cabeçalho, limitado a 880 (SF-D2)", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      name: "Ana Teste",
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const alert = screen.getByRole("alert");
    expect(alert.closest('[data-slot="request-page-header"]')).not.toBeNull();
    expect(alert.parentElement).toHaveClass("max-w-[880px]");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("página do admin com o setor inativo: o link do cabeçalho leva ao setor e o aviso aparece uma vez", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("admin", sector.id, "admin-1");

    await page(created.id);

    expect(
      screen.getByRole("link", { name: "Ver todas as solicitações" }),
    ).toHaveAttribute("href", `/solicitacoes?setor=${sector.id}`);
    expect(screen.getAllByText("Setor inativo: só leitura.")).toHaveLength(1);
  });

  it("Sheet: segue como hoje (a linha Status com o selo de 24, sem o cabeçalho da página nem o texto de dias)", async () => {
    const { sector, ana, doca } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
    });
    as("operator", sector.id, ana.id);

    await sheet(created.id);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Status")).toBeInTheDocument();
    expect(within(dialog).getByText("Solicitada")).toHaveClass("h-6");
    expect(within(dialog).queryByText(/neste status|Mudou hoje/)).toBeNull();
    expect(within(dialog).queryByRole("heading", { level: 1 })).toBeNull();
    expect(
      dialog.querySelector('[data-slot="request-page-header"]'),
    ).toBeNull();
  });

  it("Sheet com o setor inativo: o aviso continua logo depois do cabeçalho do Sheet, fora do cabeçalho da página", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      name: "Ana Teste",
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await sheet(created.id);

    const dialog = screen.getByRole("dialog");
    const alert = within(dialog).getByRole("alert");
    expect(
      within(alert).getByText("Setor inativo: só leitura."),
    ).toBeInTheDocument();
    expect(alert.closest('[data-slot="request-page-header"]')).toBeNull();
    expect(within(dialog).queryByText("Mudar status")).toBeNull();
  });
```

Os outros casos do arquivo (h1, descrição, Setor do admin, "Solicitada", "Parada há 5 dias", Cancelada, Apagar, "Ver comentários anteriores", setor inativo) seguem sem mudança: o texto que eles procuram continua num nó e na página.

- [ ] **Step 3: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/RequestPageHeader.test.tsx src/components/solicitacoes/RequestDetail.test.tsx`

Expected: FAIL. `RequestPageHeader.test.tsx`: `Failed to resolve import "./RequestPageHeader"`. `RequestDetail.test.tsx`: os casos novos e o reescrito falham (`Unable to find an element ... [data-slot="request-page-header"]`, `expected ... to have class "h-11"`); os do Sheet que não mudam ficam verdes.

- [ ] **Step 4: Implementar o `RequestPageHeader`**

Crie `src/components/solicitacoes/RequestPageHeader.tsx`:

```tsx
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { statusAgeLabel } from "@/features/requests/stale";
import type { RequestStatus } from "@/lib/requestStatuses";
import { cn } from "@/lib/utils";

import { RequestStatusBadge } from "./RequestStatusBadge";
import { StaleBadge } from "./StaleBadge";

// Cabeçalho da página /solicitacoes/[id] (handoff #5 §1, SF-E2). Local de propósito: o
// `PageHero` (C, D) não tem o espaço entre o voltar e o `h1` nem o voltar de 44 com
// `ArrowLeft`, e mudar a peça medida mexeria em quatro telas. Servidor: só `Link` e peças
// sem estado.
//
// Voltar: pílula de 44 (`pill-sm`), padding 0 18 0 12, `--card` com hover `--accent`.
// O `h1` (SF-E3) é 60 com a área útil de 900 ou mais, 48 abaixo disso e 36 no celular,
// tudo por CSS (`@container/main` e `max-md:`), nunca por largura lida em JS: o mesmo
// padrão do `PageHero` (o `md:` evita que o 48 vença o 36 no celular). Altura de linha 1
// e `-0.035em`. O bloco (status, `h1`, descrição) é de 880 no máximo.
const BACK_CLASS = cn(
  buttonVariants({ variant: "surface", size: "pill-sm" }),
  "w-fit gap-2 pl-3",
);

const TITLE_CLASS =
  "font-heading text-[60px] leading-none font-black tracking-[-0.035em] text-balance break-words max-md:text-[36px] md:@max-[899px]/main:text-[48px]";

const DESCRIPTION_CLASS =
  "text-[18px] leading-[1.55] break-words whitespace-pre-wrap text-pretty max-md:text-[16.5px]";

export function RequestPageHeader({
  backHref,
  status,
  stale,
  daysInStatus,
  title,
  description,
  readOnly,
}: {
  backHref: string;
  status: RequestStatus;
  stale: boolean;
  daysInStatus: number;
  title: string;
  description: string;
  readOnly: boolean;
}) {
  return (
    <header
      data-slot="request-page-header"
      className="flex flex-col gap-[18px] pt-5 pb-9 max-md:pt-2 max-md:pb-6"
    >
      <Link href={backHref} className={BACK_CLASS}>
        <ArrowLeft aria-hidden="true" />
        Ver todas as solicitações
      </Link>
      <div className="flex max-w-[880px] flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <RequestStatusBadge status={status} size="2xl" />
          {stale && <StaleBadge days={daysInStatus} size="2xl" />}
          <span className="ml-1 font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
            {statusAgeLabel(daysInStatus)}
          </span>
        </div>
        <h1 className={TITLE_CLASS}>{title}</h1>
        <p className={DESCRIPTION_CLASS}>{description}</p>
      </div>
      {readOnly && (
        <div className="max-w-[880px]">
          <ReadOnlySectorNotice />
        </div>
      )}
    </header>
  );
}
```

- [ ] **Step 5: `RequestDetail` da página usando o cabeçalho**

Substitua `src/components/solicitacoes/RequestDetail.tsx` por (o ramo `sheet` fica visualmente igual ao de hoje; o corpo depois do cabeçalho vira a constante `content`, que a Task 11 troca pelo `RequestDetailBody`):

```tsx
import { SquareArrowOutUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { db } from "@/db";
import { idSchema } from "@/features/admin/schemas";
import { isAdmin } from "@/features/authz/authz";
import { formatQuantity } from "@/features/handovers/quantity";
import {
  formatDateAtTimeBR,
  formatDateBR,
} from "@/features/handovers/saoPaulo";
import { handoverHref } from "@/features/handovers/urls";
import { getRequestDetail } from "@/features/requests/detail";
import {
  COMMENTS_MAX_LIMIT,
  COMMENTS_PAGE_SIZE,
} from "@/features/requests/limits";
import { destinationLabel } from "@/features/requests/text";
import { requestHref, requestsHref } from "@/features/requests/urls";
import { requireUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

import { RequestComments } from "./RequestComments";
import { RequestPageHeader } from "./RequestPageHeader";
import { RequestStatusActions } from "./RequestStatusActions";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { RequestTimeline } from "./RequestTimeline";
import { StaleBadge } from "./StaleBadge";

type RequestDetailProps = {
  id: string;
  variant: "page" | "sheet";
  commentsLimit: number;
};

// Mesmo componente servidor na página completa e no Sheet (rota interceptada).
export async function RequestDetail({
  id,
  variant,
  commentsLimit,
}: RequestDetailProps) {
  const actor = await requireUser();
  const result = idSchema.safeParse(id).success
    ? await getRequestDetail(db, actor, { id, commentsLimit }, new Date())
    : null;

  if (result === null || !result.ok) {
    // No Sheet o estado fica dentro dele: um notFound() no slot derrubaria a tela.
    if (variant === "page") notFound();
    return (
      <div className="flex flex-col gap-1">
        <SheetTitle>Solicitação não encontrada.</SheetTitle>
        <SheetDescription>Ela não existe ou é de outro setor.</SheetDescription>
      </div>
    );
  }

  const { detail } = result;
  const { capabilities } = detail;
  const admin = isAdmin(actor);
  const title = `Solicitação para ${detail.destinationName}`;
  const Section = variant === "page" ? "h2" : "h3";
  const headingLevel = variant === "page" ? 2 : 3;
  const earlierHref =
    detail.comments.hasEarlier && detail.comments.limit < COMMENTS_MAX_LIMIT
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
        })
      : null;

  // Tudo abaixo do cabeçalho. Na página o aviso de setor inativo e o selo do status
  // moram no `RequestPageHeader`; no Sheet continuam aqui até a Task 17.
  const content = (
    <div className="flex flex-col gap-6">
      {variant === "sheet" && !detail.sectorActive && <ReadOnlySectorNotice />}

      <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2 text-sm">
        {variant === "sheet" && (
          <>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <RequestStatusBadge status={detail.status} />
              {detail.stale && <StaleBadge days={detail.daysInStatus} />}
            </dd>
          </>
        )}
        {admin && (
          <>
            <dt className="text-muted-foreground">Setor</dt>
            <dd>{detail.sectorName}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Destino</dt>
        <dd>
          {destinationLabel(detail.destinationName, detail.destinationIsOther)}
        </dd>
        <dt className="text-muted-foreground">Criada por</dt>
        <dd>
          {detail.createdByName} em {formatDateAtTimeBR(detail.createdAt)}
        </dd>
        {detail.origin && (
          <>
            <dt className="text-muted-foreground">Origem</dt>
            <dd>
              <Link
                href={handoverHref(detail.origin.handoverId)}
                className="underline underline-offset-4"
              >
                Criada na passagem de {detail.origin.shiftName} de{" "}
                {formatDateBR(detail.origin.operationalDate)}
              </Link>
            </dd>
          </>
        )}
      </dl>

      <section className="flex flex-col gap-2">
        <Section className="text-base font-medium">Itens</Section>
        {detail.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum item.</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-lg border">
            {detail.items.map((line) => (
              <li
                key={line.itemId}
                className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
              >
                <span>{line.name}</span>
                <span className="tabular-nums">
                  {formatQuantity(line.quantity)} {line.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {capabilities.canMove && (
        <section className="flex flex-col gap-2">
          <Section className="text-base font-medium">Mudar status</Section>
          <RequestStatusActions
            requestId={detail.id}
            status={detail.status}
            description={detail.description}
            canCancel={capabilities.canCancel}
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <Section className="text-base font-medium">Linha do tempo</Section>
        <RequestTimeline entries={detail.timeline} />
      </section>

      <RequestComments
        requestId={detail.id}
        comments={detail.comments}
        canComment={capabilities.canComment}
        earlierHref={earlierHref}
        headingLevel={headingLevel}
      />
    </div>
  );

  if (variant === "page") {
    return (
      <div className="flex flex-col">
        <RequestPageHeader
          backHref={requestsHref(admin ? detail.sectorId : null)}
          status={detail.status}
          stale={detail.stale}
          daysInStatus={detail.daysInStatus}
          title={title}
          description={detail.description}
          readOnly={!detail.sectorActive}
        />
        {content}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <SheetTitle className="text-xl font-semibold tracking-tight">
          {title}
        </SheetTitle>
        <p className="text-sm whitespace-pre-wrap">{detail.description}</p>
        <a
          href={requestHref(detail.id)}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-fit",
          )}
        >
          <SquareArrowOutUpRight aria-hidden="true" />
          Abrir página completa
        </a>
      </header>
      {content}
    </div>
  );
}
```

- [ ] **Step 6: Rodar e ver passar**

Run: `bunx vitest run src/components/solicitacoes/RequestPageHeader.test.tsx src/components/solicitacoes/RequestDetail.test.tsx`

Expected: PASS (os dois arquivos; os casos antigos do `RequestDetail.test.tsx` não mudam de asserção, fora o do P12 reescrito).

Run: `bunx vitest run "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx" src/components/solicitacoes/RequestSheet.test.tsx src/components/passagens/HandoverDetail.test.tsx src/components/passagens/ReadOnlySectorNotice.test.tsx`

Expected: PASS sem mudar nada (o Sheet segue igual; o aviso de setor inativo não foi tocado).

- [ ] **Step 7: Tipos e lint**

Run: `bun run check-types && bun run lint`

Expected: sem erros (`bun run format` nos arquivos tocados se o Biome reclamar só de formato).

- [ ] **Step 8: `ui-registry.md` no mesmo commit**

1. Entrada nova: com a ferramenta Edit em `.context/ui-registry.md`, troque `### RequestSheet\n- **Status:** ✅ pronto (2026-11-24)` por:

```markdown
### RequestPageHeader
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestPageHeader.tsx` (servidor, sem `"use client"`)
- **Propósito:** o cabeçalho da página `/solicitacoes/[id]` (handoff #5 §1): o voltar, a linha de status, o `h1` e a descrição. Local de propósito (SF-E2): o `PageHero` não tem o espaço entre o voltar e o `h1` nem o voltar de 44 com `ArrowLeft`.
- **Como funciona:** `{ backHref, status, stale, daysInStatus, title, description, readOnly }`. `<header data-slot="request-page-header">` com padding `20 0 36` (`8 0 24` no celular) e gap 18: (1) "Ver todas as solicitações", pílula de 44 (`buttonVariants` `surface` + `pill-sm`, padding `0 18 0 12`, `ArrowLeft` 16 `aria-hidden`); (2) o bloco de `max-w-[880px]` e gap 14, com a linha de status (`flex-wrap`, gap 6: `RequestStatusBadge size="2xl"`, `StaleBadge size="2xl"` só com `stale` e `statusAgeLabel(daysInStatus)` em Geist Mono 13 `--muted-foreground` com `ml-1`), o `h1` (Satoshi 900, 60 com a área útil de 900 ou mais, 48 abaixo, 36 abaixo de 860 de viewport: `@container/main` e `max-md:`, nunca largura lida em JS; line-height 1, `-0.035em`, `text-balance`, `break-words`) e a descrição (18, 16,5 no celular, line-height 1,55, `pre-wrap`, `break-words`, `text-pretty`); (3) com `readOnly`, o `ReadOnlySectorNotice` da D dentro de um `div` de `max-w-[880px]` (SF-D2: a peça compartilhada com a passagem não muda).
- **Usa:** `buttonVariants`, `RequestStatusBadge`, `StaleBadge`, `ReadOnlySectorNotice`, `statusAgeLabel`.
- **Histórico:** 2026-12-02 — criado na Solicitação completa refeita (Task 10, SF-E2, SF-E3, SF-D2).

### RequestSheet
- **Status:** ✅ pronto (2026-11-24)
```

2. `RequestDetail` (a troca e o histórico):

```bash
node scripts/visual/registry.mjs RequestDetail troca 'link "Ver todas as solicitações",' 'o cabeçalho `RequestPageHeader` (o link "Ver todas as solicitações" em pílula de 44, os selos de 30, o texto de dias no status, a descrição e o aviso de setor inativo),'
node scripts/visual/registry.mjs RequestDetail historico '2026-12-02 — Solicitação completa refeita (Task 10, SF-E2): a página monta o `RequestPageHeader`; a linha "Status" da `<dl>` e o aviso de setor inativo saem do corpo da página (o selo e o aviso subiram para o cabeçalho). O preview segue como antes até a Task 17; o corpo vira a constante `content`, que a Task 11 troca pelo `RequestDetailBody`.'
```

Expected: `ok: RequestDetail (troca)` e `ok: RequestDetail (historico)`. Depois `bunx vitest run test/uiRegistryDoc.test.ts` passa (o `RequestPageHeader` é um arquivo novo de `solicitacoes/` e o guarda exige a menção).

- [ ] **Step 9: Commit**

Grave a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-10.txt`:

```
feat(solicitacoes): cabeçalho da página da solicitação

RequestPageHeader (servidor): o voltar em pílula de 44, a linha de status
com os selos de 30 e o texto de dias no status, o h1 de 60, 48 e 36 por
CSS, a descrição e o aviso de setor inativo da D limitado a 880. O
RequestDetail da página passa a montá-lo; a linha Status e o aviso saem do
corpo da página. O preview não muda.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestPageHeader.tsx src/components/solicitacoes/RequestPageHeader.test.tsx src/components/solicitacoes/RequestDetail.tsx src/components/solicitacoes/RequestDetail.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-10.txt`

Expected: hooks verdes. No relatório da tarefa: a `Parte de pixel` do cabeçalho (o `h1` 60/48/36, o selo e o ritmo vertical de `medidas.md §1`) é conferida no passe C4; o `ReadOnlySectorNotice` não foi tocado, então os pares da Passagem de turno não são afetados por esta tarefa.

---

### Task 11: `RequestDetailBody`, `RequestData` e `RequestItems`

**Spec:** §6.2, §6.4 (Dados e Itens do preview), SF-E4, SF-E5, SF-E10 · **Redator:** R6 · **Depende de:** Task 2, Task 3, Task 8, Task 10

**Files:**
- Create: `src/components/solicitacoes/RequestDetailBody.tsx` (a grade da página, os cartões `panel`, a ordem do celular, a lateral sticky; exporta também `PanelSection`)
- Create: `src/components/solicitacoes/RequestData.tsx` (Dados nas duas peles)
- Create: `src/components/solicitacoes/RequestItems.tsx` (Itens nas duas peles)
- Modify: `src/components/solicitacoes/RequestDetail.tsx` (a página monta `RequestPageHeader` + `RequestDetailBody`; o Sheet usa `RequestData`/`RequestItems` com `layout="sheet"`)
- Modify: `.context/ui-registry.md` (três entradas novas e o `Histórico` do `RequestDetail`)
- Test: `src/components/solicitacoes/RequestDetailBody.test.tsx` (novo), `src/components/solicitacoes/RequestData.test.tsx` (novo), `src/components/solicitacoes/RequestItems.test.tsx` (novo), `src/components/solicitacoes/RequestDetail.test.tsx` (muda)

**Interfaces:**
- Consumes (tarefas anteriores, já no código):
  - Task 2: `avatarTilt(key: string): string` em `@/lib/avatarTilt`.
  - Task 3: `Card variant="panel"` (raio 30, padding 26/20, gap 14, `bg-card`; `data-variant="panel"`) e `UserAvatar` com `size={30}`.
  - Task 8: `RequestDetailView.createdById: string` e `RequestDetailView.sectorColor: SectorColor`.
  - Task 10: `RequestPageHeader({ backHref, status, stale, daysInStatus, title, description, readOnly })` em `./RequestPageHeader`; o `RequestDetail` da página já o monta (o "Ver todas", os selos e o aviso de setor inativo saíram do corpo).
- Produces:
  ```ts
  // RequestDetailBody.tsx (servidor, sem "use client")
  export function RequestDetailBody(props: {
    actions: ReactNode | null; data: ReactNode; items: ReactNode; timeline: ReactNode; comments: ReactNode;
  }): JSX.Element;
  export function PanelSection(props: {
    id: string; title: string; size?: "main" | "side";   // h2 24 ("main") ou 22 ("side", o padrão)
    aside?: ReactNode;                                    // à direita do título, pela linha de base
    className?: string; children: ReactNode;
  }): JSX.Element;
  // RequestData.tsx
  export function RequestData(props: { detail: RequestDetailView; showSector: boolean; layout: "page" | "sheet" }): JSX.Element;
  // RequestItems.tsx
  export function RequestItems(props: { items: RequestDetailView["items"]; layout: "page" | "sheet" }): JSX.Element;
  ```
  `PanelSection` não está no contrato: é o auxiliar que as Tasks 13 a 15 podem reaproveitar para o título `h2` dos cartões da lateral; quem não usar não perde nada.

Valores (de `medidas.md` §2 a §7, do protótipo `separacao-admin-escuro.html` e do #4 §8):
- Grade: `minmax(0,1fr) 380`, gap 16 (12 abaixo de 860), `align-items: start`, só com área útil ≥ 940 (`@min-[940px]/main:`). Abaixo, uma coluna (os wrappers em `display: contents` e `order` 1 a 5 nos cartões).
- Lateral: `sticky top-6`, `max-height: calc(100dvh - 48px)`, rolagem interna (SC-D12).
- Cartão `panel`: raio 30, padding 26 (20 no celular), gap 14. `h2`: Satoshi 900, 24 (principal) e 22 (lateral), `-0.02em`.
- Dados (página): `dl` com gap 16; par com gap 6 (Criada por: 8); `dt` Geist Mono 500 11 `.06em` maiúsculo; `dd` Geist 15,5; bolinha de 9; avatar 40 a −3° e gap 12; nome Satoshi 700 15,5; data Geist Mono 500 12,5 (gap 2); Origem em bloco `--accent` raio 18, padding `10 14 10 12`, ícone `Clipboard` 16, gap 10, 14,5/1,35, hover `brightness(1.08)`, `max-md:min-h-11`.
- Dados (preview): bloco `--accent` raio 24, padding `18 20`, grade `auto minmax(0,1fr)`, gap `12 20`, `align-items: center`, 14,5; bolinha de 8; avatar 30 com `avatarTilt(detail.id)`; "{nome} em {data}" num nó só; Origem em link sublinhado.
- Itens (página): `h2` 24 e "N itens" Geist Mono 500 13 à direita pela linha de base (gap 12); lista `--accent` raio 22, padding vertical 4; linha com margem lateral 18, padding vertical 14, gap 16, separador `--border` a partir da 2ª; nome 15,5/1,35; quantidade Satoshi 900 20 `tabular-nums` e unidade Geist Mono 500 12 (gap 6); vazio "Nenhum item." 15.
- Itens (preview): `h3` Satoshi 700 19 `-0.01em`, gap 12; lista `--accent` raio 22, padding vertical 4; linha com margem 16, padding vertical 12, 14,5; "{qtd} {unidade}" Satoshi 700 `tabular-nums`; vazio 14,5.
- Texto sem `line-height` no protótipo usa `leading-[normal]` depois do `text-*`.

- [ ] **Step 1: Escrever os testes que falham**

`src/components/solicitacoes/RequestDetailBody.test.tsx`:
```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PanelSection, RequestDetailBody } from "./RequestDetailBody";

function slots(overrides: { actions?: null } = {}) {
  return (
    <RequestDetailBody
      actions={
        overrides.actions === null ? null : (
          <div data-testid="actions">Mudar status</div>
        )
      }
      data={<div data-testid="data">Dados</div>}
      items={<div data-testid="items">Itens</div>}
      timeline={<div data-testid="timeline">Linha do tempo</div>}
      comments={<div data-testid="comments">Comentários</div>}
    />
  );
}

function cardOf(testId: string): HTMLElement {
  const card = screen.getByTestId(testId).closest('[data-slot="card"]');
  if (!(card instanceof HTMLElement)) throw new Error(`${testId} sem cartão`);
  return card;
}

describe("RequestDetailBody — a ordem", () => {
  it("no DOM e no foco: a coluna principal (Itens, Comentários) e depois a lateral (Mudar status, Dados, Linha do tempo)", () => {
    render(slots());

    const ids = Array.from(document.querySelectorAll("[data-testid]")).map(
      (element) => element.getAttribute("data-testid"),
    );

    expect(ids).toEqual(["items", "comments", "actions", "data", "timeline"]);
  });

  it("na tela do celular a ordem é Mudar status, Dados, Itens, Linha do tempo, Comentários (order 1 a 5 nos cartões)", () => {
    render(slots());

    expect(cardOf("actions")).toHaveClass("order-1");
    expect(cardOf("data")).toHaveClass("order-2");
    expect(cardOf("items")).toHaveClass("order-3");
    expect(cardOf("timeline")).toHaveClass("order-4");
    expect(cardOf("comments")).toHaveClass("order-5");
  });
});

describe("RequestDetailBody — os cartões", () => {
  it("cada fatia é um Card panel", () => {
    render(slots());

    for (const id of ["actions", "data", "items", "timeline", "comments"]) {
      expect(cardOf(id)).toHaveAttribute("data-variant", "panel");
      expect(cardOf(id)).toHaveClass("min-w-0");
    }
  });

  it("sem permissão de mover (actions nulo) o cartão de Mudar status não existe e os outros ficam", () => {
    render(slots({ actions: null }));

    expect(screen.queryByTestId("actions")).toBeNull();
    expect(document.querySelectorAll('[data-slot="card"]')).toHaveLength(4);
    expect(screen.getByTestId("data")).toBeInTheDocument();
  });
});

describe("RequestDetailBody — a grade e a lateral", () => {
  it("duas colunas só com 940 de área útil: 1fr e 380, alinhadas ao topo, gap 12 (16 de 860 em diante)", () => {
    render(slots());

    const body = document.querySelector('[data-slot="request-detail-body"]');
    expect(body).toHaveClass(
      "flex",
      "flex-col",
      "gap-3",
      "md:gap-4",
      "@min-[940px]/main:grid",
      "@min-[940px]/main:grid-cols-[minmax(0,1fr)_380px]",
      "@min-[940px]/main:items-start",
    );
  });

  it("os wrappers das colunas são display: contents abaixo de 940 (os cartões entram na ordem do order)", () => {
    render(slots());

    for (const slot of ["request-detail-main", "request-detail-side"]) {
      const wrapper = document.querySelector(`[data-slot="${slot}"]`);
      expect(wrapper, slot).toHaveClass("contents");
      expect(wrapper, slot).toHaveClass("@min-[940px]/main:flex");
      expect(wrapper, slot).toHaveClass("@min-[940px]/main:min-w-0");
    }
  });

  it("a lateral gruda no topo (top-6), nunca passa da janela (100dvh - 48px) e rola por dentro", () => {
    render(slots());

    const side = document.querySelector('[data-slot="request-detail-side"]');
    expect(side).toHaveClass(
      "@min-[940px]/main:sticky",
      "@min-[940px]/main:top-6",
      "@min-[940px]/main:max-h-[calc(100dvh-48px)]",
      "@min-[940px]/main:overflow-y-auto",
    );
    const main = document.querySelector('[data-slot="request-detail-main"]');
    expect(main).not.toHaveClass("@min-[940px]/main:sticky");
    expect(main?.className).not.toMatch(/overflow/);
  });

  it("nenhum id repetido (a ordem do celular não duplica o conteúdo)", () => {
    render(slots());

    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(screen.getAllByTestId(/.+/)).toHaveLength(5);
  });

  it("não declara cor crua nem hex", () => {
    render(slots());

    expect(document.body.innerHTML).not.toMatch(
      /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
    );
  });
});

describe("PanelSection", () => {
  it("é uma região com nome pelo h2: lateral 22, principal 24", () => {
    render(
      <>
        <PanelSection id="a" title="Mudar status">
          <p>corpo</p>
        </PanelSection>
        <PanelSection id="b" title="Itens" size="main">
          <p>corpo</p>
        </PanelSection>
      </>,
    );

    const side = screen.getByRole("heading", { level: 2, name: "Mudar status" });
    const main = screen.getByRole("heading", { level: 2, name: "Itens" });
    expect(side).toHaveClass("text-[22px]", "font-black", "font-heading");
    expect(main).toHaveClass("text-[24px]", "font-black");
    expect(
      screen.getByRole("region", { name: "Mudar status" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Itens" })).toBeInTheDocument();
  });

  it("o aside fica na mesma linha do título, à direita, pela linha de base", () => {
    render(
      <PanelSection id="c" title="Itens" size="main" aside={<span>3 itens</span>}>
        <p>corpo</p>
      </PanelSection>,
    );

    const row = screen.getByRole("heading", { name: "Itens" }).parentElement;
    expect(row).toHaveClass(
      "flex",
      "items-baseline",
      "justify-between",
      "gap-3",
    );
    expect(row).toContainElement(screen.getByText("3 itens"));
  });

  it("sem aside o título é filho direto da seção e o className de quem usa vence o gap", () => {
    render(
      <PanelSection id="d" title="Linha do tempo" className="gap-4">
        <p>corpo</p>
      </PanelSection>,
    );

    const region = screen.getByRole("region", { name: "Linha do tempo" });
    expect(region).toHaveClass("gap-4");
    expect(region).not.toHaveClass("gap-3.5");
    expect(screen.getByRole("heading", { name: "Linha do tempo" }).parentElement).toBe(
      region,
    );
  });
});
```

`src/components/solicitacoes/RequestData.test.tsx`:
```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { RequestDetailView } from "@/features/requests/types";
import { RequestData } from "./RequestData";

const ID = "11111111-1111-4111-8111-111111111111"; // avatarTilt(ID) = "-1.9deg"
const USER_ID = "22222222-2222-4222-8222-222222222222";
const HANDOVER_ID = "33333333-3333-4333-8333-333333333333";

function detailOf(overrides: Partial<RequestDetailView> = {}): RequestDetailView {
  return {
    id: ID,
    sectorId: "44444444-4444-4444-8444-444444444444",
    sectorName: "Setor Teste",
    sectorActive: true,
    sectorColor: "peach",
    description: "Rolos para a doca",
    destinationName: "Doca 3",
    destinationIsOther: false,
    status: "requested",
    createdById: USER_ID,
    createdByName: "Ana Teste",
    // 12:00Z = 09:00 em São Paulo.
    createdAt: new Date("2026-11-20T12:00:00Z"),
    statusChangedAt: new Date("2026-11-20T12:00:00Z"),
    daysInStatus: 0,
    stale: false,
    origin: null,
    items: [],
    timeline: [],
    comments: { rows: [], total: 0, hasEarlier: false, limit: 50 },
    capabilities: {
      canView: true,
      canMove: true,
      canCancel: true,
      canComment: true,
    },
    ...overrides,
  };
}

const ORIGIN = {
  handoverId: HANDOVER_ID,
  shiftName: "Turno Manhã",
  operationalDate: "2026-11-20",
};

function avatarFrame(): HTMLElement {
  const frame = document.querySelector('[data-slot="user-avatar"]');
  if (!(frame instanceof HTMLElement)) throw new Error("sem avatar");
  return frame;
}

describe("RequestData — página", () => {
  it("é a região 'Dados' (h2 só para leitor de tela) com um dl", () => {
    render(<RequestData detail={detailOf()} showSector layout="page" />);

    const region = screen.getByRole("region", { name: "Dados" });
    expect(
      within(region).getByRole("heading", { level: 2, name: "Dados" }),
    ).toHaveClass("sr-only");
    expect(region.querySelector("dl")).not.toBeNull();
  });

  it("admin: Setor com a bolinha na cor do setor; os rótulos são Geist Mono 11 maiúsculos", () => {
    const { container } = render(
      <RequestData detail={detailOf()} showSector layout="page" />,
    );

    const term = screen.getByText("Setor");
    expect(term.tagName).toBe("DT");
    expect(term).toHaveClass(
      "font-mono",
      "text-[11px]",
      "font-medium",
      "tracking-[0.06em]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
    const dot = container.querySelector("dd > span[aria-hidden]");
    expect(dot).toHaveClass("size-[9px]", "rounded-full", "bg-sector-peach");
  });

  it("operador (showSector=false): nenhuma linha Setor, mesmo com o nome no dado", () => {
    render(
      <RequestData detail={detailOf()} showSector={false} layout="page" />,
    );

    expect(screen.queryByText("Setor")).toBeNull();
    expect(screen.queryByText("Setor Teste")).toBeNull();
    expect(screen.getByText("Destino")).toBeInTheDocument();
  });

  it("cada cor da paleta troca só a classe da bolinha", () => {
    const { container, rerender } = render(
      <RequestData
        detail={detailOf({ sectorColor: "lilac" })}
        showSector
        layout="page"
      />,
    );
    expect(container.querySelector("dd > span[aria-hidden]")).toHaveClass(
      "bg-sector-lilac",
    );

    rerender(
      <RequestData
        detail={detailOf({ sectorColor: "green" })}
        showSector
        layout="page"
      />,
    );
    const dot = container.querySelector("dd > span[aria-hidden]");
    expect(dot).toHaveClass("bg-sector-green");
    expect(dot).not.toHaveClass("bg-sector-lilac");
  });

  it("Destino: o rótulo de 'Outro' leva a marca; o texto longo quebra", () => {
    const long = "Galpão".repeat(14); // 84 caracteres sem espaço
    render(
      <RequestData
        detail={detailOf({
          destinationName: long,
          destinationIsOther: true,
        })}
        showSector={false}
        layout="page"
      />,
    );

    const value = screen.getByText(`${long} (outro destino)`);
    expect(value.tagName).toBe("DD");
    expect(value).toHaveClass("min-w-0", "break-words", "text-[15.5px]");
  });

  it("Criada por: avatar de 40 pela rota, a −3° fixo, nome e data em nós separados", () => {
    render(<RequestData detail={detailOf()} showSector={false} layout="page" />);

    const frame = avatarFrame();
    expect(frame).toHaveClass("size-[40px]", "rounded-[14px]");
    expect(frame.style.transform).toBe("rotate(-3deg)");
    expect(frame.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${USER_ID}`,
    );
    const name = screen.getByText("Ana Teste");
    expect(name).toHaveClass("font-heading", "font-bold", "text-[15.5px]");
    const when = screen.getByText("20/11/2026 às 09:00");
    expect(when).toHaveClass("font-mono", "text-[12.5px]");
    expect(name.parentElement).toBe(when.parentElement);
  });

  it("a data é a de São Paulo (02:59Z ainda é o dia anterior)", () => {
    render(
      <RequestData
        detail={detailOf({ createdAt: new Date("2026-11-21T02:59:00Z") })}
        showSector={false}
        layout="page"
      />,
    );

    expect(screen.getByText("20/11/2026 às 23:59")).toBeInTheDocument();
  });

  it("Origem: bloco com o ícone, link para a passagem e alvo de 44 no celular", () => {
    render(
      <RequestData
        detail={detailOf({ origin: ORIGIN })}
        showSector={false}
        layout="page"
      />,
    );

    const link = screen.getByRole("link", {
      name: "Criada na passagem de Turno Manhã de 20/11/2026",
    });
    expect(link).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
    expect(link).toHaveClass(
      "inline-flex",
      "rounded-[18px]",
      "bg-accent",
      "hover:brightness-[1.08]",
      "max-md:min-h-11",
    );
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Origem")).toBeInTheDocument();
  });

  it("sem origem a linha Origem não existe", () => {
    render(<RequestData detail={detailOf()} showSector layout="page" />);

    expect(screen.queryByText("Origem")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("RequestData — preview (sheet)", () => {
  it("é um dl em bloco accent de raio 24, grade auto/1fr e sem título", () => {
    const { container } = render(
      <RequestData detail={detailOf()} showSector layout="sheet" />,
    );

    const list = container.querySelector("dl");
    expect(list).toHaveClass(
      "grid",
      "grid-cols-[auto_minmax(0,1fr)]",
      "items-center",
      "gap-x-5",
      "gap-y-3",
      "rounded-[24px]",
      "bg-accent",
      "text-[14.5px]",
    );
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("Criada por: avatar de 30 com a inclinação do id e '{nome} em {data}' num nó só", () => {
    render(<RequestData detail={detailOf()} showSector={false} layout="sheet" />);

    const frame = avatarFrame();
    expect(frame).toHaveClass("size-[30px]", "rounded-[10px]");
    expect(frame.style.transform).toBe("rotate(-1.9deg)");
    expect(frame.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${USER_ID}`,
    );
    expect(
      screen.getByText("Ana Teste em 20/11/2026 às 09:00"),
    ).toBeInTheDocument();
  });

  it("Setor (admin) com a bolinha de 8; o operador não vê a linha", () => {
    const { container, rerender } = render(
      <RequestData detail={detailOf()} showSector layout="sheet" />,
    );
    expect(container.querySelector("dd > span[aria-hidden]")).toHaveClass(
      "size-2",
      "bg-sector-peach",
    );

    rerender(
      <RequestData detail={detailOf()} showSector={false} layout="sheet" />,
    );
    expect(screen.queryByText("Setor")).toBeNull();
  });

  it("Origem é um link sublinhado (sem o bloco da página)", () => {
    render(
      <RequestData
        detail={detailOf({ origin: ORIGIN })}
        showSector
        layout="sheet"
      />,
    );

    const link = screen.getByRole("link", {
      name: "Criada na passagem de Turno Manhã de 20/11/2026",
    });
    expect(link).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
    expect(link).toHaveClass("underline", "underline-offset-4");
    expect(link).not.toHaveClass("rounded-[18px]");
    expect(link.querySelector("svg")).toBeNull();
  });
});
```

`src/components/solicitacoes/RequestItems.test.tsx`:
```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RequestItems } from "./RequestItems";

function lines(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    itemId: `item-${index}`,
    name: `Item ${String(index + 1).padStart(2, "0")}`,
    unit: "rolo",
    quantity: index + 1,
  }));
}

describe("RequestItems — página", () => {
  it("é a região 'Itens' com o h2 de 24 e a contagem à direita", () => {
    render(<RequestItems items={lines(3)} layout="page" />);

    const region = screen.getByRole("region", { name: "Itens" });
    const title = within(region).getByRole("heading", {
      level: 2,
      name: "Itens",
    });
    expect(title).toHaveClass("text-[24px]", "font-black");
    const count = within(region).getByText("3 itens");
    expect(count).toHaveClass(
      "font-mono",
      "text-[13px]",
      "font-medium",
      "text-muted-foreground",
    );
    expect(title.parentElement).toContainElement(count);
  });

  it.each([
    [0, "0 itens"],
    [1, "1 item"],
    [2, "2 itens"],
    [50, "50 itens"],
  ] as const)("%i itens: a contagem diz '%s'", (total, label) => {
    render(<RequestItems items={lines(total)} layout="page" />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryAllByRole("listitem")).toHaveLength(total);
  });

  it("sem itens: 'Nenhum item.' e nenhuma lista", () => {
    render(<RequestItems items={[]} layout="page" />);

    expect(screen.getByText("Nenhum item.")).toHaveClass(
      "text-[15px]",
      "text-muted-foreground",
    );
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("a lista é um bloco accent de raio 22; a 1ª linha sem separador, as outras com", () => {
    render(<RequestItems items={lines(3)} layout="page" />);

    expect(screen.getByRole("list")).toHaveClass(
      "rounded-[22px]",
      "bg-accent",
      "py-1",
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveClass("first:border-t-0");
    for (const row of rows) {
      expect(row).toHaveClass("mx-[18px]", "py-3.5", "border-t", "gap-4");
    }
  });

  it("quantidade Satoshi 900 20 com milhar pt-BR e unidade mono 12; o texto '12 rolo' é um nó acessível só", () => {
    render(
      <RequestItems
        items={[
          { itemId: "a", name: "Rolo", unit: "rolo", quantity: 12 },
          { itemId: "b", name: "Caixa", unit: "caixas", quantity: 99_999 },
        ]}
        layout="page"
      />,
    );

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("12 rolo");
    expect(second).toHaveTextContent("99.999 caixas");
    const quantity = within(first as HTMLElement).getByText("12");
    expect(quantity).toHaveClass(
      "font-heading",
      "text-[20px]",
      "font-black",
      "tabular-nums",
    );
    const unit = within(first as HTMLElement).getByText("rolo");
    expect(unit).toHaveClass("font-mono", "text-[12px]", "text-muted-foreground");
    expect(quantity.parentElement).toBe(unit.parentElement);
    expect(quantity.parentElement?.textContent).toBe("12 rolo");
  });

  it("nome longo sem espaço quebra e não empurra a quantidade", () => {
    render(
      <RequestItems
        items={[
          {
            itemId: "a",
            name: "Paletizadora".repeat(12),
            unit: "un",
            quantity: 1,
          },
        ]}
        layout="page"
      />,
    );

    const name = screen.getByText("Paletizadora".repeat(12));
    expect(name).toHaveClass("min-w-0", "break-words", "text-[15.5px]");
  });
});

describe("RequestItems — preview (sheet)", () => {
  it("o título é um h3 de 19 em Satoshi 700, sem a contagem", () => {
    render(<RequestItems items={lines(2)} layout="sheet" />);

    const title = screen.getByRole("heading", { level: 3, name: "Itens" });
    expect(title).toHaveClass(
      "font-heading",
      "text-[19px]",
      "font-bold",
      "tracking-[-0.01em]",
    );
    expect(screen.queryByText("2 itens")).toBeNull();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("linhas com margem 16 e padding 12; '{qtd} {unidade}' num nó só", () => {
    render(
      <RequestItems
        items={[{ itemId: "a", name: "Rolo", unit: "rolo", quantity: 12 }]}
        layout="sheet"
      />,
    );

    const row = screen.getByRole("listitem");
    expect(row).toHaveClass("mx-4", "py-3", "text-[14.5px]");
    const value = screen.getByText("12 rolo");
    expect(value).toHaveClass("font-heading", "font-bold", "tabular-nums");
    expect(screen.getByRole("list")).toHaveClass("rounded-[22px]", "bg-accent");
  });

  it("sem itens: 'Nenhum item.' em 14,5", () => {
    render(<RequestItems items={[]} layout="sheet" />);

    expect(screen.getByText("Nenhum item.")).toHaveClass(
      "text-[14.5px]",
      "text-muted-foreground",
    );
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("50 itens: 50 linhas", () => {
    render(<RequestItems items={lines(50)} layout="sheet" />);

    expect(screen.getAllByRole("listitem")).toHaveLength(50);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestDetailBody.test.tsx src/components/solicitacoes/RequestData.test.tsx src/components/solicitacoes/RequestItems.test.tsx` · Expected: FAIL com "Failed to resolve import "./RequestDetailBody"" (e o mesmo para `./RequestData` e `./RequestItems`).

- [ ] **Step 3: Implementar `RequestDetailBody.tsx`**

`src/components/solicitacoes/RequestDetailBody.tsx`:
```tsx
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// O corpo da página da solicitação (SF-E4). Duas colunas só com 940 de área útil
// (`@container/main` do layout do app; a largura nunca é lida em JS): a principal
// (Itens, Comentários) e a lateral sticky (Mudar status, Dados, Linha do tempo).
// Abaixo disso é uma coluna só, na ordem Mudar status, Dados, Itens, Linha do
// tempo, Comentários: os wrappers das colunas viram `display: contents` e o
// `order` de cada cartão põe a ordem. No DOM (e no foco) a coluna principal vem
// primeiro (SC-D11). Classes sempre inteiras: o Tailwind só gera o que lê.
const TITLE_CLASS = {
  main: "font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em]",
  side: "font-heading text-[22px] leading-[normal] font-black tracking-[-0.02em]",
} as const;

// Um cartão `panel` com o conteúdo e a posição no celular. `actions` nulo (sem
// permissão de mover) não desenha o cartão.
function Slot({ order, children }: { order: string; children: ReactNode }) {
  return (
    <Card variant="panel" className={cn("min-w-0", order)}>
      {children}
    </Card>
  );
}

export function RequestDetailBody({
  actions,
  data,
  items,
  timeline,
  comments,
}: {
  actions: ReactNode | null;
  data: ReactNode;
  items: ReactNode;
  timeline: ReactNode;
  comments: ReactNode;
}) {
  return (
    <div
      data-slot="request-detail-body"
      className="flex flex-col gap-3 md:gap-4 @min-[940px]/main:grid @min-[940px]/main:grid-cols-[minmax(0,1fr)_380px] @min-[940px]/main:items-start"
    >
      <div
        data-slot="request-detail-main"
        className="contents @min-[940px]/main:flex @min-[940px]/main:min-w-0 @min-[940px]/main:flex-col @min-[940px]/main:gap-4"
      >
        <Slot order="order-3">{items}</Slot>
        <Slot order="order-5">{comments}</Slot>
      </div>
      <div
        data-slot="request-detail-side"
        className="contents @min-[940px]/main:sticky @min-[940px]/main:top-6 @min-[940px]/main:flex @min-[940px]/main:max-h-[calc(100dvh-48px)] @min-[940px]/main:min-w-0 @min-[940px]/main:flex-col @min-[940px]/main:gap-4 @min-[940px]/main:overflow-y-auto"
      >
        {actions === null ? null : <Slot order="order-1">{actions}</Slot>}
        <Slot order="order-2">{data}</Slot>
        <Slot order="order-4">{timeline}</Slot>
      </div>
    </div>
  );
}

// A fatia de um cartão: região com nome (o `h2`), o título e, opcionalmente, algo à
// direita dele pela linha de base ("N itens"). `main` é o `h2` de 24 da coluna
// principal; `side`, o de 22 da lateral. O gap de 14 é o do cartão `panel`.
export function PanelSection({
  id,
  title,
  size = "side",
  aside,
  className,
  children,
}: {
  id: string;
  title: string;
  size?: "main" | "side";
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const heading = (
    <h2 id={id} className={TITLE_CLASS[size]}>
      {title}
    </h2>
  );
  return (
    <section
      aria-labelledby={id}
      className={cn("flex min-w-0 flex-col gap-3.5", className)}
    >
      {aside === undefined ? (
        heading
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          {heading}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
```

`src/components/solicitacoes/RequestItems.tsx`:
```tsx
import { formatQuantity } from "@/features/handovers/quantity";
import { itemCountLabel } from "@/features/requests/text";
import type { RequestDetailView } from "@/features/requests/types";

import { PanelSection } from "./RequestDetailBody";

// Itens da solicitação, nas duas peles (a da página, em cartão `panel`, e a do
// preview, em bloco). O texto "{qtd} {unidade}" fica num nó acessível só: o E2E
// procura "12 rolo". Classes inteiras e estáticas.
export function RequestItems({
  items,
  layout,
}: {
  items: RequestDetailView["items"];
  layout: "page" | "sheet";
}) {
  if (layout === "sheet") {
    return (
      <section className="flex min-w-0 flex-col gap-3">
        <h3 className="font-heading text-[19px] leading-[normal] font-bold tracking-[-0.01em]">
          Itens
        </h3>
        {items.length === 0 ? (
          <p className="text-[14.5px] leading-[normal] text-muted-foreground">
            Nenhum item.
          </p>
        ) : (
          <ul className="flex flex-col rounded-[22px] bg-accent py-1">
            {items.map((line) => (
              <li
                key={line.itemId}
                className="mx-4 flex items-center justify-between gap-3 border-t border-border py-3 text-[14.5px] leading-[normal] first:border-t-0"
              >
                <span className="min-w-0 break-words">{line.name}</span>
                <span className="flex-none font-heading font-bold tabular-nums">
                  {formatQuantity(line.quantity)} {line.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <PanelSection
      id="request-items-title"
      title="Itens"
      size="main"
      aside={
        <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
          {itemCountLabel(items.length)}
        </span>
      }
    >
      {items.length === 0 ? (
        <p className="text-[15px] leading-[normal] text-muted-foreground">
          Nenhum item.
        </p>
      ) : (
        <ul className="flex flex-col rounded-[22px] bg-accent py-1">
          {items.map((line) => (
            <li
              key={line.itemId}
              className="mx-[18px] flex items-center justify-between gap-4 border-t border-border py-3.5 first:border-t-0"
            >
              <span className="min-w-0 text-[15.5px] leading-[1.35] break-words">
                {line.name}
              </span>
              <span className="flex flex-none items-baseline gap-1.5">
                <span className="font-heading text-[20px] leading-[normal] font-black tabular-nums">
                  {formatQuantity(line.quantity)}
                </span>{" "}
                <span className="font-mono text-[12px] leading-[normal] font-medium text-muted-foreground">
                  {line.unit}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </PanelSection>
  );
}
```

`src/components/solicitacoes/RequestData.tsx`:
```tsx
import { Clipboard } from "lucide-react";
import Link from "next/link";

import { UserAvatar } from "@/components/app-shell/UserAvatar";
import {
  formatDateAtTimeBR,
  formatDateBR,
} from "@/features/handovers/saoPaulo";
import { handoverHref } from "@/features/handovers/urls";
import { destinationLabel } from "@/features/requests/text";
import type { RequestDetailView } from "@/features/requests/types";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { avatarTilt } from "@/lib/avatarTilt";
import { avatarUrl } from "@/lib/avatarUrl";
import { cn } from "@/lib/utils";

// Dados da solicitação nas duas peles (SF-E10). Servidor, sem estado. O setor só
// aparece para quem tem `showSector` (o admin); o status saiu daqui: vive no
// cabeçalho da página e na barra do preview.
const TERM =
  "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function originText(origin: NonNullable<RequestDetailView["origin"]>): string {
  return `Criada na passagem de ${origin.shiftName} de ${formatDateBR(origin.operationalDate)}`;
}

export function RequestData({
  detail,
  showSector,
  layout,
}: {
  detail: RequestDetailView;
  showSector: boolean;
  layout: "page" | "sheet";
}) {
  const destination = destinationLabel(
    detail.destinationName,
    detail.destinationIsOther,
  );
  const createdAt = formatDateAtTimeBR(detail.createdAt);
  const avatar = avatarUrl(detail.createdById);

  if (layout === "sheet") {
    return (
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 rounded-[24px] bg-accent px-5 py-[18px] text-[14.5px] leading-[normal]">
        {showSector && (
          <>
            <dt className={TERM}>Setor</dt>
            <dd className="flex min-w-0 items-center gap-2 break-words">
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 flex-none rounded-full",
                  SECTOR_COLOR_BG[detail.sectorColor],
                )}
              />
              {detail.sectorName}
            </dd>
          </>
        )}
        <dt className={TERM}>Destino</dt>
        <dd className="min-w-0 break-words">{destination}</dd>
        <dt className={TERM}>Criada por</dt>
        <dd className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            src={avatar}
            size={30}
            tilt={Number.parseFloat(avatarTilt(detail.id))}
          />
          <span className="min-w-0 break-words">
            {detail.createdByName} em {createdAt}
          </span>
        </dd>
        {detail.origin && (
          <>
            <dt className={TERM}>Origem</dt>
            <dd className="min-w-0">
              <Link
                href={handoverHref(detail.origin.handoverId)}
                className="underline decoration-muted-foreground underline-offset-4"
              >
                {originText(detail.origin)}
              </Link>
            </dd>
          </>
        )}
      </dl>
    );
  }

  return (
    <section aria-labelledby="request-data-title">
      <h2 id="request-data-title" className="sr-only">
        Dados
      </h2>
      <dl className="flex flex-col gap-4">
        {showSector && (
          <div className="flex flex-col gap-1.5">
            <dt className={TERM}>Setor</dt>
            <dd className="flex min-w-0 items-center gap-2 text-[15.5px] leading-[normal] break-words">
              <span
                aria-hidden="true"
                className={cn(
                  "size-[9px] flex-none rounded-full",
                  SECTOR_COLOR_BG[detail.sectorColor],
                )}
              />
              {detail.sectorName}
            </dd>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <dt className={TERM}>Destino</dt>
          <dd className="min-w-0 text-[15.5px] leading-[normal] break-words">
            {destination}
          </dd>
        </div>
        <div className="flex flex-col gap-2">
          <dt className={TERM}>Criada por</dt>
          <dd className="flex min-w-0 items-center gap-3">
            <UserAvatar src={avatar} size={40} tilt={-3} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-heading text-[15.5px] leading-[normal] font-bold break-words">
                {detail.createdByName}
              </span>
              <span className="font-mono text-[12.5px] leading-[normal] font-medium text-muted-foreground">
                {createdAt}
              </span>
            </span>
          </dd>
        </div>
        {detail.origin && (
          <div className="flex flex-col gap-1.5">
            <dt className={TERM}>Origem</dt>
            <dd>
              <Link
                href={handoverHref(detail.origin.handoverId)}
                className="inline-flex max-w-full items-center gap-2.5 rounded-[18px] bg-accent py-2.5 pr-3.5 pl-3 text-[14.5px] leading-[1.35] hover:brightness-[1.08] max-md:min-h-11"
              >
                <Clipboard
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 flex-none"
                />
                <span className="min-w-0 break-words">
                  {originText(detail.origin)}
                </span>
              </Link>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestDetailBody.test.tsx src/components/solicitacoes/RequestData.test.tsx src/components/solicitacoes/RequestItems.test.tsx` · Expected: PASS (os três arquivos). Se algum `toHaveClass` falhar por causa do `twMerge` (o `cn` descarta a classe duplicada), a classe do teste e a do código estão diferentes: ajuste o teste para a classe do código, nunca o contrário (o código segue `medidas.md`).

- [ ] **Step 5: Atualizar os testes do `RequestDetail` (os que citam o DOM antigo e os novos)**

Em `src/components/solicitacoes/RequestDetail.test.tsx`:

(a) no teste `"página: h1 com o destino, descrição, propriedades e link para todas"`, troque a asserção do "Criada por" (a data e o nome agora ficam em nós separados):
```tsx
    expect(
      screen.getByText("Ana Teste em 20/11/2026 às 09:00"),
    ).toBeInTheDocument();
```
por:
```tsx
    const data = screen.getByRole("region", { name: "Dados" });
    expect(within(data).getByText("Ana Teste")).toBeInTheDocument();
    expect(
      within(data).getByText("20/11/2026 às 09:00"),
    ).toBeInTheDocument();
    expect(within(data).getByText("Doca 3")).toBeInTheDocument();
```
e troque a linha `expect(screen.getByText("Doca 3")).toBeInTheDocument();` (logo acima) por nada (a asserção de `Doca 3` agora é a de dentro da região; apague a linha antiga para o teste não conferir duas vezes).

(b) no teste `"seções: h2 na página e h3 no Sheet"`, acrescente a seção `"Dados"` (o `h2` só para leitor de tela):
```tsx
    for (const name of [
      "Dados",
      "Itens",
      "Mudar status",
      "Linha do tempo",
      "Comentários",
    ]) {
```

(c) acrescente, depois do teste `"seções no Sheet são h3"`, os testes novos:
```tsx
  it("página: a coluna principal vem antes da lateral no DOM (SC-D11) e cada seção é uma região com nome", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const regions = ["Itens", "Mudar status", "Dados", "Linha do tempo"].map(
      (name) => screen.getByRole("region", { name }),
    );
    for (const [index, region] of regions.entries()) {
      const next = regions[index + 1];
      if (!next) continue;
      expect(
        region.compareDocumentPosition(next) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        `${region.getAttribute("aria-labelledby")} antes de ${next.getAttribute("aria-labelledby")}`,
      ).toBeTruthy();
    }
    const ids = Array.from(document.querySelectorAll("[id]")).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("página: o avatar de 'Criada por' vem da rota, pelo id de quem criou", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const data = screen.getByRole("region", { name: "Dados" });
    expect(data.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${ana.id}`,
    );
  });

  it("página do admin: o setor vem com a bolinha na cor do setor", async () => {
    const sector = await insertSector(db, "Setor Cor", { color: "green" });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      name: "Ana Teste",
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("admin", sector.id, "admin-1");

    await page(created.id);

    const data = screen.getByRole("region", { name: "Dados" });
    expect(within(data).getByText("Setor Cor")).toBeInTheDocument();
    expect(data.querySelector("dd > span[aria-hidden]")).toHaveClass(
      "bg-sector-green",
    );
  });

  it("Sheet: Dados em bloco (sem região nem h2), '{nome} em {data}' num nó e o setor só para o admin", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await sheet(created.id);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText("Ana Teste em 20/11/2026 às 09:00"),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole("region", { name: "Dados" })).toBeNull();
    expect(within(dialog).queryByRole("heading", { name: "Dados" })).toBeNull();
    expect(within(dialog).queryByText("Setor")).toBeNull();
  });
```
Os testes `"itens com quantidade e unidade"` (`toHaveTextContent("1.200 rolos")` no `li`), `"sem itens mostra 'Nenhum item.'"`, `"origem: link para a passagem…"`, `"sem origem a linha Origem não aparece"`, `"página do admin: mostra o setor…"` e `"destino digitado ('Outro')…"` **ficam como estão** e continuam verdes (o `li` tem "1.200 rolos" porque o espaço entre os dois `span` é um nó de texto).

- [ ] **Step 6: Montar a página e o Sheet com as peças novas**

Substitua `src/components/solicitacoes/RequestDetail.tsx` inteiro por (a parte de cima, até `getRequestDetail`, é a de hoje; a página usa o `RequestPageHeader` da Task 10; o ramo do Sheet segue o de hoje, só com `RequestData` e `RequestItems` no lugar do `<dl>` e dos Itens, e a linha de status provisória que a Task 17 move para a barra):
```tsx
import { SquareArrowOutUpRight } from "lucide-react";
import { notFound } from "next/navigation";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { db } from "@/db";
import { idSchema } from "@/features/admin/schemas";
import { isAdmin } from "@/features/authz/authz";
import { getRequestDetail } from "@/features/requests/detail";
import {
  COMMENTS_MAX_LIMIT,
  COMMENTS_PAGE_SIZE,
} from "@/features/requests/limits";
import { requestHref, requestsHref } from "@/features/requests/urls";
import { requireUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

import { RequestComments } from "./RequestComments";
import { RequestData } from "./RequestData";
import { PanelSection, RequestDetailBody } from "./RequestDetailBody";
import { RequestItems } from "./RequestItems";
import { RequestPageHeader } from "./RequestPageHeader";
import { RequestStatusActions } from "./RequestStatusActions";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { RequestTimeline } from "./RequestTimeline";
import { StaleBadge } from "./StaleBadge";

type RequestDetailProps = {
  id: string;
  variant: "page" | "sheet";
  commentsLimit: number;
};

// Mesmo componente servidor na página completa e no Sheet (rota interceptada).
export async function RequestDetail({
  id,
  variant,
  commentsLimit,
}: RequestDetailProps) {
  const actor = await requireUser();
  const result = idSchema.safeParse(id).success
    ? await getRequestDetail(db, actor, { id, commentsLimit }, new Date())
    : null;

  if (result === null || !result.ok) {
    // No Sheet o estado fica dentro dele: um notFound() no slot derrubaria a tela.
    if (variant === "page") notFound();
    return (
      <div className="flex flex-col gap-1">
        <SheetTitle>Solicitação não encontrada.</SheetTitle>
        <SheetDescription>Ela não existe ou é de outro setor.</SheetDescription>
      </div>
    );
  }

  const { detail } = result;
  const { capabilities } = detail;
  const admin = isAdmin(actor);
  const title = `Solicitação para ${detail.destinationName}`;
  const earlierHref =
    detail.comments.hasEarlier && detail.comments.limit < COMMENTS_MAX_LIMIT
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
        })
      : null;

  if (variant === "page") {
    return (
      <div className="flex flex-col">
        <RequestPageHeader
          backHref={requestsHref(admin ? detail.sectorId : null)}
          status={detail.status}
          stale={detail.stale}
          daysInStatus={detail.daysInStatus}
          title={title}
          description={detail.description}
          readOnly={!detail.sectorActive}
        />
        <RequestDetailBody
          actions={
            capabilities.canMove ? (
              <PanelSection id="request-actions-title" title="Mudar status">
                <RequestStatusActions
                  requestId={detail.id}
                  status={detail.status}
                  description={detail.description}
                  canCancel={capabilities.canCancel}
                />
              </PanelSection>
            ) : null
          }
          data={<RequestData detail={detail} showSector={admin} layout="page" />}
          items={<RequestItems items={detail.items} layout="page" />}
          timeline={
            <PanelSection
              id="request-timeline-title"
              title="Linha do tempo"
              className="gap-4"
            >
              <RequestTimeline entries={detail.timeline} />
            </PanelSection>
          }
          comments={
            <RequestComments
              requestId={detail.id}
              comments={detail.comments}
              canComment={capabilities.canComment}
              earlierHref={earlierHref}
              headingLevel={2}
            />
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <SheetTitle className="text-xl font-semibold tracking-tight">
          {title}
        </SheetTitle>
        <p className="text-sm whitespace-pre-wrap">{detail.description}</p>
        <a
          href={requestHref(detail.id)}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-fit",
          )}
        >
          <SquareArrowOutUpRight aria-hidden="true" />
          Abrir página completa
        </a>
      </header>

      {!detail.sectorActive && <ReadOnlySectorNotice />}

      {/* Provisório até a Task 17: o status vai para a barra do topo do Sheet. */}
      <div className="flex flex-wrap items-center gap-2">
        <RequestStatusBadge status={detail.status} />
        {detail.stale && <StaleBadge days={detail.daysInStatus} />}
      </div>

      <RequestData detail={detail} showSector={admin} layout="sheet" />

      <RequestItems items={detail.items} layout="sheet" />

      {capabilities.canMove && (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-medium">Mudar status</h3>
          <RequestStatusActions
            requestId={detail.id}
            status={detail.status}
            description={detail.description}
            canCancel={capabilities.canCancel}
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="text-base font-medium">Linha do tempo</h3>
        <RequestTimeline entries={detail.timeline} />
      </section>

      <RequestComments
        requestId={detail.id}
        comments={detail.comments}
        canComment={capabilities.canComment}
        earlierHref={earlierHref}
        headingLevel={3}
      />
    </div>
  );
}
```
Antes de gravar, confira com `git diff` o que a Task 10 deixou no topo do arquivo (o `RequestPageHeader` e os imports): se ela já tem o ramo da página montado de outra forma, mantenha os props dela e troque só o corpo (`RequestDetailBody` e as três peças).

- [ ] **Step 7: Rodar os testes do detalhe** — Run: `bunx vitest run src/components/solicitacoes/RequestDetail.test.tsx src/components/solicitacoes/RequestDetailBody.test.tsx src/components/solicitacoes/RequestData.test.tsx src/components/solicitacoes/RequestItems.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx"` · Expected: PASS. Confira também os que importam peças tocadas: `grep -rl "RequestDetail\b" src test e2e` (o `page.test.tsx` do `@detalhe` mocka o `RequestDetail`; o E2E `e2e/solicitacoes.spec.ts` procura `12 rolo` em `text(page, "12 rolo", { exact: true })`, que casa com o `span` que envolve o número e a unidade, e o `Criada na passagem de Turno Dia de …`, que continua o nome do link).

- [ ] **Step 8: Registrar no `ui-registry.md`** — três entradas novas, antes de `### RequestSheet`, e o `Histórico` do `RequestDetail`.

Edit em `.context/ui-registry.md`, `old_string` = `### RequestSheet\n- **Status:** ✅ pronto (2026-11-24)` (a linha `### RequestSheet` é única), `new_string`:
```markdown
### RequestDetailBody
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestDetailBody.tsx`
- **Propósito:** o corpo da página da solicitação: a grade de duas colunas e a ordem do celular (SF-E4).
- **Como funciona:** servidor, sem estado. Recebe cinco fatias (`actions` nulo sem permissão de mover, `data`, `items`, `timeline`, `comments`) e as põe em cartões `Card variant="panel"`. Com 940 de área útil (`@min-[940px]/main:`, o `@container/main` do layout do app; nenhuma largura lida em JS) vira `minmax(0,1fr) 380` com gap 16, `items-start`: a principal (Itens, Comentários) e a lateral sticky (`top-6`, `max-height: calc(100dvh - 48px)`, rolagem interna: Mudar status, Dados, Linha do tempo). Abaixo, uma coluna com gap 12 (16 de 860 em diante): os dois wrappers são `display: contents` e o `order` 1 a 5 de cada cartão põe a ordem Mudar status, Dados, Itens, Linha do tempo, Comentários; no DOM e no foco a principal vem primeiro (SC-D11). Exporta também `PanelSection`: a região com nome pelo `h2` (24 `main` ou 22 `side`, Satoshi 900 `-0.02em`), com um `aside` opcional à direita pela linha de base.
- **Usa:** `Card` (`panel`).
- **Histórico:** 2026-12-02 — criado na F (Task 11).

### RequestData
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestData.tsx`
- **Propósito:** os Dados da solicitação (setor, destino, quem criou, origem) nas duas peles.
- **Como funciona:** servidor. `layout="page"`: região "Dados" (`h2` `sr-only`) com um `dl` em coluna (gap 16): `dt` Geist Mono 11 maiúsculo, `dd` 15,5; Setor só com `showSector` (o admin), com a bolinha de 9 na cor do setor (`SECTOR_COLOR_BG[sectorColor]`); Criada por com o `UserAvatar` 40 a −3° (`avatarUrl(createdById)`), o nome (Satoshi 700) e a data (Geist Mono 12,5) em nós separados; Origem em bloco `accent` raio 18 com `Clipboard` (alvo de 44 no celular). `layout="sheet"`: um `dl` em bloco `accent` raio 24, grade `auto minmax(0,1fr)`, bolinha de 8, `UserAvatar` 30 com `avatarTilt(detail.id)` e "{nome} em {data}" num nó só, Origem como link sublinhado. O status não está aqui (vive no cabeçalho da página e na barra do preview).
- **Usa:** `UserAvatar`, `avatarUrl`, `avatarTilt`, `SECTOR_COLOR_BG`, `destinationLabel`, `formatDateAtTimeBR`, `handoverHref`.
- **Histórico:** 2026-12-02 — criado na F (Task 11).

### RequestItems
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestItems.tsx`
- **Propósito:** os itens da solicitação nas duas peles.
- **Como funciona:** servidor. `layout="page"`: `PanelSection` com `h2` 24 e "N itens" (`itemCountLabel`, Geist Mono 13) à direita; lista `accent` raio 22 com linhas de margem 18 e padding 14 (separador `border` a partir da 2ª); nome 15,5, quantidade Satoshi 900 20 `tabular-nums` e unidade Geist Mono 12 num `span` só (o texto "12 rolo" é um nó acessível). `layout="sheet"`: `h3` Satoshi 700 19 e linhas de margem 16 e padding 12 com "{qtd} {unidade}" Satoshi 700. Vazio: "Nenhum item." nas duas.
- **Usa:** `PanelSection`, `formatQuantity`, `itemCountLabel`.
- **Histórico:** 2026-12-02 — criado na F (Task 11).

### RequestSheet
- **Status:** ✅ pronto (2026-11-24)
```
e depois:
`node scripts/visual/registry.mjs RequestDetail historico "2026-12-02 — F (Task 11): a página monta o RequestPageHeader e o RequestDetailBody (duas colunas, cartões panel); Dados, Itens e a linha do tempo da lateral vêm de RequestData, RequestItems e PanelSection; o Sheet usa RequestData e RequestItems com layout sheet (o status do Sheet fica provisório até a Task 17)."`

- [ ] **Step 9: Verificar** — Run: `bunx biome format --write src/components/solicitacoes/RequestDetailBody.tsx src/components/solicitacoes/RequestData.tsx src/components/solicitacoes/RequestItems.tsx src/components/solicitacoes/RequestDetail.tsx src/components/solicitacoes/RequestDetailBody.test.tsx src/components/solicitacoes/RequestData.test.tsx src/components/solicitacoes/RequestItems.test.tsx src/components/solicitacoes/RequestDetail.test.tsx` · depois `bun run check-types` · `bun run lint` · `bunx vitest run test/uiRegistryDoc.test.ts src/app/mutedBackground.test.ts src/app/rawColors.test.ts src/components/app-shell/stickyAncestors.test.ts` · Expected: tudo verde (o `uiRegistryDoc` exige uma menção a `RequestDetailBody`, `RequestData` e `RequestItems`; o `stickyAncestors` continua verde porque a lateral é o próprio elemento sticky e o `overflow-y-auto` está nele, não num ancestral).

- [ ] **Step 10: Commit** — gravar a mensagem com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-11.txt`:
```
feat(solicitacoes): corpo da Solicitação completa em duas colunas, Dados e Itens nas duas peles

RequestDetailBody (grade de 940 de área útil, lateral sticky, ordem do celular
por order e display: contents), PanelSection, RequestData e RequestItems
(layout page e sheet). A página monta o RequestPageHeader e o corpo novo; o
Sheet usa as duas peças em layout sheet.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
`git add src/components/solicitacoes/RequestDetailBody.tsx src/components/solicitacoes/RequestDetailBody.test.tsx src/components/solicitacoes/RequestData.tsx src/components/solicitacoes/RequestData.test.tsx src/components/solicitacoes/RequestItems.tsx src/components/solicitacoes/RequestItems.test.tsx src/components/solicitacoes/RequestDetail.tsx src/components/solicitacoes/RequestDetail.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-11.txt`

---

### Task 12: `CancelReasonForm` nas duas peles (`dialog` e `inline`)

**Spec:** §6.3, §6.4, SF-E14 · **Redator:** R6 · **Depende de:** Task 1, Task 4, Task 7

**Files:**
- Modify: `src/components/solicitacoes/CancelReasonForm.tsx` (arquivo inteiro: `layout`, contador por pontos de código, o erro no lugar do "Obrigatório.", a pele `inline`)
- Modify: `src/components/solicitacoes/CancelRequestDialog.tsx` (arquivo inteiro: monta o formulário com `layout="dialog"` e guarda o fechamento durante o pendente)
- Modify: `src/app/themeContrast.test.ts` (um par novo em `SURFACE_PAIRS`: `foreground` sobre `danger`; os de `danger-foreground` sobre `card` e `accent` são da Task 4)
- Modify: `.context/ui-registry.md` (`Histórico` de `CancelRequestDialog` e de `CancelReasonForm`)
- Test: `src/components/solicitacoes/CancelReasonForm.layout.test.tsx` (novo); `src/components/solicitacoes/CancelRequestDialog.test.tsx` (os 10 casos continuam verdes sem mudar asserção)

**Interfaces:**
- Consumes:
  - Task 1: `CancelReasonForm({ requestId, from, onDone, onCancel, onPendingChange? })` (o formulário de hoje do `CancelRequestDialog`, extraído; o `onPendingChange` já nasce na Task 1) e o `CancelRequestDialog` que o monta dentro do `Dialog` (com a `key` por abertura e o bloqueio de fechar durante o envio).
  - Task 4: `Button` com `variant="accent" | "danger-solid"` e `size="pill-sm" | "pill-dialog"`.
  - Task 6/7: `DialogFooter` sem faixa, à direita, gap 8; `DialogContent` na casca nova.
  - Existentes: `Textarea variant="surface" tone="accent" | "card"`, `Field`, `FieldLabel`, `FieldError`, `useAdminAction`, `cancelRequestSchema`, `codePointLength` (`@/features/handovers/fieldRules`), `CANCEL_REASON_MAX_LENGTH`.
- Produces:
  ```ts
  export function CancelReasonForm(props: {
    requestId: string;
    from: RequestStatus;
    layout?: "dialog" | "inline";           // padrão "dialog"
    onDone(): void;                          // depois do sucesso ou do conflito de tela (a tela é atualizada)
    onCancel(): void;                        // "Voltar"
    onPendingChange?(pending: boolean): void; // quem hospeda no Dialog usa para não fechar durante o envio
  }): JSX.Element;
  ```
  `onPendingChange` (nascido na Task 1) mantém a guarda "não fecha enquanto envia" (`if (pending) return` do `handleOpenChange`) agora que o `pending` mora dentro do formulário; o `CancelReasonForm` da Task 12 reescreve o arquivo inteiro e mantém essa prop e o `useEffect` dela.

Valores (SF-E14, `medidas.md` §10, `contraste.md`):
- **`dialog`** (a página): rótulo Geist Mono 500 11 maiúsculo `.06em` `--muted-foreground`; textarea `surface` `tone="accent"` raio 16, `min-h-24` (96), padding `12 14`, 16/1,45, `maxLength` 500; linha de baixo (gap 10) com "Obrigatório." (Geist 13, `--muted-foreground`) à esquerda e "{n}/500" (Geist Mono 500 12, `tabular-nums`) à direita; com erro, a mensagem substitui o "Obrigatório." no mesmo lugar em `--danger-foreground`, o contador fica à direita e o textarea ganha o contorno `inset 0 0 0 2px --danger-foreground`; botões "Voltar" (`accent`) e "Cancelar solicitação" (`danger-solid`), `pill-dialog`; gap de 18 entre o bloco do motivo, o erro de rodapé e os botões.
- **`inline`** (o preview): bloco `--danger` raio 24, padding 18, gap 12; rótulo Satoshi 700 15; textarea `tone="card"` raio 16, `min-h-[84px]`, padding `12 14`, placeholder "Por que esta solicitação vai ser cancelada?", sem "Obrigatório." nem contador; erro embaixo do textarea em `--danger-foreground`; botões "Cancelar solicitação" (`danger-solid`, desabilitado a .45 sem texto ou só com espaços) e depois "Voltar" (`surface`: `--card` com `--foreground`), `pill-sm`, largura do conteúdo, `flex-wrap` gap 8. O foco no campo ao abrir o bloco é de quem o abre (a Task 13 mantém o formulário montado e escondido, então o formulário não toma o foco ao montar; o botão que abriu o bloco sai da tela e o foco não pode cair no `body`).

- [ ] **Step 1: Escrever os testes que falham**

`src/components/solicitacoes/CancelReasonForm.layout.test.tsx`:
```tsx
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import { CancelReasonForm } from "./CancelReasonForm";

const mocks = vi.hoisted(() => ({
  cancelRequestAction: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  cancelRequestAction: mocks.cancelRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ID = "11111111-1111-4111-8111-111111111111";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup(layout?: "dialog" | "inline") {
  const onDone = vi.fn();
  const onCancel = vi.fn();
  const onPendingChange = vi.fn();
  const view = render(
    <CancelReasonForm
      requestId={ID}
      from="in_transit"
      layout={layout}
      onDone={onDone}
      onCancel={onCancel}
      onPendingChange={onPendingChange}
    />,
  );
  return { ...view, onDone, onCancel, onPendingChange };
}

const field = () => screen.getByLabelText("Motivo do cancelamento");
const confirm = () =>
  screen.getByRole("button", { name: /Cancelar solicitação|Cancelando/ });
const back = () => screen.getByRole("button", { name: "Voltar" });

describe("CancelReasonForm — pele dialog (a página)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("é a pele padrão: rótulo mono, textarea surface accent de 96, Obrigatório. e 0/500", () => {
    setup();

    const label = screen.getByText("Motivo do cancelamento");
    expect(label.tagName).toBe("LABEL");
    expect(label).toHaveClass(
      "font-mono",
      "text-[11px]",
      "font-medium",
      "tracking-[0.06em]",
      "uppercase",
      "text-muted-foreground",
    );
    expect(field()).toHaveAttribute("data-variant", "surface");
    expect(field()).toHaveAttribute("data-tone", "accent");
    expect(field()).toHaveClass("min-h-24", "rounded-[16px]", "text-base");
    expect(field()).toHaveAttribute("maxlength", "500");
    expect(screen.getByText("Obrigatório.")).toHaveClass(
      "text-[13px]",
      "text-muted-foreground",
    );
    expect(screen.getByText("0/500")).toHaveClass(
      "font-mono",
      "text-[12px]",
      "tabular-nums",
    );
    expect(field()).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(screen.getByText("0/500").id),
    );
  });

  it("os botões: Voltar (accent) e Cancelar solicitação (danger-solid), os dois pill-dialog", () => {
    setup("dialog");

    expect(back()).toHaveClass("bg-accent", "h-12", "px-5");
    expect(confirm()).toHaveClass("bg-danger-foreground", "h-12", "px-5");
    expect(confirm()).toBeEnabled();
  });

  it("o contador acompanha o que se digita e conta pontos de código (3 emoji contam 3)", async () => {
    setup("dialog");

    await userEvent.type(field(), "Pedido");
    expect(screen.getByText("6/500")).toBeInTheDocument();

    fireEvent.change(field(), { target: { value: "😀😀😀" } });
    expect(screen.getByText("3/500")).toBeInTheDocument();
  });

  it("sem motivo: a mensagem do schema ocupa o lugar do Obrigatório., o contador fica e o campo ganha o contorno de erro", async () => {
    setup("dialog");

    await userEvent.click(confirm());

    expect(screen.queryByText("Obrigatório.")).toBeNull();
    const message = screen.getByText("Informe o motivo do cancelamento.");
    expect(message).toHaveAttribute("role", "alert");
    expect(message).toHaveClass("text-[13px]", "text-danger-foreground");
    expect(screen.getByText("0/500")).toBeInTheDocument();
    expect(message.parentElement).toContainElement(screen.getByText("0/500"));
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveClass(
      "aria-invalid:inset-ring-2",
      "aria-invalid:inset-ring-danger-foreground",
    );
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("só espaços é vazio; 501 pontos de código dá o erro de tamanho e mostra 501/500", async () => {
    setup("dialog");

    await userEvent.type(field(), "   ");
    await userEvent.click(confirm());
    expect(
      screen.getByText("Informe o motivo do cancelamento."),
    ).toBeInTheDocument();

    fireEvent.change(field(), { target: { value: "😀".repeat(501) } });
    expect(screen.getByText("501/500")).toBeInTheDocument();
    await userEvent.click(confirm());
    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Obrigatório.")).toBeNull();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("500 pontos de código exatos passam e vão para a action", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup("dialog");

    fireEvent.change(field(), { target: { value: "x".repeat(500) } });
    await userEvent.click(confirm());

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "in_transit",
      reason: "x".repeat(500),
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("erro do campo vindo do servidor também substitui o Obrigatório. e mantém o texto", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INVALID_INPUT", "Motivo recusado pelo servidor.", {
        reason: "Motivo recusado pelo servidor.",
      }),
    );
    const { onDone } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Motivo recusado pelo servidor."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Obrigatório.")).toBeNull();
    expect(field()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("falha geral fica no pé do formulário, com o texto, e não fecha", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INTERNAL", "Não foi possível concluir. Tente de novo."),
    );
    const { onDone } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Não foi possível concluir. Tente de novo."),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("texto");
    expect(screen.getByText("Obrigatório.")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("pendente: Cancelando…, os dois botões e o campo desativados, e o aviso de pendente sobe", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    const { onPendingChange } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(confirm()).toHaveTextContent("Cancelando…");
    expect(confirm()).toBeDisabled();
    expect(back()).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(onPendingChange).toHaveBeenLastCalledWith(true);

    pending.resolve(ok());
    await vi.waitFor(() =>
      expect(onPendingChange).toHaveBeenLastCalledWith(false),
    );
  });

  it("Voltar chama onCancel e não chama a action", async () => {
    const { onCancel } = setup("dialog");

    await userEvent.type(field(), "texto");
    await userEvent.click(back());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });
});

describe("CancelReasonForm — pele inline (o preview)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("é um bloco danger de raio 24 com o rótulo em Satoshi 700 15, o textarea card de 84 e o placeholder", () => {
    const { container } = setup("inline");

    const block = container.querySelector("form");
    expect(block).toHaveClass(
      "bg-danger",
      "rounded-[24px]",
      "p-[18px]",
      "gap-3",
    );
    const label = screen.getByText("Motivo do cancelamento");
    expect(label).toHaveClass("font-heading", "text-[15px]", "font-bold");
    expect(label).not.toHaveClass("uppercase");
    expect(field()).toHaveAttribute("data-tone", "card");
    expect(field()).toHaveClass("min-h-[84px]", "rounded-[16px]");
    expect(field()).toHaveAttribute(
      "placeholder",
      "Por que esta solicitação vai ser cancelada?",
    );
    expect(field()).toHaveAttribute("maxlength", "500");
  });

  it("não tem Obrigatório. nem contador", () => {
    setup("inline");

    expect(screen.queryByText("Obrigatório.")).toBeNull();
    expect(screen.queryByText(/\/500$/)).toBeNull();
  });

  it("nenhuma das duas peles rouba o foco ao montar (quem abre o bloco inline leva o foco ao campo: a Task 13, que o mantém montado e escondido)", () => {
    setup("inline");

    expect(field()).not.toHaveFocus();
  });

  it("a pele dialog também não rouba o foco", () => {
    setup("dialog");

    expect(field()).not.toHaveFocus();
  });

  it("os botões: Cancelar solicitação (danger-solid) vem antes de Voltar (surface), os dois pill-sm", () => {
    setup("inline");

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Cancelar solicitação",
      "Voltar",
    ]);
    expect(confirm()).toHaveClass("bg-danger-foreground", "h-11");
    expect(back()).toHaveClass("bg-card", "h-11");
    expect(confirm().parentElement).toHaveClass("flex-wrap", "gap-2");
  });

  it("sem texto, ou só com espaços, o confirmar fica desativado; com texto, ativo", async () => {
    setup("inline");
    expect(confirm()).toBeDisabled();

    await userEvent.type(field(), "   ");
    expect(confirm()).toBeDisabled();

    await userEvent.type(field(), "Pedido duplicado");
    expect(confirm()).toBeEnabled();

    await userEvent.clear(field());
    expect(confirm()).toBeDisabled();
  });

  it("enviar o formulário vazio (Enter, sem passar pelo botão) mostra o erro do schema abaixo do campo e não chama a action", () => {
    const { container } = setup("inline");

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    const message = screen.getByText("Informe o motivo do cancelamento.");
    expect(message).toHaveAttribute("role", "alert");
    expect(message).toHaveClass("text-danger-foreground");
    expect(
      field().compareDocumentPosition(message) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("501 pontos de código: erro de tamanho, sem contador", async () => {
    setup("inline");

    fireEvent.change(field(), { target: { value: "😀".repeat(501) } });
    await userEvent.click(confirm());

    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(screen.queryByText("501/500")).toBeNull();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("sucesso: manda id, status visto e motivo, avisa e chama onDone", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      ok({ id: ID, status: "cancelled", statusChangedAt: new Date() }),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "Pedido duplicado");
    await userEvent.click(confirm());

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "in_transit",
      reason: "Pedido duplicado",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("erro do servidor no campo fica embaixo do textarea, com o texto digitado mantido", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INVALID_INPUT", "Motivo recusado pelo servidor.", {
        reason: "Motivo recusado pelo servidor.",
      }),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText("Motivo recusado pelo servidor."),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
  });

  it("falha geral fica no bloco, aberto, com o texto", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail(
        "SECTOR_INACTIVE",
        "Este setor está inativo. Peça a um administrador para reativá-lo.",
      ),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(
      await screen.findByText(
        "Este setor está inativo. Peça a um administrador para reativá-lo.",
      ),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("texto");
    expect(onDone).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it.each([
    "STATUS_CONFLICT",
    "NO_CHANGES",
    "NOT_FOUND",
  ] as const)("%s: toast com a mensagem, onDone e a tela é atualizada", async (code) => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail(code, "Esta solicitação mudou para Entregue por Bruno Teste."),
    );
    const { onDone } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Esta solicitação mudou para Entregue por Bruno Teste.",
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("pendente: Cancelando…, campo e os dois botões desativados", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.cancelRequestAction.mockReturnValue(pending.promise);
    setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(confirm());

    expect(confirm()).toHaveTextContent("Cancelando…");
    expect(confirm()).toBeDisabled();
    expect(back()).toBeDisabled();
    expect(field()).toBeDisabled();
    expect(mocks.cancelRequestAction).toHaveBeenCalledTimes(1);

    pending.resolve(ok());
  });

  it("Voltar chama onCancel sem chamar a action", async () => {
    const { onCancel } = setup("inline");

    await userEvent.type(field(), "texto");
    await userEvent.click(back());

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("o bloco não declara cor crua nem hex", () => {
    const { container } = setup("inline");

    expect(container.innerHTML).not.toMatch(
      /#[0-9a-f]{3,8}\b|\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|pink|purple|gray|slate|zinc|neutral|stone|amber|orange|white|black)\b/i,
    );
    expect(within(container).getAllByRole("button")).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/CancelReasonForm.layout.test.tsx` · Expected: FAIL (por exemplo `expected ... toHaveAttribute("data-variant", "surface")`, `Unable to find an element with the text: 0/500`, e, na pele `inline`, os botões fora de ordem: o formulário de hoje ainda é o do `Textarea` padrão).

- [ ] **Step 3: Implementar `CancelReasonForm.tsx`** — substitua o arquivo inteiro:

`src/components/solicitacoes/CancelReasonForm.tsx`:
```tsx
"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { cancelRequestAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { codePointLength } from "@/features/handovers/fieldRules";
import { CANCEL_REASON_MAX_LENGTH } from "@/features/requests/limits";
import { cancelRequestSchema } from "@/features/requests/schemas";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import type { RequestStatus } from "@/lib/requestStatuses";

// O motivo do cancelamento (≤ 500 pontos de código), nas duas peles da F (SF-E14):
// `dialog` (a página, dentro do Dialog) e `inline` (o preview, um bloco no próprio
// painel). A validação, a action e os caminhos de falha são os de sempre: só
// `onDone` (sucesso ou conflito de tela, a tela já foi atualizada) e `onCancel`
// ("Voltar") dizem ao hospedeiro o que fechar. O texto digitado nunca se perde
// numa falha.
const ERROR_TEXT = "text-[13px] leading-[normal] text-danger-foreground";

export function CancelReasonForm({
  requestId,
  from,
  layout = "dialog",
  onDone,
  onCancel,
  onPendingChange,
}: {
  requestId: string;
  from: RequestStatus;
  layout?: "dialog" | "inline";
  onDone: () => void;
  onCancel: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const router = useRouter();
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const countId = `${fieldId}-count`;
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [footerError, setFooterError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();
  const inline = layout === "inline";
  const count = codePointLength(reason);

  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = cancelRequestSchema.safeParse({
      id: requestId,
      from,
      reason,
    });
    if (!parsed.success) {
      setReasonError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setReasonError(null);
    setFooterError(null);
    const result = await run(
      () => cancelRequestAction({ id: requestId, from, reason }),
      { showError: false, success: "Solicitação cancelada." },
    );
    if (result.ok) {
      onDone();
      return;
    }
    if (isStaleScreenCode(result.code)) {
      toast.error(result.message);
      onDone();
      router.refresh();
      return;
    }
    if (result.fieldErrors?.reason) {
      setReasonError(result.fieldErrors.reason);
      return;
    }
    setFooterError(result.message);
  }

  if (inline) {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-[24px] bg-danger p-[18px]"
        noValidate
      >
        <Field className="gap-3">
          <FieldLabel
            htmlFor={fieldId}
            className="font-heading text-[15px] leading-[normal] font-bold text-foreground"
          >
            Motivo do cancelamento
          </FieldLabel>
          <Textarea
            id={fieldId}
            variant="surface"
            tone="card"
            rows={3}
            maxLength={CANCEL_REASON_MAX_LENGTH}
            placeholder="Por que esta solicitação vai ser cancelada?"
            className="min-h-[84px] rounded-[16px] px-3.5 py-3 leading-[1.45]"
            value={reason}
            disabled={pending}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? hintId : undefined}
            onChange={(event) => setReason(event.target.value)}
          />
          {reasonError && (
            <FieldError id={hintId} className={ERROR_TEXT}>
              {reasonError}
            </FieldError>
          )}
        </Field>
        <FieldError className={ERROR_TEXT}>{footerError}</FieldError>
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="danger-solid"
            size="pill-sm"
            disabled={pending || reason.trim() === ""}
          >
            {pending ? "Cancelando…" : "Cancelar solicitação"}
          </Button>
          <Button
            type="button"
            variant="surface"
            size="pill-sm"
            disabled={pending}
            onClick={onCancel}
          >
            Voltar
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-[18px]"
      noValidate
    >
      <Field className="gap-2">
        <FieldLabel
          htmlFor={fieldId}
          className="font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase"
        >
          Motivo do cancelamento
        </FieldLabel>
        <Textarea
          id={fieldId}
          variant="surface"
          tone="accent"
          rows={3}
          maxLength={CANCEL_REASON_MAX_LENGTH}
          className="min-h-24 rounded-[16px] px-3.5 py-3 leading-[1.45] aria-invalid:inset-ring-2 aria-invalid:inset-ring-danger-foreground"
          value={reason}
          disabled={pending}
          aria-invalid={reasonError ? true : undefined}
          aria-describedby={`${hintId} ${countId}`}
          onChange={(event) => setReason(event.target.value)}
        />
        <div className="flex items-start justify-between gap-2.5">
          {reasonError ? (
            <FieldError id={hintId} className={`min-w-0 ${ERROR_TEXT}`}>
              {reasonError}
            </FieldError>
          ) : (
            <span
              id={hintId}
              className="text-[13px] leading-[normal] text-muted-foreground"
            >
              Obrigatório.
            </span>
          )}
          <span
            id={countId}
            className="flex-none font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums"
          >
            {`${count}/${CANCEL_REASON_MAX_LENGTH}`}
          </span>
        </div>
      </Field>
      <FieldError className={ERROR_TEXT}>{footerError}</FieldError>
      <DialogFooter>
        <Button
          type="button"
          variant="accent"
          size="pill-dialog"
          disabled={pending}
          onClick={onCancel}
        >
          Voltar
        </Button>
        <Button
          type="submit"
          variant="danger-solid"
          size="pill-dialog"
          disabled={pending}
        >
          {pending ? "Cancelando…" : "Cancelar solicitação"}
        </Button>
      </DialogFooter>
    </form>
  );
}
```

Substitua também `src/components/solicitacoes/CancelRequestDialog.tsx` inteiro (o gatilho e a prop `disabled` são os de hoje; confira com `git diff` o que a Task 7 deixou no rodapé e no gatilho antes de gravar):
```tsx
"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { RequestStatus } from "@/lib/requestStatuses";

import { CancelReasonForm } from "./CancelReasonForm";

// Cancelar exige motivo (≤ 500). O formulário (pele `dialog`) mora no
// `CancelReasonForm`; aqui ficam o gatilho, o Dialog e a guarda: nada fecha o
// diálogo enquanto o envio está em voo. O motivo não volta na próxima abertura
// (o conteúdo do Dialog é desmontado ao fechar).
export function CancelRequestDialog({
  requestId,
  from,
  disabled = false,
}: {
  requestId: string;
  from: RequestStatus;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  // O formulário nasce do zero a cada abertura (a `key`, da Task 1): o motivo não volta.
  const [session, setSession] = useState(0);

  function handleOpenChange(next: boolean) {
    if (pending) return;
    if (next) setSession((current) => current + 1);
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        disabled={disabled}
        render={<Button type="button" variant="destructive" />}
      >
        Cancelar solicitação
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Cancelar solicitação</DialogTitle>
          <DialogDescription>
            O motivo fica na linha do tempo e nos comentários.
          </DialogDescription>
        </DialogHeader>
        <CancelReasonForm
          key={session}
          requestId={requestId}
          from={from}
          layout="dialog"
          onPendingChange={setPending}
          onDone={() => setOpen(false)}
          onCancel={() => handleOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
```

Em `src/app/themeContrast.test.ts`, acrescente o par que falta ao `SURFACE_PAIRS` (a Task 3 não o tem; os pares `danger-foreground` sobre `card` e sobre `accent` **a Task 4 já acrescentou** no fim da lista, com a mensagem de erro do motivo, e `danger-foreground` sobre `danger` já existia: não repita nenhum deles). O guarda mede o par nos dois temas; `Edit` com `old_string`
```ts
  ["danger-foreground", "card"],
  ["danger-foreground", "accent"],
];
```
e `new_string`
```ts
  ["danger-foreground", "card"],
  ["danger-foreground", "accent"],
  // O rótulo "Motivo do cancelamento" do bloco `--danger` do preview (F, SF-E14, `contraste.md` §2.1).
  ["foreground", "danger"],
];
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/CancelReasonForm.test.tsx src/components/solicitacoes/CancelReasonForm.layout.test.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/app/themeContrast.test.ts` · Expected: PASS. Os 10 casos do `CancelRequestDialog.test.tsx` seguem verdes **sem mudar asserção**: o campo continua achado por `getByLabelText("Motivo do cancelamento")` e com `text-base` na classe, "Obrigatório." continua no diálogo, as mensagens do schema e do servidor aparecem no lugar do "Obrigatório.", o botão confirmar continua `/Cancelar solicitação|Cancelando/` e "Voltar" fica desativado no pendente.

- [ ] **Step 5: Conferir quem importa o formulário e o diálogo** — Run: `grep -rl "CancelRequestDialog\|CancelReasonForm" src test e2e` e, para cada arquivo de teste da lista, `bunx vitest run <arquivo>` (esperado: `RequestStatusActions.test.tsx` e `RequestDetail.test.tsx` verdes; o E2E `e2e/solicitacoes.spec.ts` (d) continua achando `getByRole("dialog")`, `Informe o motivo do cancelamento.` e o rótulo `Motivo do cancelamento`; o (b), que ainda cancela pelo diálogo no preview, só muda na Task 13).

- [ ] **Step 6: Registrar no `ui-registry.md`**
`node scripts/visual/registry.mjs CancelReasonForm historico "2026-12-02 — F (Task 12): layout dialog (padrão, a página) e inline (o preview, bloco danger de raio 24 sem Obrigatório. nem contador, com foco no campo ao abrir); o contador é por pontos de código; o erro do schema ou do servidor ocupa o lugar do Obrigatório. e põe o contorno de erro no campo; prop opcional onPendingChange para o hospedeiro não fechar durante o envio."`
`node scripts/visual/registry.mjs CancelRequestDialog historico "2026-12-02 — F (Task 12): monta o CancelReasonForm layout dialog e guarda o fechamento durante o envio pelo onPendingChange; o desenho do formulário vive no CancelReasonForm."`
(Se a Task 1 não criou a entrada `### CancelReasonForm`, o comando recusa: crie a entrada nova no molde do template, `Status ✅ pronto (2026-12-02)`, `Local src/components/solicitacoes/CancelReasonForm.tsx`, e rode só o `historico` do `CancelRequestDialog`.)

- [ ] **Step 7: Verificar** — Run: `bunx biome format --write src/components/solicitacoes/CancelReasonForm.tsx src/components/solicitacoes/CancelRequestDialog.tsx src/components/solicitacoes/CancelReasonForm.layout.test.tsx` · `bun run check-types` · `bun run lint` · `bunx vitest run test/uiRegistryDoc.test.ts src/app/rawColors.test.ts` · Expected: verde.

- [ ] **Step 8: Commit** — mensagem com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-12.txt`:
```
feat(solicitacoes): CancelReasonForm nas duas peles (dialog e inline)

Pele dialog para a página (rótulo mono, textarea surface de 96, Obrigatório. e
n/500 por pontos de código, o erro no lugar do Obrigatório.) e pele inline para
o preview (bloco danger, sem contador, confirmar desativado sem
texto). O CancelRequestDialog monta a pele dialog e guarda o fechamento durante
o envio. Um par novo no guarda de contraste.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```
`git add src/components/solicitacoes/CancelReasonForm.tsx src/components/solicitacoes/CancelReasonForm.layout.test.tsx src/components/solicitacoes/CancelRequestDialog.tsx src/app/themeContrast.test.ts .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-12.txt`

---

### Task 13: `RequestStatusActions layout` (blocos de 52 e o Dialog na página; 44 e o cancelamento inline no preview) e voltar ao topo

**Spec:** §6.2, §6.4, §7, SF-E8, SF-E12, SF-E24 · **Redator:** R7 · **Depende de:** T9, T12 (e, por elas, T4 e T7)

**Files:**
- Modify: `src/components/solicitacoes/RequestStatusActions.tsx` (a prop `layout`, os dois desenhos, o bloco inline, o Esc, o topo)
- Modify: `src/components/solicitacoes/CancelRequestDialog.tsx` (o gatilho: `danger-soft` com `CircleX`, e a prop `triggerClassName`)
- Modify: `src/components/solicitacoes/RequestDetail.tsx` (passa `layout={variant}`)
- Modify: `.context/ui-registry.md` (`Histórico` de `RequestStatusActions` e de `CancelRequestDialog`, pela ferramenta)
- Test: `src/components/solicitacoes/RequestStatusActions.test.tsx` (reescrito: os 9 casos de hoje com `layout` e os novos)
- Test: `src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx` (novo: o gatilho)
- Roda de novo, sem mudar: `src/components/solicitacoes/RequestDetail.test.tsx`, `src/components/solicitacoes/CancelRequestDialog.test.tsx`, `src/components/solicitacoes/CancelReasonForm.test.tsx` (os que existirem depois das Tasks 1 e 12)

**Interfaces:**
- Consumes: `MoveStatusButton({ to, onClick, disabled?, size?: "sm" | "default" | "page" | "sheet", className? })` (Task 9: `page` tem `min-h-[52px]`); `CancelReasonForm({ requestId, from, onDone(), onCancel(), layout?: "dialog" | "inline" })` (Tasks 1 e 12); `Button` com `variant="danger-soft"` (existe) e `size="pill-sm" | "pill-md"` (Task 4 e de hoje); `usePrefersReducedMotion()` de `@/lib/usePrefersReducedMotion`; `stubReducedMotion` de `test/motion.tsx`.
- Produces: `RequestStatusActions({ requestId: string; status: RequestStatus; description: string; canCancel: boolean; layout: "page" | "sheet" })` (`layout` obrigatória; o `RequestDetail` passa `variant`); `CancelRequestDialog` ganha `triggerClassName?: string` (o gatilho vira `danger-soft` `pill-md` com o `CircleX` de 18 antes do texto).

Decisões desta tarefa (todas da spec): a **página** empilha os botões (gap 8), cada um `MoveStatusButton size="page"`, e o "Cancelar solicitação" no mesmo formato de 52 (`danger-soft`, `CircleX`, 6 a mais em cima) abre o `CancelRequestDialog`; o **preview** usa `size="sheet"` (44, `flex-wrap` com gap 8; abaixo de 860 os botões ocupam a largura toda, SF 2.4) e, ao clicar em "Cancelar solicitação", troca os botões pelo `CancelReasonForm layout="inline"` (nada de diálogo por cima). O primeiro Esc com o bloco aberto fecha **só o bloco**, mantém o texto do motivo e devolve o foco ao botão; o segundo Esc cai no painel (SF-E24). Para o texto ficar, o formulário inline **fica montado e escondido** (`hidden`) enquanto o bloco está fechado e só é remontado (`key`) depois de um cancelamento concluído. O Esc é pego por um `keydown` de **captura** no `document`, porque o Base UI fecha o painel por um `keydown` de **bolha** no `document` (`node_modules/@base-ui/react/floating-ui-react/hooks/useDismiss.js`, linha 475): `stopPropagation` na captura impede que ele rode. O ouvinte ignora o Esc que vem de dentro de outro `[role="dialog"]` (o "Apagar comentário?" aninhado fecha só ele). Depois de mover **com sucesso**, só na página: `window.scrollTo({ top: 0, behavior })` (`"auto"` com movimento reduzido, `"smooth"` sem). A troca dos botões pelo bloco é na hora (sem Motion: a SO-D9 só anima a entrada do painel).

- [ ] **Step 1: Escrever o teste do gatilho (falha)** — arquivo novo, para não depender de como as Tasks 1 e 12 deixaram o `CancelRequestDialog.test.tsx`. Grave com a ferramenta Write em `src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CancelRequestDialog } from "./CancelRequestDialog";

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  cancelRequestAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const ID = "11111111-1111-4111-8111-111111111111";
const INLINE_PLACEHOLDER = "Por que esta solicitação vai ser cancelada?";

describe("CancelRequestDialog: o gatilho", () => {
  it("é o danger-soft com o CircleX decorativo e leva a classe do chamador", () => {
    render(
      <CancelRequestDialog
        requestId={ID}
        from="requested"
        triggerClassName="mt-1.5 w-full"
      />,
    );

    const trigger = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(trigger).toHaveClass(
      "bg-danger",
      "text-danger-foreground",
      "mt-1.5",
      "w-full",
    );
    expect(trigger).not.toHaveClass("bg-destructive/10");
    expect(trigger.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("sem classe do chamador continua um botão só, com o mesmo nome", () => {
    render(<CancelRequestDialog requestId={ID} from="in_transit" />);

    expect(
      screen.getAllByRole("button", { name: "Cancelar solicitação" }),
    ).toHaveLength(1);
  });

  it("desativado não abre o diálogo", async () => {
    render(<CancelRequestDialog requestId={ID} from="requested" disabled />);

    const trigger = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(trigger).toBeDisabled();
    await userEvent.click(trigger);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("abre o diálogo com o formulário da pele de diálogo (sem o bloco inline)", async () => {
    render(<CancelRequestDialog requestId={ID} from="requested" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Cancelar solicitação" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Motivo do cancelamento")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx` · Expected: FAIL no primeiro caso (`expect(trigger).toHaveClass("bg-danger", …)`: o gatilho de hoje é `variant="destructive"`, sem `CircleX` e sem `triggerClassName`).

- [ ] **Step 3: Mudar o gatilho do `CancelRequestDialog`** — quatro edições pequenas em `src/components/solicitacoes/CancelRequestDialog.tsx` (cada `old_string` é único; as Tasks 1, 7 e 12 não tocam nestes trechos: confira com `grep -n "triggerClassName\|variant=\"destructive\" />" src/components/solicitacoes/CancelRequestDialog.tsx` antes). Depois rode `bunx biome check --write src/components/solicitacoes/CancelRequestDialog.tsx` para ordenar os imports.

Edição 1 (o import do ícone, logo depois da diretiva):
```tsx
// old_string
"use client";
// new_string
"use client";

import { CircleX } from "lucide-react";
```

Edição 2 (o parâmetro):
```tsx
// old_string
  disabled = false,
}: {
// new_string
  disabled = false,
  triggerClassName,
}: {
```

Edição 3 (o tipo):
```tsx
// old_string
  disabled?: boolean;
}) {
// new_string
  disabled?: boolean;
  triggerClassName?: string;
}) {
```

Edição 4 (o gatilho: `danger-soft` de 52 como o botão de mover da página, o `CircleX` de 18 antes do texto):
```tsx
// old_string
      <DialogTrigger
        disabled={disabled}
        render={<Button type="button" variant="destructive" />}
      >
        Cancelar solicitação
      </DialogTrigger>
// new_string
      <DialogTrigger
        disabled={disabled}
        render={
          <Button
            type="button"
            variant="danger-soft"
            size="pill-md"
            className={triggerClassName}
          />
        }
      >
        <CircleX aria-hidden="true" />
        Cancelar solicitação
      </DialogTrigger>
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx` · Expected: PASS (os 4 novos e os de hoje: eles só leem o nome do botão e o conteúdo do diálogo).

- [ ] **Step 5: Reescrever o teste do `RequestStatusActions` (falha)** — substitui o arquivo inteiro `src/components/solicitacoes/RequestStatusActions.test.tsx` (use Write):

```tsx
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import type { RequestStatus } from "@/features/requests/types";
import { stubReducedMotion } from "../../../test/motion";
import { RequestStatusActions } from "./RequestStatusActions";

const mocks = vi.hoisted(() => ({
  moveRequestAction: vi.fn(),
  cancelRequestAction: vi.fn(),
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  scrollTo: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  moveRequestAction: mocks.moveRequestAction,
  cancelRequestAction: mocks.cancelRequestAction,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ID = "11111111-1111-4111-8111-111111111111";
const INLINE_PLACEHOLDER = "Por que esta solicitação vai ser cancelada?";
const REASON_LABEL = "Motivo do cancelamento";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

type Props = Parameters<typeof RequestStatusActions>[0];

function setup(
  status: RequestStatus = "requested",
  props: Partial<Props> = {},
  wrap: (node: ReactNode) => ReactNode = (node) => node,
) {
  return render(
    wrap(
      <RequestStatusActions
        requestId={ID}
        status={status}
        description="Rolos para a doca"
        canCancel
        layout="page"
        {...props}
      />,
    ),
  );
}

const names = () =>
  screen.getAllByRole("button").map((button) => button.textContent);
const cancelTrigger = () =>
  screen.getByRole("button", { name: "Cancelar solicitação" });
const reasonField = () =>
  screen.getByLabelText(REASON_LABEL) as HTMLTextAreaElement;

let restoreMedia: (() => void) | null = null;

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "scrollTo", {
    configurable: true,
    writable: true,
    value: mocks.scrollTo,
  });
});

afterEach(() => {
  restoreMedia?.();
  restoreMedia = null;
});

describe("RequestStatusActions (página)", () => {
  it.each([
    [
      "requested",
      [
        "Mover para Em separação / Trânsito",
        "Mover para Entregue",
        "Cancelar solicitação",
      ],
    ],
    [
      "in_transit",
      ["Mover para Solicitada", "Mover para Entregue", "Cancelar solicitação"],
    ],
    [
      "delivered",
      [
        "Mover para Solicitada",
        "Mover para Em separação / Trânsito",
        "Cancelar solicitação",
      ],
    ],
  ] as const)("%s: um botão por status alvo e o cancelar", (status, expected) => {
    setup(status);

    expect(names()).toEqual(expected);
  });

  it("Cancelada reabre para qualquer status e não oferece cancelar", () => {
    setup("cancelled", { canCancel: false });

    expect(names()).toEqual([
      "Mover para Solicitada",
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
    ]);
  });

  it("cada botão tem a cor do status de destino", () => {
    setup("requested");

    expect(
      screen.getByRole("button", { name: "Mover para Em separação / Trânsito" })
        .className,
    ).toContain("bg-info");
    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }).className,
    ).toContain("bg-success");
  });

  it("os botões empilham com gap de 8, os de mover têm 52 e o de cancelar vem no mesmo formato, 6 abaixo", () => {
    const { container } = setup("requested");

    expect(container.firstElementChild).toHaveClass("flex", "flex-col", "gap-2");
    for (const name of [
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
    ]) {
      expect(screen.getByRole("button", { name })).toHaveClass("min-h-[52px]");
    }
    const cancel = cancelTrigger();
    expect(cancel).toHaveClass("min-h-[52px]", "w-full", "mt-1.5", "bg-danger");
    expect(cancel).not.toHaveClass("h-[52px]");
    expect(cancel.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("sucesso: manda o status visto e o destino, avisa pelo nome e volta ao topo", async () => {
    mocks.moveRequestAction.mockResolvedValue(ok());
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    expect(mocks.moveRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "requested",
      to: "in_transit",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "“Rolos para a doca” movida para Em separação / Trânsito.",
    );
    expect(mocks.refresh).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(mocks.scrollTo).toHaveBeenCalledExactlyOnceWith({
        top: 0,
        behavior: "smooth",
      }),
    );
  });

  it("com movimento reduzido volta ao topo na hora, sem smooth", async () => {
    restoreMedia = stubReducedMotion(true);
    mocks.moveRequestAction.mockResolvedValue(ok());
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    await waitFor(() =>
      expect(mocks.scrollTo).toHaveBeenCalledExactlyOnceWith({
        top: 0,
        behavior: "auto",
      }),
    );
  });

  it("falha comum: toast de erro nomeando a solicitação, sem refresh e sem rolar", async () => {
    mocks.moveRequestAction.mockResolvedValue(
      fail("SECTOR_INACTIVE", "Setor inativo."),
    );
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos para a doca”. Setor inativo.",
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it.each([
    "STATUS_CONFLICT",
    "NO_CHANGES",
    "NOT_FOUND",
  ] as const)("%s atualiza a tela depois do toast e não rola", async (code) => {
    mocks.moveRequestAction.mockResolvedValue(fail(code, "Mudou."));
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(mocks.toastError).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it("exceção vira o erro interno no toast", async () => {
    mocks.moveRequestAction.mockRejectedValue(new Error("rede"));
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(mocks.toastError).toHaveBeenCalledExactlyOnceWith(
      "Não foi possível mover “Rolos para a doca”. Não foi possível concluir. Tente de novo.",
    );
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it("enquanto um movimento está em voo todos os botões ficam desativados", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup("requested");

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    ).toBeDisabled();
    expect(mocks.moveRequestAction).toHaveBeenCalledTimes(1);

    pending.resolve(ok());
  });

  it("o gatilho de cancelar também fica desativado durante um movimento e volta depois", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup("requested");
    expect(cancelTrigger()).toBeEnabled();

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );
    expect(cancelTrigger()).toBeDisabled();

    pending.resolve(ok());
    await waitFor(() => expect(cancelTrigger()).toBeEnabled());
  });

  it("cancelar na página abre o diálogo com o formulário, nunca o bloco inline, e a action recebe o motivo", async () => {
    mocks.cancelRequestAction.mockResolvedValue(ok());
    setup("in_transit");

    await userEvent.click(cancelTrigger());

    const dialog = await screen.findByRole("dialog", {
      name: "Cancelar solicitação",
    });
    expect(dialog).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull();

    await userEvent.type(reasonField(), "Pedido duplicado");
    await userEvent.click(
      screen.getAllByRole("button", { name: "Cancelar solicitação" }).at(-1) as HTMLElement,
    );

    await waitFor(() =>
      expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
        id: ID,
        from: "in_transit",
        reason: "Pedido duplicado",
      }),
    );
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });
});

describe("RequestStatusActions (preview)", () => {
  const sheet = { layout: "sheet" } as const;

  it("mostra os botões de mover e o de cancelar, e o formulário não aparece antes do clique", () => {
    setup("requested", sheet);

    expect(names()).toEqual([
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
      "Cancelar solicitação",
    ]);
    expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("os botões do preview não têm os 52 da página e ocupam a largura toda no celular", () => {
    setup("requested", sheet);

    const move = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(move).not.toHaveClass("min-h-[52px]");
    expect(move).toHaveClass("max-md:w-full");
    expect(cancelTrigger()).toHaveClass("max-md:w-full");
    expect(cancelTrigger().parentElement).toHaveClass(
      "flex",
      "flex-wrap",
      "gap-2",
      "max-md:flex-col",
    );
  });

  it("Cancelada no preview reabre para os três e não oferece cancelar nem monta o formulário", () => {
    const { container } = setup("cancelled", { ...sheet, canCancel: false });

    expect(names()).toEqual([
      "Mover para Solicitada",
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
    ]);
    expect(container.querySelector("textarea")).toBeNull();
  });

  it("sucesso ao mover no preview avisa e NÃO rola a página", async () => {
    mocks.moveRequestAction.mockResolvedValue(ok());
    setup("requested", sheet);

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledTimes(1));
    expect(mocks.scrollTo).not.toHaveBeenCalled();
  });

  it("cancelar troca os botões pelo bloco inline, sem diálogo, e o foco vai para o motivo", async () => {
    setup("requested", sheet);

    await userEvent.click(cancelTrigger());

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.queryByRole("button", { name: /^Mover para/ }),
    ).toBeNull();
    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveFocus();
  });

  it("sem texto o cancelar do bloco fica desativado e a action não roda", async () => {
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    const confirm = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(confirm).toBeDisabled();
    await userEvent.click(confirm);

    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("Voltar fecha o bloco, devolve os botões e o foco ao 'Cancelar solicitação'", async () => {
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(names()).toEqual([
      "Mover para Em separação / Trânsito",
      "Mover para Entregue",
      "Cancelar solicitação",
    ]);
    expect(cancelTrigger()).toHaveFocus();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();
  });

  it("sucesso: manda id, status visto e motivo, avisa, fecha o bloco e o texto não volta", async () => {
    mocks.cancelRequestAction.mockResolvedValue(ok());
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    await userEvent.type(reasonField(), "Pedido duplicado");
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );

    expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
      from: "requested",
      reason: "Pedido duplicado",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Solicitação cancelada.",
    );
    await waitFor(() =>
      expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull(),
    );
    await userEvent.click(cancelTrigger());
    expect(reasonField()).toHaveValue("");
  });

  it("falha do servidor mantém o bloco aberto com o texto digitado", async () => {
    mocks.cancelRequestAction.mockResolvedValue(
      fail("INTERNAL", "Não foi possível concluir. Tente de novo."),
    );
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    await userEvent.type(reasonField(), "texto");
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );

    await waitFor(() => expect(mocks.cancelRequestAction).toHaveBeenCalled());
    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveValue("texto");
    expect(screen.queryByRole("button", { name: /^Mover para/ })).toBeNull();
  });

  it("limite: 500 pontos de código passam inteiros para a action; 501 não chegam a ela", async () => {
    mocks.cancelRequestAction.mockResolvedValue(ok());
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(501) } });
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );
    expect(
      screen.getByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(mocks.cancelRequestAction).not.toHaveBeenCalled();

    fireEvent.change(reasonField(), { target: { value: "😀".repeat(500) } });
    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );
    await waitFor(() =>
      expect(mocks.cancelRequestAction).toHaveBeenCalledExactlyOnceWith({
        id: ID,
        from: "requested",
        reason: "😀".repeat(500),
      }),
    );
  });

  it("enquanto um movimento está em voo o cancelar também fica desativado", async () => {
    const pending = deferred<ReturnType<typeof ok>>();
    mocks.moveRequestAction.mockReturnValue(pending.promise);
    setup("requested", sheet);

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(cancelTrigger()).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeDisabled();

    pending.resolve(ok());
    await waitFor(() => expect(cancelTrigger()).toBeEnabled());
  });
});

describe("RequestStatusActions (preview): o primeiro Esc fecha só o bloco (SF-E24)", () => {
  const sheet = { layout: "sheet" } as const;
  const reachedDocument = vi.fn();

  beforeEach(() => {
    reachedDocument.mockClear();
    document.addEventListener("keydown", reachedDocument);
  });

  afterEach(() => {
    document.removeEventListener("keydown", reachedDocument);
  });

  it("o primeiro Esc fecha o bloco, guarda o texto e não chega ao painel; o segundo chega", async () => {
    setup("requested", sheet);
    await userEvent.click(cancelTrigger());
    await userEvent.type(reasonField(), "Pedido duplicado");

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull(),
    );
    expect(names()).toContain("Mover para Entregue");
    expect(cancelTrigger()).toHaveFocus();
    expect(reachedDocument).not.toHaveBeenCalled();

    await userEvent.click(cancelTrigger());
    expect(reasonField()).toHaveValue("Pedido duplicado");

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull(),
    );
    reachedDocument.mockClear();

    await userEvent.keyboard("{Escape}");

    expect(reachedDocument).toHaveBeenCalledTimes(1);
    expect(names()).toContain("Cancelar solicitação");
  });

  it("com o bloco fechado o Esc passa direto (nada é engolido)", async () => {
    setup("requested", sheet);
    cancelTrigger().focus();

    await userEvent.keyboard("{Escape}");

    expect(reachedDocument).toHaveBeenCalledTimes(1);
  });

  it("o Esc que vem de OUTRO diálogo (o 'Apagar comentário?' aninhado) não fecha o bloco", async () => {
    setup("requested", sheet, (node) => (
      <>
        <div role="dialog" aria-label="Painel">
          {node}
        </div>
        <div role="dialog" aria-label="Apagar comentário?">
          <button type="button">Voltar do apagar</button>
        </div>
      </>
    ));
    await userEvent.click(cancelTrigger());
    await userEvent.type(reasonField(), "texto");
    await userEvent.click(
      screen.getByRole("button", { name: "Voltar do apagar" }),
    );

    await userEvent.keyboard("{Escape}");

    expect(screen.getByPlaceholderText(INLINE_PLACEHOLDER)).toBeVisible();
    expect(reasonField()).toHaveValue("texto");
    expect(reachedDocument).toHaveBeenCalledTimes(1);
  });

  it("o Esc com o foco fora do bloco mas dentro do mesmo painel também fecha só o bloco", async () => {
    setup("requested", sheet, (node) => (
      <div role="dialog" aria-label="Painel">
        <button type="button">Fechar o painel</button>
        {node}
      </div>
    ));
    await userEvent.click(cancelTrigger());
    await userEvent.click(
      screen.getByRole("button", { name: "Fechar o painel" }),
    );

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull(),
    );
    expect(reachedDocument).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestStatusActions.test.tsx` · Expected: FAIL (erro de tipo não conta no Vitest; os casos de preview falham com "Unable to find an accessible element with the role "button" and name `Cancelar solicitação`"/o formulário inline não existe, e os de página com `expected … toHaveClass("min-h-[52px]")`, porque o componente ainda não conhece `layout`).

- [ ] **Step 7: Implementar o `RequestStatusActions`** — substitui o arquivo inteiro `src/components/solicitacoes/RequestStatusActions.tsx`:

```tsx
"use client";

import { CircleX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { moveRequestAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import {
  movedToastMessage,
  moveFailedToastMessage,
} from "@/features/requests/messages";
import { isStaleScreenCode } from "@/features/requests/staleScreen";
import { moveTargets } from "@/features/requests/status";
import { requestPreview } from "@/features/requests/text";
import type { BoardStatus } from "@/features/requests/types";
import type { RequestStatus } from "@/lib/requestStatuses";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

import { CancelReasonForm } from "./CancelReasonForm";
import { CancelRequestDialog } from "./CancelRequestDialog";
import { MoveStatusButton } from "./MoveStatusButton";

// O gatilho do diálogo no formato do botão de mover da página (README #5 §2): 52 no mínimo, largura
// toda, ícone e texto à esquerda, 6px a mais em cima (o gap de 8 vira 14). Classes inteiras no texto.
const PAGE_CANCEL_CLASS =
  "mt-1.5 h-auto min-h-[52px] w-full justify-start gap-2.5 pr-[18px] pl-4 text-[15px]";
// Abaixo de 860 os botões do preview ocupam a largura toda (T7, spec §2.4).
const SHEET_BUTTON_CLASS = "max-md:w-full";

// "Mudar status" no detalhe: um botão por status alvo (na cor do destino) e,
// separado, "Cancelar solicitação" (pede o motivo). A pele vem da prop `layout`
// (SF-E1): a página empilha botões de 52 e cancela por diálogo; o preview usa
// botões de 44 e troca os botões pelo formulário do motivo, no próprio painel.
export function RequestStatusActions({
  requestId,
  status,
  description,
  canCancel,
  layout,
}: {
  requestId: string;
  status: RequestStatus;
  description: string;
  canCancel: boolean;
  layout: "page" | "sheet";
}) {
  const router = useRouter();
  const reduceMotion = usePrefersReducedMotion();
  const { pending, run } = useAdminAction();
  const preview = requestPreview(description);

  // Só o preview: o bloco do motivo. O formulário fica montado e escondido enquanto o bloco está
  // fechado, para o texto sobreviver ao primeiro Esc (SF-E24); a `key` o remonta (texto limpo)
  // depois de um cancelamento concluído.
  const [cancelOpen, setCancelOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const open = cancelOpen && canCancel;
  const rootRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  async function move(to: BoardStatus) {
    const result = await run(
      () => moveRequestAction({ id: requestId, from: status, to }),
      { showError: false, success: movedToastMessage(preview, to) },
    );
    if (result.ok) {
      // O selo novo está no topo da página (SC-D6, SF-E12); o preview não rola.
      if (layout === "page") {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }
      return;
    }
    toast.error(moveFailedToastMessage(preview, result.message));
    if (isStaleScreenCode(result.code)) router.refresh();
  }

  function finishCancel() {
    setCancelOpen(false);
    setFormKey((key) => key + 1);
  }

  // O foco vai para o motivo ao abrir e volta ao "Cancelar solicitação" ao fechar.
  useEffect(() => {
    if (layout !== "sheet") return;
    if (open) {
      blockRef.current?.querySelector("textarea")?.focus();
    } else if (wasOpen.current) {
      rootRef.current
        ?.querySelector<HTMLButtonElement>("[data-cancel-trigger]")
        ?.focus();
    }
    wasOpen.current = open;
  }, [layout, open]);

  // O primeiro Esc com o bloco aberto fecha só o bloco. O Base UI fecha o painel por um `keydown` de
  // BOLHA no document; este ouvinte de CAPTURA roda antes e, ao parar a propagação, o painel não vê
  // a tecla. O Esc que nasce em outro diálogo (o "Apagar comentário?" aninhado) é dele: ignora.
  useEffect(() => {
    if (layout !== "sheet" || !open) return;
    function closeBlockOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing) return;
      const target = event.target instanceof Element ? event.target : null;
      const panel = blockRef.current?.closest('[role="dialog"]') ?? null;
      const origin = target?.closest('[role="dialog"]') ?? null;
      if (origin !== panel && target !== document.body) return;
      event.stopPropagation();
      setCancelOpen(false);
    }
    document.addEventListener("keydown", closeBlockOnEscape, true);
    return () => {
      document.removeEventListener("keydown", closeBlockOnEscape, true);
    };
  }, [layout, open]);

  if (layout === "page") {
    return (
      <div className="flex flex-col gap-2">
        {moveTargets(status).map((to) => (
          <MoveStatusButton
            key={to}
            to={to}
            size="page"
            disabled={pending}
            onClick={() => move(to)}
          />
        ))}
        {canCancel && (
          <CancelRequestDialog
            requestId={requestId}
            from={status}
            disabled={pending}
            triggerClassName={PAGE_CANCEL_CLASS}
          />
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      {!open && (
        <div className="flex flex-wrap gap-2 max-md:flex-col">
          {moveTargets(status).map((to) => (
            <MoveStatusButton
              key={to}
              to={to}
              size="sheet"
              className={SHEET_BUTTON_CLASS}
              disabled={pending}
              onClick={() => move(to)}
            />
          ))}
          {canCancel && (
            <Button
              type="button"
              variant="danger-soft"
              size="pill-sm"
              data-cancel-trigger
              className={`gap-2 pl-3.5 ${SHEET_BUTTON_CLASS}`}
              disabled={pending}
              onClick={() => setCancelOpen(true)}
            >
              <CircleX aria-hidden="true" />
              Cancelar solicitação
            </Button>
          )}
        </div>
      )}
      {canCancel && (
        <div ref={blockRef} hidden={!open}>
          <CancelReasonForm
            key={formKey}
            requestId={requestId}
            from={status}
            layout="inline"
            onDone={finishCancel}
            onCancel={() => setCancelOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 8: Passar o `layout` no `RequestDetail`** — o `layout` agora é obrigatório (o `check-types` falha até aqui). Confira o lugar com `grep -n "canCancel={capabilities.canCancel}" src/components/solicitacoes/RequestDetail.tsx` (as Tasks 10 e 11 podem ter mudado a indentação, não a linha) e faça a edição em `src/components/solicitacoes/RequestDetail.tsx` com `replace_all: true` (depois da Task 11 o trecho aparece duas vezes: no ramo da página e no do preview; nos dois o `variant` já está estreitado):

```tsx
// old_string
canCancel={capabilities.canCancel}
// new_string
canCancel={capabilities.canCancel}
            layout={variant}
```
(o `variant` é o `"page" | "sheet"` que o `RequestDetail` já recebe; depois `bunx biome check --write src/components/solicitacoes/RequestDetail.tsx` acerta a indentação). Nenhum outro arquivo monta o `RequestStatusActions` (`grep -rn "<RequestStatusActions" src` devolve só o teste e o `RequestDetail`).

- [ ] **Step 9: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestStatusActions.test.tsx src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx src/components/solicitacoes/CancelRequestDialog.test.tsx src/components/solicitacoes/RequestDetail.test.tsx` (acrescente `src/components/solicitacoes/CancelReasonForm.test.tsx` se o arquivo existir) · Expected: PASS. O `RequestDetail.test.tsx` não muda: ele procura os botões por papel e nome (`Mover para …`, `Cancelar solicitação`), que continuam iguais com o `CircleX` e a seta decorativos. Se algum caso do `RequestDetail.test.tsx` quebrar por causa do `usePrefersReducedMotion` (o `matchMedia` falso do `setup-dom.ts` responde `matches: false`), é um defeito deste passo, não do teste.

- [ ] **Step 10: Tipos e lint** — Run: `bun run check-types && bun run lint` · Expected: sem erros (`bunx biome check --write src/components/solicitacoes/RequestStatusActions.tsx src/components/solicitacoes/RequestStatusActions.test.tsx src/components/solicitacoes/CancelRequestDialog.tsx src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx` se o Biome pedir formato). Confira que nenhum `.tsx` ganhou cor crua (`bun run test` do `rawColors` não é rodado aqui: as classes usadas são `bg-danger`, `text-danger-foreground`, `bg-accent`, tokens).

- [ ] **Step 11: `ui-registry.md` (mesmo commit)** — pela ferramenta (cada uma edita só a própria entrada; se o acento quebrar no Bash desta máquina, rode as duas linhas pelo PowerShell):

```
node scripts/visual/registry.mjs RequestStatusActions historico "2026-12-02 — Solicitação completa refeita (Task 13): prop obrigatória `layout` (`page` | `sheet`, o `RequestDetail` passa o `variant`). Página: botões empilhados (gap 8) com `MoveStatusButton size=\"page\"` e o 'Cancelar solicitação' no mesmo formato de 52 (abre o `CancelRequestDialog`, 6 a mais em cima); depois de mover com sucesso volta ao topo (`window.scrollTo`, `auto` com movimento reduzido). Preview: `MoveStatusButton size=\"sheet\"` (largura toda abaixo de 860) e o cancelamento inline: os botões dão lugar ao `CancelReasonForm layout=\"inline\"` (montado e escondido enquanto fechado); o primeiro Esc (ouvinte de captura no `document`, ignora o que nasce em outro diálogo) fecha só o bloco, mantém o texto e devolve o foco ao botão."
node scripts/visual/registry.mjs CancelRequestDialog historico "2026-12-02 — Solicitação completa refeita (Task 13): o gatilho vira `danger-soft` `pill-md` com o `CircleX` decorativo e aceita `triggerClassName` (a página passa o formato de 52 e a margem de 6)."
```

- [ ] **Step 12: Commit** — grave a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-13.txt`:

```
feat(solicitacoes): Mudar status nas duas peles, cancelamento inline e topo ao mover

RequestStatusActions ganha layout (page ou sheet). A página empilha os botões
de 52 e abre o diálogo de cancelar; o preview usa os de 44 e troca os botões
pelo formulário do motivo no próprio painel, onde o primeiro Esc fecha só o
bloco e o texto fica. Depois de mover com sucesso a página volta ao topo (sem
smooth com movimento reduzido). O gatilho do CancelRequestDialog vira
danger-soft com o CircleX e aceita a classe do chamador.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestStatusActions.tsx src/components/solicitacoes/RequestStatusActions.test.tsx src/components/solicitacoes/CancelRequestDialog.tsx src/components/solicitacoes/CancelRequestDialog.trigger.test.tsx src/components/solicitacoes/RequestDetail.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-13.txt` · Expected: o `pre-commit` (`check-names`) e o `commit-msg` passam; um achado deles é texto a trocar, nunca hook a contornar.

---

### Task 14: `RequestTimeline layout` sobre o `TimelineStep spacing`

**Spec:** §6.2, §6.4, SF-E25 · **Redator:** R7 · **Depende de:** T5

**Files:**
- Modify: `src/components/solicitacoes/RequestTimeline.tsx` (reescrito: `layout`, `TimelineStep`, os dois tamanhos)
- Modify: `src/components/solicitacoes/RequestDetail.tsx` (passa `layout={variant}`)
- Modify: `.context/ui-registry.md` (`Histórico` do `RequestTimeline`, pela ferramenta)
- Test: `src/components/solicitacoes/RequestTimeline.test.tsx` (reescrito: os 7 casos de hoje com `layout` e os novos)
- Roda de novo, sem mudar: `src/components/solicitacoes/RequestDetail.test.tsx`

**Interfaces:**
- Consumes: `TimelineStep({ marker, children, last?, className?, spacing?: "default" | "request" | "request-sheet" })` (Task 5: `request` dá ao conteúdo `4/0/20` e o último passo **mantém** os 20, a linha de 2px com 4 de margem vai até o fim do passo; `request-sheet` dá `3/0/18`); `StatusCircle({ status, size: 24 | 28 | 30, neutral?: "accent" | "card", className? })` (existe; o 28 e o 30 já têm `shrink-0`).
- Produces: `RequestTimeline({ entries: readonly RequestTimelineEntry[]; layout: "page" | "sheet" })` (`layout` obrigatória; server-safe, sem `"use client"`).

Valores (medidas.md §8; cópias `proto/separacao-admin-escuro.html` e `varias-admin-escuro.html`): **página** círculo 30 (ícone 15), gap 14 até o texto, texto com padding `4 0 20`, gap 3, frase Geist 600 15 com `line-height` 1,35, data Geist Mono 500 12 sem `line-height` declarado, motivo em bloco `--accent` (raio 14, padding `10 12`, 14px, `line-height` 1,45, `--muted-foreground`, `pre-wrap`) com **6** de margem em cima (somados aos 3 do gap: o protótipo mede 1149,5 contra o fim da data em 1140,5). **Preview** círculo 28 (ícone 14), padding `3 0 18`, frase 14,5/600 sem `line-height` declarado, motivo só texto 14px `--muted-foreground` com margem de 4 em cima, sem bloco. O último passo não tem linha mas **mantém o respiro** (o cartão termina 20 depois: medido). O círculo da Solicitada usa `neutral="accent"` (a linha do tempo mora sobre `--card`). O texto "Motivo: {texto}" continua **num nó só** (o E2E (d) o procura).

- [ ] **Step 1: Reescrever o teste (falha)** — substitui o arquivo inteiro `src/components/solicitacoes/RequestTimeline.test.tsx` (use Write):

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TimelineStep } from "@/components/app-shell/TimelineStep";
import type { RequestTimelineEntry } from "@/features/requests/types";
import { RequestTimeline } from "./RequestTimeline";

function entry(
  overrides: Partial<RequestTimelineEntry> & Pick<RequestTimelineEntry, "id">,
): RequestTimelineEntry {
  return {
    kind: "moved",
    from: "requested",
    to: "in_transit",
    byName: "Ana Teste",
    at: new Date("2026-11-20T12:00:00Z"),
    reason: null,
    ...overrides,
  };
}

const LAYOUTS = ["page", "sheet"] as const;

const lineOf = (item: HTMLElement) =>
  item.querySelector('[data-slot="timeline-line"]');
const circleOf = (item: HTMLElement) =>
  item.querySelector<HTMLElement>('[class*="rounded-full"]');
const contentOf = (item: HTMLElement) => item.lastElementChild as HTMLElement;

describe("RequestTimeline", () => {
  it.each(LAYOUTS)("%s: mostra as quatro frases, na ordem recebida", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1", kind: "created", from: null, to: "requested" }),
          entry({
            id: "2",
            kind: "moved",
            to: "in_transit",
            byName: "Bruno Teste",
          }),
          entry({
            id: "3",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
          entry({
            id: "4",
            kind: "reopened",
            from: "cancelled",
            to: "requested",
          }),
        ]}
      />,
    );

    expect(
      screen
        .getAllByRole("listitem")
        .map((item) => item.querySelector("p")?.textContent),
    ).toEqual([
      "Criada por Ana Teste",
      "Bruno Teste moveu para Em separação / Trânsito",
      "Ana Teste cancelou",
      "Ana Teste reabriu como Solicitada",
    ]);
  });

  it.each(LAYOUTS)("%s: mostra data e hora de São Paulo num <time>", (layout) => {
    render(<RequestTimeline layout={layout} entries={[entry({ id: "1" })]} />);

    const time = screen.getByText("20/11/2026, 09:00");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-11-20T12:00:00.000Z");
    expect(time).toHaveClass("font-mono", "text-xs", "leading-[normal]");
  });

  it.each(LAYOUTS)("%s: o motivo do cancelamento aparece junto do 'cancelou', num nó só", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste cancelou")).toBeInTheDocument();
    expect(
      within(item).getByText("Motivo: Pedido duplicado"),
    ).toBeInTheDocument();
  });

  it.each(LAYOUTS)("%s: sem motivo não há linha de motivo", (layout) => {
    render(<RequestTimeline layout={layout} entries={[entry({ id: "1" })]} />);

    expect(screen.queryByText(/^Motivo:/)).toBeNull();
  });

  it.each(LAYOUTS)("%s: cada evento usa o ícone do status de destino (não só cor)", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1", to: "delivered" }),
          entry({ id: "2", to: "cancelled", kind: "cancelled" }),
        ]}
      />,
    );

    for (const item of screen.getAllByRole("listitem")) {
      expect(circleOf(item)?.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    }
  });

  it("página: o círculo é o StatusCircle de 30, na cor do destino", () => {
    render(
      <RequestTimeline
        layout="page"
        entries={[entry({ id: "1", to: "delivered" })]}
      />,
    );

    expect(circleOf(screen.getByRole("listitem"))).toHaveClass(
      "size-[30px]",
      "shrink-0",
      "flex",
      "items-center",
      "justify-center",
      "rounded-full",
      "bg-success",
    );
  });

  it("preview: o círculo é o StatusCircle de 28", () => {
    render(
      <RequestTimeline
        layout="sheet"
        entries={[entry({ id: "1", to: "delivered" })]}
      />,
    );

    const circle = circleOf(screen.getByRole("listitem"));
    expect(circle).toHaveClass("size-7", "shrink-0", "bg-success");
    expect(circle).not.toHaveClass("size-[30px]");
  });

  it.each(LAYOUTS)("%s: o círculo da Solicitada é o neutro `accent`, nunca o `card`", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1", kind: "created", from: null, to: "requested" }),
        ]}
      />,
    );

    const circle = circleOf(screen.getByRole("listitem"));
    expect(circle).toHaveClass("bg-accent");
    expect(circle).not.toHaveClass("bg-card");
  });

  it.each(LAYOUTS)("%s: a linha vai até o último passo, e só ele não a tem", (layout) => {
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({ id: "1" }),
          entry({ id: "2" }),
          entry({ id: "3" }),
        ]}
      />,
    );

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => lineOf(item) !== null)).toEqual([
      true,
      true,
      false,
    ]);
    expect(lineOf(items[0] as HTMLElement)).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it.each(LAYOUTS)("%s: uma entrada só é o último passo e não tem linha", (layout) => {
    render(<RequestTimeline layout={layout} entries={[entry({ id: "1" })]} />);

    expect(lineOf(screen.getByRole("listitem"))).toBeNull();
  });

  it("o espaçamento de cada pele vem do TimelineStep: o da página e o do preview diferem entre si e do padrão", () => {
    const { unmount: unmountPage } = render(
      <RequestTimeline layout="page" entries={[entry({ id: "1" })]} />,
    );
    const page = contentOf(screen.getByRole("listitem")).className;
    unmountPage();
    const { unmount: unmountSheet } = render(
      <RequestTimeline layout="sheet" entries={[entry({ id: "1" })]} />,
    );
    const sheet = contentOf(screen.getByRole("listitem")).className;
    unmountSheet();
    render(
      <ol>
        <TimelineStep marker={<span />}>Padrão</TimelineStep>
      </ol>,
    );
    const standard = contentOf(screen.getByRole("listitem")).className;

    expect(page).not.toBe(sheet);
    expect(page).not.toBe(standard);
    expect(sheet).not.toBe(standard);
  });

  it("página: frase de 15, motivo em bloco `accent` de raio 14", () => {
    render(
      <RequestTimeline
        layout="page"
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste cancelou")).toHaveClass(
      "text-[15px]",
      "font-semibold",
    );
    expect(within(item).getByText("Motivo: Pedido duplicado")).toHaveClass(
      "bg-accent",
      "rounded-[14px]",
      "px-3",
      "py-2.5",
      "mt-1.5",
      "whitespace-pre-wrap",
      "text-muted-foreground",
    );
  });

  it("preview: frase de 14,5 e o motivo é só texto, sem bloco", () => {
    render(
      <RequestTimeline
        layout="sheet"
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            reason: "Pedido duplicado",
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste cancelou")).toHaveClass(
      "text-[14.5px]",
      "font-semibold",
    );
    const reason = within(item).getByText("Motivo: Pedido duplicado");
    expect(reason).toHaveClass("mt-1", "whitespace-pre-wrap", "text-muted-foreground");
    expect(reason).not.toHaveClass("bg-accent");
    expect(reason).not.toHaveClass("rounded-[14px]");
  });

  it.each(LAYOUTS)("%s: motivo de 500 caracteres sem espaço e nome longo quebram dentro da coluna", (layout) => {
    const reason = "x".repeat(500);
    render(
      <RequestTimeline
        layout={layout}
        entries={[
          entry({
            id: "1",
            kind: "cancelled",
            to: "cancelled",
            byName: "Diego Teste ".repeat(12).trim(),
            reason,
          }),
        ]}
      />,
    );

    const item = screen.getByRole("listitem");
    expect(within(item).getByText(`Motivo: ${reason}`)).toHaveClass(
      "break-words",
      "whitespace-pre-wrap",
    );
    expect(item.querySelector("p")).toHaveClass("break-words");
  });

  it.each(LAYOUTS)("%s: sem eventos a lista fica vazia", (layout) => {
    render(<RequestTimeline layout={layout} entries={[]} />);

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it.each(LAYOUTS)("%s: 200 eventos (o limite) viram 200 passos e 199 linhas", (layout) => {
    const entries = Array.from({ length: 200 }, (_, index) =>
      entry({ id: `e${index}`, byName: index % 2 ? "Bruno Teste" : "Ana Teste" }),
    );
    render(<RequestTimeline layout={layout} entries={entries} />);

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(200);
    expect(
      document.querySelectorAll('[data-slot="timeline-line"]'),
    ).toHaveLength(199);
    expect(lineOf(items[199] as HTMLElement)).toBeNull();
    expect(items[0]).toHaveTextContent("Ana Teste moveu para");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestTimeline.test.tsx` · Expected: FAIL (o componente de hoje não aceita `layout`, não usa o `TimelineStep` e o círculo é o `size-6`: por exemplo `expected … to have class "size-[30px]"` e `expected null not to be null` na linha).

- [ ] **Step 3: Implementar** — substitui o arquivo inteiro `src/components/solicitacoes/RequestTimeline.tsx`:

```tsx
import { TimelineStep } from "@/components/app-shell/TimelineStep";
import { timelineSentence } from "@/features/requests/timeline";
import type { RequestTimelineEntry } from "@/features/requests/types";
import { formatDateTimeBR } from "@/lib/dateTime";
import { cn } from "@/lib/utils";

import { StatusCircle } from "./StatusCircle";

// A pele de cada tamanho vem da prop `layout` (SF-E1), nunca de CSS por contêiner. Classes sempre
// inteiras no texto, para o Tailwind enxergá-las. Valores do protótipo (medidas.md §8): a página tem o
// círculo de 30, a frase 15/600 com line-height 1,35 e o motivo num bloco `--accent` (raio 14, padding
// 10 12, 14px, 1,45) com 6 de margem; o preview tem o círculo de 28, a frase 14,5/600 e o motivo como
// texto simples com 4 de margem. O `leading` vai depois do `text-*`.
const SKIN = {
  page: {
    circle: 30,
    spacing: "request",
    sentence: "text-[15px] leading-[1.35]",
    reason:
      "mt-1.5 rounded-[14px] bg-accent px-3 py-2.5 text-sm leading-[1.45] text-muted-foreground",
  },
  sheet: {
    circle: 28,
    spacing: "request-sheet",
    sentence: "text-[14.5px] leading-[normal]",
    reason: "mt-1 text-sm leading-[normal] text-muted-foreground",
  },
} as const;

// Linha do tempo: mais antigo primeiro. O ícone é o do status de destino; o
// motivo do cancelamento aparece junto do "cancelou", num nó só (o E2E procura
// "Motivo: {texto}"). O último passo não tem linha, mas mantém o respiro.
export function RequestTimeline({
  entries,
  layout,
}: {
  entries: readonly RequestTimelineEntry[];
  layout: "page" | "sheet";
}) {
  const skin = SKIN[layout];
  return (
    <ol className="flex flex-col">
      {entries.map((entry, index) => (
        <TimelineStep
          key={entry.id}
          spacing={skin.spacing}
          last={index === entries.length - 1}
          marker={
            <StatusCircle
              status={entry.to}
              size={skin.circle}
              neutral="accent"
            />
          }
        >
          <div className="flex flex-col gap-[3px]">
            <p className={cn("font-semibold break-words", skin.sentence)}>
              {timelineSentence(entry)}
            </p>
            <time
              dateTime={entry.at.toISOString()}
              className="font-mono text-xs leading-[normal] font-medium text-muted-foreground tabular-nums"
            >
              {formatDateTimeBR(entry.at)}
            </time>
            {entry.reason !== null && (
              <p
                className={cn("break-words whitespace-pre-wrap", skin.reason)}
              >
                Motivo: {entry.reason}
              </p>
            )}
          </div>
        </TimelineStep>
      ))}
    </ol>
  );
}
```

- [ ] **Step 4: Passar o `layout` no `RequestDetail`** — o `layout` agora é obrigatório. Confira o lugar com `grep -n "<RequestTimeline" src/components/solicitacoes/RequestDetail.tsx` e edite `src/components/solicitacoes/RequestDetail.tsx` com `replace_all: true` (depois da Task 11 o trecho aparece duas vezes: na página, dentro do `PanelSection`, e no preview):

```tsx
// old_string
<RequestTimeline entries={detail.timeline} />
// new_string
<RequestTimeline entries={detail.timeline} layout={variant} />
```
(o `variant` é o `"page" | "sheet"` do `RequestDetail`; as Tasks 10 e 11 e 17 podem ter movido a linha, não o texto). O `RequestTimeline` só é montado aí (`grep -rn "<RequestTimeline" src` devolve o teste e o `RequestDetail`).

- [ ] **Step 5: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestTimeline.test.tsx src/components/solicitacoes/RequestDetail.test.tsx src/components/app-shell/TimelineStep.test.tsx` · Expected: PASS. O `RequestDetail.test.tsx` procura `Ana Teste cancelou` e `Motivo: Pedido duplicado` por texto (continuam num nó) e os títulos `Linha do tempo` por papel; nenhum caso fixa o círculo de 24. O `TimelineStep.test.tsx` roda para provar que o padrão da D (Entrega e Correções da Passagem de turno) não mudou.

- [ ] **Step 6: Tipos e lint** — Run: `bun run check-types && bun run lint` · Expected: sem erros (`bunx biome check --write src/components/solicitacoes/RequestTimeline.tsx src/components/solicitacoes/RequestTimeline.test.tsx` se o Biome pedir formato). Só tokens: `bg-accent`, `text-muted-foreground`, `bg-success` (do `StatusCircle`).

- [ ] **Step 7: `ui-registry.md` (mesmo commit)** — pela ferramenta (no PowerShell se o acento quebrar no Bash):

```
node scripts/visual/registry.mjs RequestTimeline historico "2026-12-02 — Solicitação completa refeita (Task 14): prop obrigatória `layout` (`page` | `sheet`, o `RequestDetail` passa o `variant`); cada entrada é um `TimelineStep` com `spacing` (`request` ou `request-sheet`) e `last` na última (sem linha, com o respiro), o círculo de 30 (página) ou 28 (preview) em `neutral=\"accent\"`, a frase 15/600 (14,5 no preview), a data em Geist Mono 12 e o motivo num bloco `--accent` de raio 14 na página e em texto simples no preview; `Motivo: {texto}` continua num nó só."
```

- [ ] **Step 8: Commit** — grave a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-14.txt`:

```
feat(solicitacoes): linha do tempo nas duas peles sobre o TimelineStep

RequestTimeline ganha layout (page ou sheet) e passa a montar cada entrada num
TimelineStep com spacing request ou request-sheet. Círculo de 30 na página e de
28 no preview, frase de 15 e de 14,5, a última entrada sem linha mas com o
respiro, e o motivo num bloco accent na página e em texto simples no preview. O
texto Motivo: continua num nó só.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestTimeline.tsx src/components/solicitacoes/RequestTimeline.test.tsx src/components/solicitacoes/RequestDetail.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-14.txt` · Expected: hooks passam.

---

### Task 15: Comentários nas duas peles (`RequestComments`, `DeleteCommentButton`, `CommentComposer`)

**Spec:** §6.2, §6.4, SF-E1, SF-E13, SF-E24 · **Redator:** R8 · **Depende de:** Tasks 2, 3, 4, 7, 8

**Files:**
- Modify: `src/components/solicitacoes/RequestComments.tsx` (a prop `layout` no lugar do `headingLevel`; avatar, blocos, eyebrow, `id="comentarios"`, o link de anteriores em pílula)
- Modify: `src/components/solicitacoes/CommentComposer.tsx` (a prop `layout`; contador só na página; "Comentar" desabilitado sem texto; as duas peles)
- Modify: `src/components/solicitacoes/DeleteCommentButton.tsx` (a prop `layout`; `ConfirmDialog confirmVariant="danger-solid"`)
- Modify: `src/components/solicitacoes/RequestDetail.tsx` (só o chamador: `layout={variant}` no lugar do `headingLevel` e a âncora no `earlierHref`)
- Modify: `src/components/solicitacoes/RequestDetail.test.tsx` (o `href` do link de anteriores ganha `#comentarios`; um caso novo do avatar)
- Modify: `.context/ui-registry.md` (RequestComments, CommentComposer, DeleteCommentButton)
- Test: `src/components/solicitacoes/DeleteCommentButton.test.tsx`, `src/components/solicitacoes/CommentComposer.test.tsx`, `src/components/solicitacoes/RequestComments.test.tsx` (reescritos por inteiro abaixo)

**Interfaces:**
- Consumes (já no código): `avatarTilt(key: string): string` de `@/lib/avatarTilt` (Task 2); `UserAvatar` com `size` 36 e 44 (já existem) e `tilt?: number`; `buttonVariants` com `variant: "accent"` e `size: "pill-sm"` e `Button` com `size="pill-sm"` (Task 4); `ConfirmDialog` com `confirmVariant?: "destructive" | "danger-solid"` (Task 7); `RequestComment.authorId: string` (Task 8); `requestHref(id, { comments?, anchor?: "comentarios" })` (Task 8); `Textarea variant="surface" tone="accent" | "card"` (já existe); `codePointLength` de `@/features/handovers/fieldRules` (já existe, puro).
- Produces:
  - `RequestComments(props: { requestId: string; comments: RequestCommentsPage; canComment: boolean; earlierHref: string | null; layout: "page" | "sheet" })` (a prop `headingLevel` sai)
  - `CommentComposer(props: { requestId: string; layout: "page" | "sheet" })`
  - `DeleteCommentButton(props: { commentId: string; createdAt: Date; layout: "page" | "sheet" })`

Valores (de `medidas.md` §9 e do protótipo, lido como texto): página: título Satoshi 900 24 `-0.02em`; bloco do comentário `bg-accent` raio 24, padding `16 18`, gap 14, 8 entre blocos; avatar 44; nome Satoshi 700 15,5; hora Geist Mono 12; "Apagar" 32, `0 12`, Geist 600 13,5; eyebrow pílula 22 `bg-card` mono 11 `.04em`; corpo 15,5/1.55; "Ver anteriores" 40 (44 no celular), `0 16 0 12`, gap 8, `ChevronUp` 15; compositor com contorno `inset 0 0 0 1.5px --border`, raio 24, padding 16, gap 10, textarea `accent` raio 16 `min-h-24`, rodapé com "{n}/2000" mono 12 e "Comentar" 46 (`0 22`, Satoshi 700 15). Preview: título Satoshi 700 19 `-0.01em`; bloco raio 22, padding `14 16`, gap 12; avatar 36; nome e data na mesma linha (14); "Apagar" 28, `0 10`, Geist 600 13; eyebrow só texto mono 11 `.06em`; corpo 14,5/1.5; compositor `bg-accent` raio 24, padding 14, gap 10, textarea `card` raio 16 `min-h-[84px]`, sem contador, "Comentar" 44 (`0 20`, Satoshi 700 14) com `self-start`.

- [ ] **Step 1: Escrever o teste do `DeleteCommentButton` (reescrito por inteiro)**

Substitua todo o `src/components/solicitacoes/DeleteCommentButton.test.tsx`:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  fail,
  INTERNAL_ERROR_MESSAGE,
  ok,
} from "@/features/admin/result";
import { DeleteCommentButton } from "./DeleteCommentButton";

const mocks = vi.hoisted(() => ({
  deleteCommentAction: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  deleteCommentAction: mocks.deleteCommentAction,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));

const ID = "11111111-1111-4111-8111-111111111111";
const AT = new Date("2026-11-20T12:00:00Z");

function setup(layout: "page" | "sheet" = "page") {
  render(<DeleteCommentButton commentId={ID} createdAt={AT} layout={layout} />);
}

const trigger = () =>
  screen.getByRole("button", {
    name: "Apagar comentário de 20/11/2026, 09:00",
  });

describe("DeleteCommentButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("o botão diz Apagar e o nome acessível cita a data do comentário", () => {
    setup();

    expect(trigger()).toHaveTextContent("Apagar");
  });

  it("página: 32 de altura (44 no celular), 13,5 e a tinta apagada", () => {
    setup("page");

    expect(trigger()).toHaveClass(
      "h-8",
      "max-md:h-11",
      "px-3",
      "text-[13.5px]",
      "font-semibold",
      "text-muted-foreground",
    );
    expect(trigger()).not.toHaveClass("h-7");
  });

  it("preview: 28 de altura (44 no celular), 13 e só a tinta muda no hover", () => {
    setup("sheet");

    expect(trigger()).toHaveClass(
      "h-7",
      "max-md:h-11",
      "px-2.5",
      "text-[13px]",
      "font-semibold",
      "text-muted-foreground",
      "hover:bg-transparent",
      "hover:text-danger-foreground",
    );
    expect(trigger()).not.toHaveClass("h-8");
  });

  it("pede confirmação antes de chamar a action", async () => {
    setup();

    await userEvent.click(trigger());

    expect(
      await screen.findByRole("dialog", { name: "Apagar comentário?" }),
    ).toHaveTextContent("Ele some da solicitação para todos.");
    expect(mocks.deleteCommentAction).not.toHaveBeenCalled();
  });

  it("o botão que confirma é o sólido de perigo, não o destrutivo suave do admin", async () => {
    setup();
    await userEvent.click(trigger());

    const confirm = await screen.findByRole("button", {
      name: "Apagar comentário",
    });

    expect(confirm).toHaveClass("bg-danger-foreground");
    expect(confirm).not.toHaveClass("bg-destructive/10");
  });

  it("Voltar não chama a action", async () => {
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Voltar" }),
    );

    expect(mocks.deleteCommentAction).not.toHaveBeenCalled();
  });

  it("Esc fecha só o diálogo e não apaga", async () => {
    setup();
    await userEvent.click(trigger());
    await screen.findByRole("dialog", { name: "Apagar comentário?" });

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.deleteCommentAction).not.toHaveBeenCalled();
    expect(trigger()).toBeInTheDocument();
  });

  it("confirmar apaga e avisa", async () => {
    mocks.deleteCommentAction.mockResolvedValue(ok());
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Apagar comentário" }),
    );

    expect(mocks.deleteCommentAction).toHaveBeenCalledExactlyOnceWith({
      id: ID,
    });
    expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
      "Comentário apagado.",
    );
  });

  it("falha do servidor fica no diálogo, sem toast de sucesso", async () => {
    mocks.deleteCommentAction.mockResolvedValue(
      fail("FORBIDDEN", "Só quem escreveu o comentário pode apagá-lo."),
    );
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Apagar comentário" }),
    );

    expect(
      await screen.findByText("Só quem escreveu o comentário pode apagá-lo."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("a action que lança (rede) vira a mensagem de erro no diálogo", async () => {
    mocks.deleteCommentAction.mockRejectedValue(new Error("rede"));
    setup();
    await userEvent.click(trigger());

    await userEvent.click(
      await screen.findByRole("button", { name: "Apagar comentário" }),
    );

    expect(
      await screen.findByText(INTERNAL_ERROR_MESSAGE),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Escrever o teste do `CommentComposer` (reescrito por inteiro)**

Substitua todo o `src/components/solicitacoes/CommentComposer.test.tsx`. Os casos "vazio ou só espaços: erro no campo" mudam: o botão fica desabilitado (SC-D7), e o erro do schema só aparece se o formulário for enviado por outro caminho (`fireEvent.submit`).

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, INTERNAL_ERROR_MESSAGE, ok } from "@/features/admin/result";
import { CommentComposer } from "./CommentComposer";

const mocks = vi.hoisted(() => ({
  addCommentAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  addCommentAction: mocks.addCommentAction,
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const ID = "11111111-1111-4111-8111-111111111111";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function setup(layout: "page" | "sheet" = "page") {
  render(<CommentComposer requestId={ID} layout={layout} />);
}

const field = () => screen.getByLabelText("Novo comentário");
const send = () => screen.getByRole("button", { name: /Comentar|Comentando/ });
const form = () => {
  const element = field().closest("form");
  if (!element) throw new Error("sem formulário");
  return element;
};

describe("CommentComposer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe.each(["page", "sheet"] as const)("nas duas peles (%s)", (layout) => {
    it("campo com 16px, limite de 2.000, placeholder e botão Comentar", () => {
      setup(layout);

      expect(field()).toHaveAttribute("maxlength", "2000");
      expect(field().className).toContain("text-base");
      expect(field()).toHaveAttribute(
        "placeholder",
        "Escreva para a equipe do setor",
      );
      expect(send()).toHaveTextContent("Comentar");
    });

    it("sem texto o Comentar fica desabilitado; com texto habilita; apagar desabilita de novo", async () => {
      setup(layout);
      expect(send()).toBeDisabled();

      await userEvent.type(field(), "Oi");
      expect(send()).toBeEnabled();

      await userEvent.clear(field());
      expect(send()).toBeDisabled();
    });

    it("só espaços e quebras de linha: continua desabilitado e a action não é chamada", async () => {
      setup(layout);

      await userEvent.type(field(), "   {Enter}  ");
      expect(send()).toBeDisabled();
      await userEvent.click(send());

      expect(mocks.addCommentAction).not.toHaveBeenCalled();
    });

    it("o envio forçado do formulário vazio ainda mostra o erro do schema e não chama a action", () => {
      setup(layout);

      fireEvent.submit(form());

      expect(screen.getByText("Escreva o comentário.")).toBeInTheDocument();
      expect(mocks.addCommentAction).not.toHaveBeenCalled();
    });

    it("2.001 pontos de código: erro no campo e a action não é chamada", async () => {
      setup(layout);

      fireEvent.change(field(), { target: { value: "😀".repeat(2001) } });
      await userEvent.click(send());

      expect(
        screen.getByText("O comentário pode ter no máximo 2.000 caracteres."),
      ).toBeInTheDocument();
      expect(mocks.addCommentAction).not.toHaveBeenCalled();
    });

    it("2.000 pontos de código passam", async () => {
      mocks.addCommentAction.mockResolvedValue(
        ok({ id: "c1", createdAt: new Date() }),
      );
      setup(layout);

      fireEvent.change(field(), { target: { value: "😀".repeat(2000) } });
      await userEvent.click(send());

      expect(mocks.addCommentAction).toHaveBeenCalledTimes(1);
    });

    it("sucesso: manda o texto, avisa e limpa o campo", async () => {
      mocks.addCommentAction.mockResolvedValue(
        ok({ id: "c1", createdAt: new Date() }),
      );
      setup(layout);

      await userEvent.type(field(), "Separado e na doca");
      await userEvent.click(send());

      expect(mocks.addCommentAction).toHaveBeenCalledExactlyOnceWith({
        requestId: ID,
        body: "Separado e na doca",
      });
      expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
        "Comentário adicionado.",
      );
      expect(field()).toHaveValue("");
      expect(send()).toBeDisabled();
    });

    it("falha do servidor: o texto fica e a mensagem aparece no campo", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail(
          "SECTOR_INACTIVE",
          "Este setor está inativo. Peça a um administrador para reativá-lo.",
        ),
      );
      setup(layout);

      await userEvent.type(field(), "Texto importante");
      await userEvent.click(send());

      expect(field()).toHaveValue("Texto importante");
      expect(
        screen.getByText(
          "Este setor está inativo. Peça a um administrador para reativá-lo.",
        ),
      ).toBeInTheDocument();
      expect(send()).toBeEnabled();
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it("permissão negada: a mensagem fica no campo e o texto não se perde", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("FORBIDDEN", "Você não pode comentar nesta solicitação."),
      );
      setup(layout);

      await userEvent.type(field(), "Quero registrar isto");
      await userEvent.click(send());

      expect(
        screen.getByText("Você não pode comentar nesta solicitação."),
      ).toBeInTheDocument();
      expect(field()).toHaveValue("Quero registrar isto");
    });

    it("a action que lança (rede): a mensagem de erro fica no campo e o texto não se perde", async () => {
      mocks.addCommentAction.mockRejectedValue(new Error("rede"));
      setup(layout);

      await userEvent.type(field(), "Não perca isto");
      await userEvent.click(send());

      expect(screen.getByText(INTERNAL_ERROR_MESSAGE)).toBeInTheDocument();
      expect(field()).toHaveValue("Não perca isto");
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it("erro do campo vindo do servidor aparece no campo", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("INVALID_INPUT", "Escreva o comentário.", {
          body: "Escreva o comentário.",
        }),
      );
      setup(layout);

      await userEvent.type(field(), "x");
      await userEvent.click(send());

      expect(screen.getByText("Escreva o comentário.")).toBeInTheDocument();
    });

    it("pendente: botão Comentando… desativado, sem envio duplo", async () => {
      const pending = deferred<ReturnType<typeof ok>>();
      mocks.addCommentAction.mockReturnValue(pending.promise);
      setup(layout);

      await userEvent.type(field(), "Oi");
      await userEvent.click(send());

      expect(send()).toHaveTextContent("Comentando…");
      expect(send()).toBeDisabled();
      fireEvent.submit(form());
      expect(mocks.addCommentAction).toHaveBeenCalledTimes(1);

      pending.resolve(ok());
    });
  });

  describe("pele da página", () => {
    it("bloco com o contorno de 1,5px, textarea accent de 96 e botão de 46", () => {
      setup("page");

      expect(form()).toHaveClass(
        "rounded-3xl",
        "p-4",
        "shadow-[inset_0_0_0_1.5px_var(--border)]",
      );
      expect(field()).toHaveAttribute("data-tone", "accent");
      expect(field()).toHaveClass("min-h-24", "rounded-[16px]");
      expect(send()).toHaveClass("h-[46px]", "px-[22px]", "text-[15px]");
    });

    it("o contador {n}/2000 descreve o campo", () => {
      setup("page");

      const counter = screen.getByText("0/2000");
      expect(counter.id).not.toBe("");
      expect(field().getAttribute("aria-describedby")).toBe(counter.id);
      expect(counter).not.toHaveAttribute("aria-live");
    });

    it("o contador conta pontos de código: três emoji contam três", () => {
      setup("page");

      fireEvent.change(field(), { target: { value: "😀😀😀" } });

      expect(screen.getByText("3/2000")).toBeInTheDocument();
    });

    it("o contador acompanha o texto e volta a zero depois do sucesso", async () => {
      mocks.addCommentAction.mockResolvedValue(
        ok({ id: "c1", createdAt: new Date() }),
      );
      setup("page");

      await userEvent.type(field(), "abcde");
      expect(screen.getByText("5/2000")).toBeInTheDocument();
      await userEvent.click(send());

      expect(await screen.findByText("0/2000")).toBeInTheDocument();
    });

    it("com erro, o campo descreve o contador e a mensagem", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("FORBIDDEN", "Você não pode comentar nesta solicitação."),
      );
      setup("page");

      await userEvent.type(field(), "x");
      await userEvent.click(send());

      const ids = field().getAttribute("aria-describedby")?.split(" ") ?? [];
      expect(ids).toHaveLength(2);
      expect(
        screen.getByText("Você não pode comentar nesta solicitação.").id,
      ).toBe(ids[1]);
    });
  });

  describe("pele do preview", () => {
    it("bloco accent sem contorno, textarea card de 84, sem contador, botão de 44 abaixo", () => {
      setup("sheet");

      expect(form()).toHaveClass("rounded-3xl", "bg-accent", "p-3.5");
      expect(form()).not.toHaveClass("shadow-[inset_0_0_0_1.5px_var(--border)]");
      expect(field()).toHaveAttribute("data-tone", "card");
      expect(field()).toHaveClass("min-h-[84px]", "rounded-[16px]");
      expect(send()).toHaveClass("self-start", "px-5");
      expect(screen.queryByText(/\/2000/)).toBeNull();
      expect(field()).not.toHaveAttribute("aria-describedby");
    });

    it("com erro, o campo descreve só a mensagem", async () => {
      mocks.addCommentAction.mockResolvedValue(
        fail("FORBIDDEN", "Você não pode comentar nesta solicitação."),
      );
      setup("sheet");

      await userEvent.type(field(), "x");
      await userEvent.click(send());

      expect(field().getAttribute("aria-describedby")).toBe(
        screen.getByText("Você não pode comentar nesta solicitação.").id,
      );
    });
  });
});
```

- [ ] **Step 3: Escrever o teste do `RequestComments` (reescrito por inteiro)**

Substitua todo o `src/components/solicitacoes/RequestComments.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type {
  RequestComment,
  RequestCommentsPage,
} from "@/features/requests/types";
import { avatarTilt } from "@/lib/avatarTilt";
import { RequestComments } from "./RequestComments";

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  addCommentAction: vi.fn(),
  deleteCommentAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const ID = "11111111-1111-4111-8111-111111111111";
// avatarTilt("c1111111-…") = "1.2deg": diferente de zero, para o `rotate` aparecer no estilo.
const TILTED_ID = "c1111111-1111-4111-8111-111111111111";

function comment(overrides: Partial<RequestComment> = {}): RequestComment {
  return {
    id: crypto.randomUUID(),
    authorId: "u-ana",
    authorName: "Ana Teste",
    body: "Separado e na doca",
    createdAt: new Date("2026-11-20T12:00:00Z"),
    isCancelReason: false,
    canDelete: false,
    ...overrides,
  };
}

function page(
  rows: RequestComment[],
  overrides: Partial<RequestCommentsPage> = {},
): RequestCommentsPage {
  return {
    rows,
    total: rows.length,
    hasEarlier: false,
    limit: 50,
    ...overrides,
  };
}

function setup(
  comments: RequestCommentsPage,
  props: Partial<Parameters<typeof RequestComments>[0]> = {},
) {
  return render(
    <RequestComments
      requestId={ID}
      comments={comments}
      canComment
      earlierHref={null}
      layout="page"
      {...props}
    />,
  );
}

describe("RequestComments", () => {
  it("título com a contagem quando há comentários", () => {
    setup(page([comment(), comment()]));

    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários (2)" }),
    ).toBeInTheDocument();
  });

  it("sem comentários: título sem contagem e uma linha", () => {
    setup(page([]));

    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Nenhum comentário ainda.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("o nível do título segue o layout: h2 na página e h3 no preview", () => {
    const { unmount } = setup(page([comment()]), { layout: "page" });
    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários (1)" }),
    ).toHaveClass("text-[24px]", "font-black", "tabular-nums");
    unmount();

    setup(page([comment()]), { layout: "sheet" });
    expect(
      screen.getByRole("heading", { level: 3, name: "Comentários (1)" }),
    ).toHaveClass("text-[19px]", "font-bold", "tabular-nums");
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("só a página tem o id comentarios (a âncora do Ver anteriores)", () => {
    const { container, unmount } = setup(page([comment()]), {
      layout: "page",
    });
    expect(container.querySelector("section#comentarios")).not.toBeNull();
    unmount();

    const sheet = setup(page([comment()]), { layout: "sheet" });
    expect(sheet.container.querySelector("#comentarios")).toBeNull();
  });

  it("mostra autor, data e hora e o texto com as quebras de linha", () => {
    setup(page([comment({ body: "linha 1\nlinha 2" })]));

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste")).toBeInTheDocument();
    expect(within(item).getByText("20/11/2026, 09:00")).toBeInTheDocument();
    const body = within(item).getByText(/linha 1/);
    expect(body).toHaveTextContent("linha 1 linha 2");
    expect(body.className).toContain("whitespace-pre-wrap");
  });

  it("texto longo sem espaço quebra dentro do bloco", () => {
    setup(page([comment({ body: "x".repeat(2000) })]));

    const body = screen.getByText("x".repeat(2000));
    expect(body).toHaveClass("break-words");
    expect(body.parentElement).toHaveClass("min-w-0");
  });

  describe("avatar do autor", () => {
    it("página: 44, pela rota de avatar com o id do autor e inclinado por comentário", () => {
      const { container } = setup(
        page([comment({ id: TILTED_ID, authorId: "u-bruno" })]),
      );

      const avatar = container.querySelector("[data-slot='user-avatar']");
      expect(avatar).toHaveClass("size-[44px]");
      expect(avatar?.querySelector("img")).toHaveAttribute(
        "src",
        "/api/avatar/v1/u-bruno",
      );
      const angle = Number.parseFloat(avatarTilt(TILTED_ID));
      expect(angle).toBe(1.2);
      expect(avatar).toHaveStyle({ transform: `rotate(${angle}deg)` });
    });

    it("preview: 36", () => {
      const { container } = setup(page([comment({ id: TILTED_ID })]), {
        layout: "sheet",
      });

      expect(
        container.querySelector("[data-slot='user-avatar']"),
      ).toHaveClass("size-[36px]");
    });

    it("a inclinação é estável: o mesmo comentário, o mesmo ângulo em duas renderizações", () => {
      const row = comment({ id: TILTED_ID });
      const first = setup(page([row]));
      const firstStyle = first.container
        .querySelector("[data-slot='user-avatar']")
        ?.getAttribute("style");
      first.unmount();

      const second = setup(page([row]));
      expect(
        second.container
          .querySelector("[data-slot='user-avatar']")
          ?.getAttribute("style"),
      ).toBe(firstStyle);
    });
  });

  describe("Ver comentários anteriores", () => {
    const href = `/solicitacoes/${ID}?comentarios=100#comentarios`;

    it("é um <a> acima da lista, só com href, em pílula accent de 40 (44 no celular)", () => {
      setup(page([comment()], { total: 120, hasEarlier: true }), {
        earlierHref: href,
      });

      const link = screen.getByRole("link", {
        name: "Ver comentários anteriores",
      });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveClass("bg-accent", "h-10", "max-md:h-11", "w-fit");
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      const list = screen.getByRole("list");
      expect(
        link.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("sem earlierHref não há o link", () => {
      setup(page([comment()]));

      expect(
        screen.queryByRole("link", { name: "Ver comentários anteriores" }),
      ).toBeNull();
    });

    it("no preview o link também aparece, com o mesmo href", () => {
      setup(page([comment()], { total: 120, hasEarlier: true }), {
        layout: "sheet",
        earlierHref: href,
      });

      expect(
        screen.getByRole("link", { name: "Ver comentários anteriores" }),
      ).toHaveAttribute("href", href);
    });
  });

  describe("motivo do cancelamento", () => {
    it("página: pílula bg-card de 22 e nunca o Apagar", () => {
      setup(
        page([
          comment({
            body: "Pedido duplicado",
            isCancelReason: true,
            canDelete: false,
          }),
        ]),
      );

      const item = screen.getByRole("listitem");
      const eyebrow = within(item).getByText("Motivo do cancelamento");
      expect(eyebrow).toHaveClass("h-[22px]", "bg-card", "uppercase");
      expect(within(item).getByText("Pedido duplicado")).toBeInTheDocument();
      expect(
        within(item).queryByRole("button", { name: /Apagar/ }),
      ).toBeNull();
    });

    it("preview: só o texto mono, sem a pílula", () => {
      setup(
        page([
          comment({ body: "Pedido duplicado", isCancelReason: true }),
        ]),
        { layout: "sheet" },
      );

      const eyebrow = screen.getByText("Motivo do cancelamento");
      expect(eyebrow).toHaveClass("font-mono", "uppercase", "tracking-[0.06em]");
      expect(eyebrow).not.toHaveClass("bg-card");
      expect(eyebrow).not.toHaveClass("h-[22px]");
    });

    it("um comentário comum não tem o rótulo", () => {
      setup(page([comment()]));

      expect(screen.queryByText("Motivo do cancelamento")).toBeNull();
    });
  });

  describe("Apagar", () => {
    it("só nos comentários que a pessoa pode apagar", () => {
      setup(
        page([
          comment({ body: "meu", canDelete: true }),
          comment({ body: "de outra pessoa", canDelete: false }),
        ]),
      );

      expect(
        screen.getAllByRole("button", { name: /^Apagar comentário de/ }),
      ).toHaveLength(1);
    });

    it("o layout chega ao botão: 32 na página e 28 no preview", () => {
      const { unmount } = setup(page([comment({ canDelete: true })]), {
        layout: "page",
      });
      expect(
        screen.getByRole("button", { name: /^Apagar comentário de/ }),
      ).toHaveClass("h-8");
      unmount();

      setup(page([comment({ canDelete: true })]), { layout: "sheet" });
      expect(
        screen.getByRole("button", { name: /^Apagar comentário de/ }),
      ).toHaveClass("h-7");
    });
  });

  describe("compositor", () => {
    it("aparece só com canComment e na pele do layout", () => {
      const { unmount } = setup(page([]), { canComment: true });
      expect(screen.getByLabelText("Novo comentário")).toHaveAttribute(
        "data-tone",
        "accent",
      );
      expect(screen.getByText("0/2000")).toBeInTheDocument();
      unmount();

      setup(page([]), { canComment: true, layout: "sheet" });
      expect(screen.getByLabelText("Novo comentário")).toHaveAttribute(
        "data-tone",
        "card",
      );
      expect(screen.queryByText("0/2000")).toBeNull();
    });

    it("setor inativo (sem canComment): sem compositor", () => {
      setup(page([comment()]), { canComment: false });

      expect(screen.queryByLabelText("Novo comentário")).toBeNull();
      expect(screen.queryByRole("button", { name: "Comentar" })).toBeNull();
    });
  });

  it("50 comentários (o limite da janela): os 50 blocos e o link de anteriores", () => {
    const rows = Array.from({ length: 50 }, (_, index) =>
      comment({ body: `Comentário ${index}` }),
    );
    setup(page(rows, { total: 120, hasEarlier: true }), {
      earlierHref: `/solicitacoes/${ID}?comentarios=100#comentarios`,
    });

    expect(screen.getAllByRole("listitem")).toHaveLength(50);
    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários (120)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver comentários anteriores" }),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/DeleteCommentButton.test.tsx src/components/solicitacoes/CommentComposer.test.tsx src/components/solicitacoes/RequestComments.test.tsx`
Expected: FAIL (muitos casos). Exemplos: `Unable to find an accessible element ... "Comentários (1)"` com `level: 3` (o `layout` ainda não existe e o `headingLevel` padrão é 2), `expect(element).toHaveClass("h-8")`, `Unable to find an element with the text: 0/2000`, `expected "<button>" to be disabled`, `expect(received).toHaveClass("bg-danger-foreground")`.

- [ ] **Step 5: Implementar o `DeleteCommentButton`**

Substitua todo o `src/components/solicitacoes/DeleteCommentButton.tsx`. O botão é o `ghost` `xs` com a altura, o padding e o corpo da pele; o hover da página é o bloco `--danger` com a tinta `--danger-foreground` (7,08 e 5,65, `contraste.md` §2.1) e o do preview só muda a tinta (como o protótipo). O `bg-transparent`/`aria-expanded` repetem o que o `ghost` põe, para o botão não ficar `accent` sobre o bloco `accent` do comentário. O `max-md:h-11` vem do `xs` (44 abaixo de 860).

```tsx
"use client";

import { toast } from "sonner";

import { deleteCommentAction } from "@/app/(app)/solicitacoes/actions";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { formatDateTimeBR } from "@/lib/dateTime";
import { cn } from "@/lib/utils";

// A pele de cada tela, em classes inteiras (o Tailwind só lê o que está escrito). Página: 32, padding
// 0 12, Geist 600 13,5, hover em bloco `--danger`. Preview: 28, padding 0 10, 13, só a tinta muda no hover.
// O `leading-[normal]` vem depois do `text-[…]` (o twMerge descarta o `leading` que vem antes de um `text-*`).
const LAYOUT_CLASS = {
  page: "h-8 px-3 text-[13.5px] leading-[normal] hover:bg-danger hover:text-danger-foreground aria-expanded:bg-danger aria-expanded:text-danger-foreground dark:hover:bg-danger",
  sheet:
    "h-7 px-2.5 text-[13px] leading-[normal] hover:bg-transparent hover:text-danger-foreground aria-expanded:bg-transparent aria-expanded:text-danger-foreground dark:hover:bg-transparent",
} as const;

// Apagar o próprio comentário, com confirmação; o motivo de cancelamento não
// chega aqui (o servidor também recusa). O botão que confirma é o `danger-solid`
// (só Solicitações; o admin segue com o `destructive`).
export function DeleteCommentButton({
  commentId,
  createdAt,
  layout,
}: {
  commentId: string;
  createdAt: Date;
  layout: "page" | "sheet";
}) {
  return (
    <ConfirmDialog
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="xs"
          aria-label={`Apagar comentário de ${formatDateTimeBR(createdAt)}`}
          className={cn(
            "font-semibold text-muted-foreground",
            LAYOUT_CLASS[layout],
          )}
        >
          Apagar
        </Button>
      }
      title="Apagar comentário?"
      description="Ele some da solicitação para todos."
      confirmLabel="Apagar comentário"
      confirmVariant="danger-solid"
      onConfirm={async () => {
        const result = await deleteCommentAction({ id: commentId });
        if (result.ok) toast.success("Comentário apagado.");
        return result;
      }}
    />
  );
}
```

- [ ] **Step 6: Implementar o `CommentComposer`**

Substitua todo o `src/components/solicitacoes/CommentComposer.tsx`. Mantém: o schema valida antes da action, o texto só limpa no sucesso, o erro (do schema, do servidor ou da rede) fica no campo. Muda: a pele por `layout`, o "Comentar" desabilitado com `body.trim() === ""`, o contador por pontos de código só na página (`aria-describedby`, sem `aria-live`) e a mensagem de erro em `--danger-foreground`.

```tsx
"use client";

import { type FormEvent, useId, useState } from "react";

import { addCommentAction } from "@/app/(app)/solicitacoes/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { codePointLength } from "@/features/handovers/fieldRules";
import { COMMENT_MAX_LENGTH } from "@/features/requests/limits";
import { addCommentSchema } from "@/features/requests/schemas";

// A pele de cada tela (classes inteiras). Página: bloco com o contorno de 1,5px, textarea `accent` de 96,
// contador à esquerda e "Comentar" de 46 à direita. Preview: bloco `accent`, textarea `card` de 84, sem
// contador e "Comentar" de 44 abaixo. O `leading-[1.45]` do textarea vem depois do `text-base` da base.
// O opacity .45 do desabilitado vence o .50 do `Button`.
const LAYOUT = {
  page: {
    form: "flex flex-col gap-2.5 rounded-3xl p-4 shadow-[inset_0_0_0_1.5px_var(--border)]",
    tone: "accent",
    textarea: "min-h-24 rounded-[16px] px-3.5 py-3 leading-[1.45]",
    submit: "h-[46px] px-[22px] text-[15px] disabled:opacity-45",
  },
  sheet: {
    form: "flex flex-col gap-2.5 rounded-3xl bg-accent p-3.5",
    tone: "card",
    textarea: "min-h-[84px] rounded-[16px] px-3.5 py-3 leading-[1.45]",
    submit: "self-start px-5 disabled:opacity-45",
  },
} as const;

// Compositor de comentário: limpa só no sucesso; o erro fica no campo e o
// texto digitado nunca se perde (ui-rules §2.7).
export function CommentComposer({
  requestId,
  layout,
}: {
  requestId: string;
  layout: "page" | "sheet";
}) {
  const style = LAYOUT[layout];
  const fieldId = useId();
  const counterId = `${fieldId}-count`;
  const errorId = `${fieldId}-error`;
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAdminAction();
  const empty = body.trim() === "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const parsed = addCommentSchema.safeParse({ requestId, body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null);
      return;
    }
    setError(null);
    const result = await run(() => addCommentAction({ requestId, body }), {
      showError: false,
      success: "Comentário adicionado.",
    });
    if (result.ok) {
      setBody("");
    } else {
      setError(result.fieldErrors?.body ?? result.message);
    }
  }

  const describedBy =
    [layout === "page" ? counterId : null, error ? errorId : null]
      .filter((id) => id !== null)
      .join(" ") || undefined;

  const submit = (
    <Button
      type="submit"
      size="pill-sm"
      className={style.submit}
      disabled={pending || empty}
    >
      {pending ? "Comentando…" : "Comentar"}
    </Button>
  );

  return (
    <form onSubmit={handleSubmit} className={style.form} noValidate>
      <Field data-invalid={error ? "true" : undefined} className="gap-2.5">
        <FieldLabel
          htmlFor={fieldId}
          className="px-1 font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase"
        >
          Novo comentário
        </FieldLabel>
        <Textarea
          id={fieldId}
          variant="surface"
          tone={style.tone}
          className={style.textarea}
          rows={3}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder="Escreva para a equipe do setor"
          value={body}
          disabled={pending}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => setBody(event.target.value)}
        />
        {error && (
          <FieldError id={errorId} className="text-danger-foreground">
            {error}
          </FieldError>
        )}
      </Field>
      {layout === "page" ? (
        <div className="flex items-center justify-between gap-2.5">
          <span
            id={counterId}
            className="px-1 font-mono text-[12px] leading-[normal] font-medium text-muted-foreground"
          >
            {codePointLength(body)}/{COMMENT_MAX_LENGTH}
          </span>
          {submit}
        </div>
      ) : (
        submit
      )}
    </form>
  );
}
```

- [ ] **Step 7: Implementar o `RequestComments`**

Substitua todo o `src/components/solicitacoes/RequestComments.tsx`. Server-safe (sem `"use client"`). O cartão `panel` que envolve a seção na página é do `RequestDetailBody` (Task 11); a seção traz o próprio gap de 14 (12 no preview). O `id="comentarios"` é a âncora do `requestHref(..., { anchor: "comentarios" })` e fica só na página.

```tsx
import { ChevronUp } from "lucide-react";

import {
  UserAvatar,
  type UserAvatarSize,
} from "@/components/app-shell/UserAvatar";
import { buttonVariants } from "@/components/ui/button";
import type { RequestCommentsPage } from "@/features/requests/types";
import { avatarTilt } from "@/lib/avatarTilt";
import { avatarUrl } from "@/lib/avatarUrl";
import { formatDateTimeBR } from "@/lib/dateTime";
import { cn } from "@/lib/utils";

import { CommentComposer } from "./CommentComposer";
import { DeleteCommentButton } from "./DeleteCommentButton";

type Style = {
  Heading: "h2" | "h3";
  avatarSize: UserAvatarSize;
  section: string;
  heading: string;
  empty: string;
  item: string;
  column: string;
  header: string;
  byline: string;
  author: string;
  time: string;
  eyebrow: string;
  body: string;
};

// A pele de cada tela (README #5 §3 e #4 §8.6), em classes inteiras. O texto que o protótipo deixa sem
// `line-height` usa `leading-[normal]` depois do `text-*`. O `time` e o nome ficam em nós próprios (o E2E
// e os testes procuram o texto de cada um).
const LAYOUT = {
  page: {
    Heading: "h2",
    avatarSize: 44,
    section: "flex scroll-mt-6 flex-col gap-3.5",
    heading:
      "font-heading text-[24px] leading-[normal] font-black tracking-[-0.02em] tabular-nums",
    empty: "text-[15px] text-muted-foreground",
    item: "flex gap-3.5 rounded-3xl bg-accent px-[18px] py-4",
    column: "flex min-w-0 flex-1 flex-col gap-[5px]",
    header:
      "flex min-h-7 flex-wrap items-center justify-between gap-x-2.5 gap-y-1",
    byline: "flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1",
    author: "font-heading text-[15.5px] leading-[normal] font-bold",
    time: "font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums",
    eyebrow:
      "inline-flex h-[22px] w-fit items-center rounded-full bg-card px-[9px] font-mono text-[11px] leading-[normal] font-medium tracking-[0.04em] text-muted-foreground uppercase",
    body: "text-[15.5px] leading-[1.55] break-words whitespace-pre-wrap text-pretty",
  },
  sheet: {
    Heading: "h3",
    avatarSize: 36,
    section: "flex flex-col gap-3",
    heading:
      "font-heading text-[19px] leading-[normal] font-bold tracking-[-0.01em] tabular-nums",
    empty: "text-[14.5px] text-muted-foreground",
    item: "flex gap-3 rounded-[22px] bg-accent px-4 py-3.5",
    column: "flex min-w-0 flex-1 flex-col gap-1",
    header:
      "flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-1",
    byline: "min-w-0 text-[14px] leading-[normal]",
    author: "font-heading font-bold",
    time: "font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums",
    eyebrow:
      "font-mono text-[11px] leading-[normal] font-medium tracking-[0.06em] text-muted-foreground uppercase",
    body: "text-[14.5px] leading-[1.5] break-words whitespace-pre-wrap text-pretty",
  },
} as const satisfies Record<"page" | "sheet", Style>;

// Comentários (mais antigo primeiro, os últimos N). O motivo de cancelamento
// aparece aqui também, com o rótulo e sem "Apagar". `earlierHref` é um <a>
// comum (sai da interceptação de propósito): a página completa mostra os
// anteriores e a âncora #comentarios leva até esta seção.
export function RequestComments({
  requestId,
  comments,
  canComment,
  earlierHref,
  layout,
}: {
  requestId: string;
  comments: RequestCommentsPage;
  canComment: boolean;
  earlierHref: string | null;
  layout: "page" | "sheet";
}) {
  const style = LAYOUT[layout];
  const Heading = style.Heading;
  return (
    <section
      // O alvo da âncora `#comentarios` do `requestHref`: só a página tem; o preview nunca é alvo.
      id={layout === "page" ? "comentarios" : undefined}
      className={style.section}
    >
      <Heading className={style.heading}>
        {comments.total > 0 ? `Comentários (${comments.total})` : "Comentários"}
      </Heading>
      {earlierHref && (
        <a
          href={earlierHref}
          className={cn(
            buttonVariants({ variant: "accent", size: "pill-sm" }),
            "h-10 w-fit gap-2 pr-4 pl-3 max-md:h-11",
          )}
        >
          <ChevronUp aria-hidden="true" className="size-[15px]" />
          Ver comentários anteriores
        </a>
      )}
      {comments.rows.length === 0 ? (
        <p className={style.empty}>Nenhum comentário ainda.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {comments.rows.map((comment) => (
            <li key={comment.id} className={style.item}>
              <UserAvatar
                src={avatarUrl(comment.authorId)}
                size={style.avatarSize}
                tilt={Number.parseFloat(avatarTilt(comment.id))}
              />
              <div className={style.column}>
                <div className={style.header}>
                  <p className={style.byline}>
                    <span className={style.author}>{comment.authorName}</span>{" "}
                    <time
                      dateTime={comment.createdAt.toISOString()}
                      className={style.time}
                    >
                      {formatDateTimeBR(comment.createdAt)}
                    </time>
                  </p>
                  {comment.canDelete && (
                    <DeleteCommentButton
                      commentId={comment.id}
                      createdAt={comment.createdAt}
                      layout={layout}
                    />
                  )}
                </div>
                {comment.isCancelReason && (
                  <span className={style.eyebrow}>Motivo do cancelamento</span>
                )}
                <p className={style.body}>{comment.body}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {canComment && <CommentComposer requestId={requestId} layout={layout} />}
    </section>
  );
}
```

- [ ] **Step 8: Ajustar o chamador (`RequestDetail`) e o teste dele**

O `RequestDetail` já passou pelas Tasks 10 e 11; o que muda aqui é só a chamada do `RequestComments` e a montagem do `earlierHref`. Localize os trechos (Run: `grep -n "headingLevel\|COMMENTS_PAGE_SIZE\|<RequestComments" src/components/solicitacoes/RequestDetail.tsx`) e aplique:

1. O `earlierHref` ganha a âncora (SF-E13, SC-D10). Troque

```tsx
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
        })
```

por

```tsx
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
          anchor: "comentarios",
        })
```

2. Na chamada do `RequestComments` da Task 11 (são duas: a da página, com `headingLevel={2}`, dentro do `comments={...}` do `RequestDetailBody`, e a do preview, com `headingLevel={3}`), troque a prop pelo `layout` literal (o `headingLevel` sai da API). Duas edições, cada `old_string` único:

```tsx
// página: old_string
              earlierHref={earlierHref}
              headingLevel={2}
// página: new_string
              earlierHref={earlierHref}
              layout="page"
```

```tsx
// preview: old_string
        earlierHref={earlierHref}
        headingLevel={3}
// preview: new_string
        earlierHref={earlierHref}
        layout="sheet"
```

(`grep -n "headingLevel" src/components/solicitacoes/RequestDetail.tsx` não pode achar mais nada. A Task 17 troca o ramo do preview inteiro por `RequestSheetDetail`, que já monta o `RequestComments layout="sheet"`.)

No `src/components/solicitacoes/RequestDetail.test.tsx`: (a) no caso "Ver comentários anteriores só com mais do que a janela, e sempre como <a>", troque o `href` esperado:

```tsx
    ).toHaveAttribute(
      "href",
      `/solicitacoes/${created.id}?comentarios=100#comentarios`,
    );
```

(b) logo depois do caso "Apagar só no próprio comentário; o de outra pessoa fica sem o botão", acrescente o caso do avatar (o `authorId` chega do servidor até a rota):

```tsx
  it("o avatar de cada comentário vem da rota de avatar, pelo id do autor", async () => {
    const { sector, ana, bia } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: bia.id,
      body: "comentário de outra pessoa",
    });
    as("operator", sector.id, ana.id);

    await page(created.id);

    const item = screen.getByText("comentário de outra pessoa").closest("li");
    expect(item?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${bia.id}`,
    );
  });
```

- [ ] **Step 9: Rodar e ver passar**

Run: `bunx vitest run src/components/solicitacoes/DeleteCommentButton.test.tsx src/components/solicitacoes/CommentComposer.test.tsx src/components/solicitacoes/RequestComments.test.tsx src/components/solicitacoes/RequestDetail.test.tsx`
Expected: PASS em todos. Depois confira que nenhum outro arquivo monta os três componentes com a API antiga: `grep -rln "headingLevel\|<DeleteCommentButton\|<CommentComposer\|<RequestComments" src test e2e` deve listar só `RequestDetail.tsx`, `RequestComments.tsx` (o `DeleteCommentButton` e o `CommentComposer`) e os quatro testes acima.

- [ ] **Step 10: `ui-registry.md` no mesmo commit**

Com a ferramenta Edit em `.context/ui-registry.md` (as frases têm acento: nada de heredoc):

1. `RequestComments`, o "Como funciona". Troque
`- **Como funciona:** server-safe; título "Comentários (n)" no nível `headingLevel` (2 na página, 3 no Sheet); "Ver comentários anteriores" (`<a href>`) acima da lista; o motivo de cancelamento aparece com o rótulo "Motivo do cancelamento" e sem "Apagar"; `DeleteCommentButton` só onde `canDelete`; `CommentComposer` só com `canComment`; vazio em uma linha.`
por
`- **Como funciona:** server-safe; prop `layout` (`"page"` ou `"sheet"`, obrigatória; substitui o `headingLevel`): título "Comentários (n)" `h2` Satoshi 900 24 na página (a seção leva `id="comentarios"`, o alvo da âncora de "Ver comentários anteriores") e `h3` Satoshi 700 19 no preview; cada comentário é um bloco `bg-accent` (raio 24 e padding `16 18` na página; 22 e `14 16` no preview) com o `UserAvatar` do autor (44 na página, 36 no preview; `avatarUrl(authorId)` e `avatarTilt(comment.id)`), o nome, a hora, o `DeleteCommentButton` onde `canDelete`, o rótulo "Motivo do cancelamento" (pílula `bg-card` de 22 na página, só o texto mono no preview, nunca com "Apagar") e o corpo `pre-wrap` com `break-words`; "Ver comentários anteriores" é um `<a href>` (`buttonVariants` `accent` `pill-sm`, 40 e 44 no celular) acima da lista; `CommentComposer` só com `canComment`; vazio em uma linha.`
e a linha `- **Usa:** `CommentComposer`, `DeleteCommentButton`.` (a que vem logo depois, só dentro da entrada `### RequestComments`) por `- **Usa:** `CommentComposer`, `DeleteCommentButton`, `UserAvatar`, `buttonVariants`, `avatarUrl`, `avatarTilt`.`. Ao `Histórico` da entrada, acrescente ao fim: `2026-12-02 — Solicitação completa refeita (Task 15): prop `layout` no lugar do `headingLevel`; avatar, blocos, eyebrow e link de anteriores em pílula nas duas peles; `id="comentarios"` só na página.`

2. `CommentComposer`, o "Como funciona". Troque
`- **Como funciona:** `"use client"`; `Textarea` "Novo comentário" (`text-base`, 2.000 caracteres) + "Comentar" (pendente "Comentando…"); valida com `addCommentSchema` antes da action; limpa só no sucesso (toast "Comentário adicionado."); o erro fica no campo e o texto digitado nunca se perde.`
por
`- **Como funciona:** `"use client"`; prop `layout` (`"page"` ou `"sheet"`, obrigatória). `Textarea variant="surface"` "Novo comentário" (16px, 2.000 caracteres, placeholder "Escreva para a equipe do setor") + "Comentar" desabilitado com `body.trim() === ""` (pendente "Comentando…"); valida com `addCommentSchema` antes da action; limpa só no sucesso (toast "Comentário adicionado."); o erro (do schema, do servidor ou da rede) fica no campo, em `danger-foreground`, e o texto digitado nunca se perde. Página: bloco com o contorno `inset 0 0 0 1.5px --border`, raio 24, padding 16, textarea `tone="accent"` de 96, rodapé com o contador "{n}/2000" (pontos de código, `aria-describedby`, sem `aria-live`) e "Comentar" de 46. Preview: bloco `bg-accent`, padding 14, textarea `tone="card"` de 84, sem contador e "Comentar" de 44 abaixo (`self-start`).`
e a linha `- **Usa:** `useAdminAction`, `Textarea`, `Field*`.` (dentro de `### CommentComposer`) por `- **Usa:** `useAdminAction`, `Textarea`, `Field*`, `Button`, `codePointLength`.`. Ao `Histórico`: `2026-12-02 — Solicitação completa refeita (Task 15): prop `layout`; as duas peles; contador por pontos de código só na página; "Comentar" desabilitado sem texto (SC-D7).`

3. `DeleteCommentButton`, o "Como funciona". Troque
`- **Como funciona:** `"use client"`; botão "Apagar" com `aria-label` "Apagar comentário de {data}"; `ConfirmDialog` destrutivo ("Apagar comentário?" / "Ele some da solicitação para todos."); sucesso: toast "Comentário apagado."; falha: a mensagem fica no diálogo.`
por
`- **Como funciona:** `"use client"`; prop `layout` (`"page"` ou `"sheet"`, obrigatória): botão `ghost` `xs` "Apagar" com `aria-label` "Apagar comentário de {data}", 32 (padding `0 12`, hover em bloco `--danger`) na página e 28 (padding `0 10`, só a tinta muda no hover) no preview, 44 abaixo de 860; `ConfirmDialog confirmVariant="danger-solid"` ("Apagar comentário?" / "Ele some da solicitação para todos."); sucesso: toast "Comentário apagado."; falha: a mensagem fica no diálogo.`
Ao `Histórico`: `2026-12-02 — Solicitação completa refeita (Task 15): prop `layout`; o diálogo confirma com o `danger-solid`.`

Cada `Histórico` termina em ponto e o texto entra no fim do parágrafo existente. Depois: `bunx vitest run test/uiRegistryDoc.test.ts` (Expected: PASS).

- [ ] **Step 11: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erros. Se o Biome reclamar da ordem de classes de uma string, rode `bun run format` só nos três arquivos (`bunx biome format --write src/components/solicitacoes/RequestComments.tsx src/components/solicitacoes/CommentComposer.tsx src/components/solicitacoes/DeleteCommentButton.tsx`).

- [ ] **Step 12: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-15.txt`:

```
feat(solicitacoes): comentários nas duas peles (página e preview)

RequestComments, CommentComposer e DeleteCommentButton ganham a prop
layout ("page" | "sheet", no lugar do headingLevel): avatar do autor pela
rota (44 e 36, inclinação por comentário), blocos, eyebrow do motivo, o
link de anteriores em pílula com a âncora #comentarios, o compositor com
contador por pontos de código só na página e o "Comentar" desabilitado
sem texto, e o Apagar confirmando com o danger-solid.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestComments.tsx src/components/solicitacoes/RequestComments.test.tsx src/components/solicitacoes/CommentComposer.tsx src/components/solicitacoes/CommentComposer.test.tsx src/components/solicitacoes/DeleteCommentButton.tsx src/components/solicitacoes/DeleteCommentButton.test.tsx src/components/solicitacoes/RequestDetail.tsx src/components/solicitacoes/RequestDetail.test.tsx .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-15.txt`

---

### Task 16: `RequestDetailSkeleton` nas duas peles

**Spec:** §6.6, SF-E23 · **Redator:** R8 · **Depende de:** Tasks 3, 11

**Files:**
- Modify: `src/components/solicitacoes/RequestDetailSkeleton.tsx` (a prop `layout`; a pele da página sobre o `RequestDetailBody`; a pele do preview)
- Modify: `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx` (o fallback passa `layout="sheet"`)
- Modify: `.context/ui-registry.md` (RequestDetailSkeleton)
- Test: `src/components/solicitacoes/RequestDetailSkeleton.test.tsx` (reescrito por inteiro), `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx` (um caso novo)

**Interfaces:**
- Consumes: `Card variant="panel"` (Task 3; é o `RequestDetailBody` que envolve cada fatia num cartão `panel`); `RequestDetailBody(props: { actions: ReactNode | null; data: ReactNode; items: ReactNode; timeline: ReactNode; comments: ReactNode })` (Task 11: a grade da SF-E4, a ordem do celular e o `Card variant="panel"` de cada fatia); `Skeleton` (já existe).
- Produces: `RequestDetailSkeleton(props: { layout?: "page" | "sheet" })` (padrão `"page"`; server-safe). Na pele do preview o primeiro filho é um `<div data-slot="request-sheet-status">` com os selos em esqueleto (o mesmo espaço que o `RequestDetail variant="sheet"` preenche; a Task 17 o posiciona ao lado do "Fechar").

Valores: página, cabeçalho com padding `20 0 36` (`8 0 24` no celular), coluna de 18 entre o link e o bloco, bloco de 880 com gap 14 (`medidas.md` §1); link de 44 por 213, selo de 30, `h1` de duas linhas (60 com área útil ≥ 900, 48 abaixo, 36 abaixo de 860), descrição de duas linhas; cartões raio 30 (dois à esquerda: Itens e Comentários; três à direita: Mudar status, Dados e Linha do tempo) com o conteúdo do tamanho do real (botões de 52, lista de itens de 175 e raio 22, círculos de 30, comentário de 89 e compositor de 208 com raio 24). Preview: barra de selos de 28, título de 30, descrição, "Abrir página completa" de 40, os blocos do corpo com gap 28, **nunca duas colunas**.

- [ ] **Step 1: Escrever os testes**

Substitua todo o `src/components/solicitacoes/RequestDetailSkeleton.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RequestDetailSkeleton } from "./RequestDetailSkeleton";

const blocks = (root: ParentNode) =>
  root.querySelectorAll("[data-slot='skeleton']");
const panels = (root: ParentNode) =>
  root.querySelectorAll("[data-slot='card'][data-variant='panel']");

describe("RequestDetailSkeleton", () => {
  it("sem layout é a pele da página: ocupado, com os cinco cartões panel e nenhum espaço de selos do preview", () => {
    const { container } = render(<RequestDetailSkeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(blocks(container).length).toBeGreaterThanOrEqual(5);
    expect(panels(container)).toHaveLength(5);
    expect(
      container.querySelector("[data-slot='request-sheet-status']"),
    ).toBeNull();
  });

  it("página: o link, o selo, o h1 de duas linhas e a descrição vêm antes da grade", () => {
    const { container } = render(<RequestDetailSkeleton layout="page" />);

    const firstCard = panels(container)[0];
    expect(firstCard).toBeDefined();
    const header = container.querySelector("header");
    expect(header).not.toBeNull();
    expect(
      header?.compareDocumentPosition(firstCard as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // link (1) + selo e parada (2) + h1 em duas linhas (2) + descrição em duas linhas (2).
    expect(blocks(header as HTMLElement)).toHaveLength(7);
  });

  it("página: o h1 em esqueleto tem os três tamanhos (36 no celular, 48 e 60 por área útil)", () => {
    const { container } = render(<RequestDetailSkeleton layout="page" />);

    const lines = [
      ...container.querySelectorAll<HTMLElement>("header [data-slot='skeleton']"),
    ].filter((block) => block.className.includes("@min-[900px]/main:h-[60px]"));
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line).toHaveClass("h-9", "md:h-12");
    }
  });

  it("página: nada legível (só blocos), para o leitor de tela não anunciar texto falso", () => {
    const { container } = render(<RequestDetailSkeleton layout="page" />);

    expect(container.textContent).toBe("");
  });

  it("preview: ocupado, com a barra de selos e os blocos do corpo, sem cartão e nunca em duas colunas", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
    expect(panels(container)).toHaveLength(0);
    expect(container.querySelector("header")).toBeNull();
    expect(container.querySelector("[class*='grid-cols']")).toBeNull();
    expect(container.querySelector("[class*='/main:']")).toBeNull();
    expect(blocks(container).length).toBeGreaterThanOrEqual(8);
  });

  it("preview: os selos em esqueleto ficam no espaço próprio, o primeiro filho do corpo", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    const status = container.querySelector(
      "[data-slot='request-sheet-status']",
    );
    expect(status).not.toBeNull();
    expect(container.firstElementChild?.firstElementChild).toBe(status);
    expect(blocks(status as HTMLElement)).toHaveLength(2);
  });

  it("preview: nada legível (só blocos)", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    expect(container.textContent).toBe("");
  });
});
```

Em `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx`, ajuste os imports (`Children` entra no `react`, o esqueleto entra) e acrescente o caso. Imports no topo:

```tsx
import { render, screen } from "@testing-library/react";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { describe, expect, it, vi } from "vitest";

import { RequestDetailSkeleton } from "@/components/solicitacoes/RequestDetailSkeleton";
import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import InterceptedRequestPage from "./page";
```

E, dentro do `describe`, depois do caso que já existe:

```tsx
  it("o esqueleto do fallback é o do preview (uma coluna, com a barra de selos), não o da página", () => {
    const fallback = loadingFallback() as ReactElement<{
      children: ReactNode;
    }>;
    const skeleton = Children.toArray(fallback.props.children).find(
      (child): child is ReactElement<{ layout?: string }> =>
        isValidElement(child) && child.type === RequestDetailSkeleton,
    );

    expect(skeleton).toBeDefined();
    expect(skeleton?.props.layout).toBe("sheet");
  });
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run src/components/solicitacoes/RequestDetailSkeleton.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx"`
Expected: FAIL: `expected NodeList(0) to have a length of 5` (a página de hoje não tem cartões), `expect(received).toBeNull()`/`not.toBeNull()` no `request-sheet-status`, e `expected undefined to be 'sheet'` no fallback.

- [ ] **Step 3: Implementar o esqueleto**

Substitua todo o `src/components/solicitacoes/RequestDetailSkeleton.tsx`. A página reusa o `RequestDetailBody` (a mesma grade, o mesmo `order` e os mesmos cartões `panel` do detalhe pronto: a troca do esqueleto pelo conteúdo não mexe nenhuma caixa). O preview é uma coluna só. Sem texto (só `Skeleton`), `aria-busy`, server-safe.

```tsx
import { Skeleton } from "@/components/ui/skeleton";

import { RequestDetailBody } from "./RequestDetailBody";

// `h1` de 60 com a área útil ≥ 900, 48 abaixo e 36 abaixo de 860 de viewport (SF-E3): classes inteiras.
const H1_LINE_LONG = "h-9 w-4/5 md:h-12 @min-[900px]/main:h-[60px]";
const H1_LINE_SHORT = "h-9 w-1/2 md:h-12 @min-[900px]/main:h-[60px]";

function ActionsSkeleton() {
  return (
    <>
      <Skeleton className="h-[29px] w-36" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-[52px] w-full rounded-full" />
        <Skeleton className="h-[52px] w-full rounded-full" />
      </div>
    </>
  );
}

function DataSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {["h-3.5 w-16", "h-3.5 w-24", "h-3.5 w-20", "h-3.5 w-28"].map((label) => (
        <div key={label} className="flex flex-col gap-1.5">
          <Skeleton className={label} />
          <Skeleton className="h-[21px] w-40 max-w-full" />
        </div>
      ))}
    </div>
  );
}

function ItemsSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-28" />
      <Skeleton className="h-[175px] w-full rounded-[22px]" />
    </>
  );
}

function TimelineSkeleton() {
  return (
    <>
      <Skeleton className="h-[29px] w-40" />
      <div className="flex flex-col gap-5">
        {["h-5 w-3/4", "h-5 w-2/3"].map((phrase) => (
          <div key={phrase} className="flex gap-3.5">
            <Skeleton className="size-[30px] shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-1">
              <Skeleton className={phrase} />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function CommentsSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-48" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-[89px] w-full rounded-3xl" />
        <Skeleton className="h-[89px] w-full rounded-3xl" />
      </div>
      <Skeleton className="h-[208px] w-full rounded-3xl" />
    </>
  );
}

function PageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col">
      <header className="flex flex-col gap-[18px] pt-5 pb-9 max-md:pt-2 max-md:pb-6">
        <Skeleton className="h-11 w-[213px] max-w-full rounded-full" />
        <div className="flex max-w-[880px] flex-col gap-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Skeleton className="h-[30px] w-[150px] rounded-full" />
            <Skeleton className="h-[17px] w-[148px]" />
          </div>
          <div className="flex flex-col gap-1">
            <Skeleton className={H1_LINE_LONG} />
            <Skeleton className={H1_LINE_SHORT} />
          </div>
          <div className="flex flex-col gap-2">
            <Skeleton className="h-[18px] w-full" />
            <Skeleton className="h-[18px] w-2/3" />
          </div>
        </div>
      </header>
      <RequestDetailBody
        actions={<ActionsSkeleton />}
        data={<DataSkeleton />}
        items={<ItemsSkeleton />}
        timeline={<TimelineSkeleton />}
        comments={<CommentsSkeleton />}
      />
    </div>
  );
}

function SheetSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-7">
      {/* O espaço dos selos da barra (o `RequestDetail variant="sheet"` preenche o mesmo): ao lado do "Fechar" real. */}
      <div
        data-slot="request-sheet-status"
        className="flex items-center gap-1.5"
      >
        <Skeleton className="h-7 w-[150px] rounded-full" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-10 w-[220px] max-w-full rounded-full" />
      </div>
      <Skeleton className="h-[132px] w-full rounded-3xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-[132px] w-full rounded-[22px]" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
      <div className="flex flex-col gap-3.5">
        <Skeleton className="h-6 w-36" />
        {["h-5 w-3/4", "h-5 w-2/3"].map((phrase) => (
          <div key={phrase} className="flex gap-3.5">
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className={phrase} />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-[84px] w-full rounded-[22px]" />
        <Skeleton className="h-[170px] w-full rounded-3xl" />
      </div>
    </div>
  );
}

// Esqueleto com o formato do detalhe, por pele (SF-E23): `page` é o cabeçalho e a grade da página (o
// `RequestDetailBody`: dois cartões à esquerda e três à direita, raio 30); `sheet` é a coluna única do
// preview. Só blocos (sem texto), `aria-busy`; o `@detalhe` passa `layout="sheet"`.
export function RequestDetailSkeleton({
  layout = "page",
}: {
  layout?: "page" | "sheet";
}) {
  return layout === "sheet" ? <SheetSkeleton /> : <PageSkeleton />;
}
```

O arquivo não monta nenhuma classe de Tailwind por interpolação: cada largura, altura e corte está escrita por inteiro (o Tailwind só gera o que lê no texto).

- [ ] **Step 4: O fallback do `@detalhe` passa o preview**

Em `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx`, troque

```tsx
            <RequestDetailSkeleton />
```

por

```tsx
            <RequestDetailSkeleton layout="sheet" />
```

A página `src/app/(app)/solicitacoes/[id]/page.tsx` não muda (o padrão é `"page"`).

- [ ] **Step 5: Rodar e ver passar**

Run: `bunx vitest run src/components/solicitacoes/RequestDetailSkeleton.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx"`
Expected: PASS. Confira os outros que importam o esqueleto: `grep -rln "RequestDetailSkeleton" src test e2e` lista só o componente, o teste, as duas `page.tsx` e o `page.test.tsx` do `@detalhe`.

- [ ] **Step 6: `ui-registry.md` no mesmo commit**

Com a ferramenta Edit em `.context/ui-registry.md`, na entrada `### RequestDetailSkeleton`: troque
`- **Propósito:** esqueleto do detalhe (`aria-busy`) enquanto a página completa ou o Sheet leem o banco.
- **Usa:** `Skeleton`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12).`
por
`- **Propósito:** esqueleto do detalhe (`aria-busy`) enquanto a página completa ou o Sheet leem o banco.
- **Como funciona:** server-safe, só blocos (sem texto); prop `layout` (`"page"` por padrão, ou `"sheet"`). `page`: o link de 44, o selo de 30, o `h1` em duas linhas (36, 48 e 60 como o real: `@min-[900px]/main`) e a descrição, e a grade do `RequestDetailBody` com dois cartões `panel` à esquerda (Itens e Comentários) e três à direita (Mudar status, Dados e Linha do tempo). `sheet`: uma coluna só (nunca duas), com o espaço dos selos da barra (`data-slot="request-sheet-status"`, o primeiro filho, ao lado do "Fechar" real do `RequestSheet`) e os blocos do corpo; o fallback do `@detalhe` passa `layout="sheet"`.
- **Usa:** `Skeleton`, `RequestDetailBody`.
- **Histórico:** 2026-11-24 — criado na Fase 4 (Tarefa 12). 2026-12-02 — Solicitação completa refeita (Task 16): prop `layout` com as duas peles (SF-E23).`
Depois: `bunx vitest run test/uiRegistryDoc.test.ts` (Expected: PASS).

- [ ] **Step 7: Tipos e lint**

Run: `bun run check-types && bun run lint`
Expected: sem erros. Se o Biome reclamar da quebra de linha nas constantes, rode `bunx biome format --write src/components/solicitacoes/RequestDetailSkeleton.tsx src/components/solicitacoes/RequestDetailSkeleton.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx"`.

- [ ] **Step 8: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-16.txt`:

```
feat(solicitacoes): esqueleto do detalhe nas duas peles

RequestDetailSkeleton ganha layout ("page" por padrão, ou "sheet"). A
página monta o cabeçalho em esqueleto (link, selo, h1 de duas linhas,
descrição) sobre o RequestDetailBody, com dois cartões à esquerda e três à
direita; o preview é uma coluna só, com o espaço dos selos da barra. O
fallback do @detalhe passa layout="sheet".

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestDetailSkeleton.tsx src/components/solicitacoes/RequestDetailSkeleton.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx" "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx" .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-16.txt`

---

### C2: E2E completo com build, na metade do plano (controlador)

**Depende de:** Task 16

- [ ] Igual ao C1. Atenção à página `/solicitacoes/[id]` nova (os textos que os E2E procuram num nó só: `12 rolo`, `Motivo: …`,
      `/Ana Teste cancelou/`, `Solicitação para {destino}`), ao `e2e/hydration.spec.ts` (nenhum erro #418 e nada de ids `_r_` onde
      deveria haver `_R_`) e ao `e2e/touch-targets.spec.ts` (a página a 390).

---

### Task 17: Preview — `RequestSheet` (painel, bottom sheet, alça, "Fechar" fixo, lugar dos selos), `RequestDetail variant="sheet"` e topo ao trocar de id

**Spec:** §6.4, SF-E16, SF-E17, SF-E24 (a parte que cabe ao painel), SF-E23 (o lugar dos selos do esqueleto) · **Redator:** R9 · **Depende de:** T3, T4, T9, T11, T13, T14, T15, T16

**Files:**
- Modify: `src/components/solicitacoes/RequestSheet.tsx` (a casca nova: painel à direita no desktop, bottom sheet no celular, alça, barra com o lugar dos selos e o "Fechar" accent, corpo rolável com `key` por id; exporta `RequestSheetStatus` e `RequestSheetStatusSkeleton`)
- Create: `src/components/solicitacoes/RequestSheetDetail.tsx` (servidor; o corpo do preview: selos na barra, cabeçalho, Dados, Itens, Mudar status, Linha do tempo, Comentários)
- Modify: `src/components/solicitacoes/RequestDetail.tsx` (o ramo `sheet` devolve o `RequestSheetDetail`; o ramo da página não muda)
- Modify: `src/components/solicitacoes/RequestDetailSkeleton.tsx` (o ramo `layout="sheet"` desenha os selos na barra pelo `RequestSheetStatusSkeleton`)
- Modify: `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx` (o fallback passa `layout="sheet"`)
- Modify: `.context/ui-registry.md` (`RequestSheet`, `RequestDetail`, `RequestDetailSkeleton` e a entrada nova `RequestSheetDetail`)
- Test: `src/components/solicitacoes/RequestSheet.test.tsx` (reescrito), `src/components/solicitacoes/RequestDetail.sheet.test.tsx` (novo), `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx` (mock e caso novo), `src/components/solicitacoes/RequestDetailSkeleton.test.tsx` (o caso dos selos do preview muda: eles vão para a barra)

**Interfaces:**
- Consumes: `Button variant="accent" size="pill-sm"` (T4); `RequestStatusBadge`/`StaleBadge size="xl"` (T9); `RequestData({ detail, showSector, layout })` e `RequestItems({ items, layout })` (T11, cada um já com o próprio título: `h3` no `layout="sheet"`); `RequestStatusActions` com `layout: "page" | "sheet"` (T13); `RequestTimeline` com `layout` (T14); `RequestComments` com `layout` (no lugar do `headingLevel`) (T15); `RequestDetailSkeleton layout?: "page" | "sheet"` (T16); `requestHref(id, { comments?, anchor? })` (T8); `useIsMobile()` de `@/hooks/use-mobile` (já existe); `sheetMotion` e `overlayMotion` (já existem em `lib/motion.ts`); tokens `shadow-preview` e `bg-scrim` (T3 e globals).
- Produces:
  - `RequestSheet({ children })` (mesma API de hoje) · `RequestSheetStatus({ children })` (client: leva o conteúdo para a barra do painel; fora do painel renderiza no lugar) · `RequestSheetStatusSkeleton()` (os dois blocos de selo do esqueleto, na barra).
  - Marcas no DOM: `data-slot="request-sheet-handle"` (só celular), `"request-sheet-bar"`, `"request-sheet-status"`, `"request-sheet-body"`.
  - `RequestSheetDetail({ detail: RequestDetailView; admin: boolean })` (servidor, em `RequestSheetDetail.tsx`), usado só pelo `RequestDetail variant="sheet"`.

**Decisões que esta tarefa fixa (a Task 18 e as 19 e 20 dependem delas):**
- Os selos e o "Fechar" ficam na barra fixa; o corpo é o único que rola. Como o `RequestDetail` é servidor e devolve os selos junto com o corpo, os selos vão à barra por um portal (`RequestSheetStatus`): o painel guarda o elemento do lugar dos selos (`ref` em estado) e o filho o preenche. Antes de a barra montar, o filho não desenha nada (sem salto); fora de um `RequestSheet` (testes, página) o filho desenha no lugar.
- A posição é de CSS (`data-[side=right]:` no desktop, `data-[side=bottom]:` no celular): o `useIsMobile()` só escolhe o `side`, que também decide a direção da entrada (`sheetMotion`). O painel só monta em navegação no cliente, então não há HTML do servidor para divergir (SF-E16).
- O "topo ao trocar de id" é um `key={id}` no corpo (o `id` vem de `useParams()`): trocar o id remonta o corpo (rolagem em 0 e o estado dos filhos zerado); o `router.refresh()` do mover mantém o mesmo `id` e portanto a rolagem e o rascunho (SF-E24).

- [ ] **Step 1: Reescrever o teste do `RequestSheet` (o que muda: largura/classes antigas saem, entram painel, celular, barra, portal, corpo por id e movimento)**

Substitua o arquivo inteiro `src/components/solicitacoes/RequestSheet.test.tsx` por:

```tsx
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SheetTitle } from "@/components/ui/sheet";
import {
  MotionTree,
  styleOnInsert,
  translateOf,
} from "../../../test/motion";
import {
  RequestSheet,
  RequestSheetStatus,
  RequestSheetStatusSkeleton,
} from "./RequestSheet";

const mocks = vi.hoisted(() => ({
  back: vi.fn(),
  params: { id: "a" } as { id?: string },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: mocks.back }),
  useParams: () => mocks.params,
}));

const MOBILE_QUERY = "(max-width: 859px)";
const REDUCE_QUERY = /prefers-reduced-motion(?!\s*:\s*no-preference)/;

// Troca o matchMedia: `mobile` vale a consulta do useIsMobile; `reduce`, a do movimento reduzido.
function stubMedia({
  mobile = false,
  reduce = false,
}: {
  mobile?: boolean;
  reduce?: boolean;
}): () => void {
  const original = window.matchMedia;
  window.matchMedia = (query: string): MediaQueryList => ({
    matches:
      (mobile && query === MOBILE_QUERY) ||
      (reduce && REDUCE_QUERY.test(query)),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
  return () => {
    window.matchMedia = original;
  };
}

function slot(name: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (!found) throw new Error(`${name} ausente`);
  return found;
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Contar {count}
    </button>
  );
}

function setup() {
  return render(
    <RequestSheet>
      <SheetTitle>Solicitação para Doca 3</SheetTitle>
      <p>Conteúdo do detalhe</p>
    </RequestSheet>,
  );
}

describe("RequestSheet", () => {
  let restoreMedia: () => void = () => {};

  beforeEach(() => {
    mocks.back.mockReset();
    mocks.params = { id: "a" };
  });

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("abre sempre (open constante) com o conteúdo dentro de um dialog", () => {
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Conteúdo do detalhe");
    expect(
      screen.getByRole("heading", { name: "Solicitação para Doca 3" }),
    ).toBeInTheDocument();
  });

  it("no desktop é um painel solto das bordas: 12 em cima, à direita e embaixo, até 540 de largura, raio 32, sombra do preview e anel", () => {
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-side", "right");
    expect(dialog).toHaveClass(
      "data-[side=right]:inset-y-3",
      "data-[side=right]:right-3",
      "data-[side=right]:h-auto",
      "data-[side=right]:w-[min(540px,calc(100%-24px))]",
      "data-[side=right]:sm:max-w-none",
      "rounded-[32px]",
      "bg-card",
      "shadow-preview",
      "ring-1",
      "ring-foreground/10",
    );
    // O w-3/4, o max-w-sm e a borda do Sheet de hoje saem (o cn troca os do mesmo lado).
    expect(dialog).not.toHaveClass("data-[side=right]:w-3/4");
    expect(dialog).not.toHaveClass("data-[side=right]:w-full");
    expect(dialog).not.toHaveClass("data-[side=right]:sm:max-w-sm");
    expect(dialog).not.toHaveClass("data-[side=right]:border-l");
    expect(dialog).not.toHaveClass("bg-popover");
    expect(
      document.querySelector('[data-slot="request-sheet-handle"]'),
    ).toHaveClass("md:hidden");
  });

  it("abaixo de 860 vira bottom sheet: preso embaixo, topo a 5%, raio 32 só em cima e a alça", () => {
    restoreMedia = stubMedia({ mobile: true });
    setup();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-side", "bottom");
    expect(dialog).toHaveClass(
      "data-[side=bottom]:top-[5%]",
      "data-[side=bottom]:rounded-b-none",
      "data-[side=bottom]:border-t-0",
      "rounded-[32px]",
    );
    const handle = slot("request-sheet-handle");
    expect(handle).toHaveAttribute("aria-hidden", "true");
    expect(handle.firstElementChild).toHaveClass("h-[5px]", "w-10");
  });

  it("o véu é o scrim e não borra o fundo", () => {
    setup();

    const overlay = slot("sheet-overlay");
    expect(overlay).toHaveClass(
      "bg-scrim",
      "supports-backdrop-filter:backdrop-blur-none",
    );
    expect(overlay).not.toHaveClass("bg-black/10");
  });

  it("o botão de fechar tem texto, é o único e tem a pele accent de 40 (44 no celular)", () => {
    setup();

    const close = screen.getByRole("button", { name: "Fechar" });
    expect(close).toHaveTextContent("Fechar");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(close).toHaveClass("bg-accent", "h-10", "px-4", "max-md:h-11");
  });

  it("a barra tem o lugar dos selos à esquerda e o Fechar à direita, fora do corpo que rola", () => {
    setup();

    const bar = slot("request-sheet-bar");
    const close = screen.getByRole("button", { name: "Fechar" });
    expect(bar).toContainElement(close);
    expect(bar).toContainElement(slot("request-sheet-status"));
    expect(
      slot("request-sheet-status").compareDocumentPosition(close) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    const body = slot("request-sheet-body");
    expect(body).not.toContainElement(close);
    expect(body).toHaveClass(
      "min-h-0",
      "flex-1",
      "overflow-y-auto",
      "gap-7",
      "px-5",
    );
    expect(body).toHaveTextContent("Conteúdo do detalhe");
  });

  it("o foco inicial é o Fechar e nunca cai no body", async () => {
    setup();

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus(),
    );
    expect(document.body).not.toHaveFocus();
  });

  it("RequestSheetStatus põe o conteúdo na barra, à esquerda do Fechar, e não no corpo", () => {
    render(
      <RequestSheet>
        <RequestSheetStatus>
          <span>Selo de teste</span>
        </RequestSheetStatus>
        <SheetTitle>Solicitação para Doca 3</SheetTitle>
      </RequestSheet>,
    );

    expect(
      within(slot("request-sheet-status")).getByText("Selo de teste"),
    ).toBeInTheDocument();
    expect(
      within(slot("request-sheet-body")).queryByText("Selo de teste"),
    ).toBeNull();
  });

  it("RequestSheetStatus fora do painel desenha no lugar (a página e os testes de peça)", () => {
    render(
      <RequestSheetStatus>
        <span>Selo solto</span>
      </RequestSheetStatus>,
    );

    expect(screen.getByText("Selo solto")).toBeInTheDocument();
  });

  it("RequestSheetStatusSkeleton desenha os dois blocos de selo na barra", () => {
    render(
      <RequestSheet>
        <RequestSheetStatusSkeleton />
        <SheetTitle>Carregando solicitação</SheetTitle>
      </RequestSheet>,
    );

    const blocks = within(slot("request-sheet-status")).getAllByText("", {
      selector: '[data-slot="skeleton"]',
    });
    expect(blocks).toHaveLength(2);
    for (const block of blocks) expect(block).toHaveClass("h-7", "rounded-full");
  });

  it("o corpo volta ao topo e o estado dos filhos zera quando o id muda; com o mesmo id (router.refresh) fica como está", async () => {
    const tree = () => (
      <RequestSheet>
        <SheetTitle>Solicitação para Doca 3</SheetTitle>
        <Counter />
      </RequestSheet>
    );
    const { rerender } = render(tree());
    const before = slot("request-sheet-body");
    before.scrollTop = 240;
    await userEvent.click(screen.getByRole("button", { name: "Contar 0" }));
    expect(
      screen.getByRole("button", { name: "Contar 1" }),
    ).toBeInTheDocument();

    rerender(tree());
    expect(slot("request-sheet-body")).toBe(before);
    expect(before.scrollTop).toBe(240);
    expect(
      screen.getByRole("button", { name: "Contar 1" }),
    ).toBeInTheDocument();

    mocks.params = { id: "b" };
    rerender(tree());

    const after = slot("request-sheet-body");
    expect(after).not.toBe(before);
    expect(after.scrollTop).toBe(0);
    expect(
      screen.getByRole("button", { name: "Contar 0" }),
    ).toBeInTheDocument();
  });

  it("Escape volta no histórico", async () => {
    setup();

    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("Fechar volta no histórico", async () => {
    setup();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("Escape duas vezes seguidas volta uma vez só", async () => {
    setup();

    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("Escape e depois Fechar volta uma vez só", async () => {
    setup();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("a Activity esconde e revela a mesma instância: a trava é liberada", async () => {
    const tree = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <RequestSheet>
          <SheetTitle>Solicitação para Doca 3</SheetTitle>
          <p>Conteúdo do detalhe</p>
        </RequestSheet>
      </Activity>
    );
    const { rerender } = render(tree("visible"));
    await userEvent.keyboard("{Escape}");
    expect(mocks.back).toHaveBeenCalledTimes(1);

    rerender(tree("hidden"));
    rerender(tree("visible"));
    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(2);
  });
});

describe("RequestSheet — entrada (Motion)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  function renderMotion() {
    return render(
      <MotionTree>
        <RequestSheet>
          <SheetTitle>Solicitação para Doca 3</SheetTitle>
        </RequestSheet>
      </MotionTree>,
    );
  }

  it("no desktop o painel chega da direita (40px) com fade e para no lugar", async () => {
    restoreMedia = stubMedia({});
    const first = styleOnInsert('[data-slot="sheet-content"]', [
      "transform",
      "opacity",
    ]);
    renderMotion();

    const start = await first;
    expect(translateOf(start.transform ?? "", "X")).toEqual({
      value: 40,
      unit: "px",
    });
    expect(start.opacity).toBe("0");
    await waitFor(() =>
      expect(slot("sheet-content").style.transform).toBe("none"),
    );
  });

  it("no celular o bottom sheet sobe de baixo (40px) com fade", async () => {
    restoreMedia = stubMedia({ mobile: true });
    const first = styleOnInsert('[data-slot="sheet-content"]', [
      "transform",
      "opacity",
    ]);
    renderMotion();

    const start = await first;
    expect(translateOf(start.transform ?? "", "Y")).toEqual({
      value: 40,
      unit: "px",
    });
    expect(start.opacity).toBe("0");
    await waitFor(() =>
      expect(slot("sheet-content").style.transform).toBe("none"),
    );
  });

  it("com movimento reduzido só o fade, nos dois lados", async () => {
    restoreMedia = stubMedia({ reduce: true });
    const first = styleOnInsert('[data-slot="sheet-content"]', [
      "transform",
      "opacity",
    ]);
    renderMotion();

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(slot("sheet-content").style.opacity).toBe("1"));
    expect(slot("sheet-content").style.transform).toBe("");
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestSheet.test.tsx` · Expected: FAIL com "RequestSheetStatus is not a function" / "does not provide an export named 'RequestSheetStatus'" (o arquivo ainda é o de hoje) e, nos que existem, falha de classe (`data-[side=right]:inset-y-3` ausente).

- [ ] **Step 3: Implementar o `RequestSheet`**

Substitua o arquivo inteiro `src/components/solicitacoes/RequestSheet.tsx` por:

```tsx
"use client";

import { useParams, useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

// O lugar dos selos na barra do painel. `undefined`: fora de um RequestSheet (o filho desenha no
// lugar, como na página e nos testes de peça). `null`: dentro, mas a barra ainda não montou (o filho
// não desenha: os selos nunca aparecem no corpo e depois saltam para a barra).
const StatusSlotContext = createContext<HTMLElement | null | undefined>(
  undefined,
);

// Os selos do preview moram na barra fixa, ao lado do "Fechar" (SF-E17), e quem os conhece é o
// detalhe (o status vem do servidor e muda com `router.refresh()`): o filho do painel os manda para
// cá, por um portal no lugar que a barra guarda.
export function RequestSheetStatus({ children }: { children: ReactNode }) {
  const target = useContext(StatusSlotContext);
  if (target === undefined) return <>{children}</>;
  return target ? createPortal(children, target) : null;
}

// Os dois selos do esqueleto do preview (SF-E23): o mesmo lugar do selo de verdade.
export function RequestSheetStatusSkeleton() {
  return (
    <RequestSheetStatus>
      <Skeleton className="h-7 w-28 rounded-full" />
      <Skeleton className="h-7 w-24 rounded-full" />
    </RequestSheetStatus>
  );
}

// A casca do preview (README #4 §8, SF-E16). Um SheetContent só; a posição é de CSS e vai pelo
// `side` que o `useIsMobile()` escolhe: no desktop o painel solta das bordas (12 em cima, à direita
// e embaixo, até 540, raio 32, sombra `--shadow-preview` e o anel de hoje); no celular é o bottom
// sheet (preso embaixo, topo a 5%, raio 32 só em cima, a alça). O `cn` troca as classes do mesmo
// `data-[side=...]` do Sheet (`inset-y-0`, `w-3/4`, `border-l`, `sm:max-w-sm`).
const PANEL_CLASS = cn(
  "gap-0 overflow-hidden rounded-[32px] border-0 bg-card text-card-foreground shadow-preview ring-1 ring-foreground/10",
  "data-[side=right]:inset-y-3 data-[side=right]:right-3 data-[side=right]:h-auto data-[side=right]:w-[min(540px,calc(100%-24px))] data-[side=right]:border-l-0 data-[side=right]:sm:max-w-none",
  "data-[side=bottom]:top-[5%] data-[side=bottom]:rounded-b-none data-[side=bottom]:border-t-0",
);

// Detalhe rápido da solicitação: o Sheet da rota interceptada. `open` é constante (o slot só existe
// enquanto a URL é a do detalhe): estado local não reabriria sob a Activity. Fechar = voltar no
// histórico, uma vez só: a trava impede dois router.back() (Escape + Fechar, ou fundo + Escape)
// antes de a navegação terminar, que tirariam a pessoa da tela de baixo.
export function RequestSheet({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { id } = useParams<{ id?: string }>();
  const isMobile = useIsMobile();
  const closing = useRef(false);
  const [statusSlot, setStatusSlot] = useState<HTMLElement | null>(null);

  // Roda de novo quando a Activity revela o slot outra vez.
  useEffect(() => {
    closing.current = false;
  }, []);

  function handleOpenChange(open: boolean) {
    if (open || closing.current) return;
    closing.current = true;
    router.back();
  }

  return (
    <Sheet open onOpenChange={handleOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        showCloseButton={false}
        overlayClassName="bg-scrim supports-backdrop-filter:backdrop-blur-none"
        className={PANEL_CLASS}
      >
        <StatusSlotContext.Provider value={statusSlot}>
          <div
            data-slot="request-sheet-handle"
            aria-hidden="true"
            className="flex justify-center pt-2.5 md:hidden"
          >
            <span className="h-[5px] w-10 rounded-[9px] bg-muted-foreground/45" />
          </div>
          <div
            data-slot="request-sheet-bar"
            className="flex items-center justify-between gap-2.5 px-5 pt-3.5 pb-3"
          >
            <div
              ref={setStatusSlot}
              data-slot="request-sheet-status"
              className="flex min-w-0 flex-wrap items-center gap-1.5"
            />
            <SheetClose
              render={
                <Button
                  type="button"
                  variant="accent"
                  size="pill-sm"
                  className="h-10 px-4 max-md:h-11"
                />
              }
            >
              Fechar
            </SheetClose>
          </div>
          {/* `key` por id: abrir outra solicitação volta o corpo ao topo; o mesmo id (o
              router.refresh depois de mover) mantém a rolagem e o rascunho (SF-E24). */}
          <div
            key={id ?? ""}
            data-slot="request-sheet-body"
            className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto px-5 pt-1 pb-7"
          >
            {children}
          </div>
        </StatusSlotContext.Provider>
      </SheetContent>
    </Sheet>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestSheet.test.tsx src/components/ui/sheet.test.tsx` · Expected: PASS (o `sheet.test.tsx` prova que o primitivo não mudou). Se o teste do foco inicial falhar só no jsdom (o Base UI não achou o primeiro focável), troque `waitFor(... toHaveFocus())` por `expect(screen.getByRole("button", { name: "Fechar" })).toHaveAttribute("data-slot", "button")` e deixe a prova do foco para o E2E da Task 20 (o foco do "Fechar"); registre no relatório.

- [ ] **Step 5: Escrever o teste do `RequestDetail variant="sheet"` (arquivo novo, mesmo harness do `RequestDetail.test.tsx`)**

Crie `src/components/solicitacoes/RequestDetail.sheet.test.tsx`:

```tsx
import type { PGlite } from "@electric-sql/pglite";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { authzOf } from "../../../test/authz";
import { spDate } from "../../../test/clock";
import { resetDb } from "../../../test/db";
import {
  insertDestination,
  insertRequest,
  insertRequestComment,
  insertSector,
  insertUser,
} from "../../../test/fixtures";
import { RequestDetail } from "./RequestDetail";
import { RequestSheet } from "./RequestSheet";

const mocks = vi.hoisted(
  (): {
    requireUser: ReturnType<typeof vi.fn>;
    client: PGlite | undefined;
  } => ({ requireUser: vi.fn(), client: undefined }),
);

vi.mock("@/lib/auth/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/db", async () => {
  const { createTestDb } = await import("../../../test/db");
  const { client, db } = await createTestDb();
  mocks.client = client;
  return { db };
});
vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  moveRequestAction: vi.fn(),
  cancelRequestAction: vi.fn(),
  addCommentAction: vi.fn(),
  deleteCommentAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), back: vi.fn() }),
  useParams: () => ({ id: "preview" }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

// 23/11/2026 14:30 em São Paulo. Só o Date é falso: o PGlite continua real.
const NOW = spDate("2026-11-23", "14:30");
const DAY = 86_400_000;

async function seed() {
  const sector = await insertSector(db, "Setor Teste");
  const other = await insertSector(db, "Setor Outro");
  const ana = await insertUser(db, {
    role: "operator",
    sectorId: sector.id,
    name: "Ana Teste",
  });
  const cris = await insertUser(db, {
    role: "operator",
    sectorId: other.id,
    name: "Carla Teste",
  });
  const doca = await insertDestination(db, { name: "Doca 3" });
  return { sector, other, ana, cris, doca };
}

function as(role: "operator" | "admin", sectorId: string, userId: string) {
  mocks.requireUser.mockResolvedValue(
    role === "admin"
      ? authzOf({ role: "admin", userId, name: "Ana Teste" })
      : authzOf({ role: "operator", sectorId, userId, name: "Ana Teste" }),
  );
}

// O detalhe dentro do painel de verdade: é ele que tem a barra (o lugar dos selos) e o corpo.
async function preview(id: string, commentsLimit = 50) {
  render(
    <RequestSheet>
      {await RequestDetail({ id, variant: "sheet", commentsLimit })}
    </RequestSheet>,
  );
}

function slot(name: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (!found) throw new Error(`${name} ausente`);
  return found;
}

describe("RequestDetail variant=sheet (o preview)", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    if (mocks.client) await resetDb(mocks.client);
    mocks.requireUser.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("o selo do status mora na barra, antes do Fechar, e não no corpo; é o xl de 28 com o padding do preview", async () => {
    const { sector, ana, doca } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationId: doca.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const bar = slot("request-sheet-status");
    const selo = within(bar).getByText("Solicitada");
    expect(selo).toHaveClass("h-7", "pl-[9px]", "pr-3");
    expect(within(slot("request-sheet-body")).queryByText("Solicitada")).toBeNull();
    expect(
      bar.compareDocumentPosition(screen.getByRole("button", { name: "Fechar" })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  });

  it("parada: o selo de parada também vai para a barra, com o mesmo formato", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      createdAt: new Date(NOW.getTime() - 5 * DAY),
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const stale = within(slot("request-sheet-status")).getByText(
      "Parada há 5 dias",
    );
    expect(stale).toHaveClass("h-7", "pl-[9px]", "pr-3");
    expect(
      within(slot("request-sheet-body")).queryByText("Parada há 5 dias"),
    ).toBeNull();
  });

  it("o título é o do preview (Satoshi 900, 30, -0.03em) e o texto longo não estoura: 500 sem espaço na descrição e 80 no destino 'Outro'", async () => {
    const { sector, ana } = await seed();
    const longDestination = "H".repeat(80);
    const longDescription = "x".repeat(500);
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      destinationOther: longDestination,
      description: longDescription,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const title = screen.getByRole("heading", {
      name: `Solicitação para ${longDestination}`,
    });
    expect(title).toHaveClass(
      "text-[30px]",
      "font-black",
      "leading-[1.05]",
      "tracking-[-0.03em]",
      "break-words",
    );
    const description = screen.getByText(longDescription);
    expect(description).toHaveClass(
      "text-[16px]",
      "leading-[1.5]",
      "whitespace-pre-wrap",
      "break-words",
    );
  });

  it("a descrição respeita a quebra de linha da pessoa", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
      description: "Rolos para a doca\nurgente",
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const description = screen.getByText(/Rolos para a doca/);
    expect(description).toHaveClass("whitespace-pre-wrap");
    expect(description.textContent).toBe("Rolos para a doca\nurgente");
  });

  it("'Abrir página completa' é um <a> accent de 40 (44 abaixo de 860) para a página", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const open = screen.getByRole("link", { name: "Abrir página completa" });
    expect(open).toHaveAttribute("href", `/solicitacoes/${created.id}`);
    expect(open.tagName).toBe("A");
    expect(open).toHaveClass("bg-accent", "h-10", "max-md:h-11", "rounded-full");
    expect(
      screen.queryByRole("link", { name: "Ver todas as solicitações" }),
    ).toBeNull();
  });

  it("as seções vêm na ordem do preview: Itens, Mudar status, Linha do tempo, Comentários, todas h3", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const names = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    const wanted = ["Itens", "Mudar status", "Linha do tempo", "Comentários"];
    const positions = wanted.map((name) => names.indexOf(name));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("o admin vê a linha Setor; o operador não", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });

    as("admin", sector.id, "admin-1");
    await preview(created.id);
    expect(
      within(slot("request-sheet-body")).getByText("Setor Teste"),
    ).toBeInTheDocument();
  });

  it("o operador não vê a linha Setor", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    expect(
      within(slot("request-sheet-body")).queryByText("Setor Teste"),
    ).toBeNull();
  });

  it("com mais comentários que a janela, 'Ver comentários anteriores' sai do painel para a página, na âncora dos comentários", async () => {
    const { sector, ana } = await seed();
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    for (let index = 0; index < 51; index += 1) {
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: ana.id,
        body: `Comentário ${String(index).padStart(2, "0")}`,
        createdAt: new Date(NOW.getTime() - (60 - index) * 60_000),
      });
    }
    as("operator", sector.id, ana.id);

    await preview(created.id);

    const earlier = screen.getByRole("link", {
      name: "Ver comentários anteriores",
    });
    expect(earlier.tagName).toBe("A");
    expect(earlier).toHaveAttribute(
      "href",
      `/solicitacoes/${created.id}?comentarios=100#comentarios`,
    );
    expect(screen.queryByText("Comentário 00")).toBeNull();
    expect(screen.getByText("Comentário 01")).toBeInTheDocument();
  });

  it("setor inativo: o aviso fica, sem Mudar status, sem compositor e sem Apagar", async () => {
    const sector = await insertSector(db, "Setor Parado", { active: false });
    const ana = await insertUser(db, {
      role: "operator",
      sectorId: sector.id,
      name: "Ana Teste",
    });
    const created = await insertRequest(db, {
      sectorId: sector.id,
      createdBy: ana.id,
    });
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: ana.id,
      body: "meu comentário",
    });
    as("operator", sector.id, ana.id);

    await preview(created.id);

    expect(screen.getByText("Setor inativo: só leitura.")).toBeInTheDocument();
    expect(screen.queryByText("Mudar status")).toBeNull();
    expect(screen.queryByLabelText("Novo comentário")).toBeNull();
    expect(screen.queryByRole("button", { name: /Apagar/ })).toBeNull();
    expect(screen.getByText("meu comentário")).toBeInTheDocument();
  });

  it("solicitação de outro setor: o estado 'não encontrada' fica dentro do painel, com a barra e o Fechar, e a barra sem selos", async () => {
    const { sector, other, ana, cris } = await seed();
    const foreign = await insertRequest(db, {
      sectorId: other.id,
      createdBy: cris.id,
    });
    as("operator", sector.id, ana.id);

    await preview(foreign.id);

    const dialog = screen.getByRole("dialog", {
      name: "Solicitação não encontrada.",
    });
    expect(
      within(dialog).getByText("Ela não existe ou é de outro setor."),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();
    expect(slot("request-sheet-status").childElementCount).toBe(0);
    expect(screen.queryByText("Mudar status")).toBeNull();
  });
});
```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run src/components/solicitacoes/RequestDetail.sheet.test.tsx` · Expected: FAIL (o selo ainda está no corpo: `Unable to find an element with the text: Solicitada` dentro da barra; o título sem `text-[30px]`; o link anterior sem `#comentarios`).

- [ ] **Step 7: Criar o `RequestSheetDetail`**

Crie `src/components/solicitacoes/RequestSheetDetail.tsx`:

```tsx
import { SquareArrowOutUpRight } from "lucide-react";

import { ReadOnlySectorNotice } from "@/components/passagens/ReadOnlySectorNotice";
import { buttonVariants } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import {
  COMMENTS_MAX_LIMIT,
  COMMENTS_PAGE_SIZE,
} from "@/features/requests/limits";
import type { RequestDetailView } from "@/features/requests/types";
import { requestHref } from "@/features/requests/urls";
import { cn } from "@/lib/utils";

import { RequestComments } from "./RequestComments";
import { RequestData } from "./RequestData";
import { RequestItems } from "./RequestItems";
import { RequestSheetStatus } from "./RequestSheet";
import { RequestStatusActions } from "./RequestStatusActions";
import { RequestStatusBadge } from "./RequestStatusBadge";
import { RequestTimeline } from "./RequestTimeline";
import { StaleBadge } from "./StaleBadge";

// `h3` do preview (README #4 §8): Satoshi 700 19, -0.01em. `leading-[normal]` depois do `text-*`.
const SECTION_TITLE =
  "font-heading text-[19px] leading-[normal] font-bold tracking-[-0.01em]";

// O corpo do preview (RequestDetail variant="sheet"). Devolve um fragmento: os filhos entram direto
// no corpo do RequestSheet, que dá o gap de 28 entre as seções. Os selos vão à barra fixa pelo
// `RequestSheetStatus`. Cada filho recebe a pele por `layout="sheet"` (SF-E1), nunca por CSS de
// contêiner.
export function RequestSheetDetail({
  detail,
  admin,
}: {
  detail: RequestDetailView;
  admin: boolean;
}) {
  const { capabilities } = detail;
  const title = `Solicitação para ${detail.destinationName}`;
  // Sempre um <a>: a página completa abre por navegação de documento (a interceptação não pega de novo).
  const earlierHref =
    detail.comments.hasEarlier && detail.comments.limit < COMMENTS_MAX_LIMIT
      ? requestHref(detail.id, {
          comments: detail.comments.limit + COMMENTS_PAGE_SIZE,
          anchor: "comentarios",
        })
      : null;

  return (
    <>
      <RequestSheetStatus>
        <RequestStatusBadge
          status={detail.status}
          size="xl"
          className="pl-[9px] pr-3"
        />
        {detail.stale && (
          <StaleBadge
            days={detail.daysInStatus}
            size="xl"
            className="pl-[9px] pr-3"
          />
        )}
      </RequestSheetStatus>

      <header className="flex flex-col gap-3">
        <SheetTitle className="text-[30px] leading-[1.05] font-black tracking-[-0.03em] text-pretty break-words">
          {title}
        </SheetTitle>
        <p className="text-[16px] leading-[1.5] whitespace-pre-wrap text-pretty break-words">
          {detail.description}
        </p>
        <a
          href={requestHref(detail.id)}
          className={cn(
            buttonVariants({ variant: "accent", size: "pill-sm" }),
            "h-10 w-fit gap-2 px-4 max-md:h-11",
          )}
        >
          <SquareArrowOutUpRight aria-hidden="true" className="size-[15px]" />
          Abrir página completa
        </a>
      </header>

      {!detail.sectorActive && <ReadOnlySectorNotice />}

      <RequestData detail={detail} showSector={admin} layout="sheet" />

      <RequestItems items={detail.items} layout="sheet" />

      {capabilities.canMove && (
        <section className="flex flex-col gap-3">
          <h3 className={SECTION_TITLE}>Mudar status</h3>
          <RequestStatusActions
            requestId={detail.id}
            status={detail.status}
            description={detail.description}
            canCancel={capabilities.canCancel}
            layout="sheet"
          />
        </section>
      )}

      <section className="flex flex-col gap-3.5">
        <h3 className={SECTION_TITLE}>Linha do tempo</h3>
        <RequestTimeline entries={detail.timeline} layout="sheet" />
      </section>

      <RequestComments
        requestId={detail.id}
        comments={detail.comments}
        canComment={capabilities.canComment}
        earlierHref={earlierHref}
        layout="sheet"
      />
    </>
  );
}
```

- [ ] **Step 8: Ligar o `RequestDetail` ao `RequestSheetDetail` (o ramo da página não muda)**

Em `src/components/solicitacoes/RequestDetail.tsx`:

1. Acrescente o import (junto dos de `./`):

```tsx
import { RequestSheetDetail } from "./RequestSheetDetail";
```

2. Logo depois da linha `const { detail } = result;`, antes de qualquer outro uso de `detail`, insira o retorno antecipado:

```tsx
  const { detail } = result;

  // O preview tem o próprio corpo (barra, cabeçalho de 30, blocos de 44): não divide ramos com a página.
  if (variant === "sheet") {
    return <RequestSheetDetail detail={detail} admin={isAdmin(actor)} />;
  }
```

3. Limpe o que o retorno antecipado deixa morto. Depois das Tasks 11, 13, 14 e 15 o arquivo tem **dois** retornos depois do `const { detail } = result;`: o `if (variant === "page") { return (...) }` (o `RequestPageHeader` e o `RequestDetailBody`) e, logo depois dele, o `return (<div className="flex flex-col gap-6"> ... </div>)` do preview (com o `<header>` do `SheetTitle`, o `ReadOnlySectorNotice`, a linha provisória de selos da Task 11, `RequestData`/`RequestItems` `layout="sheet"`, Mudar status, Linha do tempo e `RequestComments layout="sheet"`). Com o retorno antecipado, o segundo é código morto e o `if (variant === "page")` é sempre verdadeiro. Faça três coisas:
   - apague o segundo retorno inteiro (da linha `  return (` seguida de `    <div className="flex flex-col gap-6">` até o `  );` que o fecha, antes da `}` da função);
   - desembrulhe o `if (variant === "page") {` (deixe só o `return (<div className="flex flex-col"> ... </div>)` dele) e, nos dois filhos, troque o `layout={variant}` (Tasks 13 e 14) por `layout="page"` (o `RequestComments` já está com `layout="page"` desde a Task 15);
   - remova os imports que o Biome acusar como sem uso: `SquareArrowOutUpRight`, `buttonVariants`, `cn`, `ReadOnlySectorNotice`, `RequestStatusBadge` e `StaleBadge` (só serviam ao preview; a página usa o `RequestPageHeader`). `SheetTitle` e `SheetDescription` ficam (o ramo "não encontrada" do preview os usa), assim como `requestHref`, `COMMENTS_MAX_LIMIT` e `COMMENTS_PAGE_SIZE` (o `earlierHref` da página).
   Não mexa no ramo `notFound` do sheet.

   Run: `grep -n 'variant' src/components/solicitacoes/RequestDetail.tsx` · Expected: só a assinatura (`variant: "page" | "sheet"`), a desestruturação, o `if (variant === "page") notFound();` e o retorno antecipado que você acabou de inserir.

- [ ] **Step 9: Rodar e ver passar** — Run: `bunx vitest run src/components/solicitacoes/RequestDetail.sheet.test.tsx src/components/solicitacoes/RequestDetail.test.tsx src/components/solicitacoes/RequestSheet.test.tsx` · Expected: PASS (o `RequestDetail.test.tsx` não muda: os casos "Sheet: título…", "seções no Sheet são h3" e "id malformado… o Sheet mostra o estado" valem para o corpo novo, porque o `RequestSheetStatus` desenha no lugar quando não há painel).

- [ ] **Step 10: Escrever o teste do fallback do slot (o esqueleto do preview dentro do painel)**

Substitua o arquivo inteiro `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx` por:

```tsx
import { render, screen, within } from "@testing-library/react";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import InterceptedRequestPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn() }),
  useParams: () => ({ id: "00000000-0000-4000-8000-000000000000" }),
}));
vi.mock("@/components/solicitacoes/RequestDetail", () => ({
  RequestDetail: () => null,
}));

// O conteúdo do Suspense é um componente assíncrono de servidor: o jsdom não o
// renderiza. O que o teste cobre é o fallback de carregamento, que é o que a
// pessoa vê (e o leitor de tela anuncia) enquanto o detalhe chega.
function loadingFallback(): ReactNode {
  const page = InterceptedRequestPage({ params: new Promise(() => {}) });
  const sheet = page as ReactElement<{ children: ReactElement }>;
  expect(sheet.type).toBe(RequestSheet);
  const suspense = sheet.props.children as ReactElement<{
    fallback: ReactNode;
  }>;
  expect(isValidElement(suspense)).toBe(true);
  return suspense.props.fallback;
}

describe("detalhe interceptado: fallback de carregamento", () => {
  it("o diálogo tem nome acessível enquanto o detalhe carrega", () => {
    render(<RequestSheet>{loadingFallback()}</RequestSheet>);

    expect(
      screen.getByRole("dialog", { name: "Carregando solicitação" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Carregando solicitação")).toHaveClass("sr-only");
  });

  it("o esqueleto é o do preview: ocupado, com os selos na barra ao lado do Fechar e blocos no corpo", () => {
    render(<RequestSheet>{loadingFallback()}</RequestSheet>);

    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();
    const bar = dialog.querySelector('[data-slot="request-sheet-status"]');
    expect(bar?.querySelectorAll('[data-slot="skeleton"]').length).toBe(2);
    const body = dialog.querySelector('[data-slot="request-sheet-body"]');
    expect(
      body?.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThanOrEqual(3);
  });
});
```

- [ ] **Step 11: Rodar e ver falhar** — Run: `bunx vitest run "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx"` · Expected: FAIL no segundo caso (`expected 0 to be 2`: o esqueleto ainda é o da página e não põe os selos na barra).

- [ ] **Step 12: Implementar o esqueleto e o fallback**

1. Em `src/components/solicitacoes/RequestDetailSkeleton.tsx` (da Task 16), no ramo `layout === "sheet"`: troque o bloco dos selos (a linha de dois `Skeleton` arredondados de altura 28 que vem antes do bloco do título) por `<RequestSheetStatusSkeleton />` e acrescente o import:

```tsx
import { RequestSheetStatusSkeleton } from "./RequestSheet";
```

Se o ramo da Task 16 não tiver o bloco dos selos, acrescente `<RequestSheetStatusSkeleton />` como primeiro filho dele. Os selos saem do corpo e vão para a barra; o resto do ramo (título, descrição, blocos) não muda e o ramo `page` nem é tocado. Fora de um `RequestSheet`, o `RequestSheetStatus` desenha no lugar, então os testes da Task 16 seguem verdes.

2. Em `src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx`, o fallback passa o `layout`:

```tsx
      <Suspense
        fallback={
          <>
            <SheetTitle className="sr-only">Carregando solicitação</SheetTitle>
            <RequestDetailSkeleton layout="sheet" />
          </>
        }
      >
```

(o resto do arquivo fica como está: `RequestSheet` > `Suspense` > `Content`).

3. Em `src/components/solicitacoes/RequestDetailSkeleton.test.tsx` (da Task 16), o caso "preview: os selos em esqueleto ficam no espaço próprio, o primeiro filho do corpo" deixa de valer: os selos saem do corpo e vão para a barra do painel (fora de um `RequestSheet` o `RequestSheetStatus` desenha os dois blocos no lugar, sem o `data-slot`). Troque o caso inteiro (`old_string` = o `it(` desse título até o `});` dele) por:

```tsx
  it("preview: os selos em esqueleto vão para a barra do painel (o RequestSheetStatus), não ficam no espaço do corpo", () => {
    const { container } = render(<RequestDetailSkeleton layout="sheet" />);

    expect(
      container.querySelector("[data-slot='request-sheet-status']"),
    ).toBeNull();
    // Fora de um RequestSheet os dois blocos de selo (altura 28) são desenhados no lugar, antes do título.
    const first = container.firstElementChild?.firstElementChild;
    const second = first?.nextElementSibling;
    expect(first).toHaveClass("h-7", "rounded-full");
    expect(second).toHaveClass("h-7", "rounded-full");
  });
```

- [ ] **Step 13: Rodar e ver passar** — Run: `bunx vitest run "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx" src/components/solicitacoes/RequestDetailSkeleton.test.tsx` · Expected: PASS.

- [ ] **Step 14: Registro de componentes (`ui-registry.md`, no mesmo commit)**

Use o `Edit` (a ferramenta; o Bash estraga acento) em `.context/ui-registry.md`:

1. Entrada `### RequestSheet`: troque a frase "Largura: …" do "Como funciona" por esta (um trecho único da entrada):

   - de: `Largura: \`data-[side=right]:w-full\` (tela inteira no celular) e \`data-[side=right]:sm:max-w-xl\` a partir de 640px (o \`cn\` descarta o \`sm:max-w-sm\` da base do Sheet; 384px apertava o detalhe no desktop).`
   - para: `Casca do preview (README #4 §8, SF-E16): um \`SheetContent\` só, com o \`side\` escolhido por \`useIsMobile()\` (a posição é de CSS por \`data-[side=...]\`). Desktop (\`right\`): painel solto, top/right/bottom de 12, \`w-[min(540px,calc(100%-24px))]\`, raio 32, \`bg-card\`, \`shadow-preview\` e \`ring-1 ring-foreground/10\`. Celular (\`bottom\`): preso embaixo, topo a 5%, raio 32 só em cima e a alça (40×5). Véu \`bg-scrim\` sem blur. A barra fixa (padding \`14 20 12\`) tem o lugar dos selos (\`data-slot="request-sheet-status"\`, preenchido por \`RequestSheetStatus\`, um portal; fora do painel o filho desenha no lugar) e o "Fechar" (\`Button variant="accent" size="pill-sm"\`, 40, 44 abaixo de 860); o corpo (\`data-slot="request-sheet-body"\`, padding \`4 20 28\`, gap 28) rola e leva \`key\` por \`id\` (\`useParams\`): trocar de solicitação volta ao topo e zera o estado dos filhos, e o \`router.refresh()\` do mover mantém a rolagem e o rascunho. Só a entrada anima (\`sheetMotion\`, SO-D9; a direção segue o \`side\`).`

2. Mesma entrada, linha "Usa": troque `- **Usa:** \`Sheet\`, \`SheetContent\`, \`SheetClose\`, \`Button\`.` por `- **Usa:** \`Sheet\`, \`SheetContent\`, \`SheetClose\`, \`Button\`, \`Skeleton\`, \`useIsMobile\`.`

3. Em `RequestSheet`, `RequestDetail` e `RequestDetailSkeleton`, acrescente ao fim do `Histórico` (`node scripts/visual/registry.mjs <Componente> historico "<frase>"` com a frase entre aspas simples; confira o `git diff` se um acento sair trocado e, nesse caso, use o `Edit`):

   - `RequestSheet`: `2026-12-02 — Solicitação completa e preview refeitos (Task 17): painel solto no desktop e bottom sheet no celular, barra fixa com o lugar dos selos e o "Fechar" accent, corpo por id (SF-E16, SF-E17); \`RequestSheetStatus\` e \`RequestSheetStatusSkeleton\` exportados.`
   - `RequestDetail`: `2026-12-02 — Solicitação completa e preview refeitos (Task 17): o ramo \`sheet\` devolve o \`RequestSheetDetail\`; a página não muda.`
   - `RequestDetailSkeleton`: `2026-12-02 — Solicitação completa e preview refeitos (Task 17): o ramo \`sheet\` desenha os selos na barra do painel (\`RequestSheetStatusSkeleton\`).`

4. Entrada nova, logo antes de `### RequestDetailSkeleton` (com o `Edit`, âncora `### RequestDetailSkeleton`):

```
### RequestSheetDetail
- **Status:** ✅ pronto (2026-12-02)
- **Local:** `src/components/solicitacoes/RequestSheetDetail.tsx`
- **Propósito:** o corpo do preview da solicitação (o `RequestDetail variant="sheet"`).
- **Como funciona:** componente de servidor que devolve um fragmento (o corpo do `RequestSheet` dá o gap de 28). Os selos (`RequestStatusBadge` e `StaleBadge size="xl"`, com `pl-[9px] pr-3`) vão à barra pelo `RequestSheetStatus`. Depois: cabeçalho (gap 12) com o `SheetTitle` Satoshi 900 30 (`leading-[1.05]`, `-0.03em`, `break-words`), a descrição 16 (`pre-wrap`) e "Abrir página completa" (`<a>` accent de 40, 44 abaixo de 860); o aviso `ReadOnlySectorNotice` em setor inativo; `RequestData` e `RequestItems` (`layout="sheet"`); "Mudar status" (`h3` Satoshi 700 19, com `canMove`) com `RequestStatusActions layout="sheet"`; "Linha do tempo" (`h3`, gap 14) com `RequestTimeline layout="sheet"`; `RequestComments layout="sheet"`. "Ver comentários anteriores" é `<a>` para a página completa na âncora `#comentarios`.
- **Usa:** `RequestSheetStatus`, `RequestData`, `RequestItems`, `RequestStatusActions`, `RequestTimeline`, `RequestComments`, `RequestStatusBadge`, `StaleBadge`, `ReadOnlySectorNotice`, `buttonVariants`, `requestHref`.
- **Histórico:** 2026-12-02 — criado na Solicitação completa e preview refeitos (Task 17).

```

- [ ] **Step 15: Verificação da tarefa** — Run: `bun run check-types && bun run lint` · Expected: sem erro. Depois os testes tocados e os que importam o que mudou (`grep -rl "RequestSheet\|RequestDetail\b\|RequestDetailSkeleton" src test`): `bunx vitest run src/components/solicitacoes/RequestSheet.test.tsx src/components/solicitacoes/RequestDetail.sheet.test.tsx src/components/solicitacoes/RequestDetail.test.tsx src/components/solicitacoes/RequestDetailSkeleton.test.tsx src/components/ui/sheet.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx" test/uiRegistryDoc.test.ts src/app/motionUsage.test.ts src/app/rawColors.test.ts` · Expected: PASS. (A Task 20 prova por estilo computado, no Chromium, o que o jsdom não vê: a sombra e o raio do painel, o foco do "Fechar", o corte de 860 e a ordem das camadas.)

- [ ] **Step 16: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-17.txt`:

```
feat(solicitacoes): preview em painel e bottom sheet com barra fixa

RequestSheet vira o painel solto no desktop e o bottom sheet com alça no
celular (SF-E16), com a barra fixa (lugar dos selos e Fechar accent) e o
corpo rolável por id (SF-E17). RequestDetail variant="sheet" passa a
devolver o RequestSheetDetail: selos na barra, cabeçalho de 30, Dados,
Itens, Mudar status, Linha do tempo e Comentários na pele do preview. O
esqueleto do slot desenha os selos na barra.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add src/components/solicitacoes/RequestSheet.tsx src/components/solicitacoes/RequestSheet.test.tsx src/components/solicitacoes/RequestSheetDetail.tsx src/components/solicitacoes/RequestDetail.tsx src/components/solicitacoes/RequestDetail.sheet.test.tsx src/components/solicitacoes/RequestDetailSkeleton.tsx src/components/solicitacoes/RequestDetailSkeleton.test.tsx "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.tsx" "src/app/(app)/@detalhe/(.)solicitacoes/[id]/page.test.tsx" .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-17.txt`

> **Nota da montagem:** (1) o `page.test.tsx` do `@detalhe` já tem, da Task 16, o caso "o esqueleto do fallback é o do preview": **não substitua o arquivo**; acrescente só o `useParams` ao `vi.mock("next/navigation")` e o caso novo (a barra com 2 `skeleton`, o `request-sheet-body` com 3 ou mais), e pule o passo que troca de novo `<RequestDetailSkeleton />` por `layout="sheet"` (já feito); a falha esperada passa a ser "a barra `request-sheet-status` ainda não recebe os selos". (2) `StatusSlotContext`, `RequestSheetStatus` e `RequestSheetStatusSkeleton` moram num arquivo próprio, `src/components/solicitacoes/RequestSheetStatus.tsx` (`"use client"`, só o contexto e o portal): o `RequestSheet.tsx` importa de lá o provider, e o `RequestDetailSkeleton` (que a página completa também usa) e o `RequestSheetDetail` importam do arquivo novo, para a página não puxar o `Sheet` do cliente. (3) Acrescente ao `RequestSheet.test.tsx`: o "Fechar" tem `h-10` e não tem `h-11` fora do `max-md:` (o `twMerge` descarta o do `pill-sm`), e o painel tem `shadow-preview` e não tem `shadow-lg` (se vierem juntos, troque por `[box-shadow:var(--shadow-preview)]`).

---

### Task 18: `error.tsx` do segmento `@detalhe/(.)solicitacoes/[id]` — o erro dentro do painel (P54)

**Spec:** §6.6, SF-E20, SF-D3 · **Redator:** R9 · **Depende de:** T17

**Files:**
- Create: `src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.tsx`
- Test: `src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.test.tsx`
- Modify: `.context/ui-registry.md` (`Histórico` do `RequestSheet`)

**Interfaces:**
- Consumes: `RequestSheet` (T17, com a barra, o "Fechar" e a trava de um `router.back()` só); `SheetTitle` de `@/components/ui/sheet`; `Button size="pill-sm"` (T4); `logServerError(error: unknown, context: string)` de `@/lib/logServerError`; a assinatura do Next 16: `error.tsx` recebe `{ error, retry }` (`retry: () => void` refaz a busca no servidor; `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`).
- Produces: `export default function InterceptedRequestError({ error, retry }: { error: unknown; retry: () => void }): JSX.Element` (`"use client"`), que monta o próprio `<RequestSheet>` com o título "Não foi possível abrir a solicitação." e o botão "Tentar de novo" (`retry`).

Por que o `<RequestSheet>` próprio: o erro lançado dentro da `page` do slot sobe até este `error.tsx`, que fica **acima** da `page`; o `RequestSheet` que a página renderizava sai da árvore junto. Sem o painel, o `(app)/error.tsx` cobria o shell inteiro (P54). O arquivo mora no segmento interceptado, não na raiz do slot (que cobre as outras rotas espelho, que só devolvem `null`).

- [ ] **Step 1: Escrever o teste que falha**

Crie `src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Component, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import { SheetTitle } from "@/components/ui/sheet";
import InterceptedRequestError from "./error";

const mocks = vi.hoisted(() => ({ back: vi.fn(), shouldThrow: true }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: mocks.back }),
  useParams: () => ({ id: "00000000-0000-4000-8000-000000000000" }),
}));

const TITLE = "Não foi possível abrir a solicitação.";

beforeEach(() => {
  mocks.back.mockReset();
  mocks.shouldThrow = true;
});

afterEach(() => {
  vi.restoreAllMocks();
});

// O que o Next faz: um boundary ACIMA da page; a page renderiza o RequestSheet e o filho lança.
class Boundary extends Component<
  { children: ReactNode },
  { failed: boolean; error: unknown }
> {
  state = { failed: false, error: null as unknown };

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, error };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <InterceptedRequestError
        error={this.state.error}
        retry={() => this.setState({ failed: false, error: null })}
      />
    );
  }
}

function Content() {
  if (mocks.shouldThrow) throw new Error("falha interna com segredo hunter2");
  return <SheetTitle>Solicitação para Doca 3</SheetTitle>;
}

describe("error.tsx do detalhe interceptado", () => {
  it("mostra a mensagem DENTRO do painel (role=dialog com nome), não solta no shell", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <InterceptedRequestError error={new Error("falha")} retry={vi.fn()} />,
    );

    const dialog = screen.getByRole("dialog", { name: TITLE });
    expect(
      within(dialog).getByRole("heading", { name: TITLE }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Tentar de novo" }),
    ).toBeInTheDocument();
  });

  it("o Fechar está no erro e volta no histórico uma vez só (Fechar e Escape juntos)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <InterceptedRequestError error={new Error("falha")} retry={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    await userEvent.keyboard("{Escape}");

    expect(mocks.back).toHaveBeenCalledTimes(1);
  });

  it("'Tentar de novo' chama o retry uma vez e não fecha o painel", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<InterceptedRequestError error={new Error("falha")} retry={retry} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );

    expect(retry).toHaveBeenCalledTimes(1);
    expect(mocks.back).not.toHaveBeenCalled();
  });

  it("não vaza a mensagem do erro na tela e registra só o resumo, como o (app)/error", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    render(
      <InterceptedRequestError
        error={new Error("senha do banco: hunter2")}
        retry={vi.fn()}
      />,
    );

    expect(screen.queryByText(/hunter2/)).not.toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = String(consoleError.mock.calls[0]?.[0]);
    expect(logged).toContain("error-boundary");
    expect(logged).not.toContain("hunter2");
  });

  it("aceita erro que não é Error (o tipo da prop é unknown)", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<InterceptedRequestError error="texto solto" retry={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: TITLE })).toBeInTheDocument();
  });

  it("um filho que lança dentro do RequestSheet cai neste erro, com o painel e o Fechar; o retry traz o conteúdo de volta", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Boundary>
        <RequestSheet>
          <Content />
        </RequestSheet>
      </Boundary>,
    );

    const dialog = screen.getByRole("dialog", { name: TITLE });
    expect(screen.queryByText(/hunter2/)).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();

    mocks.shouldThrow = false;
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Solicitação para Doca 3" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run "src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.test.tsx"` · Expected: FAIL com "Failed to resolve import "./error"" (o arquivo não existe).

- [ ] **Step 3: Implementar**

Crie `src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.tsx`:

```tsx
"use client";

import { useEffect } from "react";

import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { logServerError } from "@/lib/logServerError";

type InterceptedRequestErrorProps = {
  error: unknown;
  retry: () => void;
};

// Erro do preview da solicitação (P54, SF-E20): fica DENTRO do painel. Este boundary mora acima da
// `page` do slot, e o `RequestSheet` que ela renderizava sai da árvore junto com o erro; por isso o
// erro monta o próprio painel (a barra, o "Fechar" e a trava de um `router.back()` só). O
// `retry()` refaz a busca no servidor, como o `(app)/error.tsx`. O resto do app continua no
// `(app)/error.tsx` e na raiz. Sem `<main>` e sem a mensagem do erro na tela: o log leva só o
// resumo (`logServerError`).
export default function InterceptedRequestError({
  error,
  retry,
}: InterceptedRequestErrorProps) {
  useEffect(() => {
    logServerError(error, "error-boundary");
  }, [error]);

  return (
    <RequestSheet>
      <div className="flex flex-col items-start gap-5 pt-2">
        <SheetTitle className="text-[26px] leading-[1.1] font-black tracking-[-0.02em] text-pretty break-words">
          Não foi possível abrir a solicitação.
        </SheetTitle>
        <Button type="button" size="pill-sm" onClick={() => retry()}>
          Tentar de novo
        </Button>
      </div>
    </RequestSheet>
  );
}
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run "src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.test.tsx"` · Expected: PASS (6 casos). Se o caso do boundary acusar `act` ou aviso de erro não tratado do React, o `vi.spyOn(console, "error")` dele já silencia; o que não pode acontecer é `hunter2` na tela.

- [ ] **Step 5: Guardas de rota e de página (o arquivo novo não pode quebrar a árvore do slot)** — Run: `bunx vitest run src/app/routeStructure.test.ts src/app/appPagesAuth.test.ts` · Expected: PASS (o `error.tsx` é arquivo especial do segmento, não página: o espelho do slot e a lista `NULL_SLOT_PAGES` não mudam).

- [ ] **Step 6: Registro (`ui-registry.md`, no mesmo commit)** — Run: `node scripts/visual/registry.mjs RequestSheet historico '2026-12-02 — Solicitação completa e preview refeitos (Task 18, P54): o erro do detalhe interceptado vive em src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.tsx e monta o próprio RequestSheet (barra, Fechar e a trava de um router.back()), com "Não foi possível abrir a solicitação." e "Tentar de novo" (retry).'` · Expected: `ok: RequestSheet (historico)`. Confira com `git diff .context/ui-registry.md` que o acento saiu certo (senão use o `Edit`). Sem entrada nova: o `error.tsx` não é componente de `src/components/`.

- [ ] **Step 7: Verificação da tarefa** — Run: `bun run check-types && bun run lint` · Expected: sem erro. Depois: `bunx vitest run "src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.test.tsx" src/components/solicitacoes/RequestSheet.test.tsx "src/app/(app)/error.test.tsx" test/uiRegistryDoc.test.ts` · Expected: PASS. (O erro dentro do painel não tem gancho no E2E: o slot não lança por pedido; a prova é este teste do Vitest, SF-E20 e §9.)

- [ ] **Step 8: Commit** — mensagem gravada com Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-18.txt`:

```
feat(solicitacoes): erro do preview dentro do painel

O error.tsx do segmento @detalhe/(.)solicitacoes/[id] monta o próprio
RequestSheet com a mensagem e o "Tentar de novo" (retry), em vez de
deixar o (app)/error.tsx cobrir o shell inteiro (P54, SF-D3). Registra o
erro com logServerError e mantém o Fechar com um único router.back().

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add "src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.tsx" "src/app/(app)/@detalhe/(.)solicitacoes/[id]/error.test.tsx" .context/ui-registry.md && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-18.txt`

---

### Task 19: Seed visual da Solicitação completa (`solicitacao-detalhe:*`, com `DETAIL_REQUESTS` no vocabulário) e a configuração de tela

**Spec:** §10.1, §10.2 · **Redator:** R10 · **Depende de:** T8, T17 (T8: `createdById`, `sectorColor` e `authorId` que os pares exibem; T17: os nomes acessíveis que a configuração clica no app: "Cancelar solicitação", o `aria-label` "Apagar comentário de …" e o placeholder "Escreva para a equipe do setor"; o primeiro uso real da configuração é no C4)

Esta tarefa só mexe em ferramenta visual (`scripts/visual/`) e nos testes dela. Nenhum componente muda: **não há entrada no
`ui-registry.md`** e nenhum valor visual do app muda. Os testes novos caracterizam o seed e a configuração; o que o pixel dirá
só se sabe no C4.

**Files:**
- Modify: `scripts/visual/vocabulary.mjs` (sai `VISUAL_TEXTS.completeRequest`; entra `DETAIL_REQUESTS`, as quatro solicitações do detalhe)
- Modify: `scripts/visual/seed/states/index.ts` (`StateResult` devolve também `request`; troca o registro `solicitacao-completa` por `solicitacao-detalhe`)
- Create: `scripts/visual/seed/states/solicitacao-detalhe.ts` (`separacao`, `parada`, `entregue`, `cancelada`, `inativo`)
- Delete: `scripts/visual/seed/states/solicitacao-completa.ts` (`git rm`)
- Delete: `scripts/visual/screens/solicitacao-completa.mjs` (`git rm`)
- Create: `scripts/visual/screens/solicitacao-detalhe.mjs` (promovida do rascunho `.git/sdd/visual-solicitacao-detalhe/screen.mjs`, com os estados da spec §10.2)
- Test: `test/visual/vocabulary.test.ts` (o guarda de `DETAIL_REQUESTS`)
- Test: `test/visual/seed.test.ts` (a lista de `STATES` e o bloco `solicitacao-completa` vira `solicitacao-detalhe`)
- Test: `test/visual/screens.test.ts` (a configuração de tela)

**Interfaces:**
- Consumes: `insertHandover`, `insertRequest`, `insertRequestEvent`, `insertRequestComment`, `insertRequestItem` (`test/fixtures.ts`, prontos); `seedState`, `StateSeeder`, `StateContext` (`states/index.ts`); `saoPauloDate`, `sectorIdByName`, `destinationIdByName`, `userIdByEmail`, `SeedDb`, `PersonKey` (`seed/world.ts`); `VISUAL_PEOPLE`, `VISUAL_ITEMS`, `VISUAL_SHIFTS`, `REQUEST_OTHER_DESTINATIONS`, `REQUEST_REASONS`, `REQUEST_COMMENTS` (vocabulário); `validateScreen` (`screen.mjs`). Só nos testes: `daysInStatus`, `isStale`, `formatDateAtTimeBR`.
- Produces:
  - vocabulário: `DETAIL_REQUESTS: Readonly<Record<"separacao" | "parada" | "entregue" | "cancelada", VisualDetailRequest>>` (congelado; `createdAt` e `at` em `"AAAA-MM-DD HH:MM"` de São Paulo; `by` e `createdBy` são chaves de `VISUAL_PEOPLE`);
  - `scripts/visual/seed/states/solicitacao-detalhe.ts`: `detailInstant(stamp: string): Date` e `SOLICITACAO_DETALHE_STATES = { separacao, parada, entregue, cancelada, inativo }` (nomes `solicitacao-detalhe:<estado>`; cada um devolve `{ request: id }`, que o `seedState` grava no `state.json` e a configuração usa em `/solicitacoes/{request}`);
  - `StateResult = void | { handover?: string; request?: string }`;
  - `scripts/visual/screens/solicitacao-detalhe.mjs`: 33 estados (a lista está no Step 9) para os passes C4 (pixel) e C5 (legibilidade).

**Decisões do seed (o porquê, para a revisão):**
- Os dados são as quatro solicitações do protótipo (`DETAIL_EXAMPLES` do `proto.config.mjs`), inventadas, agora no vocabulário: o seed e as cópias do protótipo mostram o mesmo texto. Os instantes são **absolutos** (a página mostra "25/11/2026 às 09:56"): `createdAt`, a linha do tempo e os comentários vêm do vocabulário em hora de São Paulo (`-03:00`, sem horário de verão desde 2019).
- Só o `status_changed_at` é relativo ao `ctx.now`: 12:00 de São Paulo, `daysInStatus` dias antes de hoje (o `solicitacoes:varias` faz o mesmo). Com o relógio visual às 18:00, os "N dias neste status" (`floor` de 24 h) e a parada (mais de 72 h) dão exatamente o `dis` e o `dis >= 3` do protótipo, e a deriva do relógio (até 17 h 59 min sem virar o dia) não muda nenhum dos dois. Por isso o `status_changed_at` não é o horário do último evento da linha do tempo (a "Entregue" tem o evento às 21:45 de 23/11 e `dis` 4: com o horário do evento o app diria 3 dias). Nenhuma tela mostra o `status_changed_at` como hora, só como dias.
- Sem `events` da fixture (`events: false`): a fixture exige `status_changed_at = created_at` para `requested`; o seed grava a linha do tempo à mão (criação, os eventos do vocabulário e, no cancelamento, o comentário-motivo ligado ao evento).
- Os itens ficam na **ordem do cadastro** do ULD (Rede de proteção, Stretch, Cinta azul), a que o app lista (`loadItems` ordena por `item.sortOrder`). O protótipo de hoje lista a "Em separação" com a Cinta antes do Stretch: o Step 14 troca a ordem no `proto.config.mjs` e regera as cópias. O Stretch em `rolo` é o item do cadastro com a unidade trocada **só durante** o `insertRequestItem` (o snapshot da solicitação leva "rolo") e devolvida logo depois; o cadastro de itens não vaza para o estado seguinte.
- A origem ("Criada na passagem do Turno 3 de 25/11/2026") é uma passagem `confirmed` do setor e do turno do vocabulário, entregue pelo autor da solicitação 30 min depois da criação e confirmada pela Ana (o `resetVariable` apaga as passagens no estado seguinte).
- O estado grava o setor do vocabulário (ULD; a cancelada, Carga), não o `--setor` do `visual:seed` (que só muda o `sector` do `state.json`): a Carla (operadora do ULD) precisa ver a de separação, e a cancelada é de Carga como no protótipo.
- `inativo` é a de separação com o setor ULD desligado (`sector.active = false`); o `resetVariable` reativa todos os setores.
- Relógio anterior a um instante do vocabulário lança (a solicitação não nasce no futuro); como o `seedState` roda numa transação, nada é apagado.

**Testes existentes que mudam** (levantados com `grep -rln "solicitacao-completa\|completeRequest" scripts test src e2e`; só `scripts/visual/vocabulary.mjs`, `scripts/visual/seed/states/{index,solicitacao-completa}.ts`, `scripts/visual/screens/solicitacao-completa.mjs` e `test/visual/seed.test.ts` citam):
- `test/visual/seed.test.ts`: a lista de `STATES` (os quatro `solicitacao-completa:*` saem, os cinco `solicitacao-detalhe:*` entram) e o bloco `describe("solicitacao-completa — …")` (Step 5), que usava `VISUAL_TEXTS.completeRequest`.
- `test/visual/vocabulary.test.ts` e `test/visual/screens.test.ts`: crescem (nenhuma asserção de hoje muda; o laço que lê a pasta de configurações já valida o arquivo novo pelo nome).
- Os outros arquivos de `test/visual/` (`screen.test.ts`, `solicitacoesProto.test.ts`) não citam o que sai.

- [ ] **Step 1: Escrever o guarda do vocabulário (falha)**

Em `test/visual/vocabulary.test.ts`, no import do vocabulário acrescente `DETAIL_REQUESTS` (primeiro da lista, ordem alfabética):

```ts
import {
  DETAIL_REQUESTS,
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  VISUAL_DESTINATIONS,
  VISUAL_ITEMS,
  VISUAL_PASSWORD,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
  VISUAL_TEXTS,
} from "../../scripts/visual/vocabulary.mjs";
```

No objeto `VOCABULARY` (usado pelo "nenhum texto vazio" e pela lista de nomes proibidos) acrescente a linha `DETAIL_REQUESTS,` depois de `REQUEST_REASONS,`:

```ts
const VOCABULARY = {
  VISUAL_PEOPLE,
  VISUAL_PASSWORD,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
  VISUAL_ITEMS,
  VISUAL_DESTINATIONS,
  VISUAL_TEXTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_COMMENTS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  DETAIL_REQUESTS,
};
```

E, **antes** do comentário `// A lista de verdade mora em .git/sdd e só existe na máquina do controlador: no`, insira este bloco:

```ts
describe("solicitações do detalhe (DETAIL_REQUESTS)", () => {
  const entries = Object.entries(DETAIL_REQUESTS);
  const STAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
  const at = (value: string) =>
    new Date(`${value.replace(" ", "T")}:00-03:00`).getTime();

  it("são as quatro do protótipo, na ordem: separação, parada, entregue e cancelada", () => {
    expect(Object.keys(DETAIL_REQUESTS)).toEqual([
      "separacao",
      "parada",
      "entregue",
      "cancelada",
    ]);
  });

  it("status válido, setor e criador do mundo, e toda pessoa é uma das quatro", () => {
    const sectors = VISUAL_SECTORS.map((s) => s.name);
    const people = Object.keys(VISUAL_PEOPLE);
    expect(entries.map(([, r]) => r.status)).toEqual([
      "in_transit",
      "requested",
      "delivered",
      "cancelled",
    ]);
    for (const [key, request] of entries) {
      expect(REQUEST_STATUSES, key).toContain(request.status);
      expect(sectors, key).toContain(request.sector);
      expect(people, key).toContain(request.createdBy);
      for (const event of request.events)
        expect(people, key).toContain(event.by);
      for (const comment of request.comments)
        expect(people, key).toContain(comment.by);
      // A Ana confirma a passagem de origem no seed: quem cria nunca é ela.
      expect(request.createdBy, key).not.toBe("ana");
    }
  });

  it("o destino é o da lista OU o texto do Outro, nunca os dois nem nenhum", () => {
    for (const [key, request] of entries) {
      expect(
        (request.destination === null) !== (request.destinationOther === null),
        key,
      ).toBe(true);
      if (request.destination !== null) {
        expect(VISUAL_DESTINATIONS, key).toContain(request.destination);
      }
      if (request.destinationOther !== null) {
        expect(REQUEST_OTHER_DESTINATIONS, key).toContain(
          request.destinationOther,
        );
        expect(request.destinationOther.length, key).toBeLessThanOrEqual(
          DESTINATION_OTHER_MAX_LENGTH,
        );
      }
    }
    expect(DETAIL_REQUESTS.entregue.destinationOther).toBe(
      REQUEST_OTHER_DESTINATIONS[0],
    );
  });

  it("a descrição cabe no limite, não é só espaço e a de separação tem duas linhas", () => {
    for (const [key, request] of entries) {
      expect(request.description.trim(), key).not.toBe("");
      expect(request.description.length, key).toBeLessThanOrEqual(
        DESCRIPTION_MAX_LENGTH,
      );
    }
    expect(DETAIL_REQUESTS.separacao.description).toContain("\n");
  });

  it("os itens são do cadastro do setor, com quantidade inteira maior que zero e unidade", () => {
    for (const [key, request] of entries) {
      const catalog = VISUAL_ITEMS[request.sector] ?? [];
      for (const line of request.items) {
        expect(catalog, key).toContain(line.name);
        expect(Number.isInteger(line.quantity), key).toBe(true);
        expect(line.quantity, key).toBeGreaterThan(0);
        expect(line.unit.trim(), key).not.toBe("");
      }
      // Na ordem do cadastro: é a ordem que o app lista (por `item.sortOrder`).
      const order = request.items.map((line) => catalog.indexOf(line.name));
      expect(order, key).toEqual([...order].sort((a, b) => a - b));
    }
    expect(DETAIL_REQUESTS.separacao.items.map((i) => i.name)).toEqual([
      "Rede de proteção",
      "Stretch",
      "Cinta azul",
    ]);
    expect(DETAIL_REQUESTS.separacao.items[1]).toEqual({
      name: "Stretch",
      quantity: 2,
      unit: "rolo",
    });
    expect(DETAIL_REQUESTS.cancelada.items).toEqual([]);
  });

  it("as datas são AAAA-MM-DD HH:MM; a linha do tempo anda para a frente e termina no status", () => {
    for (const [key, request] of entries) {
      expect(request.createdAt, key).toMatch(STAMP);
      let previous = at(request.createdAt);
      for (const event of request.events) {
        expect(event.at, key).toMatch(STAMP);
        expect(REQUEST_STATUSES, key).toContain(event.to);
        expect(at(event.at), key).toBeGreaterThan(previous);
        previous = at(event.at);
      }
      const last = request.events.at(-1)?.to ?? "requested";
      expect(last, key).toBe(request.status);
    }
  });

  it("só o cancelamento leva motivo, e é o segundo motivo do vocabulário, dentro do limite", () => {
    for (const [key, request] of entries) {
      for (const event of request.events) {
        expect(event.reason !== undefined, key).toBe(event.to === "cancelled");
      }
    }
    expect(DETAIL_REQUESTS.cancelada.events).toEqual([
      expect.objectContaining({ to: "cancelled", reason: REQUEST_REASONS[1] }),
    ]);
    expect(
      (REQUEST_REASONS[1] ?? "").length,
    ).toBeLessThanOrEqual(CANCEL_REASON_MAX_LENGTH);
  });

  it("os comentários andam para a frente depois da criação e cabem no limite; a de separação tem 7 (o protótipo mostra 4)", () => {
    for (const [key, request] of entries) {
      let previous = at(request.createdAt);
      for (const comment of request.comments) {
        expect(comment.at, key).toMatch(STAMP);
        expect(at(comment.at), key).toBeGreaterThanOrEqual(previous);
        previous = at(comment.at);
        expect(comment.body.trim(), key).not.toBe("");
        expect(comment.body.length, key).toBeLessThanOrEqual(
          COMMENT_MAX_LENGTH,
        );
      }
    }
    expect(DETAIL_REQUESTS.separacao.comments).toHaveLength(7);
    expect(DETAIL_REQUESTS.parada.comments).toEqual([]);
    expect(DETAIL_REQUESTS.entregue.comments).toHaveLength(1);
    // O último comentário da de separação é da Ana, às 11:48 de 26/11: o "Apagar" que os pares clicam.
    expect(DETAIL_REQUESTS.separacao.comments.at(-1)).toMatchObject({
      by: "ana",
      at: "2026-11-26 11:48",
    });
  });

  it("só a de separação (a aberta que mudou há 2 dias) não está parada; a parada é a única aberta há 3 dias ou mais", () => {
    const stale = entries
      .filter(
        ([, r]) =>
          (r.status === "requested" || r.status === "in_transit") &&
          r.daysInStatus >= 3,
      )
      .map(([key]) => key);
    expect(stale).toEqual(["parada"]);
    expect(entries.map(([, r]) => r.daysInStatus)).toEqual([2, 4, 4, 6]);
  });

  it("a origem é um turno do vocabulário: só a de separação e a cancelada têm", () => {
    const turns = VISUAL_SHIFTS.map((s) => s.name);
    expect(DETAIL_REQUESTS.parada.origin).toBeNull();
    expect(DETAIL_REQUESTS.entregue.origin).toBeNull();
    expect(DETAIL_REQUESTS.separacao.origin).toEqual({
      shift: "Turno 3",
      date: "2026-11-25",
    });
    expect(DETAIL_REQUESTS.cancelada.origin).toEqual({
      shift: "Turno 1",
      date: "2026-11-20",
    });
    expect(DETAIL_REQUESTS.cancelada.sector).toBe("Carga");
    for (const [key, request] of entries) {
      if (request.origin) expect(turns, key).toContain(request.origin.shift);
    }
  });

  it("é imutável, até as linhas", () => {
    expect(Object.isFrozen(DETAIL_REQUESTS)).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao)).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao.items[0])).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao.events[0])).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao.comments[0])).toBe(true);
  });

  it("o completeRequest da F antiga saiu do VISUAL_TEXTS", () => {
    expect("completeRequest" in VISUAL_TEXTS).toBe(false);
  });
});

```

- [ ] **Step 2: Rodar e ver falhar** — Run: `bunx vitest run test/visual/vocabulary.test.ts` · Expected: FAIL (`DETAIL_REQUESTS` é `undefined`: "Cannot convert undefined or null to object" no `Object.entries`, e o último caso com "expected true to be false", porque o `completeRequest` ainda existe).

- [ ] **Step 3: Implementar o vocabulário**

Em `scripts/visual/vocabulary.mjs`, três edições.

(a) Tire o `completeRequest` do typedef de `VisualTexts`. Troque

```js
 * @property {string} cancelReason
 * @property {{ description: string, comments: readonly string[] }} completeRequest
 */
```

por

```js
 * @property {string} cancelReason
 */
```

(b) Tire o `completeRequest` de `VISUAL_TEXTS`. Troque

```js
  cancelReason: "Aberta por engano, sem necessidade",
  // A solicitação do detalhe (estados de solicitacao-completa): descrição e comentários, em ordem.
  completeRequest: {
    description: "Reposição de lacres para o terminal B",
    comments: [
      "Separando agora, sai em 20 minutos.",
      "Combinado com a doca, pode seguir.",
    ],
  },
});
```

por

```js
  cancelReason: "Aberta por engano, sem necessidade",
});
```

(c) No **fim** do arquivo (depois de `REQUEST_REASONS`), acrescente:

```js

/** @typedef {"requested" | "in_transit" | "delivered" | "cancelled"} VisualRequestStatus */
/** @typedef {"separacao" | "parada" | "entregue" | "cancelada"} VisualDetailKey */
/** @typedef {{ name: string, quantity: number, unit: string }} VisualDetailItem */
/** @typedef {{ to: VisualRequestStatus, by: VisualPersonKey, at: string, reason?: string }} VisualDetailEvent */
/** @typedef {{ by: VisualPersonKey, at: string, body: string }} VisualDetailComment */
/**
 * @typedef {Object} VisualDetailRequest
 * @property {VisualRequestStatus} status
 * @property {number} daysInStatus          os "N dias neste status" que o protótipo mostra (`dis`)
 * @property {string} sector
 * @property {string | null} destination    o destino da lista, ou null quando é o "Outro"
 * @property {string | null} destinationOther
 * @property {VisualPersonKey} createdBy
 * @property {string} createdAt             "AAAA-MM-DD HH:MM", hora de São Paulo
 * @property {string} description
 * @property {{ shift: string, date: string } | null} origin   a passagem em que foi criada (turno do setor e dia operacional)
 * @property {readonly VisualDetailItem[]} items     na ordem do cadastro do setor (a que o app lista)
 * @property {readonly VisualDetailEvent[]} events   depois da criação (a criação é implícita: `createdBy` em `createdAt`)
 * @property {readonly VisualDetailComment[]} comments  comentários comuns; o motivo do cancelamento nasce do `reason` do evento
 */

/**
 * As quatro solicitações do detalhe (handoff #5): o seed `solicitacao-detalhe:*` as grava e as cópias do protótipo mostram
 * as mesmas, em textos inventados. Os instantes são absolutos (a página mostra "25/11/2026 às 09:56"); o relógio visual
 * parte de 27/11/2026 18:00. O `inativo` é a de separação com o setor ULD desligado e não tem linha aqui.
 * @type {Readonly<Record<VisualDetailKey, Readonly<VisualDetailRequest>>>}
 */
export const DETAIL_REQUESTS = freeze({
  separacao: {
    status: "in_transit",
    daysInStatus: 2,
    sector: "ULD",
    destination: "Doca Norte",
    destinationOther: null,
    createdBy: "bruno",
    createdAt: "2026-11-25 09:56",
    description:
      "Separar as redes de proteção recolhidas na doca norte para conferência.\nDuas estão rasgadas na borda e precisam de troca antes do voo da noite; as outras voltam para o estoque.",
    origin: { shift: "Turno 3", date: "2026-11-25" },
    items: [
      { name: "Rede de proteção", quantity: 12, unit: "unidade" },
      { name: "Stretch", quantity: 2, unit: "rolo" },
      { name: "Cinta azul", quantity: 4, unit: "unidade" },
    ],
    events: [{ to: "in_transit", by: "diego", at: "2026-11-25 14:20" }],
    comments: [
      {
        by: "bruno",
        at: "2026-11-25 10:02",
        body: "Separei as redes no box 2; falta conferir as duas da posição 6.",
      },
      {
        by: "diego",
        at: "2026-11-25 14:18",
        body: "Peguei as redes, sigo para a doca norte.",
      },
      {
        by: "carla",
        at: "2026-11-25 16:40",
        body: "Confirmem a quantidade de cintas, por favor.",
      },
      { by: "bruno", at: "2026-11-26 07:15", body: "Cintas conferidas." },
      {
        by: "carla",
        at: "2026-11-26 09:30",
        body: "O stretch chegou molhado; separei um rolo para secar hoje.",
      },
      {
        by: "diego",
        at: "2026-11-26 10:05",
        body: "Levo o restante no fim do Turno 1.",
      },
      {
        by: "ana",
        at: "2026-11-26 11:48",
        body: "Combinado. Aviso a doca norte quando chegar.",
      },
    ],
  },
  parada: {
    status: "requested",
    daysInStatus: 4,
    sector: "ULD",
    destination: "Armazém 3",
    destinationOther: null,
    createdBy: "carla",
    createdAt: "2026-11-23 08:10",
    description: "Repor stretch para o fechamento das ULDs.",
    origin: null,
    items: [{ name: "Stretch", quantity: 6, unit: "rolo" }],
    events: [],
    comments: [],
  },
  entregue: {
    status: "delivered",
    daysInStatus: 4,
    sector: "ULD",
    destination: null,
    destinationOther: REQUEST_OTHER_DESTINATIONS[0],
    createdBy: "bruno",
    createdAt: "2026-11-19 11:35",
    description: "Levar redes de proteção extras para o hangar.",
    origin: null,
    items: [
      { name: "Rede de proteção", quantity: 10, unit: "unidade" },
      { name: "Cinta azul", quantity: 5, unit: "unidade" },
    ],
    events: [
      { to: "in_transit", by: "carla", at: "2026-11-21 16:22" },
      { to: "delivered", by: "ana", at: "2026-11-23 21:45" },
    ],
    comments: [
      {
        by: "bruno",
        at: "2026-11-19 12:08",
        body: "Deixar com a equipe da noite, por favor.",
      },
    ],
  },
  cancelada: {
    status: "cancelled",
    daysInStatus: 6,
    sector: "Carga",
    destination: "Terminal B",
    destinationOther: null,
    createdBy: "carla",
    createdAt: "2026-11-20 07:40",
    description: "Capas plásticas para os paletes da manhã.",
    origin: { shift: "Turno 1", date: "2026-11-20" },
    items: [],
    events: [
      {
        to: "cancelled",
        by: "ana",
        at: "2026-11-21 10:12",
        reason: REQUEST_REASONS[1],
      },
    ],
    comments: [],
  },
});
```

- [ ] **Step 4: Rodar e ver passar** — Run: `bunx vitest run test/visual/vocabulary.test.ts` · Expected: PASS (o caso "contra a lista de nomes proibidos" é pulado onde a lista não existe; na máquina do controlador roda e deve passar: os textos são os mesmos do `proto.config.mjs`, já inventados). Se o `tsc` reclamar do `reason: REQUEST_REASONS[1]` (índice possivelmente `undefined`), é o `noUncheckedIndexedAccess` lendo o `.mjs`: troque por `reason: REQUEST_REASONS[1] ?? ""` e `destinationOther: REQUEST_OTHER_DESTINATIONS[0] ?? null`, sem mudar o teste.

- [ ] **Step 5: Escrever o teste do seed (falha)**

Em `test/visual/seed.test.ts`:

(a) No import do vocabulário acrescente `DETAIL_REQUESTS` (primeiro da lista) e, junto dos imports de `@/features/handovers/*`, o formatador (entre `historyFilters` e `summary`, ordem alfabética):

```ts
import { formatDateAtTimeBR } from "@/features/handovers/saoPaulo";
```

```ts
import {
  DETAIL_REQUESTS,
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

(b) Na lista do caso `STATES tem os seis do Início e o rico`, troque as quatro linhas `solicitacao-completa:*` pelas cinco `solicitacao-detalhe:*` (a ordem alfabética da lista não muda: `passagens:*`, `solicitacao-detalhe:*`, `solicitacoes:*`):

```ts
      "solicitacao-detalhe:cancelada",
      "solicitacao-detalhe:entregue",
      "solicitacao-detalhe:inativo",
      "solicitacao-detalhe:parada",
      "solicitacao-detalhe:separacao",
```

(c) Troque o bloco `describe("solicitacao-completa — cada estado é o que o nome diz", …)` inteiro (do `describe(` até o `});` que antecede `describe("dashboard:vazio — não depende da ordem dos estados"`) por:

```ts
// O relógio visual: 27/11/2026 às 18:00 em São Paulo, o dia que o protótipo congela. O relógio corre depois do seed:
// até 17 h 59 min sem virar o dia, os dias no status e a parada não mudam.
const VISUAL_NOW = new Date("2026-11-27T21:00:00Z");
const DRIFT_MS = (17 * 60 + 59) * 60 * 1000;
const DETAIL_KEYS = ["separacao", "parada", "entregue", "cancelada"] as const;
// O que a página mostra, como no protótipo (os instantes do vocabulário passam pelo formatador do app).
const PROTO_STAMPS = {
  separacao: {
    timeline: ["25/11/2026 às 09:56", "25/11/2026 às 14:20"],
    comments: [
      "25/11/2026 às 10:02",
      "25/11/2026 às 14:18",
      "25/11/2026 às 16:40",
      "26/11/2026 às 07:15",
      "26/11/2026 às 09:30",
      "26/11/2026 às 10:05",
      "26/11/2026 às 11:48",
    ],
  },
  parada: { timeline: ["23/11/2026 às 08:10"], comments: [] },
  entregue: {
    timeline: [
      "19/11/2026 às 11:35",
      "21/11/2026 às 16:22",
      "23/11/2026 às 21:45",
    ],
    comments: ["19/11/2026 às 12:08"],
  },
  cancelada: {
    timeline: ["20/11/2026 às 07:40", "21/11/2026 às 10:12"],
    comments: [],
  },
} as const;

describe("solicitacao-detalhe — cada estado é a solicitação do vocabulário", () => {
  async function onlyRequest() {
    const rows = await db
      .select()
      .from(request)
      .orderBy(request.createdAt, request.id);
    expect(rows).toHaveLength(1);
    const [row] = rows;
    if (!row) throw new Error("teste: a solicitação não foi semeada");
    return row;
  }

  async function timelineOf(id: string) {
    return db
      .select({
        from: requestStatusEvent.fromStatus,
        to: requestStatusEvent.toStatus,
        by: user.name,
        at: requestStatusEvent.changedAt,
      })
      .from(requestStatusEvent)
      .innerJoin(user, eq(user.id, requestStatusEvent.changedBy))
      .where(eq(requestStatusEvent.requestId, id))
      .orderBy(requestStatusEvent.changedAt, requestStatusEvent.seq);
  }

  async function commentsOf(id: string) {
    return db
      .select({
        body: requestComment.body,
        author: user.name,
        at: requestComment.createdAt,
        eventId: requestComment.statusEventId,
        deletedAt: requestComment.deletedAt,
      })
      .from(requestComment)
      .innerJoin(user, eq(user.id, requestComment.authorId))
      .where(eq(requestComment.requestId, id))
      .orderBy(requestComment.createdAt, requestComment.id);
  }

  it.each(
    DETAIL_KEYS,
  )("%s: status, setor, destino, quem criou e texto são os do vocabulário, e o campo request aponta para ela", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    const file = await seedState(db, `solicitacao-detalhe:${key}`, {
      now: VISUAL_NOW,
    });
    const row = await onlyRequest();
    expect(file.request).toBe(row.id);
    expect(row.status).toBe(spec.status);
    expect(row.description).toBe(spec.description);
    expect(row.sectorId).toBe(sectorOf(spec.sector));
    expect(row.createdBy).toBe(
      await userIdByEmail(db, VISUAL_PEOPLE[spec.createdBy].email),
    );
    expect(row.createdAt.toISOString()).toBe(
      new Date(`${spec.createdAt.replace(" ", "T")}:00-03:00`).toISOString(),
    );
    if (spec.destination !== null) {
      const [dest] = await db
        .select({ name: destination.name })
        .from(destination)
        .where(eq(destination.id, row.destinationId ?? ""));
      expect(dest?.name).toBe(spec.destination);
      expect(row.destinationOther).toBeNull();
    } else {
      expect(row.destinationId).toBeNull();
      expect(row.destinationOther).toBe(spec.destinationOther);
    }
    // Nenhum status cru no texto que a pessoa lê.
    for (const raw of ["requested", "in_transit", "delivered", "cancelled"]) {
      expect(row.description).not.toContain(raw);
    }
  });

  it.each(
    DETAIL_KEYS,
  )("%s: os dias no status e a parada são os do protótipo, também com o relógio correndo até 17 h 59 min", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const open = spec.status === "requested" || spec.status === "in_transit";
    for (const now of [
      VISUAL_NOW,
      new Date(VISUAL_NOW.getTime() + DRIFT_MS),
    ]) {
      expect(daysInStatus(row.statusChangedAt, now)).toBe(spec.daysInStatus);
      expect(isStale(row.status, row.statusChangedAt, now)).toBe(
        open && spec.daysInStatus >= 3,
      );
    }
    // 12:00 de São Paulo, nunca antes da criação.
    expect(saoPauloAt("12:00", row.statusChangedAt).getTime()).toBe(
      row.statusChangedAt.getTime(),
    );
    expect(row.statusChangedAt.getTime()).toBeGreaterThanOrEqual(
      row.createdAt.getTime(),
    );
  });

  it("parada: aberta há mais de 72 h no mesmo status, parada de verdade; separação: aberta e não parada", async () => {
    await seedState(db, "solicitacao-detalhe:parada", { now: VISUAL_NOW });
    const stale = await onlyRequest();
    expect(
      VISUAL_NOW.getTime() - stale.statusChangedAt.getTime(),
    ).toBeGreaterThan(STALE_AFTER_MS);
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    const fresh = await onlyRequest();
    expect(isStale(fresh.status, fresh.statusChangedAt, VISUAL_NOW)).toBe(
      false,
    );
  });

  it.each(
    DETAIL_KEYS,
  )("%s: a linha do tempo tem a criação, os eventos do vocabulário, quem moveu e as datas do protótipo", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const timeline = await timelineOf(row.id);
    const to = ["requested", ...spec.events.map((event) => event.to)];
    expect(timeline.map((entry) => entry.to)).toEqual(to);
    expect(timeline.map((entry) => entry.from)).toEqual([
      null,
      ...to.slice(0, -1),
    ]);
    expect(timeline.map((entry) => entry.by)).toEqual([
      VISUAL_PEOPLE[spec.createdBy].name,
      ...spec.events.map((event) => VISUAL_PEOPLE[event.by].name),
    ]);
    expect(timeline.map((entry) => formatDateAtTimeBR(entry.at))).toEqual([
      ...PROTO_STAMPS[key].timeline,
    ]);
  });

  it.each(
    DETAIL_KEYS,
  )("%s: os itens (nome, quantidade e unidade) na ordem do cadastro, que é a que o app lista", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const lines = await db
      .select({
        name: requestItem.itemNameSnapshot,
        unit: requestItem.itemUnitSnapshot,
        quantity: requestItem.quantity,
      })
      .from(requestItem)
      .innerJoin(item, eq(item.id, requestItem.itemId))
      .where(eq(requestItem.requestId, row.id))
      .orderBy(item.sortOrder, item.id);
    expect(lines).toEqual(
      spec.items.map((line) => ({
        name: line.name,
        unit: line.unit,
        quantity: line.quantity,
      })),
    );
  });

  it("o Stretch em rolo vale só para o item da solicitação: o cadastro volta a 'unidade' e o item segue de controle", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    const [stretch] = await db
      .select({ unit: item.unit, kind: item.kind })
      .from(item)
      .where(and(eq(item.sectorId, sectorOf("ULD")), eq(item.name, "Stretch")));
    expect(stretch).toEqual({ unit: "unidade", kind: "control" });
    const [line] = await db
      .select({ unit: requestItem.itemUnitSnapshot })
      .from(requestItem)
      .where(eq(requestItem.itemNameSnapshot, "Stretch"));
    expect(line?.unit).toBe("rolo");
  });

  it.each(
    DETAIL_KEYS,
  )("%s: os comentários comuns (autor, texto e hora) e, no cancelamento, o motivo ligado ao evento e nunca apagado", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const all = await commentsOf(row.id);
    const common = all.filter((comment) => comment.eventId === null);
    expect(common.map((comment) => [comment.author, comment.body])).toEqual(
      spec.comments.map((comment) => [
        VISUAL_PEOPLE[comment.by].name,
        comment.body,
      ]),
    );
    expect(common.map((comment) => formatDateAtTimeBR(comment.at))).toEqual([
      ...PROTO_STAMPS[key].comments,
    ]);
    const reasons = all.filter((comment) => comment.eventId !== null);
    expect(reasons.map((comment) => comment.body)).toEqual(
      spec.events.flatMap((event) =>
        event.reason === undefined ? [] : [event.reason],
      ),
    );
    for (const comment of all) expect(comment.deletedAt).toBeNull();
  });

  it("cancelada: o motivo é o segundo do vocabulário, escrito pela Ana na hora do cancelamento, e o setor é Carga", async () => {
    await seedState(db, "solicitacao-detalhe:cancelada", { now: VISUAL_NOW });
    const row = await onlyRequest();
    expect(row.sectorId).toBe(sectorOf("Carga"));
    const timeline = await timelineOf(row.id);
    const cancelled = timeline.at(-1);
    const [reason] = (await commentsOf(row.id)).filter(
      (comment) => comment.eventId !== null,
    );
    expect(reason?.body).toBe(REQUEST_REASONS[1]);
    expect(reason?.author).toBe(VISUAL_PEOPLE.ana.name);
    expect(reason?.at.getTime()).toBe(cancelled?.at.getTime());
    expect(await db.$count(requestItem)).toBe(0);
  });

  it.each([
    "separacao",
    "cancelada",
  ] as const)("%s: a origem é a passagem do turno e do dia do vocabulário, no setor da solicitação", async (key) => {
    const spec = DETAIL_REQUESTS[key];
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    const row = await onlyRequest();
    const [origin] = await db
      .select({
        date: handover.operationalDate,
        snapshot: handover.shiftNameSnapshot,
        sectorId: handover.sectorId,
        status: handover.status,
      })
      .from(handover)
      .where(eq(handover.id, row.originHandoverId ?? ""));
    expect(origin).toEqual({
      date: spec.origin?.date,
      snapshot: spec.origin?.shift,
      sectorId: sectorOf(spec.sector),
      status: "confirmed",
    });
  });

  it.each([
    "parada",
    "entregue",
  ] as const)("%s: sem origem (nenhuma passagem é criada)", async (key) => {
    await seedState(db, `solicitacao-detalhe:${key}`, { now: VISUAL_NOW });
    expect((await onlyRequest()).originHandoverId).toBeNull();
    expect(await db.$count(handover)).toBe(0);
  });

  it("inativo: é a de separação com só o setor ULD desligado, e o estado seguinte reativa o setor", async () => {
    const file = await seedState(db, "solicitacao-detalhe:inativo", {
      now: VISUAL_NOW,
    });
    const row = await onlyRequest();
    expect(file.request).toBe(row.id);
    expect(row.status).toBe("in_transit");
    expect(row.description).toBe(DETAIL_REQUESTS.separacao.description);
    const sectors = await db
      .select({ name: sector.name, active: sector.active })
      .from(sector);
    expect(sectors.filter((s) => !s.active).map((s) => s.name)).toEqual([
      "ULD",
    ]);
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    expect(await db.$count(sector, eq(sector.active, false))).toBe(0);
  });

  it("o --setor só muda o state.json: a solicitação continua no setor do vocabulário", async () => {
    const file = await seedState(db, "solicitacao-detalhe:separacao", {
      now: VISUAL_NOW,
      sector: "Operações",
    });
    expect(file.sector).toBe("Operações");
    expect((await onlyRequest()).sectorId).toBe(sectorOf("ULD"));
  });

  it("fora de ordem: o estado anterior não deixa itens, eventos, comentários nem passagem", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    await seedState(db, "solicitacao-detalhe:parada", { now: VISUAL_NOW });
    expect(await db.$count(request)).toBe(1);
    expect(await db.$count(requestItem)).toBe(1);
    expect(await db.$count(requestStatusEvent)).toBe(1);
    expect(await db.$count(requestComment)).toBe(0);
    expect(await db.$count(handover)).toBe(0);
    await seedState(db, "inicio:primeiro", { now: NOW });
    expect(await db.$count(request)).toBe(0);
    expect(await db.$count(requestItem)).toBe(0);
    expect(await db.$count(requestStatusEvent)).toBe(0);
    expect(await db.$count(requestComment)).toBe(0);
  });

  it("um relógio anterior a um instante do vocabulário lança e não apaga nada (a solicitação não nasce no futuro)", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    await expect(
      seedState(db, "solicitacao-detalhe:parada", {
        now: new Date("2026-11-20T12:00:00Z"),
      }),
    ).rejects.toThrow("anterior");
    expect((await onlyRequest()).description).toBe(
      DETAIL_REQUESTS.separacao.description,
    );
  });

  it("o nome antigo (solicitacao-completa) deixou de existir e lança sem apagar nada", async () => {
    await seedState(db, "solicitacao-detalhe:separacao", { now: VISUAL_NOW });
    await expect(
      seedState(db, "solicitacao-completa:separacao", { now: VISUAL_NOW }),
    ).rejects.toThrow("estado desconhecido: solicitacao-completa:separacao");
    expect(await db.$count(request)).toBe(1);
  });
});

```

- [ ] **Step 6: Rodar e ver falhar** — Run: `bunx vitest run test/visual/seed.test.ts` · Expected: FAIL: a lista de `STATES` diferente, "estado desconhecido: solicitacao-detalhe:separacao" (e os demais) em todo o bloco novo.

- [ ] **Step 7: Implementar o seed**

(a) Tire o arquivo e a configuração antigos (o `git rm` já deixa a remoção no índice):

```bash
git rm scripts/visual/seed/states/solicitacao-completa.ts scripts/visual/screens/solicitacao-completa.mjs
```

(b) Em `scripts/visual/seed/states/index.ts`, três edições.

O import (ordem alfabética: `passagens`, `solicitacao-detalhe`, `solicitacoes`). Troque

```ts
import { SOLICITACAO_COMPLETA_STATES } from "./solicitacao-completa";
```

por

```ts
import { SOLICITACAO_DETALHE_STATES } from "./solicitacao-detalhe";
```

O tipo do resultado. Troque

```ts
// Os seeders de lista não devolvem nada; os de detalhe (resumo e correção da Passagem de turno) devolvem o id da passagem
// que o par abre, e o `seedState` o grava no `state.json` como `handover` (o `{handover}` do caminho da tela).
// biome-ignore lint/suspicious/noConfusingVoidType: o seeder sem retorno e o que devolve o id são o mesmo tipo
type StateResult = void | { handover?: string };
```

por

```ts
// Os seeders de lista não devolvem nada; os de detalhe devolvem o id do que o par abre, e o `seedState` o grava no
// `state.json`: `handover` (resumo e correção da Passagem de turno) e `request` (a Solicitação completa), o `{handover}`
// e o `{request}` do caminho da tela.
// biome-ignore lint/suspicious/noConfusingVoidType: o seeder sem retorno e o que devolve o id são o mesmo tipo
type StateResult = void | { handover?: string; request?: string };
```

O registro e o acumulador. Troque

```ts
  ...prefixed("solicitacao-completa", SOLICITACAO_COMPLETA_STATES),
```

por

```ts
  ...prefixed("solicitacao-detalhe", SOLICITACAO_DETALHE_STATES),
```

e, em `seedState`, troque

```ts
  let produced: { handover?: string } = {};
```

por

```ts
  let produced: { handover?: string; request?: string } = {};
```

(`request: firstRequest?.id, ...produced` já deixa o `request` do estado vencer o da consulta.)

(c) Crie `scripts/visual/seed/states/solicitacao-detalhe.ts`:

```ts
// Estados visuais do detalhe da solicitação (handoff #5, a página, e #4 §8, o preview): uma solicitação por estado, a do
// vocabulário (`DETAIL_REQUESTS`), com itens, linha do tempo, comentários e a passagem de origem; `inativo` é a de
// separação com o setor ULD desligado. Pessoas e textos inventados. Cada estado devolve o id da solicitação que o par abre
// (o `request` do `state.json`, o `{request}` de `/solicitacoes/{request}`).
//
// Os instantes do vocabulário são absolutos (a página mostra "25/11/2026 às 09:56"). Só o `status_changed_at` é relativo
// ao `ctx.now`: 12:00 de São Paulo, `daysInStatus` dias antes de hoje. Com o relógio visual às 18:00, os "N dias neste
// status" (floor de 24 h) e a parada (mais de 72 h) dão o `dis` e o `dis >= 3` do protótipo mesmo com o relógio correndo
// até 17 h 59 min (o `solicitacoes:varias` faz o mesmo). Por isso ele não é o horário do último evento da linha do tempo.
import { and, eq } from "drizzle-orm";

import { item, shift } from "@/db/schema/catalog";
import { sector } from "@/db/schema/sectors";
import type { RequestStatus } from "@/lib/requestStatuses";

import {
  insertHandover,
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertRequestItem,
} from "../../../../test/fixtures";
import { DETAIL_REQUESTS, VISUAL_PEOPLE } from "../../vocabulary.mjs";
import {
  destinationIdByName,
  type PersonKey,
  type SeedDb,
  saoPauloDate,
  sectorIdByName,
  userIdByEmail,
} from "../world";
import type { StateContext, StateSeeder } from "./index";

const MINUTE_MS = 60 * 1000;
const STATUS_CLOCK = "12:00";
// A passagem de origem: entregue 30 min depois da criação da solicitação e confirmada 1 h depois.
const ORIGIN_DELIVERED_AFTER_MS = 30 * MINUTE_MS;
const ORIGIN_CONFIRMED_AFTER_MS = 60 * MINUTE_MS;

type DetailKey = keyof typeof DETAIL_REQUESTS;
type DetailSpec = (typeof DETAIL_REQUESTS)[DetailKey];

/** "2026-11-25 09:56" (hora de São Paulo, UTC−3 o ano todo desde 2019) como instante. Lança se a data não existe. */
export function detailInstant(stamp: string): Date {
  const instant = new Date(`${stamp.replace(" ", "T")}:00-03:00`);
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`data inválida no vocabulário: "${stamp}"`);
  }
  return instant;
}

async function peopleIds(db: SeedDb): Promise<Record<PersonKey, string>> {
  const users = {} as Record<PersonKey, string>;
  for (const key of Object.keys(VISUAL_PEOPLE) as PersonKey[]) {
    users[key] = await userIdByEmail(db, VISUAL_PEOPLE[key].email);
  }
  return users;
}

/** Os itens do setor, na ordem do vocabulário; a unidade do cadastro vira a da linha só durante a gravação do snapshot. */
async function addItems(
  db: SeedDb,
  requestId: string,
  sectorId: string,
  lines: DetailSpec["items"],
): Promise<void> {
  const catalog = await db
    .select({ id: item.id, name: item.name, unit: item.unit })
    .from(item)
    .where(eq(item.sectorId, sectorId));
  for (const line of lines) {
    const found = catalog.find((row) => row.name === line.name);
    if (!found) throw new Error(`o setor não tem o item ${line.name}`);
    const swap = found.unit !== line.unit;
    if (swap) {
      await db
        .update(item)
        .set({ unit: line.unit })
        .where(eq(item.id, found.id));
    }
    await insertRequestItem(db, {
      requestId,
      itemId: found.id,
      quantity: line.quantity,
    });
    if (swap) {
      await db
        .update(item)
        .set({ unit: found.unit })
        .where(eq(item.id, found.id));
    }
  }
}

async function seedOrigin(
  db: SeedDb,
  spec: DetailSpec,
  sectorId: string,
  users: Record<PersonKey, string>,
  createdAt: Date,
): Promise<string | undefined> {
  if (spec.origin === null) return undefined;
  const [turn] = await db
    .select({ id: shift.id })
    .from(shift)
    .where(and(eq(shift.sectorId, sectorId), eq(shift.name, spec.origin.shift)));
  if (!turn) {
    throw new Error(`o setor ${spec.sector} não tem o ${spec.origin.shift}`);
  }
  const deliveredAt = new Date(createdAt.getTime() + ORIGIN_DELIVERED_AFTER_MS);
  const created = await insertHandover(db, {
    sectorId,
    shiftId: turn.id,
    operationalDate: spec.origin.date,
    status: "confirmed",
    deliveredBy: users[spec.createdBy],
    deliveredAt,
    confirmedBy: users.ana,
    confirmedAt: new Date(deliveredAt.getTime() + ORIGIN_CONFIRMED_AFTER_MS),
    shiftNameSnapshot: spec.origin.shift,
  });
  return created.id;
}

async function seedDetail(
  db: SeedDb,
  ctx: StateContext,
  key: DetailKey,
): Promise<{ request: string }> {
  const spec = DETAIL_REQUESTS[key];
  const users = await peopleIds(db);
  const sectorId = await sectorIdByName(db, spec.sector);
  const createdAt = detailInstant(spec.createdAt);
  const noon = detailInstant(
    `${saoPauloDate(ctx.now, -spec.daysInStatus)} ${STATUS_CLOCK}`,
  );
  const statusChangedAt = noon.getTime() < createdAt.getTime() ? createdAt : noon;

  const instants = [
    createdAt,
    statusChangedAt,
    ...spec.events.map((event) => detailInstant(event.at)),
    ...spec.comments.map((comment) => detailInstant(comment.at)),
  ];
  const latest = Math.max(...instants.map((instant) => instant.getTime()));
  if (latest > ctx.now.getTime() - MINUTE_MS) {
    throw new Error(
      `o relógio do estado (${ctx.now.toISOString()}) é anterior a ${new Date(latest).toISOString()}: a solicitação não nasce no futuro (use o relógio visual, 27/11/2026 18:00)`,
    );
  }

  let destinationInput: { destinationId: string } | { destinationOther: string };
  if (spec.destination !== null) {
    destinationInput = {
      destinationId: await destinationIdByName(db, spec.destination),
    };
  } else if (spec.destinationOther !== null) {
    destinationInput = { destinationOther: spec.destinationOther };
  } else {
    throw new Error("a solicitação precisa de um destino");
  }

  const originHandoverId = await seedOrigin(db, spec, sectorId, users, createdAt);
  // Sem `events` da fixture: ela exige `status_changed_at = created_at` para "requested"; a linha do tempo vai à mão.
  const created = await insertRequest(db, {
    sectorId,
    createdBy: users[spec.createdBy],
    ...destinationInput,
    description: spec.description,
    status: spec.status,
    createdAt,
    statusChangedAt,
    ...(originHandoverId === undefined ? {} : { originHandoverId }),
    events: false,
  });

  await insertRequestEvent(db, {
    requestId: created.id,
    fromStatus: null,
    toStatus: "requested",
    changedBy: users[spec.createdBy],
    changedAt: createdAt,
  });
  let previous: RequestStatus = "requested";
  for (const event of spec.events) {
    const at = detailInstant(event.at);
    const moved = await insertRequestEvent(db, {
      requestId: created.id,
      fromStatus: previous,
      toStatus: event.to,
      changedBy: users[event.by],
      changedAt: at,
    });
    previous = event.to;
    // O motivo do cancelamento é um comentário ligado ao evento (nunca se apaga).
    if (event.reason !== undefined) {
      await insertRequestComment(db, {
        requestId: created.id,
        authorId: users[event.by],
        body: event.reason,
        createdAt: at,
        statusEventId: moved.id,
      });
    }
  }

  await addItems(db, created.id, sectorId, spec.items);
  for (const comment of spec.comments) {
    await insertRequestComment(db, {
      requestId: created.id,
      authorId: users[comment.by],
      body: comment.body,
      createdAt: detailInstant(comment.at),
    });
  }
  return { request: created.id };
}

const separacao: StateSeeder = (db, ctx) => seedDetail(db, ctx, "separacao");
const parada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "parada");
const entregue: StateSeeder = (db, ctx) => seedDetail(db, ctx, "entregue");
const cancelada: StateSeeder = (db, ctx) => seedDetail(db, ctx, "cancelada");

// A de separação com o setor ULD desligado: sem Mudar status, sem compositor e sem "Apagar" (o `resetVariable` o reativa).
const inativo: StateSeeder = async (db, ctx) => {
  const result = await seedDetail(db, ctx, "separacao");
  const sectorId = await sectorIdByName(db, DETAIL_REQUESTS.separacao.sector);
  await db.update(sector).set({ active: false }).where(eq(sector.id, sectorId));
  return result;
};

export const SOLICITACAO_DETALHE_STATES: Record<string, StateSeeder> = {
  separacao,
  parada,
  entregue,
  cancelada,
  inativo,
};
```

- [ ] **Step 8: Rodar e ver passar** — Run: `bunx vitest run test/visual/seed.test.ts` · Expected: PASS (o arquivo é o mais pesado de `test/visual`: um processo por vez). Se um caso falhar, leia antes de mexer: "o relógio do estado… é anterior" aponta o instante do vocabulário que passou do `now`; "violates check constraint request_status_changed_after_created" aponta o `statusChangedAt` antes da criação (o `max` com `createdAt` deveria impedir); uma diferença só na ordem dos itens aponta o cadastro (`sortOrder`) contra a ordem do vocabulário.

- [ ] **Step 9: Escrever o teste da configuração de tela (falha)**

Em `test/visual/screens.test.ts`, acrescente o import (entre `provas` e `solicitacoes`, ordem alfabética):

```ts
import solicitacaoDetalhe from "../../scripts/visual/screens/solicitacao-detalhe.mjs";
```

e o bloco no **fim** do arquivo (o `parses` e o `STATES` já existem lá em cima):

```ts
describe("screens/solicitacao-detalhe.mjs (handoff #5 e #4 §8, spec §10.2)", () => {
  type Step = {
    kind: string;
    target?: { role?: string; name?: string; css?: string };
    value?: string;
    key?: string;
  };
  const config = solicitacaoDetalhe.states;
  const states = Object.entries(config);
  const appSteps = (name: string) =>
    (config[name]?.steps?.app ?? []) as Step[];
  const protoSteps = (name: string) =>
    (config[name]?.steps?.proto ?? []) as Step[];

  // 13 telas por tema, mais as larguras de 1200 e 1100 e a sidebar recolhida.
  const SCREENS = [
    "separacao-admin",
    "separacao-colega",
    "inativo-admin",
    "parada-admin",
    "entregue-admin",
    "cancelada-admin",
    "dialogo-cancelar",
    "dialogo-cancelar-erro",
    "dialogo-apagar",
    "compositor-digitando",
    "preview-quadro",
    "preview-lista",
    "preview-cancelar",
  ];
  const EXTRA = [
    "separacao-admin-escuro-1200",
    "separacao-admin-claro-1200",
    "cancelada-admin-escuro-1200",
    "cancelada-admin-claro-1200",
    "separacao-admin-escuro-1100",
    "separacao-admin-claro-1100",
    "sidebar-recolhida-separacao-escuro",
  ];
  const themed = (name: string) => /-(escuro|claro)(-\d+)?$/.test(name);

  it("é válida e tem os 33 estados: 13 por tema, as larguras de 1200 e 1100 e a sidebar recolhida", () => {
    expect(validateScreen(solicitacaoDetalhe)).toEqual([]);
    expect(Object.keys(config).sort()).toEqual(
      [
        ...SCREENS.flatMap((screen) => [`${screen}-escuro`, `${screen}-claro`]),
        ...EXTRA,
      ].sort(),
    );
    expect(states).toHaveLength(33);
  });

  it("cada semente existe em STATES: a página usa solicitacao-detalhe:*, o preview e as lista usam solicitacoes:varias", () => {
    for (const [name, state] of states) {
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
    const SEEDS: Record<string, string> = {
      "separacao-admin": "solicitacao-detalhe:separacao",
      "separacao-colega": "solicitacao-detalhe:separacao",
      "inativo-admin": "solicitacao-detalhe:inativo",
      "parada-admin": "solicitacao-detalhe:parada",
      "entregue-admin": "solicitacao-detalhe:entregue",
      "cancelada-admin": "solicitacao-detalhe:cancelada",
      "dialogo-cancelar": "solicitacao-detalhe:separacao",
      "dialogo-cancelar-erro": "solicitacao-detalhe:separacao",
      "dialogo-apagar": "solicitacao-detalhe:separacao",
      "compositor-digitando": "solicitacao-detalhe:separacao",
      "preview-quadro": "solicitacoes:varias",
      "preview-lista": "solicitacoes:varias",
      "preview-cancelar": "solicitacoes:varias",
    };
    for (const [screen, seed] of Object.entries(SEEDS)) {
      for (const theme of ["escuro", "claro"]) {
        expect(config[`${screen}-${theme}`]?.seed, `${screen}-${theme}`).toBe(
          seed,
        );
      }
    }
    expect(config["cancelada-admin-escuro-1200"]?.seed).toBe(
      "solicitacao-detalhe:cancelada",
    );
    expect(config["separacao-admin-claro-1100"]?.seed).toBe(
      "solicitacao-detalhe:separacao",
    );
  });

  it("o tema do estado é o do sufixo, e a cópia do protótipo é a do mesmo tema", () => {
    for (const [name, state] of states) {
      expect(themed(name), name).toBe(true);
      const dark = name.includes("-escuro");
      expect(state.theme, name).toBe(dark ? "dark" : "light");
      expect(state.proto, name).toMatch(dark ? /-escuro$/ : /-claro$/);
    }
  });

  it("usa as doze cópias da página e só as duas do admin da E para o preview", () => {
    expect(new Set(states.map(([, state]) => state.proto))).toEqual(
      new Set([
        "separacao-admin-escuro",
        "separacao-admin-claro",
        "separacao-colega-escuro",
        "separacao-colega-claro",
        "inativo-admin-escuro",
        "inativo-admin-claro",
        "parada-admin-escuro",
        "parada-admin-claro",
        "entregue-admin-escuro",
        "entregue-admin-claro",
        "cancelada-admin-escuro",
        "cancelada-admin-claro",
        "varias-admin-escuro",
        "varias-admin-claro",
      ]),
    );
  });

  it("a página abre /solicitacoes/{request} (a Ana; a Carla no colega) e o preview abre a lista do setor, sempre com a Ana", () => {
    for (const [name, state] of states) {
      const preview = name.startsWith("preview-");
      expect(state.path, name).toBe(
        preview ? "/solicitacoes?setor={setor}" : "/solicitacoes/{request}",
      );
      expect(state.person, name).toBe(
        name.startsWith("separacao-colega") ? "carla" : "ana",
      );
    }
  });

  it("nenhum estado de lista usa {request} (só a semente do detalhe devolve o id)", () => {
    for (const [name, state] of states) {
      if (state.path.includes("{request}")) {
        expect(state.seed, name).toMatch(/^solicitacao-detalhe:/);
      }
    }
  });

  it("as larguras: 1200 e 1100 só em separação e cancelada (1200) e separação (1100); o preview do Quadro é 1440 e o da Lista 390", () => {
    expect(
      states
        .filter(([, state]) => state.sizes?.includes(1200))
        .map(([n]) => n)
        .sort(),
    ).toEqual([
      "cancelada-admin-claro-1200",
      "cancelada-admin-escuro-1200",
      "separacao-admin-claro-1200",
      "separacao-admin-escuro-1200",
    ]);
    expect(
      states
        .filter(([, state]) => state.sizes?.includes(1100))
        .map(([n]) => n)
        .sort(),
    ).toEqual(["separacao-admin-claro-1100", "separacao-admin-escuro-1100"]);
    for (const name of [
      "separacao-admin-escuro-1200",
      "separacao-admin-escuro-1100",
    ]) {
      expect(config[name]?.sizes, name).toHaveLength(1);
    }
    for (const theme of ["escuro", "claro"]) {
      expect(config[`preview-quadro-${theme}`]?.sizes).toEqual([1440]);
      expect(config[`preview-lista-${theme}`]?.sizes).toEqual([390]);
      expect(config[`preview-cancelar-${theme}`]?.sizes).toBeUndefined();
      expect(config[`separacao-admin-${theme}`]?.sizes).toBeUndefined();
    }
  });

  it("separação, colega e inativo: o app mostra os 7 comentários e o protótipo clica Ver comentários anteriores; a equivalência está declarada", () => {
    for (const theme of ["escuro", "claro"]) {
      for (const screen of [
        "separacao-admin",
        "separacao-colega",
        "inativo-admin",
      ]) {
        const name = `${screen}-${theme}`;
        expect(appSteps(name), name).toEqual([]);
        expect(protoSteps(name)[0], name).toEqual({
          kind: "click",
          target: {
            role: "button",
            name: "Ver comentários anteriores",
            exact: true,
          },
        });
        expect(config[name]?.equivalence, name).toBeTruthy();
      }
    }
    for (const name of [
      "separacao-admin-escuro-1200",
      "separacao-admin-claro-1100",
      "cancelada-admin-claro-1200",
    ]) {
      const expanded = name.startsWith("separacao");
      expect(protoSteps(name).length > 0, name).toBe(expanded);
      expect(Boolean(config[name]?.equivalence), name).toBe(expanded);
    }
  });

  it("parada, entregue e cancelada: sem passo nem equivalência (1 comentário ou nenhum: os dois lados mostram tudo)", () => {
    for (const theme of ["escuro", "claro"]) {
      for (const screen of ["parada-admin", "entregue-admin", "cancelada-admin"]) {
        const name = `${screen}-${theme}`;
        expect(appSteps(name), name).toEqual([]);
        expect(protoSteps(name), name).toEqual([]);
        expect(config[name]?.equivalence, name).toBeUndefined();
      }
    }
  });

  it("dialogo-cancelar: os dois lados clicam em Cancelar solicitação; o erro confirma vazio pelo botão de dentro do diálogo", () => {
    for (const theme of ["escuro", "claro"]) {
      const open = `dialogo-cancelar-${theme}`;
      const cancel = {
        kind: "click",
        target: { role: "button", name: "Cancelar solicitação", exact: true },
      };
      expect(appSteps(open)[0]).toEqual(cancel);
      expect(protoSteps(open)[0]).toEqual(cancel);
      expect(config[open]?.viewportOnly).toBe(true);
      expect(config[open]?.equivalence).toBeUndefined();

      const error = `dialogo-cancelar-erro-${theme}`;
      for (const steps of [appSteps(error), protoSteps(error)]) {
        expect(steps[0]).toEqual(cancel);
        const confirm = steps.find((step) => step.target?.css !== undefined);
        // O botão de dentro do diálogo, não o da página (os dois se chamam Cancelar solicitação).
        expect(confirm?.target?.css).toContain('[role="dialog"]');
        expect(confirm?.target?.css).toContain("Cancelar solicitação");
      }
      expect(config[error]?.equivalence).toBeUndefined();
    }
  });

  it("dialogo-apagar: os dois lados clicam no Apagar do comentário da Ana de 26/11 às 11:48 (pelo prefixo e o fim do rótulo, que a vírgula e o 'às' não mudam); o protótipo expande antes", () => {
    for (const theme of ["escuro", "claro"]) {
      const name = `dialogo-apagar-${theme}`;
      const apagar = appSteps(name).find((step) => step.kind === "click");
      const protoApagar = protoSteps(name).filter(
        (step) => step.kind === "click",
      );
      expect(apagar?.target?.css).toContain("Apagar comentário de 26/11/2026");
      expect(apagar?.target?.css).toContain('$="11:48"');
      expect(protoApagar).toHaveLength(2);
      expect(protoApagar[0]?.target).toEqual({
        role: "button",
        name: "Ver comentários anteriores",
        exact: true,
      });
      expect(protoApagar[1]).toEqual(apagar);
      expect(config[name]?.viewportOnly).toBe(true);
      expect(config[name]?.equivalence).toBeUndefined();
    }
  });

  it("compositor-digitando: os dois lados digitam o mesmo texto do vocabulário no compositor e saem do campo com Tab (o protótipo só confirma no change)", () => {
    for (const theme of ["escuro", "claro"]) {
      const name = `compositor-digitando-${theme}`;
      const fill = (steps: Step[]) =>
        steps.find((step) => step.kind === "fill");
      expect(fill(appSteps(name))).toEqual(fill(protoSteps(name)));
      expect(fill(appSteps(name))?.value).toBe("Pode deixar no box 2, por favor.");
      expect(fill(appSteps(name))?.target?.css).toContain(
        "Escreva para a equipe do setor",
      );
      for (const steps of [appSteps(name), protoSteps(name)]) {
        expect(
          steps.some((step) => step.kind === "press" && step.key === "Tab"),
        ).toBe(true);
      }
      expect(protoSteps(name)[0]?.target?.name).toBe(
        "Ver comentários anteriores",
      );
      expect(config[name]?.equivalence).toBeUndefined();
    }
  });

  it("o preview abre pelo primeiro cartão (Quadro) ou pela primeira linha (Lista); só a janela; o cancelar inline é o clique seguinte nos dois lados", () => {
    for (const theme of ["escuro", "claro"]) {
      for (const screen of ["preview-quadro", "preview-lista", "preview-cancelar"]) {
        const name = `${screen}-${theme}`;
        expect(config[name]?.viewportOnly, name).toBe(true);
        expect(config[name]?.equivalence, name).toBeUndefined();
        const [openApp] = appSteps(name);
        const [openProto] = protoSteps(name);
        expect(openApp?.kind, name).toBe("click");
        expect(openApp?.target?.css, name).toContain("request-card-link");
        expect(openApp?.target?.css, name).toContain("request-list-row");
        expect(openProto?.kind, name).toBe("click");
        expect(openProto?.target?.css, name).toContain("section[aria-label]");
      }
      const cancel = "preview-cancelar";
      const click = (steps: Step[]) =>
        steps.filter((step) => step.kind === "click");
      expect(click(appSteps(`${cancel}-${theme}`))[1]?.target).toEqual({
        role: "button",
        name: "Cancelar solicitação",
        exact: true,
      });
      expect(click(protoSteps(`${cancel}-${theme}`))[1]?.target).toEqual({
        role: "button",
        name: "Cancelar solicitação",
        exact: true,
      });
      expect(click(appSteps(`preview-quadro-${theme}`))).toHaveLength(1);
    }
  });

  it("a sidebar recolhida: só 1440, o botão tem um nome em cada lado e o protótipo também expande os comentários", () => {
    const name = "sidebar-recolhida-separacao-escuro";
    expect(config[name]?.sizes).toEqual([1440]);
    expect(appSteps(name)[0]?.target).toEqual({
      role: "button",
      name: "Alternar menu",
    });
    expect(
      protoSteps(name).find((step) => step.target?.name === "Alternar barra lateral")
        ?.target,
    ).toEqual({ role: "button", name: "Alternar barra lateral" });
    expect(config[name]?.equivalence).toBeUndefined();
  });

  it("as máscaras são JavaScript que o navegador lê e a tela espera o <main>", () => {
    expect(parses(solicitacaoDetalhe.masks ?? "")).toBe(true);
    expect(solicitacaoDetalhe.ready).toBe("main");
  });

  it("a configuração antiga da PR #13 (solicitacao-completa) saiu da pasta", () => {
    expect(SCREEN_FILES).not.toContain("solicitacao-completa.mjs");
    expect(SCREEN_FILES).toContain("solicitacao-detalhe.mjs");
  });
});
```

- [ ] **Step 10: Rodar e ver falhar** — Run: `bunx vitest run test/visual/screens.test.ts` · Expected: FAIL com "Failed to resolve import ../../scripts/visual/screens/solicitacao-detalhe.mjs" (a configuração ainda não existe; o `solicitacao-completa.mjs` já foi para o `git rm` no Step 7).

- [ ] **Step 11: Promover a configuração de tela**

Crie `scripts/visual/screens/solicitacao-detalhe.mjs` (promovida do rascunho `.git/sdd/visual-solicitacao-detalhe/screen.mjs`; os estados são os da spec §10.2):

```js
// Configuração das telas Solicitação completa (handoff #5) e Preview da solicitação (handoff #4 §8), refeitas: pares do
// protótipo com pessoas e textos inventados. As cópias da página são `proto/<solicitação>-<perfil>-<tema>.html` (fora do
// git, feitas pelo proto.mjs com o proto.config.mjs da branch; as quatro solicitações são as de `DETAIL_REQUESTS`); as do
// preview são as da E (`varias-admin-<tema>`, copiadas para a mesma pasta: o `protoDir` não sobe de pasta). O relógio
// visual (`bun run visual:app`) parte de 27/11/2026 18:00, o dia que o protótipo congela.
//
// A página abre pela URL `/solicitacoes/{request}` (o `request` do state.json do seed `solicitacao-detalhe:*`); o
// preview abre pelo clique no primeiro cartão do Quadro (1440) ou na primeira linha da Lista (390) de `solicitacoes:varias`.
//
// Os dois lados falam com nomes diferentes: o app mostra os 7 comentários da separação (o limite é 50) e o protótipo abre
// com 4 e expande no clique de "Ver comentários anteriores"; o rótulo do "Apagar" é "…26/11/2026, 11:48" no app e
// "…26/11/2026 às 11:48" no protótipo (o alvo é o prefixo e o fim); o botão "Cancelar solicitação" da página e o de dentro
// do diálogo têm o mesmo nome (o de dentro se acha pelo `[role="dialog"]`); a sidebar tem um nome em cada lado. Onde só um
// lado clica, a `equivalence` diz como o outro chega ao mesmo estado.
//
// A simulação de medida dos 44px do celular (T7) não entra: o passe de pixel (C4) decide por estado se precisa, e o desvio
// fica declarado no pixel.md.
import { REQUEST_COMMENTS } from "../vocabulary.mjs";

/** @typedef {{ suffix: "escuro" | "claro", theme: "dark" | "light" }} Look */

/** @type {readonly Look[]} */
const LOOKS = [
  { suffix: "escuro", theme: "dark" },
  { suffix: "claro", theme: "light" },
];

const PAGE = "/solicitacoes/{request}";
const LIST = "/solicitacoes?setor={setor}";

/** @param {number} ms */
const wait = (ms) => ({ kind: "wait", ms });
/** @param {import("../screen.mjs").Target} target */
const click = (target) => ({ kind: "click", target });
/** @param {string} name */
const button = (name) => click({ role: "button", name, exact: true });

// O protótipo mostra 4 comentários e expande no clique; o app já mostra os 7.
const EARLIER = [button("Ver comentários anteriores"), wait(700)];
const EXPANDED_EQUIVALENCE =
  "o app lista os 7 comentários (o limite é 50); o protótipo abre com 4 e o passo clica em Ver comentários anteriores para mostrar os 7";

const OPEN_CANCEL = [button("Cancelar solicitação"), wait(900)];
// O botão de dentro do diálogo: o da página se chama igual e vem antes no DOM.
const CONFIRM_CANCEL = [
  click({ css: '[role="dialog"] button:text-is("Cancelar solicitação")' }),
  wait(700),
];
// O "Apagar" do último comentário (Ana, 26/11/2026 11:48). O rótulo muda a vírgula do app pelo "às" do protótipo.
const DELETE_LAST = [
  click({
    css: '[aria-label^="Apagar comentário de 26/11/2026"][aria-label$="11:48"]',
  }),
  wait(900),
];
const COMPOSER = {
  css: 'textarea[placeholder="Escreva para a equipe do setor"]',
};
// O protótipo só confirma o texto no `change` (ao sair do campo): os dois lados saem com Tab.
const TYPE_COMMENT = [
  {
    kind: "fill",
    target: COMPOSER,
    value: REQUEST_COMMENTS[1] ?? "",
  },
  { kind: "press", key: "Tab" },
  wait(500),
];

// O preview: o primeiro cartão do Quadro (1440) ou a primeira linha da Lista (390). No app o clique cai no link da
// descrição (o link esticado cobre o cartão); no protótipo, no texto da descrição (o `onClick` é do `<li>`).
const APP_OPEN_PREVIEW = click({
  css: '[data-slot="request-card-link"], [data-slot="request-list-row"] a:not([aria-label])',
});
const PROTO_OPEN_PREVIEW = click({ css: "section[aria-label] ul > li p" });

/**
 * A página `/solicitacoes/{request}` com a solicitação do estado `seed`; a cópia do protótipo é a mesma solicitação.
 * @param {string} seed  "separacao" | "parada" | "entregue" | "cancelada" | "inativo"
 * @param {"admin" | "colega"} profile
 * @param {Look} look
 * @param {Partial<import("../screen.mjs").StateConfig>} [extra]
 * @returns {import("../screen.mjs").StateConfig}
 */
function page(seed, profile, look, extra = {}) {
  return {
    seed: `solicitacao-detalhe:${seed}`,
    person: profile === "colega" ? "carla" : "ana",
    theme: look.theme,
    path: PAGE,
    proto: `${seed}-${profile}-${look.suffix}`,
    ...extra,
  };
}

/**
 * O preview aberto sobre o Quadro ou a Lista do ULD (o seed da E, 76 solicitações) com a cópia da E.
 * @param {Look} look
 * @param {Partial<import("../screen.mjs").StateConfig>} extra
 * @returns {import("../screen.mjs").StateConfig}
 */
function preview(look, extra) {
  return {
    seed: "solicitacoes:varias",
    person: "ana",
    theme: look.theme,
    path: LIST,
    proto: `varias-admin-${look.suffix}`,
    viewportOnly: true,
    ...extra,
  };
}

// As máscaras (nos dois lados, a união): a sidebar do shell, as imagens (os avatares são por rota no app e data URI no
// protótipo) e o cabeçalho do shell (76px). O `aside` só conta se encosta na borda esquerda.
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
  const expanded = { steps: { proto: EARLIER }, equivalence: EXPANDED_EQUIVALENCE };

  // A página (1440 e 390): a de separação (a Ana e a Carla) e a inativa mostram os 7 comentários; as outras, 1 ou nenhum.
  add("separacao-admin", page("separacao", "admin", look, expanded));
  add("separacao-colega", page("separacao", "colega", look, expanded));
  add("inativo-admin", page("inativo", "admin", look, expanded));
  add("parada-admin", page("parada", "admin", look));
  add("entregue-admin", page("entregue", "admin", look));
  add("cancelada-admin", page("cancelada", "admin", look));

  // Os diálogos e o compositor, sobre a de separação. Os dois lados clicam (ou digitam): nada de equivalência.
  add(
    "dialogo-cancelar",
    page("separacao", "admin", look, {
      viewportOnly: true,
      steps: { app: OPEN_CANCEL, proto: OPEN_CANCEL },
    }),
  );
  add(
    "dialogo-cancelar-erro",
    page("separacao", "admin", look, {
      viewportOnly: true,
      steps: {
        app: [...OPEN_CANCEL, ...CONFIRM_CANCEL],
        proto: [...OPEN_CANCEL, ...CONFIRM_CANCEL],
      },
    }),
  );
  add(
    "dialogo-apagar",
    page("separacao", "admin", look, {
      viewportOnly: true,
      steps: { app: DELETE_LAST, proto: [...EARLIER, ...DELETE_LAST] },
    }),
  );
  add(
    "compositor-digitando",
    page("separacao", "admin", look, {
      steps: { app: TYPE_COMMENT, proto: [...EARLIER, ...TYPE_COMMENT] },
    }),
  );

  // O preview (README #4 §8): o clique abre o painel (soft navigation no app: espera a resposta e a entrada).
  const OPEN_APP = [APP_OPEN_PREVIEW, wait(1500)];
  const OPEN_PROTO = [PROTO_OPEN_PREVIEW, wait(1200)];
  add(
    "preview-quadro",
    preview(look, { sizes: [1440], steps: { app: OPEN_APP, proto: OPEN_PROTO } }),
  );
  add(
    "preview-lista",
    preview(look, { sizes: [390], steps: { app: OPEN_APP, proto: OPEN_PROTO } }),
  );
  // O cancelamento inline do preview: o bloco `--danger` no lugar dos botões (nos dois tamanhos).
  add(
    "preview-cancelar",
    preview(look, {
      steps: {
        app: [...OPEN_APP, button("Cancelar solicitação"), wait(700)],
        proto: [...OPEN_PROTO, button("Cancelar solicitação"), wait(700)],
      },
    }),
  );

  // 1200 (SF-E22: área útil 920, uma coluna e o h1 de 60) em separação e cancelada; 1100 (área útil 820, h1 de 48) em
  // separação. O tema vem antes da largura no nome, como o 1280 de Solicitações.
  states[`separacao-admin-${look.suffix}-1200`] = page(
    "separacao",
    "admin",
    look,
    { sizes: [1200], ...expanded },
  );
  states[`cancelada-admin-${look.suffix}-1200`] = page(
    "cancelada",
    "admin",
    look,
    { sizes: [1200] },
  );
  states[`separacao-admin-${look.suffix}-1100`] = page(
    "separacao",
    "admin",
    look,
    { sizes: [1100], ...expanded },
  );
}

// A sidebar recolhida: a área útil cresce e a página muda de corte; o botão tem um nome em cada lado, e o protótipo
// também expande os comentários (os dois lados clicam: sem equivalência).
states["sidebar-recolhida-separacao-escuro"] = page(
  "separacao",
  "admin",
  /** @type {Look} */ (LOOKS[0]),
  {
    sizes: [1440],
    steps: {
      app: [
        click({ role: "button", name: "Alternar menu" }),
        wait(900),
      ],
      proto: [
        ...EARLIER,
        click({ role: "button", name: "Alternar barra lateral" }),
        wait(900),
      ],
    },
  },
);

/** @type {import("../screen.mjs").ScreenConfig} */
const solicitacaoDetalhe = {
  name: "solicitacao-detalhe",
  ready: "main",
  masks: `(${masks})()`,
  states,
};

export default solicitacaoDetalhe;
```

- [ ] **Step 12: Rodar e ver passar** — Run: `bunx vitest run test/visual/screens.test.ts` · Expected: PASS (o bloco que lê a pasta inteira valida o `solicitacao-detalhe.mjs` pelo nome do arquivo e confere cada semente em `STATES`; o bloco novo confere os 33 estados). Se o `validateScreen` acusar "equivalence só vale quando um lado só tem passos que interagem", é um estado com os dois lados fazendo passos e `equivalence` junto (só `separacao-*`, `inativo-admin` e os 1200/1100 de separação têm os dois: lado a lado só o do protótipo).

- [ ] **Step 13: Tipos, lint e os arquivos tocados** — Run: `bun run check-types && bun run lint && bunx vitest run test/visual/vocabulary.test.ts test/visual/screens.test.ts test/visual/screen.test.ts` e, depois, sozinho: `bunx vitest run test/visual/seed.test.ts` · Expected: verde. Se o Biome reclamar só de formatação (as linhas longas dos `css` e do `equivalence` no `.mjs`, a ordem dos imports), rode `bun run format` e confira o `git diff`. Confira que nada ficou apontando para os nomes antigos: `grep -rn "solicitacao-completa\|completeRequest\|SOLICITACAO_COMPLETA" scripts test src e2e` não devolve nada (os documentos `docs/`, `.context/` e `memory.md` citam o nome antigo como história; o controlador os atualiza no C7).

- [ ] **Step 14: Preparar as cópias do protótipo (fora do git; o controlador roda, a tarefa registra no relatório)**

Nada disto entra no commit. A ordem dos itens da "Em separação" no protótipo é a do handoff (Cinta antes do Stretch); o app lista pela ordem do cadastro (Rede, Stretch, Cinta). Em `.git/sdd/visual-solicitacao-detalhe/proto.config.mjs`, no `DETAIL_EXAMPLES["Em separação"]`, troque

```js
    items: [
      ["Rede de proteção", 12, "unidade"],
      ["Cinta azul", 4, "unidade"],
      ["Stretch", 2, "rolo"],
    ],
```

por

```js
    items: [
      ["Rede de proteção", 12, "unidade"],
      ["Stretch", 2, "rolo"],
      ["Cinta azul", 4, "unidade"],
    ],
```

Regere as 12 cópias da página e, **depois** (o gerador reescreve a pasta), copie para a mesma pasta as duas cópias da E que o preview usa (o `support.js` das duas pastas é o mesmo arquivo, mesmo SHA-1; o `protoDir` do `validateScreen` não aceita `..`):

```bash
bun run visual:proto --config=.git/sdd/visual-solicitacao-detalhe/proto.config.mjs
cp .git/sdd/visual-solicitacoes/proto/varias-admin-escuro.html .git/sdd/visual-solicitacoes/proto/varias-admin-claro.html .git/sdd/visual-solicitacao-detalhe/proto/
bun run visual:names --file=.git/sdd/visual-solicitacao-detalhe/proto/separacao-admin-escuro.html
```

Expected: o `visual:proto` imprime as 12 cópias sem termo da lista; o `visual:names` sai com código 0. Cheque a mão: `grep -c "Cinta azul" .git/sdd/visual-solicitacao-detalhe/proto/separacao-admin-escuro.html` vê as duas ordens já trocadas (o `EX` é um bloco só).

- [ ] **Step 15: Commit** — Mensagem gravada com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-19.txt`:

```text
chore(visual): seed e configuração de tela da Solicitação completa refeita

O vocabulário ganha as quatro solicitações do detalhe (DETAIL_REQUESTS) e
perde o completeRequest. Os estados solicitacao-detalhe:* (separacao,
parada, entregue, cancelada e inativo) as gravam com itens, linha do
tempo, comentários e a passagem de origem, e devolvem o id para o
caminho /solicitacoes/{request}. O status_changed_at é ao meio-dia, dias
antes de hoje, para os dias no status e a parada darem o valor do
protótipo mesmo com o relógio correndo.

A configuração de tela solicitacao-detalhe sai do rascunho com 33 estados
(a página, os diálogos, o compositor, o preview do Quadro e da Lista com o
cancelamento inline, as larguras de 1200 e 1100 e a sidebar recolhida) e
substitui a solicitacao-completa da PR #13.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add scripts/visual/vocabulary.mjs scripts/visual/seed/states/index.ts scripts/visual/seed/states/solicitacao-detalhe.ts scripts/visual/screens/solicitacao-detalhe.mjs test/visual/vocabulary.test.ts test/visual/seed.test.ts test/visual/screens.test.ts && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-19.txt` (as duas remoções do Step 7 já estão no índice pelo `git rm`; confira com `git status --short` que só estes arquivos entram).

---

### Task 20: E2E da Solicitação completa, do preview e do Dialog global

**Spec:** §9, §7, §8, SF-E8, SF-E12, SF-E13, SF-E14, SF-E15, SF-E16, SF-E17, SF-E19, SF-E24, SF-D1 · **Redator:** R11 · **Depende de:** T13, T15, T17, T18, T19

O E2E roda contra o app já pronto (as tarefas 1 a 19 estão no código), então não existe "teste vermelho" para os cenários novos: o
vermelho desta tarefa é o `(b)` de hoje, que ainda abre o diálogo de cancelar dentro do painel e falha no código novo. Cada
cenário novo é escrito, rodado e tem que passar de primeira; **um cenário que reprova denuncia defeito de uma tarefa anterior:
corrija na tarefa de origem (ou numa correção `fix` própria), nunca afrouxe a asserção.** Prova de cor, foco, tamanho e posição
é por estilo computado (o Vitest, sem o CSS do Tailwind, só prova comportamento).

Escopo dos arquivos e dos cenários:

- `e2e/solicitacoes.spec.ts`: o `(b)` (preview) e o `(d)` (cancelar na página) reescritos; novos `(z)` a `(ai)`.
- `e2e/cadastros.spec.ts`: o `(c)` ganha a prova do botão suave do admin (SC-D4) e do rodapé de 48; novos `(g)` (EditDialog) e `(h)` (link
  de nova senha). Os nomes de hoje (`Editar setor`, `Editar {setor}`, `Salvar alterações`, `Desativar`, `Voltar`, `Link de nova senha`)
  continuam sendo o que o teste procura: é a prova de que o Dialog global não mudou nenhum nome.
- `e2e/touch-targets.spec.ts`: um teste novo (página, cancelar por diálogo, preview, cancelamento inline, "Apagar comentário?" a 390).
- `e2e/hydration.spec.ts`: três testes novos (a página a 1440, a página a 390 com a sessão larga e o preview aberto a 1440 e a 390).
- `e2e/helpers.ts`: `seedComments` e `seedTimelineEvents`.

Nenhum componente muda: não há entrada no `ui-registry.md` nesta tarefa.

**Files:**
- Modify: `e2e/helpers.ts` (`seedComments`, `seedTimelineEvents`)
- Modify: `e2e/solicitacoes.spec.ts` (imports; `signUpOperator` devolve o e-mail; `(b)` e `(d)` reescritos; novos `(z)` a `(ai)` e o apoio deles)
- Modify: `e2e/cadastros.spec.ts` (o `(c)` e dois testes novos)
- Modify: `e2e/touch-targets.spec.ts` (um teste novo)
- Modify: `e2e/hydration.spec.ts` (três testes novos)
- Test: os próprios arquivos acima (são testes)

**Interfaces:**
- Consumes (já no código, das tarefas anteriores; só por nome acessível, papel, `data-slot` e estilo computado):
  - página (T10, T11, T13, T15): `h1` "Solicitação para {destino}"; `h2` "Mudar status", "Dados" (`sr-only`), "Itens", "Linha do tempo",
    "Comentários (N)" dentro de cartões `panel` (raio 30, `order` no celular); a lateral é o ancestral `position: sticky` do `h2` "Mudar status";
    `[id="comentarios"]`; link "Ver comentários anteriores" com `?comentarios=N#comentarios`; `[data-slot="timeline-step"]` (T5, já existe);
  - "Mover para {status}", "Cancelar solicitação" (gatilho na página; troca por bloco inline no preview), "Voltar", campo
    `getByLabel("Motivo do cancelamento")`, contador "{n}/500" e "{n}/2000" (só na página), "Obrigatório." (só no `dialog`), "Comentar"
    (desabilitado sem texto), "Apagar comentário de {data e hora}" (aria-label de hoje), "Fechar", "Abrir página completa";
  - Dialog global (T6): `[data-slot="dialog-overlay"]`, `[data-slot="dialog-footer"]`, `[data-slot="tooltip-content"]` no X; casca 480 / preso
    a 12 das bordas abaixo de 860, raio 32, `max-height: calc(100dvh - 24px)`; preview (T17): `[data-slot="sheet-overlay"]`, `role=dialog`
    com o nome "Solicitação para {destino}", `[data-slot="request-sheet-status"]` (lugar dos selos);
  - `userIdByEmail`, `insertRequestComment`, `insertRequestEvent`, `insertHandover`, `insertItem` (`e2e/db.ts`); `tokenColor`, `contrastOf`,
    `setStoredTheme`, `focusRingVisible` (`e2e/estilo.ts`); `snapshotDom`, `hydrationProblems`, `withoutIds` (`test/hydrationCheck.ts`).
- Produces:
  ```ts
  // e2e/helpers.ts
  export async function seedComments(db: Db, input: { requestId: string; authorId: string; count: number; prefix: string }): Promise<string[]>;
  export async function seedTimelineEvents(db: Db, input: { requestId: string; changedBy: string; extra: number }): Promise<void>;
  ```

**Testes existentes que mudam** (`grep -rln "Cancelar solicitação\|Novo comentário\|Apagar comentário\|Descartar\|Editar setor\|Desativar" e2e`
acha `solicitacoes.spec.ts`, `cadastros.spec.ts` e `passagem.spec.ts`):
- `solicitacoes.spec.ts` `(b)` e `(d)`: reescritos abaixo (o `(b)` de hoje reprova no código novo: o cancelamento do preview não é mais um
  diálogo). `(a)`, `(c)`, `(e)` a `(y)` não mudam de asserção: `12 rolo`, `Motivo: …`, `/Ana Teste cancelou/`, "Criada na passagem de …",
  "Novo comentário", "Comentar" e "Apagar comentário de …" são os nomes de hoje e continuam num nó (o `(a)` e o `(c)` rodam contra a página nova no
  passo 15 e têm que passar sem edição).
- `cadastros.spec.ts` `(c)`: duas asserções a mais (abaixo); `(a)`, `(b)`, `(d)`, `(e)`, `(f)` sem mudança.
- `passagem.spec.ts` `(m)` ("Descartar a correção?", "Continuar corrigindo", "Descartar correção"): sem mudança de código; roda no passo 15 como
  regressão do Dialog global.
- `touch-targets.spec.ts` e `hydration.spec.ts`: só testes novos (o `/solicitacoes/${request.id}` do primeiro teste de `touch-targets` fica).

- [ ] **Step 1: Ver o `(b)` de hoje falhar contra o código novo (a rede de segurança que prova que ele tem que ser reescrito)**

Run: `bunx playwright test e2e/solicitacoes.spec.ts -g "\(b\)"`
Expected: FAIL no `(b)`: o passo "Escape num diálogo de dentro do Sheet" espera `getByRole("dialog", { name: "Cancelar solicitação" })` e, no
painel novo, "Cancelar solicitação" abre o bloco inline (sem `role=dialog`); a mensagem do Playwright é "expect(locator).toBeVisible() failed"
nesse localizador. (O comando sobe o banco efêmero e faz o build: cerca de 1 a 2 minutos. Um servidor por vez; porta 3200, nunca a 3000.)

- [ ] **Step 2: Os dois ajudantes de dados em `e2e/helpers.ts`**

Em `e2e/helpers.ts`, acrescentar `insertRequestComment` e `insertRequestEvent` ao `import` de `./db`:

```ts
import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertDestination,
  insertInvite,
  insertItem,
  insertRequest,
  insertRequestComment,
  insertRequestEvent,
  insertSector,
  insertShift,
} from "./db";
```

E, no fim do arquivo (depois de `seedRequestBatch`), acrescentar:

```ts
// `count` comentários do mesmo autor, do mais antigo ao mais novo: "{prefixo} 01", "{prefixo} 02"… O primeiro foi escrito há `count`
// minutos e o último há 1 minuto (nunca antes da criação da solicitação: crie-a com mais de `count` minutos de idade). Devolve os textos
// na ordem em que foram escritos. A página mostra os 50 mais novos; o 51º em diante entra em "Ver comentários anteriores".
export async function seedComments(
  db: Db,
  input: { requestId: string; authorId: string; count: number; prefix: string },
): Promise<string[]> {
  const bodies: string[] = [];
  for (let index = 1; index <= input.count; index++) {
    const body = `${input.prefix} ${String(index).padStart(2, "0")}`;
    await insertRequestComment(db, {
      requestId: input.requestId,
      authorId: input.authorId,
      body,
      createdAt: ago((input.count - index + 1) * 60_000),
    });
    bodies.push(body);
  }
  return bodies;
}

// `extra` eventos de status além do de criação (a linha do tempo tem 1 + `extra` passos), alternando Solicitada e Em separação, a um
// minuto um do outro; o último foi há 1 minuto. Não muda `request.status` (o evento é avulso): serve para encher a linha do tempo.
// A solicitação precisa ter sido criada há mais de `extra` minutos.
export async function seedTimelineEvents(
  db: Db,
  input: { requestId: string; changedBy: string; extra: number },
): Promise<void> {
  let from: RequestStatus = "requested";
  for (let index = 1; index <= input.extra; index++) {
    const to: RequestStatus = from === "requested" ? "in_transit" : "requested";
    await insertRequestEvent(db, {
      requestId: input.requestId,
      fromStatus: from,
      toStatus: to,
      changedBy: input.changedBy,
      changedAt: ago((input.extra - index + 1) * 60_000),
    });
    from = to;
  }
}
```

(`RequestStatus` e `ago` já existem no arquivo; `Db` também.)

- [ ] **Step 3: `solicitacoes.spec.ts`: imports, `signUpOperator` que devolve o e-mail e o apoio dos cenários novos**

Nos imports de `./db`, acrescentar `userIdByEmail` (depois de `requestOf`), e nos de `./helpers`, `seedComments` e `seedTimelineEvents`:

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
  userIdByEmail,
} from "./db";
import {
  contrastOf,
  focusRingVisible,
  setStoredTheme,
  tokenColor,
} from "./estilo";
import {
  seedComments,
  seedRequestBatch,
  seedTimelineEvents,
  signUpAdmin,
} from "./helpers";
```

Trocar o `signUpOperator` local (hoje devolve `void`) por esta versão, que devolve o e-mail (os chamadores de hoje ignoram o retorno; o `(z)`,
o `(ai)` e o `(ac)` o usam para achar o id da Ana):

```ts
// Cadastra um operador do setor pelo convite e deixa a sessão aberta no Início. Devolve o e-mail usado.
async function signUpOperator(
  page: Page,
  sectorId: string,
  name: string,
): Promise<string> {
  const { token } = await insertInvite(db, { role: "operator", sectorId });
  const email = uniqueEmail();
  await signUpWithInviteToken(page, token, { name, email });
  await page.getByRole("link", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/$/);
  return email;
}
```

- [ ] **Step 4: Reescrever o `(b)`: o preview com o cancelamento inline e a regra do Esc (SF-E24)**

Substituir o `test("(b) …")` inteiro (hoje de `test("(b) o detalhe abre em Sheet sobre o Quadro` até o `});` antes do `(c)`) por:

```ts
test("(b) o detalhe abre em painel sobre o Quadro: comenta, move, cancela no próprio painel, fecha, volta e recarrega", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Repor stretch ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  const detailUrl = new RegExp(`/solicitacoes/${seeded.id}$`);
  const cardLink = () =>
    page.getByRole("link", { name: description, exact: true });
  const panel = () =>
    page.getByRole("dialog", { name: /^Solicitação para / });

  // Abrir pelo cartão: a URL vira a da solicitação e o painel aparece sobre o Quadro, com o "Fechar" no foco.
  await page.goto(BOARD_PATH);
  await cardLink().click();
  await expect(page).toHaveURL(detailUrl);
  const sheet = panel();
  await expect(sheet).toBeVisible();
  await expect(
    sheet.getByText(`Solicitação para ${world.destination.name}`, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator("h1", { hasText: "Solicitações" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Fechar" })).toBeFocused();
  await expect(sheet.getByText("12 rolo", { exact: true })).toBeVisible();

  // Comentar sem sair da tela: "Comentar" só liga com texto de verdade, e o painel não tem contador.
  const composer = sheet.getByLabel("Novo comentário");
  const submit = sheet.getByRole("button", { name: "Comentar" });
  await expect(submit).toBeDisabled();
  await composer.fill("   ");
  await expect(submit).toBeDisabled();
  const comment = `Separar na doca ${unique()}`;
  await composer.fill(comment);
  await expect(submit).toBeEnabled();
  await expect(sheet.getByText(/\/2000$/)).toHaveCount(0);
  await submit.click();
  await expect(sheet.getByText(comment, { exact: true })).toBeVisible();
  await expect(composer).toHaveValue("");
  await expect(submit).toBeDisabled();

  // Mover pelo painel: o selo muda, o painel e a URL ficam, e o Quadro por baixo atualiza.
  await sheet
    .getByRole("button", { name: "Mover para Em separação / Trânsito" })
    .click();
  await expect(
    text(page, `“${description}” movida para Em separação / Trânsito.`),
  ).toBeVisible();
  await expect(
    sheet.getByText("Em separação / Trânsito", { exact: true }).first(),
  ).toBeVisible();
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(detailUrl);
  const transit = columnOf(page, "Em separação / Trânsito");
  await expect(cardOf(transit, description)).toBeVisible();
  await expect.poll(() => columnTotal(transit)).toBe(1);
  await expect.poll(() => columnTotal(columnOf(page, "Solicitada"))).toBe(0);

  // Fechar volta ao Quadro, com o cartão na coluna nova.
  await sheet.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  await expect(cardOf(transit, description)).toBeVisible();

  // Reabrir: agora em Em separação, com "Cancelar solicitação". Cancelar não abre diálogo: o bloco é do próprio painel
  // e toma o lugar dos botões de mover.
  await cardLink().click();
  await expect(page).toHaveURL(detailUrl);
  const reopened = panel();
  await expect(reopened).toBeVisible();
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  const reason = reopened.getByLabel("Motivo do cancelamento");
  await expect(reason).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(
    reopened.getByRole("button", { name: /^Mover para / }),
  ).toHaveCount(0);
  await expect(reopened.getByText("Obrigatório.", { exact: true })).toHaveCount(
    0,
  );
  await expect(reopened.getByText(/\/500$/)).toHaveCount(0);

  // Sem texto (ou só espaços) o botão fica desligado; com texto liga. Nada é gravado enquanto o bloco não for confirmado.
  const confirmCancel = reopened.getByRole("button", {
    name: "Cancelar solicitação",
  });
  await expect(confirmCancel).toBeDisabled();
  await reason.fill("   ");
  await expect(confirmCancel).toBeDisabled();
  const draftReason = `Rascunho do motivo ${unique()}`;
  await reason.fill(draftReason);
  await expect(confirmCancel).toBeEnabled();

  // O primeiro Esc fecha só o bloco: o painel e a URL ficam e os botões de mover voltam.
  await page.keyboard.press("Escape");
  await expect(reopened.getByLabel("Motivo do cancelamento")).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await expect(page).toHaveURL(detailUrl);
  await expect(
    reopened.getByRole("button", { name: "Mover para Entregue" }),
  ).toBeVisible();

  // O motivo digitado fica enquanto o painel estiver aberto; "Voltar" também fecha o bloco.
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(reopened.getByLabel("Motivo do cancelamento")).toHaveValue(
    draftReason,
  );
  await reopened.getByRole("button", { name: "Voltar" }).click();
  await expect(reopened.getByLabel("Motivo do cancelamento")).toHaveCount(0);
  await expect(page).toHaveURL(detailUrl);

  // "Apagar comentário?" é um diálogo de dentro do painel: o primeiro Esc fecha só ele.
  await reopened
    .getByRole("button", { name: /^Apagar comentário de / })
    .click();
  const deleteDialog = page.getByRole("dialog", { name: "Apagar comentário?" });
  await expect(deleteDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(deleteDialog).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await expect(reopened.getByText(comment, { exact: true })).toBeVisible();
  // Usar o painel depois do Esc: se o Esc tivesse vazado para o painel, o router.back() o tiraria daqui.
  const draft = `Rascunho ${unique()}`;
  await reopened.getByLabel("Novo comentário").fill(draft);
  await expect(reopened.getByLabel("Novo comentário")).toHaveValue(draft);
  await expect(page).toHaveURL(detailUrl);

  // Com o bloco aberto: o primeiro Esc fecha o bloco, o segundo fecha o painel e a URL volta à do Quadro.
  await reopened.getByRole("button", { name: "Cancelar solicitação" }).click();
  await reopened.getByLabel("Motivo do cancelamento").fill("Só para fechar");
  await page.keyboard.press("Escape");
  await expect(reopened.getByLabel("Motivo do cancelamento")).toHaveCount(0);
  await expect(reopened).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  expect((await requestOf(db, seeded.id))?.status).toBe("in_transit");

  // Fechar o painel descarta de propósito o rascunho do comentário e o bloco de cancelamento.
  await cardLink().click();
  const again = panel();
  await expect(again).toBeVisible();
  await expect(again.getByLabel("Novo comentário")).toHaveValue("");
  await expect(again.getByLabel("Motivo do cancelamento")).toHaveCount(0);

  // Voltar no histórico também fecha, com o Quadro intacto.
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(BOARD_URL);
  await expect(page.locator("h1", { hasText: "Solicitações" })).toBeVisible();
  await expect(cardOf(transit, description)).toBeVisible();

  // Recarregar com o painel aberto abre a página completa (sem painel), com o comentário.
  await cardLink().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(detailUrl);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(text(page, comment, { exact: true })).toBeVisible();

  // O ↗ do cartão também abre a página completa.
  await page.goto(BOARD_PATH);
  await page
    .getByRole("link", { name: `Abrir página completa de ${description}` })
    .click();
  await expect(page).toHaveURL(detailUrl);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  expect((await requestOf(db, seeded.id))?.status).toBe("in_transit");
  expect((await commentsOf(db, seeded.id)).map((row) => row.body)).toContain(
    comment,
  );
});
```

- [ ] **Step 5: Reescrever o `(d)`: cancelar na página pelo Dialog novo (a mensagem toma o lugar do "Obrigatório.", o contador por pontos de código)**

Substituir o `test("(d) …")` inteiro por:

```ts
test("(d) cancelar na página exige o motivo no diálogo novo: o erro toma o lugar do 'Obrigatório.', o contador conta pontos de código e o motivo vai para a linha do tempo e para o grupo Cancelada", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Pedido duplicado ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  const reason = `Já tinha sido pedido ${unique()}`;

  await page.goto(`/solicitacoes/${seeded.id}`);
  await page.getByRole("button", { name: "Cancelar solicitação" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Cancelar solicitação" }),
  ).toBeVisible();
  await expect(
    dialog.getByText("O motivo fica na linha do tempo e nos comentários."),
  ).toBeVisible();
  const field = dialog.getByLabel("Motivo do cancelamento");
  await expect(field).toHaveValue("");
  await expect(dialog.getByText("Obrigatório.", { exact: true })).toBeVisible();
  await expect(dialog.getByText("0/500", { exact: true })).toBeVisible();

  // Sem motivo: a mensagem do schema toma o lugar do "Obrigatório.", o contador fica, o campo vira inválido e nada é gravado.
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  const error = dialog.getByText("Informe o motivo do cancelamento.");
  await expect(error).toBeVisible();
  await expect(dialog.getByText("Obrigatório.", { exact: true })).toHaveCount(
    0,
  );
  await expect(dialog.getByText("0/500", { exact: true })).toBeVisible();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  expect((await requestOf(db, seeded.id))?.status).toBe("requested");

  // Só espaços também não passa; o contador conta pontos de código (3 emoji = 3), não unidades UTF-16.
  await field.fill("   ");
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(error).toBeVisible();
  await field.fill("👍👍👍");
  await expect(dialog.getByText("3/500", { exact: true })).toBeVisible();

  // O teto de 500 vale: digitar mais do que isso para no 500.
  await expect(field).toHaveAttribute("maxlength", "500");
  await field.fill("");
  await field.pressSequentially("x".repeat(510));
  expect((await field.inputValue()).length).toBe(500);
  await expect(dialog.getByText("500/500", { exact: true })).toBeVisible();

  // Com motivo: cancela, e a linha do tempo mostra quem e por quê.
  await field.fill(reason);
  await dialog.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(text(page, "Solicitação cancelada.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(text(page, /Ana Teste cancelou/)).toBeVisible();
  await expect(text(page, `Motivo: ${reason}`, { exact: true })).toBeVisible();
  // O motivo também está nos comentários, com o rótulo, e não se apaga.
  await expect(
    text(page, "Motivo do cancelamento", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Apagar comentário/ }),
  ).toHaveCount(0);

  expect((await requestOf(db, seeded.id))?.status).toBe("cancelled");
  expect(await commentsOf(db, seeded.id)).toEqual([
    { body: reason, deleted: false, isReason: true },
  ]);
  expect(await countRequestEvents(db, seeded.id)).toBe(2);

  // Na Lista, a solicitação está no grupo Cancelada.
  await page.goto("/solicitacoes?visao=lista");
  const group = columnOf(page, "Cancelada");
  await expect(group).toBeVisible();
  await expect(
    group.getByRole("link", { name: description, exact: true }),
  ).toBeVisible();
  await expect.poll(() => columnTotal(group)).toBe(1);
});
```

- [ ] **Step 6: Rodar o `(b)` e o `(d)` reescritos e ver passar**

Run: `bunx playwright test e2e/solicitacoes.spec.ts -g "\((b|d)\)"`
Expected: PASS nos dois. Se o `(b)` reprovar no Esc do bloco inline, o defeito é da T13 (o primeiro Esc fecha só o bloco, SF-E24); se
reprovar em `toBeFocused()` do "Fechar", é da T17 (o primeiro focável do painel é o "Fechar").

- [ ] **Step 7: Os ajudantes e os cenários da página: `(z)` voltar ao topo, `(aa)` âncora, `(ab)` ordem, `(ac)` lateral sticky**

No fim de `e2e/solicitacoes.spec.ts` (depois do `(y)`), acrescentar o apoio e os quatro cenários:

```ts
// ------------------------------------------------------------------ apoio da Solicitação completa, do preview e do Dialog global (F)

const PHONE_SHORT = { width: 390, height: 360 } as const; // celular com o teclado aberto: a janela perde mais da metade da altura

type PanelInfo = {
  name: string;
  order: number;
  x: number;
  y: number;
  width: number;
  height: number;
  steps: number;
};

/**
 * Os cartões `panel` (raio 30) da página, na ordem do DOM: o nome do `h2`, o `order` computado, a caixa (y já com a rolagem) e quantos
 * passos da linha do tempo ele tem. É assim que o teste enxerga a grade sem depender da marcação: o cartão é o primeiro ancestral do
 * `h2` com raio 30.
 */
async function panelsOf(page: Page): Promise<PanelInfo[]> {
  return page.evaluate(() => {
    const out: PanelInfo[] = [];
    for (const heading of Array.from(document.querySelectorAll("main h2"))) {
      let node: Element | null = heading.parentElement;
      while (node && getComputedStyle(node).borderTopLeftRadius !== "30px") {
        node = node.parentElement;
      }
      if (!node) continue;
      const box = node.getBoundingClientRect();
      out.push({
        name: (heading.textContent ?? "").replace(/\s*\(\d+\)\s*$/, "").trim(),
        order: Number(getComputedStyle(node).order),
        x: box.x,
        y: box.y + window.scrollY,
        width: box.width,
        height: box.height,
        steps: node.querySelectorAll('[data-slot="timeline-step"]').length,
      });
    }
    return out;
  });
}

function panelNamed(panels: PanelInfo[], name: string): PanelInfo {
  const found = panels.find((panel) => panel.name === name);
  if (!found) throw new Error(`o cartão "${name}" não está na página`);
  return found;
}

/** A largura do `@container/main` (a tela menos a sidebar, com o padding): o que os cortes da página medem. */
async function mainContainerWidth(page: Page): Promise<number> {
  return page
    .locator('[class~="@container/main"]')
    .first()
    .evaluate((element) => element.getBoundingClientRect().width);
}

type Lateral = {
  top: string;
  maxHeight: string;
  overflowY: string;
  clientHeight: number;
  scrollHeight: number;
  scrollTop: number;
  x: number;
  y: number;
  width: number;
  height: number;
};

/** A lateral da página: o primeiro ancestral `position: sticky` do `h2` "Mudar status" (null se não há). */
async function readLateral(page: Page): Promise<Lateral | null> {
  return page
    .getByRole("heading", { level: 2, name: "Mudar status" })
    .evaluate((heading) => {
      for (
        let node: HTMLElement | null = heading.parentElement;
        node;
        node = node.parentElement
      ) {
        const style = getComputedStyle(node);
        if (style.position !== "sticky") continue;
        const box = node.getBoundingClientRect();
        return {
          top: style.top,
          maxHeight: style.maxHeight,
          overflowY: style.overflowY,
          clientHeight: node.clientHeight,
          scrollHeight: node.scrollHeight,
          scrollTop: node.scrollTop,
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
        };
      }
      return null;
    });
}

function px(value: string): number {
  return Number.parseFloat(value);
}

test("(z) depois de mover na página a tela volta ao topo e mostra o selo novo; com movimento reduzido a rolagem é na hora", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const first = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Primeira ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  const second = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Segunda ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  for (const request of [first, second]) {
    await seedComments(db, {
      requestId: request.id,
      authorId: bruno.id,
      count: 40,
      prefix: `Coment ${unique()}`,
    });
  }
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  // Registra o que a tela pede ao `window.scrollTo` (o teste lê o `behavior` do pedido de volta ao topo).
  await page.addInitScript(() => {
    const calls: unknown[] = [];
    Object.assign(window, { __scrolls: calls });
    const original = window.scrollTo.bind(window) as (
      ...args: unknown[]
    ) => void;
    window.scrollTo = ((...args: unknown[]) => {
      calls.push(args[0]);
      original(...args);
    }) as typeof window.scrollTo;
  });
  const scrollY = () => page.evaluate(() => window.scrollY);
  const topRequests = () =>
    page.evaluate(() => {
      const calls =
        (window as unknown as { __scrolls?: unknown[] }).__scrolls ?? [];
      return calls.filter(
        (call): call is { top: number; behavior?: string } =>
          typeof call === "object" &&
          call !== null &&
          (call as { top?: number }).top === 0,
      );
    });

  async function moveFromScrolledPage(requestId: string) {
    await page.goto(`/solicitacoes/${requestId}`);
    await expect(
      page.locator("h1", {
        hasText: `Solicitação para ${world.destination.name}`,
      }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => window.scrollTo({ top: 900 }));
    await expect.poll(scrollY).toBeGreaterThan(400);
    // A lateral é sticky: o botão continua à vista com a página rolada, e é ele que a pessoa clica.
    const move = page.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    await expect(move).toBeInViewport();
    await move.click();
    await expect(text(page, /movida para Em separação/)).toBeVisible();
    await expect.poll(scrollY).toBe(0);
    // O selo novo está à vista no cabeçalho.
    await expect(
      page.getByText("Em separação / Trânsito", { exact: true }).first(),
    ).toBeInViewport();
  }

  // Com movimento: pede o topo (não "auto", que é o ramo reduzido).
  await moveFromScrolledPage(first.id);
  const withMotion = await topRequests();
  expect(withMotion.length).toBeGreaterThan(0);
  expect(withMotion.at(-1)?.behavior).not.toBe("auto");
  expect((await requestOf(db, first.id))?.status).toBe("in_transit");

  // Com movimento reduzido: nada de rolagem suave.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await moveFromScrolledPage(second.id);
  const reduced = await topRequests();
  expect(reduced.length).toBeGreaterThan(0);
  expect(reduced.at(-1)?.behavior).toBe("auto");
  expect((await requestOf(db, second.id))?.status).toBe("in_transit");
});

test("(aa) 'Ver comentários anteriores' abre a página completa nos comentários, com a âncora, e sai do painel", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Muitos comentários ${unique()}`;
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(3 * HOUR_MS),
  });
  const prefix = `Nota ${unique()}`;
  await seedComments(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    count: 60,
    prefix,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  const detailPath = `/solicitacoes/${seeded.id}`;
  const anchoredUrl = new RegExp(`${detailPath}\\?comentarios=100#comentarios$`);

  // Na página: os 50 mais novos (11 a 60); o 10 e os mais velhos ficam atrás do link, que leva ao próximo passo de 50 com a âncora.
  await page.goto(detailPath);
  await expect(
    page.getByRole("heading", { level: 2, name: "Comentários (60)" }),
  ).toBeVisible();
  await expect(text(page, `${prefix} 11`, { exact: true })).toBeVisible();
  await expect(text(page, `${prefix} 10`, { exact: true })).toHaveCount(0);
  const earlier = page.getByRole("link", { name: "Ver comentários anteriores" });
  await expect(earlier).toHaveAttribute(
    "href",
    `${detailPath}?comentarios=100#comentarios`,
  );
  await earlier.click();
  await expect(page).toHaveURL(anchoredUrl);
  await expect(
    page.getByRole("heading", { level: 2, name: "Comentários (60)" }),
  ).toBeVisible();
  // Todos aparecem (60 ≤ 100), o link some, a âncora é única e a tela parou nos comentários, não no topo.
  await expect(text(page, `${prefix} 01`, { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver comentários anteriores" }),
  ).toHaveCount(0);
  await expect(page.locator('[id="comentarios"]')).toHaveCount(1);
  await expect
    .poll(async () => (await boxOf(page.locator("#comentarios"))).y)
    .toBeLessThan(200);

  // No painel o mesmo link sai da interceptação de propósito: documento novo, sem painel, nos comentários.
  await page.goto(BOARD_PATH);
  await page.getByRole("link", { name: description, exact: true }).click();
  const sheet = page.getByRole("dialog", { name: /^Solicitação para / });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("link", { name: "Ver comentários anteriores" }).click();
  await expect(page).toHaveURL(anchoredUrl);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
});

test("(ab) no celular a ordem na tela é Mudar status, Dados, Itens, Linha do tempo, Comentários; no DOM e no foco, Itens e Comentários vêm antes da lateral; nenhum id se repete", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const cinta = await insertItem(db, {
    sectorId: world.sector.id,
    name: "Cinta azul",
    unit: "unidade",
    kind: "stock",
  });
  const origin = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: bruno.id,
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Ordem do celular ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
    originHandoverId: origin.id,
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: cinta.id,
    quantity: 3,
  });
  await seedComments(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    count: 3,
    prefix: `Nota ${unique()}`,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE);

  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Uma coluna só: todos os cartões com a largura toda (a janela menos os 16 de cada lado).
  const panels = await panelsOf(page);
  for (const panel of panels) {
    near(panel.width, PHONE.width - 32, `largura de "${panel.name}"`);
    near(panel.x, 16, `margem de "${panel.name}"`);
  }

  // A ordem do DOM (e do foco): a coluna principal, depois a lateral.
  expect(panels.map((panel) => panel.name)).toEqual([
    "Itens",
    "Comentários",
    "Mudar status",
    "Dados",
    "Linha do tempo",
  ]);
  // A ordem na tela: a do `order` computado, e as duas leituras (posição e `order`) concordam.
  const visual = [...panels].sort((a, b) => a.y - b.y).map((p) => p.name);
  expect(visual).toEqual([
    "Mudar status",
    "Dados",
    "Itens",
    "Linha do tempo",
    "Comentários",
  ]);
  expect([...panels].sort((a, b) => a.order - b.order).map((p) => p.name)).toEqual(
    visual,
  );

  // Nenhum id repetido (os wrappers com `display: contents` não duplicam nada).
  const repeated = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll("[id]"))
      .map((element) => element.id)
      .filter((id) => id !== "");
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  });
  expect(repeated).toEqual([]);

  // O foco segue o DOM: o campo de comentário (coluna principal) vem antes de "Mover para…" (lateral).
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  const order: string[] = [];
  for (let press = 0; press < 60; press++) {
    await page.keyboard.press("Tab");
    order.push(
      await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element) return "";
        const label =
          element.getAttribute("aria-label") ??
          (element as HTMLInputElement).labels?.[0]?.textContent ??
          element.textContent ??
          "";
        return `${element.tagName}:${label.trim().slice(0, 40)}`;
      }),
    );
    if (
      order.some((entry) => entry.startsWith("TEXTAREA")) &&
      order.some((entry) => entry.includes("Mover para"))
    ) {
      break;
    }
  }
  const composerAt = order.findIndex((entry) => entry.startsWith("TEXTAREA"));
  const moveAt = order.findIndex((entry) => entry.includes("Mover para"));
  expect(composerAt, `o campo de comentário no foco: ${order.join(" | ")}`)
    .toBeGreaterThanOrEqual(0);
  expect(moveAt, `"Mover para" no foco: ${order.join(" | ")}`)
    .toBeGreaterThanOrEqual(0);
  expect(composerAt).toBeLessThan(moveAt);
});

test("(ac) a lateral acompanha a rolagem e rola por dentro quando a linha do tempo tem 200 passos", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Linha do tempo longa ${unique()}`,
    createdAt: ago(5 * HOUR_MS),
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  // A criação + 199 mudanças = 200 passos (o `TIMELINE_LIMIT`), e comentários para a coluna principal passar da janela.
  await seedTimelineEvents(db, {
    requestId: seeded.id,
    changedBy: bruno.id,
    extra: 199,
  });
  await seedComments(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    count: 40,
    prefix: `Nota ${unique()}`,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  const panels = await panelsOf(page);
  expect(panelNamed(panels, "Linha do tempo").steps).toBe(200);
  // Duas colunas: a lateral de 380 à direita, a 16 da principal.
  const main = panelNamed(panels, "Itens");
  const side = panelNamed(panels, "Mudar status");
  expect(side.x).toBeGreaterThanOrEqual(main.x + main.width);
  near(side.width, 380, "largura da lateral");
  near(side.x - (main.x + main.width), 16, "vão entre as colunas");

  // A lateral é sticky a 24 do topo, com no máximo a janela menos 48 de altura e rolagem por dentro (SC-D12).
  const lateral = await readLateral(page);
  if (!lateral) throw new Error("nenhum ancestral sticky do 'Mudar status'");
  expect(lateral.top).toBe("24px");
  near(px(lateral.maxHeight), DESKTOP.height - 48, "max-height da lateral");
  expect(["auto", "scroll"]).toContain(lateral.overflowY);
  expect(lateral.clientHeight).toBeLessThanOrEqual(DESKTOP.height - 48 + 1);
  expect(lateral.scrollHeight).toBeGreaterThan(lateral.clientHeight);

  // A roda sobre a lateral rola a lateral, não a página.
  await page.mouse.move(lateral.x + lateral.width / 2, lateral.y + 120);
  await page.mouse.wheel(0, 700);
  await expect
    .poll(async () => (await readLateral(page))?.scrollTop ?? 0)
    .toBeGreaterThan(0);

  // Com a página rolada, a lateral fica a 24 do topo e dentro da janela.
  await page.evaluate(() => window.scrollTo({ top: 1500 }));
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(1000);
  const stuck = await readLateral(page);
  if (!stuck) throw new Error("a lateral sumiu depois da rolagem");
  near(stuck.y, 24, "topo da lateral com a página rolada", 1.5);
  expect(stuck.y + stuck.height).toBeLessThanOrEqual(DESKTOP.height);
});
```

- [ ] **Step 8: Rodar `(z)` a `(ac)` e ver passar**

Run: `bunx playwright test e2e/solicitacoes.spec.ts -g "\((z|aa|ab|ac)\)"`
Expected: PASS nos quatro. Onde reprovar, o dono do defeito: `(z)` T13 (`scrollTo` só no sucesso e só na página, `"auto"` em movimento
reduzido) ou T11 (a lateral deixou de ser sticky: o `toBeInViewport()` do botão cai); `(aa)` T15 (o `href` com a âncora e o `id="comentarios"`);
`(ab)` T11 (a ordem do DOM e o `order`); `(ac)` T11 (`top-6`, `max-height`, rolagem interna) ou T14 (o passo da linha do tempo).

- [ ] **Step 9: Os cenários do Dialog global: `(ad)` casca no celular e no desktop, `(ae)` o toast acima do diálogo**

Continuar no fim de `e2e/solicitacoes.spec.ts`:

```ts
test("(ad) o 'Nova solicitação' leva só a casca nova: no celular com o teclado aberto fica preso embaixo, rola por dentro e o fundo não rola; no desktop o Esc devolve o foco ao gatilho", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  // Uma Lista comprida: o fundo teria por onde rolar se o diálogo não o travasse.
  await seedRequestBatch(db, world, {
    createdBy: bruno.id,
    count: 14,
    prefix: `Lote ${unique()}`,
    status: "delivered",
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE_SHORT);
  await page.goto("/solicitacoes?visao=lista");
  await expect(
    page.getByRole("heading", { level: 1, name: "Solicitações" }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    ),
    "a Lista precisa rolar para o teste do fundo valer",
  ).toBeGreaterThan(200);

  const create = page.getByRole("button", { name: "Nova solicitação" }).first();
  await create.click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Nova solicitação" }),
  ).toBeVisible();

  // Preso embaixo a 12 das bordas, nunca mais alto que a janela menos 24, com rolagem por dentro (SF-E15, SF-E19).
  const box = await settledBox(dialog);
  near(box.x, 12, "margem esquerda");
  near(box.width, PHONE_SHORT.width - 24, "largura");
  near(box.y + box.height, PHONE_SHORT.height - 12, "colado embaixo, a 12");
  expect(box.height).toBeLessThanOrEqual(PHONE_SHORT.height - 24 + 1);
  await expect(dialog).toHaveCSS("border-top-left-radius", "32px");
  await expect(dialog).toHaveCSS("overflow-y", "auto");
  await expect(dialog).toHaveCSS("max-height", `${PHONE_SHORT.height - 24}px`);
  const overflow = await dialog.evaluate((element) => ({
    scroll: element.scrollHeight,
    client: element.clientHeight,
  }));
  expect(overflow.scroll).toBeGreaterThan(overflow.client);

  // O fundo não rola: a roda sobre o véu (acima do diálogo) não mexe na página.
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.move(PHONE_SHORT.width / 2, 5);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  // Por dentro rola até o fim: o botão do rodapé fica à vista.
  await dialog.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(
    dialog.getByRole("button", { name: "Criar solicitação" }),
  ).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // No desktop: 480 centrado e o foco volta ao gatilho depois do Esc.
  await page.setViewportSize(DESKTOP);
  const trigger = page.getByRole("button", { name: "Nova solicitação" }).first();
  await trigger.click();
  const wide = page.getByRole("dialog");
  await expect(
    wide.getByRole("heading", { name: "Nova solicitação" }),
  ).toBeVisible();
  const wideBox = await settledBox(wide);
  near(wideBox.width, 480, "largura no desktop");
  near(wideBox.x + wideBox.width / 2, DESKTOP.width / 2, "centrado", 2);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("(ae) o toast aparece acima do diálogo preso embaixo no celular", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Toast acima ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(PHONE);
  const detailPath = `/solicitacoes/${seeded.id}`;
  await page.goto(detailPath);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");

  // Um comentário meu, para ter o que apagar (e esperar o toast dele sair, para não confundir com o do segundo).
  const composer = page.getByLabel("Novo comentário");
  await composer.fill(`Primeiro ${unique()}`);
  await page.getByRole("button", { name: "Comentar" }).click();
  const toasts = page.locator("[data-sonner-toast]", {
    hasText: "Comentário adicionado.",
  });
  await expect(toasts).toHaveCount(1);
  await expect(toasts).toHaveCount(0, { timeout: 8_000 });

  // O servidor "demora" na action do segundo comentário: o diálogo abre antes de o toast nascer.
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname === detailPath,
    async (route) => {
      const request = route.request();
      if (request.method() === "POST" && request.headers()["next-action"]) {
        await gate;
      }
      await route.continue();
    },
  );
  await composer.fill(`Segundo ${unique()}`);
  await page.getByRole("button", { name: "Comentar" }).click();
  await page
    .getByRole("button", { name: /^Apagar comentário de / })
    .first()
    .click();
  const confirm = page.getByRole("dialog", { name: "Apagar comentário?" });
  await expect(confirm).toBeVisible();
  const box = await settledBox(confirm);
  near(box.x, 12, "margem esquerda");
  near(box.width, PHONE.width - 24, "largura");
  near(box.y + box.height, PHONE.height - 12, "colado embaixo, a 12");

  // O toast nasce com o diálogo aberto e cobre parte dele: o que está no ponto do toast é o toast.
  release();
  const toast = toasts.first();
  await expect(toast).toBeVisible();
  const toastBox = await settledBox(toast);
  expect(toastBox.y).toBeGreaterThan(box.y);
  expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(box.y + box.height);
  const topmostIsToast = await page.evaluate(
    ([x, y]) =>
      document.elementFromPoint(x ?? 0, y ?? 0)?.closest("[data-sonner-toast]") !==
      null,
    [toastBox.x + toastBox.width / 2, toastBox.y + toastBox.height / 2],
  );
  expect(topmostIsToast, "o toast fica sobre o diálogo, não debaixo dele").toBe(
    true,
  );
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
});
```

- [ ] **Step 10: Rodar `(ad)` e `(ae)` e ver passar**

Run: `bunx playwright test e2e/solicitacoes.spec.ts -g "\((ad|ae)\)"`
Expected: PASS nos dois. Reprova em `max-height`/`overflow-y`/raio: defeito da T6 (a casca); em `toBeFocused()` do gatilho no desktop: T7
(`finalFocus` do `NewRequestDialog`); em `topmostIsToast`: T6 (o z-index do toast no `sonner.tsx`).

- [ ] **Step 11: As provas por estilo computado: `(af)` o Dialog, `(ag)` o preview, `(ah)` o `h1` e as colunas, `(ai)` alvos e contraste da página**

Continuar no fim de `e2e/solicitacoes.spec.ts`:

```ts
test("(af) estilo computado do Dialog nos dois temas: casca, véu, título, rodapé sem faixa, 'Voltar' e o 'Cancelar solicitação' sólido, e o erro no lugar do 'Obrigatório.'", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Estilo do diálogo ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.goto(`/solicitacoes/${seeded.id}`);
    await expect(
      page.locator("h1", {
        hasText: `Solicitação para ${world.destination.name}`,
      }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Cancelar solicitação" }).click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", { name: "Cancelar solicitação" }),
    ).toBeVisible();

    // A casca: 480 centrado, raio 32, padding 24, gap 18, a sombra do token e o anel de 1px.
    const box = await settledBox(dialog);
    near(box.width, 480, `largura (${theme})`);
    near(box.x + box.width / 2, DESKTOP.width / 2, `centro x (${theme})`, 2);
    near(box.y + box.height / 2, DESKTOP.height / 2, `centro y (${theme})`, 3);
    await expect(dialog).toHaveCSS("border-top-left-radius", "32px");
    await expect(dialog).toHaveCSS("padding-top", "24px");
    await expect(dialog).toHaveCSS("row-gap", "18px");
    const shadow = await dialog.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(shadow, `sombra do Dialog (${theme})`).toContain(
      "rgba(0, 0, 0, 0.45) 0px 30px 80px 0px",
    );
    expect(shadow, `anel do Dialog (${theme})`).toContain("0px 0px 0px 1px");

    // O véu: o token do scrim, sem desfoque.
    const overlay = page.locator('[data-slot="dialog-overlay"]');
    await expect(overlay).toHaveCSS(
      "background-color",
      await tokenColor(page, "--color-scrim"),
    );
    await expect(overlay).toHaveCSS("backdrop-filter", "none");

    // Título (Satoshi 900 26, -0.02em) e descrição (15, muted).
    const title = dialog.getByRole("heading", { name: "Cancelar solicitação" });
    await expect(title).toHaveCSS("font-size", "26px");
    await expect(title).toHaveCSS("font-weight", "900");
    await expect(title).toHaveCSS("letter-spacing", "-0.52px");
    const description = dialog.getByText(
      "O motivo fica na linha do tempo e nos comentários.",
    );
    await expect(description).toHaveCSS("font-size", "15px");
    await expect(description).toHaveCSS(
      "color",
      await tokenColor(page, "--muted-foreground"),
    );

    // O campo: bloco `accent`, raio 16, no mínimo 96 de altura; rótulo mono 11 maiúsculo; contador e "Obrigatório." legíveis.
    const field = dialog.getByLabel("Motivo do cancelamento");
    await expect(field).toHaveCSS("border-radius", "16px");
    await expect(field).toHaveCSS(
      "background-color",
      await tokenColor(page, "--accent"),
    );
    expect((await boxOf(field)).height).toBeGreaterThanOrEqual(95.5);
    const label = dialog.getByText("Motivo do cancelamento", { exact: true });
    await expect(label).toHaveCSS("font-size", "11px");
    await expect(label).toHaveCSS("text-transform", "uppercase");
    const counter = dialog.getByText("0/500", { exact: true });
    await expect(counter).toHaveCSS("font-size", "12px");
    expect(await contrastOf(counter), `contador (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    const required = dialog.getByText("Obrigatório.", { exact: true });
    await expect(required).toHaveCSS("font-size", "13px");
    expect(
      await contrastOf(required),
      `"Obrigatório." (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);

    // O rodapé sem faixa: fundo transparente e nenhuma borda em cima; os dois botões de 48, à direita, a 8 um do outro.
    const footer = dialog.locator('[data-slot="dialog-footer"]');
    await expect(footer).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(footer).toHaveCSS("border-top-width", "0px");
    const back = dialog.getByRole("button", { name: "Voltar" });
    const cancel = dialog.getByRole("button", { name: "Cancelar solicitação" });
    const backBox = await boxOf(back);
    const cancelBox = await boxOf(cancel);
    near(backBox.height, 48, `altura do "Voltar" (${theme})`);
    near(cancelBox.height, 48, `altura do "Cancelar solicitação" (${theme})`);
    near(
      cancelBox.x + cancelBox.width,
      box.x + box.width - 24,
      "o rodapé encosta no padding da direita",
    );
    near(cancelBox.x - (backBox.x + backBox.width), 8, "vão entre os botões");

    // "Voltar" é `accent`; "Cancelar solicitação" é o sólido (`--danger-foreground` com texto `--card`) e escurece no hover.
    await expect(back).toHaveCSS(
      "background-color",
      await tokenColor(page, "--accent"),
    );
    await expect(back).toHaveCSS("color", await tokenColor(page, "--foreground"));
    expect(await contrastOf(back), `"Voltar" (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    await expect(cancel).toHaveCSS(
      "background-color",
      await tokenColor(page, "--danger-foreground"),
    );
    await expect(cancel).toHaveCSS("color", await tokenColor(page, "--card"));
    expect(
      await contrastOf(cancel),
      `"Cancelar solicitação" sólido (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);
    await cancel.hover();
    await expect(cancel).toHaveCSS("filter", "brightness(1.08)");

    // O erro: a mensagem toma o lugar do "Obrigatório.", na mesma linha do contador (à esquerda dele), em `--danger-foreground`;
    // o campo ganha o contorno interno de 2px na mesma cor.
    await cancel.click();
    const error = dialog.getByText("Informe o motivo do cancelamento.");
    await expect(error).toBeVisible();
    await expect(dialog.getByText("Obrigatório.", { exact: true })).toHaveCount(
      0,
    );
    const danger = await tokenColor(page, "--danger-foreground");
    await expect(error).toHaveCSS("color", danger);
    expect(await contrastOf(error), `erro (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    const errorBox = await boxOf(error);
    const counterBox = await boxOf(counter);
    near(errorBox.y + errorBox.height / 2, counterBox.y + counterBox.height / 2, "erro e contador na mesma linha", 3);
    expect(errorBox.x).toBeLessThan(counterBox.x);
    const ring = await field.evaluate(
      (element) => getComputedStyle(element).boxShadow,
    );
    expect(ring, `contorno de erro (${theme})`).toContain(
      `${danger} 0px 0px 0px 2px inset`,
    );

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});

test("(ag) estilo computado do preview: painel flutuante no desktop, bottom sheet no celular, véu, 'Fechar' e o lugar dos selos", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const description = `Estilo do preview ${unique()}`;
  await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    createdAt: ago(5 * DAY_MS + HOUR_MS),
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  const cardLink = () =>
    page.getByRole("link", { name: description, exact: true });
  const panel = () =>
    page.getByRole("dialog", { name: /^Solicitação para / });

  // Desktop: painel com 12 de cada borda (menos a esquerda), 540 de largura, raio 32, a sombra do token e o véu do scrim.
  await page.setViewportSize(DESKTOP);
  await page.goto(BOARD_PATH);
  await cardLink().click();
  const sheet = panel();
  await expect(sheet).toBeVisible();
  const box = await settledBox(sheet);
  near(box.x + box.width, DESKTOP.width - 12, "borda direita a 12");
  near(box.y, 12, "topo a 12");
  near(box.y + box.height, DESKTOP.height - 12, "base a 12");
  near(box.width, 540, "largura do painel");
  await expect(sheet).toHaveCSS("border-top-left-radius", "32px");
  await expect(sheet).toHaveCSS("border-bottom-right-radius", "32px");
  const shadow = await sheet.evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(shadow).toContain("rgba(0, 0, 0, 0.4) 0px 30px 80px 0px");
  expect(shadow).toContain("0px 0px 0px 1px");
  await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCSS(
    "background-color",
    await tokenColor(page, "--color-scrim"),
  );

  // O "Fechar": 40, `accent`, contraste de texto, é o primeiro foco e tem anel; os selos ficam à esquerda dele, na mesma barra.
  const close = sheet.getByRole("button", { name: "Fechar" });
  await expect(close).toBeFocused();
  const closeBox = await boxOf(close);
  near(closeBox.height, 40, "altura do Fechar");
  await expect(close).toHaveCSS("font-size", "14px");
  await expect(close).toHaveCSS(
    "background-color",
    await tokenColor(page, "--accent"),
  );
  expect(await contrastOf(close), "Fechar").toBeGreaterThanOrEqual(4.5);
  await expectFocusRing(page, close, "Fechar do preview");
  const statuses = sheet.locator('[data-slot="request-sheet-status"]');
  await expect(statuses).toBeVisible();
  const statusBox = await boxOf(statuses);
  expect(statusBox.x + statusBox.width).toBeLessThanOrEqual(closeBox.x + 1);
  near(
    statusBox.y + statusBox.height / 2,
    closeBox.y + closeBox.height / 2,
    "selos e Fechar na mesma barra",
    14,
  );
  await expect(statuses.getByText("Parada há 5 dias", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Celular: bottom sheet a 5% do topo, raio 32 em cima e 0 embaixo, colado nas bordas; o "Fechar" de 44.
  await page.setViewportSize(PHONE);
  await page.goto(BOARD_PATH);
  await cardLink().click();
  const mobile = panel();
  await expect(mobile).toBeVisible();
  const mobileBox = await settledBox(mobile);
  near(mobileBox.x, 0, "colado na esquerda");
  near(mobileBox.width, PHONE.width, "largura toda");
  near(mobileBox.y, PHONE.height * 0.05, "topo a 5%", 1.5);
  near(mobileBox.y + mobileBox.height, PHONE.height, "colado embaixo");
  await expect(mobile).toHaveCSS("border-top-left-radius", "32px");
  await expect(mobile).toHaveCSS("border-top-right-radius", "32px");
  await expect(mobile).toHaveCSS("border-bottom-left-radius", "0px");
  near(
    (await boxOf(mobile.getByRole("button", { name: "Fechar" }))).height,
    44,
    "Fechar no celular",
  );
});

test("(ah) o h1 da página mede 60 com área útil de 900 em diante, 48 abaixo e 36 no celular, e as duas colunas começam em 940", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Cortes da página ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await signUpOperator(page, world.sector.id, "Ana Teste");
  await page.setViewportSize(DESKTOP);
  await page.goto(`/solicitacoes/${seeded.id}`);
  const h1 = page.locator("h1", {
    hasText: `Solicitação para ${world.destination.name}`,
  });
  await expect(h1).toBeVisible();
  await page.waitForLoadState("networkidle");
  // A área útil é medida, não suposta: a janela menos a sidebar.
  const chrome = DESKTOP.width - (await mainContainerWidth(page));

  async function readH1() {
    return h1.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        size: Number.parseFloat(style.fontSize),
        spacing: Number.parseFloat(style.letterSpacing),
        line: Number.parseFloat(style.lineHeight),
        weight: style.fontWeight,
        width: element.getBoundingClientRect().width,
      };
    });
  }

  const cases = [
    { area: DESKTOP.width - chrome, size: 60, columns: 2 },
    { area: 940, size: 60, columns: 2 },
    { area: 939, size: 60, columns: 1 },
    { area: 900, size: 60, columns: 1 },
    { area: 899, size: 48, columns: 1 },
    { area: 820, size: 48, columns: 1 },
  ];
  for (const { area, size, columns } of cases) {
    await page.setViewportSize({ width: area + chrome, height: 900 });
    await expect.poll(() => mainContainerWidth(page)).toBe(area);
    const font = await readH1();
    const label = `área útil ${area}`;
    near(font.size, size, `h1 (${label})`, 0.1);
    near(font.line, size, `line-height do h1 (${label})`, 0.1);
    near(font.spacing, -0.035 * size, `letter-spacing do h1 (${label})`, 0.05);
    expect(font.weight).toBe("900");
    expect(font.width, `o bloco do cabeçalho tem no máximo 880 (${label})`)
      .toBeLessThanOrEqual(880.5);
    const panels = await panelsOf(page);
    const main = panelNamed(panels, "Itens");
    const side = panelNamed(panels, "Mudar status");
    const twoColumns = side.x >= main.x + main.width;
    expect(twoColumns, `${columns} coluna(s) (${label})`).toBe(columns === 2);
    if (twoColumns) {
      near(side.width, 380, `lateral (${label})`);
      near(side.x - (main.x + main.width), 16, `vão (${label})`);
    }
  }

  // Abaixo de 860 de janela: 36, qualquer que seja a área útil (a de 859 é maior que 820 e ainda assim é celular).
  for (const width of [860, 859, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(width);
    const font = await readH1();
    const size = width < 860 ? 36 : 48;
    near(font.size, size, `h1 (janela ${width})`, 0.1);
    near(font.spacing, -0.035 * size, `letter-spacing (janela ${width})`, 0.05);
  }
});

test("(ai) estilo computado da página nos dois temas: alvos, cores e contraste dos controles, o 'Comentar' desabilitado sem texto e os alvos de 44 no celular", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector();
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  // Parada há 5 dias (o selo âmbar e "5 dias neste status") e com um comentário do Bruno e outro da Ana (o "Apagar").
  const stuckSince = ago(5 * DAY_MS + HOUR_MS);
  const seeded = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: `Estilo da página ${unique()}`,
    createdAt: stuckSince,
    statusChangedAt: stuckSince,
  });
  await insertRequestItem(db, {
    requestId: seeded.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  const email = await signUpOperator(page, world.sector.id, "Ana Teste");
  const ana = await userIdByEmail(db, email);
  await insertRequestComment(db, {
    requestId: seeded.id,
    authorId: bruno.id,
    body: `Nota do Bruno ${unique()}`,
    createdAt: ago(2 * HOUR_MS),
  });
  await insertRequestComment(db, {
    requestId: seeded.id,
    authorId: ana,
    body: `Nota da Ana ${unique()}`,
    createdAt: ago(HOUR_MS),
  });
  await page.setViewportSize(DESKTOP);

  for (const theme of ["dark", "light"] as const) {
    await setStoredTheme(page, theme);
    await page.goto(`/solicitacoes/${seeded.id}`);
    await expect(
      page.locator("h1", {
        hasText: `Solicitação para ${world.destination.name}`,
      }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    // Cabeçalho: o voltar em pílula de 44, a parada e a idade no status legíveis.
    const back = page.getByRole("link", { name: "Ver todas as solicitações" });
    near((await boxOf(back)).height, 44, `"Ver todas" (${theme})`);
    expect(await contrastOf(back), `"Ver todas" (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    const stale = text(page, "Parada há 5 dias", { exact: true });
    await expect(stale).toBeVisible();
    expect(await contrastOf(stale), `parada (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    const age = text(page, "5 dias neste status", { exact: true });
    await expect(age).toBeVisible();
    expect(await contrastOf(age), `idade (${theme})`).toBeGreaterThanOrEqual(4.5);

    // Mudar status: blocos de pelo menos 52, com contraste e o hover que escurece; "Cancelar solicitação" no mesmo formato.
    const move = page.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect((await boxOf(move)).height).toBeGreaterThanOrEqual(51.5);
    expect(await contrastOf(move), `Mover para (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    await move.hover();
    await expect(move).toHaveCSS("filter", "brightness(1.08)");
    const cancel = page.getByRole("button", { name: "Cancelar solicitação" });
    expect((await boxOf(cancel)).height).toBeGreaterThanOrEqual(51.5);
    expect(
      await contrastOf(cancel),
      `Cancelar solicitação (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);

    // "Apagar" (só no comentário da Ana): 32 de altura, legível sobre o bloco `accent`, e em hover vira o par `danger`.
    const erase = page.getByRole("button", { name: /^Apagar comentário de / });
    await expect(erase).toHaveCount(1);
    near((await boxOf(erase)).height, 32, `"Apagar" (${theme})`);
    expect(await contrastOf(erase), `"Apagar" (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    await erase.hover();
    await expect(erase).toHaveCSS(
      "color",
      await tokenColor(page, "--danger-foreground"),
    );
    expect(
      await contrastOf(erase),
      `"Apagar" em hover (${theme})`,
    ).toBeGreaterThanOrEqual(4.5);

    // Compositor: "Comentar" de 46, desligado a .45 sem texto; com texto liga, vira `--primary`, e o contador acompanha e é legível.
    const submit = page.getByRole("button", { name: "Comentar" });
    near((await boxOf(submit)).height, 46, `"Comentar" (${theme})`);
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveCSS("opacity", "0.45");
    const field = page.getByLabel("Novo comentário");
    await field.fill("abc");
    await expect(submit).toBeEnabled();
    await expect(submit).toHaveCSS("opacity", "1");
    await expect(submit).toHaveCSS(
      "background-color",
      await tokenColor(page, "--primary"),
    );
    const counter = page.getByText("3/2000", { exact: true });
    await expect(counter).toBeVisible();
    expect(await contrastOf(counter), `contador (${theme})`).toBeGreaterThanOrEqual(
      4.5,
    );
    await field.fill("");
    await expect(page.getByText("0/2000", { exact: true })).toBeVisible();
  }

  // No celular todo controle tem 44 (T7) e os botões de mover ocupam a largura toda do cartão (358 - 2 x 20).
  await page.setViewportSize(PHONE);
  await page.goto(`/solicitacoes/${seeded.id}`);
  await expect(
    page.locator("h1", {
      hasText: `Solicitação para ${world.destination.name}`,
    }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  const phoneMove = page.getByRole("button", {
    name: "Mover para Em separação / Trânsito",
  });
  near((await boxOf(phoneMove)).width, PHONE.width - 32 - 40, "Mover para no celular");
  for (const target of [
    page.getByRole("link", { name: "Ver todas as solicitações" }),
    phoneMove,
    page.getByRole("button", { name: "Cancelar solicitação" }),
    page.getByRole("button", { name: /^Apagar comentário de / }),
    page.getByRole("button", { name: "Comentar" }),
  ]) {
    expect((await boxOf(target)).height).toBeGreaterThanOrEqual(43.5);
  }
});
```

- [ ] **Step 12: Rodar o arquivo inteiro e ver passar**

Run: `bunx playwright test e2e/solicitacoes.spec.ts`
Expected: PASS em todos os cenários (os 25 de hoje, com o `(b)` e o `(d)` reescritos, mais `(z)` a `(ai)`: 35). Tempo: o build e uns 3 a 5 minutos. Se um
cenário novo reprovar: leia a mensagem (as asserções dizem o par e o tema), ache a tarefa dona (a tabela do passo 8, 10 e do começo desta
tarefa) e corrija lá. Os asserts de medida usam `near` com tolerância de 1px (3 onde o centro de um grid arredonda); só afrouxe uma tolerância
se a divergência for do arredondamento do navegador e não do valor da medida.

- [ ] **Step 13: `cadastros.spec.ts`: o `(c)` (SC-D4 e o rodapé de 48), o `EditDialog` e o link de nova senha**

Em `e2e/cadastros.spec.ts`, importar `tokenColor`:

```ts
import { tokenColor } from "./estilo";
```

(depois do `import { … } from "./db";`). No `(c)`, trocar o trecho que clica em "Desativar" por:

```ts
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Desativar Eduardo Operador?" }),
  ).toBeVisible();
  // O Dialog global: botões de 48 no rodapé. O admin mantém o botão suave (`destructive`), não o sólido da Solicitações (SC-D4).
  const confirm = dialog.getByRole("button", { name: "Desativar", exact: true });
  const keep = dialog.getByRole("button", { name: "Voltar", exact: true });
  expect(Math.round((await confirm.boundingBox())?.height ?? 0)).toBe(48);
  expect(Math.round((await keep.boundingBox())?.height ?? 0)).toBe(48);
  expect(
    await confirm.evaluate((element) => getComputedStyle(element).backgroundColor),
  ).not.toBe(await tokenColor(page, "--danger-foreground"));
  await confirm.click();
```

(a linha seguinte, `await expect(page.getByText("Pessoa desativada.")).toBeVisible();`, não muda.) No fim do arquivo, acrescentar:

```ts
test("(g) o EditDialog leva a casca nova: 480 no desktop, preso embaixo no celular com a janela baixa, X com tooltip 'Fechar' e os nomes de hoje", async ({
  page,
}) => {
  await registerAdmin(page, "Ana Teste", uniqueEmail());
  const sector = await insertSector(db, `Setor ${unique()}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/setores");
  const edit = rowWith(page, sector.name).getByRole("button", {
    name: `Editar ${sector.name}`,
  });
  await edit.click();

  // Os nomes de hoje: o diálogo "Editar setor", a descrição com o nome do setor e o "Salvar alterações".
  const dialog = page.getByRole("dialog", { name: "Editar setor" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(sector.name, { exact: true })).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Salvar alterações" }),
  ).toBeVisible();

  // Desktop: 480 centrado, raio 32.
  await page.waitForTimeout(500);
  const box = await dialog.boundingBox();
  if (!box) throw new Error("o diálogo não tem caixa");
  expect(Math.abs(box.width - 480)).toBeLessThanOrEqual(1);
  expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThanOrEqual(2);
  await expect(dialog).toHaveCSS("border-top-left-radius", "32px");

  // O X: só ícone, com o nome "Fechar" e o tooltip "Fechar" (P47).
  const close = dialog.getByRole("button", { name: "Fechar" });
  await close.hover();
  await expect(
    page.locator('[data-slot="tooltip-content"]', { hasText: "Fechar" }),
  ).toBeVisible();

  // Esc fecha e o foco volta ao "Editar".
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(edit).toBeFocused();

  // Celular com a janela baixa (o teclado): preso embaixo a 12 das bordas, nunca mais alto que a janela menos 24, rolando por dentro.
  await page.setViewportSize({ width: 390, height: 420 });
  await edit.click();
  const phone = page.getByRole("dialog", { name: "Editar setor" });
  await expect(phone).toBeVisible();
  await page.waitForTimeout(500);
  const phoneBox = await phone.boundingBox();
  if (!phoneBox) throw new Error("o diálogo não tem caixa");
  expect(Math.abs(phoneBox.x - 12)).toBeLessThanOrEqual(1);
  expect(Math.abs(phoneBox.width - 366)).toBeLessThanOrEqual(1);
  expect(Math.abs(phoneBox.y + phoneBox.height - (420 - 12))).toBeLessThanOrEqual(
    1,
  );
  expect(phoneBox.height).toBeLessThanOrEqual(420 - 24 + 1);
  await expect(phone).toHaveCSS("max-height", "396px");
  await expect(phone).toHaveCSS("overflow-y", "auto");
  await expect(phone).toHaveCSS("border-top-left-radius", "32px");
});

test("(h) o diálogo do link de nova senha cabe a 390 sem rolagem horizontal e o X tem tooltip", async ({
  page,
}) => {
  const email = uniqueEmail();
  await registerAdmin(page, "Ana Teste", email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/equipe");
  await rowWith(page, email)
    .getByRole("button", { name: /^Gerar link de nova senha para / })
    .click();

  const dialog = page.getByRole("dialog", { name: "Link de nova senha" });
  await expect(dialog).toBeVisible();
  const link = dialog.getByLabel("Link para copiar");
  await expect(link).toHaveValue(/\/redefinir-senha/);
  await page.waitForTimeout(500);
  // A URL longa vive dentro do campo: o diálogo e a página não ganham rolagem horizontal.
  const overflow = await dialog.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }));
  expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
  expect(overflow.page).toBeLessThanOrEqual(0);
  const dialogBox = await dialog.boundingBox();
  const linkBox = await link.boundingBox();
  if (!dialogBox || !linkBox) throw new Error("sem caixa");
  expect(linkBox.x + linkBox.width).toBeLessThanOrEqual(
    dialogBox.x + dialogBox.width,
  );

  // O X com tooltip; o "Copiar link" de hoje continua.
  await expect(dialog.getByRole("button", { name: "Copiar link" })).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar" }).hover();
  await expect(
    page.locator('[data-slot="tooltip-content"]', { hasText: "Fechar" }),
  ).toBeVisible();
});
```

- [ ] **Step 14: Rodar o `cadastros.spec.ts` e ver passar**

Run: `bunx playwright test e2e/cadastros.spec.ts`
Expected: PASS nos oito (os seis de hoje e o `(g)` e o `(h)`). Reprova em "48" ou no raio: T6/T7 (a casca e o `pill-dialog`); no `not.toBe(danger-foreground)`: T7
(o `ConfirmDialog` do admin tem que ficar em `destructive`); no tooltip: T6 (o X com `Tooltip` "Fechar").

- [ ] **Step 15: `touch-targets.spec.ts`: a página, o diálogo de cancelar, o preview, o cancelamento inline e o "Apagar comentário?" a 390**

Em `e2e/touch-targets.spec.ts`, acrescentar `insertRequestComment` (já importado), `userIdByEmail` e `seedComments`:

```ts
import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertHandover,
  insertHandoverCorrection,
  insertHandoverItem,
  insertInvite,
  insertRequest,
  insertRequestComment,
  insertRequestItem,
  insertUser,
  isolateFirstAccess,
  openE2eDb,
  userIdByEmail,
} from "./db";
import {
  ago,
  seedComments,
  seedRequestBatch,
  seedSector,
  signUpAdmin,
  signUpOperator,
  test,
  unique,
} from "./helpers";
```

E, no fim do arquivo, o teste novo:

```ts
test("operador: a página da solicitação, o diálogo de cancelar, o preview aberto, o cancelamento inline e o 'Apagar comentário?' em /solicitacoes têm alvos de toque de 44px", async ({
  page,
}) => {
  test.slow();
  const world = await seedSector(db);
  const bruno = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const email = await signUpOperator(page, db, world.sector.id, "Ana Teste");
  const ana = await userIdByEmail(db, email);
  const draft = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: bruno.id,
  });
  const description = "Repor stretch do ULD 12";
  // Em separação, com origem, item e 55 comentários (o "Ver comentários anteriores" aparece) e um da Ana (o "Apagar").
  const open = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description,
    status: "in_transit",
    createdAt: ago(5 * 3_600_000),
    statusChangedAt: ago(3_600_000),
    originHandoverId: draft.id,
  });
  await insertRequestItem(db, {
    requestId: open.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await seedComments(db, {
    requestId: open.id,
    authorId: bruno.id,
    count: 54,
    prefix: "Nota",
  });
  await insertRequestComment(db, {
    requestId: open.id,
    authorId: ana,
    body: "Já separei metade",
    createdAt: ago(30_000),
  });
  // Cancelada (o motivo na linha do tempo e nos comentários) e parada há 5 dias (o selo âmbar).
  const cancelled = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: "Pedido repetido",
    status: "cancelled",
    cancelReason: "Pedido duplicado",
    createdAt: ago(7 * 3_600_000),
    statusChangedAt: ago(3 * 3_600_000),
  });
  const stale = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: bruno.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * 24 * 3_600_000),
  });

  for (const path of [
    `/solicitacoes/${open.id}`,
    `/solicitacoes/${cancelled.id}`,
    `/solicitacoes/${stale.id}`,
  ]) {
    await expectTouchSized(page, path);
  }

  // O diálogo de cancelar na página (campo, contador, "Voltar" e o botão sólido).
  await page.goto(`/solicitacoes/${open.id}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(page.getByRole("dialog", { name: "Cancelar solicitação" })).toBeVisible();
  expect
    .soft(await smallTargets(page), "diálogo Cancelar solicitação (página)")
    .toEqual([]);
  await page.keyboard.press("Escape");

  // O preview aberto sobre a Lista, o bloco de cancelamento inline e o "Apagar comentário?" de dentro dele.
  await page.goto("/solicitacoes?visao=lista");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: description, exact: true }).click();
  const sheet = page.getByRole("dialog", { name: /^Solicitação para / });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Comentar" })).toBeVisible();
  expect.soft(await smallTargets(page), "preview aberto").toEqual([]);

  await sheet.getByRole("button", { name: "Cancelar solicitação" }).click();
  await expect(sheet.getByLabel("Motivo do cancelamento")).toBeVisible();
  expect
    .soft(await smallTargets(page), "preview com o cancelamento inline")
    .toEqual([]);
  await page.keyboard.press("Escape");
  await expect(sheet.getByLabel("Motivo do cancelamento")).toHaveCount(0);

  await sheet.getByRole("button", { name: /^Apagar comentário de / }).click();
  await expect(
    page.getByRole("dialog", { name: "Apagar comentário?" }),
  ).toBeVisible();
  expect
    .soft(await smallTargets(page), "Apagar comentário? dentro do preview")
    .toEqual([]);
});
```

Run: `bunx playwright test e2e/touch-targets.spec.ts`
Expected: PASS em todos os testes (os de hoje e o novo). A lista de menores que 44 sai no relatório (`expect.soft`): cada item nomeia o
controle e o tamanho (ex.: `button "Apagar" 71x32`); o dono é a tarefa do controle (T15 "Apagar" e "Ver comentários anteriores", T13 os botões de
mover, T17 "Fechar" e "Abrir página completa").

- [ ] **Step 16: `hydration.spec.ts`: a página a 1440, a página a 390 com a sessão larga e o preview aberto**

Em `e2e/hydration.spec.ts`, acrescentar `insertRequestItem` ao import de `./db`:

```ts
import {
  buildInviteUrl,
  E2E_BASE_URL,
  insertHandover,
  insertHandoverItem,
  insertInvite,
  insertRequest,
  insertRequestComment,
  insertRequestItem,
  insertUser,
  openE2eDb,
} from "./db";
```

E, no fim do arquivo:

```ts
// A Solicitação completa e o preview refeitos (F): a página tem o cabeçalho e a grade (wrappers `display: contents`, ordem do celular por
// CSS, PD-E3) do servidor e o compositor e os botões do cliente; o preview só monta no cliente (a rota interceptada). Os quatro estados
// do protótipo: em separação (origem, item e comentário), parada, cancelada (motivo) e entregue.
async function seedDetailPages() {
  const world = await seedSector(db, { shiftCreatedAt: ago(10 * DAY_MS) });
  const author = await insertUser(db, {
    role: "operator",
    sectorId: world.sector.id,
    name: "Bruno Teste",
  });
  const origin = await insertHandover(db, {
    sectorId: world.sector.id,
    shiftId: world.shift.id,
    operationalDate: world.today,
    status: "draft",
    updatedBy: author.id,
  });
  const description = "Repor stretch do ULD 12";
  const moving = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description,
    status: "in_transit",
    createdAt: ago(3 * DAY_MS),
    statusChangedAt: ago(DAY_MS),
    originHandoverId: origin.id,
  });
  await insertRequestItem(db, {
    requestId: moving.id,
    itemId: world.stretch.id,
    quantity: 12,
  });
  await insertRequestComment(db, {
    requestId: moving.id,
    authorId: author.id,
    body: "Já separei metade",
    createdAt: ago(3_600_000),
  });
  const stale = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Repor fita de amarração",
    createdAt: ago(5 * DAY_MS),
  });
  const done = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Trocar lacres",
    status: "delivered",
    createdAt: ago(2 * DAY_MS),
    statusChangedAt: ago(DAY_MS),
  });
  const cancelled = await insertRequest(db, {
    sectorId: world.sector.id,
    createdBy: author.id,
    destinationId: world.destination.id,
    description: "Pedido repetido",
    status: "cancelled",
    cancelReason: "Pedido duplicado",
    createdAt: ago(2 * DAY_MS),
    statusChangedAt: ago(DAY_MS),
  });
  const checks: PageCheck[] = [
    { label: "/solicitacoes/<em separação>", url: `/solicitacoes/${moving.id}`, h1: 1 },
    { label: "/solicitacoes/<parada>", url: `/solicitacoes/${stale.id}`, h1: 1 },
    { label: "/solicitacoes/<entregue>", url: `/solicitacoes/${done.id}`, h1: 1 },
    {
      label: "/solicitacoes/<cancelada>",
      url: `/solicitacoes/${cancelled.id}`,
      h1: 1,
    },
    {
      label: "/solicitacoes/<em separação>?comentarios=100",
      url: `/solicitacoes/${moving.id}?comentarios=100`,
      h1: 1,
    },
  ];
  return { world, description, checks };
}

test("(j) admin: a Solicitação completa nos quatro estados e com ?comentarios=, a 1440", async ({
  page,
}) => {
  test.slow();
  const { checks } = await seedDetailPages();
  await signUpAdmin(page, db, "Ana Teste");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectHydrated(page, checks);
});

test("(k) celular: a Solicitação completa nos quatro estados, com a sessão aberta na janela larga", async ({
  page,
}) => {
  test.slow();
  const { checks } = await seedDetailPages();
  await signUpAdmin(page, db, "Ana Teste");
  // O caminho da reprodução da P125: a sessão nasce larga e a janela estreita depois (a ordem do celular e os tamanhos são CSS).
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHydrated(page, checks);
});

test("(l) Solicitações com o preview aberto (1440 e 390): nenhum id do cliente fora do portal e nenhum erro de hidratação", async ({
  page,
}) => {
  test.slow();
  const { world, description } = await seedDetailPages();
  await signUpAdmin(page, db, "Ana Teste");
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) =>
    errors.push(`${error.name}: ${error.message}`),
  );

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    errors.length = 0;
    await page.setViewportSize(viewport);
    await page.goto(`/solicitacoes?setor=${world.sector.id}&visao=quadro`);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
    const closed = await page.evaluate(snapshotDom);
    expect
      .soft(hydrationProblems(closed, 1, errors), `fechado (${viewport.width})`)
      .toEqual([]);

    // Abre pelo cartão (navegação no cliente: a rota interceptada) e espera o conteúdo trocar o esqueleto.
    await page.getByRole("link", { name: description, exact: true }).click();
    const sheet = page.getByRole("dialog", { name: /^Solicitação para / });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Comentar" })).toBeVisible();
    await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });

    // Os ids `_r_` do painel (e do tooltip do "Fechar") são legítimos: só existem no cliente, depois da hidratação. Qualquer outro
    // id do cliente na página, ou uma mensagem de hidratação, reprova.
    const portalIds = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "[data-base-ui-portal], [data-base-ui-portal] [id]",
        ),
      )
        .map((node) => node.id)
        .filter((id) => id !== ""),
    );
    const open = withoutIds(await page.evaluate(snapshotDom), portalIds);
    expect
      .soft(hydrationProblems(open, 1, errors), `preview aberto (${viewport.width})`)
      .toEqual([]);
    expect(
      portalIds.filter((id) => new Set(closed.ids).has(id)),
      "nenhum id do painel aparece no HTML do servidor (o painel só existe no cliente)",
    ).toEqual([]);
  }
});
```

Run: `bunx playwright test e2e/hydration.spec.ts`
Expected: PASS em todos (os de hoje e `(j)`, `(k)`, `(l)`). Um id `_r_` ou "id repetido" na página nomeia o filho que não pode ter
`useId` de cliente acima de um `Suspense` ou o `id` duplicado dos wrappers `display: contents` (T11); o dono é a tarefa que criou o elemento.

- [ ] **Step 17: Regressão do Dialog global nas telas vizinhas e o gate da tarefa**

Run: `bunx playwright test e2e/passagem.spec.ts -g "\(m\)"`
Expected: PASS (o diálogo "Descartar a correção?", "Continuar corrigindo" e "Descartar correção" mantêm os nomes de hoje).

Run: `bun run format` (grava a formatação do Biome nos arquivos de teste), depois `bun run lint` e `bun run check-types`
Expected: sem erro (o `check-types` cobre `e2e/` pelo `tsconfig.json`: `**/*.ts`).

Run: `bunx vitest run test/hydrationCheck.test.ts test/styleProbe.test.ts`
Expected: PASS (os puros que o E2E usa não mudaram).

- [ ] **Step 18: Commit**

Gravar a mensagem com a ferramenta Write em `.git/sdd/visual-solicitacao-detalhe/msg-task-20.txt`:

```text
test(e2e): Solicitação completa, preview e Dialog global refeitos

solicitacoes.spec: (b) reescrito para o preview com o cancelamento inline
e a regra do Esc (o primeiro fecha só o bloco, o segundo fecha o painel);
(d) reescrito para o Dialog novo (o erro toma o lugar do "Obrigatório.",
contador por pontos de código, teto de 500). Novos (z) a (ai): voltar ao
topo depois de mover, âncora de "Ver comentários anteriores", ordem do
celular (DOM, foco e tela) sem id repetido, lateral sticky com rolagem
interna e 200 passos, casca do Dialog preso embaixo a 390 com o teclado,
toast acima do diálogo e as provas por estilo computado (Dialog, preview,
h1 60/48/36 e o corte de 940, contraste e alvos da página).

cadastros: EditDialog e link de nova senha na casca nova, X com tooltip,
botão suave do admin mantido. touch-targets: página, diálogo, preview,
bloco inline e "Apagar comentário?" a 390. hydration: a página a 1440 e a
390 e o preview aberto.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
```

Run: `git add e2e/helpers.ts e2e/solicitacoes.spec.ts e2e/cadastros.spec.ts e2e/touch-targets.spec.ts e2e/hydration.spec.ts && git commit -F .git/sdd/visual-solicitacao-detalhe/msg-task-20.txt`
Expected: o `pre-commit` (`visual:names --staged`) e o `commit-msg` passam; um achado é texto a trocar, nunca hook a contornar.

---

### C3: E2E completo com build, antes dos passes visuais (controlador)

**Depende de:** Task 20

- [ ] Igual ao C1, agora com os cenários novos da Task 20 (o cancelamento inline com o Esc, o Dialog preso embaixo a 390 com o
      toast acima, a lateral sticky, a âncora, a ordem do celular, as provas por estilo computado).

---

### C4: Pixel perfect (controlador; Etapa 5 da skill, `templates/pixel-brief.md`)

**Depende de:** C3

- [ ] Cópias do protótipo: o `proto.config.mjs` passa a ler `DETAIL_REQUESTS` do vocabulário (Task 19);
      `bun run visual:proto --config=visual-solicitacao-detalhe/proto.config.mjs` sem sobra.
- [ ] `bun run visual:db` e `bun run visual:app dev` em segundo plano; `bun run visual:seed avatars`.
- [ ] `bun run visual:pairs --screen=solicitacao-detalhe --out=visual-solicitacao-detalhe --sufixo=-antes`; `measure.mjs` nas
      diferenças; correções como `fix(visual): …`; meta de 0,1 a 0,2% por par, resíduos explicados em `pixel.md` (os desvios da
      §2.4 da spec). Larguras 1440, 390, 1200 e 1100 (SF-E22), a sidebar recolhida num estado, os diálogos, o compositor e os
      estados do preview; e os pares da tela dona das peças tocadas: Passagens, Passagem de turno (o `TimelineStep`, o diálogo de
      descartar, o `ReadOnlySectorNotice`), Início, Solicitações (os selos, o `MoveStatusButton`, o preview).
- [ ] Valores finos levados ao pixel pela montagem: o `my-1` da linha do `TimelineStep` (o protótipo) contra "sem vão" da spec, o
      `ml-1` entre o selo e "N dias neste status", o `shadow-preview` contra o `shadow-lg` do `Sheet` (o `box-shadow` computado), o
      hover do `danger-soft` do cancelar, o gap do `Badge 2xl`, a borda do `outline` com `pill-dialog` no admin.
- [ ] Derrubar os servidores pelo PID no fim.

---

### C5: Legibilidade (controlador; Etapa 6, `templates/legibilidade-brief.md`)

**Depende de:** C4

- [ ] Configuração fora do git com os estados da F (a página nos cinco estados, os diálogos abertos, o preview aberto) e as
      vizinhas tocadas pelo Dialog global (o admin com o `EditDialog` e o `ConfirmDialog` abertos, a Passagem de turno com o
      diálogo de descartar), a 1440, 820 e 390, nos dois temas; correções como `fix(visual)`; `legibilidade.md`. Um achado só é
      defeito novo se o par não estiver na linha de contraste não-textual aceito da §2.4 da spec.

---

### C6: Revisão final em 3 lentes e rodada de correções (controlador; Etapas 7 e 8)

**Depende de:** C5

- [ ] `review-final.diff` (`2e123ca..HEAD`, sem `docs/superpowers` e sem `bun.lock`); lentes A (dados, servidor e segurança: o
      detalhe e os comentários com os campos novos, o escopo do operador, o cancelar e o apagar, o `error.tsx`), B (interface,
      acessibilidade, movimento, hidratação do preview, o Dialog global no app inteiro, o texto digitado) e C (testes,
      documentação, aderência ao plano e a triagem dos Minor do ledger), com verificação adversarial; `final-fixes-brief.md` com
      F1 a Fn (RED por estilo computado onde for foco, contraste ou tamanho) e a re-revisão do delta.

---

### C7: Documentos e portão (controlador; Etapas 9 e 10)

**Depende de:** C6

- [ ] Documentos da spec §11: `ui-registry.md`, `ui-tokens.md` (`--shadow-dialog`, `--shadow-preview`, `Badge 2xl`, `Button`
      `danger-solid`/`accent`/`pill-sm`/`pill-dialog`, `UserAvatar` 30, `Card panel`, `TimelineStep spacing`), `ui-rules.md` (o
      Dialog global: uma casca só; a pele por `layout`, nunca por contêiner), `library-docs.md` (o Dialog do Base UI com a casca e o
      `dialogMotion`; o `error.tsx` com `retry` no segmento interceptado), `architecture.md` (registro com SF-D1 a SF-D3, SF-E1 a
      SF-E25 e as decisões da montagem), `pendencias.md` (P47 e P54 resolvidas; P44 e P122 com `Atualização`; a pendência nova da
      SF-E24; o que a revisão final mandar), `progress-tracker.md`, `memory.md`; `node scripts/visual/registry-diff.mjs 2e123ca`
      com 0; guardas `uiRegistryDoc` e `pendenciasDoc` verdes.
- [ ] Portão: `check-types`, `lint`, Vitest em seis partes, contagem de arquivos de teste, `test:e2e`, `build`,
      `visual:names --range=main...HEAD`, nenhum arquivo do handoff no git, árvore limpa.
- [ ] Walkthrough didático no chat (`code-standards.md §9`); PR com `templates/pr-body.md`; o dono faz o merge. Depois do merge:
      o roteiro §2 e §3.

---
