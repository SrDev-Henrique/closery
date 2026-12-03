# Arquitetura — Closery

> **Documento vivo.** Registra a arquitetura e evolui com a execução do `build-plan.md`. Cada
> marco concluído atualiza as seções relevantes (rotas, tabelas, módulos) e registra a decisão no
> **Log de evolução** (§10).
>
> `🟢 definido` = acordado. `🟡 a preencher` = depende do brainstorm ou do marco correspondente.

---

## 1. Visão geral · 🟢 definido

Aplicação **Next.js única** (front e back no mesmo projeto, sem monorepo, sem API separada).
Leitura em **Server Components**, escrita em **Server Actions**; Route Handlers só quando algo
externo precisar chamar o sistema (ex.: exportação CSV). Banco **Postgres no Neon**, acessado
via **Drizzle**.

Princípios estruturais:
- **Servidor primeiro.** Dado nasce e é validado no servidor; o client só renderiza e interage.
- **Fatias por domínio** (`src/features/<domínio>/`), arquivos pequenos e focados.
- **Fonte única de verdade:** schema Drizzle → tipos inferidos → schemas Zod nos limites → UI.

## 2. Stack · 🟢 definido (2026-11-20)

| Camada | Escolha | Versão instalada |
|---|---|---|
| Framework | Next.js (App Router, Turbopack, **Cache Components** ligado) | 16.4.6 |
| UI runtime | React + **React Compiler** | 19.3.0 |
| Componentes | **shadcn/ui** estilo `base-nova` sobre **Base UI** (`@base-ui/react`) | shadcn 4.23 · Base UI 1.9 |
| Estilo | Tailwind CSS v4 (CSS-first) + `tw-animate-css` + `cn` | 4.3.3 |
| Ícones | `lucide-react` | 1.77 |
| Fontes | Geist e Geist Mono (`next/font/google`) para texto; **Satoshi** (display) baixada do Fontshare no `predev` e no `prebuild` (`bun run fonts`, fora do git por licença) e servida por `next/font/local` (visual novo) | Satoshi 500, 700 e 900, com SHA-256 fixado em `scripts/fontsCheck.mjs` |
| Avatares | **DiceBear** (`@dicebear/core` + `@dicebear/styles`, estilo `notionists`), gerado só no servidor, sem requisição a terceiros (visual novo) | 10.7.0 · 10.6.0 (exatas) |
| Gráficos | **recharts** (pelo primitivo `chart` do shadcn) + KokonutUI `metric-card` e `spending-ring` (D17), adaptados | recharts 3.8.0 · react-is 19.3.0 (exatos) |
| Banco | **Neon** (Postgres serverless) | driver `pg` 8.23 + `@vercel/functions` 3.11 (D18) |
| ORM / migrações | **Drizzle ORM** + drizzle-kit | 0.45.4 · 0.31.11 |
| Lint/format | **Biome** | 2.4.2 |
| Gerenciador | **Bun** | 1.3.3 |
| Validação | **Zod 4** (env de acesso, contratos das Server Actions) | 4.x |
| Testes (unidade, integração, componente) | **Vitest** (projects `node` e `dom`) + jsdom + Testing Library + **PGlite** (Postgres em processo, com as migrações reais) | Vitest 5.1.1 · jsdom 28 (sem `matchMedia`: polyfill em `test/setup-dom.ts`) · Testing Library react 16.3 · PGlite 0.5.17 |
| Testes E2E | **Playwright** (Chromium) + PGlite servido por **pglite-socket** | Playwright 1.65.1 · pglite-socket 0.2.20 |
| CI | **GitHub Actions** (`.github/workflows/ci.yml`): tipos, lint, Vitest e E2E em todo PR e push na `main` | Ubuntu · Bun 1.3.3 · Node 22 |
| Auth | **Better Auth** (adapter Drizzle) + plugin **passkey** | better-auth 1.7.27 · @better-auth/passkey 1.7.27 |
| Monitoramento de erros | **Sentry** (`@sentry/nextjs`), desligado sem `NEXT_PUBLIC_SENTRY_DSN`; um ponto de captura (`logServerError`) + `onRequestError`; `scrubEvent` antes do envio (Fase 6) | 11.18.0 (exata) |
| Hospedagem | **Vercel Hobby** (D-F6-3): funções em `gru1` (`vercel.json`), previews desligados, Bun fixado na instalação; go-live na Parte B (`.context/runbook-producao.md`) | — |

## 3. Princípios de domínio · 🟢 definido

1. **Passagem confirmada não muda em silêncio (D13).** Até a confirmação do recebimento, quem
   entregou corrige livremente. Depois, só o administrador corrige, com motivo obrigatório, e
   cada correção fica registrada (valor antigo, novo, quem, quando); a passagem exibe "corrigida".
   É o que torna o histórico confiável para o dashboard e para quem confirmou.
2. **Capturar uma vez, contar sempre.** O que a pessoa preenche na passagem **é** o dado do
   dashboard — não existe etapa de consolidação manual (o defeito nº 1 da planilha).
3. **Item tem nome canônico.** Cada item contável (redes, fitas, stretch…) existe uma vez, com
   unidade; telas e relatórios leem o mesmo registro (o defeito nº 3 da planilha).
4. **Janelas de tempo pelo calendário,** no fuso da operação (`America/Sao_Paulo`), nunca
   ancoradas no "último registro" (o defeito nº 6).
5. **Pessoas são escolhidas, não digitadas** (o defeito nº 8).

## 4. Estrutura de pastas · 🟢 definido

```
src/
  app/                    rotas (App Router); entry files em minúsculo (page.tsx, layout.tsx)
  components/
    ui/                   primitivos shadcn (kebab-case, mantidos pelo CLI)
    <área>/               componentes de aplicação compartilhados (PascalCase)
  features/
    <domínio>/            fatia vertical: queries, actions, schemas Zod, componentes do domínio
  db/
    index.ts              singleton do pool + db (server-only)
    client.ts             createPool/createDb (sem server-only: scripts e E2E)
    types.ts              Db (tipo comum a pg e PGlite)
    schema/               tabelas por área (sectors, auth, invites) + index.ts
  lib/                    utilitários puros (camelCase)
    auth/                 Better Auth: createAuth, env, erros, cliente, sessão
  fonts/satoshi/          a Satoshi baixada por `bun run fonts` (fora do git: a licença proíbe repositório público)
drizzle/                  migrações SQL geradas (versionadas)
test/                     helpers do Vitest (PGlite, fixtures, auth de teste)
e2e/                      Playwright (banco efêmero, autenticador virtual, specs)
scripts/                  scripts do desenvolvedor (admin:invite, db:hosts, fonts)
.context/                 documentação viva do projeto
```

## 5. Banco de dados e conexão · 🟢 definido

- **Neon** com duas connection strings, resolvidas por `src/db/databaseUrl.ts`: **com pooler**
  para a aplicação e **direta** para o drizzle-kit. Aceita as duas convenções de nome —
  `DATABASE_URL` (direta) + `DATABASE_URL_POOLED` (a do `.env.local` atual) e `DATABASE_URL`
  (pooler) + `DATABASE_URL_UNPOOLED` (a do `neon env pull`). **`sslmode=verify-full`** nas duas
  (o `pg` v9 rebaixa `require` para a semântica do libpq, sem verificar o certificado) e
  **channel binding** ligado no pool (`enableChannelBinding: true` — o `pg` ignora o
  `channel_binding=require` da URL).
- **Branches do Neon:** o `.env.local` aponta para a branch de **desenvolvimento**
  (`sa-east-1`). A branch **production** só existe nas variáveis da Vercel —
  migração local nunca toca produção. Migração nova é testada na branch de desenvolvimento antes
  de ir para produção (recomendação da skill `neon-postgres`).
- **Driver (D18): `node-postgres` (`pg`)** com `Pool` (`max: 10`) + **`attachDatabasePool`**
  (`@vercel/functions`, libera conexões ociosas antes de a função suspender no Fluid compute),
  com `db.transaction()` interativa — exigida por entregar, corrigir e mudar status. Em dev o
  pool fica no `globalThis` (o HMR não abre pool novo a cada edição). **Nos testes, PGlite**
  (Postgres em processo), com a mesma API de transação e as migrações reais.
- `src/db/index.ts` importa `server-only`: importar o banco num Client Component quebra o build.
- **Migrações:** `bun run db:generate` → revisar o SQL em `drizzle/` → `bun run db:migrate`.
  `db:push` só em banco de dev descartável.
- **Produção (Fase 6):** um projeto Neon **novo** em `sa-east-1` (plano Free, 0,25 CU, scale-to-zero), separado
  do de desenvolvimento, com roles, senha e cota de CU-h próprios (C6-4). Na Vercel entra só
  `DATABASE_URL_POOLED`; a URL direta existe só no shell da migração, que nunca roda no build nem no CI. A
  "trava de host" é humana: `bun run db:hosts` imprime o host da aplicação e o das migrações (nunca usuário,
  senha nem banco) e o dono confere o das migrações com o console do Neon antes do `db:migrate` (C6-3); o
  `admin:invite` exige `--confirmar-host=<host>` igual ao do banco de destino. Passo a passo em
  `.context/runbook-producao.md`.

## 6. Modelo de dados · 🟡 em construção (acesso, convite, cadastros, passagem e solicitações ✅ até a Fase 4)

Entidades que as decisões já implicam: **setor**, **turno** (por setor, com horário — D9),
**item** (por setor, com unidade e tipo controle/estoque — D1), **destino** de solicitação (D7),
**passagem** (setor + turno + dia operacional, única; quem entregou; confirmação de quem recebeu
— D5), **valores da passagem por item** (quantidade + observação, com nome e unidade do item
**congelados** na entrega — D1), **solicitação** + **histórico de status** + **comentários**
(D6–D8), e as tabelas do Better Auth + **convite** (D2–D4). Sem fotos (D10).

**Tabelas criadas até a Fase 4** (migrações versionadas em `drizzle/`; o visual novo acrescentou `sector.color` na `0005`):

| Tabela | O que guarda | Chave |
|---|---|---|
| `sector` | setor: `name` único sem diferença de caixa (índice `sector_name_lower_uq` em `lower(name)`), `active` e `color` (`text not null`, check `sector_color_valid`: só `lilac`, `peach`, `sky`, `green` ou `pink`) | `uuid` |
| `user` | pessoa (Better Auth) + `role` (`admin`/`operator`), `sector_id` (FK `sector`, `restrict`), `deactivated_at`; checks `user_operator_needs_sector` (operador exige setor) e `user_role_valid` (papel só `admin` ou `operator`) | `text` |
| `session`, `account`, `verification`, `passkey`, `rate_limit` | tabelas do Better Auth, cópia fiel da CLI 1.7.27 | `text` |
| `invite` | convite: `token_hash` único, `role`, `sector_id`, `invitee_label`, `invited_by`, `expires_at`, `used_at`, `used_by`, `cancelled_at`; checks `invite_operator_needs_sector` e `invite_role_valid` | `uuid` |
| `shift` | turno de um setor: `name`, `starts_at` e `ends_at` (`time`; atravessar a meia-noite é permitido), `sort_order`, `active`; índice único `(sector_id, lower(name))`; check `shift_starts_ne_ends` | `uuid` |
| `item` | item de um setor: `name`, `unit` (texto: a unidade da lista ou o "Outro" digitado), `kind` (`control` ou `stock`; check `item_kind_valid`), `sort_order`, `active`; índice único `(sector_id, lower(name))` | `uuid` |
| `destination` | destino de solicitação, global: `name`, `active`; índice único `lower(name)` | `uuid` |
| `handover` | passagem: `sector_id`, `shift_id`, `operational_date` (`date`, o dia em que o turno **começou**), `status` (`draft`, `delivered` ou `confirmed`), `shift_name_snapshot`, `occurrences_text`, `next_shift_text`, `delivered_by`/`delivered_at`, `confirmed_by`/`confirmed_at`, `confirmation_note`, `updated_by`/`updated_at` (alimentam "Salvo às HH:mm por {nome}"); único `(sector_id, shift_id, operational_date)`; índice `(sector_id, operational_date)` para o histórico e um índice por FK; checks `handover_status_valid`, `handover_confirmer_ne_deliverer` (quem confirma não é quem entregou) e `handover_state_consistent` (rascunho sem entrega nem confirmação; entregue com entrega e sem confirmação; confirmada com os quatro campos) | `uuid` |
| `handover_item` | valor de um item na passagem: `quantity` (inteiro ≥ 0, check `handover_item_quantity_nonneg`; o teto de 99.999 é do domínio), `note`, `item_name_snapshot`, `item_unit_snapshot`, `item_kind_snapshot` (congelados na entrega, D1); check do tipo do snapshot | `(handover_id, item_id)` |
| `handover_correction` | uma linha por campo corrigido depois da confirmação (D13): `field` (`occurrences_text`, `next_shift_text`, `item_quantity` ou `item_note`), `item_id` (só nos campos de item, check `handover_correction_item_matches_field`), `old_value`, `new_value`, `reason` (não vazio), `corrected_by`, `corrected_at` | `uuid` |
| `request` | solicitação: `sector_id`, `destination_id` (destino da lista) **ou** `destination_other` (o "Outro" digitado; exatamente um dos dois, check `request_destination_exactly_one`), `description`, `status` (`requested`, `in_transit`, `delivered` ou `cancelled`), `created_by`, `created_at`, `status_changed_at` (alimenta "parada" e "dias no status"), `origin_handover_id` (a passagem em cujo formulário ela nasceu, opcional); checks `request_status_valid`, `request_destination_exactly_one`, `request_destination_other_not_blank`, `request_description_not_blank` e `request_status_changed_after_created`; índices por (setor, status, `status_changed_at`), (setor, `created_at`) e um por FK | `uuid` |
| `request_item` | item pedido: `quantity` (inteiro > 0, check `request_item_quantity_positive`; o teto de 99.999 é do domínio), `item_name_snapshot` e `item_unit_snapshot` (nome e unidade congelados na criação: "12 rolos" precisa da unidade da época) | `(request_id, item_id)` |
| `request_status_event` | uma linha por mudança de status (D8): `from_status` (nulo só na criação), `to_status`, `changed_by`, `changed_at` e `seq` (identity `ALWAYS`: a ordem total dos eventos é `changed_at, seq`, nunca o `id`); checks `request_status_event_from_valid`, `request_status_event_to_valid`, `request_status_event_changes` (`from` ≠ `to`) e `request_status_event_creation_requested` (sem `from` só para `requested`) | `uuid` |
| `request_comment` | comentário: `author_id`, `body` (não vazio), `deleted_at` (apagar é só `UPDATE … SET deleted_at`), `status_event_id` (único): o comentário que é o **motivo de um cancelamento** fica ligado ao evento e não se apaga (check `request_comment_reason_not_deleted`) | `uuid` |

As tabelas do Better Auth usam `timestamp` sem fuso (é o que a CLI gera); as do domínio (`sector`, `invite`, `shift`, `item`, `destination` e as da passagem e das solicitações) usam `timestamptz`.

- **Horário de turno** é `time` (sem fuso: o relógio da parede do setor) e trafega no app como texto `"HH:mm"`; o banco devolve `"HH:mm:ss"`.
- **Nome único sem diferença de caixa** vale por índice em `lower(name)`: global em `sector` e `destination`, por setor em `shift` e `item`. O domínio normaliza o nome (NFC, `trim`, espaços colapsados) antes de gravar.
- **Nada se apaga:** o cadastro só desativa (`active = false`); as listas de escolha das fases seguintes usam só os ativos, e as FKs para `sector` são `restrict`.

- **Datas da passagem:** `operational_date` é `date` e trafega como texto `"YYYY-MM-DD"` (o dia operacional de um turno que atravessa a meia-noite é o dia em que ele **começou**); `delivered_at`, `confirmed_at` e `updated_at` são `timestamptz`. O fuso da operação é `America/Sao_Paulo`, calculado com `Intl` (`src/features/handovers/saoPaulo.ts`), sem somar offset fixo.
- **Nada é apagado nem sobrescrito em silêncio:** as FKs da passagem são `restrict`; nome e unidade do item e o nome do turno ficam **congelados** na entrega (renomear o cadastro depois não muda a passagem) e, depois da confirmação, só `handover_correction` registra mudança.

**Solicitações (Fase 4):**

- **Solicitação não se edita (D-F4-1).** Depois de criada, só muda o status e recebe comentários; erro de digitação se corrige por comentário, ou cancelando com motivo e criando outra. Nenhuma função faz `UPDATE` de `description`, `destination_id`, `destination_other` ou `origin_handover_id`, e `request_item` só recebe `INSERT` na criação.
- **Status só muda com evento (D8).** `moveRequest` e `cancelRequest` fazem `UPDATE request … WHERE id AND status = <o que a pessoa viu>` e `INSERT request_status_event` na mesma transação; cancelar grava também o motivo como comentário ligado ao evento. Qualquer status vai para qualquer outro (reabrir é mover).
- **"Parada"** é solicitação aberta (`requested` ou `in_transit`) há mais de 72 h no status (intervalo, sem fuso); "dias no status" é `floor` das 24 h completas, nunca negativo. A conta mora no SQL, com o `now` injetado, e tem teste de paridade com `features/requests/stale.ts`.
- **A passagem mostra solicitações em dois momentos (D-F4-2).** O formulário do rascunho lista as abertas **agora**; o resumo (entregue ou confirmada) lista as que estavam abertas **no instante `delivered_at`**, com o status daquele instante calculado pelos eventos (sem tabela de snapshot) e "Agora: …" quando mudou depois.
- **Janelas e escopo:** Quadro e Lista mostram Entregue e Cancelada só dos últimos 30 dias (sem período escolhido); a Tabela é o arquivo (paginada, sem janela). Operador só enxerga o próprio setor; setor inativo é só leitura.

**Cor do setor (visual novo, migração `0005_cor_do_setor`):**

- **A cor é do setor, guardada numa coluna** (D-V3), e nunca derivada da ordem da lista: derivada, ela mudaria quando a lista mudasse e ficaria ciclada (`ui-rules.md §4`). A paleta é fechada, com 5 chaves (`lilac`, `peach`, `sky`, `green`, `pink`); `SECTOR_COLORS` e o mapa chave → token (`--sector-*`) moram só em `src/features/sectors/colors.ts`, e o check `sector_color_valid` é amarrado a `SECTOR_COLORS` por teste (`src/db/schema/sectors.test.ts`).
- **Backfill único.** A `0005` foi editada à mão depois do `db:generate`: (1) a coluna entra anulável; (2) os setores que já existem recebem cor **uma vez**, pela ordem de `created_at` (desempate por `id`), seguindo a paleta; (3) `NOT NULL`; (4) o check. É o único lugar em que a cor vem da ordem. O estado final é o do schema, então o snapshot gerado continua certo. Prova em `migration0005.test.ts` (dados "de antes" fora de ordem, inativo e pessoa ligada; 23502 sem cor e 23514 fora da paleta).
- **Sem valor padrão no banco, de propósito.** Quem cria setor escolhe a cor: a tela já traz marcada a sugerida (a primeira da paleta que nenhum setor ativo usa; com todas em uso, a menos usada, com o empate pela ordem da paleta; função pura `suggestSectorColor`). A defesa tem três camadas: o zod (`sectorColorSchema`), o `isSectorColor` no domínio e o check no banco. Desativar e reativar não troca a cor.
- **Ordem de deploy:** a `0005` vai **antes** do código que lê `sector.color` (runbook, passo B4). Código novo sem a coluna dá 500 em toda tela que lê setor; código antigo com a coluna só falha ao criar setor (`NOT NULL` sem padrão). No dev, migre antes de subir o `bun run dev`.

**Dashboard (Fase 5):** nenhuma tabela, coluna ou índice novo e nenhuma migração: o dashboard e o CSV só leem.

- **Valor vigente.** A quantidade lida é `handover_item.quantity` (a correção grava no lugar); `handover_correction` é só auditoria e não entra em soma nenhuma. Nome, unidade e tipo do item vêm dos snapshots (`item_*_snapshot`), o nome do turno de `shift_name_snapshot`.
- **Uma fonte para os números e a lista.** Esperadas, situações e "sem passagem" saem só de `historySource`/`historyPairsSql` (`features/handovers/history.ts`), a mesma fonte da lista `/passagens` e do CSV; por isso o número do dashboard é o total da lista que o link abre. A coluna `expected` da fonte marca o par encerrado (turno ativo × dia, setor ativo, dia ≥ criação do turno, fim ≤ agora em São Paulo). Herda P34.
- **Solicitações.** Abertas e paradas valem **agora**; "entregues no período" conta pela **primeira** entrega (`min(changed_at)` do evento `delivered`, no dia de São Paulo); a quantidade pedida soma por item das solicitações **criadas** no período, sem as canceladas.

## 7. Autenticação e autorização · 🟢 implementado na Fase 1 (Apple adiada: P6, D-F6-1)

- **Better Auth** (self-hosted, adapter Drizzle, tabelas no mesmo Neon).
- **Cadastro só por convite.** O bloqueio mora num ponto único:
  `databaseHooks.user.create.before` recusa a criação de usuário sem convite válido — vale para
  e-mail e para os provedores sociais. Nos provedores sociais, `disableImplicitSignUp: true`
  (login social de quem não tem conta não cria conta; o cadastro chama `requestSignUp: true`
  a partir da página do convite).
- **Métodos:** e-mail + senha · Google · Apple · Facebook · **passkey** (`@better-auth/passkey`;
  a pessoa registra a passkey depois do primeiro login e passa a entrar com ela).
- **Exigências externas:** Apple exige Apple Developer Program e domínio HTTPS (não testa em
  localhost); Facebook exige app da Meta publicado com política de privacidade e instrução de
  exclusão de dados; "esqueci a senha" exige um provedor de e-mail transacional. Ver
  `pendencias.md` P6–P8.
- **Convite (D3):** um por pessoa, **uso único**, expira em **7 dias**, carrega **setor e papel**,
  cancelável, guarda quem convidou. O token do convite é **aleatório e opaco** (nunca um id
  sequencial) e é guardado **com hash** no banco. O primeiro convite (administrador inicial) sai
  de um script do desenvolvedor.
- **Papéis (D4):** `admin` e `operator`. Toda leitura e escrita de operador é **escopada pelo
  setor dele no servidor** (nunca pelo filtro da tela). Só `admin` convida, desativa e mexe em
  setores e itens. Usuário desativado não loga, mas continua referenciado pelas passagens.

### Como ficou implementado (Fase 1)

- **Fábrica única.** `createAuth(db, env)` (`src/lib/auth/createAuth.ts`) monta o Better Auth; o app (`src/lib/auth/index.ts`, `server-only`), os testes (`test/auth.ts`) e o E2E usam a mesma fábrica. O env passa por `parseAuthEnv` (Zod): `BETTER_AUTH_SECRET` (mínimo 32 caracteres) e `BETTER_AUTH_URL` são obrigatórios e **o `next build` falha sem eles**; Google e Facebook só ligam com `*_CLIENT_ID` + `*_CLIENT_SECRET` (os dois ou nenhum).
- **Ids.** As tabelas do Better Auth usam `text` (32 caracteres gerados pela lib); as do domínio usam `uuid`. `user.sector_id` é `uuid` com FK para `sector`, por isso o schema de auth é escrito à mão em `src/db/schema/auth.ts` (copiando a saída da CLI `auth generate` 1.7.27) e um teste guarda, com `getAuthTables`, prova que ele bate com o que a lib espera.
- **Consumo do convite.** No `databaseHooks.user.create.before`: `UPDATE invite SET used_at … WHERE token_hash = … AND used_at IS NULL AND cancelled_at IS NULL AND expires_at > now RETURNING role, sector_id` (atômico no banco). O hook injeta `role` e `sector_id` (`inviteSignupData`) e **não** mexe em `emailVerified`: fica `false` no cadastro por e-mail e senha e com o valor do provedor no login social, porque o convite não é atrelado a um endereço; `user.create.after` grava `used_by`. O cadastro por e-mail checa e-mail repetido **antes** do hook, então e-mail já cadastrado não gasta convite. Sem `ctx` (fora de uma requisição) o hook recusa (fail-closed). Todo erro de hook é `APIError` com `code` (`SIGNUP_INVITE_ONLY`, `ACCOUNT_DEACTIVATED`).
- **Cookie `closery_invite`.** Token bruto, `httpOnly`, `SameSite=Lax` (volta no callback OAuth), `Secure` em produção, `path=/`, 1 h. Só a Server Action `armInvite` grava; a página `/convite/[token]` apenas lê (prefetch e scanner de link não gastam convite). A rota responde com `Referrer-Policy: no-referrer`.
- **Sessão renovada pelo navegador.** `SessionKeepAlive` (cliente, no layout `(app)`) chama `authClient.getSession()` uma vez ao montar: o `GET /api/auth/get-session` regrava banco e cookie juntos quando a sessão passa do `updateAge` (1 dia). O servidor só lê: `getAuthz` passa `query: { disableRefresh: true }`, porque Server Component descarta o `Set-Cookie` e uma renovação ali estenderia o banco sem renovar o cookie (e a chamada HTTP seguinte nunca mais renovaria). Sessão continua em 7 dias; quem usa o app não é deslogado 7 dias após o login.
- **Sem `cookieCache`.** A sessão é lida do banco a cada requisição (`getAuthz`, com `cache()` do React) para que desativação e mudança de papel ou setor valham na hora; `session.create.before` barra usuário desativado em e-mail, social e passkey. Sem `nextCookies()`: cadastro e login vão pelo `authClient` (HTTP), onde o rate limit atua.
- **Rate limit** do Better Auth com `storage: "database"` (tabela `rate_limit`), ligado só em produção: `/sign-in/email` 30 por 60 s e `/sign-up/email` 10 por 60 s (`customRules` da `createAuth`); os demais `/sign-in*` e `/sign-up*` (social) seguem o padrão do Better Auth, 3 por 10 s; os endpoints de passkey ficam em `/passkey/*` e caem no padrão geral de 100 por 10 s. A janela conta a partir da **última** requisição permitida (cada requisição aceita move `lastRequest`). IP: sem `trustedProxies`, o Better Auth só confia em `x-forwarded-for` quando ele tem **um único valor**; com vários valores todos caem num balde compartilhado por caminho (`no-trusted-ip|<path>`); na Vercel o cabeçalho tem um valor só. No bloqueio (429) a tela mostra `Muitas tentativas nesta rede. Espere um minuto e tente de novo.` (código `RATE_LIMITED`, deduzido de `status === 429` em `errorCodeOf`).
- **Autorização.** `toAuthz` (puro) produz `Authz`; `requireUser()` redireciona para `/entrar`; `requireAdmin()` chama `notFound()` para operador, que vê "Página não encontrada" (com streaming o status HTTP é 200 e o HTML traz `noindex`; `/admin` não exporta `metadata`, para o `<title>` não revelar a rota); `scopeToSector(authz, coluna)` escopa as queries por setor. `src/proxy.ts` só faz o redirecionamento otimista pelo cookie; a regra real vive no servidor. Regra do grupo `(app)`: toda página ou folha do grupo `(app)` que mostra ou lê dados chama `requireUser`/`requireAdmin` dentro de `<Suspense>` (o layout não protege a página: o Next roda a página mesmo que o layout troque o conteúdo, e o layout não re-renderiza na navegação no cliente); `src/app/appPagesAuth.test.ts` reprova página sem a chamada; toda Server Action e todo route handler autoriza por conta própria (`requireUser`/`requireAdmin` ou `getAuthz`, e `scopeToSector`/`canAccessSector`), porque podem ser chamados de qualquer rota e `/api` não passa pelo proxy.
- **Passkey.** `rpID` e origem vêm de `BETTER_AUTH_URL` (passkey de `localhost` não vale em produção); criada em `/bem-vindo` ou `/conta` (exige sessão recente); login pelo autofill do campo de e-mail e pelo botão "Entrar com passkey".
- **Redefinição de senha pelo administrador (Fase 6, D-F6-2).** Sem e-mail transacional (P8), o admin gera o link em `/admin/equipe` (`createPasswordResetLinkAction`, `requireAdmin()` na primeira instrução; o domínio `createPasswordResetLink` confere o papel de novo). O token (`randomBytes(32)`, base64url) vai pelo `internalAdapter.createVerificationValue` do Better Auth como `reset-password:<token>` com `value = userId` e **só o hash** fica no banco (`verification.storeIdentifier`); vale **24 h**, uso único, e o link novo derruba o anterior. Desativar a pessoa apaga as `verification` dela (`setPersonActive`, na mesma transação), então reativar não ressuscita um link que circulava. A URL é `/redefinir-senha#token=…`: o token fica no **fragmento**, que o navegador nunca envia (fora do log da Vercel e do `Referer`; a rota ainda manda `Referrer-Policy: no-referrer`). A página pública e estática `ResetPasswordForm` lê o fragmento, apaga-o da barra e chama `POST /api/auth/reset-password`; o Better Auth troca a senha (cria a conta `credential` de quem só tinha passkey) e revoga todas as sessões (`revokeSessionsOnPasswordReset`). Admin pode gerar para si e para outro admin; não para conta desativada. **Exceção à regra de `db.transaction()`:** a criação passa pelo adapter do Better Auth, que não entra numa transação nossa; por isso o domínio apaga os links antigos **antes** de criar o novo (falha fechado). Risco residual: o link fica no histórico do WhatsApp por até 24 h (8 h é uma constante só) e não há registro de quem gerou o link de quem (P76).
- **Primeiro administrador.** `bun run admin:invite --confirmar-host=<host>` (`scripts/adminInvite.ts`) gera o link do convite de administrador. **Trava de host (Fase 6):** antes de qualquer escrita o script imprime só `Banco de destino: <host>` e `BETTER_AUTH_URL:  <url>` e exige a flag igual ao host que ele vai usar (o do pooler, se houver; comparação exata, sem diferença de caixa); sem a flag ou com host diferente sai com `Erro: …`, código 1, sem abrir conexão. Vale também em desenvolvimento. O script não recusa um segundo administrador: é o caminho de recuperação se o único admin perder o acesso; a defesa é a trava de host e o convite de uso único por 7 dias. `bun run db:hosts` imprime o host da aplicação e o das migrações (o `drizzle-kit` não tem trava): é a conferência antes do `db:migrate` de produção.
- **Vínculo de contas desligado.** `account.accountLinking.disableImplicitLinking: true`: o e-mail de quem cadastrou por e-mail e senha não é verificado, e vincular login social pelo e-mail abriria tomada de conta. Quem criou conta por e-mail e tenta Google recebe `account_not_linked` ("Entre como da primeira vez").
- **Erros do WebAuthn.** O cliente de passkey repassa o código do `@simplewebauthn/browser` (fechar o diálogo = `ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY`); `passkeyErrorCode` (`src/components/auth/passkeyErrorCode.ts`) traduz para `AUTH_CANCELLED`/`REGISTRATION_CANCELLED`/`PREVIOUSLY_REGISTERED` antes do mapa de mensagens.

### Como ficou implementado (Fase 2)

- **Portão em três camadas.** (1) Toda página de `src/app/(app)/admin/**` chama `requireAdmin()` por um componente importado de `@/components/...` (guarda `appPagesAuth.test.ts`, mínimo de 9 páginas). (2) Toda Server Action exportada de `src/app/(app)/admin/**/actions.ts` chama `requireAdmin()` na primeira linha (guarda `actionsAuth.test.ts`; `actionsInventory.test.ts` fixa as 19 actions dos 5 arquivos). (3) O domínio (`src/features/admin/*`) não confia na tela e revalida a regra de negócio: setor ativo, autoedição e último administrador.
- **Resultado tipado.** O domínio devolve `AdminResult` (`{ ok: true, … }` ou `{ ok: false, code, message, fieldErrors? }`) com mensagem pt-BR pronta, nunca texto do banco. `runAdminAction` faz Zod → domínio → `revalidatePath("/(app)/admin", "layout")` só em sucesso (com route group o caminho é o do arquivo); exceção inesperada vira `INTERNAL`, e `redirect`/`notFound` passam intactos (`unstable_rethrow`).
- **Equipe.** `updatePerson` muda papel e setor juntos numa transação (operador exige setor ativo; admin grava `sector_id = null`). Nunca se desativa nem se rebaixa o **último administrador ativo**: dentro da transação, `SELECT … FOR UPDATE` nos administradores ativos serializa dois admins que se desativam ao mesmo tempo. Ninguém desativa nem rebaixa a **própria** conta (`SELF_CHANGE`). Desativar apaga as sessões da pessoa na mesma transação (P11). Mudar papel ou setor não encerra sessões: a sessão é lida fresca e vale na próxima requisição.
- **Convites do admin.** `createTeamInvite` usa `createInvite` com `invitedBy` = admin atual e devolve o link **uma vez** (só o hash fica no banco; link perdido = cancelar e gerar outro). `cancelInvite` é um `UPDATE … WHERE` condicional: só cancela convite ainda pendente.
- **Desativar setor.** Setor com pessoa ativa ou convite pendente (válido) **não** desativa (`SECTOR_IN_USE`, com as contagens). Turno, item e convite não nascem em setor inativo.
- **Sem `layout.tsx` e sem `metadata` em `/admin`.** Um layout renderizaria a navegação do admin para o operador antes do `notFound()` da página, e o `<title>` revelaria a rota. Cada página tem o link "Voltar para Administração"; a sidebar já marca "Administração" ativa nas subrotas.

### Como ficou implementado (Fase 3)

- **Portão em três camadas.** (1) Toda página de `src/app/(app)/**` chama `requireUser()` ou `requireAdmin()` por um componente importado de `@/components/...`; as páginas sob `admin/` só valem com `requireAdmin` (P27; guarda `appPagesAuth.test.ts`, mínimo de 12 páginas). (2) Toda Server Action exportada chama `requireUser()` (ou `requireAdmin()`) como **primeira instrução**; `src/app/actionsGuards.test.ts` varre todo arquivo de `src` com `"use server"` (de arquivo ou inline), exige que se chame `actions.ts` sob `src/app/(app)/**` (exceção documentada: `(auth)/convite/[token]/actions.ts`) e que `admin/**` use `requireAdmin()`. (3) O domínio não confia na tela: revalida escopo de setor, papel, estado e limites, e o operador que monta a URL ou a action de outro setor recebe `NOT_FOUND` ("Página não encontrada"), nunca "sem permissão" (não revela o que existe).
- **GET nunca escreve.** Abrir, recarregar e pré-carregar `/passagens/nova` não cria linha: o rascunho nasce no primeiro salvamento. A identidade do rascunho é a tripla setor + turno + dia operacional (nunca um id que o cliente teria de guardar); criar é `INSERT … ON CONFLICT DO NOTHING RETURNING` e, se não voltou linha, `SELECT … FOR UPDATE` da existente.
- **Quem edita (`handoverCapabilities`, função pura usada pelo domínio e pela tela):** rascunho = qualquer pessoa do setor e o admin; entregue = só quem entregou e o admin, direto (sem linha de correção); confirmada = o salvamento automático recusa todos, inclusive o admin (`HANDOVER_LOCKED`); só `correctHandover` (admin, com motivo) altera.
- **Transições** são `UPDATE … WHERE status = '<esperado>'` conferindo as linhas afetadas, dentro de `db.transaction()` e com a linha travada por `FOR UPDATE` antes de decidir a mensagem; a corrida perdida devolve quem venceu e quando. O PGlite não prova concorrência: a atomicidade vai no SQL e o teste prova a invariante em sequência.
- **Entregar** cria o rascunho se faltar, completa com `0` os itens ativos e congela os snapshots de todas as linhas. **Receber:** o cartão do Início é a passagem mais recente do setor entre as entregues e as confirmadas (`delivered_at desc, id desc`); só aparece se ela ainda estiver entregue e não for de quem olha (uma confirmada mais nova esconde as entregues antigas), sem cair para outra e sem teto de idade (P35). **Corrigir:** o servidor calcula o diff (`diffHandover`) e grava uma linha de `handover_correction` por campo alterado, na mesma transação.
- **Turno sugerido (spec §6.2):** `suggestShift` escolhe o turno ativo cujo fim está mais próximo de agora (entre as ocorrências que começam ontem ou hoje: um turno que só começa amanhã não pode ter passagem e a data seria recusada); empate: o que já terminou, depois a ordem do setor.
- **Histórico `/passagens`:** uma consulta SQL (`generate_series` × turnos ativos de setores ativos, `NOT EXISTS`, `UNION ALL` com as passagens reais), paginada por linhas (50). Situações `awaiting`, `confirmed`, `unconfirmed` e `missing`, mais o selo "Corrigida"; passagem já entregue de turno depois desativado continua no histórico (só os pares "sem passagem" exigem turno ativo). "Sem passagem" só existe para pares já encerrados e a partir do dia em que o turno foi criado (P34).
- **Setor do admin:** `?setor=` na URL e o cookie `closery_setor`, gravado só pela Server Action `chooseSectorAction` e lido dentro de `<Suspense>`; "Todos os setores" (só no histórico) não grava o cookie.

### Como ficou implementado (Fase 4)

- **Portão em três camadas, de novo.** (1) `appPagesAuth.test.ts` passa a guardar 15 páginas (as de `solicitacoes/` e a interceptada `@detalhe/(.)solicitacoes/[id]`) e tem uma lista fechada `NULL_SLOT_PAGES` (`@detalhe/page.tsx` e `@detalhe/[...catchAll]/page.tsx`): páginas de slot que só devolvem `null` (o teste `rendersNothing` confere); uma página nula fora da lista reprova. (2) `MIN_APP_ACTION_FILES` sobe para 3: `solicitacoes/actions.ts` chama `requireUser()` na primeira instrução de cada função e passa pelo `runAction`. (3) O domínio revalida escopo de setor, setor ativo, destino ativo, item de estoque ativo do setor, passagem de origem não confirmada, status esperado e limites.
- **Quem pode o quê:** criar, mover, cancelar e comentar = qualquer pessoa do setor e o admin; apagar comentário = só o autor, só o próprio, nunca o motivo de cancelamento (nem o admin apaga o de outra pessoa). Operador que monta a URL ou a action de outro setor recebe `NOT_FOUND` ("não encontrada"), nunca "sem permissão". Setor inativo: toda escrita devolve `SECTOR_INACTIVE` e a tela só lê.
- **Escrita serializa com a desativação do setor:** toda escrita lê o setor com `FOR SHARE` dentro da transação (`lockSectorShare`), o mesmo padrão da Fase 2 (`library-docs.md §5`).

### Como ficou implementado (Fase 5)

- **Portão em quatro camadas.** (1) `appPagesAuth.test.ts` passa a guardar 16 páginas (a de `/dashboard` entra). (2) Nenhuma Server Action nova (`chooseSectorAction` só ganhou o campo `query`). (3) **Todo `route.ts` fora da lista fechada** `PUBLIC_ROUTE_HANDLERS` (`api/auth/[...all]` e `api/health`) exporta só `GET` e chama `requireUser()`/`requireAdmin()` como primeira instrução, sem `"use cache"`: guarda `src/app/routeHandlersAuth.test.ts`. O `/api` não passa pelo proxy, então o handler se autentica sozinho. (4) O domínio não confia na tela: cada função de `features/dashboard/*` refaz o escopo com `sectorScopeOf`, exige setor ativo e ignora o `?setor=` do operador (que vê o próprio setor, no dashboard e no CSV).
- **Escopo único.** `resolveDashboardScope` (por cima de `resolveScreenSector`) resolve setor e período para a página e para o CSV; o padrão do admin é o setor do cookie (ou o primeiro ativo) e "Todos os setores" só com `?setor=todos`.
- **GET nunca escreve.** Nenhuma função da fase faz `INSERT`/`UPDATE`/`DELETE`; o dashboard nunca toca `handover`, `handover_item` ou `handover_correction`.
- **Período.** `?periodo=7|30|intervalo&de=&ate=`, no calendário de São Paulo, máximo de 93 dias, com o mesmo `parseHistoryPeriod` do histórico; o período anterior são os N dias imediatamente antes. O rótulo (`últimos 7 dias · 14–20 nov`) é `formatPeriodLabel`, texto sobre texto ISO, sem `Date`.
- **Todo número é um link** (D-F5-3) para a lista que conta exatamente aquilo, gerado por `features/dashboard/links.ts`; os filtros que faltavam nasceram na fase: em `/passagens` as situações `entregues` e `esperadas` e o `item=`; em `/solicitacoes` `status=`, `parada=1`, `entrega=` (com `entrega_de`/`entrega_ate`) e `item=`. Teste de paridade: número × total da lista.
- **Blocos independentes.** A página é síncrona com uma `<Suspense>` externa (sessão e `searchParams`); cada bloco fica num `catchError` (`next/error`) com `key` do período e do setor e, dentro, a sua `<Suspense>` com esqueleto: um bloco que quebra não derruba os outros. `(app)/error.tsx` e `(app)/not-found.tsx` (P19) mantêm o shell.

## 8. Dados pessoais (LGPD) · 🟢 baseline

- O sistema guarda **nome e e-mail de funcionários**, **autoria de passagens** e **comentários**.
  Coletar só o necessário; nada de documento pessoal (CPF, RG) sem motivo explícito.
- **Nenhum dado real** da planilha original (nomes) entra em commit, seed, teste ou
  fixture — só dados fictícios.
- **Sem upload de arquivos** no MVP (D10) — nenhum armazenamento de mídia.
- **Página de privacidade pública** (`/privacidade`, Fase 6): diz o que fica guardado (nome, e-mail,
  senha e passkeys, passagens e comentários com autoria, o IP e o navegador de cada acesso, relatórios
  de erro limpos), para quê, quem vê, onde fica (Vercel e Neon com o processamento em São Paulo, Sentry
  fora do Brasil), por quanto tempo (conta desativada, nunca apagada) e como pedir ajuda (o
  administrador do setor). O texto mora em `src/features/privacy/privacyContent.ts` e é **rascunho**
  (`PRIVACY_DRAFT = true`, com alerta visível) até o dono e a empresa aprovarem (C6-5); a troca para
  `false` é um PR curto depois da aprovação (runbook, passo B12). Cada frase só afirma o que a
  configuração garante: as afirmações de região dependem de `gru1` e do projeto Neon em `sa-east-1`.
  O link `Privacidade e seus dados` aparece em `/entrar`, no convite válido e em `/conta`.

## 9. Rotas · 🟢 rotas das Fases 1 a 6 prontas (as seguintes entram a cada marco)

| Rota | O que é | Status |
|---|---|---|
| `/entrar` | login: e-mail e senha, passkey (autofill e botão), Google/Facebook se habilitados. Pública | ✅ Fase 1 |
| `/convite/[token]` | convite (válido, expirado, usado, cancelado, inexistente) + cadastro; `armInvite` grava o cookie. Pública | ✅ Fase 1 |
| `/redefinir-senha` | criar a senha nova com o link do administrador (`#token=` no fragmento; sem fragmento mostra "Link incompleto"). Estática e pública; `Referrer-Policy: no-referrer` | ✅ Fase 6 |
| `/bem-vindo` | oferta de passkey logo depois do cadastro | ✅ Fase 1 |
| `/` | Início: saudação com a data, "Passagem para confirmar" (a mais recente entregue do setor, para quem não a entregou), "Convide sua equipe" (só no primeiro acesso do admin; "Agora não" grava um cookie), "Passagem do meu turno" na cor do setor (começar ou continuar, com a barra do turno; entregue ou confirmada, com o bloco de status e os avatares) e o cartão "Solicitações" (abertas, paradas e as paradas há mais tempo); o admin escolhe o setor no seletor deslizante (`?setor=`) | ✅ Fases 3 e 4 · visual novo 2026-11-27 |
| `/conta` | passkeys (criar e remover) e "Sair" | ✅ Fase 1 |
| `/admin` | Administração: cinco cartões (setores, turnos, itens, destinos, equipe) com as contagens de ativos e pendentes; operador vê "Página não encontrada" | ✅ Fase 2 |
| `/admin/setores` | setores: criar, renomear, desativar e reativar (bloqueia com pessoas ou convites). Admin | ✅ Fase 2 |
| `/admin/turnos` | turnos por setor (`?setor=`): horário que pode passar da meia-noite, aviso de sobreposição, ordem por botões. Admin | ✅ Fase 2 |
| `/admin/itens` | itens por setor (`?setor=`): unidade por escolha com "Outro", tipo controle ou estoque, ordem por botões. Admin | ✅ Fase 2 |
| `/admin/destinos` | destinos de solicitação (valem para todos os setores). Admin | ✅ Fase 2 |
| `/admin/equipe` | pessoas (papel, setor, desativar) e convites (gerar, copiar ou compartilhar, cancelar); `?pagina=` pagina as pessoas e `?convites=` os convites pendentes. Admin | ✅ Fase 2 |
| `/passagens` | histórico de passagens, do dia mais recente ao mais antigo: filtros na URL (`periodo`, `de`, `ate`, `turno`, `situacao` (`todas`, `entregues`, `esperadas`, `aguardando`, `confirmada`, `nao-confirmada`, `sem-passagem`, `corrigida`), `item`, `setor`, `pagina`), situação de cada turno (aguardando, confirmada, não confirmada, sem passagem) e selo "Corrigida". Admin escolhe o setor ou "Todos os setores" | ✅ Fase 3 |
| `/passagens/nova` | formulário da passagem (`?turno=&data=&setor=`): salvamento automático, contadores −/+, a seção "Solicitações abertas" (as abertas de agora, com "Nova solicitação" ligada à passagem) e "Entregar turno". Já entregue ou confirmada redireciona para o resumo | ✅ Fases 3 e 4 |
| `/passagens/[id]` | resumo na ordem do briefing (com a seção "Solicitações abertas", as abertas na entrega, logo depois de "Fica para o próximo turno"), "Confirmar recebimento" e correções; `?editar=1` abre o formulário de edição (entregue) ou de correção com motivo (confirmada, só admin). Outro setor ou id inexistente: "Página não encontrada" | ✅ Fases 3 e 4 |
| `/solicitacoes` | solicitações do setor em três visões: Quadro (3 colunas lado a lado, com contagem do servidor, "Carregar mais" e arrastar entre colunas com "Desfazer"), Lista (4 grupos; padrão no celular) e Tabela (20 por página, numerada); `?visao=quadro\|lista\|tabela`, filtros na URL (`destino`, `periodo`, `de`, `ate`, `criador`, `busca`, `status`, `parada`, `entrega`, `entrega_de`, `entrega_ate`, `item`, `setor`, `pagina`, `mais_<status>`). A busca fica sempre visível e os demais filtros num sheet, aplicados na hora (a URL é a fonte; pílulas removíveis no desktop). "Nova solicitação" abre um diálogo; "Mover para …" (ou o arrasto, só com ponteiro fino) muda o status com o cartão trocando de coluna antes da resposta. Admin escolhe o setor ou "Todos os setores" | ✅ Fase 4 · ✏️ refeita na E (2026-12-02) |
| `/solicitacoes/[id]` | página completa da solicitação (propriedades, itens, ações de status, "Cancelar solicitação" com motivo, linha do tempo e comentários; `?comentarios=50..500`). Outro setor ou id inexistente: "Página não encontrada" | ✅ Fase 4 |
| slot `@detalhe` (não é URL) | o detalhe rápido: clicar numa solicitação a partir de qualquer tela (Quadro, Lista, Tabela, formulário e resumo da passagem, Início) abre `/solicitacoes/[id]` num Sheet sobre a tela de baixo (rota interceptada `@detalhe/(.)solicitacoes/[id]`); recarregar ou abrir o link direto mostra a página completa | ✅ Fase 4 |
| `/privacidade` | privacidade e seus dados: o que fica guardado, para quê, quem vê, onde fica, por quanto tempo e a quem pedir ajuda; alerta de rascunho enquanto `PRIVACY_DRAFT`. Estática (○ no build), fora de `(app)` e de `(auth)`. Pública | ✅ Fase 6 |
| `/robots.txt` | `Disallow: /` para todos os buscadores (`src/app/robots.ts`); o `noindex` também vai no cabeçalho `X-Robots-Tag` e na meta `robots` do layout raiz. Estática. Pública | ✅ Fase 6 |
| `/api/auth/[...all]` | handler do Better Auth. Pública | ✅ Fase 1 |
| `/api/health` | `GET` — `select 1` dentro de transação; `200 {status:"ok"}` ou `503 {status:"error"}` sem detalhe (o erro vai só para o log). Pública | ✅ 2026-11-20 |
| `/dashboard` | dashboard de todos os papéis: período (`periodo`, `de`, `ate`) no topo, quatro blocos (Passagens com o anel de 4 fatias, Controles com um `metric-card` por item, Estoque com a última contagem e a linha do período, Solicitações com abertas, paradas, entregues e tempo até a entrega por destino) e "Exportar CSV"; todo número é um link para a lista filtrada. Operador vê o próprio setor; admin escolhe o setor ou "Todos os setores" (`setor`) | ✅ Fase 5 |
| `/api/dashboard/export` | `GET` autenticado (`requireUser` na primeira instrução): CSV das passagens do período e do escopo da tela (`periodo`, `de`, `ate`, `setor`); UTF-8 com BOM, `;`, CRLF, sem injeção de fórmula; `404` sem setor e `413` acima de 10.000 linhas; sem sessão redireciona para `/entrar` (307) | ✅ Fase 5 |

Rotas públicas: `/entrar`, `/convite/[token]`, `/redefinir-senha`, `/privacidade`, `/api/auth/*` e `/api/health`. Todo o resto exige sessão (`src/proxy.ts` + `requireUser()`).

## 10. Log de evolução (ADR leve)

### 2026-11-20 — Scaffold e stack

- **Decisão:** Next.js 16 (App Router) único para front e back; shadcn `base-nova` (Base UI);
  Neon + Drizzle com driver `neon-http`; Bun; Biome. React Compiler e Cache Components ligados
  (padrão do `create-next-app` 16.4).
- **Por quê:** projeto pequeno — um app só elimina a camada de API separada que o klauve tem.
  Drizzle e Base UI repetem o que já se conhece do klauve. `neon-http` dispensa pool em serverless.
- **Trade-off aceito:** sem transação interativa no `neon-http` (usar `db.batch`). Reavaliar se um
  fluxo exigir.
- **Atualização (D18, 2026-11-20):** o brainstorm desenhou fluxos que leem e decidem dentro da
  transação; o trade-off do `neon-http` deixou de ser aceitável. Troca para `neon-serverless`
  + PGlite nos testes.
- **Correções no scaffold:** a fonte do shadcn lia `--font-sans`, mas o layout definia
  `--font-geist-sans` (variável circular → fonte padrão do navegador) — o layout passou a definir
  `--font-sans`. `lang` do HTML → `pt-BR`. Página inicial do template (cores cruas) trocada por um
  placeholder com tokens.

### 2026-11-20 — Neon ligado (D18 atualizada)

- **Decisão:** driver `pg` + `Pool` + `attachDatabasePool` em vez de `neon-serverless`.
- **Por quê:** a skill oficial do Neon (`neon-postgres`, plugin instalado pelo `neon init`) indica
  `node-postgres` com `attachDatabasePool` para Vercel Fluid compute; `@neondatabase/serverless`
  fica para edge/serverless sem pool reutilizável (ex.: Netlify). Os dois têm transação
  interativa, então nada do design muda. `@neondatabase/serverless` removido.
- **Env:** `.env.local` preenchido pelo dono (a CLI `neon` falhou no login — sessão expirada —,
  então `neon init`/`neon deploy` não rodaram; não existe `neon.ts`). `sslmode` trocado de
  `require` para `verify-full`.
- **Verificado:** `check-types` e `lint` limpos, `build` verde (`/api/health` dinâmica), app em
  produção respondendo `200` com o banco (874 ms na primeira conexão, ~25 ms com o pool aberto) e `503` sem detalhe com o
  banco inacessível; URLs com pooler e direta conectam com `verify-full`.
- **Branch de desenvolvimento (mesmo dia):** o dono criou uma branch de dev no Neon; o `.env.local`
  passou a apontar para ela (URL direta derivada da com pooler, sem o `-pooler`), com as URLs de
  produção **comentadas** no arquivo até irem para a Vercel. Channel binding ligado no pool.
  Verificado de novo: as duas URLs da branch conectam com `verify-full` + channel binding; `build`
  verde; `/api/health` 200 (168 ms na primeira conexão, 22 ms com o pool aberto).

### 2026-11-20 — Fase 0 + Fase 1: fundação de testes e acesso

- **Decisão:** Vitest 5 com dois projects (`node` para domínio e servidor, `dom` para componentes) e PGlite com as migrações reais (dump migrado uma vez por execução); Playwright com o app em `next build` + `next start` sobre PGlite servido por pglite-socket. Better Auth 1.7.27 com cadastro só por convite (cookie `closery_invite` + hook `user.create.before` que consome o convite com `UPDATE … RETURNING`), e-mail e senha, passkey e Google/Facebook condicionais ao env; papéis `admin`/`operator` escopados por setor no servidor.
- **Por quê:** o domínio recebe `db` por parâmetro, então os mesmos testes valem com PGlite e com `pg`; o convite consumido no banco é atômico e não depende de estado da aplicação; ler a sessão fresca do banco faz a desativação valer na hora (spec §4.1).
- **Trade-offs aceitos:** (1) PGlite tem uma conexão só e serializa tudo, então os testes provam lógica, SQL e constraints, **não** corrida; a atomicidade vem do `UPDATE … RETURNING` e é revisada na forma da query. (2) Sem `cookieCache`: uma ida ao banco por requisição em troca de desativação imediata. (3) O E2E compila e sobe o app de produção (cerca de 1 min), por isso o rate limit está ligado (cadastro: 10 por 60 s por IP) e cada teste usa um IP próprio. (4) Apple fica para a Fase 6 (P6); Google sem credenciais (P10), então o login social não tem teste ao vivo (checklist manual da spec §12).
- **Desvios e detalhes registrados:** (a) `/entrar` mostra o formulário de e-mail primeiro, e não a passkey como na spec §4.3: o autofill de passkey vive no campo de e-mail, então a passkey continua sendo a primeira oferta. (b) As tabelas do Better Auth usam `timestamp` sem fuso (fiel à CLI); o Drizzle grava `toISOString()` e lê como UTC, então não há deslocamento por fuso do processo. (c) `/admin` para operador responde 200 com "Página não encontrada" (streaming), não 404 de status. (d) `Db = PgDatabase<PgQueryResultHKT, Schema>`: a união `NodePgDatabase | PgliteDatabase` quebra `.returning({ … })`. (e) jsdom 28 (o 31 exige Node ≥ 22.22.2) e `package.json` com `"type": "module"`. (f) `check-types` = `next typegen && tsc --noEmit` e `.gitattributes` com LF.
- **Verificado:** `check-types`, `lint`, `test`, `test:e2e` (7 passed) e `build` verdes.

### 2026-11-21 — Fase 2: cadastros e equipe

- **Decisão:** seis telas em `/admin` (visão geral, setores, turnos, itens, destinos, equipe). Regra de negócio em funções de domínio que recebem `db` e `now` e devolvem `AdminResult`; lógica pura (nome, horário, sobreposição, unidade, paginação, reordenação) em módulos sem I/O; Server Action fina por página (`requireAdmin` → `runAdminAction`). Nada se apaga (só desativa); nome único sem diferença de caixa por índice em `lower(name)`; turnos avisam sobreposição (inclusive à meia-noite) sem bloquear; ordem de turnos e itens por botões ↑ ↓; unidade do item por escolha com "Outro"; desativar setor com gente é bloqueado; equipe com papel, setor, desativação e convites com link. Migração `0002_fase2_cadastros` (tabelas `shift`, `item`, `destination`, índices `lower(name)`, CHECKs de papel, tipo e horário).
- **Por quê:** a passagem de turno (Fase 3) precisa de setores, turnos e itens para escolher, e de um administrador que consiga gerir a equipe sem mexer no banco. Desativar em vez de apagar preserva o histórico das passagens futuras; bloquear a desativação de setor evita operador num setor inativo e convite órfão; o aviso (e não bloqueio) de sobreposição segue a spec §5.
- **Trade-offs aceitos:** (1) PGlite não prova concorrência: o "último admin" (`FOR UPDATE`) e o nome repetido (índice único) são garantidos no SQL e provados em sequência. (2) Lista em linhas, não tabela, para funcionar no celular. (3) ↑ ↓ andam entre ativos e inativos; se incomodar na Fase 3, mover só entre ativos. (4) Mudar papel ou setor não encerra sessões (só desativar encerra). (5) A sobreposição de turnos lê até 200 turnos ativos do setor. (6) O ator não é revalidado dentro da transação: um admin desativado milissegundos antes ainda pode concluir uma ação em curso (limite aceito).
- **Desvios e detalhes registrados:** (a) "mudar papel" e "mudar setor" viraram uma ação `updatePerson` ("Editar"): uma transação evita o estado "operador sem setor". (b) A linha da própria conta do admin não tem botões (botão que sempre falha é atrito); a regra continua no servidor. (c) Formulários controlados chamam a action com objeto tipado, em vez de `useActionState`, para a pessoa não perder o que digitou quando o servidor recusa. (d) O Drizzle 0.45 embrulha o erro do driver: SQLSTATE e nome do índice ficam em `error.cause`. (e) `time` volta como `"HH:mm:ss"`. (f) `db.select({ … })` sem `.from()` não executa nesta versão do Drizzle; a visão geral seleciona de uma tabela de uma linha (`values (1)`) com subconsultas `count(*)`. (g) Verificado no branch de dev do Neon: collation `C.UTF-8` e `lower('ÁGUA') = lower('água')`, então "Água" e "ÁGUA" colidem em produção como no PGlite.
- **Verificado:** `check-types`, `lint`, `test`, `test:e2e` (13 passed) e `build` verdes. P11 e P18 resolvidas; P23 (editar o nome de uma pessoa) e P24 (ordem alfabética ignora acento) registradas.

### 2026-11-21 — Fase 3: passagem de turno

- **Decisão:** a passagem de ponta a ponta — rascunho com salvamento automático, entregar, receber (confirmar), corrigir com motivo e histórico — em `/`, `/passagens`, `/passagens/nova` e `/passagens/[id]`. Regra de negócio em `src/features/handovers/*` (funções que recebem `db` e `now` e devolvem `AdminResult`); lógica pura (fuso, dia operacional, turno sugerido, quantidade, permissões, diff, filtros) sem I/O; Server Actions finas em `src/app/(app)/passagens/actions.ts` sobre o `runHandoverAction`, irmão do `runAdminAction` que **não** revalida no salvamento automático. Migração `0003_fase3_passagem` (`handover`, `handover_item`, `handover_correction`). Decisões do dono: solicitações ficam para a Fase 4; trocar turno ou data abre o rascunho daquele turno e dia; o admin escolhe o setor na tela (URL + cookie).
- **Por quê:** a passagem tem de ser mais rápida no sistema do que na planilha (regra de ouro): o formulário abre pronto (turno e dia sugeridos, números em `0`), salva sozinho e entrega com um toque; quem recebe lê o resumo na ordem do briefing e confirma com outro toque. Confirmada não muda em silêncio (D13): o servidor calcula o diff e grava o rastro, nunca o cliente. O histórico de "sem passagem" é uma consulta SQL, nunca subtração em JS.
- **Trade-offs aceitos:** (1) O PGlite não prova concorrência: a atomicidade (entregar, confirmar, corrigir) vai no SQL com `UPDATE … WHERE status = …` e `FOR UPDATE`, provada em sequência. (2) Dois operadores no mesmo rascunho: o último a salvar vence por campo, sem aviso (P36). (3) "Sem passagem" usa os horários atuais do turno e some quando o turno é desativado (P34). (4) O cartão "Passagem para confirmar" não tem teto de idade (P35). (5) O runner novo duplica cerca de 25 linhas do `runAdminAction` em troca de não mexer na Fase 2 junto de uma feature (P33). (6) O E2E usa um turno 00:00–23:59 e a data de hoje em São Paulo na URL para não depender do relógio.
- **Desvios e detalhes registrados:** (a) o histórico pagina por linhas (50), não por dia: com filtros uma página de "dias" ficaria vazia ou desigual, e a ordem já agrupa por dia. (b) A leitura SQL seleciona colunas tipadas com `sql<string>` sobre um CTE (sem `db.execute`) e `timestamptz` cru volta como texto nos dois drivers: `.mapWith(handover.deliveredAt)` devolve `Date`. (c) O Next mantém a página anterior escondida ao navegar: no Playwright o texto escondido também casa, e o modo estrito reprova (use `.filter({ visible: true })`). (d) O cookie do setor só é gravado por Server Action; o `proxy.ts` não grava (o Next pré-carrega cada link de setor e o cookie viraria o último setor pré-carregado).
- **Verificado:** `check-types`, `lint`, `test`, `test:e2e` (19 passed: 7 de acesso, 6 de cadastros e 6 de passagem) e `build` verdes. P26 e P27 resolvidas; P33 a P36 registradas.

### 2026-11-24 — Fase 4: solicitações

- **Decisão:** as solicitações de ponta a ponta — criar sem digitar o que se escolhe (destino da lista ou "Outro", itens de estoque com quantidade), acompanhar no Quadro (três colunas com a contagem do servidor e "Carregar mais"), na Lista (quatro grupos; padrão no celular) e na Tabela (paginada), mover o status com o cartão trocando de coluna antes da resposta (`useOptimistic`), cancelar com motivo, comentar e apagar o próprio comentário; detalhe rápido num Sheet (rota interceptada) ou na página completa. A passagem mostra "Solicitações abertas": no formulário do rascunho as de agora (com "Nova solicitação" ligada à passagem) e no resumo as que estavam abertas **no instante da entrega**. Regra de negócio em `src/features/requests/*` (funções que recebem `db` e `now` e devolvem `AdminResult`; lógica pura sem I/O); Server Actions em `src/app/(app)/solicitacoes/actions.ts` sobre o **runner único** `runAction`. Migração `0004_fase4_solicitacoes` (`request`, `request_item`, `request_status_event`, `request_comment`). Decisões do dono: solicitação não se edita (D-F4-1); o resumo mostra as abertas na entrega (D-F4-2); P33, P40, P29 e P37 se resolvem antes, cada uma no seu commit (D-F4-3).
- **Por quê:** quem passa o turno precisa registrar o pedido sem digitar o que já está cadastrado, e quem recebe precisa saber em segundos o que está parado e o que estava aberto quando o colega entregou. Cada mudança de status vira um evento (de, para, quem, quando) na mesma transação do `UPDATE`, então o dashboard da Fase 5 conta abertas, paradas e tempo até a entrega sem reconstruir nada. O cartão que muda de coluna na hora é a regra de ouro aplicada ao quadro: mover não pode esperar a ida e volta.
- **Trade-offs aceitos:** (1) O PGlite não prova concorrência: a transição é `UPDATE … WHERE status = <visto>` com conferência de linhas e o teste prova a invariante em sequência (dois "Mover" com o mesmo `from`, cancelar duas vezes). (2) O detalhe rápido depende do cabeçalho `next-url`: um CDN que o descarte abre a página completa, sem perder nada (P44). (3) Trocar de setor em `/solicitacoes` perde os filtros da URL (P45). (4) Um cartão movido para uma coluna aberta e truncada só aparece depois da revalidação (P46). (5) O X só com ícone do `EditDialog` continua sem tooltip (P47; os diálogos e o Sheet da Fase 4 usam botão com texto). (6) Sem editar solicitação: erro de digitação se corrige por comentário ou cancelando.
- **Desvios e detalhes registrados:** (a) `request_status_event.seq` (identity `ALWAYS`) dá a ordem total dos eventos; `changed_at` empata o tempo todo (criação e primeiro movimento com o mesmo `now`) e o `id` é uuid aleatório (verificado: o desempate por `id` errou o status em 26 de 50 execuções). (b) O teto de 99.999 da quantidade fica no domínio, não no banco (mudar o teto não exige migração), como na passagem. (c) `request_item.item_unit_snapshot` acrescenta a unidade ao snapshot da spec §9: "12 rolos" precisa da unidade da época. (d) O slot `@detalhe` precisa de `default.tsx`, de `page.tsx` (rota `/`) e de `[...catchAll]/page.tsx` que só devolvem `null`: sem as duas páginas nulas o Sheet fica aberto sobre a tela seguinte numa navegação no cliente; e **não** existe `(app)/default.tsx` (uma URL desconhecida viraria página em branco em vez do 404). (e) A página completa (↗, "Abrir página completa") é `<a href>` comum: um `<Link>` para a mesma URL seria interceptado de novo. (f) A busca usa `translate(lower(…))` + `ILIKE` com escape, sem extensão `unaccent`, com teste de paridade contra `foldForSearch`. (g) A Tabela não aplica a janela de 30 dias (é onde se procura o antigo). (h) O status na entrega vem de `DISTINCT ON (request_id)` sobre os eventos com `changed_at ≤ delivered_at`; o filtro "aberta" fica fora do `DISTINCT ON`, e dias e "parada" contam do evento daquele instante, nunca de `request.status_changed_at`. (i) Ligar uma solicitação a uma passagem **confirmada** é recusado (`HANDOVER_LOCKED`); a entregue aceita (só liga, não escreve em `handover`). (j) `runAdminAction` e `runHandoverAction` continuam existindo como embrulhos finos do `runAction` (P33); `firstValue`, o harness de migração, `runInTransaction` e `ensureHandover` saíram para módulos próprios (P40).
- **Verificado:** `check-types`, `lint`, `test`, `build` e `test:e2e` (28 passed: 7 de acesso, 6 de cadastros, 6 de passagem e 9 de solicitações) verdes. P29, P33, P37 e P40 resolvidas; P44 a P47 registradas.

### 2026-11-25 — Fase 5: dashboard

- **Decisão:** o dashboard (`/dashboard`) e o CSV (`GET /api/dashboard/export`) de ponta a ponta, só leitura e sem migração. Quatro blocos com período (últimos 7 dias, últimos 30 dias ou intervalo de até 93 dias no calendário de São Paulo) e comparação com o período anterior: **Passagens** (esperadas, entregues, confirmadas, aguardando recebimento, não confirmadas e sem passagem, com o `spending-ring` de 4 fatias), **Controles** (um `metric-card` por item: total, média por turno, variação, um segmento por turno), **Estoque** (última contagem com data e turno e a linha do período, pelo `chart` do shadcn) e **Solicitações** (abertas e paradas agora, entregues no período, tempo até a entrega por destino, quantidade pedida por item). Todo número é um link para a lista filtrada que conta exatamente aquilo. Regra de negócio em `src/features/dashboard/*` (`server-only`; funções que recebem `db`, o escopo e, quando o tempo importa, `now`; agregação toda no SQL); lógica pura (período, variação, duração, CSV, links) sem I/O; componentes em `src/components/dashboard/*` e `src/components/kokonutui/*`. Decisões do dono: P48 (refatorações, só em commits de refatoração), P45, P13 e P19 (correções com teste) se resolvem antes (D-F5-1); o anel tem 4 fatias (D-F5-2); todo número é clicável e os filtros que faltavam nascem na fase (D-F5-3). Decisões do controlador: C-1 (filtro `item=` em `/passagens`), C-2 (Solicitações sem anel), C-3 (um segmento por turno, sem "Outros turnos"), C-4 (turno e item inativos escolhidos pela URL aparecem no formulário), C-5 (`react-is` 19.3.0 junto do recharts), C-6 (os números do mundo do critério são conferidos por um teste próprio) e C-7 (plano autocontido).
- **Por quê:** o dono quer ver, sem abrir a planilha, quantas passagens saíram, quantas faltaram, quanto de cada item passou por turno e o que está parado. Um número que não abre a lista que o gerou não é auditável; por isso número e lista saem da mesma fonte SQL e há teste de paridade entre os dois. O oráculo do critério de pronto (spec §12) é JS sobre leitores crus do banco, nunca a mesma SQL do painel, para provar também a geração dos pares, o fim do turno e o "aguardando".
- **Trade-offs aceitos:** (1) "Sem passagem" herda a definição do histórico (P34). (2) Item que muda de unidade ou de tipo no período não é tratado (P53). (3) O erro do detalhe rápido aparece fora do Sheet, porque `(app)/error.tsx` também cobre o slot `@detalhe` (P54). (4) Os helpers do E2E ficaram repetidos (P55). (5) O filtro de destino cai com mais de 200 destinos (P56). (6) Nenhum índice novo: só sob medição no Neon (P57). (7) A cor das situações do anel não separa em daltonismo; a identidade fica no ícone e no texto (P58). (8) O CSV se monta em memória, com teto de 10.000 linhas (P59). (9) Do 5º turno em diante os segmentos dividem a cor neutra (`foreground`), cada um com a própria linha, o próprio total e o próprio link; não existe um "Outros turnos" agregado.
- **Desvio registrado da spec §8 (C-2, decisão do controlador):** a spec pede `spending-ring` "para parte-do-todo (até 4 fatias + Outros)" no bloco Solicitações. O plano **não** põe anel ali: a "quantidade pedida por item" mistura unidades (rolos, peças), e somar ou fatiar "12 rolos" com "30 peças" violaria a regra de quantidade com unidade declarada; um "Outros" também não teria lista que o conte exatamente (D-F5-3). Fica uma lista de números com unidade, ordenada por número de solicitações (comparável entre unidades), com teto de 12 e "Mostrando … de …". O `spending-ring` fica no bloco Passagens e o `metric-card` nos Controles, então a D17 continua atendida. O desvio também vai no corpo do PR.
- **Desvios e detalhes registrados:** (a) `--chart-5` passou a valer `--foreground` em cada tema (P13): "Outros" e o 5º turno em diante usam `foreground` direto (contraste 19,79 no claro e 17,16 no escuro; ΔE mínimo 20,6 nas quatro visões), porque `muted-foreground` reprova o ΔE em tritanopia; nenhum componente usa `chart-5` (o guarda de paleta reprova). (b) As fatias do anel usam o `-foreground` do token do selo de cada situação (o fundo pastel do selo não passa 3:1 sobre o card). (c) O React Compiler desiste em silêncio do `spending-ring` cru do KokonutUI (default param lendo ref, auto-referência em `useCallback`, `let` reatribuído em `useMemo`): o componente adaptado corrige as três causas e o `scripts/rc-check.mjs` (`bun scripts/rc-check.mjs <arquivos>`) confere que os arquivos adaptados compilam. (d) `react-is` 19.3.0 fixado com o recharts no mesmo commit: o içado pelo Bun é o 17.0.2 do `pretty-format`, que satisfaz o peer mas não reconhece elementos do React 19. (e) `GET /api/dashboard/export` fica fora de `(app)` (um `route.ts` ao lado de `page.tsx` quebra o build, e um subcaminho de `(app)` convive mal com o slot `@detalhe/[...catchAll]`); `new Headers()` lança com caractere acima de 255 em `filename=`, então o nome ASCII vai em `filename` e o UTF-8 em `filename*` (o navegador usa o `filename*`). (f) O BOM do CSV se prova em bytes (`arrayBuffer`), nunca por `res.text()`, que o remove. (g) `catchError` só limpa o erro quando muda o pathname (`?periodo=` e `?setor=` não mudam): a `key` do período e do setor fica no limite de cada bloco, e a `<Suspense>` do bloco mora dentro dele. (h) `requestFilterSql` passou a receber `now` (o filtro "parada" precisa dele) e a janela de 30 dias do Quadro e da Lista some também com filtro de entrega. (i) Média por turno = total ÷ passagens do período **que têm linha do item** (não deflaciona item criado ou desativado no meio). (j) A cor de cada turno é a posição dele no setor com os ativos primeiro, na ordem da tela de Turnos: turno ativo nunca perde a cor por causa de turnos aposentados.
- **Verificado:** `check-types`, `lint`, `test`, `build` e `test:e2e` (35 passed) verdes. P13, P19, P45 e P48 resolvidas; P53 a P61 registradas; P24 e P34 ganharam `Atualização`.

### 2026-11-26 — Fase 6: produção

- **Decisão:** o código fica pronto para o piloto de uma semana em produção, sem tocar produção nem serviço externo: `vercel.json` (`gru1`, Bun fixado na instalação, previews desligados), `engines.node` `22.x` (o mesmo major do CI), cabeçalhos de segurança em toda rota (`nosniff`, `Referrer-Policy`, `frame-ancestors 'none'` e `X-Frame-Options`, `Permissions-Policy` sem as passkeys, `X-Robots-Tag`) e `no-referrer` no convite e na redefinição, noindex em três camadas (`robots.ts`, meta e cabeçalho); erro inesperado registrado por um ponto só (`logServerError`: nome, SQLSTATE e digest, nunca a mensagem, a pilha nem os parâmetros do SQL); trava de host no `admin:invite` (`--confirmar-host`) e `db:hosts` para a migração; Better Auth endurecido (IP do rate limit explícito, P22; cookie do convite apagado no cadastro, P16; identificador da redefinição guardado com hash; sessões revogadas ao redefinir; logger que não imprime o erro cru); redefinição de senha por link gerado pelo administrador; Sentry sem DSN desligado e com `scrubEvent`; alvos de toque de 44 px com um guarda E2E (P12); `/privacidade` em rascunho; `scripts/smoke.mjs` e o runbook. **Nenhuma migração** na fase. Decisões do dono: D-F6-1 (só `*.vercel.app`), D-F6-2 (link do administrador, sem e-mail), D-F6-3 (Vercel Hobby), D-F6-4 (Neon Free), D-F6-5 (Sentry grátis). Decisões do controlador: C6-1 a C6-8.
- **Por quê:** a spec §13 pede produção e piloto; o dono escolheu custo zero e nenhum domínio próprio. Sem domínio não há e-mail transacional, então a recuperação de senha passa pelo administrador (D-F6-2, desvio da spec §4.3, que previa "Esqueci a senha" por e-mail; P8 continua bloqueada). O repositório é público e o serviço de erros fica fora do país: por isso o log e o evento do Sentry nunca levam dado de pessoa.
- **Trade-offs aceitos:** (1) Hobby é "personal or non-commercial", guarda logs por 1 hora e só faz rollback para o deploy anterior; Neon Free dá 100 CU-h por mês e restaura só 6 horas atrás (P65; a cópia diária do CSV do dashboard e a planilha em paralelo mitigam). (2) As passkeys ficam presas ao host `*.vercel.app`: trocar de domínio as invalida (P66). (3) **Sem CSP de scripts** e sem HSTS próprio: CSP com nonce obriga renderização dinâmica e derruba o shell estático e o prefetch parcial do `cacheComponents`; o HSTS a Vercel já envia em `*.vercel.app`; ficam `frame-ancestors` e `X-Frame-Options`, que não precisam de nonce (reavaliar com SRI e liberar `connect-src` do Sentry se houver CSP). (4) **O link de nova senha vale 24 horas** (`PASSWORD_RESET_TTL_MS`; 1 hora obrigaria o administrador a gerar de novo para quem lê no turno seguinte): risco residual do link no histórico do WhatsApp; mitigações: uso único, link novo derruba o anterior, desativar a conta derruba o link, sessões revogadas, hash no banco e token no fragmento da URL (nunca chega ao servidor); 8 horas é uma constante. A redefinição e a desativação **não** apagam passkeys: quem usar um link vazado pode criar uma passkey que sobrevive à troca de senha; o procedimento de conta tomada do runbook cobre isso (P77). (5) **Exceção à regra de `db.transaction()`:** o link é gravado pelo adapter do Better Auth, que não entra numa transação nossa; a ordem é a que falha fechado (apaga os links antigos antes de criar o novo). (6) **P75:** o log que o próprio Next imprime para erro não tratado de Server Component e de rota (`Failed query … params: …`) não passa pelo `logServerError` e fica 1 hora no log da Vercel; o piloto aceita e revê o log. A parte do roteador do `better-call` (Better Auth), que imprimia `# SERVER_ERROR: <erro>` com o SQL e os parâmetros quando a exceção não era `APIError`, foi fechada na rodada da revisão final (`onAPIError: { throw: true }` + o embrulho do `route.ts`); a P75 ficou só com o log do próprio Next. (7) **P76:** gerar o link de nova senha não grava quem, para quem nem quando; exige tabela de auditoria e migração, fora desta fase. (8) O Sentry fica fora do país e o `scrubEvent` só remove padrões conhecidos (P69); o SDK pesa +67 KB gzip no cliente e não há source maps sem token (P68). (9) O comportamento na Vercel só se confirma no primeiro deploy (P63) e o texto de `/privacidade` é rascunho até a empresa aprovar (P64).
- **Desvios registrados:** (a) `tunnelRoute` do Sentry não é usado (criaria rota; `route.ts` novo fora da lista fechada reprova o guarda). (b) `createPasswordResetLink` apaga antes de criar (o spike criava e depois apagava). (c) A linha da própria conta na Equipe ganhou "Nova senha": sem e-mail, o administrador que esqueceu a senha e ainda tem sessão por passkey se recupera sozinho. (d) A isenção do guarda de toque para link em frase é estrita (o spike isentava qualquer `<a>` inline fora de `p`, `li` e `label`). (e) O `browserSessionIntegration` do Sentry é removido no cliente (mandava um envelope por carga de página, com IP e navegador). (f) `scripts/smoke.mjs` fica em `.mjs` (pedido do plano) e as regras puras em `scripts/smokeChecks.mjs`, testadas. (g) `onAPIError: { throw: true }` no Better Auth + o embrulho de `GET` e `POST` em `src/app/api/auth/[...all]/route.ts` (`logServerError(error, "better-auth")` e 500 sem corpo), para o erro inesperado não sair pelo `console.error` do `better-call`. (h) O Sentry fica sem `BrowserTracing` e sem client reports (`sendClientReports: false`): só erros saem. (i) Três frases de `/privacidade` (o item 5 de "O que guardamos", o item 4 de "Onde ficam" e o contato, que passa a ser o administrador do sistema) e o controle `Voltar` mudaram depois da revisão final (texto ainda rascunho, P64). (j) O smoke ganhou timeout de 15 s, recusa `--local` fora de localhost, confere o `robots.txt` por linha e exige 3 segmentos no `x-vercel-id`.
- **Verificado:** `check-types`, `lint`, `test` (4488 testes em 324 arquivos), `build` (`○ /redefinir-senha`, `○ /privacidade`, `○ /robots.txt`, nenhuma rota de API nova) e `test:e2e` (44 passed) verdes; `bun run smoke http://localhost:3201 --local` contra o `next start` com banco inacessível: 7 OK, 1 FALHOU (`/api/health` 503, esperado), 2 PULADO. P16, P22 e P12 resolvidas; P62 a P80 registradas; P1, P6, P7, P8 e P10 ganharam `Atualização`. **Falta o go-live (Parte B):** `.context/runbook-producao.md`.

### 2026-11-27 — Visual novo do Início e do shell

- **Decisão:** recriar no código, pixel a pixel, o visual novo da tela Início e do app shell (sidebar e cabeçalho), a partir do handoff do Claude Design, e levar a paleta nova ao app inteiro. Spec em `docs/superpowers/specs/2026-11-27-visual-inicio-design.md` e plano em `docs/superpowers/plans/2026-11-27-visual-inicio.md` (Tasks 1 a 18).
  - Decisões do dono:
    - **D-V1, paleta global:** as cores, as fontes e o tema escuro padrão valem para todas as telas já nesta entrega. Só o Início e o shell mudam de layout; as outras telas recebem o layout novo nos handoffs delas.
    - **D-V2, Satoshi baixada no build:** `bun run fonts` (`scripts/fetchFonts.mjs`) baixa os pesos 500, 700 e 900 do Fontshare no `predev` e no `prebuild`, confere o SHA-256 de cada um e grava em `src/fonts/satoshi/`, fora do git. O app serve a fonte do próprio domínio, por `next/font/local` (`library-docs.md §17`).
    - **D-V3, cor numa coluna do setor:** `sector.color`, com uma paleta fechada de 5 cores, escolhida na criação e editável na tela Setores (§6, "Cor do setor").
    - **D-V4 a D-V6**, tomadas durante a verificação visual, estão em "Desvios registrados".
  - Decisões do controlador:
    - **C-V1, tokens e variantes no que já existe:** `globals.css`, variantes novas em `Button`, `Card` e `Badge`, e a sidebar do shadcn restilizada. Componente novo só onde não havia peça; nada de HTML do protótipo colado nem valor cru espalhado.
    - **C-V2, formas:** botões e selos em pílula no app inteiro. Os tamanhos grandes (48px), os cards de raio 32 e a tipografia display ficam no Início e no shell.
    - **C-V3, celular abaixo de 860px** no app inteiro: `--breakpoint-md: 53.75rem` e `MOBILE_BREAKPOINT = 860`.
    - **C-V4, tema:** escuro padrão, sem seguir o sistema, com a escolha guardada no navegador. O tema é próprio (`src/lib/theme.ts` e `useTheme`, com o script anti-flash no `<head>` do layout raiz), sem `next-themes` (`library-docs.md §18`).
    - **C-V5, avatares DiceBear `notionists` gerados no servidor** (`src/lib/avatar.ts`, `server-only`): a semente é o id do usuário, as versões são exatas e não há requisição a terceiros (`library-docs.md §19`).
    - **C-V6, "Agora não" do cartão de convite grava um cookie** (`closery-convite-dispensado`, por Server Action guardada), para o servidor saber e a tela não piscar.
    - **C-V7, sem teste de screenshot no CI:** a fidelidade é conferida na implementação, contra o protótipo renderizado.
    - **C-V8, um seletor de setor só:** o `SectorPicker` deslizante (`radiogroup`) em todas as telas que escolhem setor.
  - Na mesma branch entrou o **pack de correção do cartão "Passagem do meu turno"** (spec §6.4.1, Task 18): os estados entregue e confirmada ganharam um bloco de status de largura inteira e a linha de entrega com avatar (o `AvatarStack` novo, com quem entregou e quem confirmou), e o `MyShiftState` ganhou `deliveredById` e `confirmedById`.
  - Guardas novos: `src/app/rawColors.test.ts` (nenhum `.tsx` com hex cru nem classe de cor crua, a regra do `AGENTS.md` que não tinha teste) e `src/app/themeContrast.test.ts` (os pares de texto e fundo dos dois temas e dos cartões coloridos, com os blocos translúcidos compostos antes de medir).
- **Por quê:** o dono trouxe o handoff do Claude Design (`design_handoff_inicio`, fora do git) e pediu o Início e o shell iguais ao protótipo, com o escuro como padrão. A licença da Satoshi (ITF Free Font License) permite servir a fonte no próprio site, mas proíbe deixar os arquivos num repositório público; por isso a fonte é baixada no build e nunca entra no git, nem num artefato público do CI. A cor do setor virou coluna porque a regra do projeto é "a cor pertence à entidade e nunca é ciclada" (`ui-rules.md §4`): derivada da ordem, ela mudaria com a lista. A regra de ouro continua mandando: o Início segue a um toque de "Começar passagem" ou "Continuar passagem", e nada do visual novo deixa a passagem mais lenta.
- **Trade-offs aceitos:**
  1. As outras telas ficam na paleta nova com o layout antigo até os handoffs delas. O passe de legibilidade (Task 15) corrigiu só o que ficava ilegível ou quebrado. A fila das próximas branches está no roteiro (`.git/sdd/roadmap/roteiro.md`, fora do git: PRs B a G); as telas que nenhum handoff cobre estão na P82.
  2. O build depende do Fontshare: todo build e todo redeploy na Vercel baixam a fonte e conferem o SHA-256. Sem rede ou com o arquivo trocado, o build falha alto (P102; runbook B5, B17 e "Se algo der errado no meio").
  3. Cada avatar é um data URI de 12 a 38 KB (cerca de 16 KB na mediana), e ele sai no HTML e no payload RSC (P92).
  4. `ª` e `º` não existem na Satoshi e caem na Geist (P93).
  5. A faixa de 768 a 859px passou a ser celular em todas as telas (C-V3).
  6. Na paleta nova, `--muted` tem o valor de `--card`, e o `bg-muted` some dentro de cartão. Os casos de estado foram corrigidos; os de hover ficaram (P83).
  7. No claro, a borda dos campos (1,36:1) e o segmento marcado do seletor (1,32:1) ficam abaixo de 3:1, como no protótipo e nos campos de antes (P84 e P85). As setas do seletor trocam de setor a cada passo (P86).
  8. Sem teste de screenshot no CI (C-V7): a fonte renderiza diferente no Linux do CI e no Windows de desenvolvimento.
- **Desvios registrados:**
  - (a) **Tema próprio no lugar do `next-themes`** (a spec previa o `next-themes`; a C-V4 foi reescrita). O `<script>` que o `next-themes` 0.4.6 renderiza dentro de um componente client, acima dos `<Suspense>`, fazia o React 19 com Cache Components refazer no cliente os trechos dinâmicos; a cópia do servidor sobrava, e o conteúdo aparecia duplicado (8 cenários do E2E vermelhos; a causa foi provada num build de produção, com e sem o provider). O tema próprio tem o mesmo comportamento.
  - (b) **Sem `disableTransitionOnChange`** (dono): o knob do switch desliza, e as cores com transição também mudam devagar na troca de tema.
  - (c) **D-V4, "Todos" no seletor:** o rótulo visível da última opção do admin é "Todos", porque com 5 opções cada segmento tem 104px e "Todos os setores" truncava. O `aria-label` continua "Todos os setores", que contém o texto visível (WCAG 2.5.3). Com mais de 4 opções, o trilho rola só na horizontal até a opção marcada, sem tocar a rolagem da janela.
  - (d) **D-V5, selos sem ícone no cartão de Solicitações do Início**, como no protótipo (`showIcon={false}` e `badgeIcons={false}`). A PD-E19 (2026-12-01) estendeu a exceção às duas seções de solicitações da passagem (a do formulário e a do resumo). As outras telas mantêm o ícone, e o status continua sempre com texto.
  - (e) **D-V6, hover da linha como no protótipo:** no hover da linha de solicitação, o selo neutro ("Solicitada") se funde ao fundo da linha. Fica assim.
  - (f) **`--destructive` ajustado para AA** (dono). A spec mantinha o valor, mas o fundo novo derrubou o texto de erro e o botão destrutivo para 3,55 a 4,23:1, e o primeiro ajuste (`#d60000` e `#ff8a8a`) ainda deixava o botão sobre a página e os hovers entre 3,36 e 4,18:1. Ficou `#b80000` no claro e `#ff9393` no escuro, com o fundo do botão em `/10` e hover `/15` (claro) e `/15` e hover `/20` (escuro); o menor par medido é 4,63:1. (No PR B o hover escuro passou a `/18`: ver a entrada "Processo visual (PR B)", "Desvios registrados".) O guarda lê os percentuais da própria classe da variante e mede repouso e hover sobre `--background` e `--card`, nos dois temas.
  - (g) **Foco sobre os cartões coloridos:** o anel `ring/50` some sobre o pastel (1,06 a 1,9:1). As variantes `on-pastel` e `on-pastel-secondary` usam contorno sólido de 2px na tinta `--on-pastel`, 2px para fora (`focus-visible:outline-solid outline-2 outline-offset-2 outline-on-pastel` e `ring-0!`). A primeira correção (F1) passou nos testes de classe e não desenhava nada, porque o `outline-none` da base zera o `--tw-outline-style`. A segunda (G1) foi provada por estilo calculado, num E2E com Tab de verdade (`e2e/inicio.spec.ts`).
  - (h) **Pack de correção (§6.4.1):** a tinta do bloco "Confirmada" é `#123b27`, e não o `#14402a` do handoff, que dá 4,41:1 no setor lilás (o guarda tem esse caso negativo). O bloco "Aguardando recebimento" é `bg-on-pastel/10`, sem token próprio. Saíram as variantes `pastel-pending` e `pastel-confirmed` do `Badge` e os tokens `--pastel-*`. O item 5 do pack (`HandoverDetail`) não entrou: é a primeira tarefa da branch D do roteiro.
  - (i) **Trace do Playwright no CI sem snapshots nem fontes do teste** (`snapshots: false`, `sources: false`): o trace guardava o corpo das respostas, inclusive o `.woff2`, num artefato de repositório público (`library-docs.md §17`). Fora do CI, nada muda.
  - (j) **A `0005` foi editada à mão** para o backfill único (§6, "Cor do setor").
  - (k) **Onde a spec e o protótipo divergiram num valor fino, o protótipo mandou:** `leading-[normal]` onde o protótipo não declara altura de linha, pílula e selo sem a borda transparente de 1px, e a moldura do avatar de 34px com raio 11. O eyebrow da data diz "SEXTA-FEIRA" em 27/11/2026 (o protótipo dizia quinta).
  - (l) **Diferenças de pixel aceitas** (motor ou biblioteca): o anti-aliasing do texto, a gaveta do celular desenhada em escala de cinza, os ícones `Menu`, `Moon`, `Sun` e `CircleCheck` do lucide numa versão mais nova que a do protótipo, e "Operações" truncado com reticências no seletor de 390px.
- **Verificado:** `check-types`, `lint`, `test` (5248 testes em 352 arquivos, rodados em quatro partes), `build` e `test:e2e` (49 passed) verdes em 2026-11-27. Antes do portão: o pixel perfect contra o protótipo renderizado deixou todos os pares do Início e do shell em até 0,107% de diferença (a gaveta aberta, 0,214%, por anti-aliasing), nos dois temas, em 1440 e 390px; o cartão do pack ficou em até 0,002%. O passe de legibilidade cobriu 27 telas em 136 capturas, nos dois temas. As revisões finais (3 lentes, depois a re-revisão em 3 lentes e a revisão do delta em 2 lentes) fecharam sem Critical e sem Important aberto. P17 resolvida; P81 a P108 registradas; P67 e P70 ganharam `Atualização`. A migração `0005` foi aplicada no banco de dev (host conferido pelo `db:hosts`).

### 2026-11-27 — Processo visual (PR B)

- **Decisão:** antes das branches de tela do roteiro (C a G), deixar pronto o que elas repetiriam à mão. Spec em `docs/superpowers/specs/2026-11-27-processo-visual-design.md` e plano em `docs/superpowers/plans/2026-11-27-processo-visual.md`.
  - Decisão do dono: **T3 do lote 0**, o PR B entra antes da branch de Passagens (o lote 0 foi aceito como recomendado). O **Motion** foi decidido no mesmo dia (fundação nesta branch) e entra por emenda, depois da Task 10.
  - Decisões desta branch (engenharia, levadas ao dono como ciência):
    - **PB-D1, espelho por segmento:** o `next dev` (16.4.6, validação estrita de rotas) dava 404 em `/entrar`, `/convite/<token>`, `/redefinir-senha` e `/privacidade` (P81), porque o `@detalhe/[...catchAll]` do grupo `(app)` era pendurado em toda rota e a poda estrita apagava as de fora do grupo. Sai o catch-all; entram nove páginas nulas, uma por segmento de primeiro nível de `(app)` (`admin`, `bem-vindo`, `conta`, `dashboard`, `passagens`, `solicitacoes`) e um `[...rest]` onde o segmento tem subrotas. A produção não muda: o Sheet do detalhe rápido continua pela interceptação e fecha ao navegar. Recusadas: `(app)/default.tsx` (cria `/[...catchAll]` e engole a URL desconhecida), o slot no layout raiz (muda a árvore de produção), `deprecated.looseRouteMatching` (esconde o defeito) e fechar o Sheet pelo `usePathname` (muda o mecanismo que o E2E prova). Regra nova: rota de primeiro nível nova em `(app)` ganha o espelho. **Emenda (2026-11-28, revisão final):** o espelho passou a ser **exato**, uma página nula do slot por página do `children`, no mesmo caminho e com os mesmos nomes de parâmetro (14 páginas: os `[...rest]` de `admin`, `passagens` e `solicitacoes` viraram `admin/{destinos,equipe,itens,setores,turnos}`, `passagens/nova`, `passagens/[id]` e `solicitacoes/[id]`). Nenhum catch-all no slot, porque no build de produção o `[...rest]` fazia o segundo link para o mesmo caminho com outra busca entrar num laço de prefetch (cerca de 50 renderizações por segundo no servidor). A causa é a previsão de rota do cliente do Next 16.4.6 com `partialPrefetching`: ela não resolve o parâmetro do catch-all do slot. O A/B com a `ad49dc3` (o `@detalhe/[...catchAll]` da `main`) mostrou o mesmo laço entre duas `/passagens/<id>`, já em produção, e nenhum em `/passagens/nova` nem em `/admin/*`. O espelho exato não tem laço em nenhum dos 15 pares medidos. Guardas: o grupo 4 do `routeStructure.test.ts` e o `e2e/prefetch.spec.ts`.
    - **PB-D2, o validador do Next no Vitest:** `src/app/routeStructure.test.ts` roda o `normalizeCatchAllRoutes` do Next com `strictRouteMatching` sobre a árvore real e sobre uma sintética igual à de antes (a causa documentada em teste).
    - **PB-D3, motor no git, originais fora:** `scripts/visual/` é versionado; o mapa de trocas, as cópias, as capturas e a lista de nomes ficam em `.git/sdd/`, achado por `git rev-parse --git-common-dir`; toda saída vai para lá, e outro destino é recusado (exceções: o `registry.mjs` e o `install-hooks.mjs`).
    - **PB-D4, mundo visual inventado:** `scripts/visual/vocabulary.mjs` (pessoas, setores com Rampa como o quarto, turnos, itens, destinos e textos) é usado igual pelo seed e pelas cópias do protótipo.
    - **PB-D5, configuração de tela versionada:** `scripts/visual/screens/<tela>.mjs`, sem nenhum nome.
    - **PB-D6, capturas com movimento reduzido:** `reducedMotion: "reduce"` e espera das animações (a regra de pixel da decisão do Motion).
    - **PB-D7, o `check-names` não imprime o termo:** só o número da linha da lista; lista ausente ou vazia reprova.
    - **PB-D8, `bg-muted` vira `bg-accent`** com a mesma opacidade e variante nos estados e rodapés que sumiam dentro de cartão, diálogo e Sheet (P83); fica uma exceção, o `bg-muted/30` do `RequestColumn` (sobre o fundo da página, até a branch E). Um desvio da mesma opacidade: o cartão da `AdminOverview` vai a `group-hover:bg-accent` opaco, porque `accent/50` sobre a página escura dá exatamente o `--card` (caso negativo no `themeContrast.test.ts`).
    - **PB-D9, divisão do plano:** o `check-names`, o hook e as ferramentas do registro ficaram com o redator da skill.
    - **PB-D10 a PB-D15, Motion (emenda de 2026-11-27, spec §16):** `motion` 14.14.0 exata em `dependencies`; `LazyMotion` com `domAnimation` e `strict` (só `m`) e `MotionConfig reducedMotion="user"` no `MotionProvider`, só contexto, no `<body>` do `RootLayout`; durações, curvas, molas e presets em `src/lib/motion.ts`, com o guarda `src/app/motionUsage.test.ts`; o ramo reduzido de cada componente pelo `usePrefersReducedMotion` (que foi do dashboard para `src/lib`); Base UI pela função `render` com `state.open` e saída com opacidade, sem `keepMounted`; sem animação de layout (FLIP com `useSpring`, repouso no CSS); a ArcUI como referência de comportamento, não dependência. As capturas rodam sempre com movimento reduzido e esperam o `style` parar.
  - Guardas novos: `src/app/routeStructure.test.ts`, `src/app/mutedBackground.test.ts`, `e2e/hydration.spec.ts` (com o verificador puro `test/hydrationCheck.ts`), o `pre-commit` local do `check-names` e os testes puros de `test/visual/`.
  - devDependencies novas, **exatas**: `pixelmatch` 7.2.0 e `pngjs` 7.0.0, só em `scripts/visual/` e nos testes dele (`library-docs.md §21`). As ferramentas e as regras delas: `library-docs.md §22`. O processo: a skill `handoff-visual` (`.claude/skills/handoff-visual/`, com oito modelos).
  - Dependência nova, **exata**: `motion` 14.14.0 (`library-docs.md §23`).
- **Por quê:** no Início, o que custou foi o trabalho do controlador depois da execução (cerca de 5h50 contra 1h25 das tarefas), com ferramentas escritas à mão, fora do git, que copiavam texto do protótipo; o `next dev` não servia as páginas de entrada; a duplicação do conteúdo pelo `next-themes` custou duas horas e meia sem nenhum guarda que a apontasse; e 4 dos 7 commits de legibilidade eram `bg-muted` dentro de cartão. As cinco branches seguintes repetiriam tudo isso.
- **Trade-offs aceitos:**
  1. O guarda de rotas importa dois módulos internos do Next (caminhos fixados na 16.4.6, `library-docs.md §1`). Numa atualização o import quebra com mensagem clara, e a árvore sintética avisa se o comportamento do validador mudar.
  2. A guarda de nomes é local: a lista tem nomes reais e não pode ir para o CI. Valem o `pre-commit` e o `--range=main...HEAD` no portão de cada branch. Numa branch sem `scripts/visual/`, o hook avisa no stderr e deixa o commit passar (emenda da spec §7, de 2026-11-28; ver "Desvios registrados"): nada a tirar nem reinstalar, e o `--range=main...HEAD` do portão continua valendo.
  3. As ferramentas nunca rodam no CI (C-V7: sem teste de screenshot); só os testes puros delas.
  4. Página nova em `(app)` exige a página nula do slot no mesmo caminho (o espelho exato, emenda do PB-D1); o guarda reprova o esquecimento.
  5. O Motion pesa em toda página (o `m` com o `domAnimation`, cerca de 25 KB comprimidos segundo a doc do Motion); o `domMax` (layout e arrasto) ficou de fora, e o que desliza usa FLIP.
- **Desvios registrados:**
  - (a) **O hover escuro do `destructive` passou de `/20` para `/18`** (Task 3, primeira correção). O `/20` era do desvio f do PR A, decidido pelo dono (G2); sobre o rodapé `accent/50`, que nasceu neste PR, ele media 4,38:1, e o `/18` mede 4,56:1 (4,92 sobre o `card`, 5,71 sobre a página). Vai ao dono como ciência; o guarda mede o rodapé.
  - (b) **O espelho do `@detalhe` virou exato** (emenda do PB-D1, revisão final): o espelho por segmento da spec §4.5, com três `[...rest]`, fazia o build de produção entrar num laço de prefetch em `/passagens/nova` e em `/admin/*`. O A/B com a `ad49dc3` mostrou o mesmo laço na `main`, entre duas `/passagens/<id>`: o PR B resolve os dois. Vai ao dono como ciência.
  - (c) **O hook do `check-names` deixa passar, com aviso, numa branch sem `scripts/visual/check-names.mjs`** (`d3fa951`). O esboço da spec §7 recusava o commit, e quem voltasse a uma branch antiga teria de tirar o hook; a spec e o plano ganharam a emenda (`785b1f1`), e o caso do `installHooks.test.ts` confere que o bloco da spec é o script entregue.
  - (d) **O "Agora não" do convite passou ao filho client `DismissInviteCardForm`** (`36b0a47`, achado pela falha de rede injetada da prova): o `<form action>` de Server Component deixava o `fetch` rejeitado subir até o `error.tsx` de `(app)`. O pixel é o mesmo, mas o botão passou a pedir JS (antes da hidratação o clique não faz nada), como o `SectorPicker`.
  - (e) **O app visual sobe com `-H localhost`** (revisão final): a regra das portas da spec §5.1 não falava de interface, e o `next start` escutava na rede local.
  - (f) **Fora da lista de arquivos do plano:** o `src/components/auth/PasskeyManager.test.tsx` (Motion, M2), cujo `toBeVisible()` virou `toBeInTheDocument()` porque o tooltip nasce com opacidade 0 (P117). Os do `36b0a47` e do `e0e1d5e` estão nos commits.
  - (g) **Processo:** os commits das Tasks 1 a 10 saíram com o trailer `Claude Opus 5.5`, e não o do Sonnet que o plano previa (ordem do controlador, dúvida 10 da montagem). Nas Tasks 5, 7, 8 e 9, e em parte da 6, o vermelho não foi observado à parte (o teste e o código saíram juntos dos blocos do plano), e o Step 5 da Task 3 (a conferência dos consumidores sobre `accent`) não foi refeito; dele vieram os casos da P109. Seis mensagens perderam os acentos (`5dc7fce`, `f209858`, `dc541df`, `27f9ef6`, `4799a1f`, `4d5f3bf`), contra a regra de gravar a mensagem com a ferramenta Write; a história não foi reescrita.
  - (h) **Prova:** na primeira rodada dos pares, o sem-turnos-390 deu 0,129% (fora da faixa). O lado do app saiu idêntico entre as rodadas e o do protótipo, não; seis repetições deram 0,101%, e ficou aceito como oscilação do protótipo (as fontes dele vêm da rede, P114).
  - (i) **O que a revisão final achou e não foi corrigido** virou as pendências P109 a P118: os dois Important da lente de interface (o trilho do `BarList` no hover da linha e o "Agora não" do `PasskeyOffer` no escuro, os dois de `accent` sobre `accent`) e os Minor.
- **Verificado:** `check-types`, `lint`, `test` (5795 testes em 383 arquivos, em seis partes), `build` e `test:e2e` (57 passed) verdes em 2026-11-28. Os pares do Início pelas ferramentas permanentes ficaram dentro da faixa da spec §15.2 (o maior, menu-390 com 0,210%), a falha de rede injetada derrubou a Server Action do "Agora não" e o cartão ficou na tela, os hovers do `outline` e do `ghost` dentro de cartão mudam o fundo (a sonda do `StatLink` não distingue o antes do depois, P117), e o hook recusou o texto plantado. O Motion: os dois ramos de cada componente nos testes, e no Chromium (`e2e/motion.spec.ts`) o aperto, a saída da gaveta esperada pelo Base UI e a camada de cor. P81 e P83 resolvidas; P44, P62, P87, P89 e P107 com `Atualização`; P109 a P118 registradas.

### 2026-12-01 — Fechamento do visual de Passagens (branch `feat/visual-passagens-fechamento`)

- **Decisão:** fechar o que a branch de Passagens (2026-11-28) e o hotfix (2026-11-30) deixaram, pela spec e pelo plano de 2026-12-01, e deixar as peças compartilhadas prontas para as telas D, E, F e G. As duas decisões do dono e as de engenharia (ciência):
  - **PF-D1, ordem dos setores:** alfabética em todas as telas (a de `listActiveSectors`); sai o `COLOR_ORDER` de Passagens.
  - **PF-D2, avatares das linhas:** rota GET autenticada com cache longo, `/api/avatar/v1/<semente>` (401 sem sessão, 400 e 404 para semente inválida ou desconhecida), só na lista de Passagens; o Início segue com data URI. **A rota substitui o `avatarMap(ids)` do roteiro nas listas:** a D, a E e a F usam o `UserAvatar` com a URL da rota (`avatarUrl`).
  - **PF-E1:** o thumb `fit` do `Segmented` segue as regras de movimento do projeto (`transform` com `MOTION_SPRING.thumb`), não a transição de `left/width` do README.
  - **PF-E2:** `SwitchRow` e o modo link do `Segmented` nascem na E; `ShiftSelect` sobre `ui/select` e o `tone` do `EmptyCard` na D. Aqui entram `filters/` (`FilterSheet`, `ChipGroup`, `CheckList`, `FiltersButton`, `DateRangeField`), `EmptyCard`, `SectorChip`, `DashedTile`, `OPERATION_PAGE_SIZE` e `pageWindow`.
  - **PF-E3:** a escala do `Button` fica com os nomes da D (`pill` 48, `pill-md` 52, `pill-lg` 56, `icon-pill` 44), sem renomear para `pill-sm`/`pill-xl`.
  - **PF-E4:** o cartão de raio 28 é classe (`rounded-[28px] bg-card`, padding por uso), não componente.
  - **PF-E5:** o campo de data não tem `min` (o servidor aceita qualquer início, com janela de 93 dias); só `max` = hoje.
  - **PF-E6:** o esqueleto não desenha o seletor de setor (o fallback do `Suspense` não sabe o papel; o operador nunca o vê).
  - **PF-E7:** Solicitações segue com 50 por página até a E adotar o `OPERATION_PAGE_SIZE`.
  - **PF-E8:** em "Todos os setores" vale o README (Turno e Item somem); o protótipo os mantém, resíduo de pixel declarado.
  - **PF-E9:** chips da folha e setas da paginação com 44px no celular, contra 40 do protótipo, desvio declarado.
- **Também entrou:** o escopo otimista dos filtros (`HistoryScope` sobre o `TransitionScope`) e a correção do erro #418 abaixo de 860px (P125: o snapshot de servidor do `useSyncExternalStore`).
- **Pendências:** P120 resolvida; P127 reúne as pontas soltas.

### 2026-12-01 — Passagem de turno refeita (D) (branch `feat/visual-passagem-de-turno-refeita`)

- **Decisão:** refazer os quatro estados do fluxo de passagem (Preenchendo, Resumo, Corrigir e Corrigir com motivo) pelo
  handoff, sem mudar regra de negócio nem schema (nenhuma migração), e deixar as peças que a E, a F e a G consomem. Fonte:
  spec `docs/superpowers/specs/2026-12-01-visual-passagem-de-turno-refeita-design.md` e plano de mesma data. O Lote 0 do
  roteiro (T1 a T20, PT-D1 a PT-D15) vale como recomendado. A decisão do dono e as de engenharia (ciência):
  - **PD-D1 (dono):** o termo nº 30 saiu da lista de nomes proibidos; o selo do README §4 é texto de interface, não dado operacional (a lista ficou com 135 linhas, com cópia da anterior fora do git).
  - **PD-E1:** os avatares da D vêm da rota `/api/avatar/v1/<semente>` (`avatarUrl`), não de data URI; a P126 segue só para o avatar do shell.
  - **PD-E2:** o `ShiftSelect` usa as partes do `ui/select` (`SelectPopup`, `SelectItem`); o gatilho escuro de 64px é dele.
  - **PD-E3:** o `RailLayout` decide rail e barra por container query (`@min-[1080px]/main`), só CSS, sem largura em JS; as duas regiões existem no DOM e uma fica com `display: none`.
  - **PD-E4:** o `Toaster` lê `--toast-offset`; a barra grava 96px no `<html>` depois da hidratação e o apaga ao sumir.
  - **PD-E5:** toast em pílula global (sucesso em `--primary`, erro em `--danger` com `CircleAlert`), pelas `classNames` do sonner.
  - **PD-E6:** a observação do item guarda rascunho local; vai ao formulário no ✓, no Enter e no blur com texto fora do grupo do editor; X e Esc descartam; o rascunho aberto entra no aviso de saída e no autosave ao sair.
  - **PD-E7:** "com valor" = quantidade > 0 ou observação com texto depois do `trim`; o checklist fica feito com N ≥ 1.
  - **PD-E8:** os selos "Era X" e a lista de alterações saem de uma função pura com a mesma normalização do servidor; mudança só de observação conta.
  - **PD-E9:** a situação "Não confirmada" tem bloco próprio (`--on-pastel-warning*`, `TriangleAlert`); a regra `canConfirm` não muda.
  - **PD-E10:** o erro do motivo usa a mensagem do código ("Informe o motivo da correção.").
  - **PD-E11:** a escala do `Badge` (`default` 20 · `sm` 22 · `md` 24 · `lg` 26 · `xl` 28) e a variante `on-pastel`.
  - **PD-E12:** `Input` e `Textarea` ganham `variant="surface"` com `tone` (`accent`, `card`, `on-pastel`), 16px em toda largura e foco por anel de 2px.
  - **PD-E13:** o seletor de setor do admin em `/passagens/nova` passa a `layout="fit"`.
  - **PD-E14:** o motivo e a observação do recebimento seguem sem autosave; o Corrigir com motivo ganha `beforeunload` e o diálogo "Descartar a correção?" no voltar "Resumo" e no "Cancelar". A navegação pelo shell e o voltar do navegador não são interceptados: P128.
  - **PD-E15:** terceira largura do pixel, 1280 (a barra aparece no desktop e o rail do resumo desce).
  - **PD-E16:** o contador mantém a pílula de 48 e os botões de 40 em toda largura; abaixo de 860 só a área de toque cresce a 44 (pseudo-elemento).
  - **PD-E17:** o "Registrar correção" fica sempre habilitado; motivo vazio primeiro (cliente), depois o `NO_CHANGES` do servidor.
  - **PD-E18:** o rótulo da observação é "Adicionar observação em {item}" e "… de {item}" nos outros cinco.
  - **PD-E19 (controlador, passe de pixel):** os selos das duas seções de solicitações da passagem (a do formulário e a do resumo) saem sem ícone, como o protótipo e o README §1.3. Amplia a exceção D-V5, que era só do cartão do Início; o texto do status continua, então o sentido não depende de cor. Vai ao dono como ciência.
- **Decisões da montagem do plano:** a Task 3 tem duas partes (3a `refactor`, 3b `fix`); rolar ao topo é o `router.push` instantâneo, sem a rolagem suave do protótipo (desvio no `pixel.md` e na spec §2.4); o "Desfazer" fecha quando o formulário desmonta (`dismissUndoToast`, com o conjunto de ids de cada formulário); o foco devolvido ao gatilho do turno atravessa a remontagem do formulário por uma marca de módulo lida só em efeito.
- **Por quê:** a D saiu pela metade no PR #11 (P121): o checklist empurrava o "Entregar turno" para fora da tela no celular, a observação não tinha rascunho e o Resumo e as correções não foram feitos. As peças ficam prontas para as três telas seguintes.
- **Trade-offs aceitos:**
  1. A correção com motivo não tem autosave e a navegação pelo shell descarta o que foi digitado sem confirmação (P128).
  2. O rail e o `CorrectionChangesCard` não têm Motion (a lista cresce e encolhe sem transição); o dono decide (P129).
  3. Os pares de 390 do pixel usam a simulação da medida dos alvos de 44px, e o app fica 16px mais alto que o protótipo pelo `pb-12` (PT-D14).
  4. O menu do turno abre com a opção marcada destacada (foco do teclado do Base UI), resíduo aceito em Passagens (P127 item 11).
- **Desvios registrados:** os da spec §2.4 (alvos de 44px, mudança só de observação na contagem, o "Salvo às…" da barra do Corrigir com motivo, `pb-12`, o bloco "Confirmada" em `#123b27`, entre outros).
- **Verificado:** o E2E da passagem padrão (PT-D15) mede 11 ações na `main` (`012e5e8`) e na branch, a 1440; o pixel fechou com o maior par em 0,727% e a legibilidade sem defeito novo (`pixel.md` e `legibilidade.md`, fora do git). Os números do portão entram no PR.
- **Pendências:** P121 resolvida; P128 (saída da correção pelo shell) e P129 (pontas soltas); P34, P36, P67, P72 e P127 com `Atualização`.

### 2026-12-02 — Solicitações refeita (E) (branch `feat/visual-solicitacoes-refeita`)

- **Decisão:** refazer `/solicitacoes` pelo handoff #4 (README §1 a §7 e §9; o §8, o preview, é da F), sem mudar regra de negócio nem schema (nenhuma migração). Fonte: spec `docs/superpowers/specs/2026-12-01-visual-solicitacoes-refeita-design.md` e plano de mesma data (20 tarefas). O Lote 0 do roteiro (T1 a T20, SO-D1 a SO-D15) vale como recomendado. As duas decisões do dono e as de engenharia (ciência):
  - **SD-D1 (dono, 2026-12-01):** o cartão arrastado (ou movido pelo botão) para uma coluna aberta e truncada aparece **no fim dela** na hora; a revalidação do servidor reordena (`applyMove`). Entregue e Cancelada seguem no topo. Fecha a P46.
  - **SD-D2 (dono, 2026-12-02):** a ordem dos cartões nas colunas abertas continua a do app (a parada há mais tempo no status primeiro, como o Início e a Passagem de turno); o protótipo ordena pela criação, a mais recente primeiro. A diferença entra no `pixel.md` como desvio declarado.
  - **SE-E1:** avatares de quem criou pela rota `/api/avatar/v1/<id>` (`avatarUrl`), inclinação estável por solicitação (`avatarTilt(id)`).
  - **SE-E2:** um escopo otimista (`RequestsScope`, no molde do `HistoryScope`) liga busca, filtros, pílulas, setor, visão, "Carregar mais" e página; filtro, busca, pílula e "Carregar mais" por `router.replace`, setor, visão e página por `router.push`.
  - **SE-E3:** `FilterSheet width="wide"`: continua ancorado embaixo (`sheetMotion`) e, de 860 em diante, 640 centrado na janela; Passagens não muda.
  - **SE-E4:** `Segmented` em modo link (`href`, `aria-current="page"`, sem `radiogroup`) e `icon` por opção; o seletor de visão o usa, e sem `visao` continuam as duas instâncias por CSS.
  - **SE-E5:** `SwitchRow` ("Só as paradas") em `components/filters/`, com a mola `MOTION_SPRING.knob`.
  - **SE-E6:** o `DateRangeField` ganha teto e rótulos por prop (`maxDays`, `labels`): Solicitações não corta em 93 dias.
  - **SE-E7:** chips do sheet com 40 no desktop e 44 abaixo de 860 (`ChipGroup size`).
  - **SE-E8:** busca em pílula própria (`RequestSearch`), com pausa de 300 ms e `router.replace`; ela não conta no contador de filtros, mas faz aparecer "Limpar filtros".
  - **SE-E9:** pílulas de filtro ativo (`ActiveFilterChips`), só no desktop, removíveis uma a uma, por uma função pura (`activeRequestFilters`).
  - **SE-E10:** "Nova solicitação" é um elemento só (pílula de 48 no desktop, círculo com tooltip abaixo de 860): o `NewRequestDialog` ganha o gatilho `hero`.
  - **SE-E11:** o Quadro é um trilho de CSS puro (grade, `scroll-snap`, sem barra): colunas `minmax(0,1fr)` com área útil de 1020 ou mais, 340 abaixo, 86% no celular; cresce até 1480 por margem negativa local.
  - **SE-E12:** arrastar com o drag nativo num hook (`useBoardDrag`), só com ponteiro fino lido no `dragstart`; só a coluna válida (`moveTargets`) realça e aceita; depois de mover, toast com "Desfazer".
  - **SE-E13:** `StatusCircle` extraído do `RequestGroupSection` e do `RequestTimeline` num `refactor` sem mudar o desenho; depois ganha 28, 30 e o neutro em `card`.
  - **SE-E14:** `RequestGroupSection variant="column" | "list"` num `refactor` antes do visual.
  - **SE-E15:** a Tabela vira uma grade de `div` com papéis de tabela (`role="table"`, `row`, `columnheader`, `cell`), porque `border-radius` não funciona em `<tr>`.
  - **SE-E16:** Tabela com 20 por página (`OPERATION_PAGE_SIZE`) e a paginação numerada de Passagens.
  - **SE-E17:** `RequestListItem` ganha `createdById` e `sectorColor` (os `join` já existiam).
  - **SE-E18:** `?destino=` validado por existência (`listFilterDestinations(db, selectedDestinationId)`, fecha a P56); `FilterItem.sectorName` dá " · {setor}" ao item de nome repetido em "Todos os setores"; Status = Cancelada fora da Tabela tem o subtítulo `cancelledSummary` (itens 1 e 2 da P61).
  - **SE-E19:** P50: o Intervalo só navega com as duas datas (o `DateRangeField`); o "Carregar mais" **continua botão** com `router.replace` (um `Link` não entraria na transição do escopo; recusado); o contrato das escolhas virou JSDoc.
  - **SE-E20:** o hover do "Mover para…" é `brightness(1.08)`, na Lista e no Quadro.
  - **SE-E21:** terceira largura do pixel, 1280 (área útil 1000: as colunas passam a 340 e rolam).
  - **SE-E22:** `RequestStatusBadge` e `StaleBadge` ganham `size` (`md` 24 padrão, `lg` 26 em Quadro, Lista e Tabela); o Início e a passagem seguem em 24.
  - **SE-E23:** "Ver N solicitações" sem `visao` na URL tem os dois rótulos por CSS (Quadro e Lista no DOM); com `visao`, um só. O número é sempre o do servidor.
- **Decisões da montagem do plano:** as opções puras do sheet moram em `filterOptions.ts`, irmão do `activeFilters.ts`; o teto do `DateRangeField` se chama `maxDays` (a spec dizia `clamp`) e o `clampHistoryRange` ganha o mesmo parâmetro; `StatusCircle neutral="accent" | "card"` em vez de trocar o neutro para todos (a linha do tempo do preview fica sobre `card`); `Segmented mode="link"`, `NewRequestDialog trigger="hero"`, `FiltersButton variant="pill"`, `FilterSheet confirmLabel: ReactNode` e o `RequestsScope` com `sheetOpen` (um sheet para os dois gatilhos); o movimento do "Desfazer" não oferece outro "Desfazer"; chip `sm` com 44 visuais abaixo de 860, sem área de toque por `::after`; pílulas ativas na ordem do protótipo; sombra por tema em `--card-shadow` (escuro `0 0 #0000`) com a ponte `--shadow-card` no `@theme inline`; o teste de paridade com o dashboard acompanha a assinatura nova de `listFilterDestinations`; `SheetSection` vira peça compartilhada num `refactor`; `SwitchRow` ganha `icon` e o `knobTransition`; `CARD_PENDING` e `CARD_DRAG_OPACITY` em `lib/motion.ts`; um valor da URL que as escolhas não conhecem (destino, pessoa, item) vira a pílula "Indisponível", removível e contada.
- **Também entrou:** os tokens `--column` e `--shadow-card`, o `UserAvatar` 26, `RequestSearch`, `ActiveFilterChips`, `RequestFiltersSheet`, `RequestFiltersBar`, `RequestListGroup` e o esqueleto da página no layout novo; saíram `RequestFiltersForm`, `RequestHeadline` e `RequestMeta`.
- **Por quê:** o PR #12 só trocou o `h1` pelo `PageHero` (P122); a tela seguia no visual antigo, com "Aplicar filtros", Quadro com botões "Coluna" e Tabela de 50.
- **Trade-offs aceitos:**
  1. Cores de status do código (Solicitada neutra, Em separação azul), não as do protótipo (azul e âmbar): é o maior resíduo do pixel no tema claro (T10).
  2. A ordem dos cartões nas colunas abertas difere do protótipo (SD-D2); com a ordem dele, `quadro-varias-escuro` cairia de cerca de 2,6% para 0,63%.
  3. Com a sidebar recolhida o conteúdo mede 1240 centrado (spec §6.1); o protótipo usa de 40 a 1400.
  4. O texto do cartão do Quadro não se seleciona com o arrasto do mouse (o `<li>` é `draggable`, SE-E12); só por duplo clique.
  5. As pontas soltas das revisões estão na P131.
- **Desvios registrados na execução:** (1) `biome.json` com um override só para `src/components/solicitacoes/RequestTable.tsx` (`useSemanticElements` e `useFocusableInteractive` desligadas): os papéis de tabela em `div` (SE-E15) são o desenho, e o Biome pediria `<table>`. A regra do arquivo inteiro também esconde um papel errado no mesmo arquivo; vale um `biome-ignore` por linha se o arquivo crescer. (2) O guarda de toque (`e2e/touch-targets.spec.ts`) ganhou uma exceção para o `<input type="checkbox">` escondido (até 1×1) que o `Switch` do Base UI renderiza ao lado do botão (Task 20); a exceção vale em qualquer tela, está comentada e o alvo real é o botão de 52. (3) Os da spec §2.4: cores de status, alvos de 44 abaixo de 860, tooltip em todo controle só com ícone, "Desfazer" (o protótipo não tem), o sheet pelo `sheetMotion` e o véu pelo `--color-scrim`, seletor de visão por links, o cartão no fim da coluna truncada (SD-D1) e a ordem das colunas (SD-D2).
- **Verificado:** o E2E fechou com 134 casos verdes depois das 20 tarefas; o pixel de Quadro, Lista, Tabela, sheet, busca e vazios fechou com os pares onde ordem e cores não entram entre 0,004% e 0,43% e os demais entre 0,6% e 17,8%, quase tudo ordem e cores (`pixel.md`, fora do git); a legibilidade (86 capturas, três larguras, dois temas) achou um defeito real, a página rolando na horizontal no Quadro, corrigido em `65d433c` e provado no E2E; a revisão final (três lentes) não deixou Critical nem Important aberto. Os números do portão entram no PR.
- **Pendências:** P46, P50 e P56 resolvidas; P61 itens 1 e 2 resolvidos; P122 com a parte da E feita (restam F e G); P131 reúne as pontas soltas.

### 2026-12-02 — Trilha enxuta do processo visual (branch `chore/processo-enxuto`)

- **Contexto:** o diagnóstico do ritmo (`.git/sdd/roadmap/diagnostico-ritmo-2026-12-02.json`, fora do git) mostrou que cada
  tela pagava de 5 a 7 h fixas (spec, plano, pixel, revisões, documentos, portão) e que só de 30 a 40% do relógio era
  implementação (D 8h38, E 9h36). O plano escrevia o código duas vezes: 85% do plano da F era código, e 96% das linhas dos
  arquivos novos da F estavam no plano. O pixel gastava de 2 a 4 h por tela em diferenças de 1 a 4 px, e o defeito de
  usuário da E (rolagem horizontal) veio da legibilidade. Havia 1.186 `toHaveClass` em 142 arquivos, que no jsdom só provam
  a string, e de 5 a 8 rodadas de E2E por tela, cerca de 35 min.
- **Decisão (o dono aprovou as quatro, 2026-12-02):**
  1. **Lotes por layout.** Telas que compartilham layout e peças formam um lote (`<slug>`). Etapas 0 a 3 (cópia, perguntas,
     spec e plano) rodam uma vez por lote; as Etapas 4 a 11 seguem por PR, um PR por tela, em série, cada branch da `main`
     depois do merge da anterior. A fila dos lotes está no `roteiro.md §2.5`.
  2. **Piso do pixel.** No lugar da meta de 0,1 a 0,2% por par: classe 1 (corrige sempre: ordem, estrutura, elemento que
     falta, quebra de texto, diferença acima de 4 px ou acumulada, cor, contraste, foco, alvo, rolagem horizontal) e classe
     2 (resíduo declarado por região, que não abre rodada). Um par acima de 0,5% só fecha com as regiões explicadas. As
     correções saem por área, uma rodada por área.
  3. **Plano em dois níveis.** Tarefa `Contrato` (código completo, em TDD) para dados, permissão, migração, rota,
     primitivo, Dialog, movimento, prova por estilo computado e a primeira ocorrência de um padrão; tarefa `Padrão` (de 30 a
     80 linhas, sem corpo de código) com interfaces, molde, testes nomeados e armadilhas.
  4. **Teste que prova o efeito.** A asserção de classe só vale onde a classe é o contrato; no resto o teste afirma papel,
     nome, estado, texto, ordem e chamadas, e foco, contraste e tamanho se provam por estilo computado (`code-standards.md
     §7`). O E2E durante o plano passa a ser parcial depois da fundação, completo antes dos passes visuais e inteiro no
     portão.
- **O que não muda:** as regras do AGENTS.md, as três lentes da revisão final, a legibilidade, os documentos por PR
  (`ui-registry.md`, `pendencias.md`, `progress-tracker.md`), a privacidade dos nomes e o portão. A profundidade mínima de
  teste (`code-standards.md §7`) também fica inteira.
- **Como medir:** a seção "Medição" do ledger de cada lote (duração por etapa; minutos por tarefa, o nível dela e os
  defeitos achados depois), comparada depois do primeiro lote para dizer se a tarefa Padrão compensa.
- **O que ficou de fora:** empilhar PRs (abrir a próxima branch antes do merge), documentos uma vez por lote, cortar a
  lista "Leia antes de qualquer coisa" do AGENTS.md, implementar em duas worktrees ao mesmo tempo e sessões em paralelo.
  Nada disso foi aprovado.

### 2026-12-02 — Solicitação completa e preview refeitos (F) (branch `feat/visual-solicitacao-detalhe-refeita`)

- **Decisão:** refazer `/solicitacoes/[id]`, o preview (a rota interceptada `@detalhe`) e o Dialog global pelos handoffs #4 §8 e #5, sem mudar regra de negócio nem schema (nenhuma migração). Fonte: spec `docs/superpowers/specs/2026-12-02-visual-solicitacao-detalhe-refeita-design.md` (§2 tem todas as decisões; a lista abaixo é o resumo) e o plano de mesma data.
- **Decisões do dono (2026-12-02):**
  - **SF-D1:** o "Nova solicitação" ganha só a casca do Dialog global; o desenho não chegou (T19, opção b).
  - **SF-D2:** o aviso "Setor inativo: só leitura." continua o da D nas duas telas; a página só limita a largura a 880.
  - **SF-D3:** a P54 é corrigida na F: `error.tsx` próprio em `@detalhe/(.)solicitacoes/[id]/` (não na raiz do slot), com o próprio `RequestSheet`.
  - **SF-D4:** o passe de pixel foi **pulado por decisão do dono**, depois do diagnóstico de ritmo (`.git/sdd/roadmap/diagnostico-ritmo-2026-12-02.json`). O fluxo de pixel parou na área do preview; ficam os cinco commits de pixel já feitos e os relatórios por área (`.git/sdd/visual-solicitacao-detalhe/pixel-*.md`), sem `pixel.md` consolidado. Legibilidade, revisão final, documentos e portão seguiram. A trilha enxuta da skill (entrada anterior) vale dali em diante. A diferença que o pixel não fechou é a P135.
- **Decisões de engenharia (SF-E1 a SF-E25, resumo):**
  - **Pele por prop, nunca por contêiner (SF-E1):** `layout: "page" | "sheet"` em cada filho do detalhe; o `CancelReasonForm` tem o eixo próprio `"dialog" | "inline"` (SF-E14). Nada de CSS por contêiner nem `useIsSheet`.
  - **Peças novas locais:** `RequestPageHeader` (o `PageHero` não tem o espaço entre o voltar e o `h1`; SF-E2, SF-E3), `RequestDetailBody` (grade própria de container query, corte em 940, lateral sticky; SF-E4), `RequestData`, `RequestItems`, `RequestSheetDetail`, `RequestSheetStatus` (portal dos selos para a barra do preview; SF-E17) e `ScrollToHash`.
  - **Fundação:** `Card panel`, `Badge 2xl`, `Button` `danger-solid` e `accent` e os tamanhos `pill-sm` e `pill-dialog`, `UserAvatar` 30, `MoveStatusButton size="page" | "sheet"`, `TimelineStep spacing`, tokens `--shadow-dialog` e `--shadow-preview`, o tom `on-danger` do campo `surface` (C5, legibilidade: no escuro `--card` e `--danger` têm 1,01:1), `confirmVariant` no `ConfirmDialog`.
  - **Dialog global (SF-E15):** uma casca só, véu `bg-scrim` sem blur, `dialogMotion` em `lib/motion.ts`, X só onde existia e com tooltip (fecha a P47), toast acima do véu.
  - **Preview (SF-E16, SF-E17):** painel solto no desktop e bottom sheet no celular num `SheetContent` só, posição por CSS e direção da entrada por `useIsMobile()`; o "Fechar" continua no `RequestSheet`, os selos vêm do detalhe por portal. A `key` por id do corpo mora num `KeyedSheetBody` dentro de `Suspense` (commit `498f535`: `useParams` fora de `Suspense` derrubou o build de produção).
  - **Dados (SF-E10, SF-E11):** `RequestDetailView` ganha `createdById` e `sectorColor`, `RequestComment` ganha `authorId`, `statusAgeLabel` em `stale.ts`; sem consulta nova. `avatarTilt` vai para `src/lib/avatarTilt.ts` num `refactor` (SF-E21).
  - **Rascunho no preview (SF-E24):** o primeiro Esc fecha só o bloco de cancelamento ou o "Apagar comentário?" e mantém o texto; fechar o painel descarta de propósito; sair por um link com rascunho descarta sem aviso (P133).
  - **Voltar ao topo depois de mover (SF-E12)** só na página; **terceira largura do pixel**, 1200, e um estado a 1100 (SF-E22); esqueletos por `layout` (SF-E23).
- **Por quê:** a página e o preview do detalhe eram o resto do desenho antigo de Solicitações (a E refez a lista, o preview ficou para a F), e o `Dialog` ainda não tinha a casca dos handoffs #4 e #5.
- **Trade-offs aceitos:**
  1. Sem passe de pixel consolidado (SF-D4, P135): a conferência visual é a da legibilidade, da revisão final e do E2E.
  2. Cores de status do código, `--danger*` do projeto, véu de .45 e o anel de 1px nos painéis, não os valores do protótipo (spec §2.4).
  3. O app oferece "Cancelar solicitação" numa solicitação Entregue (`canCancel` da Fase 4) e o protótipo não; a regra não muda na F (P134).
  4. As pontas soltas das revisões estão na P136.
- **Pendências:** P47 e P54 resolvidas; P44 e P122 com a parte da F feita (resta a G na P122); novas: P133 a P136.

### 2026-12-03 — Trilha de restyle do MVP (2026-12-02)

- **Decisão:** a partir de 2026-12-02 as telas que faltam seguem a trilha de "restyle do MVP", e não a da skill `/handoff-visual` por lote: sem cópias do protótipo, referências renderizadas, pares de pixel nem plano grande; o handoff e a spec são só guia de layout; a funcionalidade é a de hoje. Por PR, uma lista curta de tarefas no ledger, implementação por subagentes Sonnet reaproveitando os componentes do `ui-registry.md` (`PageHero`, `Card` painel, `Dialog` global, botões em pílula, `Badge`), testes existentes passando (os que conferem texto ou classe antiga são ajustados) e teste de comportamento só no componente novo (a regra de testes por camada, commit `acb0751`). Verificação: `check-types`, `lint`, Vitest nas pastas tocadas, um `visual:audit` de legibilidade nas telas do PR e uma revisão Sonnet do PR inteiro; o E2E roda no CI.
- **Por quê:** o projeto precisa fechar esta semana; os 5 a 7 h fixos por tela da trilha anterior (spec, plano, pixel, revisões) não cabem.
- **Trade-offs aceitos:**
  1. Sem passe de pixel nos cadastros: a conferência visual é a da legibilidade e da revisão.
  2. As funcionalidades novas dos handoffs ficam para depois do MVP (P143): Onboarding, Configurar perfil e o avatar por partes, sessões ativas da Conta, `admin_event`, P23, a Arc no dashboard e, nos cadastros, a barra do dia e as prévias ao vivo, o bloqueio pré-checado, a confirmação antes de desativar e a reordenação só entre ativos.
  3. A spec `docs/superpowers/specs/2026-12-02-visual-cadastros-design.md` (commit `e0f9b59`) fica como guia de layout: a fundação nova dela (`Dialog size`, `alert-dialog`, scrim próprio do Dialog, `SheetHandle`) e as decisões D4 a D12 não valem nesta rodada.
- **Escopo:** PR 1, Destinos, Setores, Turnos e Itens (`feat/visual-cadastros-destinos`); PR 2, Equipe e a Administração (o hub sem a "Atividade recente"). Peças novas do PR 1: `CadastroDialog`, `CadastroCreateDialog`, `CadastroEmpty`, `CadastroSkeleton`, `dialogField`, `SectorCard`, `ShiftListRow`, `ItemListRow`, e o `SectorSwitcher`, o `MoveButtons` e o `InactiveBadge` restilizados no lugar.
- **Pendências:** P143 (as adiadas); P88 resolvida; P82 e P23 com `Atualização`.

### 2026-12-03 — Dashboard: cards e gráficos refeitos (restyle do MVP, rodada 2; branch `feat/visual-dashboard-graficos`)

- **Decisão:** três mudanças nos gráficos do `/dashboard`, em cima do restyle de 2026-12-02 (que deixou os gráficos como estavam). (1) **DB-D3, o anel vira `SituationDonut` sem giro:** o `SpendingRing` do KokonutUI foi removido (`spending-ring.tsx` e o teste dele); o donut é só de leitura (sem `slider`, sem ponteiro, sem seleção inicial), com o centro em repouso "Passagens / no período" e a legenda de links como caminho do teclado e do leitor de tela; o `ringSpans` foi para `src/components/dashboard/ringSpans.ts`. (2) **DB-D5, o estoque em barras HTML/CSS com a média no SQL:** `StockItemMetric.average` sai de uma window function (`avg(quantity) over (partition by item)`) na consulta dos pontos por dia, sem consulta nova e sem somar em JS; o `StockTrendChart` desenha as barras (token novo `--bar`), a linha tracejada e a pílula "Média N", e é `role="slider"` como o `MetricCard`. (3) O `MetricCard` e o gráfico de Controles passam ao desenho do handoff (§3), com a área na cor do turno em foco (`SHIFT_FILLS`/`segmentFill` em `chartColors.ts`).
- **Por quê:** o handoff pede o donut sem giro, as barras do estoque com a média e a escala dos cartões; o dono aceitou a média no SQL e tirar o Recharts em 2026-11-27 (DB-D5 e DB-D2), e esta rodada refaz os gráficos que o restyle de 2026-12-02 deixou como estavam. Barras em HTML e CSS vêm prontas do servidor e não geram id no cliente: a exceção do guarda de hidratação (P119) saiu e o `CLIENT_ONLY_IDS` do `e2e/hydration.spec.ts` ficou vazio.
- **Trade-offs aceitos:**
  1. O `recharts`, o `react-is` fixado com ele e o `src/components/ui/chart.tsx` ficaram **sem consumidor nas telas**: tirar a dependência é a P147 (decisão de remover é DB-D2; falta só executar).
  2. O `--bar` do handoff dá 1,52:1 (claro) e 1,64:1 (escuro) sobre `card`, abaixo dos 3:1 de objeto gráfico (WCAG 1.4.11); o dado também está no número, na tabela `sr-only` e no `aria-valuetext`, e nenhum guarda mede o token: manter ou ajustar é do dono (P148).
  3. Cores de turno do handoff continuam fora (P137); o chip de setor do `MetricCard` ainda sem a bolinha de cor (falta o dado do setor) e, a conferir contra o protótipo, como Controles e Estoque mostram o dia sem passagem no período (P149).
- **Pendências:** P147 (remover o Recharts), P148 (contraste do `--bar`) e P149 (bolinha do setor no `MetricCard`); P137, P138, P119 e P61 com `Atualização`.

### 2026-12-03 — Tweaks: painel de estados do app visual (branch `feat/visual-tweaks`)

- **Decisão:** uma ferramenta de "Tweaks" no app visual, no estilo do Claude Design: um botão flutuante abre um painel em que se escolhe a tela (em pastas) e o estado dela, e o app vai ao caminho já com os dados daquele estado. Quatro peças. (1) **Um processo local separado do app** (`bun run visual:tweaks`, `scripts/visual/tweaks-server.ts`, `127.0.0.1:3203`): aplica o estado no banco visual pelo `seedState` e devolve o caminho já resolvido; fala `GET /manifest` e `POST /apply`, só com `Host`, `Origin` (as origens do app visual) e `x-tweaks-token`, recusa o banco que não é o visual antes de abrir a conexão, recusa estado desconhecido sem tocar no banco e aplica um estado por vez. (2) **14 estados novos** `<tela>:vazio|cheio` das telas `/admin/*` e `/conta`, com o `resetVariable` estendido para não deixarem nada para o próximo (apaga o que não é do mundo base e recria o que um `vazio` apagou). (3) **O painel no app** (`VisualTweaksGate`, servidor, e `VisualTweaks`, cliente), um cliente fino que só fala HTTP, só para a `ana.teste@example.com`, com o ambiente conferido antes da sessão (`VISUAL_TWEAKS`, a URL, o token e o banco `127.0.0.1:54332`, sem `VERCEL`). (4) O `capture.mjs` esconde `[data-visual-tweaks]`, então `pairs`, `capture` e `audit` não põem o painel nas imagens. O contrato, as variáveis e o token: `library-docs.md §22`; os componentes: `ui-registry.md`.
- **Por quê:** ver uma tela em cada estado custava um `visual:seed state` à mão, com o caminho e o setor certos, a cada olhada; com 46 estados em nove pastas isso virou o gargalo de quem confere o visual. O dono pediu "uma ferramenta de tweaks para a conta da ana.teste" para escolher a pasta e o estado de cada tela. O processo é separado porque o código de seed (Drizzle, o mundo visual, o relógio) não pode entrar no pacote do Next: o app só faz `fetch` para `127.0.0.1:3203`.
- **Trade-offs aceitos:**
  1. **O portão é só ambiente e e-mail, e o token protege o processo, não o app:** quem tem o `env.sh` liga o painel, e ele só existe com o banco visual (`127.0.0.1:54332`) e sem `VERCEL`. Em produção e no dev com o Neon o `Gate` devolve `null` sem nem ler a sessão (nada no HTML e a página não vira dinâmica). O token (`sha256("closery-tweaks:" + segredo)`, 32 hexadecimais) existe para que outra página aberta no navegador, ou outro processo da máquina, não aplique estados.
  2. **Cada estado apaga o que foi criado à mão:** o `resetVariable` agora apaga todas as passkeys e os convites criados na tela, a cada estado (P152). É o preço de a ordem dos estados não importar; o teste aplica `cheio`, `vazio`, `cheio` e um estado antigo e exige o mesmo banco do estado antigo sozinho.
  3. **Três `vazio` não são literais** (`setores`, `equipe` e `administracao`): as pessoas moram nos setores e o `seedState` as procura antes de zerar, então o vazio puro muda a ordem do `seedState` (P150).
  4. **Só estados da Ana:** os de colega, a troca de pessoa, o convite válido e a página "Algo deu errado" ficam fora; as telas sem sessão entram como links para uma janela anônima (P151).
  5. **Sem teste no CI do desenho do painel no navegador:** os testes cobrem comportamento (jsdom, `fetch` e `useRouter` mockados; o servidor com socket de verdade em porta efêmera e banco falso); a posição do `Popover`, o `group-open:` e o painel sobre o `Sheet` se conferem ao vivo, como o resto das ferramentas visuais (C-V7).
- **Pendências:** P150 (o vazio literal de Setores, Equipe e Administração), P151 (estados de colega, troca de pessoa, convite válido e "Algo deu errado") e P152 (o reset apaga o que se cria à mão; a "Atividade recente" depende da `admin_event`, P143).
