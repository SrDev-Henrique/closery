# Visual Passagem de turno — spec de design

> **Substituída em 2026-12-01** por `2026-12-01-visual-passagem-de-turno-refeita-design.md` (passo 4 do plano de
> 2026-11-30: a D refeita pela skill `handoff-visual`). Esta spec é da outra IA (PR #11) e fica como histórico; a
> auditoria de 2026-11-30 (`P121`) diz o que ela deixou de fora.

Data: 2026-11-29 · Branch: `feat/visual-passagem-de-turno` (base `bb902b7`) · Handoff #3
(`design_handoff_passagem_de_turno/`). Processo: `/handoff-visual` Etapa 2.

## 1. Objetivo

Levar os quatro estados do fluxo de passagem de turno ao visual novo: **Preenchendo** (nova
passagem/rascunho), **Resumo** (entregue), **Corrigir** (entregue, não confirmada) e **Corrigir com
motivo** (confirmada, só admin). A regra de ouro segue valendo: a passagem tem que ser mais rápida
no sistema do que na planilha; nada aqui pode aumentar o atrito de quem passa ou recebe.

## 2. Decisões

`decisions.md`: D-2 (`ui/select` Base UI existente no popover de turno), D-4 (toast pílula de
sucesso/erro destrutivo com `sonner`), D-10 (`Button` `pill-md` 52px e `pill-lg` 56px). Lote 0 e
branches A–C não reabertas. Desvios declarados: `--destructive`/fundos `/10`–`/18` no lugar de
`--err`/`--errBg`; `HandoverStatusBlock` (`on-pastel-success-*`) no lugar dos extintos badges
pastel; `UserAvatar` 40px novo; diálogo novo fica na branch F.

## 3. Escopo

**Entra:** as duas rotas existentes (`/passagens/nova`, `/passagens/[id]`), os componentes
`NewHandover`, `HandoverForm`, `HandoverHeader`, `HandoverFields`, `ItemLineField`,
`QuantityCounter`, `HandoverDetail`, `SummaryItemList`, `ConfirmReceiptForm`, `CorrectionForm`,
`CorrectionsTimeline`, `AutosaveIndicator`, `OpenRequestsNowSection`,
`OpenRequestsAtDeliverySection`, `ReadOnlySectorNotice`, esqueletos, os primitivos
`Button`/`Badge`/`Select`/`UserAvatar` e os documentos.

**Não entra:** mudança de regra de negócio, de `canEdit`/`canConfirm`/`canCorrect`, de autosave ou
outbox, de schemas/migrações, de `saveDraftAction`/`deliverHandoverAction`/`confirmReceiptAction`/
`correctHandoverAction`, de `MAX_DAYS_BACK`, de navegação/redirects, do diálogo de nova solicitação
(branch F) nem do layout das demais telas.

## 4. Fundação

- Tokens: os de sempre, em claro e escuro; `--menu`/sombras já existentes; `--destructive`
  `#b80000`/`#ff9393` com os fundos `/10`→`/15` e `/15`→`/18` medidos nos dois temas.
- Formas: cards raio 32 (padding 28/32 desktop, 22 celular; com lista 12/8 embaixo), cards do rail
  raio 28/padding 24, campos escuros raio 24 com 64px mínimo, pílulas e selos `rounded-full`,
  `focus-visible:outline-solid`, sem borda transparente em pílula/selo, `leading-[normal]` depois de
  `text-*` quando o protótipo não declara `line-height`.
- Tipografia: Satoshi 900 no `h1` (72/60/44) e no nome do setor (40/32), Satoshi 700 nos botões,
  Geist no corpo, Geist Mono nos rótulos/horários/datas; números `tabular-nums`.
- Layout: grid `minmax(0,1fr) 340px` gap 20px acima de 1080px de área útil (`@container/main`);
  rail sticky `top: 20px`; coluna única abaixo disso; largura útil 1240px e padding 40/16.
- Motion: só `m` de `motion/react-m` e tokens de `src/lib/motion.ts`, com ramo de movimento
  reduzido; transição de cor do cartão do setor `MOTION_DURATION.base` (0,4s).

## 5. Dados

Reaproveitar `HistoryRow`/`historySource` da branch C: `sectorColor`, `shiftStartsAt/EndsAt`,
`deliveredById` e os campos de rascunho. A timeline de entrega precisa do avatar de quem confirmou e
da observação do recebimento; a correção, de `correctedById`, do valor antigo/novo, de quem corrigiu
e quando. **Nenhum campo novo sem migração**: se faltar algo, derivar do que já existe em
`handover`, `handover_correction` e `user`, ou usar `correctedById` já disponível. Toda leitura
permanece dentro de `<Suspense>`; agregação no SQL; escrita em `db.transaction()`.

## 6. Telas e componentes

### 6.1 Hero e cartão do setor

`PageHero` extraído (botão voltar de 36px em `--surface` com `ChevronLeft`, `h1`, descrição de 17px,
linha de contexto mono de 13px nas correções). `HandoverSectorCard`: fundo `sector-*`, tinta
`on-pastel`, eyebrow "SETOR" mono 12px, nome 40/32px; conteúdo por estado — no preenchimento, os
campos Turno e Data; no resumo, horário grande, data e bloco de status; na correção, o contexto.

### 6.2 Preenchendo

`ShiftSelect`: campo escuro de 64px com `ui/select`, 46px de altura por opção, nome do turno e
horário à direita; trocar turno/data navega como hoje (`router.push`, com `beforeNavigate` e debounce
intactos). `DarkField` para a data, `min`/`max` de `MAX_DAYS_BACK`. `HandoverFields`: cards por
seção com cabeçalho "N de M com valor", textareas novas, card amarelo (`--highlight`) de "Fica para
o próximo turno" e estado vazio via `EmptyState visual="card"`. `ItemNoteField`: três estados da
observação (vazio, editando, salvo), com `noteEditing` local. `ItemLineField` e `QuantityCounter`
com visual novo, mantendo `sanitizeQuantityInput`, `MAX_QUANTITY`, os `aria-label`s de diminuir/
aumentar/quantidade e o buffer de digitação. `HandoverChecklist`: quatro linhas de 44px, só guia.

### 6.3 Resumo

`HandoverDetail` reescrito (servidor): hero, grid, cartão do setor com horário grande (sem
`ShiftProgressBar`), `HandoverStatusBlock`, próximo turno, solicitações, itens, ocorrências,
correções e rail "Entrega". `SummaryItemList`: valor Satoshi 900 24px + unidade, nome e observação
13,5px. `DeliveryTimeline`: dois passos, avatares 40px, observação do recebimento,
`ConfirmReceiptForm` (botão 56px, textarea, schema e `useAdminAction` intactos), aviso e ações.

### 6.4 Corrigir e corrigir com motivo

`HandoverForm` em modo edição reaproveita o preenchimento com `originals`/`mode`; o selo "Era X"
é `Badge` 22px com `PencilLine` 11px; `ChangesList` no rail compara o form com o estado inicial
(reusar `diffHandover` puro se casar). `CorrectionForm`: card "Motivo da correção", rail, erro com
contorno e foco na textarea ao falhar. `ReadOnlySectorNotice`: card `--surface` com tile 36px.

### 6.5 Rail, barra fixa e esqueletos

`HandoverActionRail`: checklist + card de ação (autosave, "Entregar turno", ajuda) com estados
rascunho/edição/correção. `HandoverStickyBar`: pílula `--menu` com status curto e botão.
`AutosaveIndicator`: visual novo e variante compacta; erro com botão "Tentar de novo" de 40px em
`--destructive`/fundo translúcido. Esqueletos das duas rotas refeitos no mesmo grid.

## 7. Interação e acessibilidade

- Autosave e outbox intactos; nenhuma navegação fora de `<Suspense>`.
- Botões e pílulas com `aria-label` quando não há texto; ícones `aria-hidden`; toque ≥44px no
  celular; foco por contorno visível (prova por estilo computado); erros com `role="alert"`.
- Trocar turno/data, entregar, confirmar e corrigir mantêm os redirects e permissões atuais.
- Tema claro e escuro em todo componente; movimento reduzido respeitado; `title` não substitui rótulo.

## 8. Erros e limites

- Vazio: sem itens, sem turnos, setor inativo — ver README §1.9; `EmptyState visual="card"`.
- Data fora de `MAX_DAYS_BACK` (passado/futuro), quantidade zero/máxima, nome longo, 5 setores,
  operador vs admin, rascunho salvo com erro de rede, falha de salvamento do motivo da correção.
- Erro de permissão negada: nenhuma ação de escrita aparece; `ReadOnlySectorNotice`.
- Testes cobrem erro, limites e permissão negada, não só o caminho feliz.

## 9. Testes

Manter os existentes (`NewHandover`, `HandoverForm`, `HandoverFields`, `ItemLineField`,
`QuantityCounter`, `HandoverDetail`, `ConfirmReceiptForm`, `CorrectionForm`, `CorrectionsTimeline`,
`HandoverStatusBadge`, autosave) e acrescentar cobertura do visual novo. E2E: `passagem.spec.ts`,
`touche-targets.spec.ts`, `hydration.spec.ts`, `prefetch.spec.ts`. Guardas verdes: `rawColors`,
`themeContrast`, `motionUsage`, `mutedBackground`, `uiRegistryDoc`, `screens`, `check-names`.

## 10. Verificação visual

Referência: 18 cópias em `ref/` (1440×900 e 390×844), renderizadas com tempo congelado
`VISUAL_NOW`, movimento reduzido e pessoas inventadas. Pares por estado (`visual:pairs`), com
máscaras do que pertence ao shell/avatar (já verificado no Início) e passos para menu aberto, erro
de salvamento e correção com motivo. Meta 0,1–0,2% por par, resíduos explicados em `pixel.md`.

## 11. Documentos

`ui-tokens.md` (tamanhos `pill-md`/`pill-lg`), `ui-registry.md` (componentes novos e Histórico
datado), `ui-rules.md` (se necessário), `library-docs.md` (Base UI `Select`), `architecture.md`
(ADR das decisões D-2/D-4/D-10), `progress-tracker.md`, `pendencias.md` e `memory.md`.

## 12. Riscos

Rotas e testes E2E existentes; autosave/outbox não podem mudar; `NewRequestDialog` é compartilhado
com a branch E (só o gatilho muda aqui); `HandoverStatusBadge`/`SITUATION_STYLE` são usados pelo
dashboard (branch G); migração nenhuma.

## 13. Critério de pronto

- [ ] Spec aprovada, plano commitado, tarefas executadas e revisadas.
- [ ] `check-types`, `lint`, `test`, `build`, `test:e2e` verdes; CI verde no PR.
- [ ] Pares da §10 na faixa da meta, com resíduos registrados; legibilidade sem achados novos.
- [ ] Documentos e pendências atualizados; nenhum nome/e-mail/screenshot do handoff no git.
