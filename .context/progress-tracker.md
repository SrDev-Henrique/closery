# Progress Tracker — Closery

> **Documento vivo + estado da obra.** Atualize **após cada feature** (junto com `ui-registry.md`
> e o log do `architecture.md`). As fases aqui são as mesmas do `build-plan.md`.
>
> Item só fica ✅ com verificação **rodada no terminal** (testes, `check-types`, `lint`, `build`).
>
> **Legenda:** ✅ concluído · 🟡 em andamento · ⬜ pendente · ⛔ bloqueado

---

## ▸ Próximo passo

- **2026-12-04 — O modo demo (instalação pública para portfólio, `feat/modo-demo`, da `main` em `4869cb5`) está pronto para o
  PR**: o servidor, o mundo inventado, o tour e o E2E estão nos commits da branch; falta o PR com o CI verde e o merge pelo
  dono. Depois do merge, a sessão de origem guia o projeto da demo (Vercel e Neon): migrar, `demo:seed` e o cron
  (`runbook-producao.md`, seção "Demo"). Abertas: P173 a P177.

- **2026-12-03 — O PR B (Onboarding do primeiro administrador, `feat/onboarding`, da `main` com o PR A mergeado) está em
  construção**: o backend está no commit `bad1d79` (a tabela `operation_settings`, a migração `0007`, o redirecionamento do
  administrador para `/configuracao` antes do perfil e as Server Actions do onboarding), e esta fase trouxe o processo visual
  (os estados `onboarding:*` do painel de Tweaks), os documentos e as pendências P162 a P169. Falta o portão inteiro
  (`check-types`, `lint`, `test`, `test:e2e` com o build de produção, `build`, `visual:names --range=main...HEAD`) e o merge pelo
  dono. A migração `0007` entra no go-live antes do deploy (`runbook-producao.md`, B4), e o primeiro administrador passa pelo
  Onboarding (B10) antes do perfil.
- **2026-12-03 — O PR A (Configurar perfil e avatar por partes, `feat/perfil-avatar`) está pronto para o portão e o PR**, com o
  código e os documentos escritos; falta o portão inteiro (`check-types`, `lint`, `test`, `test:e2e` com o build de
  produção, `build`, `visual:names --range=main...HEAD`) e o merge pelo dono. Depois do merge, o Onboarding é o PR B
  (a P143 guarda o resto). A migração `0006` entra no go-live junto das anteriores, antes do deploy (`db:hosts` e depois
  `db:migrate`; `runbook-producao.md`). Abertas: P153 a P158, P160 e P161; P159, P92 e P126 resolvidas.
- **2026-12-02 — A F (Solicitação completa, preview e Dialog global, passo 4) está pronta para o portão e o PR**, na branch
  `feat/visual-solicitacao-detalhe-refeita` (da `main` em `2e123ca`, com a `main` de hoje mergeada em `571045d`), pela skill
  `/handoff-visual`. Fecha a P47 e a P54; a P44 e a P122 ganharam `Atualização`; abertas a P133 a P136. Ficou de fora o passe
  de pixel consolidado (SF-D4, P135). Falta o portão (`check-types`, `lint`, `test`, `test:e2e`, `build`, `visual:names`) e o
  merge pelo dono; depois, o próximo lote é `acesso` (roteiro §2.5).
- **2026-12-02 — A E (Solicitações refeita, passo 4) mergeada no PR #19**, na branch `feat/visual-solicitacoes-refeita`
  (spec e plano de 2026-12-01). Fecha a P46, a P50 e a P56, os itens 1 e 2 da P61 e a parte da E na P122; as pontas soltas
  estão na P131.
- **2026-12-01 — A D (Passagem de turno refeita, passo 4) mergeada no PR #18**, na branch
  `feat/visual-passagem-de-turno-refeita` (spec e plano de 2026-12-01). Fecha a P121; as pontas soltas são a P128, a
  P129 e a P130. Falta o portão e o merge pelo dono; depois do merge, a E (Solicitações) começa da `main`, pela skill
  `/handoff-visual` (P122).
- **2026-12-01 — Passo 3 (fechamento de Passagens, P120) mergeado no PR #17.** Depois do merge, o passo 4: refazer D, E, F e G pela skill `/handoff-visual`, **uma por vez**, cada uma a partir da `main` depois do merge da anterior (P121, P122), começando pela D (Passagem de turno), que já tem as peças prontas (`DashedTile`, `ShiftSelect`, `tone` do `EmptyCard`, a escala do `Button`). As pontas soltas do fechamento estão na P127.
- **2026-12-01 — Passo 2 (ambiente de medição e lista de nomes, branch `chore/ambiente-medicao`) a caminho do PR; o
  hotfix (passo 1) foi mergeado no PR #15.** Depois do merge, o passo 3: fechar Passagens (P120) pela skill
  `/handoff-visual`, com o app visual subindo por `bun run visual:app`.
- **2026-11-30 — Hotfix das regressões das telas (branch `fix/regressoes-telas`), mergeado no PR #15.** Os PRs #10 a #14
  (C Passagens, D Passagem de turno, E Solicitações, F Solicitação completa e G Dashboard) foram feitos por outra
  ferramenta e mergeados sem a verificação visual, a revisão final e os documentos que a skill `handoff-visual` exige.
  Uma auditoria (fora do git, `.git/sdd/auditoria/relatorio.md`) achou regressões em produção e telas que não foram
  redesenhadas; o dono aprovou a ordem: 1) este hotfix; 2) o ambiente de medição e a lista de nomes (P123, P124);
  3) fechar Passagens em cima do que existe (P120); 4) refazer D, E, F e G pela skill, uma por vez (P121, P122).
- **2026-11-28 — Processo visual (branch `chore/processo-visual`, PR B) pronto para o merge.** O Início novo já está na
  `main` (PR #8). Depois do merge, a branch C (Passagens) começa pela skill `/handoff-visual`, que lê o roteiro (fora do
  git, `.git/sdd/roadmap/roteiro.md`: C Passagens, D Passagem de turno, E Solicitações, F detalhe da solicitação, G
  Dashboard). O go-live continua pendente: se o visual entrar antes dele, a migração `0005` vai no passo B4, antes do deploy.
- **2026-11-26 — Fases 0 a 5 concluídas e o código da Fase 6 (Produção) pronto. Próximo: o go-live (Parte B),
  conduzido pelo controlador com o dono, passo a passo e com confirmação do dono em cada passo voltado para
  fora, em `.context/runbook-producao.md`:** proteção da `main` (P62), Neon e Vercel de produção, migração,
  `bun run smoke`, `admin:invite` em produção, aprovação da empresa para `/privacidade` (P64) e só então os
  convites reais e a semana de piloto.
- **Neon ligado** (P1 resolvida, 2026-11-20). P6/P7/P8 só travam Apple, Facebook e "esqueci a
  senha" **por e-mail** (a recuperação é o link do administrador).

---

## Fase 0 — Fundação · ✅

- ✅ Scaffold Next.js 16.4.6 + React 19.3 + Tailwind 4 + Biome + React Compiler + Bun (2026-11-20)
- ✅ shadcn/ui `base-nova` (Base UI) inicializado (2026-11-20)
- ✅ Drizzle + `@neondatabase/serverless` instalados; `src/db/index.ts`, `drizzle.config.ts`,
  `.env.example`, scripts `db:*` e `check-types` (2026-11-20)
- ✅ Correções do scaffold: variável de fonte, `lang="pt-BR"`, página inicial com tokens, assets
  do template removidos (2026-11-20)
- ✅ Contexto: `AGENTS.md`, `CLAUDE.md`, `.context/*`, `memory.md`, skills de projeto em
  `.claude/skills` (copiadas do klauve) (2026-11-20)
- ✅ Análise completa da planilha atual registrada no `about.md` (2026-11-20)
- ✅ Verificado: `check-types` limpo · `lint` limpo · `build` verde (2026-11-20)
- ✅ Neon ligado: `pg` + `attachDatabasePool` (D18), URLs resolvidas por `src/db/databaseUrl.ts`,
  `sslmode=verify-full`, `/api/health` (200 com o banco, 503 sem detalhe sem ele) (2026-11-20)
- ✅ Brainstorm do produto: 18 decisões + spec (2026-11-20)
- ✅ Setup de testes: Vitest 5 (projects `node` e `dom`) + PGlite com dump migrado + Testing Library + Playwright com pglite-socket (2026-11-20)
- ✅ Tokens da D16 (`chart-1..4`, `success`, `warning`, `info`) no `globals.css`, com guarda de paleta (P4 e P9 resolvidas) (2026-11-20)
- ✅ Remoto do Git: GitHub, branch `main` (2026-11-20)
- ✅ CI no GitHub Actions: tipos, lint, Vitest e E2E (com `next build`) em todo PR e push na `main` (2026-11-20)
- ⬜ Deploy na Vercel (movido para a Fase 6 — Produção)

## Fase 1 — Acesso · ✅

- ✅ Schema de acesso: `sector`, `user` (papel, setor, desativação), `session`, `account`, `verification`, `passkey`, `rate_limit`, `invite` + migrações versionadas (2026-11-20)
- ✅ Convites: token aleatório com hash, uso único atômico, 7 dias, estados válido/expirado/usado/cancelado, script `admin:invite` (2026-11-20)
- ✅ Better Auth: cadastro só por convite (hook + cookie `closery_invite`), e-mail e senha, passkey, Google e Facebook condicionais ao env (2026-11-20)
- ✅ Papéis `admin`/`operator`: `Authz`, `scopeToSector`, `requireUser`/`requireAdmin`, `proxy.ts`; operador em `/admin` vê "Página não encontrada" (2026-11-20)
- ✅ Telas: `/entrar`, `/convite/[token]`, `/bem-vindo`, `/conta`, Início, `/admin` (placeholder), shell com sidebar, `error` e `not-found` (2026-11-20)
- ✅ Alvos de toque dos primitivos (P3 resolvida) (2026-11-20)
- ✅ Testes: Vitest (node + dom) e E2E com 7 cenários (convite, usado, senha errada, operador sem Administração, passkey, desativado, redirecionamento). Verificado: `check-types`, `lint`, `test`, `test:e2e` (7 passed) e `build` verdes (2026-11-20)
- ⬜ Login social ao vivo (checklist manual da spec §12): depende de P10 (Google) e P7 (Facebook); Apple na Fase 6 (P6)

## Fase 2 — Cadastros · ✅

- ✅ Schema: `shift`, `item`, `destination`, índices únicos em `lower(name)`, CHECKs de papel (P18), de tipo do item e de horário + migração `0002_fase2_cadastros` (2026-11-21)
- ✅ Lógica pura e contrato das actions: nome, horário, sobreposição à meia-noite, unidade, paginação, reordenação, `AdminResult`, `runAdminAction` e os guardas `actionsAuth` e `actionsInventory` (2026-11-21)
- ✅ Primitivos `toggle-group`, `native-select` e `dialog` com alvos de toque e "Fechar", e a UI compartilhada de `/admin` (2026-11-21)
- ✅ Setores, destinos, turnos (aviso de sobreposição, ordem por botões) e itens (unidade por escolha com "Outro") (2026-11-21)
- ✅ Equipe: papel e setor, desativar (derruba as sessões, P11), último admin protegido e convites com link para copiar ou compartilhar (2026-11-21)
- ✅ Visão geral `/admin` com os cinco cartões e guarda de 9 páginas (2026-11-21)
- ✅ P11 e P18 resolvidas; pendências novas P23 (editar o nome de uma pessoa) e P24 (ordem alfabética ignora acento) (2026-11-21)
- ✅ Testes: Vitest (node + dom) com PGlite e Testing Library; E2E com 13 cenários (7 de acesso e 6 de cadastros). Verificado: `check-types`, `lint`, `test`, `test:e2e` (13 passed) e `build` verdes (2026-11-21)

## Fase 3 — Passagem · ✅

- ✅ Schema: `handover`, `handover_item`, `handover_correction`, CHECKs de estado e de quantidade, um índice por FK e migração `0003_fase3_passagem` (2026-11-21)
- ✅ Lógica pura: fuso de São Paulo, dia operacional, turno sugerido, quantidade, permissões (`handoverCapabilities`), diff de correção, situações, filtros do histórico, links e escolha de setor (2026-11-21)
- ✅ Contrato das actions: 10 códigos novos em `AdminErrorCode`, `runHandoverAction` e os guardas da P27 (`actionsGuards.test.ts`, `requireAdmin` em `admin/`) (2026-11-21)
- ✅ Domínio: rascunho sem escrita no GET, salvamento por campo, entregar, confirmar, resumo, correção com motivo e rastro, histórico com "sem passagem" no SQL e cartões do Início (2026-11-21)
- ✅ Telas: Início com os dois cartões, formulário com salvamento automático, resumo com confirmação, correção, histórico com filtros e seletor de setor do admin (2026-11-21)
- ✅ P26 e P27 resolvidas; pendências novas P33–P36 (2026-11-21)
- ✅ Testes: Vitest (node + dom) com PGlite e Testing Library; E2E com 19 cenários (7 de acesso, 6 de cadastros e 6 de passagem). Verificado: `check-types`, `lint`, `test`, `test:e2e` (19 passed) e `build` verdes (2026-11-21)
- ✅ Solicitações na passagem: entraram na Fase 4 (formulário do rascunho e resumo)

## Fase 4 — Solicitações · ✅

- ✅ Pendências antes da feature, cada uma no seu commit: P33 (runner único `runAction`), P40 (higiene da Fase 3: `firstValue`, harness de migração, `runInTransaction` e `ensureHandover` em módulos próprios, teste de concordância "awaiting"), P29 (acessibilidade da Equipe e da paginação) e P37 (setor inativo: resumo só leitura) (2026-11-24)
- ✅ Schema: `request`, `request_item`, `request_status_event` (com `seq` identity), `request_comment`, 12 CHECKs, 11 índices, 11 FKs `restrict` e migração `0004_fase4_solicitacoes` só aditiva (2026-11-24)
- ✅ Lógica pura: status, "parada" (72 h), permissões, filtros da URL, busca com dobra de acento, linha do tempo, reducer do movimento otimista, mensagens e links; schemas Zod e os códigos `STATUS_CONFLICT` e `DESTINATION_INACTIVE` (2026-11-24)
- ✅ Domínio: criar (com origem na passagem), mover, cancelar com motivo, comentar e apagar o próprio comentário; leituras do Quadro, da Lista e da Tabela, escolhas do formulário, abertas agora, abertas na entrega e cartão do Início, tudo agregado no SQL com teste de paridade (2026-11-24)
- ✅ Telas: `/solicitacoes` (Quadro com `useOptimistic`, Lista, Tabela com o primitivo `table`, filtros na URL, "Carregar mais"), detalhe rápido em Sheet (rota interceptada `@detalhe`) e página completa, cancelar com motivo, linha do tempo, comentários, "Nova solicitação" (também pela passagem), seção "Solicitações abertas" no formulário e no resumo, cartão no Início e "Solicitações" na navegação (2026-11-24)
- ✅ P29, P33, P37 e P40 resolvidas; pendências novas P44–P47 e, da revisão final, P48–P52 (2026-11-24)
- ✅ Testes: Vitest (node + dom) com PGlite e Testing Library; E2E com 28 cenários (7 de acesso, 6 de cadastros, 6 de passagem e 9 de solicitações). Verificado: `check-types`, `lint`, `test`, `test:e2e` (28 passed) e `build` verdes (2026-11-24)
- ✅ Dashboard e CSV: entraram na Fase 5

## Fase 5 — Dashboard · ✅

- ✅ Pendências antes da feature, cada uma no seu commit: P48 (`resolveScreenSector` e `paginationParams`, `RequestGroupSection`, `destinationNameSql` e `toOpenSummaries`, `loadSector` com trava, `deactivateSector`, a fonte do histórico exportada, `formatDateAtTimeBR`), P13 (`--chart-5` = `--foreground`), P19 (`error.tsx` e `not-found.tsx` dentro do shell) e P45 (trocar de setor preserva os filtros da URL, validados) (2026-11-25)
- ✅ Filtros novos para todo número ser um link: `/solicitacoes` (`status`, `parada`, `entrega`, `item`) e `/passagens` (situações `entregues` e `esperadas`, `item`, turno e item inativos no formulário) (2026-11-25)
- ✅ Domínio (só leitura, sem migração): `resolveDashboardScope`, Passagens sobre a fonte do histórico, Controles (total, média por turno, variação, um segmento por turno, série diária), Estoque (última contagem e pontos do período) e Solicitações (abertas e paradas agora, entregues no período, tempo até a entrega por destino, quantidade pedida por item), tudo agregado no SQL (2026-11-25)
- ✅ KokonutUI `metric-card` e `spending-ring` adaptados (tokens, pt-BR, sem as pílulas, React Compiler), primitivo `chart` (recharts 3.8.0 + react-is 19.3.0), cores por entidade e guarda de paleta estendido (2026-11-25)
- ✅ Tela `/dashboard` (período, blocos independentes com `catchError`, esqueletos, estados vazios), "Dashboard" na navegação e o link "Ver o dashboard" no Início (2026-11-25)
- ✅ `GET /api/dashboard/export`: CSV com BOM, `;`, CRLF e sem injeção de fórmula, mais o guarda de todo `route.ts` (2026-11-25)
- ✅ Critério de pronto (spec §12): cada número bate com um oráculo independente (JS sobre leitores crus), num mundo com passagens confirmadas, aguardando, não confirmadas, sem passagem e uma correção (2026-11-25)
- ✅ P13, P19, P45 e P48 resolvidas; pendências novas P53–P61; P24 e P34 ganharam `Atualização` (2026-11-25)
- ✅ Testes: Vitest (node + dom) com PGlite e Testing Library; E2E com 35 cenários (7 de acesso, 6 de cadastros, 6 de passagem, 9 de solicitações e 7 do dashboard). Verificado: `check-types`, `lint`, `test`, `test:e2e` (35 passed) e `build` verdes (2026-11-25)
- ⬜ Deploy e piloto: Fase 6 (o código está pronto; falta o go-live)

## Fase 6 — Produção · 🟡

- ✅ Configuração de produção: `vercel.json` (`gru1`, Bun fixado, previews desligados), `engines.node` `22.x`, cabeçalhos de segurança e noindex em três camadas (2026-11-26)
- ✅ `logServerError`: erro inesperado sem mensagem, pilha nem parâmetro de SQL, em `runAction`, `/api/health` e nos limites de erro (2026-11-26)
- ✅ `admin:invite --confirmar-host` e `bun run db:hosts` (a trava de host da migração) (2026-11-26)
- ✅ Better Auth endurecido: IP do rate limit explícito (P22), cookie do convite apagado no cadastro (P16), identificador da redefinição com hash, sessões revogadas ao redefinir (2026-11-26)
- ✅ Redefinição de senha por link gerado pelo administrador (24 h, uso único) e a página `/redefinir-senha`; "Esqueceu a senha?" no `/entrar` (2026-11-26)
- ✅ Sentry só com DSN, `scrubEvent` e `global-error.tsx` (2026-11-26)
- ✅ Alvos de toque de 44 px e o guarda E2E `touch-targets` (P12) (2026-11-26)
- ✅ `/privacidade` (rascunho até a empresa aprovar) e os textos do primeiro acesso (2026-11-26)
- ✅ `scripts/smoke.mjs` (`bun run smoke`) e `.context/runbook-producao.md` (2026-11-26)
- ✅ P16, P22 e P12 resolvidas; pendências novas P62–P76; P1, P6, P7, P8 e P10 ganharam `Atualização` (2026-11-26)
- ✅ Revisão final (três lentes) e a rodada de correções: o erro inesperado do Better Auth sai só pelo `logServerError` (`onAPIError.throw` + embrulho do `route.ts`), o `logServerError` nunca lança, o Sentry sem `BrowserTracing` nem client reports, o smoke com timeout, `--local` só em localhost e robots por linha, o `Voltar` de `/privacidade` (`BackLink`) e três textos da página mais fiéis à configuração, o guarda de 44 px medindo o convite e o `/bem-vindo`; o runbook ganhou o procedimento de conta tomada (P77) e outros acertos; pendências novas P77 a P80 (2026-11-26)
- ✅ Testes: Vitest 4488 testes em 324 arquivos; E2E com 44 cenários (os 35 de antes, 2 de alvos de toque, 3 da redefinição de senha e 4 das páginas públicas). Verificado: `check-types`, `lint`, `test`, `test:e2e` (44 passed), `build` e o smoke local (7 OK, 1 FALHOU esperado, 2 PULADO) verdes (2026-11-27)
- ⬜ Go-live (Parte B): proteção da `main`, Neon e Vercel de produção, migração, primeiro administrador, aprovação da empresa (P64), convites e a semana de piloto

## Visual novo (Início e shell) · ✅

Spec em `docs/superpowers/specs/2026-11-27-visual-inicio-design.md`, plano em `docs/superpowers/plans/2026-11-27-visual-inicio.md`
(Tasks 1 a 18) e a decisão no `architecture.md §10` (2026-11-27). O go-live (Fase 6, Parte B) continua pendente.

- ✅ Tokens e tema: a paleta nova nos dois temas, o "celular" abaixo de 860px, as cores fixas dos cartões coloridos e do setor, e o tema próprio com o escuro padrão e o `ThemeSwitch` (sem `next-themes`, que duplicava o conteúdo da página; P17 resolvida). Guardas novos: `rawColors` (nenhuma cor crua nos `.tsx`) e `themeContrast` (os pares dos dois temas e dos cartões coloridos) (2026-11-27)
- ✅ Satoshi: baixada do Fontshare no `predev` e no `prebuild` (`bun run fonts`), conferida por SHA-256, fora do git por licença, servida por `next/font/local`, com o cache no CI e o trace do CI sem a fonte (2026-11-27)
- ✅ Variantes: `Button` em pílula (`pill`, `icon-pill`, `surface`, `on-pastel` e `on-pastel-secondary`, com contorno sólido de foco sobre o pastel), `Badge` em pílula (`warning`, `info`, `success`, `neutral`) e `Card feature` (2026-11-27)
- ✅ Cor do setor: a coluna `sector.color` com o check `sector_color_valid` e o backfill único (migração `0005_cor_do_setor`), a cor sugerida e a escolha "Cor" na tela Setores (2026-11-27)
- ✅ Seletor de setor deslizante: o `SectorPicker` como `radiogroup` em todas as telas que escolhem setor, com "Todos" (D-V4) e a rolagem só do trilho (2026-11-27)
- ✅ Avatares: DiceBear `notionists` gerado no servidor (`avatarDataUri`), `UserAvatar` e `AvatarStack` (2026-11-27)
- ✅ Shell: a sidebar de 280px com os grupos e o card do usuário, o cabeçalho com o `MenuToggle` e o `ThemeSwitch`, e a gaveta no celular (2026-11-27)
- ✅ Início: a saudação com a data, "Passagem para confirmar", "Convide sua equipe" com o "Agora não", "Passagem do meu turno" na cor do setor com a barra do turno, "Solicitações", os esqueletos e as container queries (2026-11-27)
- ✅ Pack de correção do cartão "Passagem do meu turno": o bloco de status de largura inteira, a linha de entrega com avatares e os ids no `MyShiftState` (spec §6.4.1). O item 5 (`HandoverDetail`) fica para a branch D do roteiro (2026-11-27)
- ✅ Legibilidade: 27 telas em 136 capturas, nos dois temas; 7 correções (borda do `outline`, selo "Sem passagem", destaques do dashboard, escolha marcada, Sheet no celular, esqueletos) (2026-11-27)
- ✅ Pixel perfect contra o protótipo renderizado: todos os pares do Início e do shell em até 0,107% (a gaveta aberta, 0,214%, por anti-aliasing); o cartão do pack em até 0,002% (2026-11-27)
- ✅ Revisões: a final em 3 lentes, a re-revisão em 3 lentes e a revisão do delta em 2 lentes, com duas rodadas de correção (foco dos cartões coloridos provado por E2E, `--destructive` com AA, rolagem do seletor, trace do CI sem a fonte); sem Critical e sem Important aberto (2026-11-27)
- ✅ Documentos: ADR, `ui-rules.md §6`, `library-docs.md` (§3 e §17 a §20), runbook (a Satoshi em todo build e a `0005` antes do deploy), pendências novas P81 a P108, P17 resolvida e P67 e P70 com `Atualização` (2026-11-27)
- ✅ Migração `0005` no banco de dev, com o host conferido pelo `db:hosts` antes do `db:migrate` (2026-11-27)
- ✅ Testes: Vitest 5248 testes em 352 arquivos; E2E com 49 cenários (os 44 de antes, 4 do Início novo e 1 de toque). Verificado: `check-types`, `lint`, `test`, `build` e `test:e2e` (49 passed) verdes (2026-11-27)
- ✅ PR #8 (`feat/visual-inicio`) mergeado pelo dono (2026-11-27)
- ⬜ Os próximos handoffs, na fila do roteiro (`.git/sdd/roadmap/roteiro.md`, fora do git): C Passagens, D Passagem de turno, E Solicitações, F detalhe da solicitação, G Dashboard (o B, o processo, é a seção abaixo)

## Processo visual (PR B) · ✅

Spec em `docs/superpowers/specs/2026-11-27-processo-visual-design.md`, plano em
`docs/superpowers/plans/2026-11-27-processo-visual.md` e a decisão no `architecture.md §10` (2026-11-27, "Processo
visual (PR B)").

- ✅ 404 do `next dev` corrigido: o espelho exato do slot `@detalhe` (uma página nula do slot por página de `(app)`, nenhum catch-all), com o guarda que roda o validador do Next (`src/app/routeStructure.test.ts`); o laço de prefetch que o catch-all do slot causava no build de produção (também o da `main`, entre duas `/passagens/<id>`) saiu junto, com o guarda `e2e/prefetch.spec.ts`; P81 resolvida e P44 com `Atualização` (2026-11-27; o espelho exato e a segunda `Atualização` da P81, 2026-11-28)
- ✅ Guarda de hidratação: `e2e/hydration.spec.ts`, com o verificador puro `test/hydrationCheck.ts` (2026-11-27)
- ✅ `bg-muted` → `bg-accent` nos estados e rodapés dentro de cartão, com o guarda `src/app/mutedBackground.test.ts` e a exceção do `RequestColumn`; P83 resolvida; os casos de `accent` sobre `accent` que sobraram são a P109 (2026-11-27)
- ✅ Ferramentas visuais permanentes em `scripts/visual/` (banco 54332, app 3202 só no `localhost`, pessoas e textos inventados, cópias do protótipo, captura, diferença, pares, medida, sonda, interação com falha de rede, auditoria, recortes e registro), com `pixelmatch` 7.2.0 e `pngjs` 7.0.0 exatas e os testes puros em `test/visual/` (2026-11-27)
- ✅ `check-names` no `pre-commit` local e no portão (`--range=main...HEAD`), sem imprimir o termo; numa branch sem `scripts/visual/` o hook avisa e deixa passar (2026-11-27)
- ✅ Skill `handoff-visual` com os oito modelos (2026-11-27)
- ✅ Motion (`motion` 14.14.0 exata): a fundação (`MotionProvider` no `RootLayout`, tokens em `src/lib/motion.ts`, guarda `src/app/motionUsage.test.ts`, capturas sempre com movimento reduzido e espera do `style`) e os componentes que já se mexiam (`Button`, `ThemeSwitch`, `SectorPicker`, `Sheet` e gaveta, cor do `MyShiftCard`, `Tooltip`), com os dois ramos provados por teste e `e2e/motion.spec.ts`; P87 com `Atualização` (2026-11-27)
- ✅ Prova: os 19 pares do Início pelas ferramentas permanentes (o maior, menu-390 com 0,210%, dentro da faixa da spec §15.2), a falha de rede injetada (que achou o "Agora não" caindo no `error.tsx`, corrigido no `DismissInviteCardForm`; P89 com `Atualização`), os hovers do `outline` e do `ghost` dentro de cartão com o fundo diferente do pai e o texto plantado recusado pelo hook (`.git/sdd/processo/pixel.md`, fora do git) (2026-11-27)
- ✅ Revisão final em 3 lentes, com uma rodada de correções (o laço de prefetch e o texto do hook na spec e no plano) e, no fecho, o guarda de hidratação e os textos; sem Critical. O que não foi corrigido (os dois Important da lente de interface, de `accent` sobre `accent`, e os Minor) virou as pendências P109 a P118; P62 com `Atualização`, e P107 com a frase corrigida (2026-11-28)
- ✅ Testes: Vitest 5795 testes em 383 arquivos (em seis partes; a soma bate com o `git ls-files` dos testes); E2E com 57 cenários (os 49 de antes, 3 de hidratação, 3 do Motion e 2 do laço de prefetch, o segundo no `SectorSwitcher`). Verificado: `check-types`, `lint`, `test`, `test:e2e` (57 passed) e `build` verdes (2026-11-28)
- ⬜ PR da `chore/processo-visual` e o merge pelo dono

## Visual Passagens (branch C) · ✅

Spec aprovada em `docs/superpowers/specs/2026-11-28-visual-passagens-design.md`, plano em
`docs/superpowers/plans/2026-11-28-visual-passagens.md`.

> **Estado real (auditoria de 2026-11-30):** o PR #10 foi mergeado na `main` sem a C4 (pixel), a C5 (legibilidade), a
> revisão final, os documentos e o portão listados abaixo como pendentes. A tela ficou **perto do handoff**, com
> divergências e a cobertura de testes reduzida (de 43 para 13 casos nos dois arquivos principais). As regressões
> foram corrigidas no hotfix de 2026-11-30; o resto ficou na P120, resolvida no fechamento de 2026-12-01 (abaixo).

- ✅ 12 tarefas de implementação commitadas: dados e paginação de 20, utilitários puros, tokens de menu e sombras, `ui/select`, `Pagination` numerada, extração do `Segmented`, linha rica e grupos por dia, seletor `fit`, filtros desktop, folha de filtros, config/seed visual e composição da página
- ✅ P34 e P36 com `Atualização` datada (o horário exibido é o atual; o "salvo por" do rascunho ficou visível); P61 item 3 com `Atualização` (no PR #10 ficou visível sem correção; o hotfix de 2026-11-30 saneou o `?turno=` e o fechamento o testou)
- ✅ E2E com build: 57 cenários verdes; `check-types` e `lint` limpos; build de produção verde depois da correção do avatar do vazio (que era importado de módulo `server-only` num componente client)
- ✅ C4 (pixel), C5 (legibilidade), revisão final, rodada de correções, documentos e portão: feitos no fechamento (abaixo)

### Fechamento (passo 3, branch `feat/visual-passagens-fechamento`, 2026-12-01) · ✅

Spec `docs/superpowers/specs/2026-12-01-visual-passagens-fechamento-design.md`, plano `docs/superpowers/plans/2026-12-01-visual-passagens-fechamento.md`; P120 resolvida.

- ✅ Peças compartilhadas em `refactor`/`feat` próprios: `filters/` (`FilterSheet`, `ChipGroup`, `CheckList`, `FiltersButton`, `DateRangeField`), `EmptyCard`, `SectorChip`, `DashedTile`, `OPERATION_PAGE_SIZE`, `pageWindow`, `useDebouncedCommit`; o `useRangeDraft` foi absorvido pelo `DateRangeField`
- ✅ Escopo otimista dos filtros (`HistoryScope` sobre o `TransitionScope`: a escolha aparece na hora e a lista fica a .6), thumb `fit` pelo Motion, paginação numerada com a ilha `PaginationControls`, popup do `Select` pelo `popupMotion`
- ✅ Avatares das linhas pela rota `/api/avatar/v1/<semente>` (PF-D2); ordem alfabética dos setores (PF-D1); P125 (erro #418 abaixo de 860px) corrigida com `useSyncExternalStore`
- ✅ Pixel: desktop 0,02 a 0,05% e celular simulado 0 a 0,04%; resíduos declarados (PF-E8, PF-E9, item-longo); legibilidade sem defeito novo
- ✅ Revisão final em três lentes: nenhum Critical nem Important sobreviveu; as correções entraram nesta rodada e as pontas soltas viraram a P127
- ✅ Portão: `check-types` e `lint` limpos; Vitest 6569 testes em 420 arquivos (em seis partes; a soma bate com o `git ls-files` dos testes), com o caso instável do chevron do `Select` corrigido; E2E 96 passed com o build de produção; `build` verde; `visual:names --range=main...HEAD` limpo; nenhum arquivo do handoff no git (2026-12-01)
- ✅ PR #17 mergeado pelo dono (2026-12-01); o passo 4 começou pela D

## Visual D, E, F e G (PRs #11 a #14) · ⬜

Feitos por outra ferramenta e mergeados com o título "Visual novo", sem spec, plano, pixel, revisão final nem portão
(auditoria de 2026-11-30, fora do git em `.git/sdd/auditoria/`).

- ✅ D Passagem de turno, refeita (seção abaixo; PR #11 original, spec `docs/superpowers/specs/2026-11-29-visual-passagem-de-turno-design.md`): o
  Preenchendo pela metade; o Resumo, o Corrigir e o Corrigir com motivo do handoff não foram feitos. As regressões
  foram corrigidas no hotfix de 2026-11-30; o resto é a P121, que a D refeita fecha (branch
  `feat/visual-passagem-de-turno-refeita`, spec de 2026-12-01)
- ✅ E Solicitações, refeita (seção abaixo; PR #12 original, que só trocou o `h1` pelo `PageHero`): branch
  `feat/visual-solicitacoes-refeita`, spec de 2026-12-01; falta o portão e o merge pelo dono (P122 segue aberta por F e G)
- ✅ F Solicitação completa, preview e Dialog global, refeita (seção abaixo; PR #13 original, só seed e medição): branch
  `feat/visual-solicitacao-detalhe-refeita`; falta o portão e o merge pelo dono (P122 segue aberta pela G)
- ⬜ G Dashboard (PR #14): não redesenhado; entraram só o seed, a configuração e o `VISUAL_NOW` no `src/` (P122, P123)
- ✅ Dashboard — restyle do MVP, 2026-12-02 (branch `feat/visual-dashboard-refeita`, handoff #6; só o visual de `/dashboard`, sem
  mudar dado nem regra): `SectionTitle`, `PageHero` com exportar e período em segmentado, `StatLink` com `tone` e `size`,
  `BarList` e os cartões `panel` de Passagens, Controles e Estoque. Sem pares de pixel (trilha de restyle do MVP; o que
  conferir depois está na P138) e os gráficos atuais ficam (Recharts, `SpendingRing`, `MetricCard`; as cores de turno do
  handoff reprovam o guarda da paleta, P137). Verificado com `check-types`, `lint`, Vitest e a auditoria de legibilidade

### Passagem de turno refeita (passo 4, branch `feat/visual-passagem-de-turno-refeita`, 2026-12-01) · ✅

Spec `docs/superpowers/specs/2026-12-01-visual-passagem-de-turno-refeita-design.md`, plano
`docs/superpowers/plans/2026-12-01-visual-passagem-de-turno-refeita.md`; fecha a P121.

- ✅ Peças compartilhadas: tokens `--danger*`, `--on-pastel-warning*`, `--shadow-bar` e `--shadow-toast`; `Badge` `sm`/`xl`/`on-pastel`; `Button` `danger-soft`; `Input` e `Textarea` `surface`; `UserAvatar` 64; `EmptyCard` por tom; `RailLayout`, `ToastOffsetMarker`, `TimelineStep`; toast em pílula e `showUndoToast`; partes do `ui/select` exportadas
- ✅ Preenchendo: cartão do setor com turno e data lado a lado, observação em três estados com rascunho local e "Desfazer", contador com área de 44px, seções com "N de M com valor", rail e barra fixa por container query, vazios em `EmptyCard`
- ✅ Resumo: cartão do setor com horário e status (inclui "Não confirmada"), seções em cartão, acordeão "Demais itens", rail "Entrega" com avatares e correções em linha do tempo
- ✅ Corrigir e Corrigir com motivo: hero de contexto, selos "Era X" e lista de alterações, erro do motivo, saída protegida (a navegação pelo shell sem confirmação é a P128)
- ✅ Dados, seed e configuração visual: dados do resumo (sem migração), artes dos vazios, o mundo visual e as cópias do protótipo
- ✅ E2E: passagem padrão (PT-D15) com 11 ações na `main` e na branch, toque, hidratação e provas de estilo
- ✅ Pixel: o maior par em 0,727% (`motivo-erro-claro-1440`); 1440 e 1280 entre 0,000% e 0,07% fora dos estados de erro; 390 (com a simulação dos alvos de 44px) entre 0,07% e 0,41%; regressões de Passagens e Início limpas
- ✅ Legibilidade: nenhum defeito novo (P109, link esticado, área de toque por pseudo-elemento, campos pelo contêiner)
- ✅ Revisão final em três lentes e rodada de correções (o "Desfazer" fecha ao sair, foco por contorno no acordeão e no contador, E2E da saída pelo shell, saída com campo apagado não exclui, guardas de toque e da passagem padrão); o resto virou a P128, a P129 e a P130
- ✅ Documentos: pendências, registro de componentes, tokens, regras (2.7), library-docs, architecture (PD-D1, PD-E1 a PD-E19) e a spec
- ✅ Portão: `check-types` e `lint` limpos; Vitest 7238 testes em 448 arquivos (em seis partes; a soma bate com o `git ls-files` dos testes); E2E 115 passed com o build de produção; `build` verde; `visual:names --range=main...HEAD` limpo; nenhum arquivo do handoff no git (2026-12-01)
- ✅ PR #18 mergeado pelo dono (2026-12-01); a E começou

### Solicitações refeita (passo 4, branch `feat/visual-solicitacoes-refeita`, 2026-12-01 a 2026-12-02) · ✅

Spec `docs/superpowers/specs/2026-12-01-visual-solicitacoes-refeita-design.md`, plano
`docs/superpowers/plans/2026-12-01-visual-solicitacoes-refeita.md` (20 tarefas); fecha a P46, a P50, a P56 e os itens 1 e 2
da P61, e a parte da E na P122.

- ✅ Refactors e fundação: `StatusCircle`, `RequestGroupSection variant` e `DateRangeField maxDays` extraídos sem mudar o desenho; tokens `--column` e `--shadow-card` (com a ponte `--card-shadow`), `UserAvatar` 26, `Segmented` em modo link com ícone, `ChipGroup size`, `SwitchRow`, `FilterSheet width="wide"` e `FiltersButton variant="pill"`
- ✅ Dados e funções puras: `createdById`, `sectorColor`, Tabela com 20 por página, destino por existência (P56) e `sectorName` do item; `filterOptions`, `activeFilters`, `applyMove` no fim da coluna truncada (SD-D1, P46) e `cancelledSummary`
- ✅ Escopo e busca: `RequestsScope` otimista (filtro na hora por `router.replace`, lista a .6), `RequestSearch` com pausa de 300 ms e `ActiveFilterChips`
- ✅ Cabeçalho e sheet: `PageHero` com "Nova solicitação" (`trigger="hero"`), seletor de setor `fit`, seletor de visão por links com as notas, `RequestFiltersSheet` e `RequestFiltersBar` (sai o `RequestFiltersForm`)
- ✅ Quadro com arrasto e "Desfazer": trilho de CSS com snap, coluna `--column`, cartão novo, `useBoardDrag` (só atalho; o drop confere o id) e o toast com "Desfazer"
- ✅ Lista (grupos em cartão com `RequestListGroup`, avatar 44, "Mover para…" de 42) e Tabela (grade de `div` com papéis de tabela, 20 por página, numerada)
- ✅ Vazios e esqueleto no layout novo (`EmptyCard`, `vazio-lilac`)
- ✅ Seed e configuração visual (as 76 solicitações do protótipo no mundo do seed, o Box 7 inativo, a reativação dos destinos) e as cópias do protótipo
- ✅ E2E: 134 casos verdes depois das 20 tarefas, com o toque a 390, a hidratação, o foco e o contorno do arrasto por estilo computado e a página sem rolagem horizontal em quatro larguras
- ✅ Pixel: os pares onde ordem e cores de status não entram ficaram entre 0,004% e 0,43%; os demais entre 0,6% e 17,8%, quase tudo a ordem das colunas (SD-D2) e as cores de status (T10); Passagens e Início sem piora (o maior aumento, de 0,023% para 0,040%)
- ✅ Legibilidade: 86 capturas (1440, 820 e 390, nos dois temas) com um defeito real, a página rolando na horizontal no Quadro (`sr-only` absoluto sem `relative` no trilho), corrigido em `65d433c`; o resto são falsos positivos explicados
- ✅ Revisão final em três lentes e correções: o drop confere o id do `dataTransfer`, o "Desfazer" fecha ao desmontar, `motion-reduce` nas transições do cartão e da coluna, e o E2E da sombra; o resto virou a P131
- ✅ Documentos: pendências, registro de componentes, tokens, regras (arrastar é só atalho, filtro na hora, contêiner `relative`), library-docs, architecture (SD-D1, SD-D2, SE-E1 a SE-E23) e a spec
- ✅ Portão: `check-types` e `lint` limpos; Vitest 7792 testes em 469 arquivos (em seis partes; a soma bate com o `git ls-files` dos testes); E2E 134 passed com o build de produção; `build` verde; `visual:names --range=main...HEAD` limpo; nenhum arquivo do handoff no git (2026-12-02)
- ✅ Merge pelo dono no PR #19 (2026-12-02); a F começou

### Solicitação completa, preview e Dialog global refeitos (passo 4, branch `feat/visual-solicitacao-detalhe-refeita`, 2026-12-02) · ✅

Spec `docs/superpowers/specs/2026-12-02-visual-solicitacao-detalhe-refeita-design.md`, plano de mesma data (20 tarefas); fecha a P47 e a P54 e a parte da F na P122; sem migração.

- ✅ Fundação: tokens `--shadow-dialog` e `--shadow-preview`, `Card panel`, `Badge 2xl`, `Button` `danger-solid`, `accent`, `pill-sm` e `pill-dialog`, `UserAvatar` 30, `TimelineStep spacing`, `MoveStatusButton size="page" | "sheet"`, `ConfirmDialog confirmVariant`; refactors sem mudar desenho (`CancelReasonForm` fora do `CancelRequestDialog`, `avatarTilt` para `src/lib/avatarTilt.ts`)
- ✅ Dialog global: uma casca só (raio 32, véu `bg-scrim` sem blur, `dialogMotion`, preso embaixo no celular, X com tooltip) e os consumidores ajustados (admin, correção da passagem, `NewRequestDialog` só com a casca, SF-D1; o desenho do conteúdo chegou depois e entrou em 2026-12-23)
- ✅ Página `/solicitacoes/[id]`: `RequestPageHeader`, grade de duas colunas com lateral sticky e a ordem do celular (`RequestDetailBody`), Dados, Itens, Mudar status (volta ao topo ao mover), linha do tempo e comentários (compositor com contador), esqueleto por `layout`
- ✅ Preview: painel solto no desktop e bottom sheet no celular, barra fixa com os selos por portal (`RequestSheetStatus`), cancelamento inline (`CancelReasonForm layout="inline"`), rascunho que sobrevive ao primeiro Esc (SF-E24), `error.tsx` do slot (P54)
- ✅ E2E da F (150 casos verdes na rodada completa) com cinco defeitos achados e corrigidos: `useParams` fora de `Suspense` (build de produção), `shrink-0` na lateral, corte do `h1` em 899, `shadow-preview` e o `ScrollToHash`
- ✅ Legibilidade: 126 capturas sem rolagem, contraste de texto nem alvo nas telas da F; um candidato (o motivo inline no escuro) corrigido com o tom `on-danger` (`d99040b`, 3,5:1)
- ✅ Revisão por tarefa (limpa) e as correções finais F1 a F8 (foco volta ao comentário, rótulo do Apagar com o "às", comentários e testes sem efeito); a revisão final em três lentes não rodou (orçamento de tokens da semana)
- ⬜ Pixel: pulado por decisão do dono depois do diagnóstico de ritmo (SF-D4): cinco commits de pixel entraram, sem `pixel.md` consolidado e sem a área do preview nem a rodada final dos pares (P135)
- ✅ Documentos: registro de componentes, tokens, regras (Dialog global, pele por `layout`, `on-danger`), library-docs (Dialog, `useParams` em `Suspense`), architecture (SF-D1 a SF-D4, SF-E1 a SF-E25), pendências (P47 e P54 resolvidas; P44 e P122 com `Atualização`; P133 a P136) e a spec (§6.2 e §9: o vazio sem a contagem)
- ⬜ Portão a rodar: `check-types`, `lint`, `test`, `test:e2e` com o build de produção, `build` e `visual:names --range=main...HEAD`; depois o PR e o merge pelo dono

## Hotfix das regressões das telas (2026-11-30) · ✅

Plano em `docs/superpowers/plans/2026-11-30-hotfix-regressoes-telas.md`; os ids (PT-01, PA-03, R-04…) são da auditoria.

- ✅ Tokens que não existiam: `bg-surface2` → `bg-accent` e `var(--line)` → `var(--border)` no `--shadow-menu`
  (voltam a pílula do contador, o fundo das caixas de texto, o realce do menu de turno e a sombra dos menus); o
  marcador da linha do tempo com `border-muted-foreground/60`. Guarda novo `src/app/themeTokens.test.ts`: o compilador
  do Tailwind recusa utilitário de cor que não gera CSS, e todo `var(--x)` do `globals.css` precisa de definição
  (PT-01, PA-02, TR-06) (2026-11-30)
- ✅ Campos: 16px em todos os breakpoints nas observações, no motivo e nas datas do Intervalo, e o contador com 16px no
  celular e 20px no desktop; a ajuda do cartão amarelo em `on-highlight-muted`; foco visível nos campos escuros
  (`outline-offset-2`) e nas datas; o ícone do calendário claro sobre o campo escuro (`scheme-dark`) (PT-03, PT-04,
  PT-06, PA-09) (2026-11-30)
- ✅ Passagem de turno: o seletor de turno trava enquanto salva; X e Esc descartam a edição da observação e o ✓ volta
  a funcionar; o "Cancelar" de "Corrigir com motivo" pede confirmação quando há alteração ou motivo (PT-05, PT-02,
  PT-D1) (2026-11-30)
- ✅ Passagens e Solicitações: o Período centralizado; as datas do Intervalo seguem a URL sem tirar o foco
  (`useRangeDraft`); o `?turno=` de outro setor é ignorado (fecha o item 3 da P61); os filtros de Solicitações sempre
  visíveis (PA-01, PA-03, PA-23, R-04) (2026-11-30)
- ✅ Provas por estilo calculado em `e2e/regressoes.spec.ts` (sombra e realce do menu, pílula, 16px a 390 e 1440, foco,
  `color-scheme`, centralização do Período) (2026-11-30)
- ✅ Revisões: as 4 tarefas limpas na primeira rodada; a final em 3 lentes com verificação adversarial (1 Important e 8
  Minor confirmados, 3 refutados), todos corrigidos numa rodada com a revisão das correções aprovada. O Important: o
  `dark:bg-input/30` do `Input`/`Textarea` base vencia os tokens novos no tema escuro (cartão amarelo, observações e
  motivo), agora com `dark:` próprio e provado no E2E nos dois temas. Fica de fora: devolver o foco ao gatilho do turno
  quando ele reabilita (a D redesenha o cabeçalho, P121) (2026-11-30)
- ✅ Testes: Vitest 6077 testes em 394 arquivos; E2E com 75 cenários (os 57 de antes e 18 de `e2e/regressoes.spec.ts`), com o build de produção. Verificado: `check-types`, `lint`, `test`, `test:e2e` (75 passed) e `visual:names --range=main...HEAD` limpos (2026-11-30)
- ✅ PR #15 (`fix/regressoes-telas`) mergeado pelo dono (2026-12-01)

## Ambiente de medição e lista de nomes (passo 2, 2026-12-01) · ✅

Plano em `docs/superpowers/plans/2026-12-01-ambiente-medicao.md`; os ids (PA-11, R-06, T06…) são da auditoria.

- ✅ Relógio visual fora do `src/`: o `VISUAL_NOW` saiu de `HandoverHistory` e `DashboardScreen`; uma pré-carga do Node
  (`scripts/visual/clock.cjs`, só com `VISUAL_CLOCK_INSTALL=1`) desloca o `Date` do app visual, que sobe com
  `bun run visual:app` na 3202; o mesmo deslocamento vale nas páginas das ferramentas, no seed e nas cópias do
  protótipo; o tempo corre a partir do instante visual, e as ferramentas recusam quando o dia visual vira (PA-11, R-13,
  R-08) (2026-12-01)
- ✅ Seeds: os estados "separação" e "parada" da Solicitação completa destrocados, o "vazio" do Dashboard sem depender
  da ordem, o rascunho da Passagem de turno com a ocorrência e a observação, textos do vocabulário e `findFirst` com
  ordem, com testes de comportamento (R-06, R-07, PT-19, R-16, R-18) (2026-12-01)
- ✅ Passagens: o estado "páginas" igual nos dois lados; o validador recusa passo de um lado só sem `equivalence`. Guarda
  de 44px com a folha de filtros aberta e `/passagens` como admin: o fechar da folha e as opções do Período ganharam
  44px de área, com o desenho mantido (P4, T06) (2026-12-01)
- ✅ Lista de nomes de volta à regra do §22 (sem `!`, duplicados, cores nem termos genéricos; com os nomes e textos dos
  seis protótipos, lidos também nas 135 capturas e nos README); `cancelReason` trocado; hook `commit-msg` junto do
  `pre-commit`; as cópias de Passagens abrem sem erro (TR-03, R-09, TR-01) (2026-12-01)
- ✅ Revisões: as 4 tarefas limpas na primeira rodada; a final em 3 lentes com verificação adversarial mais uma passada
  de privacidade (1 Important e 18 Minor confirmados, 1 refutado), corrigidos numa rodada (2026-12-01)
- ✅ Testes: Vitest 6142 testes em 397 arquivos; E2E com 77 cenários (os 75 de antes e 2 de toque com a folha aberta),
  com o build de produção. Verificado: `check-types`, `lint`, `test`, `test:e2e` (77 passed) e
  `visual:names --range=main...HEAD` limpos (2026-12-01)
- ✅ PR #16 (`chore/ambiente-medicao`) mergeado pelo dono (2026-12-01)

## Configurar perfil e avatar por partes (PR A, 2026-12-03) · 🟡

Decisões PA-D1 a PA-D7 em `architecture.md §10`; API e versões em `library-docs.md §19`; componentes em `ui-registry.md` (`ProfileSetup`, `AvatarEditor`, `ProfilePreview`, `avatarParts`, `avatarRender`, `FocusLayout`).

- ✅ Banco e backend (commit `6abee9b`): `avatar_face`, `avatar_bg` e `profile_completed_at` em `user`, o índice único `user_avatar_combo_unique` (rosto + fundo) com três `CHECK`, a migração `0006` com o backfill de quem já existe (rosto e fundo únicos, perfil concluído), `saveProfile` (pré-checagem `AVATAR_TAKEN`, corrida `AVATAR_RACE`), `listTakenCombos`, `Authz.profileCompleted` e `Authz.avatarVersion` (2026-12-03)
- ✅ Avatar por partes: `src/lib/avatarParts.ts` (o catálogo e as regras), `src/lib/avatarRender.ts` (o desenho, no servidor e, por `import()` dinâmico, no editor) e a rota `/api/avatar/v2/<id>` (combinação, iniciais ou arte fixa, com `ETag`); o `avatarDataUri` e o `v1` saíram, e toda tela usa `avatarUrl(id, versão?)` (fecha a P92 e a P126) (2026-12-03)
- ✅ Tela de primeiro acesso: o grupo `(foco)` (sem o shell) e `/perfil/configurar` (prévia ao lado, "Seus dados" e o editor de avatar, rodapé fixo "Entrar no Closery"); `requireUser` leva quem tem o perfil por completar até lá, com a lista fechada de quem aceita `allowIncompleteProfile` (`appPagesAuth.test.ts`); o cartão "Editar perfil" da Conta, que era o mesmo formulário (`mode="edit"`), saiu: o avatar passou a se editar num diálogo (2026-12-03, ver o Onboarding abaixo)
- ✅ Privacidade: a linha nova de "O que guardamos" (o avatar montado, guardado junto do nome) e a data de atualização (2026-12-03)
- ✅ Processo visual: o mundo visual com perfil concluído e combinação única para todos (`seed/profiles.ts`, `restoreVisualProfiles` no `resetVariable`, `visual:people` encadeado a `visual:seed profiles`, `avatars.json` da mesma combinação) e cinco estados novos na pasta "Configurar perfil" do painel de Tweaks (`perfil:sem-avatar`, `criando`, `admin`, `equipe-com-avatares`, `completo`) (2026-12-03)
- ✅ Documentos: `architecture.md` (§9 e §10), `library-docs.md` (§1, §8, §19 e §22), `ui-registry.md`, `pendencias.md` (P153 a P158, P160 e P161 abertas; P159, P92 e P126 resolvidas; P140, P143, P144 e P154 atualizadas) e um aviso datado nos planos e specs que citavam o `avatarDataUri` e o `v1` (2026-12-03)
- ⬜ Portão a rodar: `check-types`, `lint`, `test`, `test:e2e` com o build de produção, `build` e `visual:names --range=main...HEAD`; depois o PR e o merge pelo dono

## Onboarding do primeiro administrador (PR B, 2026-12-03) · 🟡

Decisões PB-D1 a PB-D8 em `architecture.md §10`; o portão, a rota e as ações em `library-docs.md §1`, `§8` e `§12`; os estados do painel em `§22`; componentes em `ui-registry.md` (os de `src/components/onboarding/`).

- ✅ Banco e backend (commit `bad1d79`): `operation_settings` (linha única, `setup_completed_at`), a migração `0007` (marca concluída a configuração dos bancos que já têm setor), `requireUser` e `requireAdmin` com `allowIncompleteSetup` (o administrador sem a configuração concluída vai a `/configuracao`, antes do perfil; o operador nunca), as 17 Server Actions próprias do onboarding (`src/features/onboarding/actions.ts`, que delegam ao domínio de `src/features/admin/*`), excluir de verdade só antes da conclusão, copiar turnos e itens de outro setor, `completeSetup` idempotente com a validação completa no servidor, a etapa inicial derivada dos dados, e `isForeignKeyViolation` com o SQLSTATE 23001 além do 23503 (2026-12-03)
- ✅ Processo visual: o mundo visual nasce com a configuração concluída (`seedBase` e `resetVariable`, `SETUP_COMPLETED_AT`), `restoreBaseSectors` (o `seedState` recria os setores que o `vazio` apagou, antes de procurá-los) e quatro estados novos na pasta "Onboarding" do painel de Tweaks (`onboarding:vazio`, `exemplo`, `pendencia`, `concluido`, todos em `/configuracao`); o `vazio` apaga setores de verdade (os operadores viram administradores desativados) e perde os três convites de operador do mundo; `test/visual/onboardingStates.test.ts` (41 testes) e o registro conferido por `tweaksRegistry.test.ts` (2026-12-03)
- ✅ Documentos: `architecture.md` (§6, §9 e §10), `library-docs.md` (§1, §8 e §22), `ui-registry.md` (a seção "Configuração da operação": 16 entradas, do `OnboardingStepper` ao `SetupLayout`), `runbook-producao.md` (a contagem de migrações e a ordem da `0006` e da `0007` no B4, o primeiro administrador no B9 e o Onboarding no B10, o ensaio no B11, os convites no B14, o administrador preso em `/configuracao`), `pendencias.md` (P162 a P169 abertas; P143 e P150 atualizadas) (2026-12-03)
- ✅ Tela `/configuracao`: o grupo `(configuracao)` (o layout leva o `VisualTweaksGate` em `<Suspense>`; a página usa `requireAdmin` com as duas opções e `resolveStep`), o `OnboardingScreen`, o `OnboardingStepper` e as seis etapas, os modais, o `SetupUserCard` e o esqueleto, todos em `src/components/onboarding/` e catalogados em `ui-registry.md`; `useShareLink.copy` passou a devolver se copiou (2026-12-03)
- ✅ Correções da revisão única do PR (2026-12-03): o prazo do link do convite sai de `INVITE_TTL_MS` (7 dias, não 48 horas); a Revisão deixou de prometer um "salvar" que não existe ("Confirmar e continuar", "Falta pouco para continuar", sem o toast "Configuração salva."; P168); o "Sair" também está na folha de etapas do celular; o "Concluir" avisa dos convites sem link copiado; o foco vai ao campo "Nome" (ou ao título) depois de excluir, cancelar um convite ou copiar de outro setor; o "Continuar" na fila não avança por cima de uma ação que falhou (`failures` no `useSetupRunner`); o stepper lê a etapa já visitada como "Já visitada"; o teste da página `/configuracao`; P168 e P169 abertas
- ✅ Correção `fix/onboarding-selects` (2026-12-03, a partir da `main` com o PR #33 mergeado), três defeitos que o dono achou na Configuração: (1) o "Tipo" (Controle | Estoque) não reproduziu como ícone cortado em Chromium nem no Edge (DPR 1 a 3, 390 a 1920px, os dois temas, formulário e modal, `ItemForm` do admin incluído: as caixas dos ícones ficam dentro das opções e o rótulo não é truncado); o aperto medido está na grade de quatro colunas, onde o segmentado cai nos 200px e cada opção fica com 96px (6 a 9px de folga de cada lado, o ícone encostado na ponta arredondada do thumb), e a largura mínima passou a 240px (opções de 116px); (2) a "Unidade" e (3) o "Setor" do "Novo convite" saem do `<select>` nativo e usam o `Select` do app (o dos filtros de Passagens) pelo `SelectField picker="popup"`: as oito unidades e o "Outro…" com a "Outra unidade" do modal de editar não mudam; o `Select` ganhou props opcionais (`id`, `disabled`, `ariaInvalid`, `ariaDescribedBy`, `popupWidth="anchor"`, `itemClassName`) sem mudar o que os filtros desenham. Os selects do admin (Equipe, Itens, Solicitações) seguem nativos: P170. Testes de comportamento novos no `Select`, no `SelectField`, no `RoleSectorFields` e nas telas do onboarding (helper `test/pickOption.ts`)
- ✅ Conta: o avatar se edita num diálogo (`fix/onboarding-selects`, 2026-12-03, pelo handoff da Conta): o "Seu perfil" ganha o avatar-botão com o selo de lápis e o "Editar avatar" ("Criar avatar" sem avatar), que abrem o `AvatarEditorDialog` (o `Dialog` `size="lg"` com a prévia, o `AvatarPicker` e "Salvar avatar"); `saveAvatarAction` e o domínio `saveAvatar` (só o avatar, com a unicidade compartilhada em `avatarClaim.ts`); o aviso `NoAvatarNotice`; o cartão "Editar perfil" e o `ProfileSetup` `mode="edit"` saem e a nota do Configurar perfil passa a prometer só o avatar. Visto contra os prints do handoff (desktop e 390 px, claro e escuro); E2E de perfil, alvos de toque e hidratação verdes. P171 e P172 abertas; P154, P144 e P160 com `Atualização`
- ⬜ Testes de componente das etapas e o E2E do fluxo (primeiro administrador, as seis etapas, Concluir, Configurar perfil; operador 404; administrador concluído em `/admin`; pendência trava; Concluir recusado no servidor)
- ⬜ Portão a rodar: `check-types`, `lint`, `test`, `test:e2e` com o build de produção, `build` e `visual:names --range=main...HEAD`; depois o PR e o merge pelo dono

## Modo demo (instalação pública para portfólio, 2026-12-04) · 🟡

Decisão e trade-offs em `architecture.md §10` ("Modo demo"); a rota em `§9`; as variáveis e a ordem em `runbook-producao.md` (seção "Demo"); a exceção à T7 e o cadastro aberto em `library-docs.md §8`; os componentes em `ui-registry.md` (a seção do modo demo).

- ✅ Constantes e a flag (`CLOSERY_DEMO=1`, `isDemoMode()` lida em runtime) e o contrato do reset (commit `c4472ba`).
- ✅ Mundo inventado, restauração e `demo:seed` (commit `2000e4c`): 3 setores, 7 turnos, 15 itens, 5 destinos, 9 usuários, 40 passagens (35 confirmadas, 6 corrigidas), 15 solicitações com 22 comentários, datas relativas ao relógio real; `restoreDemoWorld` numa transação; o script recusa sem a flag, sem `CLOSERY_DEMO`, sem a senha do visitante e com o host de dev.
- ✅ Servidor (commit `a2676cb`): cadastro aberto como administrador (o `user.create.before`), `signInAsVisitorAction` com rate limit próprio, tour por cookie de sessão (`requireUser`, `getTourState`, `completeTourAction`, `skipTourAction`), contas protegidas, `GET /api/demo/reset` (404 sem a flag antes de qualquer auth) e o cron no `vercel.json`.
- ✅ Revisão de segurança do commit (`06d4bee`): a sessão do visitante não guarda IP nem navegador, e o link de nova senha fica desligado para qualquer conta na demo; o resto virou P174 e P175.
- ✅ Interface (commit `838d9a3`): `/entrar` com "Entrar como visitante" e "Criar conta", o modo tour do `OnboardingScreen` (Desativar/Reativar, Convites explicado, "Concluir" e "Pular para o Início"), o aviso de `/privacidade`, o E2E com o segundo servidor (3201) e o projeto `demo`.
- ✅ Correção do E2E: o `router.refresh()` do "Concluir" re-renderizava `/configuracao` já com o cookie e a página redirecionava ao painel, que vencia a navegação para o Início; na demo ela agora redireciona ao Início. O `demo-restore` apaga as contas dos specs normais depois do restore (o teto de 300 contas).
- ⬜ Portão a rodar no CI: `check-types`, `lint`, `test`, `test:e2e`; depois o merge pelo dono e o projeto da demo (Vercel e Neon).

## Histórico

- **2026-11-20** — Projeto criado; contexto escrito; planilha analisada; brainstorm concluído
  (D1–D18) e spec escrita em `docs/superpowers/specs/2026-11-20-closery-passagem-de-turno-design.md`.
- **2026-11-20** — Fases 0 e 1 concluídas: fundação de testes (Vitest, PGlite, Testing Library, Playwright) e acesso por convite (Better Auth, papéis por setor, telas e shell). Plano em `docs/superpowers/plans/2026-11-20-fase-0-1-fundacao-e-acesso.md`.
- **2026-11-20** — Correções da revisão final: renovação da sessão (servidor lê sem refresh, `SessionKeepAlive` renova banco e cookie), limite de tentativas 30/10 com mensagem própria (`RATE_LIMITED`), link "Entrar" nos convites e no e-mail já cadastrado, testes de escalonamento, guarda de páginas `appPagesAuth.test.ts` (no lugar do `RequireUser`) e pendências P11–P22.
- **2026-11-21** — Fase 2 concluída: cadastros e equipe em `/admin` (setores, turnos, itens, destinos, pessoas e convites), P11 e P18 resolvidas. Plano em `docs/superpowers/plans/2026-11-21-fase-2-cadastros.md`.
- **2026-11-21** — Fase 3 concluída: passagem de turno de ponta a ponta (rascunho com salvamento automático, entregar, receber, corrigir com motivo e histórico), P26 e P27 resolvidas. Plano em `docs/superpowers/plans/2026-11-21-fase-3-passagem.md`.
- **2026-11-24** — Fase 4 concluída: solicitações de ponta a ponta (Quadro, Lista e Tabela, detalhe rápido em Sheet, cancelar com motivo, comentários, ligação com a passagem e o Início), P29, P33, P37 e P40 resolvidas. Plano em `docs/superpowers/plans/2026-11-23-fase-4-solicitacoes.md`.
- **2026-11-25** — Fase 5 concluída: dashboard de ponta a ponta (passagens, controles, estoque e solicitações, com período, comparação e todo número como link para a lista filtrada) e exportação CSV; P13, P19, P45 e P48 resolvidas. Plano em `docs/superpowers/plans/2026-11-24-fase-5-dashboard.md`.
- **2026-11-26** — Fase 6 (código) concluída: configuração de produção, log sanitizado, trava de host, Better Auth endurecido, redefinição de senha pelo link do administrador, Sentry, alvos de toque, `/privacidade`, smoke e runbook; P16, P22 e P12 resolvidas. Falta o go-live (Parte B). Plano em `docs/superpowers/plans/2026-11-25-fase-6-producao.md`.
- **2026-11-27** — Visual novo do Início e do shell (paleta e tema escuro padrão no app inteiro, Satoshi, cor do setor, seletor deslizante, avatares, shell e Início, mais o pack de correção do cartão do turno), revisado e documentado, com a `0005` aplicada no banco de dev; P17 resolvida e P81 a P108 registradas. Falta o portão e o PR; o go-live continua pendente. Plano em `docs/superpowers/plans/2026-11-27-visual-inicio.md`.
- **2026-11-28** — Processo visual (PR B): o 404 do `next dev` corrigido pelo espelho exato do slot `@detalhe` (que tirou também o laço de prefetch do build de produção), as ferramentas visuais permanentes em `scripts/visual/`, as guardas de nomes, de hidratação e do `bg-muted`, a skill `handoff-visual` e o Motion (a fundação e os componentes que já se mexiam); P81 e P83 resolvidas, P44, P62, P87, P89 e P107 com `Atualização`, P109 a P118 registradas. Plano em `docs/superpowers/plans/2026-11-27-processo-visual.md`.
- **2026-11-29** — PRs #10 a #14 (C, D, E, F e G do roteiro) feitos por outra ferramenta, durante o limite semanal do Claude, e mergeados na `main` sem a verificação visual, a revisão final, os documentos e o portão da skill `handoff-visual`.
- **2026-11-30** — Auditoria dos PRs #10 a #14 (fora do git, `.git/sdd/auditoria/relatorio.md`) e as decisões do dono: (1) um termo da lista de nomes ficou na mensagem do commit `16a4212`, na `main` pública; aceito e registrado na P113, sem reescrever a história (o `refs/pull/10/head` aponta para ele e não sairia com um force-push); (2) 40 commits desses PRs levam um `Co-Authored-By` que atribui ao Claude um trabalho feito por outra ferramenta; registrado aqui, sem reescrever a história; (3) as senhas das contas fictícias do banco de dev foram trocadas e as sessões, encerradas; (4) a ordem das correções: hotfix, ambiente de medição e lista de nomes, fechar Passagens, refazer D a G pela skill. Hotfix das regressões em `fix/regressoes-telas`; P120 a P124 registradas, P61 e P113 com `Atualização`. Plano em `docs/superpowers/plans/2026-11-30-hotfix-regressoes-telas.md`.
- **2026-12-01** — PR #15 (hotfix das regressões) mergeado. Passo 2, ambiente de medição e lista de nomes, em `chore/ambiente-medicao`: relógio visual fora do `src/`, seeds, configuração de Passagens, guarda de 44px com a folha aberta, lista de nomes de volta à regra e hook `commit-msg`; P123 e P124 resolvidas, P122 com `Atualização`. Plano em `docs/superpowers/plans/2026-12-01-ambiente-medicao.md`.
- **2026-12-01** — Passo 3, fechamento de Passagens (branch `feat/visual-passagens-fechamento`, P120): peças compartilhadas, escopo otimista dos filtros, rota de avatar, paginação numerada, correção do #418 (P125), pixel em 0,02 a 0,05% (desktop), revisão final em três lentes e documentos. Aguarda o merge do dono; o passo 4 refaz D, E, F e G, uma por vez. Pontas soltas na P127.
- **2026-12-01** — PRs #16 (ambiente de medição) e #17 (fechamento de Passagens) mergeados. Passo 4 aberto pela D: a Passagem de turno refeita pela skill `handoff-visual` (`feat/visual-passagem-de-turno-refeita`), com a spec de 2026-12-01 no lugar da de 2026-11-29; o dono tirou da lista de nomes o termo do selo "Era outra obs." (texto de interface do README).
- **2026-12-01** — Passagem de turno refeita (D, passo 4, `feat/visual-passagem-de-turno-refeita`): os quatro estados pelo handoff, as peças para E, F e G, o pixel (maior par em 0,727%) e a legibilidade sem defeito novo, a revisão final com as correções e os documentos. P121 resolvida; P128, P129 e P130 abertas. Falta o portão e o merge pelo dono; a E começa da `main` depois dele.
- **2026-12-02** — Solicitações refeita (E, passo 4, `feat/visual-solicitacoes-refeita`): `/solicitacoes` pelo handoff #4 (busca sempre visível e filtros num sheet que aplica na hora, Quadro com arrastar e "Desfazer", Lista em grupos, Tabela numerada), as peças para F e G, o pixel, a legibilidade (um defeito real corrigido), a revisão final com as correções e os documentos. P46, P50 e P56 resolvidas; P131 aberta. Falta o portão e o merge pelo dono; a F começa da `main` depois dele.
- **2026-12-02** — Solicitação completa, preview e Dialog global refeitos (F, passo 4, `feat/visual-solicitacao-detalhe-refeita`): a página `/solicitacoes/[id]` e o preview pelos handoffs #5 e #4 §8, o Dialog global, as peças novas e o E2E; pixel pulado (SF-D4, P135), legibilidade com um defeito corrigido (`on-danger`). P47 e P54 resolvidas; P133 a P136 abertas. Falta o portão e o merge pelo dono; o próximo lote é `acesso`.
- **2026-12-03** — Telas de acesso (Entrar, Redefinir senha, Convite): restyle do MVP (`feat/visual-acesso`, PR 4, trilha de restyle): o casco público (`PublicHeader`, `AuthHero`, `AuthCard`, `AuthColumns`, `AuthFields`) e as três telas no visual novo, sem mudar regra de autenticação. Sem pares de pixel (P142), sem "Confirmar senha nova" (P139) e sem o avatar de quem convidou; `/bem-vindo` e `PasskeyOffer` ficam como estão (P140). Verificação por `check-types`, `lint`, Vitest, E2E dos três specs de acesso (`auth`, `redefinir-senha` e `hydration`) e a auditoria de legibilidade. P139 a P142 abertas; a P82 ganhou `Atualização`. Falta o merge pelo dono.
- **2026-12-03** — Cadastros do admin no visual novo, PR 1 (restyle do MVP, `feat/visual-cadastros-destinos`): Destinos, Setores, Turnos e Itens pelo guia de layout dos handoffs, sem pixel nem plano grande (a trilha mudou de rumo em 2026-12-02, `architecture.md §10`); peças novas `CadastroDialog`, `CadastroCreateDialog`, `CadastroEmpty`, `CadastroSkeleton`, `SectorCard`, `ShiftListRow`, `ItemListRow`, abas de setor e ↑↓ restilizados no lugar; funcionalidade de hoje (desativar imediato, ↑↓ na lista inteira); P88 resolvida, P82 e P23 atualizadas, P143 nova (adiadas). Equipe e Administração ficam para o PR 2.
- **2026-12-03** — Privacidade, páginas de erro e Conta: restyle do MVP (`feat/visual-publicas-conta`, PR 5, empilhada sobre `feat/visual-acesso`, trilha de restyle): a `/privacidade` (índice "Nesta página", seções numeradas e "Voltar" no cabeçalho), as cinco páginas de erro (`ErrorState`, `ErrorRetryButton`) e a `/conta` (`ProfileCard`, `SessionCard`, `PasskeyManager` refeito) no visual novo, sem mudar regra e com o texto da Privacidade igual. A Conta saiu sem "Sessões ativas" nem o avatar editável (cortes do dono, P144). Sem pares de pixel (P146). Verificação por `check-types`, `lint`, Vitest, E2E e a auditoria de legibilidade. P144 a P146 abertas (a P143 é reservada ao lote de cadastros); a P82 ganhou uma segunda `Atualização`. Falta o merge pelo dono.
- **2026-12-03** — Dashboard: cards e gráficos refeitos (restyle do MVP, rodada 2, `feat/visual-dashboard-graficos`): o `MetricCard` de Controles no desenho do handoff §3 (área na cor do turno em foco: `SHIFT_FILLS` e `segmentFill`), o anel virou o `SituationDonut` sem giro (centro em repouso "Passagens / no período"; `SpendingRing` removido, `ringSpans` em arquivo próprio) e o estoque em barras de HTML e CSS com a "Média N" vinda do SQL (`StockItemMetric.average`, token `--bar`), sem Recharts; o `CLIENT_ONLY_IDS` do guarda de hidratação ficou vazio. Verificação por `check-types`, `lint`, Vitest, E2E e a auditoria de legibilidade. P147 a P149 abertas (remover a dependência do Recharts, contraste do `--bar`, bolinha do setor no `MetricCard`); P137, P138, P119 e P61 com `Atualização`. Falta o merge pelo dono.
- **2026-12-03** — Cadastros do admin no visual novo, PR 2 (restyle do MVP, `feat/visual-cadastros-equipe-admin`): a Equipe (convidar em modal de duas fases com o link que aparece uma vez e não fecha por clique fora, convites em grade de cartões, pessoas em tabela, editar e nova senha em modal) e o hub da Administração (cinco cartões com a pilha de avatares, as bolinhas dos setores e o primeiro acesso), sem a "Atividade recente"; a funcionalidade é a de hoje, com a cor do setor nas consultas de pessoas e convites e uma consulta própria do hub (`getAdminHubExtras`); saem `AdminPageHeader`, `AdminListRow`, `AdminListSkeleton`, `EditDialog`, `ChoiceGroup` e `InviteLinkCard`. P82 com `Atualização` (resta o `/bem-vindo`, P140); P143 acrescida.
- **2026-12-03** — Tweaks, o painel de estados do app visual (`feat/visual-tweaks`, ferramenta do processo visual, sem tela nova): o processo local `bun run visual:tweaks` (127.0.0.1:3203, `GET /manifest` e `POST /apply`, com `Host`, `Origin` e token; recusa banco que não é o visual e estado desconhecido; um estado por vez), 14 estados novos `<tela>:vazio|cheio` das telas `/admin/*` e `/conta` (com o `resetVariable` estendido: apaga o que não é do mundo base e recria o que um `vazio` apagou) e o botão "Tweaks" no app (`VisualTweaksGate` e `VisualTweaks`, só no app visual e só para a `ana.teste@example.com`), que o `capture.mjs` esconde das capturas por `[data-visual-tweaks]`. Verificação por Vitest (`test/visual/`, `src/lib/visualTweaks.test.ts` e `src/components/visual/`), `check-types`, `lint` e `visual:names`; o desenho no navegador se confere ao vivo. P150 a P152 abertas (o vazio literal de Setores, Equipe e Administração; estados de colega, troca de pessoa, convite válido e "Algo deu errado"; o reset apaga o que se cria à mão). Contrato e variáveis em `library-docs.md §22`; decisão em `architecture.md §10`. Falta o merge pelo dono.
- **2026-12-03** — Configurar perfil e avatar por partes (PR A, `feat/perfil-avatar`): a tela de primeiro acesso `/perfil/configurar` num grupo `(foco)` fora do shell, o avatar que cada pessoa monta de partes (oito partes do `notionists` e um de 16 fundos, único na equipe: o índice `user_avatar_combo_unique` decide a corrida), o redirecionamento do `requireUser` para quem tem o perfil por completar, a migração `0006` com o backfill de quem já existe e a rota `/api/avatar/v2/<id>` (combinação, iniciais ou arte fixa, com `ETag`) no lugar do `v1` e do `avatarDataUri`; o "Editar perfil" na Conta (o mesmo formulário), a linha nova da Privacidade e cinco estados novos no painel de Tweaks. P92, P126 e P159 resolvidas; P153 a P158, P160 e P161 abertas; P140, P143, P144 e P154 atualizadas. Falta o portão e o merge pelo dono; o Onboarding é o PR B.
- **2026-12-03** — Onboarding do primeiro administrador (PR B, `feat/onboarding`): a tela `/configuracao` (seis etapas, cada uma gravando direto, sem rascunho: Setores, Turnos, Itens, Destinos, Revisão e Convites), a tabela `operation_settings` de linha única e a migração `0007` (que marca os bancos que já têm setor como concluídos), o redirecionamento do administrador antes do perfil (convite → conta → `/bem-vindo` → `/configuracao` → Concluir → Configurar perfil → Início), as Server Actions próprias do onboarding (as do painel não mudam), excluir de verdade só até a conclusão e a cópia de turnos e itens entre setores, mais quatro estados `onboarding:*` no painel de Tweaks (o `vazio` apaga setores de verdade) e o go-live do runbook ajustado (B4, B9, B10, B11 e B14). P143 e P150 atualizadas; P162 a P169 abertas. Falta o portão e o merge pelo dono.
- **2026-12-03** — Selects da Configuração no padrão do app (`fix/onboarding-selects`, depois do PR #33): a "Unidade" (formulário de adicionar e modal de editar) e o "Setor" do "Novo convite" passam a usar o `Select` do app, pelo `SelectField picker="popup"` (e o `sectorPicker` do `RoleSectorFields`); o "Tipo" ganhou largura mínima de 240px, porque na grade de quatro colunas cada opção ficava com 96px e o ícone encostava na borda do thumb (o corte não se reproduziu como pixel perdido em nenhum navegador testado). O `Select` ganhou props opcionais de campo de formulário, sem mudar os filtros de Passagens. Os selects do admin seguem nativos: P170 aberta.
- **2026-12-04** — Modo demo (instalação pública para portfólio): uma variável (`CLOSERY_DEMO=1`) liga o cadastro aberto como administrador, "Entrar como visitante", o tour da Configuração a cada login de administrador, as contas inventadas protegidas, o mundo inventado rico (40 passagens, 15 solicitações) e o reset diário por cron (`/api/demo/reset`, 404 sem a variável); sem migração; P173 a P177.
- **2026-12-08** — Sessões ativas da Conta (`feat/conta-sessoes`): o cartão `ActiveSessions` depois das passkeys, com a lista das sessões da própria pessoa (aparelho e navegador do user agent, ícone de computador ou celular, IP, último acesso e a marca "Este aparelho"), o "Encerrar" de cada uma e o "Encerrar as outras sessões", com confirmação e toast. A lista sai da tabela `session` (o `listSessions` do Better Auth recusa sessão com mais de 1 dia) e o token nunca vai ao cliente; revogar usa `revokeSession` e `revokeOtherSessions`, recusa o id de outra pessoa e a sessão atual; na demonstração as contas protegidas não encerram nada (tela e actions). Sem migração. P144 atualizada (faltam o bloco do aparelho atual e o `--shadow-avatar`), P175 atualizada; P178 e P179 abertas. Falta o merge pelo dono.
- **2026-12-23** — Modal "Nova solicitação" no desenho novo (`feat/solicitacoes-modal-nova`, pelo handoff do modal; fecha a SF-D1, que deixa de ser "só a casca"): X no lugar do "Voltar", linha do setor no título, chips de setor, popup no Destino, "Adicionar item" com lista de escolha (`RequestItemLine`, `RequestItemPicker`), contador na descrição, rodapé fixo, trava durante o envio, Esc que fecha a lista antes do modal, foco no primeiro erro; `sectorColor` em `resolveScreenSector`, `tone`/`showUnit` no `QuantityCounter` e `color`/`disabled`/`invalid`/`describedBy` no `ChipGroup`; sem migração nem mudança de regra. A revisão e o E2E acharam o campo em foco atrás do rodapé fixo (corrigido: o formulário rola o grupo do campo) e o erro do Setor sem ligação com os chips (corrigido). Conferido no navegador nos dois temas, em 1280 e 390px. P170 atualizada; P180 e P181 abertas. Aguarda o merge do dono.
