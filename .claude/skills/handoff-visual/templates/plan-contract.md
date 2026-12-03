# Contrato do plano: visual do lote `<slug>` (telas `<tela>`, branches `feat/visual-<slug>-<tela>`, base `<base>`)

Você vai **redigir** tarefas de um plano de implementação, não implementar. O plano final junta os rascunhos de vários
redatores; por isso todos seguem **este contrato** (nomes, tipos, props, arquivos, comandos e ordem). Se um nome daqui
não servir, siga com o nome do contrato e registre o problema em "Dúvidas para o controlador" no seu rascunho.

Num lote de uma tela só, `<tela>` = `<slug>` e a branch é `feat/visual-<slug>`.

## Fontes de verdade (leia antes)

- **Spec:** `docs/superpowers/specs/<data>-visual-<slug>-design.md`, com uma seção por tela. **A spec manda.** As seções
  que cada tarefa implementa estão na tabela de tarefas.
- **Handoff** (fora do git), um por tela: `.git/sdd/visual-<slug>/handoff-<tela>/README.md`, o protótipo `.dc.html`
  (leia como TEXTO: CSS e marcação de referência) e as screenshots (escala reduzida; só para entender o visual). Os
  valores finos vêm do protótipo renderizado (`.git/sdd/visual-<slug>/ref/<tela>/`) e das medidas da spec.
- **Roteiro e mapa** (fora do git): `.git/sdd/roadmap/roteiro.md` (§3, as peças compartilhadas; §2.5, a fila dos lotes) e
  `.git/sdd/roadmap/map-<slug>.md`. Contexto, não fonte de nomes: os nomes são os deste contrato.
- **Regras:** `AGENTS.md` (no seu contexto), `.context/ui-rules.md`, `.context/ui-tokens.md`, `.context/ui-registry.md`,
  `.context/code-standards.md`, `.context/library-docs.md`, `.context/architecture.md`, `.context/pendencias.md`
  (cabeçalho "Como adicionar").
- **Next.js:** para qualquer API do Next, leia `node_modules/next/dist/docs/`.
- **O código atual:** leia CADA arquivo que a sua tarefa toca antes de escrever o passo que o muda.

## Proibições

- Pessoas e textos: só Ana Teste, Bruno Teste, Carla Teste e Diego Teste e o vocabulário de `scripts/visual/vocabulary.mjs`. Nome de
  pessoa, e-mail ou texto operacional (descrição, frase, item, destino) do protótipo e das screenshots nunca entra no
  rascunho.
- Sem suíte inteira, build, E2E nem servidor (pouca memória). Pode rodar `git`, `grep`, `ls` e, para confirmar uma API,
  um teste de UM arquivo (`bunx vitest run <arquivo>`).
- O seu único arquivo de saída é o rascunho: nenhum arquivo do repositório muda.
- Porta 3000 nunca. Segredo e `.env.local` nunca impressos.
- Só tokens em `.tsx` (nenhum hex cru nem classe de cor crua do Tailwind).

## Global Constraints

As de `.git/sdd/visual-<slug>/global-constraints.md`. Elas vão **uma vez** no cabeçalho do plano; os briefs de tarefa e
de revisão apontam esse caminho em vez de colar o bloco.

## Dois níveis de tarefa

Toda tarefa tem no cabeçalho `**Nível:** Contrato` ou `**Nível:** Padrão`.

**É Contrato** a tarefa que mexe em:

- dados, SQL e agregação;
- Server Action, permissão e escopo por papel ou setor;
- migração;
- rota nova, layout, `Suspense` e hidratação, e o espelho do `@detalhe`;
- tokens e `globals.css`;
- primitivo compartilhado (`src/components/ui`, peça do §3 do roteiro);
- Dialog, Sheet, foco e teclado;
- movimento (os dois ramos);
- prova por estilo computado (foco, contraste, tamanho);
- a promoção da configuração de tela com a criação do estado do seed;
- **a primeira ocorrência de um padrão no lote**: a tarefa da tela piloto que as outras copiam.

**É Padrão** o resto: a tarefa que repete um padrão que uma Contrato já fixou (a segunda e as seguintes telas, uma lista,
um formulário, um cabeçalho igual ao do piloto). Na dúvida entre os dois, é Contrato.

## Formato de cada tarefa (obrigatório)

### Contrato (o formato de hoje)

````markdown
### Task N: <título curto>

**Nível:** Contrato · **Spec:** §x.y · **Redator:** Rx · **Depende de:** Tn · **PR:** <tela>

**Files:**
- Create: `caminho/exato`
- Modify: `caminho/exato` (o que muda)
- Delete: `caminho/exato`
- Test: `caminho/exato.test.ts(x)`

**Interfaces:**
- Consumes: <nomes e assinaturas exatas de tarefas anteriores, deste contrato>
- Produces: <nomes e assinaturas exatas que tarefas seguintes usam, deste contrato>

- [ ] **Step 1: Escrever o teste que falha**

```ts
// código COMPLETO do teste
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bunx vitest run caminho/arquivo.test.ts`
Expected: FAIL com "<mensagem>"

- [ ] **Step 3: Implementar**

```tsx
// código COMPLETO do arquivo (ou do trecho, com o contexto para achar o lugar exato)
```

- [ ] **Step 4: Rodar e ver passar**
...
- [ ] **Step N: Commit**

Mensagem gravada com Write em `.git/sdd/visual-<slug>/msg-task-N.txt`;
`git add <arquivos> && git commit -F .git/sdd/visual-<slug>/msg-task-N.txt`.
Mensagem: `<tipo>(<escopo>): <resumo em pt-BR>` + corpo curto + linha final
`Co-Authored-By: Claude <modelo> <noreply@anthropic.com>` (o `<modelo>` é o de quem implementar a tarefa; o
controlador o preenche no brief).
````

### Padrão (sem corpo de código, de 30 a 80 linhas)

````markdown
### Task N: <título curto>

**Nível:** Padrão · **Spec:** §x.y · **Redator:** Rx · **Depende de:** Tn · **PR:** <tela>

**Files:**
- Create: `caminho/exato`
- Modify: `caminho/exato` (trecho e âncora de contexto)
- Test: `caminho/exato.test.ts(x)`

**Interfaces:** assinaturas exatas, props, tokens, `data-*` e os textos de interface.

**Valores:** px, tokens e a seção da spec ou do `medidas.md` de onde vêm (só os que o código não deixa adivinhar).

**Como a Task <X>:** a tarefa Contrato que serve de molde e o que muda em relação a ela.

**Testes:** a lista de testes nomeados, cada um com o que afirma. Harness ou mock que o teste precisa e que a tarefa
molde não traz (ex.: um boundary de erro) vai descrito aqui.

**Armadilhas:** só as que se aplicam a esta tarefa.

**Verificação:** os arquivos tocados e os guardas que a tarefa pode quebrar (o registro, as rotas, o contraste, o
`mutedBackground`):
`bunx vitest run <arquivos>`, `bun run check-types`, `bun run lint`.

**Commit:** `<tipo>(<escopo>): <resumo em pt-BR>` (mensagem gravada com Write, como na Contrato).
````

Exemplo curto de Padrão, com nomes inventados:

````markdown
### Task 7: Contador de pendências na lista

**Nível:** Padrão · **Spec:** §3.2 · **Redator:** R2 · **Depende de:** T4 · **PR:** `<tela>`

**Files:**
- Create: `src/components/<tela>/ContadorPendencias.tsx`
- Modify: `src/app/(app)/<tela>/page.tsx` (o cabeçalho da lista, depois do título `h1`)
- Test: `src/components/<tela>/ContadorPendencias.test.tsx`

**Interfaces:**
- `ContadorPendencias({ total, className }: { total: number; className?: string }): JSX.Element`
- `data-slot="contador-pendencias"`; texto "1 pendência" e "N pendências"; com `total = 0`, "Nenhuma pendência".

**Valores:** nenhum novo; os da Task 4 (spec §3.1).

**Como a Task 4:** igual ao `ContadorAvisos` da Task 4 (mesma estrutura, mesmo `Badge`); muda o texto e o `data-slot`.

**Testes:**
- `mostra o plural`: com `total = 3`, o texto "3 pendências" está na tela.
- `mostra o singular`: com `total = 1`, o texto é "1 pendência".
- `mostra o vazio`: com `total = 0`, o texto é "Nenhuma pendência".
- `limita o máximo`: com `total = 1000`, o texto é "999+ pendências".
- `a página lista depois do título`: no DOM, o contador vem depois do `h1` e antes da lista.

**Armadilhas:** `leading-[normal]` depois do `text-*`; o `Badge` sem borda transparente.

**Verificação:** `bunx vitest run src/components/<tela>/ContadorPendencias.test.tsx`, `bun run check-types`,
`bun run lint`.

**Commit:** `feat(<tela>): contador de pendências na lista`.
````

### Regras do formato

- **Contrato:** passos de 2 a 5 minutos. TDD: teste antes do código. **Código completo em todo passo que muda código**
  ("igual à tarefa X", "adicione validação", "TODO" e "TBD" não contam como código). **Código completo só nas
  Contrato.**
- **Padrão:** nenhum corpo de código. O implementador escreve primeiro os testes da lista (vermelho), depois o código
  seguindo a tarefa molde (verde), e registra no relatório o que decidiu e o plano não fixou. O plano fixa o que o
  código não deixa adivinhar: assinaturas, textos, `data-*`, tokens e o que cada teste afirma.
- **Testes provam o efeito.** Cobrem erro, limite (vazio, zero, máximo, nome longo, 5 setores), permissão negada e
  corrida, quando houver trava (`code-standards.md §7`), além do caminho feliz. Teste de componente segue o `*.test.tsx`
  vizinho e afirma papel, nome acessível, estado (`aria-*`, `data-state`), texto, ordem no DOM, chamada de callback ou
  de action, navegação e erro mostrado. **A asserção de classe** (`toHaveClass`, `className` contém, `class=`) **só vale onde a classe é o
  contrato:** token proibido e cor crua (os guardas), o ramo de movimento reduzido, `accent` no lugar de `muted` dentro
  de `card` e o mapa variante → classe de um primitivo de `src/components/ui`, uma vez por variante.
- **Testes por camada** (regra de 2026-12-02, aprovada pelo dono; meta de 3 a 4 mil linhas de teste unitário por tela, no lugar de 10 mil):
  1. **Domínio e servidor** (Vitest + PGlite): a profundidade de sempre, sem corte: regra de negócio, permissão, validação, limites, SQL e agregação, rastro de correção e corrida.
  2. **Componente** (jsdom): só comportamento: o que aparece em cada estado, a interação, o nome acessível e o erro mostrado. Nada de texto fixo, classe, tamanho ou espaçamento. O texto entra só quando é comportamento: o rótulo de uma ação ou a mensagem de erro, em geral como o nome que o teste usa para achar o botão. A asserção de classe como contrato fica só nos guardas (cor crua, token proibido, `accent` no lugar de `muted`) e nos primitivos de `src/components/ui` (mapa variante → classe, ramo de movimento reduzido).
  3. **E2E, por tela:** o fluxo principal, uma permissão negada e um ou dois erros críticos. Foco, contraste e alvo de 44 px vão num spec só, parametrizado por rota, e não elemento a elemento.
  4. **Pixel e legibilidade** cuidam do texto, do tamanho, do espaçamento, da cor e da quebra de linha.
  O "erro, limite e permissão negada sempre" do `AGENTS.md` fica cumprido pelas camadas 1 e 3. Os testes que já existem não se reescrevem.
  Na lista "Testes" de cada tarefa, cada teste diz a camada em que vive.
- Foco, contraste e tamanho ganham prova por estilo computado (E2E, `probe` ou `measure`), no spec parametrizado por
  rota. Medida e espaçamento ficam com o pixel.
- Cada tarefa lista os testes existentes que mudam (`grep -rl <nome> src test e2e`) e mostra a mudança. Teste de classe
  existente que quebra numa correção vira a prova certa no mesmo commit; o que não quebrou não se reescreve.
- **Arquivo grande tocado por várias tarefas** (nos dois níveis): o plano dá o trecho com uma âncora de contexto, nunca o
  arquivo inteiro.
- Componente visual novo ou mudado: entrada nova ou `Histórico` datado (<data>) no `ui-registry.md`, no mesmo commit.
- Arquivo com acento: a ferramenta Write.

## Tarefas, donos e dependências

As extrações de peça que já existe (`refactor`) vêm primeiro, cada uma com os pares da tela dona rerodados. Depois vêm as
peças comuns do lote e a tela piloto; as outras telas vêm em seguida, na ordem do roteiro. A coluna **PR** diz em que PR
(em que tela) cada tarefa entra.

Por tela, uma tarefa cria o estado do seed (`scripts/visual/seed/states/<tela>.ts`, registrado no `STATES` de
`scripts/visual/seed/states/index.ts`, com o prefixo `<tela>:`) e promove o rascunho
`.git/sdd/visual-<slug>/screen-<tela>.mjs` para `scripts/visual/screens/<tela>.mjs` (skill, Etapa 3). **A tarefa que
promove a configuração já traz as simulações de medida** (o campo `css` do estado, como o alvo de 44 px a 390, que é
"simulação de medida, nunca correção") **e as máscaras do shell**, para que nada disso apareça no meio do pixel. Cada
máscara cobre só o shell (sidebar, cabeçalho global, imagens): nenhuma região da tela (rail, cartões, listas) pode ficar
escondida.

As tarefas do controlador (C1 a C5, sem número de Task) se repetem **por PR**, no fim das tarefas dele, na ordem da
skill:

- C1: E2E parcial com build, depois da fundação do PR (`e2e/hydration.spec.ts`; `e2e/prefetch.spec.ts` quando o PR cria
  página em `src/app/(app)` ou espelho do `@detalhe`; `e2e/<tela>.spec.ts` só se já existir; e os specs que a fundação
  toca);
- C2: E2E completo com build, antes dos passes visuais;
- C3: pixel;
- C4: legibilidade;
- C5: documentos e portão.

| # | Tarefa | Nível | Spec | Redator | Depende de | PR | Commit |
|---|---|---|---|---|---|---|---|
| 1 | `<extração>` | Contrato | §x | R1 | — | `<tela>` | `refactor(<escopo>): …` |
| 2 | `<tarefa piloto>` | Contrato | §x | R1 | 1 | `<tela>` | `feat(<escopo>): …` |
| 3 | `<tarefa que repete o piloto>` | Padrão | §x | controlador | 2 | `<tela 2>` | `feat(<escopo>): …` |
| C1 | `bun run test:e2e e2e/hydration.spec.ts` (+ `e2e/prefetch.spec.ts` se há página ou espelho novo; `e2e/<tela>.spec.ts` só se já existir) e os specs que a fundação toca | — | §x | controlador | `<última tarefa de fundação>` | `<tela>` | nenhum |
| C2 | `bun run test:e2e` completo, antes dos passes visuais | — | §x | controlador | `<N>` | `<tela>` | nenhum |
| C3 | Pixel perfect (Etapa 5) | — | §x | controlador | C2 | `<tela>` | `fix(visual): …` |
| C4 | Passe de legibilidade (Etapa 6) | — | §x | controlador | C3 | `<tela>` | `fix(visual): …` por tela |
| C5 | Documentos e portão (Etapas 9 e 10) | — | §x | controlador | C4 | `<tela>` | `docs: …` |

Rascunhos: as tarefas Contrato vão a redatores em paralelo, de 2 a 3 cada: R1 → `.git/sdd/visual-<slug>/draft-R1.md`
(`<tarefas>`); R2 → `draft-R2.md` (`<tarefas>`). As Padrão ficam com o controlador, direto no plano, ou com um redator
que faz várias.

## Interfaces (nomes exatos)

### Task `<N>` — `<título>`

- **`<caminho>`:**
  ```ts
  export function <Nome>(props: <Props>): <Retorno>;
  ```
- Props, tokens novos (`--<token>` e o utilitário `bg-<token>`), estados (`data-state`), textos de interface.
- Testes que a tarefa cria e os existentes que muda.

## Rascunho: o que entregar

Um arquivo markdown no caminho do seu pedido, com:
1. As tarefas no formato acima, completas, em ordem.
2. "Dúvidas para o controlador": conflitos entre spec, contrato e código; nomes que não existem.
3. "Arquivos lidos": a lista do que você leu.

A sua resposta final é curta: o caminho do rascunho, quantos passos e as dúvidas em uma linha cada.
