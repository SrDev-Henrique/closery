---
name: trilha-rapida
description: Jeito enxuto de implementar em qualquer projeto, da decisão ao PR. Use sempre que o usuário pedir para implementar, refazer, ajustar ou consertar algo num projeto de código: feature, tela, endpoint, migração, correção de bug achado em teste, mesmo sem dizer "trilha rápida". As decisões vêm antes, num lote só; o trabalho vai para uma sessão nova num modelo mais barato, numa worktree própria dentro da pasta do projeto; o plano é curto, os subagentes vão na medida da tarefa, há uma revisão única e os testes são por camada. Entrega em horas, gastando uma fração dos tokens de um processo pesado. Se o projeto tiver o próprio processo (uma skill dele, ou regras no AGENTS.md ou no CLAUDE.md), o do projeto manda.
---

# Trilha rápida (geral)

Este é um método para entregar trabalho de código com qualidade gastando pouco. Ele nasceu de uma medida num projeto
real: num processo pesado (spec e plano com o código inteiro, pixel perfect, várias lentes de revisão), a implementação
era só de 30 a 40% do tempo. O resto era custo fixo por tarefa, e a cota acabava antes do projeto.

O método corta esse custo fixo sem cortar o que protege o produto: os testes de comportamento, a permissão negada, os
limites, a revisão e o CI.

**Regras do projeto primeiro.** Se o projeto tiver o próprio processo (uma skill dele, regras no `AGENTS.md` ou no
`CLAUDE.md`), ele manda. Esta skill preenche o que o projeto não diz.

## Papéis

- **Sessão principal (controlador).** Conversa com o usuário, junta as decisões, abre as sessões de trabalho, repassa
  o andamento em uma linha e confere o PR antes de entregar o link. Ela não implementa trabalho grande: a conversa
  dela tende a ficar longa, e cada turno relê tudo. É ali que os tokens somem.
- **Sessão de trabalho.** Nova, sem o histórico da conversa, num modelo mais barato (por exemplo, Sonnet), numa
  worktree própria. Implementa com subagentes e entrega um PR.
- **Usuário.** Decide o produto, aprova o que é dele aprovar e faz o merge.

## Aqui ou numa sessão nova

Faça na própria sessão, numa branch, com o teste que prova e um PR, quando as três condições valerem juntas:

- até uns 3 arquivos de produção, numa camada só;
- sem decisão de produto pendente;
- sem migração de dados.

Fora disso (duas camadas, tela ou feature nova, dado novo), abra uma sessão de trabalho.

## Passo 1: as decisões, antes de abrir o trabalho

1. **Leia só o necessário** para entender o pedido e o código que ele toca. Se a pergunta "como isso funciona hoje"
   atravessa várias áreas, mande um subagente de exploração e fique só com a conclusão.
2. **Um lote só de perguntas**, cada uma com opções e uma recomendação, e só do que muda o escopo ou o produto. Se o
   pedido já está claro, não pergunte: diga em uma linha o que vai fazer e siga.
3. Texto legal, coleta de dado pessoal novo e qualquer coisa voltada para fora só entram com a aprovação explícita do
   usuário.
4. As respostas vão no brief, com as palavras do usuário entre aspas: a sessão nova não viu a conversa.

## Passo 2: abrir a sessão de trabalho

**Worktree própria, dentro da pasta do projeto.** Nunca crie pasta fora do repositório: nem `../<repo>-<slug>`, nem
em outro diretório. Crie a partir da branch padrão atualizada:

```bash
git fetch origin
git worktree add .worktrees/<slug> -b <branch> origin/<branch-padrão>
```

- **Onde fica:** sempre em `.worktrees/<slug>`, na raiz do projeto, uma por implementação.
- **Antes da primeira:** confira que `.worktrees/` está no `.gitignore` e fora do linter e dos testes (no Biome,
  `!!.worktrees` no `files.includes`, sem `**/`: com ele, o lint de dentro da worktree não lê nenhum arquivo). Se não
  estiver, esse ajuste vai num PR próprio, antes do trabalho.
- **Dependências:** reaproveite as do checkout principal com um link, em vez de instalar de novo:

  - no Windows, `cmd //c "mklink /J <worktree>\node_modules <principal>\node_modules"`;
  - no Unix, `ln -s`.

  Confira que o link funciona antes de seguir.

- **Arquivos fora do git** que o build exige (`.env`, assets com licença): copie sem imprimir o conteúdo.

**A sessão.** Abra pelo recurso de sessões da ferramenta (no app do Claude Code, o `mcp__ccd_session__start_session`),
com estes parâmetros:

- `context: "fresh"`;
- o modelo mais barato que dá conta da tarefa;
- `cwd` com o caminho absoluto da worktree;
- sem criar outra worktree.

O brief segue `references/brief.md`. Ele é tudo o que a sessão sabe: as decisões, o escopo, o "pronto quando" e as
regras que importam.

**Paralelo:** até duas sessões escrevendo código, só em áreas sem arquivo em comum.

- **Etapas pesadas, uma de cada vez:** E2E, build e servidores costumam ter portas fixas e disputar memória.
- **Ids sequenciais:** se o projeto numera algo assim (pendências, migrações, ADRs), reserve um bloco por sessão.

**Acompanhamento:**

- Repasse cada aviso de fim de turno em uma linha, sem consultar o estado da sessão por conta própria.
- Responda o que for técnico e leve ao usuário o que for decisão dele.
- Se a sessão travar no mesmo problema duas vezes, peça que ela pare e diagnostique a causa antes de tentar de novo.

## Passo 3: executar (sessão de trabalho)

1. **Plano curto:** a lista de tarefas, o que cada uma toca e a ordem, num ledger fora do git ou na descrição do PR.
   Nada de spec longa nem de plano com o código dentro, porque isso faz escrever o código duas vezes.
2. **Subagentes na medida da tarefa:**

   - **média:** um só;
   - **grande:** divida por área sem arquivo em comum (por exemplo servidor e dados; interface; seeds e documentos)
     e rode em paralelo.

   Cada subagente escreve os testes da sua camada e deixa os tipos e o lint verdes.

3. **Revisão única:** um subagente só de leitura revisa o diff inteiro contra a branch padrão. O que for crítico ou
   importante se corrige no PR. O resto vira pendência registrada.
4. **Verificação:**
   - tipos, lint e os testes das pastas tocadas;
   - o E2E dos fluxos afetados, se houver;
   - a suíte completa fica com o CI.
5. **Documentos:** só o que o projeto exige.
6. **Entrega:** commit e PR com base na branch padrão. A sessão entrega o link ao usuário, e o merge é dele.

## Testes por camada

| Camada             | Testa                                                                                                                                 | Deixa para outra camada                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Domínio e servidor | regra de negócio, permissão negada, validação, limites (vazio, zero, máximo), consultas e agregação, concorrência quando houver trava | nada: a profundidade fica aqui               |
| Componente         | o que aparece em cada estado, interação, nome acessível, erro mostrado                                                                | texto fixo, classe CSS, tamanho, espaçamento |
| E2E                | o fluxo principal, uma permissão negada e um ou dois erros críticos por tela                                                          | medida elemento a elemento                   |

Teste que confere a string de uma classe não prova o estilo, porque não há CSS no ambiente de teste de componente. Ele
só vale quando a classe é o contrato.

## Interface sem pixel perfect

- **O que manda:** as telas e os componentes que o projeto já tem. Um arquivo de design serve como guia de layout,
  não como alvo de pixel.
- **Padrões que costumam voltar como defeito:**
  - estado vazio com ação clara;
  - cartões lado a lado com a mesma altura;
  - escolha com o componente de seleção do projeto, não o nativo;
  - lista horizontal que rola em vez de cortar o texto;
  - editor grande num diálogo.

## Dados

- **Esquema:** mudança só por migração versionada, revisada antes de aplicar.
- **Antes de escrever num banco compartilhado:** confira o host de destino. Nunca sincronize o esquema direto num
  banco que não seja descartável.
- **Produção:** a migração é com o usuário, antes do deploy.

## Entrega e limpeza

- **Branch padrão protegida:** só entra por PR com o CI verde.
- **Nunca abra um PR com base na branch de outro PR:** quando a base é apagada no merge, o PR fecha sozinho.
- **Antes de entregar,** confira os arquivos do PR (`gh pr diff <n> --name-only`): nenhum ajuste temporário pode ter
  entrado.
- **Conflito entre PRs abertos** costuma ficar só nos documentos: mantenha os dois lados, em ordem.
- **Falha de CI que não é do PR:** rode de novo só o job que falhou, uma vez. Se repetir, investigue à parte.
- **Depois da implementação** (commit enviado e PR aberto), apague a worktree, sem esperar o merge. Se ela tem um link
  para as dependências, apague o link antes (no Windows, `cmd /c rmdir <link>`), para a remoção não seguir o link e
  apagar as dependências do checkout principal. Depois:

  ```bash
  git worktree remove .worktrees/<slug>
  git worktree prune
  ```

  O branch continua no GitHub. Para um ajuste no PR, crie a worktree de novo a partir dele e apague ao terminar.
