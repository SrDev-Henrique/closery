---
name: trilha-rapida
description: Processo padrão do Closery para implementar qualquer coisa, da decisão ao PR. Cobre tela nova ou refeita (com ou sem handoff do Claude Design), funcionalidade, ajuste de UI, conserto achado em teste e mudança de dados. Use sempre que o dono pedir para implementar, refazer, ajustar ou consertar algo no app, mesmo sem dizer "trilha rápida". Ela troca o processo de pixel perfect por sessões Sonnet em worktree própria, plano curto, subagentes por área, revisão única e testes por camada, e entrega em horas, gastando cerca de um quarto dos tokens. O `/handoff-visual` só entra quando o dono pedir fidelidade de pixel.
---

# Trilha rápida: o jeito padrão de implementar no Closery

Esta trilha nasceu de uma medida. No processo de pixel perfect (`/handoff-visual`), cada tela levava de 8 a 10 horas,
e só de 30 a 40% disso era implementação. O resto era custo fixo: spec e plano com o código inteiro escrito duas vezes,
pares de pixel perseguindo diferenças de 1 a 4 px, três lentes de revisão e documentos pesados.

Na trilha rápida, os PRs #24 a #37 entregaram as telas restantes, o perfil com avatar, o Onboarding, a demo e as sessões
da Conta, com mais ou menos um quarto dos tokens por tela e as mesmas regras de produto do `AGENTS.md`. A qualidade se
segura de três jeitos:
- **comportamento:** os testes por camada provam;
- **legibilidade:** a auditoria prova;
- **segurança e dados:** o CI e a revisão única provam.

## Quando usar, e quando não

- **Padrão:** tela nova ou refeita, funcionalidade, ajuste de UI, defeito que o dono achou testando, mudança de dados.
- **`/handoff-visual`:** só quando o dono pedir fidelidade de pixel com um protótipo. Os dois não se misturam.
- **Aqui ou numa sessão nova?** Faça na própria sessão, numa branch da `main`, com o teste que prova e um PR, quando as
  três condições valerem juntas:
  - até uns 3 arquivos de produção, numa camada só (só interface, ou só servidor);
  - sem decisão de produto pendente;
  - sem migração.

  Fora disso (duas camadas, como servidor e interface, tela nova, dado novo), vale a sessão de trabalho: abrir uma
  custa pouco perto do que uma conversa longa gasta a cada turno.

## Papéis

- **Sessão principal (controlador).** Conversa com o dono, junta as decisões, abre as sessões de trabalho, repassa o
  andamento em uma linha e confere o PR antes de entregar o link: a base, os arquivos e o CI. Ela não implementa
  trabalho grande: a conversa dela é longa, cada turno relê tudo, e é aí que a cota some.
- **Sessão de trabalho.** Nova (`fresh`), em **Sonnet 5.5**, numa worktree própria **fora** da pasta do projeto.
  Implementa com subagentes Sonnet e entrega um PR.
- **Dono.** Decide o produto, aprova o que é dele aprovar e faz o merge.

## Passo 1: as decisões, antes de abrir a sessão (controlador)

1. **Leia só o necessário:** o README do handoff, se houver, e o código que a tarefa toca. Leia direto quando forem
   poucos arquivos conhecidos. Se a pergunta "como isso funciona hoje" atravessa várias áreas, mande um subagente
   Explore em Sonnet e fique só com a conclusão dele. Separe a tarefa em três grupos:
   - **só UI:** restyle do que já existe;
   - **funcionalidade nova:** comportamento que o app não tem;
   - **dados:** campo, tabela, migração ou seed.
2. Faça **um lote só de perguntas** ao dono, cada uma com opções e uma recomendação, e só do que muda o escopo ou o
   produto. Quando o pedido já é claro e não há decisão a tomar, não pergunte: diga em uma linha o que vai fazer e
   siga. O que o handoff desenha e o app
   não tem vira pergunta: entra agora ou vira pendência para depois do MVP. Texto legal (`/privacidade`) e coleta de
   dado pessoal novo só entram com a aprovação explícita do dono.
3. As respostas vão no brief da sessão, com as palavras do dono entre aspas.

## Passo 2: abrir a sessão de trabalho (controlador)

**Nomes:**
- branch `feat/<área>-<coisa>` para funcionalidade ou tela, e `fix/<área>-<coisa>` para conserto;
- `<slug>` é o mesmo nome sem o prefixo, curto e em kebab-case (ex.: `feat/conta-sessoes` e `conta-sessoes`).

**Worktree fora do projeto.** Uma worktree dentro de `.claude/worktrees/` quebra o `bun run lint` do checkout
principal, porque o Biome acha o `biome.json` aninhado. Os comandos abaixo criam a branch, então a sessão já começa
nela. No Git Bash, na pasta do projeto:

```bash
git fetch origin
git worktree add ../closery-<slug> -b <branch> origin/main
cmd //c "mklink /J $(cygpath -w ../closery-<slug>)\\node_modules $(cygpath -w "$PWD")\\node_modules"
mkdir -p ../closery-<slug>/src/fonts && cp -r src/fonts/satoshi ../closery-<slug>/src/fonts/
test -f ../closery-<slug>/node_modules/next/package.json && echo "junção ok"
```

**A sessão** abre com o `mcp__ccd_session__start_session` (carregue pelo ToolSearch se estiver adiada), com estes
parâmetros:
- `initiation: "user_asked"` quando o dono pediu o trabalho;
- `context: "fresh"`;
- `model: "claude-sonnet-5-5"`;
- `cwd` com o caminho absoluto da worktree;
- `use_worktree: false`;
- o `prompt` e o `background` de `references/brief-sessao.md`.

O brief é tudo o que a sessão sabe, então leva as decisões, o escopo, o "pronto quando" e as regras desta trilha que
importam para a tarefa. A worktree sai da `origin/main`, então a sessão só enxerga o que já foi mergeado. Por isso o
brief repete o essencial em vez de só citar a skill.

**Acompanhamento.** O app avisa quando a sessão termina um turno. Repasse ao dono em uma linha, sem consultar o estado
dela por conta própria. Se a sessão perguntar algo, responda o que for técnico e leve ao dono o que for decisão dele.
Se ela travar no mesmo problema duas vezes, peça o `/recover` antes de mais uma tentativa.

**Paralelo:** até duas sessões escrevendo código ao mesmo tempo, e só em áreas sem arquivo em comum. As duas dividem a
máquina: o E2E e o ambiente visual usam portas fixas, então um de cada vez. Os ids de pendência
(`.context/pendencias.md`) também se dividem: com duas sessões, reserve um bloco para cada uma. Dois PRs com o mesmo
`P<N>` dão conflito no merge. Com uma sessão só, ela usa o próximo id livre da `main`.

## Passo 3: executar (sessão de trabalho)

1. **Plano curto** no ledger `.git/sdd/<slug>/progress.md` (o caminho sai de `git rev-parse --git-common-dir`): a lista
   de tarefas, o que cada uma toca e a ordem. Nada de spec longa nem de plano com o código dentro.
2. **Subagentes Sonnet, na medida da tarefa.**
   - **Tarefa média:** um subagente só.
   - **Tarefa grande:** divida por área sem arquivo em comum, em paralelo. O corte típico é servidor e dados;
     interface; seed, estados do Tweaks e documentos.

   Cada subagente escreve os testes da sua camada e termina com `check-types` e `lint` verdes nos arquivos dele.
3. **Revisão única:** um subagente Sonnet, só leitura, sobre o diff inteiro contra a `main`. Critical e Important se
   corrigem no PR. Minor vira pendência, `Aberto, não triado`.
4. **Verificação:**
   - `bun run check-types` e `bun run lint`;
   - Vitest das pastas tocadas, e o amplo se a memória deixar;
   - E2E local só dos specs afetados, mais o `e2e/hydration.spec.ts` se nasceu rota;
   - `bun run visual:audit` de legibilidade nas telas tocadas;
   - o E2E completo e o build ficam com o CI.
5. **Documentos, o mínimo que o `AGENTS.md` pede:**
   - `ui-registry.md` para componente novo ou mudado;
   - uma linha no `progress-tracker.md`;
   - pendência nova como `Aberto, não triado`, e a fechada ganha uma `Atualização` datada;
   - decisão de arquitetura no `architecture.md §10`.
6. **Commit e PR:**
   - a mensagem é gravada com a ferramenta Write e entra por `git commit -F` (heredoc com acento quebra nesta máquina);
   - o PR tem **base `main`**, com o CI normal;
   - a sessão entrega o link ao dono; o merge é dele.

## Testes por camada (regra do dono)

| Camada | Testa | Não testa |
|---|---|---|
| Domínio e servidor (Vitest + PGlite) | regra de negócio, permissão negada, validação, limites (vazio, zero, máximo), SQL e agregação, rastro de correção, corrida provada em sequência | nada sai daqui: é a profundidade do `AGENTS.md` |
| Componente (jsdom) | o que aparece em cada estado, interação, nome acessível, erro mostrado | texto fixo, classe, tamanho, espaçamento |
| E2E | por tela, o fluxo principal, uma permissão negada e um ou dois erros críticos; foco, contraste e alvo de 44 px num spec parametrizado por rota | medida elemento a elemento |
| Auditoria de legibilidade | contraste, alvo de toque, rolagem horizontal, borda de campo | — |

O teto é de 3 a 4 mil linhas de teste unitário por tela. A asserção de classe só vale onde a classe é o contrato: token
proibido, ramo de movimento reduzido, `accent` no lugar de `muted` dentro de `card`, variante de primitivo.

## Referência visual, sem pixel

- **O que manda:** as telas que já estão no visual novo e os componentes do `ui-registry.md`. O README e as
  screenshots do handoff são guia de layout. Não há cópias do protótipo, referências renderizadas nem pares de pixel.
- **Padrões que o dono já cobrou em teste.** Siga-os desde o começo:
  - estado vazio é o `EmptyCard`: fundo `card` e ação como botão **primário** em pílula, nunca tracejado transparente;
  - cartões lado a lado têm a mesma altura (grade esticada, cartão em altura cheia), vazios ou cheios;
  - escolha é o `Select` do app (`src/components/ui/select.tsx`), nunca um `<select>` nativo;
  - o seletor de setor usa `layout="fit"`, que rola na horizontal, para nunca cortar o nome;
  - edição que abre um editor grande (como o avatar) vai num diálogo, o Dialog global, aberto pelo botão do cartão;
  - ícone dentro de segmentado ou pílula não pode sair cortado em nenhuma largura.
- **Estados no Tweaks:** tela nova, ou estado novo numa tela que já existe, ganha estados no painel (vazio e cheio, no
  mínimo) para o dono testar no app visual. Uma mudança que não cria estado novo não precisa.

## Dados

- **Migração versionada:** `bun run db:generate`, revisar o SQL, conferir o host com `bun run db:hosts` e só então
  `bun run db:migrate` no dev. Nunca `db:push`.
- **Produção é com o dono:** ele aplica a migração antes do deploy, pelo `runbook-producao.md`, num Git Bash fora da
  sessão.
- **Better Auth:** o schema (`src/db/schema/auth.ts`) é escrito à mão e tem guarda.
- **Modo demo (`CLOSERY_DEMO=1`).** Toda mudança de comportamento responde a três perguntas, e cada "sim" vira código
  e teste:
  - O visitante, que é uma conta compartilhada, consegue derrubar, travar ou apagar algo dos outros visitantes?
  - O mundo inventado (`src/features/demo/world/`) tem os dados de que a tela nova precisa? Se não tiver, o seed da
    demo ganha esses dados.
  - Sem a variável, o app se comporta exatamente como antes? Isso também precisa de teste.

## Entrega, merge e limpeza

- **A `main` é protegida:** só entra por PR com o CI verde. Nada de push direto nem `[skip ci]`.
- **Nunca abra um PR com base na branch de outro PR.** Quando a base é apagada no merge, o GitHub fecha o PR sem
  merge. Isso aconteceu com o #27.
- **Antes de entregar,** o controlador confere com `gh pr diff <n> --name-only` que nenhum ajuste temporário entrou,
  principalmente o `next.config.ts`.
- **Conflito entre PRs abertos:** costuma ficar só nos documentos. Mantenha os dois lados, em ordem, e acerte o
  "Próximo id livre" para o maior id mais um.
- **Falha de CI que não é do PR:** rode de novo só o job que falhou, uma vez. Exemplos já vistos: o PGlite quebrando
  no início do E2E e o teste de foco do `Select` sob carga. Se a mesma falha repetir, investigue num PR à parte.
- **Depois do merge,** apague a worktree, sempre nesta ordem (`references/armadilhas.md`): primeiro a junção do
  `node_modules`, com `cmd /c rmdir`, depois `git worktree remove`.

## Onde olhar

- `references/brief-sessao.md`: o modelo do brief e do contexto da sessão de trabalho.
- `references/armadilhas.md`: as armadilhas desta máquina e do CI que já custaram tempo, com o conserto de cada uma.
