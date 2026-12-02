---
name: handoff-visual
description: Implementar um handoff do Claude Design (README, `.dc.html` e screenshots de uma tela) no Closery, da abertura da branch ao PR, com as ferramentas `visual:*` e os modelos de brief.
---

# Handoff visual: do protótipo ao PR

Um **lote** de handoffs (uma ou mais telas que compartilham layout e peças) vira uma branch e um PR **por tela**, em
série. As Etapas 0 a 3 rodam uma vez por lote; as Etapas 4 a 11 rodam por PR. O trabalho anda por doze etapas, cada uma
com um **critério de saída**; o **ledger** (`.git/sdd/visual-<slug>/progress.md`) registra cada etapa encerrada e manda
sobre o roteiro quando os dois divergirem. Três ideias guiam tudo:

- **O protótipo renderizado manda** no valor fino. As screenshots do handoff são reduzidas e servem de guia.
- **Texto inventado dos dois lados.** O que tem cara de gente ou de operação real fica em `.git/sdd/`; o repositório
  só vê Ana Teste, Bruno Teste, Carla Teste e Diego Teste e o vocabulário de `scripts/visual/vocabulary.mjs`.
- **Prova pelo efeito.** Foco, contraste e tamanho se provam no navegador (`probe`, `measure`, E2E); o teste de
  componente afirma o que a pessoa vê e faz, e a string da classe só prova onde ela é o contrato.

Marcadores usados aqui e nos modelos: `<slug>` (o nome curto do **lote**, ex.: `acesso`), `<tela>` (o nome curto de cada
tela do lote, ex.: `entrar`; num lote de uma tela, `<tela>` = `<slug>`), `<data>` (AAAA-MM-DD), `<base>` (o commit da
`main` de onde a branch nasceu), `<N>` (o número da tarefa), `<modelo>` (o modelo que implementa, no trailer
`Co-Authored-By` do commit: por padrão o Sonnet, como nos Papéis). A branch é `feat/visual-<slug>-<tela>` (num lote de
uma tela, `feat/visual-<slug>`) e nasce da `main` depois do merge do PR anterior.

## Primeiro passo, sempre

Leia, nesta ordem:

1. `.git/sdd/roadmap/roteiro.md`: a fila nova dos lotes (§2.5; o §2.1 é o histórico das branches A a G), as peças
   compartilhadas (§3), as decisões do dono (§4) e o processo (§6, também histórico: esta skill manda).
2. `.git/sdd/roadmap/map-<slug>.md`: o mapa do lote. Se o lote não tem mapa, a Etapa 0.5 o escreve.
3. O ledger `.git/sdd/visual-<slug>/progress.md`, se existir: ele diz em que etapa o lote está.

Os três ficam fora do git. Só pergunte ao dono se o roteiro não tiver a linha do lote; mapa que falta se escreve.

Saída: você sabe o `<slug>`, as telas do lote em ordem (a primeira é a piloto), a linha do lote no §2.5 (escopo,
dependências, decisões do dono) e a etapa em que retoma.

## Papéis

- **Controlador** (a sessão principal): Etapa 0, perguntas, spec, contrato, montagem, briefs, passes de pixel e de
  legibilidade, portões, documentos e PR.
- **Subagentes: todos em Sonnet**, inclusive o editor de consistência, a revisão da spec, a revisão das tarefas de risco
  (dados, layout raiz ou tema, primitivos compartilhados, qualquer coisa acima de `Suspense`) e as três lentes da
  revisão final. Também são Sonnet os redatores do plano, os implementadores e os revisores de tarefa. Opus num
  subagente só se o dono pedir.
- **O dono:** responde às perguntas (com recomendação) e aprova a spec. Com o plano commitado, a execução vai direto;
  decisão genuína no meio do caminho volta para ele. **O dono faz o merge**, com o CI verde (a `main` não tem
  proteção, P62: confira o CI antes de pedir o merge).

## Pastas

Tudo de trabalho fica em `.git/sdd/visual-<slug>/`, **uma pasta por lote** (fora do git; o caminho sai de
`git rev-parse --git-common-dir`).

- **Do lote inteiro:** `progress.md` (o ledger), `decisions.md`, `plan-contract.md`, `global-constraints.md`,
  `mapa-atual.md`, `proto.config.mjs`, `draft-*.md`, `consistency-report.md`, `task-<N>-brief.md`, `task-<N>-report.md`,
  `review-task-<N>.diff` e `msg-task-<N>.txt`; `proto/` (as cópias com texto inventado), `medidas/`, `interacoes/` e
  `legibilidade/` (as capturas do `audit`, que o `--out=visual-<slug>` grava ali).
- **Por tela:** `handoff-<tela>/` (a cópia integral), `ref/<tela>/` (o protótipo renderizado), `pixel-<tela>.md`,
  `legibilidade-<tela>.md` e os pares (o `--out=visual-<slug>/<tela>` das ferramentas).
- **Por PR:** `review-final-<tela>.diff`, `final-review-<tela>-{A,B,C}.md`, `final-fixes-brief.md` e
  `final-fixes-report.md`.
- Num lote de uma tela, os nomes sem `<tela>` continuam valendo. A lista de nomes é global
  (`.git/sdd/nomes-proibidos.txt`) e o banco visual é compartilhado (`.git/sdd/visual-db/`).

No git: a spec em `docs/superpowers/specs/<data>-visual-<slug>-design.md` (uma seção por tela), o plano em
`docs/superpowers/plans/<data>-visual-<slug>.md` (o do lote entra no primeiro PR; os seguintes executam as tarefas das
telas deles), e, **por tela**, a configuração em `scripts/visual/screens/<tela>.mjs` e o estado do seed em
`scripts/visual/seed/states/<tela>.ts` (os dois entram por uma tarefa do plano: Etapa 3).

A referência de cada ferramenta (entradas, saídas, códigos de saída) está em `.context/library-docs.md §22`.

## Etapa 0: abertura do lote (controlador)

1. Com a `main` atualizada depois do merge anterior: `git switch -c feat/visual-<slug>-<tela>` (da tela piloto);
   `git status` limpo.
2. Copie a pasta de **cada** handoff do lote para `.git/sdd/visual-<slug>/handoff-<tela>/`. Crie o ledger com o commit
   base e a seção "Medição" (Etapa 4); a cada branch de tela, registre nele o `<base>` do PR (ele muda a cada merge).
3. Privacidade, para o lote inteiro de uma vez:
   - acrescente a `.git/sdd/nomes-proibidos.txt`, numa lista só, os nomes e e-mails dos protótipos e das screenshots de
     todas as telas e os textos operacionais (descrições, frases de ocorrência e de próximo turno, observações, itens e
     destinos próprios); as palavras do domínio que já estão no código (setor, ULD, pátio) ficam de fora; `!<frase>`
     libera uma pessoa fictícia que contém um nome da lista;
   - `bun run visual:hooks` (idempotente): o `pre-commit` roda o `check-names` em todo commit;
   - escreva `.git/sdd/visual-<slug>/proto.config.mjs` com **uma entrada em `sources` por handoff** (as trocas usam
     `ctx.people`, `ctx.avatars`, `ctx.now` e `ctx.vocabulary`, com `sectors`, `shifts`, `items`, `destinations` e
     `texts`; o `out` é `visual-<slug>/proto`) e rode `bun run visual:proto --config=visual-<slug>/proto.config.mjs`:
     termina sem sobra. Ele lê os avatares de `.git/sdd/visual-db/avatars.json`: se o arquivo não existir, suba antes o
     ambiente da Etapa 5 até o `bun run visual:seed avatars`;
   - texto novo que o seed precisa entra em `scripts/visual/vocabulary.mjs`, e o mesmo texto entra nas trocas: o
     pixel compara texto igual com texto igual.
4. Referência renderizada, por tela (4 e 6 rodam para todas as telas do lote, porque a spec e o plano dependem deles):
   cada estado, controlado pelas props do `.dc.html`, capturado no Chromium com
   `node scripts/visual/capture.mjs proto visual-<slug>/proto/<cópia>.html 1440x900 visual-<slug>/ref/<tela>/<estado>-1440.png`
   (e `390x844`, e a terceira largura da Etapa 5), nos dois temas.
5. Mapa: se `.git/sdd/roadmap/map-<slug>.md` não existe, um subagente Sonnet o escreve a partir dos READMEs dos
   handoffs e do código de agora, no formato dos mapas que já existem (rotas, componentes e peças do `ui-registry.md`,
   dados, estados, riscos), e o controlador o revisa. Se existe, o subagente o confere contra o código de agora
   (`ui-registry.md`, o `git log` das branches anteriores, o §3 do roteiro). Em qualquer caso o delta vai para
   `mapa-atual.md`.
6. Medidas e cores, por tela:
   - rascunho da configuração de tela em `.git/sdd/visual-<slug>/screen-<tela>.mjs` (o formato de
     `scripts/visual/screens/inicio.mjs`) e `node scripts/visual/measure.mjs --config=visual-<slug>/screen-<tela>.mjs
     --state=<estado> --width=1440 --so-proto --out=visual-<slug>` para os px dos elementos principais;
   - a tabela hex → token;
   - o contraste de cada par novo, com o cálculo do `themeContrast.test.ts`, sobre **cada fundo real** da peça
     (`background`, `card`, `accent`, pastel) e nos estados hover, active e disabled;
   - os cortes de área útil da tela e os estados de interação e de falha que as screenshots desenham.

Saída: `ref/<tela>/` completo para cada tela, `mapa-atual.md`, a tabela de tokens, o contraste medido e `git status`
limpo (nada dos handoffs na árvore).

## Etapa 1: perguntas ao dono

**Um lote só de perguntas, para o lote inteiro**, com o que o roteiro (§2.5, "Decisões do dono antes") não cobriu e o
que as Etapas 0.5 e 0.6 revelaram; cada pergunta com opções e uma recomendação. As respostas vão para `decisions.md`.

Saída: nenhuma decisão em aberto que mude a spec.

## Etapa 2: spec

- Uma spec por lote, **com uma seção por tela**. Estrutura da spec do Início: Objetivo, Decisões, Escopo, Fundação
  (tokens, formas), Dados, Telas e componentes, Interação e acessibilidade, Erros e limites, Testes, Verificação
  visual, Documentos, Riscos, Critério de pronto.
- Ela traz: os valores do protótipo renderizado e a regra "protótipo manda no valor fino"; os desvios declarados
  (44px, tooltip, token, contraste); os estados e limites (vazio, zero, máximo, nome longo, 5 setores, operador e admin,
  setor inativo, "Todos"); os campos de dados; a lista de pares **por tela**, com as máscaras do que depende do agora,
  os estados de interação e de falha (com os passos de cada um) e a terceira largura; as pendências da linha do lote,
  com o que cada uma ganha.
- Página nova em `src/app/(app)` ganha a página nula do slot `@detalhe` no mesmo caminho, com os mesmos nomes de parâmetro, e o slot nunca ganha catch-all (`library-docs.md §1` e `§14`).
- Revisão por um subagente Sonnet contra o README, o mapa e as regras; o dono aprova; commit `docs(spec): …`.

Saída: a spec commitada e aprovada pelo dono.

## Etapa 3: plano

1. O controlador escreve `plan-contract.md` a partir de `templates/plan-contract.md` e `global-constraints.md` a
   partir de `templates/global-constraints.md`. **Ordem do plano:** primeiro as extrações (`refactor`, tarefa própria,
   com os pares da tela dona rerodados), depois as peças comuns do lote e a tela piloto, e só então as outras telas, na
   ordem do roteiro. A tabela de tarefas tem uma coluna **PR**: em que PR cada tarefa entra.
2. **Plano em dois níveis.** Toda tarefa traz `**Nível:** Contrato` ou `**Nível:** Padrão`:
   - **Contrato** (código completo do teste e do código, passo a passo, em TDD): dados, SQL e agregação; Server Action,
     permissão e escopo; migração; rota nova, layout, `Suspense`, hidratação e o espelho do `@detalhe`; tokens e
     `globals.css`; primitivo compartilhado; Dialog, Sheet, foco e teclado; movimento (os dois ramos); prova por estilo
     computado; a tarefa que promove a configuração de tela e cria o estado do seed; e a **primeira ocorrência de um
     padrão no lote** (a tela piloto, que as outras copiam).
   - **Padrão** (sem corpo de código, de 30 a 80 linhas): `**Files:**`, `**Interfaces:**` (assinaturas exatas, props,
     tokens, `data-*` e textos de interface), `**Valores:**` (px e tokens que o código não deixa adivinhar, com a seção
     da spec de onde vêm), `**Como a Task <X>:**` (a tarefa Contrato que serve de molde e o que
     muda), `**Testes:**` (lista nomeada, cada um com o que afirma, todos provando efeito), `**Armadilhas:**`, os
     comandos de verificação e a mensagem de commit. O implementador escreve primeiro os testes da lista (vermelho),
     depois o código seguindo o molde (verde), e registra no relatório o que decidiu e o plano não fixou.
   - Arquivo grande tocado por várias tarefas: o plano dá o trecho com uma âncora de contexto, nunca o arquivo inteiro.
3. A configuração de tela entra no git por uma tarefa do plano, antes dos passes visuais, **uma por tela**: ela cria o
   estado do seed em `scripts/visual/seed/states/<tela>.ts`, o registra no `STATES` de
   `scripts/visual/seed/states/index.ts` (com o prefixo `<tela>:`) e promove o rascunho
   `.git/sdd/visual-<slug>/screen-<tela>.mjs` da Etapa 0.6 para `scripts/visual/screens/<tela>.mjs`, sem nenhum nome (o
   que identifica pessoa fica no mapa de trocas, fora do git). **A configuração já nasce completa:** as simulações de
   medida (o campo `css` do estado, como o alvo de 44 px a 390, "simulação de medida, nunca correção") e as máscaras do
   shell entram nessa tarefa, não no meio do pixel; cada máscara cobre só o shell, nunca uma região da tela. O
   `test/visual/screens.test.ts` lê a pasta, valida cada arquivo e confere cada `seed` em `STATES`; dali em diante o
   `--screen=<tela>` substitui o `--config=`. Nos estados, passo que
   interage (clique, foco, digitação) vale dos dois lados, o do app e o do protótipo; só um lado exige `equivalence`, o
   texto de como o outro chega ao mesmo estado.
4. **Quem redige:** as tarefas Contrato, redatores Sonnet em paralelo, 2 ou 3 cada, cada um no seu `draft-<X>.md`; as
   tarefas Padrão, o controlador direto, ou um redator que faz várias.
5. **Editor de consistência** (Sonnet): cruza nomes, assinaturas, imports, `Files`, a ordem, os moldes citados, os
   testes tocados por duas tarefas e as classes que o `cn` funde; lê o corpo inteiro só das tarefas Contrato. Corrige no
   lugar e grava `consistency-report.md`.
6. **Montagem:** cabeçalho com as Global Constraints **uma vez** (os briefs de tarefa e de revisão apontam o caminho
   `.git/sdd/visual-<slug>/global-constraints.md` em vez de colar o bloco) e as decisões da montagem, as tarefas em
   ordem e as do controlador, **C1 a C5**: C1 E2E parcial depois da fundação; C2 E2E completo antes dos passes visuais;
   C3 pixel; C4 legibilidade; C5 documentos e portão. Um script confere que todo `### Task N` está lá, em ordem. Número
   ou literal calculado (dashboard, paridade) o redator valida no clone integrado. Commit `docs: plano …`.

Saída: o plano commitado; a execução começa direto.

## Etapa 4: execução por subagentes (por PR)

1. Por tarefa do PR: `task-<N>-brief.md` a partir de `templates/task-brief.md`, o implementador (Sonnet), o commit
   (mensagem gravada com Write em `msg-task-<N>.txt` e `git commit -F`) e o `task-<N>-report.md`.
2. Revisão por tarefa sobre `review-task-<N>.diff` (`git diff <antes>..<depois> > .git/sdd/visual-<slug>/review-task-<N>.diff`),
   com o brief de `templates/review-brief.md`: Critical ou Important voltam ao mesmo implementador e a tarefa é
   revisada de novo; Minor vai para o ledger, para a triagem da revisão final. **A revisão confere o teste que prova o
   efeito:** asserção de classe só onde a classe é o contrato (token proibido e cor crua, ramo de movimento reduzido,
   `accent` no lugar de `muted` dentro de `card`, o mapa variante → classe de um primitivo); no resto o teste afirma
   papel, nome, estado, texto, ordem, chamada ou erro mostrado, e foco, contraste e tamanho vão por estilo computado.
   Teste de classe que quebra numa correção vira a prova certa no mesmo commit; o que não quebrou não se reescreve.
3. A revisão roda `node scripts/visual/registry-diff.mjs <antes> <depois>`: nenhum cabeçalho `###` do registro nem
   `####` das pendências some.
4. E2E: **C1 parcial, com build**, depois das tarefas de fundação do PR (tokens, primitivos, layout):
   `bun run test:e2e e2e/hydration.spec.ts`, mais `e2e/prefetch.spec.ts` quando o PR cria página em `src/app/(app)` ou
   espelho do `@detalhe` (é ele que pega o laço de prefetch do `[...rest]` no slot), `e2e/<tela>.spec.ts` só se já
   existir e os specs que a fundação toca. **C2 completo** (`bun run test:e2e`) antes dos passes visuais. Nas rodadas de
   correção (tarefa, E2E, pixel, revisão final) roda só o spec afetado; o portão roda tudo. Página nova entra no `e2e/hydration.spec.ts`. Conteúdo duplicado ou ids `_r_` do
   cliente onde deveria haver `_R_` do servidor apontam renderização no cliente: investigue com systematic-debugging
   antes de corrigir.
5. **Medição:** o ledger tem a seção "Medição", para comparar Contrato e Padrão depois do primeiro lote. Preencha o
   início, o fim e a duração de cada etapa e, por tarefa: o nível, os minutos (com a revisão) e os defeitos achados
   depois (revisão, E2E, pixel, revisão final). O formato:

   ```markdown
   ## Medição

   | Etapa | Início | Fim | Duração |
   |---|---|---|---|

   | Task | Nível | Minutos (com a revisão) | Defeitos achados depois (revisão, E2E, pixel, revisão final) |
   |---|---|---|---|
   ```

Saída: todas as tarefas do PR revisadas e limpas, e o E2E verde.

## Etapa 5: pixel perfect (controlador)

O brief é `templates/pixel-brief.md`. Em resumo:

```sh
bun run visual:db                                   # em segundo plano; idempotente
bun run visual:app            # em segundo plano: env.sh, relógio visual, build e next start na 3202 (bun run visual:app dev para iterar)
bun run visual:seed base       # só na primeira vez: o banco visual fica em disco e é compartilhado (já semeado: sai com 1)
bun run visual:people          # só na primeira vez (de novo: "já existe")
bun run visual:seed avatars
bun run visual:proto --config=visual-<slug>/proto.config.mjs
bun run visual:pairs --screen=<tela> --out=visual-<slug>/<tela> --sufixo=-antes   # semeia o estado de cada par sozinho
```

- Antes de mexer, `node scripts/visual/measure.mjs` do app (o do protótipo já saiu na Etapa 0.6) lista as diferenças
  de caixa e de tipografia. Cada estado × 1440×900 e 390×844 × escuro e claro, mais a terceira largura (só nos estados
  cujo layout muda no corte) e a sidebar recolhida em um estado. Divergência que pede escolha vai ao dono; texto
  diferente é defeito da cópia ou do seed.
- **Piso, no lugar de uma meta por par.** **Classe 1, corrige sempre:** (a) ordem, estrutura ou hierarquia diferente;
  (b) elemento, estado, ícone ou texto que falta, sobra ou difere (inclusive ícone de traço, tamanho ou cor diferente do
  protótipo); (c) texto que quebra ou trunca em outro ponto; (d) bloco com altura, largura ou posição diferente em mais
  de 4 px, ou diferenças menores que se acumulam e empurram o resto; (e) cor, tom ou token que se vê diferente (fundo,
  texto, borda, sombra) e raio ou borda trocados; (f) contraste, foco, alvo de 44 px abaixo de 860 px, rolagem
  horizontal. **Classe 2, resíduo declarado:** diferença de até 4 px numa medida isolada, sem efeito acumulado e sem
  mudar a quebra; anti-aliasing do texto; a versão do lucide (o desenho do glifo; espessura do traço, tamanho e cor que o
  protótipo define não entram); truncamento intencional; a gaveta em escala de cinza. Cada resíduo é uma linha no
  `pixel-<tela>.md`, por região, com a causa, e **não abre rodada de correção**.
- **Teto:** um par acima de 0,5% só fecha com as regiões que explicam a diferença listadas, como classe 2 ou como
  decisão do dono. O pixel fecha com zero item de classe 1 aberto.
- **Rodadas:** os pares da tela rodam uma vez antes de mexer (`--sufixo=-antes`). As correções (`fix(visual): …`) saem
  **por área** (cabeçalho, lista, rodapé): uma rodada por área; depois dela, rerode só os pares que mostram a área; a
  área fecha quando a nova medida não acha item de classe 1. Uma rodada final de todos os pares da tela registra o
  depois.
- **Armadilhas primeiro** (as de 1 a 4 px): `leading-*` escrito antes do `text-*` (o twMerge o descarta), falta de
  `leading-[normal]` onde o protótipo não declara `line-height`, padding duplicado, pílula com borda transparente,
  `line-height` herdado.
- Regressão: mexeu numa peça comum já medida? Rerode os pares da tela piloto e de qualquer tela já mergeada que use a
  peça.

Saída: `pixel-<tela>.md` com a tabela dos pares (antes, depois, alturas dos dois lados), os itens de classe 1 com o
commit de cada um, os resíduos de classe 2 por região e as decisões pedidas ao dono.

## Etapa 6: legibilidade (por PR)

O brief é `templates/legibilidade-brief.md`: `bun run visual:audit --screen=legibilidade --out=visual-<slug>
--only=<telas>` nas telas do PR e nas vizinhas tocadas por mudança global, a 1440, 820 e 390, nos dois temas. As
correções saem como `fix(visual)`.

Saída: `legibilidade-<tela>.md` com os achados e os commits, e a lista "Só layout antigo" em dia.

## Etapa 7: revisão final em 3 lentes (Sonnet, em paralelo, por PR)

- O pacote `review-final-<tela>.diff`: commits, stat e diff de `<base>..HEAD`, sem `docs/superpowers` e sem `bun.lock`.
  O brief é `templates/final-review-brief.md`, com as evidências (E2E, `pixel-<tela>.md`, `legibilidade-<tela>.md`,
  ledger).
- Lentes: **A** dados, servidor e segurança; **B** interface, acessibilidade e regras de UI; **C** testes,
  documentação e aderência ao plano, mais a triagem dos Minor do ledger (`final-review-<tela>-{A,B,C}.md`).

Saída: os três relatórios, cada um com o veredito de merge.

## Etapa 8: rodada de correções

- Um brief consolidado (`final-fixes-brief.md`), F1 a Fn, já com as decisões do dono; cada item com RED e GREEN (o
  RED de foco, contraste ou tamanho é por estilo computado) e um relatório no fim. Depois, uma re-revisão curta em 3
  lentes sobre o delta; rodada extra quando aparece um Critical, ou um Important que seja regressão ou "não resolvido".
- Um item que volta da re-revisão sem solução é o mesmo problema depois de um prompt corretivo: pare, rode
  `/recover`, registre o diagnóstico no ledger e só então corrija de novo.

Saída: re-revisão sem Critical e sem Important aberto.

## Etapa 9: documentos (por PR)

- `ui-registry.md` (entradas novas e `Histórico` datado; `node scripts/visual/registry.mjs <Componente> historico
  "<frase>"` edita uma entrada sem tocar nas outras), `ui-tokens.md`, `ui-rules.md`, `library-docs.md`,
  `architecture.md` (registro de decisões), `progress-tracker.md`, o runbook (se a ordem de deploy importar) e
  `memory.md`.
- `pendencias.md`: pendência nova entra como "Aberto, não triado"; a fechada muda de seção e ganha `Atualização`
  datada. Cada pendência da linha do lote ganha o fechamento ou a `Atualização` no PR que a resolve.
- O walkthrough didático no chat (`code-standards.md §9`).

Saída: `node scripts/visual/registry-diff.mjs <base>` sai com 0 e os guardas `uiRegistryDoc` e `pendenciasDoc` estão
verdes.

## Etapa 10: portão (por PR)

```sh
bun run check-types && bun run lint
bunx vitest run src/app && bunx vitest run src/components && bunx vitest run src/features && bunx vitest run src/lib
bunx vitest run src/db src/instrumentation.test.ts src/proxy.test.ts && bunx vitest run test/
git ls-files '*.test.ts' '*.test.tsx' | wc -l    # = a soma dos arquivos das seis partes
bun run test:e2e && bun run build
bun run visual:names --range=main...HEAD
git ls-files | grep -iE '\.(woff2?|ttf|otf|png|jpe?g)$|\.dc\.html$|handoff/|screenshots/'   # vazio
git status --short                                                                        # vazio
```

Migração, se houver: o controlador roda no dev, com `bun run db:hosts` e o host conferido.

Saída: tudo verde, o `check-names` com 0 no diff inteiro da branch e a árvore limpa.

## Etapa 11: PR (um por tela)

- `git push -u origin feat/visual-<slug>-<tela>` e `gh pr create`, com o corpo de `templates/pr-body.md`.
- CI verde (check-types, lint, test, test:e2e). O dono faz o merge.
- **Entre o PR pronto e o merge,** adiante o que fica fora do git da tela seguinte: as cópias do protótipo, a referência
  renderizada, as medidas e o contraste. O que a Etapa 0 já entregou para todas as telas só se confere contra o código
  que vai para a `main`; adiante o que falta ou o que o merge mudou.
- Depois do merge: atualize o §2.5 e o §3 do roteiro com o que nasceu de fato; abra da `main` a branch da próxima tela do
  lote (Etapa 4) ou, se o lote acabou, a do próximo lote (Etapa 0).

Saída: o PR aberto com o CI verde e o link entregue ao dono.

## Regras da máquina

- Pouca memória (1 a 3 GB livres): um servidor e um navegador por vez; o Vitest por pasta ou arquivo; build e E2E só
  nos portões.
- O harness derruba processo ocioso em segundo plano: o banco visual fica em disco e os scripts de subida são
  idempotentes; antes de cada rodada, confira as portas (`netstat -ano | grep LISTEN`) e, no fim, derrube os servidores
  pelo PID.
- O Chromium do Playwright abre pelo `node` (as ferramentas de navegador são `.mjs`); banco e seed rodam com `bun`.
- `bunx vitest run <arquivo>`; o runner de testes do Bun fica de fora.
- Portas: o ambiente visual usa 54332 (banco) e 3202 (app); o E2E usa 54329 e 3200; o dono usa 54331 e 3201; a 3000 é de
  outro projeto.
- Arquivo e mensagem de commit com acento (ou com barra invertida) são escritos com a ferramenta Write: o heredoc do
  Git Bash os quebra.
- O segredo do ambiente visual mora em `.git/sdd/visual-db/secret` e só o `env.sh` o lê; o `.env.local` fica fechado.

## Onde cada lição entra

| Lição | Onde o processo a aplica |
|---|---|
| Pouca memória; processos ociosos derrubados; Vitest em partes | Regras da máquina; Etapas 4, 5 e 10 |
| O Chromium não abre pelo Bun no Windows | Regras da máquina; ferramentas de navegador em `.mjs` com `node` |
| Ambiente visual isolado (54332/3202), banco do dono intocado | Etapa 5; `config.mjs` recusa outra porta e outro host |
| Página fora de `(app)` dava 404 no `next dev` por causa do slot `@detalhe`; com `[...rest]` no slot, o build de produção entrava num laço de prefetch | o espelho exato (`library-docs.md §1` e `§14`); página nova ganha o espelho no mesmo caminho, sem catch-all (Etapa 2) |
| Protótipo com cara de gente real | Etapa 0.3 (lista, hook, cópias inventadas); Etapa 10 (`--range`); contrato do plano |
| A Satoshi fora do git e de artefato público | Global Constraints; Etapa 10 (`git ls-files`) |
| `<script>` em componente client acima de `Suspense` duplicava o conteúdo | Global Constraints; revisão por tarefa; `e2e/hydration.spec.ts` |
| Container query mede a área útil, com o padding | Global Constraints; os cortes da spec são de área útil |
| O protótipo manda no valor fino; as screenshots são reduzidas | Etapas 0.4 e 2 |
| Hex do README vira token; contraste AA medido em cada fundo real e estado | Etapa 0.6; revisão por tarefa |
| Redatores em paralelo precisam de um editor de consistência | Etapa 3 |
| A configuração de tela ficava no rascunho, e o teste só validava as que importava pelo nome | Etapa 3 (a tarefa que promove o rascunho e registra o estado do seed); `test/visual/screens.test.ts` lê a pasta |
| A revisão por tarefa pegou um registro corrompido | Etapa 4 (`registry-diff`) |
| Ids `_R_` e `_r_` denunciam renderização no cliente | Etapa 4 (E2E cedo) e `e2e/hydration.spec.ts` |
| Pixel com ferramentas, seed inventado, pares 1440 e 390 nos dois temas, máscaras | Etapa 5 |
| Teste que só conferia a classe passou com o defeito | Etapa 4 (revisão) e Etapa 8 (RED por estilo computado) |
| O guarda de contraste media o botão só sobre o `card` | Etapa 0.6 e revisão por tarefa |
| As armadilhas do Tailwind 4 e do twMerge (`outline-solid`, `ring-0` depois do `ring-3`, `leading` antes do `text-*`, `buttonVariants` cru) | Global Constraints; revisão por tarefa |
| `leading-[normal]` e a pílula sem borda transparente | Global Constraints; revisão por tarefa |
| `bg-muted` some dentro de cartão (`muted` = `card`) | `src/app/mutedBackground.test.ts`; Global Constraints |
| O mesmo problema voltou depois de um prompt corretivo | Etapa 8 (rodada extra e `/recover`) |
| O custo está no controlador, não na execução | Lotes, piso do pixel e plano em dois níveis; roteiro §2.5 |
| O seed copiava texto do protótipo | Etapa 0.3 (lista com textos, vocabulário inventado); Etapa 10 |
| Duas obras sobre os mesmos arquivos em paralelo | uma por vez, em série; o roteiro é relido contra o ledger antes de cada passo |
| Cada tela pagava de 5 a 7 h fixas (spec, plano, pixel, revisões, documentos, portão) e só de 30 a 40% do relógio era implementação (D 8h38, E 9h36) | Lotes: Etapas 0 a 3 uma vez por lote; roteiro §2.5 |
| O plano escrevia o código duas vezes: 85% do plano da F era código, e 96% das linhas dos arquivos novos da F estavam no plano | Etapa 3, plano em dois níveis (`templates/plan-contract.md`) |
| O pixel gastava de 2 a 4 h por tela em diferenças de 1 a 4 px; o defeito de usuário da E (rolagem horizontal) veio da legibilidade | Etapa 5, piso: classes 1 e 2, teto de 0,5% e rodada por área (`templates/pixel-brief.md`) |
| 1.186 `toHaveClass` em 142 arquivos, que no jsdom só provam a string | Etapas 3 e 4, teste que prova o efeito; classe só onde é contrato |
| De 5 a 8 rodadas de E2E por tela, cerca de 35 min | Etapa 4: E2E parcial depois da fundação, completo antes dos passes e no portão, só o spec afetado nos consertos |
| As medidas e simulações de 44 px apareciam no meio do pixel | Etapa 3: a configuração da tela nasce com o `css` e as máscaras |
| A skill pedia Opus nos subagentes, contra a decisão do dono de 2026-11-30 | Papéis |
