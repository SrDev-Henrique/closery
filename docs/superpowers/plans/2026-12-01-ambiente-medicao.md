# Ambiente de medição visual e lista de nomes — plano

> **Para agentes:** SUB-SKILL: `superpowers:subagent-driven-development`. Um subagente implementador por tarefa, revisão
> por tarefa (spec e qualidade), revisão final do branch. Os passos usam caixas (`- [ ]`).

**Objetivo:** deixar o processo visual (`scripts/visual/`, `library-docs.md §22`, skill `handoff-visual`) confiável de
novo antes de fechar Passagens e refazer as telas D a G: relógio fora do código de produção, seeds que fazem o que dizem,
a configuração de Passagens válida, a guarda de 44px com a folha aberta e a lista de nomes de volta à regra.

**Arquitetura:** só ferramentas, seeds, testes e documentos. O único toque em `src/` é **tirar** a leitura do
`VISUAL_NOW` de dois componentes. O relógio visual passa a ser um script de pré-carga do Node (`--require`), carregado só
pelo app visual da porta 3202, mais um ajuste do `Date` nas páginas que as ferramentas abrem. O tempo **corre** a partir
do instante visual (deslocamento, nunca congelado): congelar travaria o limite de tentativas do Better Auth e o cache.

**Origem:** a auditoria (fora do git) em `.git/sdd/auditoria/`. Os ids (PA-11, R-06, T06…) são dela; a evidência linha a
linha está em `passagens.md`, `passagem-de-turno.md`, `restantes.md`, `transversal.md`, `testes.md` e `visual.md`.

**Fora deste plano (decisão do controlador):** as configurações de cópia do protótipo das telas D, E, F e G
(`.git/sdd/visual-<slug>/proto.config.mjs`) e as configurações de tela de E, F e G (`scripts/visual/screens/*.mjs`,
R-17) são refeitas na Etapa 0 de cada tela, quando ela for refeita pela skill; com a lista completa, o `visual:proto`
recusa a cópia até lá. Aqui entram as peças compartilhadas e a configuração de Passagens, que é a próxima tela.

## Restrições globais

- Nada de teste nem de gancho de ferramenta em `src/`. O app de produção nunca lê `VISUAL_NOW` nem carrega o relógio
  visual.
- As ferramentas gravam só em `.git/sdd/` (o caminho sai do `scripts/visual/paths.mjs`) e nunca rodam no CI; puro tem
  teste em `test/visual/*.test.ts`, sem navegador, rede, servidor nem a lista de nomes (`library-docs.md §22`).
- As que abrem o navegador são `.mjs` e rodam com `node` (o Chromium do Playwright não abre pelo Bun no Windows).
- Nenhum nome de pessoa, e-mail ou texto operacional dos protótipos em arquivo versionado nem em mensagem de commit;
  use o vocabulário inventado de `scripts/visual/vocabulary.mjs`. **Nunca imprima um termo da lista** (em relatório,
  log ou saída de comando): fale dele pelo número.
- `bun run test` (Vitest), **nunca** `bun test`. Para alguns arquivos: `bunx vitest run <arquivos>`. E2E:
  `bun run test:e2e -- <arquivo>`. Nunca matar processo na porta 3000.
- Commits: Conventional Commits em português; mensagem gravada com a ferramenta Write em `.git/sdd/medicao/msg-*.txt` e
  `git commit -F`; termina com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Nunca `--no-verify`, nunca
  `git add -A` (adicione pelo nome), nunca push. Se o hook de nomes recusar, troque o texto; nunca edite a lista para
  passar (a lista é a Task 4).
- `refactor` nunca no mesmo commit de `fix`/`feat`.

---

### Task 1: Relógio visual fora do `src/` (PA-11, R-13, R-08)

**Arquivos:**
- Modificar: `src/components/passagens/HandoverHistory.tsx`, `src/components/dashboard/DashboardScreen.tsx` (tirar a
  leitura de `process.env.VISUAL_NOW`; volta `new Date()`), e os testes que dependiam do gancho, se houver.
- Criar: `scripts/visual/clock.cjs` (o relógio; CommonJS para o `--require`), `scripts/visual/app.sh` (sobe o app
  visual), `test/visual/clock.test.ts`.
- Modificar: `scripts/visual/env.sh` (o `VISUAL_NOW` continua aqui, como o **único** ponto do instante visual),
  `scripts/visual/capture.mjs` e `scripts/visual/audit.mjs` (os dois lugares que criam contexto do navegador),
  `scripts/visual/seed/index.ts` (o `now` padrão do seed), `scripts/visual/screens/{passagens,passagem-de-turno,dashboard}.mjs`
  (tirar as cópias locais da constante `VISUAL_NOW`), `package.json` (script `visual:app`).
- Documentos: `.context/library-docs.md §22` (o relógio e o comando novo), `AGENTS.md` (tabela de comandos: o app visual
  passa a subir com `bun run visual:app`), a skill `.claude/skills/handoff-visual/` onde ela cita o comando antigo
  (rode `bunx vitest run test/skillHandoffVisual.test.ts` depois).

**Desenho:**
1. `scripts/visual/clock.cjs` exporta funções puras e, quando carregado por `--require` com `VISUAL_NOW` e
   `VISUAL_CLOCK_ANCHOR` no ambiente, instala o deslocamento no `globalThis.Date` do processo:
   ```js
   // deslocamento = instante visual − âncora (ms reais em que o app visual subiu)
   function clockOffset(visualNowIso, anchorMs) {
     const target = Date.parse(visualNowIso);
     if (!Number.isFinite(target)) throw new Error("VISUAL_NOW precisa ser um ISO válido");
     if (!Number.isFinite(anchorMs)) throw new Error("VISUAL_CLOCK_ANCHOR precisa ser um número de ms");
     return target - anchorMs;
   }
   // Date com o tempo correndo a partir do instante visual; Date(…) com argumentos, Date.parse, Date.UTC e
   // instanceof continuam os do Date real; subclasses funcionam (Reflect.construct com new.target).
   function shiftedDate(RealDate, offsetMs) {
     function ShiftedDate(...args) {
       if (!new.target) return new RealDate(RealDate.now() + offsetMs).toString();
       return Reflect.construct(RealDate, args.length === 0 ? [RealDate.now() + offsetMs] : args, new.target);
     }
     ShiftedDate.prototype = RealDate.prototype;
     ShiftedDate.now = () => RealDate.now() + offsetMs;
     ShiftedDate.parse = RealDate.parse;
     ShiftedDate.UTC = RealDate.UTC;
     return ShiftedDate;
   }
   ```
   O mesmo deslocamento vai para as páginas: um `browserShim(offsetMs)` que devolve o texto de um script autocontido
   (o `shiftedDate` serializado) para `context.addInitScript`.
2. `scripts/visual/app.sh` (rodado por `bun run visual:app`): faz `. scripts/visual/env.sh`, grava a âncora
   (`Date.now()` real) em `<git-common-dir>/sdd/visual-db/clock.json` (`{ "visualNow": …, "anchorMs": … }`, pelo
   `paths.mjs` ou o mesmo cálculo do `env.sh`), exporta `VISUAL_CLOCK_ANCHOR` e
   `NODE_OPTIONS="--require <caminho absoluto do clock.cjs>"`, e roda `bun run build` e
   `bunx next start -H localhost -p 3202`. Build e start com o mesmo relógio.
3. `capture.mjs` e `audit.mjs`: todo contexto que abre o **app** recebe o `addInitScript` com o deslocamento lido do
   `clock.json`; sem o arquivo, erro claro ("suba o app visual com bun run visual:app"). Contexto que abre só a cópia
   do protótipo não precisa.
4. Seed: sem `--now`, o `now` padrão é o instante deslocado do `clock.json` (instante visual + tempo real desde a
   âncora); sem o arquivo, `new Date()` com um aviso no stderr. O `--now` por estado continua valendo.
5. As constantes `VISUAL_NOW` copiadas em `screens/*.mjs` saem: quem precisar do instante lê o `env`/`clock.json` por
   uma função de `clock.cjs` (ou do `screen.mjs`), nunca uma cópia da data.

**Testes (`test/visual/clock.test.ts`, puros):** `clockOffset` com ISO válido, ISO inválido (lança), âncora inválida
(lança); `shiftedDate`: `new D()` e `D.now()` deslocados, `new D(0)` e `new D("2020-01-01")` iguais aos reais,
`D()` sem `new` devolve texto, `instanceof Date` verdadeiro, subclasse (`class X extends D {}`) com protótipo certo,
o tempo corre (dois `D.now()` com um intervalo real entre eles diferem). E: nenhum arquivo de `src/` contém
`VISUAL_NOW` (teste de varredura, no mesmo espírito do `src/app/rawColors.test.ts`).

**Verificação manual (relatório):** `bun run visual:db`, `bun run visual:app` (em segundo plano), `visual:seed base` e
uma captura de `/passagens` e do `/dashboard`: a data mostrada é a do instante visual e não há erro de hidratação no
console da página. Pare o app ao terminar (só o processo da 3202).

- [ ] Testes puros escritos e vermelhos; implementação; verdes
- [ ] `src/` sem `VISUAL_NOW`; `bunx vitest run src/components/passagens src/components/dashboard test/visual`
- [ ] Verificação manual feita e descrita no relatório
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commits: `fix(visual): tira o VISUAL_NOW do código de produção` e `feat(visual): relógio do app visual por
      pré-carga, fora do src` (e `docs(visual): …` para os documentos)

---

### Task 2: Seeds que fazem o que dizem (R-06, R-07, PT-19, R-16, R-18)

**Arquivos:** `scripts/visual/seed/states/{solicitacao-completa,dashboard,passagem-de-turno}.ts`,
`scripts/visual/seed/world.ts` se preciso, `scripts/visual/vocabulary.mjs` se faltar texto inventado,
`test/visual/seed.test.ts`.

**Correção:**
1. **R-06:** em `solicitacao-completa.ts`, o estado "separação" grava o status de separação e o "parada" grava o status
   que a tela mostra como parada, **parada de verdade** (a regra de "parada" está no código de solicitações: leia
   `src/features/requests/` para saber o que torna uma solicitação parada, por exemplo tempo sem movimento). Hoje os
   dois estão trocados e a "parada" não está parada.
2. **R-07:** o estado "vazio" do Dashboard não pode depender da ordem dos estados: o `createdAt` dos turnos que outros
   estados mexeram tem de voltar ao valor do mundo base (`resetVariable` restaura também o `shift.createdAt`), ou o
   "vazio" grava o próprio valor. Teste: rodar "dados" e depois "vazio" dá o mesmo resultado que "vazio" sozinho.
3. **PT-19:** em `passagem-de-turno.ts`, o comentário promete uma ocorrência salva e uma observação de item; faça o seed
   gravar as duas (texto do vocabulário) ou corrija o comentário para o que ele faz — prefira gravar, porque o estado
   "Preenchendo" do protótipo mostra as duas. E o seed não pode desativar turnos do mundo compartilhado sem restaurar
   (o próximo estado herda): restaure no `resetVariable` ou não desative.
4. **R-18:** nada de enum cru em texto que aparece na tela; destino e item do vocabulário (nada de "Destino Teste" fora
   do vocabulário); a solicitação completa com itens e comentários quando o estado do protótipo os mostra.
5. **R-16:** testes de **comportamento** dos seeders (o que fica no banco depois de cada estado, na ordem e fora da
   ordem), com `findFirst` sempre com `orderBy`. O teste roda com PGlite, como os vizinhos de `test/visual/`.

- [ ] Testes de comportamento escritos e vermelhos para R-06, R-07 e PT-19
- [ ] Correção; `bunx vitest run test/visual`
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commits por achado (`fix(visual): …`)

---

### Task 3: Configuração de Passagens e a guarda de 44px (P4, T06)

**Arquivos:** `scripts/visual/screens/passagens.mjs`, `e2e/touch-targets.spec.ts`, e o `test/visual/screens.test.ts`
(ou o teste que valida as configurações de tela), se houver.

**Correção:**
1. **P4 (`visual.md`):** o estado "páginas" de Passagens clica em "30 dias" só no protótipo; o app fica em 7 dias. Os
   dois lados têm de chegar ao mesmo estado (os mesmos passos nos dois, ou o app abre direto com `?periodo=30` na URL do
   estado). Confira os outros estados de `passagens.mjs`: nenhum pode ter passo só de um lado sem um equivalente do
   outro (URL ou passo). Se o validador de configuração (`scripts/visual/screen.mjs`) puder recusar isso de forma
   geral (estado com `steps.app` e sem `steps.proto`, ou o contrário, sem um campo que declare a equivalência), acrescente
   a regra com teste puro; se não for viável sem falso positivo, explique no relatório.
2. **T06 (`testes.md`):** `e2e/touch-targets.spec.ts` ganha dois cenários: `/passagens` como **admin** a 390px e a folha
   de filtros **aberta** (o botão de fechar e as opções de rádio da folha precisam de 44px), com o mesmo verificador
   que os cenários vizinhos usam (`test/touchTargets.ts`). Se um alvo falhar, a correção é no componente (classe de
   `max-md:` 44px), com o teste de componente vizinho atualizado.

- [ ] Teste/E2E escritos e vermelhos (ou justificar)
- [ ] Correção; `bun run test:e2e -- e2e/touch-targets.spec.ts` e os testes puros tocados
- [ ] `bun run check-types` e `bun run lint`
- [ ] Commits: `fix(visual): estado páginas de Passagens igual nos dois lados` e `test(e2e): alvos de 44px na folha de
      filtros e em /passagens como admin`

---

### Task 4: Lista de nomes de volta à regra, cópias de Passagens e hook `commit-msg` (TR-03, R-09, TR-01)

**Arquivos fora do git:** `.git/sdd/nomes-proibidos.txt` (backup de antes de qualquer mudança desta tarefa em
`.git/sdd/medicao/nomes-proibidos.antes.txt`; o backup de antes do hotfix está em
`.git/sdd/hotfix/nomes-proibidos.antes-tr02.txt`), `.git/sdd/visual-passagens/proto.config.mjs`.
**No git:** `scripts/visual/vocabulary.mjs` (o `VISUAL_TEXTS.cancelReason`), `scripts/visual/install-hooks.mjs`,
`test/visual/installHooks.test.ts`, e os testes que usam o `cancelReason`.

**A regra (`library-docs.md §22`):** uma entrada por linha; `#` e linha vazia não contam; `!<frase>` só para a pessoa
fictícia que contém um nome da lista. Entram os nomes e e-mails do protótipo e das screenshots **e os textos
operacionais** (descrições, frases, observações, itens e destinos próprios). A palavra genérica do domínio que já está
no código fica de fora. A auditoria (`transversal.md §2`) descreve o que a outra ferramenta estragou: 16 `!` (3 delas
desligam 5 frases operacionais), termos genéricos e rótulos do app, cores hex lidas como comentário, 13 duplicados,
linhas acrescentadas e removidas por script.

**Correção:**
1. **A lista.** Reconstrua a partir da atual, com backup antes:
   - tire todas as linhas `!` que não sejam das pessoas fictícias do vocabulário (`VISUAL_PEOPLE`) e os termos que elas
     só anulavam;
   - tire os termos genéricos do domínio e os rótulos de interface do app (o que já está no código desde antes dos PRs
     #10–#14, como título de seção, papel, nome de campo, horário de turno, unidade), as cores e os duplicados; uma
     palavra inventada do `vocabulary.mjs` nunca é termo da lista;
   - releia os seis protótipos em `C:\Users\halbu\Downloads\` (pastas "Pack de correção - Início", "SaaS de passagem de
     turno - passagens", "- passagem de turno", "- Solicitações", "- solicitação completa" e "- Dashboard"; README e
     `.dc.html`) e acrescente **todo** nome de pessoa, e-mail e texto operacional que falte (as descrições, comentários,
     motivos e observações de Solicitações, Solicitação completa e Dashboard não estão na lista hoje — R-09);
   - comente cada bloco (`# <tela>: pessoas`, `# <tela>: textos`), sem termo no comentário.
   **Prova (sem imprimir termo):** (a) contagem antes e depois por categoria; (b) para cada arquivo de `git ls-files`
   (fora `*.png`), rode o verificador (`scripts/visual/names.mjs`, a mesma função do `check-names`) e liste só o
   **caminho e o número do termo** que casou: os achados que restarem no repositório têm de ser explicados um a um
   (casos já conhecidos da P113, ou termo que precisa sair por ser genérico); (c) `bun run visual:names
   --range=main...HEAD` limpo.
2. **O texto do vocabulário (`restantes.md §4.1`).** `VISUAL_TEXTS.cancelReason` coincide com o começo de uma frase dos
   protótipos: troque por outra frase inventada e ajuste os testes que a usam. Depois da lista nova, confirme com
   `bun run visual:names --file=scripts/visual/vocabulary.mjs` (código 0).
3. **As cópias de Passagens.** `bun run visual:proto --config=visual-passagens/proto.config.mjs` tem de passar com a
   lista nova (sobra de termo é erro: acrescente as trocas por textos do vocabulário, nunca uma exceção `!`) e cada
   cópia gerada tem de abrir o protótipo de verdade: abra cada uma com Playwright (`node`) e confira que não é a página
   de erro do runtime ("Invalid or unexpected token", "Unexpected string") e que o `h1` de Passagens aparece.
4. **Hook `commit-msg` (TR-01).** `install-hooks.mjs` passa a instalar também um `commit-msg` com a mesma marca do
   `pre-commit`, que roda `node scripts/visual/check-names.mjs --file="$1"` (a mensagem). Mesmas regras do
   `pre-commit`: idempotente, recusa hook alheio sem a marca, `--remove` tira só o nosso, branch sem `scripts/visual/`
   avisa e deixa passar. Testes no repositório temporário (`test/visual/tempRepo.ts`): mensagem com termo é recusada,
   sem termo passa, reinstalar não duplica, `--remove`. Depois rode `bun run visual:hooks` para instalar aqui.

- [ ] Backup; lista reconstruída; prova (a)(b)(c) no relatório, sem termo
- [ ] `cancelReason` trocado; testes verdes
- [ ] Cópias de Passagens geradas e abertas sem erro
- [ ] Hook `commit-msg` com testes; `bun run visual:hooks`
- [ ] `bunx vitest run test/visual`, `bun run check-types`, `bun run lint`
- [ ] Commits: `fix(visual): texto de cancelamento inventado` e `feat(visual): hook commit-msg confere as mensagens`

---

### Task 5: Documentos (controlador)

- `library-docs.md §22` (o que as Tasks 1 e 4 não escreveram), `progress-tracker.md` (seção do passo 2),
  `pendencias.md` (P123 e P124 com `Atualização`; o que sobrar entra como `Aberto, não triado`), `memory.md`.
