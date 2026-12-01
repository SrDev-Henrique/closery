# Hotfix das regressões das telas (PRs #10–#14) — plano

> **Para agentes:** SUB-SKILL: `superpowers:subagent-driven-development`. Um subagente implementador por tarefa, revisão
> por tarefa (spec e qualidade), revisão final do branch. Os passos usam caixas (`- [ ]`).

**Objetivo:** corrigir as regressões P0 que os PRs #10–#14 deixaram na `main`, cada uma com um teste que falha antes e
passa depois, num PR curto.

**Arquitetura:** só correções pontuais nos componentes que existem. Nada de refazer tela: os estados completos do
handoff (observação em 3 estados, Resumo, Corrigir, Solicitações, Dashboard) ficam para as branches D–G. Onde a prova é
de cor, foco, tamanho ou layout, ela é por **estilo calculado** num navegador real (Playwright), além do teste de
componente.

**Stack:** Next.js 16 (App Router, Cache Components), React 19, Base UI, Tailwind 4, Vitest + Testing Library + PGlite,
Playwright.

**Origem:** a auditoria (fora do git) em `.git/sdd/auditoria/`. Os ids (PT-01, PA-03…) são dela. Os relatórios por
frente têm a evidência, linha a linha: `passagem-de-turno.md`, `passagens.md`, `transversal.md` e `restantes.md`.

## Restrições globais

- Só tokens: nunca hex cru nem classe de cor crua do Tailwind. Tema claro **e** escuro em toda mudança (AGENTS.md).
- Todo campo de digitação tem **16px em todos os breakpoints** (`text-base md:text-base`); o contador tem 16px no celular
  e **20px** no desktop (`md:text-[20px]`) (`ui-rules.md §2.3`).
- Foco visível em todo controle (WCAG 2.4.7): contorno de 2px sólido, com `outline-offset-2` quando o campo tem a
  mesma cor da tinta (`ui-rules.md §6`).
- Rótulo de ação nomeia o resultado ("Descartar correção", nunca "OK" nem "Sim") (`ui-rules.md §2.4`).
- Teste que só cobre o caminho feliz não conta: erro, limites e permissão negada (`code-standards.md §7`).
- Nenhum nome de pessoa, e-mail ou texto operacional dos protótipos em arquivo versionado nem em mensagem de commit.
  Use só os nomes fictícios que já existem nos testes.
- `bun run test` (Vitest), **nunca** `bun test`. Para rodar só alguns arquivos: `bunx vitest run <arquivos>`.
- E2E: `bun run test:e2e -- e2e/regressoes.spec.ts` (sobe banco efêmero e build de produção na porta 3200; cerca de
  1 a 2 min). Nunca matar processo na porta 3000.
- Commits: Conventional Commits em português, sem acento quebrado. Grave a mensagem num arquivo em `.git/sdd/hotfix/` com
  a ferramenta Write e use `git commit -F <arquivo>` (heredoc com acento quebra no Bash desta máquina). Toda mensagem
  termina com a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. O hook `pre-commit` roda o
  `visual:names --staged`: se ele recusar, troque o texto, nunca pule o hook.
- `refactor` nunca no mesmo commit de `fix`. Este plano não pede refactor.

---

### Task 1: Tokens que não existem e o guarda que os recusa (PT-01, PA-02, TR-06)

**Arquivos:**
- Modificar: `src/components/passagens/QuantityCounter.tsx`, `src/components/passagens/ItemLineField.tsx`,
  `src/components/passagens/ConfirmReceiptForm.tsx`, `src/components/passagens/CorrectionForm.tsx`,
  `src/components/passagens/HandoverDetail.tsx`, `src/components/passagens/CorrectionsTimeline.tsx`,
  `src/components/passagens/ShiftSelect.tsx` e qualquer outro `.tsx` em `src/` com `surface2`
  (`grep -rn surface2 src`).
- Modificar: `src/app/globals.css` (linha do `--shadow-menu`), `.context/ui-tokens.md` (onde documenta `var(--line)`).
- Criar: `src/app/themeTokens.test.ts` (o guarda novo).
- Criar: `e2e/regressoes.spec.ts` (as provas por estilo calculado deste hotfix; as tarefas seguintes acrescentam casos).

**Correção:**
1. `bg-surface2` → `bg-accent`, `hover:bg-surface2` → `hover:bg-accent`, `data-highlighted:bg-surface2` →
   `data-highlighted:bg-accent`. `surface2` é o nome do protótipo; no app é `accent` (`ui-tokens.md`).
2. `globals.css`: `--shadow-menu: 0 20px 50px rgba(0,0,0,.35), 0 0 0 1px var(--border);` (o `--line` do protótipo é o
   `--border` do app). Conferir os dois temas.
3. `HandoverDetail.tsx` (marcador da linha do tempo, TR-06): `border-muted/50` → `border-muted-foreground/60` (o mesmo
   de `HistoryRowItem.tsx`). `--muted` tem o valor do `--card` nos dois temas, então o tracejado some.
4. `ui-tokens.md`: o `--shadow-menu` documentado com `var(--border)`; uma linha dizendo que `surface2`/`line` do
   protótipo são `accent`/`border` no app (se ainda não estiver escrito assim).

**O guarda (`src/app/themeTokens.test.ts`)** tem duas regras, cada uma uma função pura testada com exemplos:
- **(a) Utilitário de cor que não gera CSS.** Toda classe com prefixo de cor (`bg-`, `text-`, `border-`, `ring-`,
  `outline-`, `fill-`, `stroke-`, `divide-`, `placeholder-`, `caret-`, `accent-`, `decoration-`, `shadow-`, com qualquer
  variante antes, como `dark:`, `hover:`, `data-highlighted:`) usada nos `.tsx` de `src/components` e `src/app` (fora
  `*.test.tsx`) tem de gerar CSS. Use o compilador do próprio Tailwind para decidir: `compile` do `@tailwindcss/node`
  (já instalado como dependência do `@tailwindcss/postcss`; confira em `node_modules/@tailwindcss/node`) sobre o
  `src/app/globals.css`, e `build([candidato])` para cada candidato; um candidato que não produz a própria regra é
  recusado. Se o `compile` não for viável no Vitest, a alternativa aceita é: o nome da cor tem de existir como
  `--color-<nome>` no `@theme` do `globals.css` (ou ser `transparent`, `current`, `inherit`, `black`, `white`), e os
  valores que não são cor (`text-base`, `border-0`, `outline-none`, `shadow-menu`…) ficam numa lista explícita por
  prefixo, comentada. Escolha uma, documente no cabeçalho do arquivo e diga qual no relatório.
- **(b) `var(--x)` sem definição.** Todo `var(--nome)` do `src/app/globals.css` aponta para uma propriedade definida
  (`--nome:`) no próprio `globals.css` ou num CSS que ele importa e existe no repo; ficam fora só as do Tailwind
  (`--tw-*`, `--spacing`, `--default-*` e as do `@theme`) e as das fontes do `next/font` (`--font-*`), numa lista
  explícita e comentada.
- Os dois testes de exemplo obrigatórios: `bg-surface2` é recusado pela regra (a) e
  `--shadow-menu: 0 0 0 1px var(--line)` é recusado pela regra (b); `bg-accent`, `data-highlighted:bg-accent`,
  `text-base` e `var(--border)` passam. E o teste que varre o repo passa depois da correção (e falharia antes:
  confira com `git stash` ou revertendo uma linha, e diga no relatório).

**Prova por estilo calculado (`e2e/regressoes.spec.ts`):** abrir a Passagem de turno de um usuário de teste (veja como
`e2e/passagem.spec.ts` entra e semeia) e conferir, nos dois temas:
- o `getComputedStyle(...).boxShadow` do popover do turno aberto (classe `shadow-menu`) **não** é `none`;
- a opção destacada do popover (setas do teclado) tem `backgroundColor` diferente do fundo do popover;
- a pílula do contador tem `backgroundColor` igual à cor do token `--accent` daquele tema (não transparente).

- [ ] Escrever o guarda e os exemplos; rodar `bunx vitest run src/app/themeTokens.test.ts` e ver falhar no repo
- [ ] Aplicar a correção; o guarda passa; `bunx vitest run src/app` passa (rawColors, themeContrast, mutedBackground)
- [ ] Escrever `e2e/regressoes.spec.ts` com as três provas; ver falhar antes da correção (ou justificar) e passar depois
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commit `fix(tokens): troca surface2 e --line pelos tokens do app e cria o guarda`

---

### Task 2: Campos legíveis e com foco (PT-03, PT-04, PT-06, PA-09)

**Arquivos:**
- Modificar: `src/components/passagens/ItemLineField.tsx`, `ConfirmReceiptForm.tsx`, `CorrectionForm.tsx`,
  `QuantityCounter.tsx`, `HandoverFields.tsx`, `ShiftSelect.tsx` (o `DarkField` e o gatilho),
  `src/components/passagens/PeriodSegmented.tsx` (os dois campos de data), `src/app/globals.css`.
- Testes: os `*.test.tsx` vizinhos desses componentes; `src/app/themeContrast.test.ts`; `e2e/regressoes.spec.ts`.

**Correção:**
1. **16px (PT-03, TR-09).** O `Input` e a `Textarea` base têm `md:text-sm`, que o `twMerge` mantém ao lado de
   `text-[15px]`. Em cada campo de digitação desses arquivos (observação do item, observação do recebimento, motivo da
   correção, os dois campos de data do Intervalo), troque `text-[15px]` por `text-base md:text-base`. No valor do contador
   (`QuantityCounter`), `text-base md:text-[20px]`. Não mude o `input.tsx` nem o `textarea.tsx` base (blast radius).
   Restaure o teste "a observação aceita 200 caracteres, com fonte de 16px" em `ItemLineField.test.tsx` (hoje reescrito
   como "15px do protótipo"); o histórico está em `git log -p -- src/components/passagens/ItemLineField.test.tsx`.
2. **Ajuda do cartão amarelo (PT-04).** Em `HandoverFields.tsx`, a `FieldDescription` do campo "Fica para o próximo
   turno" (cartão `bg-highlight`) usa `text-on-highlight-muted`; a textarea desse cartão usa `bg-on-pastel-soft`, sem
   borda, e foco `focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-on-pastel`. Acrescente ao
   `themeContrast.test.ts` o par `--on-highlight-muted` sobre `--highlight` (≥ 4,5:1) nos dois temas.
3. **Foco nos campos escuros (PT-06).** No `DarkField` de `ShiftSelect.tsx`, o `<label>` ganha
   `focus-within:outline-2 focus-within:outline-solid focus-within:outline-offset-2 focus-within:outline-on-pastel`
   (o input tem `outline-none` e nenhum substituto). O gatilho do `ShiftSelect` ganha `outline-offset-2` no foco.
4. **Ícone do calendário (PT-06).** Os campos de data escuros (`DarkField`) declaram `color-scheme: dark` (classe
   `scheme-dark` do Tailwind 4, ou regra no `globals.css`), para o ícone nativo do calendário sair claro sobre o
   `--on-pastel` nos dois temas.
5. **Foco nas datas do Intervalo (PA-09).** Em `PeriodSegmented.tsx`, o `<label>` de cada data ganha
   `focus-within:ring-2 focus-within:ring-ring` (ou contorno equivalente); o input continua `outline-none`.

**Provas:**
- Componente: classes `text-base` e `md:text-base` (ou `md:text-[20px]` no contador) presentes, e `text-[15px]`
  ausente, em cada campo; o teste de 200 caracteres restaurado.
- `e2e/regressoes.spec.ts`, por estilo calculado:
  - `fontSize` de **16px** a 390px **e** a 1440px na observação do item, no motivo da correção (se o E2E já chega lá;
    senão, a observação do recebimento) e nos campos de data do Intervalo em `/passagens`; o valor do contador com
    16px a 390 e 20px a 1440;
  - foco por teclado (Tab) no campo de data escuro da Passagem de turno: o `<label>` tem `outlineStyle` `solid`,
    `outlineWidth` `2px` e `outlineOffset` `2px`;
  - foco por teclado no campo de data do Intervalo: `boxShadow` diferente de `none` ou contorno sólido no `<label>`;
  - o `colorScheme` do campo de data escuro é `dark`.

- [ ] Testes de componente e do E2E escritos; ver falhar
- [ ] Correção; os testes passam; `bunx vitest run src/components/passagens src/app`
- [ ] `bun run test:e2e -- e2e/regressoes.spec.ts`
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commit `fix(passagem): campos de 16px, ajuda legível no cartão amarelo e foco visível`

---

### Task 3: Comportamento da Passagem de turno (PT-05, PT-02, PT-D1)

**Arquivos:**
- Modificar: `src/components/passagens/ShiftSelect.tsx`, `HandoverHeader.tsx`, `ItemLineField.tsx`,
  `CorrectionForm.tsx`.
- Testes: `HandoverHeader.test.tsx`, `ItemLineField.test.tsx`, `CorrectionForm.test.tsx` (crie se não existir).

**Correção:**
1. **Trava do turno (PT-05).** `ShiftSelect` aceita `disabled?: boolean` e passa ao `Root` do Select da Base UI.
   `HandoverHeader` passa `disabled={busy}`, como já faz com a data. Teste: com `busy` verdadeiro, o gatilho do turno
   está desabilitado e não abre; com falso, abre.
2. **Observação do item (PT-02).** Hoje o `draft` e o `note` do pai andam juntos (o `onChange` chama `onNoteChange`), então
   o ✓ fica sempre desabilitado e o X/Esc "restaura" o próprio texto digitado e ainda o grava. Correção mínima (os três
   estados completos do handoff ficam para a branch D):
   - guarde em estado local a **referência** = o valor de `note` no momento em que o editor abre; ela só muda no ✓ ou
     no Enter (passa a ser o texto confirmado);
   - **X e Esc** voltam o campo à referência: `setDraft(ref)`, `onNoteChange(ref)`, `onNoteCommit(ref)`; se a referência
     é vazia, o editor fecha;
   - **✓ e Enter** confirmam: `onNoteCommit(draft)`, a referência vira `draft`; se `draft` é vazio, o editor fecha;
   - o ✓ fica **desabilitado só** quando o campo está vazio **e** a referência é vazia;
   - o blur continua gravando o texto digitado (o texto nunca se perde ao sair da página).
   Testes obrigatórios, com um **pai que guarda estado** (como o `HandoverForm`: `onChange` → `setValues`); o rascunho
   de auditoria `.git/sdd/tmp-testes/auditoria-nota.test.tsx` mostra o harness e as duas falhas de hoje:
   - depois de digitar, o ✓ está habilitado;
   - X depois de digitar sobre observação vazia: o editor fecha, o último commit é `""` e o campo reaberto está vazio;
   - Esc depois de editar uma observação existente ("abc" → "abcd"): o campo volta a "abc" e o último commit é "abc";
   - ✓ confirma: depois do ✓, editar e apertar Esc volta ao texto confirmado, não ao de antes;
   - ✓ com o campo vazio e referência vazia está desabilitado (limite); com o campo esvaziado sobre referência "abc",
     habilitado, e confirmar grava `""` e fecha;
   - `disabled` do componente desabilita X e ✓ (permissão negada/salvando).
3. **"Cancelar" de "Corrigir com motivo" (PT-D1).** Hoje é um `Link` que descarta tudo sem perguntar. Quando o formulário
   tem alteração (algum valor diferente do inicial) **ou** motivo com texto, o clique abre um diálogo de confirmação
   (o `Dialog` de `src/components/ui/dialog.tsx`), com título "Descartar a correção?", texto "As alterações e o motivo
   digitados serão perdidos." e duas ações: "Continuar corrigindo" (fecha o diálogo, foco volta ao "Cancelar") e
   "Descartar correção" (navega para o `backHref`). Sem alteração e sem motivo, o "Cancelar" navega direto, sem
   diálogo. O botão segue com o visual atual (`buttonVariants({ variant: "surface", size: "pill" })`, `bg-accent`).
   Testes: sem alteração navega direto; com motivo digitado abre o diálogo; "Continuar corrigindo" mantém o texto;
   "Descartar correção" navega; alteração de quantidade sem motivo também pede confirmação; motivo só com espaços não
   conta como texto.

- [ ] Testes escritos; ver falhar
- [ ] Correção; `bunx vitest run src/components/passagens`
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commits separados: `fix(passagem): trava o turno enquanto salva`, `fix(passagem): X e Esc descartam a edição da
      observação` e `fix(passagem): Cancelar da correção pede confirmação`

---

### Task 4: Passagens e Solicitações (PA-01, PA-03, PA-23, R-04)

**Arquivos:**
- Modificar: `src/components/passagens/PeriodSegmented.tsx`, `HistoryFilters.tsx`, `HistoryFiltersSheet.tsx`,
  `HandoverHistory.tsx`, `src/components/solicitacoes/RequestFiltersForm.tsx`.
- Testes: `HandoverHistory.test.tsx`, `HistoryFilters*.test.tsx`, `RequestFiltersForm.test.tsx` (ou o teste de tela de
  Solicitações que cobre os filtros), `e2e/regressoes.spec.ts`.

**Correção:**
1. **Período centralizado (PA-01).** O `Radio.Root` da Base UI renderiza um `<span>`; acrescente
   `inline-flex items-center justify-center` (e `text-center`) a cada opção. Prova no E2E: a 1440px e a 390px (na
   folha), o centro horizontal do texto de cada opção fica a no máximo 2px do centro da opção (`getBoundingClientRect`
   de um `Range` sobre o texto, ou de um `<span>` interno se houver).
2. **Datas do Intervalo seguem a URL sem tirar o foco (PA-03).** `HistoryFilters` e `HistoryFiltersSheet` guardam
   `from`/`to` em `useState` inicializado uma vez. Ressincronize o rascunho quando `filters.period`, `filters.from` ou
   `filters.to` mudarem, **sem remontar o campo** (remontar tira o foco de quem digita a cada data válida): use o padrão
   do React de ajustar o estado quando a prop muda ("Storing information from previous renders": guardar a chave
   anterior em estado e comparar durante o render). Restaure o teste apagado "os controles dos filtros seguem a URL:
   'Limpar filtros' e troca de setor não deixam estado velho" (`git show e72170f:src/components/passagens/HandoverHistory.test.tsx`,
   por volta da linha 228), adaptado à barra nova. Acrescente: as datas mostram o intervalo corrigido pelo servidor
   (limite de 93 dias / futuro) quando o `filters` vem corrigido; e digitar a primeira data não tira o foco do campo.
3. **`?turno=` saneado (PA-23).** Em `HandoverHistory.tsx`, o `shiftId` passa pela mesma limpeza do `itemId`: se não
   está entre os turnos do setor, vira `null`. Testes: turno de outro setor e id inexistente não aparecem na pílula
   (nada de UUID na tela) e não contam no contador de filtros; turno válido continua aplicado.
4. **Filtros de Solicitações visíveis (R-04).** Desfaça o colapso do `RequestFiltersForm` (commit `f930889`): os
   filtros ficam sempre visíveis, como antes; sai o botão "Filtros" de alternar e o estado `expanded`. A busca continua
   no topo. Testes: com um link filtrado (`?status=…` ou outro filtro), o controle aparece com o valor; depois de
   aplicar, os controles continuam visíveis. A tela E inteira será refeita pela skill depois; aqui é só a regressão.

- [ ] Testes escritos; ver falhar
- [ ] Correção; `bunx vitest run src/components/passagens src/components/solicitacoes`
- [ ] Casos de PA-01 no `e2e/regressoes.spec.ts`; `bun run test:e2e -- e2e/regressoes.spec.ts`
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commits separados por achado: `fix(passagens): centraliza o Período`, `fix(passagens): datas do Intervalo seguem a
      URL`, `fix(passagens): ignora turno de outro setor na URL` e `fix(solicitacoes): filtros sempre visíveis`

---

### Task 5: Documentos (feito pelo controlador)

- `progress-tracker.md`: estado real das telas (C e D parciais; E, F e G "não iniciadas, só Etapa 0") e a linha do
  hotfix.
- `pendencias.md`: o que ficou devido entra como `Aberto, não triado`; as pendências que este hotfix fecha mudam de
  seção com uma `Atualização` datada (2026-11-30).
- `ui-registry.md`: as entradas tocadas (`ShiftSelect` com `disabled`, `ItemLineField`, `RequestFiltersForm`).
- Registro da decisão do dono sobre o commit `16a4212` e os 40 commits com atribuição incorreta (sem citar o termo).
