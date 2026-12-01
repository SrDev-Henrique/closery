# Plano: visual da passagem de turno

> **Substituído em 2026-12-01**: a D é refeita pela spec `2026-12-01-visual-passagem-de-turno-refeita-design.md` e pelo
> plano que nasce dela. Este plano é da outra IA (PR #11), mergeado com o ledger em "Próximo: Task 16" (P121).

Branch `feat/visual-passagem-de-turno` (base `bb902b7`) · Spec aprovada:
`docs/superpowers/specs/2026-11-29-visual-passagem-de-turno-design.md` · Decisões:
`.git/sdd/visual-passagem-de-turno/decisions.md` · 2026-11-29.

## Global Constraints

- A spec manda; o protótipo renderizado (`ref/`) manda no valor fino; medidas em `medidas.md`.
- Só tokens (`ui-tokens.md`); **tema claro e escuro em todo componente**; celular abaixo de 860px com
  alvos de 44px; `leading-[normal]` depois de `text-*` quando o protótipo não declara `line-height`.
- Formulários nunca em branco: usuário = atual, número = `0`, conjunto fechado = valor mais comum
  (`ui-rules.md §2.2`). Rótulos de ação nomeiam o resultado ("Entregar turno", nunca "Enviar").
- `motion/react-m` (`m`) + tokens de `src/lib/motion.ts` só; ramo de movimento reduzido; nada na
  hidratação/carga. Gráficos: cor pertence à entidade, nunca ciclada.
- Pessoas/textos só Ana Teste, Bruno Teste, Carla Teste, Diego Teste e `scripts/visual/vocabulary.mjs`. Nenhum termo da
  lista em commit/seed/teste (`check-names`). Nenhuma migração: derivar do que já existe.
- Regras de negócio intactas: autosave/outbox, `saveDraftAction`, `deliverHandoverAction`,
  `confirmReceiptAction`, `correctHandoverAction`, `canEdit`/`canConfirm`/`canCorrect`,
  `MAX_DAYS_BACK`, schemas, redirects e `aria-label`s de quantidade.
- Cada peça visual nova: registrar em `.context/ui-registry.md` no mesmo commit (guarda
  `uiRegistryDoc.test.ts`); peça já verificada no pixel ⇒ rerrode dos pares da tela dona.
- Server Components por padrão; `"use client"` só quando necessário; banco nunca vaza (`server-only`).
- Testes cobrem erro, limites (vazio/zero/máximo/nome longo/5 setores) e permissão negada.
- Comandos: `bunx vitest run <arquivo>` (nunca suíte inteira nas tarefas); `bun run check-types`,
  `bun run lint`, `bun run build`, `bun run test:e2e` só nos portões. Porta 3000 nunca; 3202 visual.

## Decisões na montagem do plano

- Fundação (tokens/tamanhos/avatar/hero/select) vem antes das peças que consomem; `ui/select` já
  existe (branch C) — só reutilizar; `Segmented` fica `equal` (sem "Todos"), como no Início (PA-D12).
- `--err`/`--errBg` não viram tokens: `--destructive` + fundos `/10`–`/18` (D-2/D-4 registrados).
- `PageHero` é extraído antes das telas (compartilhado com D–G); `UserAvatar` ganha o tamanho 40.
- Config de tela, seed e passos de interação entram no git antes dos passes visuais (tarefa 13).
- Portões: P1 depois da fundação (6), P2 na metade (10), P3 antes do pixel (13), P4 final (16).

| # | Tarefa | Spec | Depende de | Commit |
|---|---|---|---|---|
| 1 | Fundação: tamanhos `pill-md`/`pill-lg` e `UserAvatar` 40 | §4, D-10 | — | `feat(ui): tamanhos de botao e avatar da timeline` |
| 2 | `PageHero` extraído | §6.1 | — | `feat(ui): hero de pagina com botao voltar` |
| 3 | `HandoverSectorCard` (preenchimento e resumo) | §6.1 | 1, 2 | `feat(passagem): cartao do setor` |
| 4 | `ShiftSelect` com `ui/select` + `DarkField` | §6.2, D-2 | 1 | `feat(passagem): campo de turno e data` |
| 5 | `HandoverFields` e `ItemNoteField` | §6.2 | 1, 3 | `feat(passagem): campos e observacoes` |
| 6 | Portão P1: tipos/lint/testes das fundações | §9 | 1–5 | nenhum |
| 7 | `ItemLineField`/`QuantityCounter` + checklist | §6.2 | 5 | `feat(passagem): linha de item e contador` |
| 8 | `HandoverForm` e `AutosaveIndicator` | §6.2, §6.5 | 3, 4, 5, 7 | `feat(passagem): formulario e autosave` |
| 9 | `HandoverDetail` + `SummaryItemList` | §6.3 | 2, 3 | `feat(passagem): resumo da passagem` |
| 10 | `DeliveryTimeline` + `ConfirmReceiptForm` | §6.3 | 9 | `feat(passagem): timeline de entrega e confirmacao` |
| 11 | Portão P2: tipos/lint/testes/E2E | §9 | 8, 10 | nenhum |
| 12 | `CorrectionForm` + `CorrectionsTimeline` + `ChangesList` | §6.4 | 8, 9 | `feat(passagem): correcao e motivo` |
| 13 | Rail, barra fixa, esqueletos, seed/config de tela | §6.5, §10 | 12 | `test(visual): tela e estados de passagem de turno` |
| 14 | Portão P3: build + E2E + pares iniciais | §9, §10 | 13 | nenhum |
| 15 | C4 pixel + C5 legibilidade | §10 | 14 | `fix(visual): …` |
| 16 | C6 documentos e portão final | §11, §13 | 15 | `docs: …` |

## Formato de cada tarefa

Seguir o contrato integral em `.git/sdd/visual-passagem-de-turno/plan-contract.md`: TDD com teste
que falha → implementação completa → teste que passa → commit com mensagem em
`.git/sdd/visual-passagem-de-turno/msg-task-N.txt` e trailer do modelo. Errar, limite e permissão
negada sempre. Os rascunhos R1–R3 seguem o mesmo contrato.
