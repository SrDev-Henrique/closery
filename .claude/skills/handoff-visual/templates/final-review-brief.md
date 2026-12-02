# Revisão final de `<tela>` do lote `<slug>` (`feat/visual-<slug>-<tela>`, `<base>..<head>`), lente `<A | B | C>`

Você é um revisor sênior. Revise o trabalho concluído deste PR contra o plano e a spec do lote e ache os problemas antes
do merge. É só leitura: a árvore, o índice, o HEAD e as branches ficam como estão (`git show` e `git diff` para ver outra
revisão). Num lote de uma tela só, `<tela>` é o próprio `<slug>` e a branch é `feat/visual-<slug>`.

## O que foi construído

`<um parágrafo: a tela, o handoff, as peças novas e mudadas, os dados, os passes visuais>`

## Requisitos

- Spec do lote: `docs/superpowers/specs/<data>-visual-<slug>-design.md` (a seção desta tela; decisões e desvios
  registrados nela).
- Plano do lote: `docs/superpowers/plans/<data>-visual-<slug>.md` (o cabeçalho tem as Global Constraints e as decisões da
  montagem; leia as tarefas deste PR e o nível de cada uma, Contrato ou Padrão).
- Regras: `AGENTS.md` (no seu contexto) e `.context/*.md`.
- Ledger: `.git/sdd/visual-<slug>/progress.md`, com os Minor de cada revisão de tarefa e a seção "Medição".
- Relatórios dos passes: `.git/sdd/visual-<slug>/pixel-<tela>.md` e `.git/sdd/visual-<slug>/legibilidade-<tela>.md`.

## Diff

Pacote único (commits, stat e diff com contexto, sem `docs/superpowers` e sem `bun.lock`):
`.git/sdd/visual-<slug>/review-final-<tela>.diff`. Leia em partes (offset e limit). Arquivo fora do pacote só para
checar um risco concreto: diga qual risco e o que conferiu.

## Evidência já reunida

- E2E: `<N passed>` em `<data>`, com o build de produção.
- Pixel: `<o maior par e os resíduos de classe 2>`; legibilidade: `<telas e capturas>`.
- `<achados fora do escopo que já viraram pendência>`.

## A sua lente

- **A, dados, servidor e segurança:** consultas e agregação no SQL, `select` só com campos a mais, permissão por papel e
  setor, Server Actions guardadas, transação em escrita de vários statements, migração, nada de `server-only` vazando,
  erros que não imprimem dado de pessoa.
- **B, interface, acessibilidade e regras de UI:** fidelidade ao protótipo dentro do piso (`templates/pixel-brief.md`,
  "Piso"): nenhum item de classe 1 aberto e cada resíduo de classe 2 com região e causa no `pixel-<tela>.md`; um par
  acima de 0,5% só vale com as regiões explicadas ou a decisão do dono. Tokens nos dois temas, contraste em cada fundo
  real e estado, foco visível provado por estilo computado, alvo de 44px abaixo de 860px, tooltip e `aria-label` em
  controle só com ícone, `prefers-reduced-motion`, as armadilhas do Tailwind 4 e do twMerge, `accent` como fundo de
  estado dentro de `card`, hidratação (nenhum `<script>` client acima de `Suspense`).
- **C, testes, documentos e plano:** testes de erro, limite, permissão e corrida (quando houver trava); **o teste
  prova o efeito** (papel, nome, estado, texto, ordem, chamada, navegação, erro mostrado) e a asserção de classe
  (`toHaveClass`, `className`) só aparece onde a classe é o contrato (cor crua e token proibido, ramo de movimento reduzido, `accent` em vez de `muted`
  dentro de `card`, mapa variante → classe de um primitivo); foco, contraste e tamanho provados por estilo computado;
  aderência ao plano tarefa a tarefa, inclusive se cada tarefa Padrão seguiu o molde que cita (testes da lista escritos
  primeiro, decisões registradas no relatório); a seção "Medição" do ledger em dia (Etapas, e uma linha por tarefa com
  nível, minutos e defeitos achados depois); `ui-registry.md`, `pendencias.md`, `architecture.md`, `library-docs.md`,
  `progress-tracker.md`; **e a triagem de cada Minor do ledger** (corrigir antes do merge, e por quê, ou virar
  pendência).

## Não rode

Suíte inteira, build, E2E, `db:migrate` nem `db:push`. Um teste focado (`bunx vitest run <arquivo>`) só para uma
dúvida concreta.

## Saída

Grave `.git/sdd/visual-<slug>/final-review-<tela>-<lente>.md`:

```markdown
### Strengths
### Issues
#### Critical (Must Fix)
#### Important (Should Fix)
#### Minor (Nice to Have)
(cada um: arquivo:linha, o que está errado, por que importa, como corrigir)
### Triagem dos Minor do ledger (só a lente C)
### Assessment
**Ready to merge?** Yes | No | With fixes
**Reasoning:** 1 a 2 frases
```

Calibre a severidade de verdade. Achado que contradiz o plano ou a spec: marque "plan-mandated" (o dono decide). A
resposta final é curta: o caminho do relatório e a contagem por severidade.
