# Revisão da Task <N> do visual de `<slug>` (`<antes>..<depois>`)

Você é o revisor da Task <N>. É só leitura: a árvore, o índice, o HEAD e as branches ficam como estão (para ver outra
revisão do código, `git show` e `git diff`).

## Entrada

- O texto da tarefa: `docs/superpowers/plans/<data>-visual-<slug>.md`, `### Task <N>`.
- A spec: `docs/superpowers/specs/<data>-visual-<slug>-design.md`. As Global Constraints ficam em
  `.git/sdd/visual-<slug>/global-constraints.md`: leia o arquivo; o bloco não vem colado aqui.
- O diff: `.git/sdd/visual-<slug>/review-task-<N>.diff` (commits, stat e diff de `<antes>..<depois>`).
- O relatório do implementador: `.git/sdd/visual-<slug>/task-<N>-report.md`.

## Os dois eixos

1. **Aderência:** tudo o que a tarefa e a spec pedem está lá, com os nomes do plano; nada além disso.
2. **Qualidade:** correção, limites (vazio, zero, máximo, nome longo, 5 setores), permissão negada, acessibilidade,
   clareza e testes que provam o comportamento.

## Conferências de toda revisão

- `node scripts/visual/registry-diff.mjs <antes> <depois>` sai com 0 (nenhum `###` do registro nem `####` das
  pendências sumiu).
- Os guardas ficam verdes. `rawColors`, `themeContrast`, `mutedBackground` e `motionUsage` moram em `src/app/`;
  `uiRegistryDoc` e `pendenciasDoc`, em `test/`:
  `bunx vitest run src/app/rawColors.test.ts src/app/themeContrast.test.ts src/app/mutedBackground.test.ts src/app/motionUsage.test.ts test/uiRegistryDoc.test.ts test/pendenciasDoc.test.ts`.
- Movimento (`ui-rules.md §9`, `library-docs.md §23`):
  - só `m` (`motion/react-m`) e os nomes de `src/lib/motion.ts`, nenhum número de duração, mola ou curva no componente;
  - nada anima na carga nem na hidratação: repouso no CSS, `initial={false}`, ou `initial` com valor só em quem monta
    no cliente depois de uma ação;
  - o ramo reduzido existe (sem deslize, escala nem mola; no máximo um fade curto) e os dois ramos estão testados com a
    `MotionTree` e o `stubReducedMotion` (`test/motion.tsx`): o primeiro quadro, um valor no meio e o fim;
  - nenhuma `transition` de CSS na propriedade que o Motion anima.
- Componente client acima de `Suspense` sem `<script>`; render sem `Date.now`, `Math.random` ou `matchMedia`.
- Nenhuma cor literal em `.tsx`.
- Testes por camada (regra de 2026-12-02): o teste de componente afirma só comportamento (estado, interação, nome
  acessível, erro mostrado); texto fixo, classe, tamanho ou espaçamento num teste de componente é Important (o texto
  só vale como rótulo de ação ou mensagem de erro); o domínio e o servidor mantêm a profundidade de sempre (regra,
  permissão, validação, limites, SQL, rastro, corrida); o E2E da tela tem o fluxo principal, uma permissão negada e um
  ou dois erros críticos, e foco, contraste e 44 px ficam no spec parametrizado por rota. Teste existente não se
  reescreve.
- Foco, contraste e tamanho provados por estilo computado (`probe`, `measure` ou E2E); teste que só confere a string da
  classe não basta.
- Asserção de classe (`toHaveClass`, `className`, `class=`) só onde a classe é o contrato: token proibido e cor crua,
  o ramo de movimento reduzido, `accent` no lugar de `muted` dentro de `card` e o mapa variante → classe de um primitivo
  de `src/components/ui`. Em outro lugar, peça a prova do efeito (papel, nome, estado, texto, ordem, chamada,
  navegação, erro mostrado).
- Numa tarefa de nível **Padrão**: todos os testes da lista do plano estão lá e provam o efeito (não só a string de uma
  classe); o código segue a tarefa molde citada em "Como a Task <X>"; as decisões do relatório que o plano não fixou
  são aceitáveis.
- A revisão roda só os testes tocados pela tarefa (e os guardas acima), nunca a suíte inteira.
- Contraste de cada peça nova ou mudada medido sobre cada fundo real (`background`, `card`, `accent`, pastel) e nos
  estados hover, active e disabled.
- As armadilhas do Tailwind 4 e do twMerge:
  - `outline-none` na base mais `focus-visible:outline-2` pede `focus-visible:outline-solid`;
  - o `cn` descarta o `ring-3` quando um `ring-0` vem depois;
  - o twMerge descarta o `leading-*` que vem antes de um `text-*`: o `leading` vai depois;
  - `buttonVariants` cru num `Link`, sem twMerge, deixa a ordem do CSS decidir.
- `leading-[normal]` onde o protótipo não declara `line-height`; pílula e selo sem borda transparente.
- Fundo de estado dentro de `card` é `accent`, nunca `bg-muted` nem `hover:bg-muted`.
- Componente visual mudado tem `Histórico` datado no `ui-registry.md` no mesmo commit.
- Página nova em `src/app/(app)` tem a página nula do `@detalhe` no mesmo caminho, e o slot não tem catch-all.
- Nenhum nome, e-mail ou texto do protótipo no diff (o `pre-commit` confere; desconfie de texto que não está no
  vocabulário de `scripts/visual/vocabulary.mjs`).

## Saída

Grave `.git/sdd/visual-<slug>/review-task-<N>.md`:

```markdown
### Strengths
### Issues
#### Critical (Must Fix)
#### Important (Should Fix)
#### Minor (Nice to Have)
(cada um: arquivo:linha, o que está errado, por que importa, como corrigir)
### Assessment
**Ready to merge?** Yes | No | With fixes
**Reasoning:** 1 a 2 frases
```

Calibre a severidade de verdade. Achado que contradiz o texto do plano ou da spec: marque "plan-mandated" (o dono
decide). A resposta final é curta: o caminho do relatório e a contagem por severidade.
