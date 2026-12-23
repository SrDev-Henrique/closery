# Library Docs — Closery

> **Documento vivo + regras por biblioteca.** Aqui ficam as **regras específicas do projeto** para
> cada dependência — não a doc geral da lib. Versões reais: `package.json`.

---

## 0. Protocolo (antes de usar qualquer biblioteca)

1. **Carregue a skill instalada da biblioteca**, quando existir.
2. **Busque a doc atual** para API/sintaxe:
   - **`node_modules/next/dist/docs/`** para Next.js — leia antes de escrever.
   - **context7 MCP** para as demais (Drizzle, Neon, Base UI, Tailwind, Zod…).
3. **Aplique as regras deste arquivo.** O conhecimento prévio pode estar desatualizado; a doc
   instalada é a verdade.

## 1. Next.js 16.4 + React 19.3

- App Router, Turbopack, **React Compiler ligado** (`reactCompiler: true`): não semeie
  `useMemo`/`useCallback`/`memo` por reflexo — só com motivo medido.
- **Cache Components ligado** (`cacheComponents: true` + `partialPrefetching: true`):
  - Dado é **dinâmico por padrão**; nada é cacheado sem pedir. Cache é opt-in com a diretiva
    `"use cache"` (página, componente ou função) + `cacheTag`/`cacheLife`; invalide com
    `revalidateTag` depois de uma escrita.
  - Partial Prerendering é o padrão: a casca estática sai na hora e o dinâmico chega por
    streaming — **acesso a dado dinâmico (cookies, headers, query sem cache) fica dentro de
    `<Suspense>`**.
  - Exige runtime Node.js: **não** exporte `runtime` em segmento de rota.
  - Navegação usa `<Activity>`: a rota anterior fica escondida com estado preservado — efeitos são
    limpos ao esconder e recriados ao voltar. Formulário de passagem meio preenchido sobrevive a
    ir e voltar, mas não a recarregar a página.
  - Guias: `01-app/01-getting-started/08-caching.md`, `09-revalidating.md`,
    `02-guides/authentication-with-cache-components.md`.
- **Largura e hidratação (P125).** A largura lê-se com `useSyncExternalStore(subscribe, snapshot, () => false)` (`useIsMobile`): na hidratação o React usa o snapshot de servidor em cada componente, inclusive nos que hidratam depois num `<Suspense>`. Nunca mude um valor de contexto (nem estado de um provider fora do `Suspense`) que um limite de `Suspense` ainda desidratado lê: a barra hidrata com o valor novo e o `#418` refaz a árvore. O clique lê a mídia na hora (`isMobileViewport()`), não de uma dependência.
- `LayoutProps<"/">` / `PageProps<"/rota">` são tipos globais gerados pelo Next (typed routes).
- **Cabeçalhos e robots (Fase 6).** `next.config.ts` envia os seis cabeçalhos de segurança em `/:path*`
  (`nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`,
  `X-Frame-Options: DENY`, `Permissions-Policy` sem câmera, microfone e geolocalização, e
  `X-Robots-Tag: noindex, nofollow`) e `Referrer-Policy: no-referrer` em `/convite/:path*` **e** `/redefinir-senha/:path*`; a regra
  posterior vence a global, então a ordem importa (`nextConfig.test.ts`). **Sem CSP de scripts** (nonce
  obriga renderização dinâmica e derruba o shell estático do `cacheComponents`) e **sem HSTS** (a
  Vercel já envia em `*.vercel.app`). `publickey-credentials-*` ficam fora da `Permissions-Policy` de
  propósito: o padrão `self` mantém as passkeys. Noindex em três camadas: `src/app/robots.ts`
  (`Disallow: /`), `metadata.robots` no layout raiz e o `X-Robots-Tag`.
- **`vercel.json` (Fase 6).** `regions: ["gru1"]`, `installCommand` com `bunx bun@<packageManager>`,
  `buildCommand: "bun run build"` e `git.deploymentEnabled: { "**": false, "main": true }` (previews
  desligados; `"**"` e não `"*"`, que não casa `/`). Sem `bunVersion` (é o runtime das funções, que
  rodam em Node). `engines.node` é `"22.x"`: `>=22.12` faria a Vercel subir para a major mais recente.
  `test/vercelConfig.test.ts` amarra `vercel.json`, `engines` e o Node do CI.
- **Rotas paralelas sob validação estrita (PR B, P81).** O 16.4 liga `experimental.strictRouteMatching` por padrão: o
  `next dev` monta as rotas a partir de `normalizeCatchAllRoutes` e apaga a rota **inteira** quando um slot irmão não tem
  página que case nem `default`. Um catch-all na raiz de um slot (`@detalhe/[...catchAll]`, que normaliza para
  `/[...catchAll]`) é pendurado em **toda** rota, inclusive nas de fora do grupo: derrubava `/entrar`, `/convite/[token]`,
  `/redefinir-senha` e `/privacidade` no dev (o build de produção servia as quatro). Por isso o slot `@detalhe` é um
  **espelho exato** de `(app)` (§14): **toda página nova de `(app)` ganha a página nula do slot no mesmo caminho
  (`@detalhe/<caminho>/page.tsx`, com os mesmos nomes de parâmetro)**, no mesmo commit, e o slot **não tem catch-all**
  em nenhum nível: com um `[...rest]` no slot, o build de produção entra num laço de prefetch (§14).
  Proibidos: `(app)/default.tsx` (cria a rota `/[...catchAll]`: toda URL desconhecida renderiza o shell em vez do 404) e
  `deprecated.looseRouteMatching` (esconde o defeito). O guarda `src/app/routeStructure.test.ts` roda o validador interno
  sobre a árvore real; os caminhos são fixos da 16.4.6 (`next/dist/server/lib/router-utils/normalize-catchall-routes` e
  `next/dist/shared/lib/router/utils/app-paths`): se uma atualização do Next os mover, o import quebra com mensagem clara e
  a correção é atualizar o caminho.
- **O grupo `(foco)`: telas sem o shell (Configurar perfil, 2026-12-03).** `src/app/(foco)/` é um grupo de rota irmão de `(app)`,
  com layout próprio (o `PublicHeader` e um `<main>` rolável) e **sem** sidebar nem slot `@detalhe`: a primeira tela dele é `/perfil/configurar` (o primeiro
  acesso, em que a pessoa monta o avatar). O espelho do `@detalhe` (§14) vale **só** para as páginas de `(app)`: página de `(foco)` não ganha
  página nula. Ele tem de ser um grupo à parte, não uma página de `(app)`: o layout de `(app)` desenha o shell. O painel de Tweaks do app
  visual (`§22`) é montado nos dois layouts, cada um com o seu `<Suspense>`. **Todo grupo de telas com sessão tem guarda:** `src/app/appPagesAuth.test.ts` varre `(app)` e
  `(foco)` e reprova página que não chama `requireUser`/`requireAdmin` (direto ou num componente de `@/components`).
- **O portão de perfil por completar (`requireUser`).** `requireUser()` redireciona quem tem o perfil por completar
  (`Authz.profileCompleted === false`) para `/perfil/configurar`, de qualquer página que use o portão padrão. É UX, não permissão: a
  sessão e o papel valem do mesmo jeito, e por isso `profileCompleted` é **opcional** no `Authz` (um `Authz` sem ele, como o dos testes
  antigos, segue como perfil concluído). `requireUser({ allowIncompleteProfile: true })` é a saída, e a lista de quem pode usá-la é
  **fechada** (`ALLOW_INCOMPLETE_PROFILE_FILES` em `appPagesAuth.test.ts`: o portão em si, a sidebar de `(app)`, `/bem-vindo`, a página
  de Configurar perfil e a action que salva o perfil): uma página nova de `(app)` que copiasse a opção abriria o app inteiro a quem ainda
  não fez o primeiro acesso. `requireAdmin()` chama o `requireUser()` padrão, então o administrador com o perfil por completar também
  é levado à tela. A action do avatar da Conta (`saveAvatarAction`, só o avatar; o diálogo `AvatarEditorDialog`) **não** está na lista:
  usa o portão completo, então quem ainda não concluiu o primeiro acesso é levado a `/perfil/configurar` e só `saveProfileAction`
  grava o perfil por lá.
- **O portão da configuração inicial por concluir (`requireUser` e `requireAdmin`, PR B, 2026-12-03).** O **administrador** é levado a
  `/configuracao` de qualquer página que use o portão padrão enquanto `operation_settings.setup_completed_at` é nulo (§8), e isso vem
  **antes** do redirecionamento do perfil: o primeiro administrador faz convite → conta → `/bem-vindo` → `/configuracao` → Concluir →
  `/perfil/configurar` → `/`. O **operador nunca** é redirecionado por ele. `requireUser({ allowIncompleteSetup: true })` é a saída, e
  `requireAdmin(opções)` repassa as mesmas opções ao portão (a ação do onboarding usa as duas: `allowIncompleteProfile` e
  `allowIncompleteSetup`). A lista de quem pode é **fechada** (`ALLOW_INCOMPLETE_SETUP_FILES` em `appPagesAuth.test.ts`: o portão, a
  sidebar de `(app)`, o `/bem-vindo`, as actions do onboarding e a tela de configuração), e uma página nova de `(app)` que copiasse a opção
  abriria o app inteiro ao administrador antes de a operação estar montada; a página de Configurar perfil e a action do perfil **não** a
  usam. A leitura é `getSetupCompletedAt()` (`src/features/onboarding/setup.ts`, `cache()` por requisição, só dentro de `<Suspense>`, nunca
  em `"use cache"`), e a escrita é uma só: `completeSetup`. Decisão: `architecture.md §10` (2026-12-03, PB-D3).
- **A tela `/configuracao` e as actions do onboarding.** A tela é de administrador e mora fora de `(app)`, no grupo `(configuracao)` (o do shell
  desenharia a sidebar do app, que o administrador ainda não pode usar), com `requireAdmin({ allowIncompleteProfile: true,
  allowIncompleteSetup: true })`; o operador recebe o `notFound` do portão e o administrador que já concluiu vai a `/admin`. Como a de
  `(foco)`, não ganha página nula no slot `@detalhe` (§14: o espelho vale só para `(app)`) e lê a sessão dentro de `<Suspense>`. As Server
  Actions moram em `src/features/onboarding/actions.ts` (`FEATURE_ACTION_FILES` do `actionsGuards.test.ts`, como as do perfil): 17 funções
  `async`, cada uma com `requireAdmin({ allowIncompleteProfile: true, allowIncompleteSetup: true })` na primeira linha, que delegam às
  mesmas funções de `src/features/admin/*` (§12) e só **concluir** revalida (`/(app)`); as demais deixam o `router.refresh()` do cliente.
  O guarda `routeStructure` varre a árvore inteira de `src/app` e o `appPagesAuth` varre `(configuracao)` como varre `(app)` e `(foco)` (toda página chama `requireAdmin`; a página está nas listas fechadas de quem usa `allowIncompleteSetup`). O layout monta o `VisualTweaksGate` dentro de `<Suspense fallback={null}>`, como os de `(app)` e `(foco)`.

## 2. shadcn/ui (`base-nova`) + Base UI

- **É Base UI, não Radix.** Composição pela **prop `render`**
  (`<DialogTrigger render={<Button />}>`), **não** `asChild`. Não copie padrões Radix.
- Primitivos em `src/components/ui` (kebab-case), **adicionados pelo CLI**:
  `bunx shadcn@latest add <componente>`. Não escreva primitivo à mão.
- Ajuste visual de primitivo → **edite o primitivo** e registre no `ui-registry.md`; nunca crie
  um paralelo.
- `cn` vem do pacote **`cn`** (utilitário oficial do shadcn, substitui `clsx` + `tailwind-merge`),
  reexportado em `@/lib/utils`.
- **Fase 2: `toggle-group` (traz `toggle`), `native-select` e `dialog`.** Comando:
  `bunx shadcn add toggle-group native-select dialog --yes --overwrite` e depois
  `git checkout -- src/components/ui/button.tsx`. O `dialog` reinstala o `button.tsx` e o CLI
  pergunta se pode sobrescrever mesmo com `--yes`: sem `--overwrite` o comando trava, e o
  `button.tsx` sobrescrito perde a customização da P3. Os gerados saem com `h-8`/`h-7` e `"Close"`
  em inglês: ajuste para `h-9 max-md:h-11` (ou `size-9 max-md:size-11`), `text-base md:text-sm` no
  select nativo e `"Fechar"` (`touchTargets.test.tsx` e `ptBrLabels.test.tsx` guardam). Não usamos
  `select` (Base UI) entrou na Fase 6 (Passagens, PA-D3/T6) como primitivo de escolha dos filtros:
  a doc atual está em `node_modules/@base-ui/react/docs/react/components/select.md` e o wrapper
  `src/components/ui/select.tsx` é registrado no `ui-registry.md`. `radio-group` e `alert-dialog`
  seguem fora; `<select>` nativo segue nos cadastros e no primeiro acesso.
- **`Select` (Base UI) do `ui/select`, ajustes do fechamento de Passagens.** `alignItemWithTrigger={false}` (o popup não cobre o gatilho)
  e `sideOffset={8}` (52px abaixo do gatilho de 44); `Select.ItemIndicator` com `keepMounted`, para o check não entrar nem sair do
  layout; o popup é um `m.div` (`popupMotion`) e a saída termina na opacidade 0, que é o que o Base UI espera antes de desmontar;
  o chevron gira pelo `chevronMotion`. Os dois com o ramo reduzido (`ui-tokens.md §8`).
  O painel e a opção são partes exportadas (Passagem de turno refeita, Task 4): `SelectPopup` (portal, posicionador, popup e lista; `width` numérico ou `"anchor"`) e `SelectItem` (42px, `Check` reservado; a `className` vence a base). Um gatilho que não é a pílula de filtro (o campo escuro de turno do `ShiftSelect`) monta o `Select.Root` e o `Select.Trigger` do Base UI e usa as duas partes, em vez de copiar o painel.
  Como campo de formulário (a Unidade e o Setor da Configuração, `fix/onboarding-selects`): o `Select` aceita `id` (o `htmlFor` do rótulo visível), `disabled`, `ariaInvalid`, `ariaDescribedBy`, `popupWidth="anchor"` e `itemClassName`, todos opcionais; a `SelectField` os liga com `picker="popup"` (o desenho do campo vem do `className`). O gatilho do Base UI é um `button` com `role="combobox"` e a lista, `role="listbox"` com `role="option"`: nos testes, abra pelo gatilho e escolha pela opção (`test/pickOption.ts`), nunca por `userEvent.selectOptions`, que é do `<select>` nativo. O popup fechado fica montado no DOM (comportamento do Base UI, de antes), então um seletor de teste de "o popup aberto" usa `[data-open]`.
- **`Switch` (Base UI) do `SwitchRow` (Solicitações refeita, Task 6).** Doc atual: `node_modules/@base-ui/react/docs/react/components/switch.md`. A linha inteira é o switch: `Switch.Root` com `nativeButton` e `render={<button type="button" />}` (o padrão é um `<span>`); o `<input>` escondido vem ao lado dele e não entra no layout. O estado fica nos atributos `data-checked`/`data-unchecked` do Root: a classe `group/switch` no Root e `group-data-checked/switch:` nos filhos pintam o trilho e o botão. Nome por `aria-labelledby` (o rótulo) e descrição por `aria-describedby`. O botão é o `Switch.Thumb` com `render` de um `m.span` (`initial={false}`, `animate={{ x }}`, `transition={knobTransition(reduce)}`): nada anima na carga nem na hidratação, e o CSS não toca em `transform` (um dono por propriedade). Controlado: `checked` + `onCheckedChange(checked)`; sem o pai trocar o valor, o switch não vira.
- **`table` (Fase 4).** A Tabela de `/solicitacoes` é a primeira tabela do projeto e vem pelo CLI:
  `bunx shadcn@latest add table --yes`, depois `git status` e `git checkout -- src/components/ui/<arquivo>.tsx`
  para qualquer outro primitivo que o CLI tenha tocado, e `bun run format`. O primitivo traz o contêiner com
  rolagem horizontal própria (a página nunca rola na horizontal, nem no celular); números ficam à direita com
  `text-right tabular-nums` e a legenda é `<TableCaption className="sr-only">`. Listas de cadastro e de histórico
  continuam em linhas (os cartões e as linhas dos cadastros em `src/components/admin/`, como `ShiftListRow`, `ItemListRow` e `PersonListRow`; o `AdminListRow` saiu com a Equipe): a tabela é só para o arquivo de solicitações.
- **Diálogos e Sheet da Fase 4 usam `showCloseButton={false}`** e um botão com texto ("Voltar" nos diálogos,
  "Fechar" no Sheet): o X só com ícone do primitivo não tem tooltip, e todo controle só com ícone precisa de um
  (P47 registrava o `EditDialog` da Fase 2: resolvida na Solicitação completa refeita, o X do primitivo agora leva tooltip "Fechar").
  Desde 2026-12-23 o "Nova solicitação" é a exceção: usa o X do `DialogContent` e não tem "Voltar"; o `onOpenChange`
  dele cancela o fechamento durante o envio (`details.cancel()`) e, com a lista de itens aberta, no `reason`
  `escape-key`.
- **Dialog global (F, SF-E15).** `ui/dialog.tsx` é uma casca só: painel `--card` de raio 32 com `shadow-dialog` e
  `ring-1 ring-foreground/10`, véu `bg-scrim` sem blur, 480 centrado de 860 em diante e preso embaixo (`max-height:
  calc(100dvh - 24px)`, rolagem interna) abaixo. O véu anima pelo `overlayMotion` e o painel pelo `dialogMotion`
  (`src/lib/motion.ts`: fade e 8px de subida; só fade com movimento reduzido), ambos pelo `render` do `Backdrop`/`Popup`
  com `m.div` (§23); a saída tem opacidade, então o Base UI espera por ela. O toast fica acima do véu e do painel
  (z-index). Tela nenhuma escreve largura, raio ou posição própria no `DialogContent`; o `ConfirmDialog` aceita
  `confirmVariant` (`destructive`, o padrão, ou `danger-solid`, só nas Solicitações).
- **`chart` (Fase 5).** O primitivo `chart` (recharts 3.8.0, exato) entrou para a linha do Estoque; desde 2026-12-03
  nenhuma tela o usa (o Estoque virou barras em HTML e CSS, DB-D2) e tirar a dependência é a P147. O comando é
  `echo n | bunx shadcn@latest add chart --yes`: o `--yes` sozinho aborta no prompt "The file card.tsx already
  exists. Would you like to overwrite?" e não grava nada (não existe `--skip-existing`); o `n` recusa, o CLI grava só
  `src/components/ui/chart.tsx` e relata `Skipped 1 file: card.tsx`. Depois, `git diff --quiet -- src/components/ui/card.tsx`
  (sai 0) e `git status` mostrando só `chart.tsx`, `package.json` e `bun.lock`; qualquer outro primitivo que o CLI tenha
  tocado volta com `git checkout -- src/components/ui/<arquivo>.tsx`. **`react-is` 19.3.0 exato** entra no mesmo commit
  (`bun add --exact react-is@19.3.0`): o que o Bun iça sozinho é o 17.0.2 do `pretty-format`, que satisfaz o peer do
  recharts mas não reconhece elementos do React 19 (o `isFragment` do recharts falharia em silêncio). Edições no primitivo,
  registradas no `ui-registry`: `// biome-ignore lint/security/noDangerouslySetInnerHtml: …` dentro da tag do `ChartStyle`
  (acima de `dangerouslySetInnerHTML=`; nunca desligar a regra no `biome.json`), `formatInteger` no lugar de
  `item.value.toLocaleString()` e `tabular-nums` no lugar de `font-mono` no `ChartTooltipContent`. O `chart.tsx` importa
  `cn` de `"cn"`, como todo primitivo. No gráfico: `accessibilityLayer`, altura explícita, `isAnimationActive` falso com
  `prefers-reduced-motion` e uma tabela `sr-only` com o número de cada dia. Nunca `Fragment` dentro de `LineChart`.

## 3. Tailwind CSS v4

- Configuração **CSS-first** em `src/app/globals.css` (`@theme inline`, `@custom-variant dark`).
  Não existe `tailwind.config.js`. Token novo entra lá (claro **e** escuro) e é documentado no
  `ui-tokens.md`.
- Só classes semânticas (`bg-background`, `text-muted-foreground`…). Proibido cor crua.
- Fonte: `next/font` define `--font-sans` (Geist), `--font-geist-mono` e `--font-satoshi` (§17) no `<html>`;
  o CSS lê essas variáveis (`--font-heading: var(--font-satoshi)`, utilitário `font-heading`). Mudou a fonte?
  Mude o `variable` no `layout.tsx` junto.
- **Armadilhas que custaram rodadas no visual novo** (prove foco, contraste e tamanho por estilo calculado
  no navegador, nunca só pela string da classe):
  - `outline-none` na base mais `focus-visible:outline-2` não desenha nada: o `outline-none` grava
    `--tw-outline-style: none`, e o `outline-2` usa essa variável. Junte `focus-visible:outline-solid`.
  - O merge do `cn` descarta o `focus-visible:ring-3` da base quando um `focus-visible:ring-0` vem depois,
    mas mantém os dois com `ring-0!` (o `!` muda a chave do conflito); quem apaga o anel, nos dois
    caminhos (pelo `cn` e no `buttonVariants` cru), é o `!important`.
  - O merge do `cn` descarta um `leading-*` que vem **antes** de um `text-*` (o tamanho de texto também
    define a altura de linha): ponha o `leading-*` depois.
  - `buttonVariants` cru num `<Link>` não passa pelo `cn`, e quem decide entre duas classes do mesmo
    grupo é a ordem do CSS gerado, não a da string. Foi assim que o `border-transparent` da base apagava
    a borda do `outline`; por isso cada variante declara a própria cor de borda.
  - Na paleta nova `--muted` = `--card` = `--popover`: `bg-muted` (e `hover:bg-muted`) dentro de cartão,
    diálogo ou Sheet não aparece. Use `accent` (`ui-rules.md §6`).
  - A variante `max-[N]` do Tailwind 4 vale `width < N`, e `min-[N]`, `width >= N`: para partir o viewport sem sobra,
    `max-[760px]` fecha com `min-[760px]`. O `max-[759px]` de um README de handoff deixa o viewport de exatos 759px sem
    nenhum dos dois lados (telas de acesso, `ui-rules.md §6`; conferido compilando).

## 4. Biome 2.4

- `bun run lint` = `biome check` (só verifica). `bun run format` grava a formatação.
- Para corrigir só alguns arquivos: `bunx biome check --write <arquivos>`.
- Domínios `next` e `react` ligados no lint.
- A pasta `drizzle/` (migrações geradas) fica **fora** do Biome: o drizzle-kit reescreve esses
  arquivos e não segue a formatação do projeto.
- `biome.json` tem `overrides` que desligam 7 regras (`noDocumentCookie`, `noDoubleEquals`,
  `noArrayIndexKey`, `useSemanticElements`, `useKeyWithClickEvents`, `noLabelWithoutControl`,
  `useExhaustiveDependencies`) **só** em `src/components/ui/**` e `src/hooks/use-mobile.ts`
  (código gerado pelo shadcn). Depois de `bunx shadcn add`, rode `bun run format && bunx biome check --write`.
  O `sonner.tsx` gerado tem dois `as` (`ToasterProps["theme"]`, `React.CSSProperties`): é código
  gerado, fica como está.
- `.gitattributes` força LF (`* text=auto eol=lf`): o Git desta máquina tem `core.autocrlf=true`
  e CRLF reprova o `biome check`.

## 5. Drizzle ORM 0.45 + Neon

- **Driver (D18): `drizzle-orm/node-postgres`** + `Pool` do `pg`, registrado com
  **`attachDatabasePool`** do `@vercel/functions` (recomendação da skill oficial do Neon para
  Vercel Fluid compute). Escrita multi-statement em **`db.transaction()`**. Schema em
  `src/db/schema/` (um arquivo por área, reexportado por `index.ts`; passado ao `drizzle()` para a query relacional). O domínio recebe `db: Db` por parâmetro (`src/db/types.ts`); só `src/db/index.ts` importa `server-only` (scripts e E2E usam `src/db/client.ts`).
- **Não troque para `@neondatabase/serverless`** sem motivo: ele é a escolha do Neon para edge e
  serverless sem pool reutilizável, não para a Vercel com Fluid compute.
- **URLs:** `resolveDatabaseUrls()` (`src/db/databaseUrl.ts`) decide — pooler para o app, direta
  para o drizzle-kit — e aceita as duas convenções de nome do Neon. Sempre `sslmode=verify-full`.
- **Channel binding** é `enableChannelBinding: true` no `Pool` — o `pg` não lê o
  `channel_binding=require` da URL.
- **Datas do Better Auth:** as tabelas dele usam `timestamp` sem fuso; o Drizzle grava e lê em UTC (`toISOString`), então não há deslocamento; `defaultNow()` nessas colunas depende do `TimeZone` da sessão do Postgres (o Neon usa UTC).
- **Local = branch de desenvolvimento do Neon;** produção só na Vercel.
- **Pool em dev** fica no `globalThis` para o HMR não vazar conexões.
- **Testes: `drizzle-orm/pglite`** (`@electric-sql/pglite`), Postgres em processo, aplicando as
  migrações de `drizzle/` com o migrator do PGlite. Mesma API de `db.transaction()` — o módulo de
  banco é trocado no teste, o código de domínio não muda.
- **Não use `db.batch`**: ele não existe no driver de teste.
- **`time` é texto.** O Drizzle e o `pg` devolvem `time` como `"HH:mm:ss"` e aceitam `"HH:mm"` na
  entrada; o app trafega `"HH:mm"` (`fromDbTime`/`toDbTime` em `src/features/admin/timeOfDay.ts`).
  `CHECK` violado = SQLSTATE `23514`; índice único violado = `23505`.
- **Erro do driver embrulhado.** O Drizzle 0.45 coloca o erro do driver em `error.cause`: o SQLSTATE
  e o nome do índice estão em `error.cause.code` e `error.cause.constraint`. Use `sqlStateOf`,
  `constraintOf` e `isUniqueViolation` (`src/features/admin/dbErrors.ts`), nunca `error.code` direto.
- **Nome único sem diferença de caixa** = ``uniqueIndex("…").on(sql`lower(${t.name})`)``; composto por
  setor: ``.on(t.sectorId, sql`lower(${t.name})`)`` (esse índice já cobre a FK `sector_id`, então não
  há `index()` separado). Verificado no Neon de dev: `datcollate = datctype = C.UTF-8` e
  `lower('ÁGUA') = lower('água')`, então "Água" e "ÁGUA" colidem em produção como no PGlite.
- **`FOR UPDATE`:** `tx.select(…).from(t).where(…).for("update")` roda no `pg` e no PGlite; o domínio
  usa para trancar os administradores ativos (último admin) e as linhas de um setor (reordenar).
- **O dashboard lê a mesma fonte do histórico (Fase 5).** `historySource` e `historyPairsSql` (`features/handovers/history.ts`, extraídas
  em commit só de refatoração) alimentam a lista `/passagens`, os números das Passagens e o CSV: esperadas, situação e "sem passagem"
  nunca têm SQL próprio, então número e lista não divergem. A coluna `u.expected` marca o par encerrado. `endsLocalSql(dia)` e
  `nowLocalSql(now)` escrevem o fim do turno e o "agora" em São Paulo (o `now` injetado entra como `${now.toISOString()}::timestamptz`).
- **Zeros e dias sem contagem vêm do SQL, nunca do JS:** `generate_series(from::date, to::date, '1 day')` para a série diária dos
  Controles (2N dias, os zeros incluídos) e para os pontos do Estoque (`null` no dia sem contagem); `DISTINCT ON (item_id)` com
  `ORDER BY operational_date desc, ends_local desc, delivered_at desc, id desc` para "a última contagem"; `count(*) filter (where …)`
  para as situações. `bigint` e `sum` voltam como texto: `.mapWith(Number)`; `avg` e `extract(epoch …)` ganham `::float8`. Nunca
  `rows.length` como número do painel e nunca soma de pontos ou de fatias em JS.
- **Tabela `request` sem alias** nas consultas do dashboard: os fragmentos de `features/requests/sql.ts` escrevem `"request"` por extenso;
  `request r` falha com `missing FROM-clause entry for table "request"`.
- **`db.select({ … })` sem `.from()` não executa** nesta versão do Drizzle (o builder não é
  "thenable"). Para um SELECT só de subconsultas use ``.from(sql`(values (1)) as one(n)`)``
  (`getAdminOverviewCounts`). `count(*)` volta como `bigint` (texto no driver): converta com
  `.mapWith(Number)` ou use o `count()` do `drizzle-orm`.
- **Subconsulta correlacionada:** num `SELECT` de uma tabela só o Drizzle tira o prefixo das colunas; dentro de
  ``sql`(select … where u.sector_id = ${sector.id})` `` o `"id"` resolveria para a tabela de dentro. Escreva
  a coluna externa por extenso (`"sector"."id"`) ou use JOIN/GROUP BY, e teste com dois registros de
  contagens diferentes (`listSectors`).
- **`FOR SHARE`:** a checagem de "setor ativo" (`updatePerson`, `setPersonActive`, `createTeamInvite`,
  `createShift`, `createItem` e, na Fase 4, `createRequest`, `moveRequest`, `cancelRequest`, `addComment` e `deleteComment`) lê o setor com `.for("share")` dentro de `db.transaction`; serializa com o
  `FOR UPDATE` de `setSectorActive`. Fora de transação a trava some no fim do statement. Nas solicitações a leitura é `lockSectorShare` (`features/requests/loaders.ts`), e `createRequest` lê também o destino da lista e os itens de estoque com `.for("share")`.
- **Identity `ALWAYS` para ordem total (`request_status_event.seq`).** `integer("seq").notNull().generatedAlwaysAsIdentity()`: o
  banco atribui a ordem de inserção. `changed_at` empata o tempo todo (criação e primeiro movimento com o mesmo `now`; os
  testes injetam o mesmo relógio) e o `id` é uuid aleatório, então **toda** ordenação de eventos é `changed_at, seq`, nunca
  `id` (verificado: `DISTINCT ON … ORDER BY changed_at DESC, id DESC` errou o status em 26 de 50 execuções). Na migração
  gerada a identity fica dentro do `CREATE TABLE` (nenhum `CREATE SEQUENCE` solto) e valor explícito em `seq` é recusado
  (`428C9`).
- **`DISTINCT ON` para "o último até um instante"** (`listOpenRequestsAtDelivery`): CTE com
  `db.$with("last").as(db.selectDistinctOn([requestStatusEvent.requestId], { … }) … .orderBy(requestId, desc(changedAt), desc(seq)))`
  filtrada por `changed_at <= T`; o filtro "aberta" (`to_status in (…)`) fica na consulta **externa**, nunca dentro do `DISTINCT ON`
  (dentro, pegaria o último evento aberto de uma solicitação já entregue antes de T). As colunas do CTE entram nos fragmentos
  de SQL (`daysInStatusSql`, `staleSql`) como colunas, sem `.as()`.
- Convenções de schema: ids `uuid` com `defaultRandom()` (ou `text` se houver motivo); timestamps
  `timestamptz` com `defaultNow()`; `index()` em toda FK e coluna de filtro; nomes de tabela e
  coluna em `snake_case` no banco (`casing: "snake_case"` se adotado — decidir na primeira tabela).
- **Migrações:** `bun run db:generate` → revisar o SQL em `drizzle/` → `bun run db:migrate`
  (usa `DATABASE_URL_UNPOOLED`). `db:push` só em banco de dev descartável. `db:studio` para
  inspecionar.
- `drizzle.config.ts` carrega `.env`/`.env.local` com `@next/env` — mesmas regras do Next — e usa
  a URL **direta** via `resolveDatabaseUrls()`.
- Branch do Neon para dev/preview é a forma barata de ter banco descartável.

## 6. Componentes de registry de terceiros (KokonutUI) — D17

- O registry vem declarado no `components.json` (`"registries": { "@kokonutui": "https://kokonutui.com/r/{name}.json" }`).
  Sem essa chave, `bunx shadcn@latest add @kokonutui/<nome>` falha (registry não configurado).
- Entram **pelo CLI**: `bunx shadcn@latest view @kokonutui/<nome>` mostra o código e
  `bunx shadcn@latest add @kokonutui/metric-card @kokonutui/spending-ring --yes` grava em
  `src/components/kokonutui/` (os dois não trazem dependência nova; o `spending-ring` foi
  substituído pelo `SituationDonut` e removido em 2026-12-03, e só o `metric-card` segue lá). Depois de todo `add`, rode
  `git status` e restaure (`git checkout -- src/components/ui/<arquivo>.tsx`) qualquer primitivo
  que o CLI tenha tocado: o CLI nunca decide sozinho sobre um arquivo que já existe.
- O primitivo `chart` (recharts; sem uso nas telas desde 2026-12-03, P147) puxa o `card.tsx`, que já existe: `echo n | bunx shadcn@latest add chart --yes`.
  O `--yes` **não** responde o prompt "overwrite?" (sem stdin o CLI aborta e não grava nada; não
  existe `--skip-existing`); o `n` recusa e o CLI grava só `src/components/ui/chart.tsx`,
  acrescenta `"recharts": "3.8.0"` ao `package.json` e relata `Skipped 1 file: card.tsx`.
  Fixe junto, no mesmo commit, `bun add --exact react-is@19.3.0`: o `react-is` que o Bun içou é o
  17.0.2 (do `pretty-format`), que satisfaz o peer do recharts mas não reconhece elementos do
  React 19, e o `isFragment` do recharts falharia em silêncio. Nunca `Fragment` dentro de um
  gráfico do recharts.
- **Adaptação obrigatória na instalação** (o código vem em inglês e com cor crua):
  1. trocar `zinc-*`/`emerald-*`/`rose-*`/`orange-*`/`sky-*`… por tokens (`foreground`,
     `muted-foreground`, `border`, `muted`, `card`, `chart-1..4`, `*-foreground` das situações);
     a cor pertence à entidade (turno, situação) e nunca cicla; `chart-5` e acima são proibidos
     (guarda em `chartPalette.test.ts`);
  2. textos e `Intl.NumberFormat`/datas em **pt-BR** (`formatInteger`, `formatDecimal`, `formatDateBR`);
  3. número com unidade, sem moeda; `export default` vira export nomeado (`MetricCard`; o `SpendingRing` virou o `SituationDonut`);
  4. `metric-card`: período **controlado** pelo dashboard (prop), sem as pílulas internas; os
     dados cobrem **2× o período** (ele compara com o período anterior); o cartão **nunca soma**:
     o total, o total anterior, o total de cada dia e o de cada turno vêm do SQL;
  5. estados: vazio ensina (sem passagens, sem fatia), um segmento só, mais de quatro turnos
     (do 5º em diante a cor neutra, cada turno com a própria linha);
  6. `motion-reduce:` nas transições CSS e `prefers-reduced-motion` nas animações em JS; alvo de
     toque ≥ 44px abaixo de `md`; alternativa em texto (`aria-valuetext`, tabela `sr-only`);
  7. **React Compiler**: o `spending-ring` cru faz o Compiler desistir do componente inteiro, em
     silêncio (o `bun run build` não avisa). Evite parâmetro padrão que lê ref, função que se
     reagenda dentro do próprio `useCallback` e `let` reatribuído dentro de `useMemo`; confira
     com `bun scripts/rc-check.mjs <arquivos>` (cada arquivo com `compiled` ≥ 1 e nenhum `CompileError`; o script é do repositório e sai com código 1 se algum arquivo falhar).
- São `"use client"` com animação própria (respeitam `prefers-reduced-motion`). Recebem dados
  já agregados no servidor — nunca buscam nada.
- Registre cada um no `ui-registry.md`, com as adaptações feitas.

## 7. Zod 4 · instalado na Fase 1

- Fonte da verdade dos contratos das Server Actions; tipos com `z.infer`.
- O **mesmo** schema valida no servidor e dá feedback no client.
- Em uso: `parseAuthEnv` (`src/lib/auth/env.ts`). API do Zod 4: `z.url()` (não `z.string().url()`) e mensagem por `{ error: "…" }`.
- **Fase 2:** os schemas das Server Actions de `/admin` ficam em `src/features/admin/schemas.ts` (sem
  `server-only`): o mesmo schema valida no formulário e na action. `firstFieldErrors(error)` percorre
  `error.issues` e guarda a 1ª mensagem por campo (`issue.path[0]`; `z.flattenError` tiparia `fieldErrors` como `{}`); `.refine` com `path` marca o campo certo
  (`endsAt`, `sectorId`, `unitOther`).

## 8. Better Auth 1.7 + passkey

> A doc atual é https://www.better-auth.com/docs e o código em `node_modules/better-auth/dist`. A CLI atual é o pacote `auth` (`bunx auth …`), **não** `@better-auth/cli` (defasado). Versão fixada em `1.7.27` junto com `@better-auth/passkey` e `@better-auth/core`.

- **Fábrica, não singleton (T1).** `createAuth(db, env)` recebe o banco; o singleton `auth` de `src/lib/auth/index.ts` só existe no app. Teste e E2E usam a fábrica.
- **Schema à mão + guarda (T3).** `src/db/schema/auth.ts` copia a saída da CLI, trocando `user.sector_id` por `uuid` com FK. A CLI não consegue importar a config (cadeia `server-only` + schema), então o teste guarda com `getAuthTables` compara o schema com o que a lib espera: ao atualizar o Better Auth, rode a CLI numa pasta à parte, compare e ajuste o arquivo.
- **Convite no `user.create.before` (T4, T5).** Consome o convite lido do cookie e injeta `role` e `sectorId` (`inviteSignupData`); **não** força `emailVerified` (o convite não prova o e-mail: fica `false` no e-mail e senha e com o valor do provedor no social); o `after` grava `used_by`. Sem `ctx` o hook recusa. Cadastro por e-mail já existente falha **antes** do hook e não gasta convite (há teste).
- **Adapter sem `transaction` (T6).** Ligado, o hook consultaria fora da transação e o PGlite (uma conexão) travaria.
- **`APIError` com `code`.** Em hook, todo `throw` é `APIError` de `better-auth/api` com `code`; `Error` comum vira 500 sem corpo, e no callback OAuth só `APIError` com `code` vira redirect `?error=<code>`. Na tela, **nunca** renderize `error_description` (texto do servidor na URL): use só `authErrorMessage(code)` (mapa `AUTH_ERROR_MESSAGES`, com fallback).
- **Sem `cookieCache` e sem `nextCookies()` (T7).** Desativação vale na hora. Cadastro, login e passkey vão pelo `authClient` (HTTP, onde o rate limit atua); nenhum `auth.api.sign*` roda em Server Action. **Única exceção, só no modo demo:** `signInAsVisitorAction` (`src/features/demo/visitorLogin.ts`) chama `auth.api.signInEmail({ returnHeaders: true })` com a senha do servidor (`DEMO_VISITOR_PASSWORD`, que nunca chega ao navegador) e repassa os `set-cookie` ao `cookies()` do Next à mão (`sessionCookies.ts`, o que o `nextCookies()` faria, sem registrar o plugin). Como o limiter do Better Auth não atua fora do router HTTP, a action tem o rate limit próprio (`visitorRateLimit.ts`: um `upsert` em `rate_limit`, 10 por 60 s por IP, chave `demo-visitor|<ip>`).
- **Cadastro aberto só na demo (D-demo).** O `user.create.before` da `createAuth` é o portão único também lá: com `CLOSERY_DEMO=1` o usuário novo vira administrador sem setor, sem consumir convite, recusa o domínio reservado (`closery-demo.example`) e o teto de 300 contas (`SIGNUP_DEMO_EMAIL_RESERVED`, `SIGNUP_DEMO_LIMIT`); sem a variável o cadastro segue só por convite. Quem **semeia** contas não usa `auth.api.signUpEmail` com a demo ligada (recusaria o domínio reservado): o `demo:seed` insere direto no banco.
- **Rate limit (T8).** Better Auth com `storage: "database"` (tabela `rate_limit`), ligado só em produção: `/sign-in/email` 30 por 60 s e `/sign-up/email` 10 por 60 s (`customRules` da `createAuth`); os demais `/sign-in*` e `/sign-up*` (social) seguem o padrão do Better Auth, 3 por 10 s; os endpoints de passkey ficam em `/passkey/*` e caem no padrão geral de 100 por 10 s. A janela conta a partir da **última** requisição permitida (cada requisição aceita move `lastRequest`). IP: sem `trustedProxies`, o Better Auth só confia em `x-forwarded-for` quando ele tem **um único valor**; com vários valores todos caem num balde compartilhado por caminho (`no-trusted-ip|<path>`); na Vercel o cabeçalho tem um valor só. No bloqueio (429) a tela mostra `Muitas tentativas nesta rede. Espere um minuto e tente de novo.` (código `RATE_LIMITED`, deduzido de `status === 429` em `errorCodeOf`). Atua só no router HTTP (`/api/auth/*`), nunca em `auth.api.*` chamado direto. Uma `customRules` com a mesma path sobrescreve a regra especial padrão.
- **Endurecimento da Fase 6 (`createAuth.ts`).** (1) `advanced.ipAddress.ipAddressHeaders: ["x-forwarded-for"]`, só ele: a Vercel o sobrescreve com o IP do cliente; `x-real-ip` e `x-vercel-forwarded-for` seriam forjáveis fora dela (P22). (2) `verification.storeIdentifier` com `overrides: { "reset-password:": "hashed" }` (`RESET_PASSWORD_PREFIX`): o banco guarda só o hash do token de redefinição; o resto continua `plain`. (3) `emailAndPassword.revokeSessionsOnPasswordReset: true`; continua **sem** `sendResetPassword` (`POST /request-password-reset` responde `RESET_PASSWORD_DISABLED`). (4) `user.create.after` apaga o cookie `closery_invite` com `setCookie(..., { ...inviteCookieOptions(...), maxAge: 0 })` (P16). (5) `logger: { log }`: o logger padrão imprime o erro cru e o erro do Drizzle carrega o SQL e os parâmetros; só o nível `error` (com o `Error` dos argumentos ou `null`) e o aviso `Rate limiting could not determine a client IP` passam, os dois por `logServerError` (contextos `better-auth` e `better-auth:ip-desconhecido`); os outros avisos são descartados. (6) `onAPIError: { throw: true }` + o embrulho do route handler: sem isso o roteador do `better-call` imprime `# SERVER_ERROR: <erro>` com `console.error` por conta própria quando a exceção não é `APIError` (o erro do Drizzle carrega o SQL e os parâmetros), fora do alcance do logger. Com `throw: true` o `onError` do Better Auth relança; o `catch` do roteador devolve a resposta normal para `APIError` (nada muda para ele: 401 e o código de erro de sempre) e relança o resto, então aquela linha nunca roda. `src/app/api/auth/[...all]/route.ts` embrulha `GET` e `POST` de `toNextJsHandler(auth)` em `try/catch`: `unstable_rethrow(error)`, `logServerError(error, "better-auth")` e `Response` 500 sem corpo (não cria rota nova). **Resíduo (P75):** só o `⨯ Error` que o próprio Next imprime para erro não tratado de Server Component e de rota.
- **Redefinição pelo admin (Fase 6, T5).** O `POST /reset-password` só procura a `verification` `reset-password:<token>` (hash, por causa do `storeIdentifier`) com `value = userId`; a exigência de `sendResetPassword` existe só no `/request-password-reset`. Quem grava é sempre o `(await auth.$context).internalAdapter.createVerificationValue` (respeita o hash): nunca `db.insert(verification)` com o token cru. O erro de token vencido, usado ou inexistente é `INVALID_TOKEN` (400; mapeado em `AUTH_ERROR_MESSAGES`). Os testes do `createPasswordResetLink` fazem o reset de verdade pelo `auth.handler` (precisa do cabeçalho `origin`) e são o guarda contra mudança do formato interno em upgrade do Better Auth.
- **Teste de IP (`ipUnknown.test.ts`).** O Better Auth decide "é teste?" quando o módulo carrega (`NODE_ENV=test` ou `TEST` verdadeiro; o Vitest define `TEST=true`) e, sendo teste, devolve `127.0.0.1` em vez de cair no balde `no-trusted-ip`. Para provar o comportamento de produção o teste fixa `NODE_ENV=production` e `TEST` vazio dentro de `vi.hoisted`, em arquivo próprio (o aviso de IP sai uma vez por processo).
- **Vínculo implícito desligado (T13).** `account.accountLinking.disableImplicitLinking: true`; o código `account_not_linked` está no mapa de mensagens.
- **Códigos do WebAuthn (T14).** `signIn.passkey` e `addPasskey` devolvem o código cru do `@simplewebauthn/browser` quando a cerimônia falha no navegador; traduza com `passkeyErrorCode(code, "authenticate" | "register")` antes de `authFormError`. Não acrescente esses códigos ao `AUTH_ERROR_MESSAGES` (os testes da Tarefa 6 comparam as chaves por igualdade).
- **Social (T9).** `disableImplicitSignUp: true`. Em `/entrar` use `requestSignUp: false` (sem conta: `?error=signup_disabled`); no convite use `requestSignUp: true` com o cookie já gravado. Facebook sem e-mail volta `email_not_found`. Apple só na Fase 6 (P6).
- **Cookie do convite (T10).** `closery_invite`, `httpOnly`, `SameSite=Lax` (Strict não volta no callback OAuth), `Secure` em produção, `path=/`, 1 h; gravado por `armInvite`, nunca por página; apagado no `user.create.after` depois do cadastro (P16).
- **Campos adicionais** (`role`, `sectorId`, `deactivatedAt`, `profileCompletedAt`, `avatarFace`, `avatarBg`) com `input: false`: o valor enviado pelo cliente é descartado (ou dá 400); só o hook define `role` e `sectorId`, e só a action do perfil (`saveProfile`) grava o perfil e o avatar. Os três últimos entram na sessão (`AUTH_USER_ADDITIONAL_FIELDS`, `schemaGuard.test.ts`) para o `toAuthz` calcular `profileCompleted` e `avatarVersion` (o `?v=` do avatar, `§19`); o `getSession` do Better Auth não traz campo que não está na lista. **O `POST /api/auth/update-user` (o `updateUser` do Better Auth) ainda grava o `name` sem a regra de 1 a 40 caracteres do perfil (P153):** a interface nunca o chama, o nome do perfil passa pela `saveProfileAction` (Zod, NFC, espaços colapsados), e só quem monta a requisição à mão escreve um nome fora da regra; papel, setor, desativação, perfil e avatar ficam fora do `updateUser` (`input: false`).
- **Sessão no servidor.** `getAuthz()` (`cache()` do React) dentro de `<Suspense>` (Cache Components); nunca em função `"use cache"`; Server Component não grava cookie: por isso `getAuthz` lê com `query: { disableRefresh: true }` (sem renovar; a checagem de expiração vem antes) e a única renovação é do `SessionKeepAlive` (cliente, no layout `(app)`): `authClient.getSession()` uma vez ao montar, e o `/api/auth/get-session` HTTP regrava banco e cookie juntos quando a sessão passa do `updateAge` (1 dia). Conferido em `better-auth/dist/api/routes/session.mjs`: expiração ~linhas 156-166, `disableRefresh` ~linhas 171-182 e 187, ramo `needsRefresh` → `updateSession` + `setSessionCookie` ~linhas 201-216.
- **Sessões ativas da Conta (P144).** Listar é leitura Drizzle da tabela `session` (`loadActiveSessions`), **não** `auth.api.listSessions`: o endpoint usa `freshSessionMiddleware` e responde 403 `SESSION_NOT_FRESH` para sessão com mais de 1 dia (`freshAge`), e a lista sumiria para quem entrou ontem; afrouxar o `freshAge` enfraqueceria o `addPasskey`. O token nunca é selecionado: o cliente só recebe o `id` da linha. Revogar usa o Better Auth: `auth.api.revokeSession({ headers, body: { token }, query: { disableRefresh: true } })` e `auth.api.revokeOtherSessions({ headers, query: { disableRefresh: true } })` (`sensitiveSessionMiddleware`, sem frescor); o `disableRefresh` evita que a leitura da sessão de quem pede estenda `expiresAt` no banco sem o cookie, como no `getAuthz`. O `revokeSession` da biblioteca devolve `status: true` e **não apaga** quando o token é de outra pessoa, então o domínio acha a sessão pelo `id` entre as da própria pessoa (`userId` do actor, `expiresAt > now`) e só então passa o token (não achou = `NOT_FOUND`, a mesma resposta para id alheio, inexistente e vencido). Código: `src/features/sessions/` (`activeSessions.ts`, `revokeSessions.ts`, `userAgent.ts`, `lastAccess.ts`, `schemas.ts`, `messages.ts`) e `src/app/(app)/conta/actions.ts`; os testes abrem sessões de verdade pelo `signInEmail` (`test/openedSessions.ts`), que é o guarda contra mudança da biblioteca em upgrade. **Limite conhecido:** o `revokeOtherSessions` do Better Auth lista as sessões com o `findMany` do adaptador, sem limite próprio, que cai no padrão de 100 linhas; quem passa de 100 sessões abertas encerra no máximo 100 por chamada, e o `count` do nosso SQL (o do toast) pode passar do que saiu (P178). O `NOT_FOUND` de uma lista velha não revalida pela action (`runAction` só revalida em `ok`): o `ActiveSessions` chama `router.refresh()` nesse caso.
- **A configuração da operação (PR B).** Não é dado de sessão: `operation_settings` é uma tabela de **linha única** (`id = 'operation'`, check `operation_settings_singleton`; `setup_completed_at` nulo = por concluir; gravado uma vez; linha ausente vale nulo) lida por `getSetupCompletedAt()` (`cache()` por requisição) no portão do administrador (§1). Diferente do perfil, o valor **não** entra em `AUTH_USER_ADDITIONAL_FIELDS`: é da operação, não da pessoa, e muda para todos os administradores de uma vez. Quem escreve é `completeSetup` (transação com a linha travada `FOR UPDATE`; as exclusões e cópias do onboarding a travam com `FOR SHARE` e recusam depois da conclusão); `lockSetupState` garante a linha antes de travá-la. A `0007` insere a linha: concluída se o banco já tem setor, nula se não tem. Nos testes, `setSetupCompletedAt(db, data | null)` (`test/fixtures.ts`) grava ou apaga; o `resetDb` esvazia a tabela (`TABLES` em `test/db.ts`).
- **Passkey.** `addPasskey` exige sessão recente (`SESSION_NOT_FRESH`); `rpID` e origem derivam de `BETTER_AUTH_URL`; passkey de `localhost` não vale em produção e o domínio de preview da Vercel é outro. Login: `autoComplete="username webauthn"` + `signIn.passkey({ autoFill: true })` e o botão.
- **Env.** `BETTER_AUTH_SECRET` (≥ 32 caracteres) e `BETTER_AUTH_URL` precisam existir também no build e na Vercel.

## 9. Vitest + PGlite + Testing Library

- **Comandos:** `bun run test` (= `vitest run`) e `bun run test:watch`. **Nunca `bun test`** (é o runner do Bun). Node ≥ 22.12 (exigência do Vitest 5).
- **`vitest.config.ts`** usa `test.projects`: `node` (`src/**/*.test.ts`, `test/**/*.test.ts`, globalSetup) e `dom` (`src/**/*.test.tsx`, jsdom, setup do Testing Library). `resolve.tsconfigPaths: true` resolve `@/*` (sem `vite-tsconfig-paths`) e não há `@vitejs/plugin-react`. Filtrar: `bunx vitest run --project node`.
- **`server-only`** é trocado por `test/empty.ts` com `test.alias` (caminho absoluto via `fileURLToPath`; `URL.pathname` gera `/C:/…` no Windows).
- **Dump migrado.** `test/global-setup.ts` migra `./drizzle` uma vez e grava `node_modules/.cache/closery-test/migrated.tar`; `createTestDb()` carrega o dump (~1,4 s contra 3 a 6 s de `initdb` + migrate) e é regerado a cada execução. Um PGlite por arquivo de teste (`beforeAll`/`afterAll`).
- **`resetDb(client)`** apaga as linhas de `TABLES` com `session_replication_role = replica`; o teste `test/db.test.ts` compara `TABLES` com `pg_tables`: tabela nova no schema exige atualizar `TABLES`.
- **PGlite não prova concorrência.** É uma conexão só e serializa tudo: `Promise.all` de dois consumos passa até com `SELECT` + `UPDATE` não atômico. Escreva a atomicidade no SQL (um `UPDATE … RETURNING`), teste a invariante em sequência (o segundo consumo devolve 0 linhas) e revise a forma da query; corrida real só contra um Postgres de verdade (branch do Neon), registrada como limite aceito.
- **Injeção de `db`** é o padrão; `vi.mock("@/db", async () => …createTestDb)` (factory assíncrona, `vi.mock` é içado) para a camada fina (actions e route handlers) e para os Server Components de lista que leem o PGlite (`ShiftsAdmin`, `ItemsAdmin`); o projeto `dom` roda o mesmo `globalSetup`, com timeouts de 15 s/30 s.
- **Componentes:** `@testing-library/react` + `user-event` + `@testing-library/jest-dom/vitest`, com `cleanup()` no `afterEach` (sem `globals`). Página assíncrona não renderiza no Vitest; folha assíncrona pode ser testada com `render(await Componente())` e sessão mockada; a composição fica no Playwright.
- **jsdom 28** (o 31 exige Node ≥ 22.22.2). jsdom não tem `window.matchMedia`, que o `useIsMobile` do sidebar chama: `test/setup-dom.ts` faz o polyfill (desktop por padrão). O `hover` do user-event não abre o Tooltip do Base UI: use `fireEvent.pointerEnter` + `mouseEnter`.
- **Auth em teste:** `createTestAuth(db)` e `signUpWithInvite(auth, token, …)` (o convite vai no header `cookie: closery_invite=…`). O rate limit não afeta `auth.api.*`.
- **Permissão em teste de domínio e de action:** `authzOf({ role, … })` (`test/authz.ts`) monta o
  `Authz` (admin sempre com `sectorId` nulo); a action de operador, com `requireAdmin` mockado para
  lançar `notFound`, não toca o banco. **Guardas estáticos** que leem arquivos: `appPagesAuth.test.ts`
  (páginas), `actionsAuth.test.ts`, `actionsInventory.test.ts` e `actionsGuards.test.ts` (actions e
  qualquer `"use server"`), `pendenciasDoc.test.ts` (índice, seções e próximo id de `pendencias.md`) e
  `uiRegistryDoc.test.ts` (todo componente de `/admin`, `/passagens` e `/solicitacoes` e cada primitivo novo aparece em `ui-registry.md`). Na Fase 4 o `appPagesAuth.test.ts` ganhou a lista fechada `NULL_SLOT_PAGES` (páginas do slot `@detalhe` que só devolvem `null`: desde o PR B, `@detalhe/page.tsx` e as nove do espelho por segmento, §14) e o harness dos testes de migração é `test/migrations.ts`. No PR B entrou `src/app/routeStructure.test.ts`, que roda o validador de rotas do próprio Next sobre a árvore real de `src/app` (§1).
- **Route Handler (Fase 5).** Testa-se chamando `GET(new Request("http://closery.local/api/dashboard/export?periodo=7"))` com
  `@/lib/auth/session` (`requireUser`), `@/db` (getter que registra o toque no banco) e `next/headers` (`cookies`) mockados e o
  relógio falso. **O BOM se prova em bytes:** `new Uint8Array(await res.arrayBuffer())` e os 3 primeiros bytes `239, 187, 191`;
  `res.text()` remove o BOM e esconderia o defeito. Sem sessão, `requireUser` lança o `NEXT_REDIRECT` e o banco não é tocado. O teto
  (413) se prova num arquivo à parte que mocka o domínio (`route.tooLarge.test.ts`): o teto real não se alcança com dados de teste.
  `src/app/routeHandlersAuth.test.ts` varre todo `route.ts` de `src/app` (lista fechada `PUBLIC_ROUTE_HANDLERS`: `api/auth/[...all]`
  e `api/health`): só `GET`, `requireUser()`/`requireAdmin()` na primeira instrução, sem `"use cache"`.
- **O mundo do critério de pronto (Fase 5).** `test/dashboardWorld.ts` (`seedDashboardWorld`) semeia um cenário só (2 setores ativos e 1
  inativo, turnos, passagens confirmadas, aguardando, não confirmadas, sem passagem, uma correção feita por `correctHandover` e 12
  solicitações) com os números esperados escritos à mão; `dashboardWorld.test.ts` os confere com leitores crus e oráculos em JS
  (`rawHandovers`, `oracle*`: nunca a mesma SQL do painel) antes de os blocos e o CSV dependerem deles; `criterioDePronto.test.ts` tem um
  `describe` por bloco (Passagens, Controles e Estoque, Solicitações, CSV). Caso que precisa de dado fora do mundo (5º turno, fim do turno
  == agora, outro `now`) semeia o próprio cenário no próprio arquivo.
- **Gráficos no jsdom.** Os gráficos do dashboard (o `StockTrendChart` em barras de HTML e CSS, o `MetricCard` e o `SituationDonut` em SVG
  escrito à mão) renderizam no jsdom sem preparo. O recharts 3.8 com o `ChartContainer` (hoje só no teste de `ui/chart.tsx`, P147)
  renderiza sem `ResizeObserver` (usa `initialDimension`): não substitua; só
  um teste que precise medir largura faz `vi.stubGlobal` no próprio arquivo, nunca em `test/setup-dom.ts`. O limite de erro de bloco
  (`catchError` de `next/error`) roda no jsdom (só lê contextos que valem `null` fora do App Router): teste o limite real, com
  `console.error` espionado e silenciado. Componente servidor async (`DashboardScreen`, os quatro blocos): `render(await Componente(props))`.
- **Relógio em componente servidor:** `RequestsScreen`, `RequestDetail`, `NewHandover`, `HandoverDetail` e `HomeHandovers` leem `new Date()` (janela de 30 dias, "parada", turno sugerido). O teste usa `vi.useFakeTimers({ toFake: ["Date"] })` + `vi.setSystemTime(spDate(…))` (só o `Date` é falso: PGlite e o resto seguem reais) e restaura com `vi.useRealTimers()` no `afterEach`; nunca depende do dia em que roda.

## 10. Playwright + pglite-socket

- **Comando:** `bun run test:e2e` (= `playwright test`); Chromium (`bunx playwright install chromium`; no CI Linux, `--with-deps`).
- **`playwright.config.ts`:** `webServer` em **array** e em ordem: (1) `bun e2e/start-db.ts` com `port: 54329` (espera TCP; `port` consta como obsoleto na doc, mas o banco não fala HTTP), `reuseExistingServer: false`; (2) `bun run build && bun run start -p 3200` com `url` em `/api/health`, timeout de 300 s. `use.baseURL` explícito (obrigatório com array) e `workers: 1` (um PGlite serializa tudo).
- **Env do `webServer`** é mesclado a `process.env` e o Next não sobrescreve variável já definida (nem string vazia): `DATABASE_URL` e `DATABASE_URL_POOLED` apontam para o socket (o E2E nunca toca o Neon) e `GOOGLE_*`/`FACEBOOK_*` = `""` desligam o social mesmo com credenciais no `.env.local`.
- **pglite-socket:** `maxConnections` precisa ser maior que o `max` do Pool do app (10) mais as conexões do teste (usamos 20); com o padrão (1), a segunda conexão cai com `Connection terminated unexpectedly`. Banco em memória, descartado a cada execução.
- **Produção no E2E.** O app roda com `next start` (`NODE_ENV=production`), então o rate limit está ligado (cadastro por e-mail: 10 por 60 s por IP): cada teste manda `x-forwarded-for` próprio (fixture `clientIp`, repetida em `auth.spec.ts` e `cadastros.spec.ts`) e nenhum faz mais de 2 cadastros.
- **Passkey:** autenticador virtual via CDP (`e2e/virtual-authenticator.ts`), só Chromium, criado **antes** do clique que dispara o WebAuthn. Com ele o autofill de `/entrar` entra sozinho ao abrir a página; o teste do botão desliga `isConditionalMediationAvailable` com `addInitScript`.
- **Base UI:** navegação com cara de botão é `<Link className={buttonVariants()}>` (role link); `Button render={<Link />}` daria role=button e não é usado para navegação. No spec: `getByRole("link")` para "Agora não" e para os itens da sidebar.
- **`/admin` do operador:** confira o texto "Página não encontrada" e o `<title>`, nunca o status (com streaming é 200).
- **`e2e/solicitacoes.spec.ts` (Fase 4).** `/solicitacoes` sem `visao` renderiza o Quadro **e** a Lista (a que não é a do tamanho
  da tela fica `display: none`): o spec abre `?visao=quadro` ou `?visao=lista` e acha colunas e grupos por CSS
  (`section:visible` com `h2`). Com o Sheet aberto o Base UI põe `aria-hidden` no resto da página e `getByRole` deixa de
  enxergar o que está por baixo: **dentro** do Sheet use `page.getByRole("dialog").getBy…`; **por baixo**, `page.locator(…)` e
  `getByLabel`. `getByText` de um título também casa o `#__next-route-announcer__`: use `locator("h1", { hasText })`. O botão
  do cartão e o ↗ têm nomes que se contêm: `getByRole("link", { name, exact: true })`. Toda `insertRequest` do E2E passa
  `createdAt` e `statusChangedAt` relativos a `Date.now()` (o padrão fixo da fixture é para o Vitest e sairia da janela de 30
  dias). Fechar o Sheet é o botão "Fechar"; depois `getByRole("dialog")` conta 0 e a URL volta à do Quadro. `/nao-existe`
  logado responde 404 com "Página não encontrada": o espelho do slot (§14) não cria rota para URL desconhecida (nenhuma
  rota começa com `/[...`; `routeStructure.test.ts`).
- **`e2e/dashboard.spec.ts` (Fase 5).** Os helpers (`PASSWORD`, `test` com `clientIp`, `text`, `unique`, `uniqueEmail`, `ago`,
  `signUpOperator(page, db, sectorId, name)`, `signUpAdmin`, `seedSector(db, { shiftCreatedAt })`) estão em `e2e/helpers.ts`; os quatro specs
  antigos continuam com as cópias deles (P55). `seedSector({ shiftCreatedAt: ago(10 * DAY_MS) })` cria o turno 00:00–23:59 no passado, para os
  dias do período terem pares encerrados e virarem "Sem passagem"; nunca se afirma o par de hoje (só encerra às 23:59). Números se acham
  **dentro da lista ou da região dele**: `getByRole("list", { name: "Números das passagens" })` e `getByRole("region", { name: "Solicitações" })`
  (cada situação aparece duas vezes nas Passagens, no número e na legenda do donut, e `/Entregues/` também casa `Entregues no período`).
  **Download:** `const downloading = page.waitForEvent("download")`, o clique em `Exportar CSV`, `download.path()` e `readFileSync` para
  conferir os bytes do BOM (`EF BB BF`); o navegador sugere o nome do `filename*` (UTF-8, o setor como está), não o ASCII. Para o CSV de
  outro escopo use `page.request.get("/api/dashboard/export?…")` (leva os cookies e o `x-forwarded-for` da página). Dentro de `(app)`, "Página não
  encontrada" se afirma pelo texto, pela barra lateral e por um só `main` (`getByRole("main")` com `toHaveCount(1)`), nunca por `response.status()` (o `notFound()` dentro do `<Suspense>` responde 200).
- **Pool do app no E2E (P49).** O dashboard faz várias leituras em paralelo e isso aumenta o `portal "" does not exist` do `pglite-socket` no log
  do `[app]` (é infraestrutura do E2E, não de produção). O resultado do spike da Fase 5 (3 execuções com o pool padrão e 3 com
  `DATABASE_POOL_MAX=1` só no `webServer` do app) está na `Atualização` de P49. A variável nunca existe na Vercel nem no `.env.local`.
- Cada teste cria os próprios dados (e-mail único, nomes fictícios). Login social ao vivo é checklist manual.
- **`e2e/cadastros.spec.ts`:** a linha de uma lista é um `<li>` dentro de `<main>` (`rowWith(page, texto)`),
  para não casar com a barra lateral; o link do convite sai do campo `Link do convite`;
  `countSessionsByEmail` (`e2e/db.ts`) prova que desativar apaga as sessões (P11). Setor, turno, item
  e destino de cada teste têm nome único (sufixo aleatório): o banco só é limpo entre execuções.
- **`e2e/touch-targets.spec.ts` (Fase 6, P12).** Viewport 390x844 com `hasTouch`; `smallTargets(page)` espera 500 ms (diálogo e menu em
  animação medem 43 px) e lista todo controle visível com menos de 44 px. Isenta só o link `inline` dentro de `p`/`li`/`label` com mais texto
  que ele (sem esse ancestral não há isenção: um `<a>` em `div`, `td` ou `span` é medido) e o link esticado (`after:inset-0`). `expect.soft` por
  tela: o relatório lista todos os achados de uma vez. O operador precisa de uma passagem entregue **ontem** com contagem (sem ela o
  `/dashboard` mostra o estado vazio e nem o link da última contagem nem o total do donut aparecem) e de uma solicitação; o admin abre o
  diálogo `Link de nova senha`. Tela nova entra na lista do spec.
- **`e2e/hydration.spec.ts` (PR B, guarda de hidratação).** No `next start`, antes de qualquer interação: cada página abre
  com `page.goto` (documento novo: depois de uma navegação no cliente a `Activity` deixa a página anterior escondida no
  DOM, e tudo pareceria duplicado), espera o título de nível 1 e o `networkidle`, tira o instantâneo com `snapshotDom` e
  reprova pelo `hydrationProblems` (os dois em `test/hydrationCheck.ts`, testados em `test/hydrationCheck.test.ts`):
  nenhum ou mais de um `main`, número de `h1` por `main` diferente do esperado, id repetido, id ou referência (`for`,
  `aria-labelledby`, `aria-describedby`, `aria-controls`) no formato do cliente (`_r_…_`; o do servidor é `_R_…_`) e erro
  de hidratação. `snapshotDom` vai como texto para o navegador: não pode usar nada de fora da função. Na produção o
  React 19 minifica o erro, e o Next o manda ao `reportError`: ele chega como `pageerror` com `react.dev/errors/418` (ou
  419, 424), não como `console.error` com "hydrat"; o spec escuta os dois e o verificador casa os dois. O 422 e o 423 não
  chegam com o código: o React põe o erro original no `cause`, e o `onRecoverableError` do Next reporta só o `cause`;
  esses dois quem pega é o DOM (o `_r_` e a duplicação). Cada página tem 15 s para a rede parar, com o nome dela na
  mensagem (uma rede que nunca para é o laço do `e2e/prefetch.spec.ts`). Nas
  telas de auth o título é o `<h1>` do `AuthHero` (1 `h1`; até as telas de acesso refeitas, 2026-12-03, era o `CardTitle` com `role="heading"`, 0 `h1`). Componente que só existe no cliente de propósito
  e gera `_r_` entra na lista fechada `CLIENT_ONLY_IDS` do spec (página, seletor, motivo), nunca num filtro genérico.
  A entrada que não acha mais um id do cliente reprova, então a página dela tem que mostrar o elemento em toda rodada:
  o próprio caso semeia o dado e fixa o setor na URL (no E2E os nomes de setor são sorteados, e sem `?setor=` o admin
  abre o primeiro em ordem alfabética). Desde 2026-12-03 a lista está vazia (`CLIENT_ONLY_IDS = {}`): a única entrada
  era o gráfico do Estoque, em que o recharts 3.8 não renderizava o `<svg>` no servidor (o tamanho do gráfico no store
  começava em 0 e só era gravado num `useEffect`), então o `<Line>` montava depois da hidratação e o id dele era sempre
  `_r_` (P119). O gráfico agora é HTML e CSS (`StockTrendChart`), vem pronto do servidor e não gera id: a entrada saiu,
  porque manter um seletor que não acha nada reprovaria, e qualquer `_r_` em `/dashboard` volta a reprovar.
  Página principal nova entra na tabela do spec, com o `h1` conferido no código.
- **`e2e/prefetch.spec.ts` (PR B, laço de prefetch).** Logado como admin, pede pelo router
  (`window.next.router.prefetch`) duas URLs do mesmo caminho com buscas diferentes, uma depois da outra, para cada rota
  que tinha catch-all no slot (`/passagens/nova` e as cinco de `/admin/*`). A primeira resolve a rota no servidor; a
  segunda sai da previsão do cliente (o spec confere que ela não pediu a própria árvore, `next-router-segment-prefetch:
  /_tree`) e não pode passar de 3 pedidos em 2 s (o laço fazia 60 a 90). Rota nova de `(app)` linkada com buscas
  diferentes entra na lista `PATHS` (§14). O caso (b) guarda o `SectorSwitcher` de `/admin/itens` e `/admin/turnos`
  com 6 setores, nos três usos que entravam no laço com o `admin/[...rest]`: trocar de setor pelo link, um link novo
  depois da carga e 6 links pedidos de uma vez a partir de `/conta`. Nenhuma URL pode passar de 3 pedidos na janela
  (com o catch-all, de 109 a 426). Tela nova com um seletor de links para a própria rota entra na lista
  `SWITCHER_PATHS`.
- **`getByLabel` casa por substring e sem diferenciar caixa, e conta o `aria-label`.** Com o olho "Mostrar senha" do `PasswordField`
  (telas de acesso, 2026-12-03), `getByLabel("Senha")` casa o input e o botão e o modo estrito reprova: nos campos de senha de
  `/entrar` e do convite use `getByLabel("Senha", { exact: true })` (o "Senha nova" de Redefinir senha não colide, mas o cartão dela
  se chama "Redefinir senha" justamente para não repetir o rótulo do campo). Região nomeada, botão ou campo novo cujo nome contém o
  de outro pede o mesmo cuidado.
- Duração: cerca de 1 min com o cache do Turbopack; 3 a 4 min na primeira vez.

## 11. GitHub Actions (CI)

- **Arquivo:** `.github/workflows/ci.yml`. Roda em todo `pull_request` e em `push` na `main`;
  `permissions: contents: read`; um push novo cancela a execução anterior do mesmo ref.
- **Dois jobs em paralelo (Ubuntu):** `checks` (`check-types`, `lint`, `test`) e `e2e`
  (`playwright install --with-deps chromium` + `test:e2e`, que já inclui o `next build`). O
  relatório do Playwright vira artefato por 7 dias.
- **Versões:** Bun `1.3.3` (igual ao `packageManager`) e Node 22 (Vitest 5 exige ≥ 22.12).
  Ações do GitHub pela tag de major (`checkout@v7`, `setup-node@v7`, `cache@v6`,
  `upload-artifact@v7`); ação de terceiro (`oven-sh/setup-bun`) **fixada por SHA de commit**.
  Ao atualizar, troque o SHA e o comentário da versão juntos.
- **Sem segredos.** O CI não usa o Neon nem credencial nenhuma: os testes usam PGlite e o E2E usa o
  `env` do `playwright.config.ts`. Nunca adicione `DATABASE_URL` real como secret do CI para
  testes.
- **Cache:** `~/.bun/install/cache` e `~/.cache/ms-playwright` pela hash do `bun.lock`;
  `.next/cache` pela hash de `bun.lock` + `src/**` + `next.config.ts`, **só pela chave exata** (sem `restore-keys`).
  O `.next/cache` guarda o cache do Turbopack do `next build` (`.next/cache/turbopack`). Tirar o `restore-keys` foi
  precaução (PR #21): o E2E (y) de Solicitações falhou uma vez com esse cache restaurado de outra versão do `src` (a
  página sem o token `--column`), mas passou com o mesmo cache na segunda tentativa. A causa segue aberta na P132.
- **Linux pega o que o Windows esconde:** caminho de import com caixa errada passa no Windows e
  quebra no CI. Se o CI falhar e local passar, desconfie primeiro disso.

## 12. Server Actions do admin (Fase 2)

- **Onde:** `src/app/(app)/admin/<cadastro>/actions.ts` (`"use server"`), uma por página; a regra de
  negócio fica em `src/features/admin/<cadastro>.ts` (recebe `db` e `now`). O arquivo só exporta
  funções `async`: tipos, constantes e schemas vivem fora dele.
- **Padrão de cada função exportada:** `requireAdmin()` na **primeira linha** (guarda
  `actionsAuth.test.ts`), depois `runAdminAction`:

  ```ts
  export async function createSectorAction(input: unknown) {
    const actor = await requireAdmin();
    return runAdminAction({
      actor,
      schema: createSectorSchema,
      input,
      run: ({ db, input }) => createSector(db, input),
    });
  }
  ```

- **`runAdminAction`** (`src/features/admin/runAdminAction.ts`, `server-only`) é, desde a Fase 4, um embrulho fino do **runner único `runAction`** (`src/features/admin/runAction.ts`, P33) com `revalidate: "/(app)/admin"`; o fluxo abaixo é o do `runAction`: `schema.safeParse` →
  falha vira `INVALID_INPUT` com `fieldErrors`; `run({ db, now, actor, input })`; `revalidatePath("/(app)/admin",
  "layout")` só quando `ok` (com route group o caminho é o do arquivo, como em `revalidatePath.md`); exceção inesperada passa por `unstable_rethrow` (deixa `redirect` e
  `notFound` seguirem) e, se for outra, vira `INTERNAL` com `logServerError(error, "runAction")` (uma linha JSON sem mensagem; code-standards §6) e texto fixo. Nunca devolve
  texto do banco.
- **Erro esperado volta como `AdminResult`** (`ok: false`, `code`, `message` pt-BR pronta); `throw` só para
  falha interna. Erro de nome repetido (23505) consulta o registro conflitante para dizer se ele está
  inativo.
- **Formulário controlado:** o componente guarda o estado, chama a action com um **objeto tipado** dentro de
  `useAdminAction` e só limpa o campo no sucesso; erro de campo vem de `fieldErrors`. Não use
  `useActionState`/`FormData` aqui: o React 19 limpa o formulário não controlado depois do envio.
- **Tempo e paginação:** o domínio recebe `now: Date` quando o tempo importa; listas usam `PAGE_SIZE = 50`
  e `?pagina=`, e a página fora do intervalo é clampada.

## 13. Passagem de turno (Fase 3)

- **Onde:** domínio em `src/features/handovers/*` (recebe `db: Db` e, quando o tempo importa, `now: Date`; devolve `AdminResult` com mensagem pt-BR pronta); Server Actions em `src/app/(app)/passagens/actions.ts` e `src/app/(app)/actions.ts`; telas em `src/components/passagens/*`. O arquivo `actions.ts` só exporta funções `async`; tipos, constantes e schemas vivem fora dele.
- **`runHandoverAction`** (`src/features/handovers/runHandoverAction.ts`, `server-only`): embrulho fino do `runAction` (§12) com `revalidate ? "/(app)" : null`. `schema.safeParse` → `run({ db, now, actor, input })` → `unstable_rethrow` (deixa `redirect` e `notFound` passarem) → `INTERNAL` com texto fixo. A diferença é o parâmetro `revalidate`: `false` no salvamento automático (revalidar re-renderizaria a tela enquanto a pessoa digita), `true` em entregar, confirmar e corrigir (`revalidatePath("/(app)", "layout")`, só quando `ok`). Cada action começa por `requireUser()` (a do setor, `requireAdmin()`).
- **Salvamento automático** (`useHandoverAutosave`): debounce de 800 ms **por campo**, **fila serial** (uma requisição em voo, porque duas Server Actions não têm ordem garantida e o valor velho poderia sobrescrever o novo) e coalescência (o valor mais novo de cada campo vence). `onBlur` envia já; falha mantém o que foi digitado, para a fila e mostra "Não salvo." com "Tentar de novo"; o evento `online` reenvia; `beforeunload` só enquanto houver algo não salvo; ao desmontar envia o pendente. "Entregar turno" e a troca de turno ou dia chamam `flush()` antes.
- **SQL do histórico** (`history.ts`): ``db.select({ … sql<string>`u.col` }).from(sql`(WITH … SELECT * FROM u) as u`)``, sem `db.execute` (o `Db` genérico não tipa o resultado). `timestamptz` cru volta como texto (`"2026-11-21 11:54:27.517+00"`) nos dois drivers: mapeie com ``sql<Date | null>`u.delivered_at`.mapWith(handover.deliveredAt)`` (a coluna do schema traz o decoder); `date` e `timestamp` sem fuso voltam como texto. O total (`count()`) e a página saem do mesmo CTE. O teste de paridade compara `hasShiftEnded` (JS) com o SQL de pares encerrados numa grade de horários (fim == agora conta como encerrado).
- **Cookie do setor** (`sectorCookie.ts`): `cookies().set` só em Server Function ou Route Handler, nunca em Server Component nem no `proxy.ts`; a leitura (`readRememberedSector`) fica dentro de `<Suspense>`. `chooseSectorAction` grava o cookie (`httpOnly`, `sameSite: "lax"`, `secure` em produção, `path: "/"`, 1 ano) e faz `redirect` **fora** de `try/catch`; "Todos os setores" não grava.
- **Fuso e datas:** `America/Sao_Paulo` via `Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23" }).formatToParts` (`saoPaulo.ts`); `operational_date` é texto `"YYYY-MM-DD"`. Teste de tempo usa o relógio injetado (`spDate()` em `test/clock.ts`), nunca o relógio real; o E2E usa turno `00:00–23:59` e a data de hoje na URL.
- **P27 (guardas):** `test/actionGuards.ts` guarda a varredura de actions (extraída de `actionsAuth.test.ts`); `actionsGuards.test.ts` reprova `"use server"` fora de `actions.ts`, action sem `requireUser`/`requireAdmin` na primeira instrução e `admin/**` sem `requireAdmin`; `appPagesAuth.test.ts` exige `requireAdmin` nas páginas de `admin/`.
- **E2E (`e2e/passagem.spec.ts`):** o Next mantém a página anterior escondida ao navegar; `getByText` também casa texto escondido e o modo estrito reprova. Use consultas por papel ou o helper `text()` do spec (`.filter({ visible: true })`) e `{ exact: true }` quando um texto contém o outro ("2 rolo" × "12 rolo").

## 14. Solicitações (Fase 4)

- **Onde:** domínio em `src/features/requests/*` (recebe `db: Db` e, quando o tempo importa, `now: Date`; devolve `AdminResult` com mensagem pt-BR pronta). A lógica pura (status, "parada", permissões, filtros da URL, busca, textos, linha do tempo, `applyMove`, mensagens, links, schemas) não faz I/O e o cliente a importa; leituras e escritas são `server-only`. Server Actions em `src/app/(app)/solicitacoes/actions.ts`: `requireUser()` na primeira instrução e `runAction({ …, revalidate: "/(app)" })`, que só revalida em `ok`. Telas em `src/components/solicitacoes/*`. O arquivo `actions.ts` só exporta funções `async`.
- **Detalhe rápido = rota interceptada.** O slot `@detalhe` do layout de `(app)` tem `@detalhe/(.)solicitacoes/[id]/page.tsx` (um `Sheet` com o `RequestDetail`), `default.tsx` e `page.tsx` (rota `/`) e, desde o PR B, o **espelho exato**: para cada página do `children` de `(app)`, uma página nula do slot no mesmo caminho e com os mesmos nomes de parâmetro (`admin`, `admin/{destinos,equipe,itens,setores,turnos}`, `bem-vindo`, `conta`, `dashboard`, `passagens`, `passagens/nova`, `passagens/[id]`, `solicitacoes`, `solicitacoes/[id]`). Tudo que não é a interceptada só devolve `null`. As páginas nulas são **obrigatórias**: numa navegação no cliente o slot mantém a última página ativa e o Sheet ficaria aberto sobre a próxima tela. **Página nova em `(app)` ganha o espelho no mesmo commit** (o `routeStructure.test.ts` reprova o esquecimento; a página nula entra no `NULL_SLOT_PAGES`). **Nenhum catch-all no slot, em nenhum nível.** Na raiz, a validação estrita o pendurava nas rotas de fora de `(app)` e o `next dev` dava 404 nelas (§1, P81). Abaixo dela (o primeiro espelho do PR B tinha `admin/[...rest]`, `passagens/[...rest]` e `solicitacoes/[...rest]`), o build de produção entrava num laço de prefetch, com cerca de 50 renderizações por segundo no servidor enquanto a aba ficasse aberta, no segundo link para o mesmo caminho com outra busca (os "Entregar turno" do histórico, o seletor de setor do `/admin/itens`). A causa é a previsão de rota do cliente do Next 16.4.6 com `partialPrefetching` (`segment-cache/optimistic-routes.js`). A segunda URL reaproveita a árvore da primeira e só resolve os parâmetros do ramo que casou a URL. O catch-all do slot fica sem valor, e a chave do segmento nunca bate com a resposta. O `@detalhe/[...catchAll]` antigo fazia o mesmo entre duas `/passagens/<id>`. Prova: `e2e/prefetch.spec.ts`, vermelho com o espelho de catch-alls e verde com o exato. **Não** existe `(app)/default.tsx` (com ele uma URL desconhecida viraria página em branco em vez do 404). `(.)` conta segmentos de rota, não `@slot` nem grupo. O layout usa `LayoutProps<"/">`, que já tipa `detalhe`. Páginas do slot não exportam `metadata`; as de `/solicitacoes` exportam `metadata` estático.
- **Hook de rota no slot `@detalhe` vai dentro de `Suspense`.** Com Cache Components, `useParams` (e `useSearchParams`) num componente client do slot lê dado de runtime: fora de um `<Suspense>` ele trava o prerender da rota interceptada e o **build de produção falha** (os testes de unidade passam). Na F o `RequestSheet` lia `useParams` para a `key` do corpo (voltar ao topo ao abrir outra solicitação) e quebrou o build; a correção (`498f535`, e o ajuste do E2E em `3ad80cf`) move a leitura para o filho `KeyedSheetBody`, dentro de um `Suspense` cujo fallback é o mesmo corpo sem a `key`. Regra: filho que lê parâmetro de rota num slot ganha o próprio `Suspense` com fallback do mesmo desenho; confira com `bun run build`, não só com `bun run dev`. O erro do slot é o `error.tsx` de `@detalhe/(.)solicitacoes/[id]/` (monta o próprio `RequestSheet`, porque o erro sobe acima da `page`), nunca o da raiz do slot, que cobriria as outras rotas espelho (P54, resolvida na F).
- **Links do detalhe.** `<Link href={requestHref(id)} scroll={false}>` abre o Sheet. A página completa (↗, "Abrir página completa", "Ver comentários anteriores") é `<a href>` comum, navegação de documento: um `<Link>` para a mesma URL seria interceptado de novo. A interceptação depende do cabeçalho `next-url` (P44). O `RequestSheet` mantém `open` constante e fecha com `router.back()` com trava contra fechar duas vezes (estado local de `open` não reabriria sob a `Activity`).
- **`useOptimistic` (`useRequestMove`, Quadro e Lista).** O `setOptimistic` roda **dentro** de `startTransition(async () => …)`, de forma síncrona, **antes** do primeiro `await` (fora disso o React loga "An optimistic state update occurred outside a transition"). O estado otimista volta sozinho quando a transição termina; `revalidatePath` só em `ok` (o RSC novo chega antes do fim da transição e o cartão não pisca). O reducer `applyMove` é puro: o cartão muda de coluna e as duas contagens mudam juntas. Falha: `toast.error` e, em `STATUS_CONFLICT`, `NO_CHANGES` ou `NOT_FOUND`, `router.refresh()` (o runner não revalida em falha). Exceção: `unstable_rethrow` e `INTERNAL`. jsdom não tem RSC: o sucesso se prova com `rerender` com as props novas e `console.error` sem chamadas.
- **Transição de status.** `UPDATE request … WHERE id AND status = <o que a pessoa viu>` e `INSERT request_status_event` na mesma transação; 0 linhas → `lockRequest` (`FOR UPDATE`) + `lastChange` devolvem quem e quando venceu (`STATUS_CONFLICT`, ou `NO_CHANGES` quando o vencedor foi para o mesmo alvo). Cancelar também grava o motivo como comentário ligado ao evento. Solicitação não se edita (D-F4-1).
- **Agregação no SQL.** Contagem de coluna e de grupo (`count(*) filter`), abertas, paradas, "dias no status", itens e comentários vêm do SQL (subconsulta correlata com `"request"."id"` por extenso, §5); "Carregar mais" é `?mais_<status>=N` (20 a 200). O `now` injetado entra no SQL como `${now.toISOString()}::timestamptz` (nunca `now()`), e `staleSql`/`daysInStatusSql` têm teste de paridade com `stale.ts` numa grade (72 h exatas não é parada; 72 h + 1 ms é).
- **Busca.** `translate(lower(col), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')` + `ILIKE` com `\` como escape (`%`, `_` e `\` escapados no padrão); as duas strings têm 24 caracteres e o resultado é igual no PGlite e no Neon, sem extensão (`unaccent` não entra). `foldForSearch` (JS) espelha o SQL e a paridade é testada com palavras acentuadas.
- **"Abertas na entrega".** Sem tabela de snapshot: o status no instante T é o último evento com `changed_at <= T` (`DISTINCT ON`, §5); dias e "parada" contam desse evento até T, nunca de `request.status_changed_at` (que é o valor de agora). A seção não junta `sector.active` (o resumo de um setor inativo continua legível).
- **GET nunca escreve; origem.** Abrir o quadro, o detalhe, a passagem ou o Início não cria linha. `createRequest` com `originRef` chama `ensureHandover` **dentro** da transação (escrita iniciada pela pessoa; efeito aceito: o Início passa a "Continuar passagem"); passagem confirmada → `HANDOVER_LOCKED`, nada gravado e o digitado fica no formulário.
- **Setor inativo é só leitura.** Criar, mover, cancelar, comentar e apagar comentário recusam com `SECTOR_INACTIVE`; o detalhe e o resumo da passagem continuam legíveis, sem botões de escrita e com `ReadOnlySectorNotice`. Listas, escolhas, "quem criou", "abertas agora" e o cartão do Início juntam `sector.active = true` (padrão P26).
- **Cache Components.** `cookies()`, `headers()`, `await params`/`searchParams` e a sessão só dentro de `<Suspense>`; nada de `"use cache"` em dado escopado por usuário.

## 15. Dashboard (Fase 5)

- **Onde:** domínio em `src/features/dashboard/*` (`server-only`: `scope`, `sql`, `passages`, `controls`, `stock`, `requests`, `exportCsv`; recebe `db: Db`, o escopo e, quando o tempo importa, `now: Date`); lógica pura sem I/O (`limits`, `types`, `period`, `delta`, `format`, `links`, `csv`, `src/lib/numberFormat.ts`) que o cliente importa; componentes em `src/components/dashboard/*` (blocos, `StatLink`, `BarList`, `StockTrendChart`, `SituationDonut`, `ringSpans`, `chartColors`) e `src/components/kokonutui/*` (`MetricCard`); o CSV em `src/app/api/dashboard/export/route.ts`.
- **Escopo e período numa função só.** `resolveDashboardScope(db, actor, params, now)` serve a página **e** o CSV; cada função de domínio refaz o escopo com `sectorScopeOf(actor, sectorId)` e exige setor ativo (nunca confia na tela). Operador que monta o `?setor=` de outro setor vê o próprio.
- **Todo número é um `<Link>` gerado por `links.ts`** (nunca uma query montada à mão) para a lista que conta exatamente aquilo; o CSV é `<a href download>` comum, nunca `next/link`. Teste de paridade: o número do painel é o total da lista, **depois da mesma validação que a tela faz** (`itemId` em `listHistoryItems`/`listFilterItems`, `destinationId` em `listFilterDestinations`), senão a tela descartaria o filtro e a paridade mentiria.
- **Agregação no SQL** (`§5`): o cliente só recebe números e strings; o total, o total anterior e o dos segmentos de um turno em foco vêm do servidor (o cartão nunca soma partes).
- **KokonutUI e chart:** `components.json` registra `@kokonutui`; o CLI baixa e o conteúdo final é o código adaptado do plano (tokens, pt-BR, período por prop, estado vazio, `motion-reduce`, alvo de 44 px, número exato acessível, sem dados de demonstração). **React Compiler:** o `spending-ring` cru fazia o Compiler desistir do componente inteiro, em silêncio (`bun run build` não avisa); `bun scripts/rc-check.mjs <arquivos>` confere que os arquivos compilam. Desde 2026-12-03 só o `metric-card` vem do KokonutUI: o anel virou o `SituationDonut` (sem giro, DB-D3) e o gráfico do Estoque são barras em HTML e CSS com a média vinda do SQL (DB-D5), sem recharts (DB-D2).
- **Cores por entidade**, num módulo só (`chartColors.ts`): turno no slot 1–4 = `chart-1..4`, do 5º em diante `foreground`; situação = o `-foreground` do token do selo, `muted-foreground` para "sem passagem"; série única = `foreground`. Nunca `chart-5` ou acima, nunca cor crua; o guarda `chartPalette.test.ts` mede o que a tela pinta.
- **Blocos que não se derrubam:** `<Suspense>` externa na página (sessão e `searchParams`) e, por bloco, `catchError` de `next/error` com `key` do período e do setor no limite e a `<Suspense>` com esqueleto dentro dele (o `catchError` só limpa o erro quando muda o pathname). Carregando é esqueleto, nunca zero.
- **Teto em toda lista:** 30 cartões por bloco, 8 barras de destino, 12 itens pedidos, 10.000 linhas no CSV, período de até 93 dias; o que passa do teto mostra "Mostrando {n} de {total} …" com o total do SQL.
- **CSV:** BOM, `;`, CRLF em toda linha (inclusive a última), aspas RFC 4180, neutralização de fórmula (`'` antes de `= + - @`, TAB ou CR) só em texto de pessoa, datas `dd/mm/aaaa`, item que a passagem não tem = célula vazia (não `0`); `Content-Disposition` com `filename` ASCII e `filename*` UTF-8.

## 16. Sentry (`@sentry/nextjs`) · Fase 6

- **Versão exata `11.18.0`** (`bun add --exact`). Antes de mexer, a skill instalada do Sentry (se
  houver) e a doc atual (context7): a v11 mudou o que a doc antiga ensina. `withSentryConfig`
  saiu do pacote raiz (`import { withSentryConfig } from "@sentry/nextjs/config"`); `sendDefaultPii`
  **não existe mais** e o padrão de `dataCollection` coleta **tudo** (cookies, cabeçalhos, corpos,
  query, variáveis de pilha, usuário); `tunnelRoute` está obsoleto (e criaria um `route.ts`).
- **Desligado por padrão.** Uma variável só, `NEXT_PUBLIC_SENTRY_DSN` (público por natureza; gravada
  no build: trocar o DSN exige novo deploy). Sem ela `enabled: false` e nada é iniciado nem enviado
  (dev, CI e E2E rodam assim; `playwright.config.ts` fixa DSN e `SENTRY_AUTH_TOKEN` vazios).
- **Opções num lugar só:** `sentryOptions()` em `src/lib/sentry/options.ts` (servidor e navegador):
  `tracesSampleRate: 0`, `maxBreadcrumbs: 0`, sem Replay, `sendClientReports: false`,
  `dataCollection` todo desligado, `beforeSend: scrubEvent`. No navegador, `instrumentation-client.ts`
  tira as integrações `BrowserSession` (manda um envelope de sessão a cada página, com IP e
  navegador, mesmo sem erro) e `BrowserTracing` (sem ela e sem client reports, uma página sem erro
  não manda nenhum envelope: só erros saem). `onRouterTransitionStart` fica, inofensivo sem a
  integração.
  `register()` só inicia com `NEXT_RUNTIME === "nodejs"` (o `proxy.ts` do Next 16 roda em Node).
- **Um ponto de captura para erro tratado:** `logServerError` (escreve a linha de log e chama
  `Sentry.captureException(error, { tags: { context } })`; pula `null`/`undefined` e erro com
  `digest`). Erro **lançado** no servidor chega pelo `onRequestError` do `instrumentation.ts`.
  Ninguém mais importa `@sentry/nextjs` (guarda `test/logGuard.test.ts`: só `src/lib/sentry/*`,
  `src/instrumentation.ts`, `src/instrumentation-client.ts` e `src/lib/logServerError.ts`).
- **`scrubEvent` é a última barreira, não a primeira:** apaga usuário, `request`, servidor,
  breadcrumbs, extras, `logentry`, dados do mecanismo, variáveis de pilha, contextos (menos `trace`)
  e tags com `url` (o valor das demais tags e o `filename`, `abs_path` e `module` de cada frame passam pelo `scrubText`); força `sdk.settings.infer_ip = "never"` (o core mescla a metadata do cliente depois
  do `beforeSend`: apagar a chave não adianta e o Relay inferiria o IP); higieniza `message`, `transaction` e o valor de **toda** exceção (inclusive as
  causas do `linkedErrors`): o SQL e os `params` do Drizzle (`Failed query:` / `params:`), o valor que o
  Postgres repete, token de caminho e de fragmento, query string e e-mail. O que escapar desses
  padrões sai (P69).
- **Build:** sem `SENTRY_AUTH_TOKEN` não há upload nem arquivo `.map` (`sourcemaps.disable`);
  `telemetry: false`; o plugin liga `experimental.clientTraceMetadata` sozinho (aparece em
  "Experiments" no build). `SENTRY_AUTH_TOKEN` nunca entra no CI nem no `.env.local`. Custo medido:
  +67 KB gzip de JS no cliente mesmo desligado (P68).
- **Teste:** nunca fale com o Sentry de verdade. A captura se prova com DSN falso e transporte falso
  (`options.test.ts`: o envelope vira texto e o teste afirma sobre ele); o resto troca o SDK por espião
  (`vi.mock("@sentry/nextjs")`). Se um dia houver CSP, liberar `connect-src https://*.ingest.sentry.io`.

## 17. Satoshi (fonte de display) · visual novo

- **Licença (ITF Free Font License, §01 e §02):** servir a fonte no próprio site é permitido; **disponibilizar os arquivos
  num repositório publicamente acessível é proibido** (o repositório é público). Por isso o `.woff2` **nunca** entra no git
  (`/src/fonts/satoshi/` no `.gitignore`). Também é proibido **subset e conversão**: o script grava os bytes como vieram.
- **Como chega ao app:** `bun run fonts` (`scripts/fetchFonts.mjs`) lê o CSS de
  `https://api.fontshare.com/v2/css?f[]=satoshi@500,700,900&display=swap`, pega a URL do `woff2` de cada peso (só
  `cdn.fontshare.com`), baixa, **confere o SHA-256** contra `SATOSHI_SHA256` em `scripts/fontsCheck.mjs`, e só então grava
  `src/fonts/satoshi/Satoshi-{500,700,900}.woff2`. Pula o download quando os 3 arquivos já estão lá com o hash certo.
  Hash diferente ou sem rede: código 1 e uma mensagem que diz o que fazer. As regras puras são testadas em
  `test/fontsCheck.test.ts` e a orquestração (com `fetch` e disco falsos) em `test/fetchFonts.test.ts`.
- **Ganchos:** `predev` e `prebuild` chamam `bun run fonts` (o Bun roda os scripts `pre*`, conferido em 2026-11-27). Na Vercel o
  `bun run build` roda o `prebuild`, e a pasta não sobrevive entre builds: **todo build e todo redeploy baixam a fonte do Fontshare**
  e conferem o SHA-256 (o runbook avisa no B5 e no B17; com o Fontshare fora, o build para: P102). No CI o job do E2E guarda
  `src/fonts/satoshi` em cache (`satoshi-<hash de scripts/fontsCheck.mjs>`), porque o E2E faz `bun run build`; o job `checks` não
  precisa da fonte (nenhum teste importa o `RootLayout`). O script também roda pelo Node (`node scripts/fetchFonts.mjs`): no Node 22
  o `import.meta.main` não existe, e a guarda do CLI compara o `process.argv[1]` com o caminho do módulo.
- **Mudou o hash?** Não aceite no automático. A Fontshare pode ter trocado o arquivo: confira a licença da versão nova, baixe,
  calcule o SHA-256 (`sha256sum`) e atualize `SATOSHI_SHA256` num commit só dele (a chave do cache do CI muda junto).
- **`next/font/local`:** `localFont` em `src/app/layout.tsx` com os 3 pesos (`src` em array, `path` **literal** e relativo ao
  `layout.tsx`), `variable: "--font-satoshi"`, `display: "swap"`, `fallback: ["Geist", "system-ui", "sans-serif"]`. O Next gera o
  ajuste de fallback (Arial) sozinho (`adjustFontFallback`). `globals.css`: `--font-heading: var(--font-satoshi)`; o utilitário é `font-heading`.
- **Artefato público:** o trace do Playwright 1.65 grava o corpo de cada resposta (o `.woff2` entra, em `resources/`) pelo `HarTracer`,
  que só liga junto com os snapshots do DOM. Por isso, no CI, `playwright.config.ts` grava o trace com
  `{ mode: "retain-on-failure", snapshots: false, screenshots: true, sources: false }`: ficam os quadros, os passos e o console, e
  somem o DOM e a aba de rede. Nada de `.woff2` em artefato público. Fora do CI o trace continua completo. Travado em
  `test/playwrightTrace.test.ts`, que avalia a config de verdade com `CI` ligado e desligado (inverter o ternário reprova).
- **Glifos:** `ª` e `º` **não existem** na Satoshi e caem na próxima fonte da pilha (Geist). Nada a fazer; só não conte com eles no display (P93).

## 18. Tema (próprio, sem next-themes) · visual novo

- **Por que não `next-themes`:** o `<script>` anti-flash que ele renderiza dentro de um componente client, acima dos `<Suspense>`,
  faz o React 19 (com Cache Components) refazer no cliente os trechos dinâmicos da página; a cópia do servidor, que chega depois
  pelo streaming, sobra e o conteúdo aparece duplicado (provado no E2E: dois "Nome" em `/convite/<token>`, ids `_r_` e `_R_`).
  O `next-themes` não tem opção para não renderizar o script. O pacote foi removido.
- **Módulo próprio:** `src/lib/theme.ts` (puro) tem `THEME_STORAGE_KEY = "closery-tema"`, `THEME_INIT_SCRIPT`, `readTheme`, `setTheme`
  e `subscribeTheme` (inscritos locais + evento `storage` da chave, que sincroniza abas); `src/lib/useTheme.ts` (`"use client"`) tem o
  hook `useTheme()` -> `{ theme, setTheme }` sobre `useSyncExternalStore` (snapshot do servidor = `"dark"`). **Escuro padrão e sem
  seguir o sistema** (C-V4): só o valor exato `"light"` guardado vale como claro; a escolha fica no navegador, nunca no banco.
- **O script mora no `<head>` do `RootLayout`** (Server Component), via `<script dangerouslySetInnerHTML>`, como o guia
  "Preventing flash before hydration" do Next 16 manda. Ele roda antes da pintura: alterna a classe `dark` do `<html>` e põe o
  `colorScheme`. O `<html>` leva `suppressHydrationWarning`. O `@custom-variant dark (&:is(.dark *))` do `globals.css` continua; o
  claro é a ausência da classe `dark` (não existe classe `light`). A CSP do projeto é só `frame-ancestors 'none'`; se um dia houver
  `script-src`, o script precisa de `nonce`.
- **Não leia o tema no render sem o hook:** no servidor não existe `localStorage`. O visual que depende do tema usa as variantes
  `dark:` do Tailwind (o script decide a classe antes da pintura); o que precisa do valor em JS (`aria-checked`, texto de tooltip,
  tema do Sonner) usa `useTheme()`, que hidrata como `"dark"` e relê o `<html>` logo depois.
- **Sem `disableTransitionOnChange`** (decisão do dono): o knob do `ThemeSwitch` desliza, e as cores com transição também mudam devagar
  na troca de tema.
- **Dev (Strict Mode):** o React pode limpar a classe do `<html>` na remontagem de desenvolvimento, e o switch mostra o claro até recarregar;
  em produção isso não acontece (P101).
- **Teste:** `src/lib/theme.test.ts` executa o script num jsdom. Nos testes de componente, `new Function(THEME_INIT_SCRIPT)()` faz o
  papel do script do `<head>`; limpe `localStorage` e `document.documentElement.className` em `beforeEach`.

## 19. DiceBear (`@dicebear/core` 10.7.0 + `@dicebear/styles` 10.6.0) · visual novo

- **Versões exatas, sem `^`** (`bun add ... --exact`). A 10.7.0 de `styles` não existe; a 11.0.0 (2026-11-25) é nova demais
  para a regra das duas semanas. Trocar de versão exige rodar `src/lib/avatar.test.ts` e `src/lib/avatarRender.test.ts`: eles fixam o
  SHA-256 da saída (a arte de uma semente e o avatar de uma combinação), então uma versão que mude a arte ou os metadados falha alto
  (a saída é JS puro, sem data, locale ou sorteio, e vale igual no CI).
- **API (conferida no `node_modules` em 2026-11-27 e, para as opções de variante, em 2026-12-03):**
  `import { Avatar, Style } from "@dicebear/core"`,
  `import notionists from "@dicebear/styles/notionists.json" with { type: "json" }`, `new Style(notionists)` uma vez por módulo e
  `new Avatar(style, opções).toString()` (SVG cru) ou `.toDataUri()`.
- **Dois jeitos de desenhar, dois módulos (Configurar perfil, 2026-12-03):**
  - **O avatar da pessoa nasce de uma combinação de partes**, não de uma semente. `src/lib/avatarParts.ts` é o catálogo e as regras (as 8
    partes e o fundo, a chave `faceKey` do rosto, `isValidCombo`, `randomCombo`, `startingCombo`, `blockedBackgrounds`);
    `src/lib/avatarRender.ts` desenha a combinação (`avatarSvgFromCombo`, `avatarDataUriFromCombo`) com todas as partes escolhidas e
    as probabilidades fixas, e **não tem `server-only`**: o servidor (a rota) e o editor (client) usam o mesmo código. As opções do
    DiceBear 10 têm outro nome do que o protótipo usava: `eyebrows`, `mouth` e `clothes` (o protótipo: `brows`, `lips`, `body`); gesto e
    ícone da roupa ficam sempre desligados; barba e óculos só entram com probabilidade 100 e a variante (0 = nenhum = probabilidade 0).
    Cache `Map` de no máximo 600 SVGs por processo (o mais antigo sai primeiro).
  - **A arte fixa dos vazios e o SVG de iniciais** ficam em `src/lib/avatar.ts` (`import "server-only"`): `avatarArtSvg(seed)` (as
    sementes de `AVATAR_ART_SEEDS`, cache de 3 itens) e `initialsSvg(name)` (as iniciais, para quem ainda não montou o avatar).
    `avatarDataUri` não existe mais: nenhuma tela recebe mais um data URI de 12 a 38 KB no HTML e no RSC (fecha o P92 e o P126).
- **No client, só por `import()` dinâmico:** o editor de avatar carrega `@/lib/avatarRender` com `import("@/lib/avatarRender")` quando
  o editor abre (`src/components/profile/useAvatarRenderer.ts`), para o JSON do estilo (grande) ir num pedaço à parte e **não** no
  pacote inicial do app. Importar `avatarRender` no topo de um componente client coloca o estilo inteiro no bundle de toda tela.
- **Sem rede:** nada de `api.dicebear.com`; o SVG nasce no processo (do servidor, ou do navegador no editor).
- **Rota de avatar:** `GET /api/avatar/v2/<semente>` (`src/app/api/avatar/v2/[seed]/route.ts`) devolve o SVG cru. Fica em `/api`, que o
  `proxy.ts` não redireciona; autentica com `getAuthz()` como primeira instrução e responde **401** (`Cache-Control: private,
  no-store`, sem `Location`) sem sessão ou com cookie inválido; `requireUser()` não serve porque redireciona. Semente fora de
  `[A-Za-z0-9_-]{1,64}` é 400; semente que não é id de usuário existente nem uma de `AVATAR_ART_SEEDS` é 404 (o cache de SVGs do
  processo não cresce com semente arbitrária). Três respostas 200:
  - **arte fixa** (`vazio-lilac`, `vazio-itens`, `vazio-turnos`): `Cache-Control: private, max-age=31536000, immutable` (o `v2` do
    caminho muda se o estilo mudar);
  - **pessoa com avatar montado**: o SVG da combinação (`comboFromStored` valida o que está no banco: valor fora do catálogo cai nas
    iniciais, nunca num erro);
  - **pessoa sem avatar**: o SVG de iniciais.
  Os dois últimos saem com `Cache-Control: private, no-cache` e **`ETag`** (SHA-256 do SVG, 32 caracteres): o navegador guarda a
  resposta, pergunta a cada uso e recebe **304** sem corpo quando nada mudou (`If-None-Match` aceita `*`, lista e `W/`).
- **`avatarUrl(seed, version?)`** (`src/lib/avatarUrl.ts`, sem `server-only`) monta o caminho. `version` vira `?v=<versão>`, que a rota
  ignora: serve só para trocar o `src` de quem já está na tela quando o avatar muda (sidebar, "Seu perfil" depois de salvar), porque com
  a mesma URL o navegador não pede a imagem de novo até uma navegação completa (P156). `avatarVersionOf(nome, face, fundo)` calcula a
  versão: `<face>-<fundo>` com avatar, `i-<iniciais>` sem; `Authz.avatarVersion` já a traz para o `UserAvatar` da sidebar. Todo o app
  usa a URL (a lista de Passagens desde o PF-D2: com 20 linhas o HTML ia a 846 KB com os data URIs, 230 KB sem eles).
  O guarda `routeHandlersAuth.test.ts` aceita `getAuthz()` + `return … 401` como primeira instrução.
- **Cores:** os 4 fundos da arte dos vazios (`AVATAR_BACKGROUNDS`, em `avatar.ts`) e os 16 fundos que a pessoa escolhe (`AVATAR_BG_PALETTE`,
  em `avatarParts.ts`) são dados da arte, a primeira exceção de cor crua do projeto (a segunda são os logos de marca de `providerLogos.ts`;
  `ui-tokens.md`); os arquivos são `.ts`, fora do guarda `rawColors`.
- **Licença:** código MIT; a arte `notionists` é CC0 1.0 (remix de Notionists, de Zoish). Nada a atribuir na interface.
- **O catálogo usa 30 das 63 variantes de cabelo** do `notionists` (P157): ampliar é decisão de produto e muda o `faceKey`
  (`avatar_face` guarda o número de cada parte; uma migração mexe nos dados de quem já escolheu).
- **`<img>`:** SVG pela rota não passa pelo `next/image`; o `UserAvatar` usa `<img alt="">` com `biome-ignore
  lint/performance/noImgElement` e o motivo. O editor de avatar mostra as prévias por data URI (`avatarDataUriFromCombo`).

## 20. Container queries do Tailwind 4 · visual novo

- **Nativas no Tailwind 4**, sem plugin: `@container/<nome>` marca o contêiner; `@min-[<largura>]/<nome>:` e
  `@max-[<largura>]/<nome>:` aplicam a classe pela largura **dele**, não da janela. Dá para empilhar
  (`@min-[1040px]/main:@max-[1239px]/main:`) e misturar com mídia (`md:@max-[899px]/main:`).
- **O contêiner do app é `@container/main`**, no `src/app/(app)/layout.tsx`, num `div` **sem padding e sem max-width** que
  ocupa a largura toda do `SidebarInset`. A medida é a "área útil" da spec §4.4: a tela menos a sidebar (280px aberta, 0
  recolhida), igual ao `mainW` do protótipo, que conta os 40px de padding. O `div` de dentro é que centra em
  `max-w-[1240px]` e leva `px-10 pb-12 max-md:px-4`.
- **Cortes do Início (spec §4.4):** `@min-[1040px]/main:` (grids em 2 colunas), `@min-[1040px]/main:@max-[1239px]/main:`
  (horário 52px e contador 60px em 2 colunas), `md:@max-[899px]/main:` (saudação 60px). O celular continua no `max-md:`
  (abaixo de 860px), que vence: os tamanhos do celular nunca dependem do contêiner.
- **Armadilha:** `container-type: inline-size` faz o elemento não medir pelo conteúdo; o contêiner precisa de largura dada
  pelo pai (`w-full` dentro do `SidebarInset`, que é `flex-col`). Classe de container query fora de um descendente do
  `@container/main` (um portal, um `Sheet`) não casa com nada: o slot `detalhe` fica fora dele de propósito.
- **Teste:** o jsdom não calcula layout; os testes conferem a string da classe. A medida real é conferida na verificação
  visual (spec §10). Na de 2026-11-27 (Task 16), os pares de 1440px (área útil de 1160px: 2 colunas, horário de 52px) e de 390px
  bateram com o protótipo, e nenhum corte mudou; o corte de 899px não foi medido em captura.

## 21. `pixelmatch` 7.2.0 + `pngjs` 7.0.0 · processo visual

- **Versões exatas, sem `^`, só em `devDependencies`** (`bun add -d -E pixelmatch@7.2.0 pngjs@7.0.0`). São as mesmas das
  ferramentas do PR A, com que os números do `pixel.md` do Início foram medidos: trocar de versão exige rerodar os pares do
  Início (`bun run visual:pairs --screen=inicio`) e comparar com eles.
- **Só em `scripts/visual/` e nos testes dele** (`test/visual/`). Nunca em `src/`: nada disso entra no bundle do app.
- **API (conferida no `node_modules` em 2026-11-27):** `import pixelmatch from "pixelmatch"` (ESM, com tipos próprios) e
  `import { PNG } from "pngjs"` (CommonJS, sem `@types`). `pixelmatch(a.data, b.data, saida.data, largura, altura, { threshold })`
  devolve o número de pixels diferentes e **lança** se as duas imagens não têm o mesmo tamanho: quem chama recorta antes
  (`cropTo` de `scripts/visual/image.mjs`). `PNG.sync.read`/`PNG.sync.write` leem e gravam; `PNG.bitblt` recorta;
  `new PNG({ width, height })` nasce transparente (`createPng` preenche).
- **Threshold 0.1** (`PIXELMATCH_THRESHOLD` em `diff.mjs`), com os padrões da biblioteca para o anti-aliasing
  (`includeAA: false`: o pixel de anti-aliasing detectado não conta). É o mesmo de todos os números desde o PR A.
- **Testes:** os `.ts` de `test/visual/` **não importam** `pngjs` nem `pixelmatch` (sem `@types` no `pngjs`, o `tsc` reprovaria):
  montam as imagens com `createPng` e medem com `diffImages`/`regionDiff`. Nada disso roda no CI além desses testes puros
  (sem navegador, rede, servidor nem a lista de nomes).

## 22. Ferramentas do processo visual (`scripts/visual/`) · PR B

O motor da verificação visual das telas do Claude Design é versionado; tudo o que tem original do protótipo (mapa de
trocas, cópias, capturas e a lista de nomes) fica em `.git/sdd/`. O processo que usa as ferramentas é a skill
`/handoff-visual` (`.claude/skills/handoff-visual/`). Decisão: `architecture.md §10` (2026-11-27, "Processo visual").

- **Saída só em `.git/sdd/`.** O caminho sai de `git rev-parse --path-format=absolute --git-common-dir` mais `/sdd`
  (vale em worktree, onde `.git` é um arquivo), pelo `scripts/visual/paths.mjs`: todo destino passa por
  `assertInsideSdd`, e um `--out` fora dele sai com código 1. Duas exceções, declaradas: `registry.mjs` grava só
  `.context/ui-registry.md`, e `install-hooks.mjs` grava só o `pre-commit` de `git rev-parse --git-path
  hooks/pre-commit` e `hooks/commit-msg` (fora da árvore).
- **Node para o Chromium, Bun para o banco e o seed.** O Chromium do Playwright não abre pelo Bun no Windows: tudo o que
  abre navegador é `.mjs` rodado com `node` (os atalhos `visual:*` já chamam o certo); `db.ts` e `seed/*.ts` rodam com
  `bun`.
- **Portas fixas** (`config.mjs`): banco PGlite em `127.0.0.1:54332`, app em `localhost:3202`; outra URL de banco ou de
  app é recusada. As portas 3000 (outro projeto), 3200 e 54329 (E2E) e 3201 e 54331 (o dono) nunca são usadas. O app
  sobe com `-H localhost` (`bunx next start -H localhost -p 3202`, e o mesmo no `next dev`): sem ele o Next escuta em
  todas as interfaces, e a rede local alcançaria as pessoas de teste com a senha conhecida.
- **Relógio visual** (`clock.cjs`, `clockFile.mjs`, `app.sh`). O instante visual é o `VISUAL_NOW` do `env.sh`, o único
  ponto; o app de produção nunca o lê (há um teste de varredura em `test/visual/clock.test.ts`: nenhum arquivo de `src/`
  contém `VISUAL_NOW`). `bun run visual:app` (`bun run visual:app dev` para iterar) grava a âncora (ms reais em que o app
  subiu) em `.git/sdd/visual-db/clock.json`, exporta `VISUAL_CLOCK_ANCHOR` e `NODE_OPTIONS=--require clock.cjs` e roda o
  build e o `next start`. O tempo **corre** a partir do instante visual (deslocamento = instante visual − âncora), nunca
  congela: congelar travaria o limite de tentativas do Better Auth e o cache. As páginas que o `capture.mjs` e o
  `audit.mjs` abrem recebem o mesmo deslocamento por `addInitScript` (`clockInitScript()`); sem o `clock.json` elas falham
  com "suba o app visual com bun run visual:app". O seed, sem `--now`, usa o instante visual deslocado (sem o arquivo,
  a hora real e um aviso). As configurações de tela não guardam data: nada de cópia de `VISUAL_NOW` em `screens/*.mjs`.
  Limite: o dia visual vale por cerca de 6 h depois da subida (21:00Z é 18:00 em São Paulo). Quando o dia de São Paulo
  deixa de ser o do instante visual, as ferramentas (`readClock`, o seed, as páginas) **recusam** com "o dia visual virou";
  suba o app de novo. O `VISUAL_CLOCK_INSTALL=1` (só o `app.sh` o põe) é o gate do `--require`: sem ele, um `require` comum
  do `clock.cjs` não toca no `Date`. O `app.sh` confere o argumento e a porta 3202 livre antes de gravar o relógio.
  `bun run visual:app dev` serve para iterar e **não é de medição**. Linha gravada por passo com `defaultNow()` do banco
  usa o relógio real do PGlite, não o visual: passo de medição não grava, ou grava com data explícita.
- **Pessoas e textos inventados.** `scripts/visual/vocabulary.mjs` é a fonte única: Ana, Bruno, Carla e Diego Teste
  (`@example.com`, senha `senha-de-teste-123`), os setores ULD, Carga, Operações e Rampa, os turnos, itens, destinos e
  textos. O seed escreve com ele, e o mapa de trocas do protótipo troca os originais por ele: o pixel compara texto
  igual com texto igual. Texto novo entra ali, e nunca um texto do protótipo.
- **Puro tem teste** em `test/visual/*.test.ts` (o padrão `scripts/smokeChecks.mjs`): sem navegador, rede, servidor nem
  a lista de nomes (o caso que precisa dela usa `it.skipIf`); os testes não importam `pngjs` nem `pixelmatch` direto
  (usam `createPng` e as funções de `image.mjs` e `diff.mjs`). Os CLIs do git e do registro (`check-names`,
  `install-hooks`, `registry`, `registry-diff`) são testados num repositório temporário (`test/visual/tempRepo.ts`),
  sem a configuração global do git. **Nada mais das ferramentas roda no CI.**
- **Um servidor e um navegador por vez**; cada CLI fecha o navegador ao fim de cada estado. As capturas rodam sempre
  com `reducedMotion: "reduce"` e esperam as animações e o `style` pararem (§23).
- **Segredo:** o do ambiente visual é gerado em `.git/sdd/visual-db/secret` e só o `env.sh` o lê; nada o imprime.
- **devDependencies exatas:** `pixelmatch` e `pngjs` (§21), só em `scripts/visual/` e nos testes dele.

**Pastas fora do git:**

```
.git/sdd/
  nomes-proibidos.txt     lista de nomes, e-mails e textos dos protótipos (global, acumula por branch)
  visual-db/              banco visual compartilhado: pgdata/, secret, world.json, state.json, avatars.json
  processo/               o PR B: ledger, proto.config.mjs, proto/, pares/, interacoes/, legibilidade/, medidas/
  visual-<slug>/          cada branch de tela, com a mesma forma
```

**As ferramentas:**

| Ferramenta | O que faz | Como chamar |
|---|---|---|
| `paths.mjs`, `config.mjs`, `vocabulary.mjs` | caminhos conferidos; portas, URLs e argumentos; o vocabulário | importados |
| `db.ts` (bun) | PGlite em disco com as migrações de `./drizzle`, servido na 54332; porta de pé com o banco visual: avisa e sai 0 | `bun run visual:db` |
| `app.sh` | `bun run visual:app [dev]`: `env.sh`, âncora do relógio, `--require clock.cjs`, build e `next start` (ou `next dev`) na 3202 | `bun run visual:app` |
| `env.sh` | exporta `DATABASE_URL` e `DATABASE_URL_POOLED` (54332), `DATABASE_POOL_MAX=1`, `BETTER_AUTH_URL` (3202) e o segredo; esvazia social e Sentry | `. scripts/visual/env.sh` |
| `seed/index.ts` (bun) | `base` (`world.json`; o mundo já nasce com a configuração inicial da operação concluída, `SETUP_COMPLETED_AT`), `state <tela>:<estado> [--setor=<nome>]` (`state.json`), `reopen-invites`, `profiles` (devolve o perfil concluído e o avatar do mundo às 4 pessoas), `avatars` (`avatars.json`, sem banco) | `bun run visual:seed …` |
| `people.mjs` | cadastra as 4 pessoas pela API, com o cookie do convite; "já existe" conta como sucesso. O `visual:people` encadeia o `seed profiles` logo depois: quem acaba de se cadastrar nasce com o perfil por completar e, sem isso, a Ana seria levada a `/perfil/configurar` | `bun run visual:people` |
| `tweaks-server.ts` (bun) | o processo local dos Tweaks na 3203: aplica o estado que o painel do app pede (`GET /manifest`, `POST /apply`; abaixo) | `bun run visual:tweaks` |
| `proto.mjs` | cópias do protótipo: as trocas na ordem (erro pelo número da troca), os `default` do `data-props`, sobra de termo da lista = erro | `bun run visual:proto --config=<relativo a .git/sdd>` |
| `capture.mjs` | captura avulsa do app ou de uma cópia | `node scripts/visual/capture.mjs app <caminho> <LxA> <dark\|light> <saída> [pessoa]` · `… proto <arquivo> <LxA> <saída>` |
| `pairs.mjs` | semeia cada estado, roda os passos, captura os dois lados na mesma altura, mascara e mede página e regiões | `bun run visual:pairs --screen=<tela> --out=<pasta> [estado …] [--sizes=] [--sufixo=]` |
| `measure.mjs` | caixa, tipografia, cor, fundo, raio e padding pelo texto, app contra protótipo; `--so-proto` extrai os px do protótipo | `node scripts/visual/measure.mjs --screen=<tela> --state=<estado> --width=<L> --out=<pasta> [--root=<css>] [--all] [--so-proto]` |
| `probe.mjs` | avalia uma expressão nas duas páginas (ou só no app) depois dos passos: a prova por estilo computado | `node scripts/visual/probe.mjs --screen=<tela> --state=<estado> --width=<L> (--out=<pasta> \| --app-only) "<expressão>"` |
| `interact.mjs` | roda os passos (inclusive a falha de rede) e registra em `<pasta>/interacoes/<estado>-<L>.json`; código 1 se o `expect` do estado falhar | `node scripts/visual/interact.mjs --screen=<tela> --state=<estado> --out=<pasta> [--width=1440]` |
| `audit.mjs` | contraste de texto, alvo de toque abaixo de 860px, rolagem horizontal, borda de campo, fundo que some no do pai | `bun run visual:audit --screen=legibilidade --out=<pasta> [--only=] [--themes=] [--sizes=] [--dir=]` |
| `diff.mjs` | `pixelmatch` (threshold 0.1), recorte ao menor tamanho comum, máscaras iguais nos dois lados | `node scripts/visual/diff.mjs <a.png> <b.png> <saída.png> [máscaras.json]` |
| `sheet.mjs`, `sbs.mjs`, `crop.mjs` | folha de contato; protótipo, app e diferença empilhados com zoom; recorte em tamanho real | `node scripts/visual/<ferramenta>.mjs … --dir=<relativo a .git/sdd>` |
| `check-names.mjs`, `install-hooks.mjs` | a guarda de nomes e o hook (abaixo) | `bun run visual:names …` · `bun run visual:hooks [--remove]` |
| `registry.mjs`, `registry-diff.mjs` | uma entrada do registro; os cabeçalhos entre commits (abaixo) | `node scripts/visual/registry.mjs …` · `node scripts/visual/registry-diff.mjs …` |

Onde a tabela diz `--screen=<tela>`, vale também `--config=<arquivo relativo a .git/sdd>` (uma configuração de rascunho,
fora do git). O `pairs`, o `measure`, o `probe` e o `interact` semeiam o estado de cada par antes de abrir o app (o
`measure --so-proto` não abre o app nem semeia); o `audit` usa o estado que estiver no banco (semeie `geral:rico` antes).
O `visual:proto` lê os avatares do `.git/sdd/visual-db/avatars.json` (`bun run visual:seed avatars`) e o instante das
trocas (`ctx.now`) do relógio visual: ele exige o `clock.json` do dia visual corrente, então suba o app com
`bun run visual:app` antes de gerar as cópias (diferente do seed, que cai para a hora real com um aviso).

**Configuração de tela:** `scripts/visual/screens/<tela>.mjs`, um `export default` validado por `validateScreen`
(`test/visual/screens.test.ts` lê a pasta, valida cada arquivo, confere que o `name` é o nome do arquivo e que cada
`seed` está em `STATES`), com os estados, o `patch` e as `masks` do que depende do agora, as regiões e a lista `audit`.
Sem nenhum nome: o que identifica pessoa mora no mapa de trocas, fora do git. Cada branch acrescenta
`seed/states/<tela>.ts` e o registra em `seed/states/index.ts`, na mesma tarefa do plano que promove o rascunho
`.git/sdd/visual-<slug>/screen.mjs` para a pasta (skill `handoff-visual`, Etapa 3). Os passos de
interação (`steps.mjs`): `click`, `hover`, `focus`, `tab`, `press`, `fill`, `drag`, `wait`, `waitFor`, `failRequests`,
`restoreRequests` e `sample`; a Server Action é `{ method: "POST", header: "next-action" }`.
Com cópia do protótipo, passo que **interage** (`click`, `hover`, `focus`, `tab`, `press`, `fill`, `drag`) só de um lado exige
`equivalence` no estado: o texto de como o outro lado chega ao mesmo estado (a URL do app já traz o filtro, por exemplo).
`wait`, `waitFor`, `sample`, `failRequests` e `restoreRequests` não contam como passo de um lado só. `equivalence` com passos
nos dois lados, ou em nenhum, é recusada (não há o que declarar).

**`check-names` e o hook** (spec §7):

- **A lista** (`.git/sdd/nomes-proibidos.txt`): uma entrada por linha; linha vazia e `#` não contam; `!<frase>` é
  permitida (sai do texto antes da busca: para a pessoa fictícia que contém um nome da lista). A busca ignora caixa e
  acento; palavra e frase casam só inteiras; e-mail (tem `@`) casa como trecho. Entram os nomes e e-mails do protótipo e
  das screenshots **e os textos operacionais** (descrições, frases, observações, itens e destinos próprios); a palavra
  genérica fica de fora: a do domínio que já está no código **ou** nos documentos versionados antes dos PRs #10 a #14
  (setor, ULD, pátio). O termo da P113 é a exceção conhecida.
- **Os modos:** `--staged` (linhas acrescentadas e caminhos de `git diff --cached`: o `pre-commit`), `--range=<a>...<b>`
  (o diff da branch e as mensagens de `git log <a>..<b>`: o portão, `--range=main...HEAD`) e `--file=<caminho>` (o
  arquivo inteiro, ex.: uma cópia do protótipo).
- **A saída** é `arquivo:linha — termo nº N da lista (linha L)`, `caminho nº K do diff — …` ou `mensagem do commit
  <sha>, linha L — …`: **nunca o termo**, e o caminho que contém um termo vira o número dele. Códigos: 0 limpo, 1 achou,
  2 lista ausente ou vazia ou uso errado (a mensagem diz como criar a lista ou tirar o hook). Falso positivo vira uma
  linha `!<frase>`.
- **Os hooks:** `bun run visual:hooks` instala **dois**, tudo ou nada, em `git rev-parse --git-path hooks/` (respeita o
  `core.hooksPath`): o `pre-commit` (`--staged`) e o `commit-msg` (a mensagem). O `commit-msg` tira da mensagem os
  comentários (`#`) e tudo depois da linha de tesoura do `commit -v` antes de conferir, num arquivo temporário. Cada hook é um script que primeiro confere se `scripts/visual/check-names.mjs` existe (sem ele: aviso no stderr, que nomeia o hook, e código 0; com ele:
  o `pre-commit` faz `exec node scripts/visual/check-names.mjs --staged`, e o `commit-msg` roda o `check-names --file`
  sobre a cópia limpa da mensagem e devolve o código dele), marcado com `# closery:check-names`; regravar é
  idempotente; um hook sem a marca é recusado (código 1, e nenhum dos dois é gravado) e fica para juntar à mão; `--remove` apaga só os nossos.
  Um achado é texto a trocar, nunca hook a contornar.
- **Branch sem `scripts/visual/`** (uma branch antiga, ou a `main` antes do merge do PR B): o hook não acha o script,
  avisa no stderr e **deixa o commit passar** (emenda da spec §7, de 2026-11-28). Não há o que tirar nem reinstalar; o portão
  `--range=main...HEAD` continua valendo na branch que tem as ferramentas.
- **Testes:** `test/visual/names.test.ts` e `test/visual/installHooks.test.ts`.

**O registro:** `node scripts/visual/registry.mjs <Componente> historico "<frase>"` acrescenta a frase ao fim do
`Histórico` da entrada; `… <Componente> troca "<de>" "<para>"` troca um trecho que aparece uma vez só na entrada; os dois
recusam sumir ou criar um cabeçalho `###`. `node scripts/visual/registry-diff.mjs <base> [head]` compara os `###` do
`ui-registry.md` e os `####` do `pendencias.md` entre dois commits e sai com 1 se algum sumiu (um título renomeado
aparece como SUMIU e NOVO): é a conferência de toda revisão por tarefa. Teste: `test/visual/docs.test.ts`.

**Tweaks** (`bun run visual:tweaks`): o painel de estados do app visual. Um botão "Tweaks" no canto inferior direito do
app abre um painel não modal com as telas em pastas (Início, Passagens, Passagem de turno, Solicitações, Dashboard,
Cadastros, Equipe, Administração, Conta, Configurar perfil, Onboarding e as Públicas); escolher um estado aplica os dados dele no banco visual e leva o
app ao caminho da tela, sem rodar `visual:seed state` à mão. Decisão: `architecture.md §10` (2026-12-03, "Tweaks");
componentes: `ui-registry.md` (`VisualTweaks`, `VisualTweaksGate`).

- **Como usar.** `bun run visual:db`, `bun run visual:app` (o `env.sh` liga o painel) e, em outro terminal, `bun run
  visual:tweaks`; entrar como Ana Teste (`ana.teste@example.com`, a senha de teste do `vocabulary.mjs`) e usar o botão.
  Sem o processo local no ar, o painel avisa "O processo de tweaks não responde. Rode `bun run visual:tweaks`.".
- **O processo local** (`tweaks-server.ts`, `node:http` rodado pelo Bun) escuta só em `127.0.0.1:3203`
  (`VISUAL_TWEAKS_PORT` e `VISUAL_TWEAKS_URL` em `config.mjs`; a 3203 não está em `FORBIDDEN_PORTS`). A lógica pura
  mora em `tweaksCore.mjs`, o REGISTRO das pastas, telas e estados (escrito à mão, rótulos em português, só estados da Ana)
  em `tweaks.mjs` e o token em `tweaksToken.mjs`. O `assertVisualDbUrl` roda antes de abrir qualquer conexão (outro host ou
  outra porta = recusa no arranque), e cada estado grava o `state.json` como o `visual:seed state`.
- **O contrato.** Toda requisição leva `x-tweaks-token`. `GET /manifest` devolve `{ groups: [{ id, label, screens: [{ id,
  label, states: [{ id, label, seed, path }] }], links? }] }`, só com o que está no REGISTRO **e** em `STATES`; os `links` são
  as telas sem sessão (pasta "Públicas": Entrar, Redefinir senha, Convite indisponível, Privacidade e Página não
  encontrada), cada uma com a nota "Abra numa janela anônima" e o botão de copiar o endereço. `POST /apply` com `{ seed,
  sector? }` devolve `{ ok: true, path }` com o caminho já resolvido (`{setor}`, `{handover}` e `{request}` trocados pelos
  ids que o `seedState` devolve) ou `{ ok: false, error }`, sempre mensagem curta (nunca SQL nem caminho de disco): 400
  (corpo, campo extra ou estado desconhecido), 401 (token), 403 (`Host` ou `Origin`), 404 e 405 (rota e método), 413 (corpo
  acima de 1 KB), 409 (o dia visual virou, ou a base está incompleta), 503 (banco fora) e 500. O CORS vale só para
  `http://localhost:3202` e `http://127.0.0.1:3202`. Ordem das conferências: `Host` (`127.0.0.1:3203` ou `localhost:3203`,
  contra o DNS rebinding), `Origin` (sem ela passa, com o token certo; `null` e qualquer outra = 403), token em tempo
  constante, rota, método, tamanho e corpo. Um estado por vez: a fila impede que dois cliques rodem o `seedState` em
  paralelo.
- **As variáveis do app**, que só o `env.sh` liga: `VISUAL_TWEAKS=1`, `VISUAL_TWEAKS_URL=http://127.0.0.1:3203` e
  `VISUAL_TWEAKS_TOKEN`. O token são os 32 primeiros caracteres hexadecimais de `sha256("closery-tweaks:" + segredo)`, com
  o segredo de `.git/sdd/visual-db/secret`: o `env.sh` o calcula por um `node -e` (sem node o token fica vazio e o painel não
  liga) e o processo local pela mesma regra, `tweaksToken.mjs`; `test/visual/tweaksToken.test.ts` confere que os dois dão o
  mesmo valor. O segredo nunca é impresso (o `tweaksToken.mjs` também o lê, só para derivar o token). As variáveis são lidas
  a cada render do servidor (nada de `NEXT_PUBLIC_*`): o `build` e o `next start` do app visual têm de usar o mesmo `env.sh`
  (o `visual:app` já usa).
- **O portão no app** (`VisualTweaksGate`, decisão pura em `src/lib/visualTweaks.ts`): o painel só existe com TODAS as
  condições: `VISUAL_TWEAKS === "1"`, a URL exatamente `http://127.0.0.1:3203`, token de 32 hexadecimais, a `DATABASE_URL` e
  a conexão que o app usa (a `_POOLED` vence) em `127.0.0.1:54332`, `VERCEL` indefinida e a sessão da
  `ana.teste@example.com`. O ambiente é conferido antes da sessão: em produção e no dev com o Neon o `Gate` devolve `null`
  sem ler a sessão e nada vai para o HTML; qualquer dúvida também é `null`. Ao painel só descem a URL e o token. **O código
  de seed nunca entra no pacote do app:** o painel é um cliente fino que só fala HTTP com o processo local (`fetch` com
  `credentials: "omit"`) e lê a resposta como dado (só caminho que começa com `/` navega).
- **Os 14 estados novos**, `<tela>:vazio` e `<tela>:cheio` das telas `/admin/destinos`, `/admin/setores`, `/admin/turnos`,
  `/admin/itens`, `/admin/equipe`, `/admin` e `/conta` (`seed/states/cadastros.ts` e `conta.ts`; os textos inventados estão
  em `TWEAKS_TEXTS`, no fim do `vocabulary.mjs`). `vazio` é a lista sem linhas; `cheio`, muitas linhas com nomes longos e de
  comprimentos variados e ao menos uma página cheia (20 por página na operação, 50 no admin). **Três `vazio` não são
  literais:** `setores:vazio` desativa os 4 setores (a tela mostra "Nenhum setor ainda." e os 4 em "Inativos": as pessoas
  moram nos setores), `equipe:vazio` mantém as 4 pessoas do mundo e zera os convites pendentes e `administracao:vazio` é o
  primeiro acesso (setores, destinos e as 3 outras pessoas desativados, sem apagar nada); o vazio puro é a P150.
- **Os 5 estados de Configurar perfil** (`seed/states/perfil.ts`; pasta "Configurar perfil" do painel, todos abrem
  `/perfil/configurar`): `perfil:sem-avatar` (a Ana operadora do setor do estado, `profile_completed_at` nulo e sem avatar: o bloco
  tracejado "Criar avatar" e a nota "Sem avatar, a equipe vê suas iniciais"), `perfil:criando` (**o mesmo banco** do anterior: o
  rascunho do editor nasce no navegador, no clique em "Criar avatar", e nenhum estado de banco o antecipa), `perfil:admin` (a Ana
  administradora, perfil por completar; só ela é reaberta, a equipe segue como no mundo base), `perfil:equipe-com-avatares` (Bruno,
  Carla e Diego no rosto que o "Criar avatar" sugere, cada um com um fundo, para a aba Fundo mostrar três cores "EM USO" e o rascunho
  da Ana abrir livre nesse rosto) e `perfil:completo` (não faz nada: o `resetVariable` já devolveu o perfil concluído; é o "volta ao
  normal"). Nenhum deixa nada para o próximo. **O painel aparece nessa tela também** (P159, resolvida): o `(foco)/layout.tsx` monta o `VisualTweaksGate` dentro de `<Suspense>`, como o de `(app)`, então, depois de aplicar um desses estados, o próprio painel aplica o seguinte (inclusive `perfil:completo`); a linha de comando segue valendo: `bun run visual:seed state perfil:completo`.
- **Os 4 estados de Onboarding** (`seed/states/onboarding.ts`; pasta "Onboarding" do painel, todos abrem `/configuracao`). O mundo visual nasce com a
  configuração inicial **concluída** (`seedBase` e `resetVariable` gravam `operation_settings.setup_completed_at = SETUP_COMPLETED_AT`; sem isso o
  `requireAdmin` levaria a Ana a `/configuracao` em toda página), e só estes estados a reabrem. A etapa em que a tela abre vem dos dados
  (`initialStep`, `architecture.md §10`, PB-D2), não de um campo: `onboarding:vazio` (nenhum setor, turno, item, destino nem convite; abre em **Setores**,
  vazia), `onboarding:exemplo` (três setores do mundo, ULD, Carga e Operações, cada um com turnos e itens, os 5 destinos e **um** convite pendente de
  operador do ULD; abre na **Revisão** e dá para concluir de verdade), `onboarding:pendencia` (o exemplo com a Carga sem nenhum item; abre em **Itens**
  com "Carga ainda não tem itens." e o servidor recusa o Concluir) e `onboarding:concluido` (não faz nada: o `resetVariable` já devolveu o mundo e a
  configuração concluída; é o "volta ao normal", e a tela de um administrador com a configuração concluída leva a `/admin`). O `--setor` não conta
  para eles. **O `onboarding:vazio` apaga o mundo de verdade e é o único estado que apaga setores:** as passagens e solicitações saem no reset, os
  turnos, itens, destinos e setores saem no estado, os convites que citam setor também (os três de operador, já usados no cadastro), e Bruno, Carla e
  Diego, que não têm mais setor onde morar (o CHECK `user_operator_needs_sector`), viram **administradores desativados e sem setor** (a conta, a senha
  e o perfil ficam). O próximo estado, **qualquer** um, repõe tudo: o `seedState` chama `restoreBaseSectors` antes de procurar os setores (recria os
  que faltam, por nome, na ordem do vocabulário, **com id novo**) e o `resetVariable` faz o resto (turnos, itens e destinos por nome, papel e setor das
  pessoas, desativação nula, configuração concluída). O `state.json` traz os ids de **depois** do estado: no `vazio` o `sectorId` é vazio e `sectors`
  é `{}` (o caminho do estado não usa `{setor}`). **Efeitos:** os três convites de operador do mundo não voltam (só servem ao `visual:people`, para
  quem ainda não existe), e os setores recriados têm id novo, então um link com o id antigo do setor deixa de abrir. **O painel aparece nesta tela:** o
  layout do grupo da configuração monta o `VisualTweaksGate` dentro de `<Suspense>`, como o de `(app)` e o de `(foco)`, para o `onboarding:concluido`
  poder ser aplicado pelo próprio painel; a volta pela linha de comando é `bun run visual:seed state onboarding:concluido`. Testes:
  `test/visual/onboardingStates.test.ts` (o `vazio` em fila com os outros estados, a pendência e a revisão conferidas com as mesmas funções que a
  tela usa, e o "não deixa nada para o próximo", que só descarta os convites de operador do mundo, e os prova à parte).
- **O mundo visual tem perfil e avatar** (`seed/profiles.ts`, módulo puro). Cada pessoa do mundo (as 4 e as de fora que os `cheio`
  criam) nasce com o perfil concluído (`PROFILE_COMPLETED_AT`) e uma **combinação única** sorteada com o gerador semeado
  (`mulberry32` sobre `VISUAL_PROFILE_SEED`, `randomCombo` e `faceKey`), na mesma ordem sempre: o `personCombo(chave)` das 4 e o
  `teamMemberCombo(índice)` dos de fora não dependem de quantas pessoas existem, e nenhuma combinação se repete. O `avatars.json` (que o
  `visual:proto` lê) vem da mesma combinação (`visualPersonAvatarUri`), então o protótipo e o app mostram o mesmo rosto; a arte fixa
  `vazio-*` não muda. Testes: `test/visual/profiles.test.ts` e `perfilStates.test.ts`.
- **O que o `resetVariable` apaga agora.** O `seedState` zera a parte variável antes de cada estado, e o `resetVariable`
  também apaga o que não é do mundo base (todas as passkeys, os convites criados por alguém na tela, e as pessoas, turnos,
  itens, destinos e setores de fora de `VISUAL_*`) e recria por nome o que um `vazio` apagou (turno, item e destino recriados
  ganham id novo; as quatro pessoas nunca saem, e os setores só saem no `onboarding:vazio`, que o próximo estado recria com `restoreBaseSectors`, com id
  novo). Ele também marca a configuração inicial da operação como concluída (`SETUP_COMPLETED_AT`) e devolve às 4 pessoas o nome, o perfil concluído, a combinação
  de avatar e, se o setor base ULD existe, o papel e o setor do mundo (`restoreVisualProfiles`, que zera os avatares antes de regravá-los
  para o índice único não brigar no meio do caminho); ele só mexe nas 4 (as de fora o `resetVariable` apaga, como antes). Efeito colateral: **passkey e convite criados à mão no app
  visual somem no próximo estado aplicado** (P152). Aplicar `cheio`, `vazio`, `cheio` e um estado antigo deixa o banco igual
  ao de aplicar o antigo sozinho (`test/visual/cadastrosStates.test.ts`).
- **Fora das capturas.** O botão e o painel levam `data-visual-tweaks`; o `HIDE_DEV_CSS` do `capture.mjs` (que o `audit.mjs`
  importa) esconde `[data-visual-tweaks]`, então `pairs`, `capture` e `audit` rodados como Ana não o põem nas imagens.
- **O que o painel ainda não faz** (P151): só estados da Ana (para o colega, entre como Diego), a troca de pessoa, o convite
  válido e a página "Algo deu errado".
- **Testes:** `test/visual/tweaksCore.test.ts`, `tweaksRegistry.test.ts`, `tweaksToken.test.ts`, `tweaksServer.test.ts`,
  `cadastrosStates.test.ts`, `resetWorld.test.ts`, `profiles.test.ts`, `perfilStates.test.ts` e `onboardingStates.test.ts`; no app, `src/lib/visualTweaks.test.ts` e os de
  `src/components/visual/`.

## 23. Motion (`motion` 14.14.0) · emenda do PR B

Decisão: `architecture.md §10` (2026-11-27, PB-D10 a PB-D15) e a spec do PR B §16. Regras de interface: `ui-rules.md §9`;
valores: `ui-tokens.md §8` (a fonte é `src/lib/motion.ts`).

- **Versão exata, sem `^`** (`bun add -E motion@14.14.0`, de 2026-11-13: passa a regra das duas semanas). O pacote fixa o
  `framer-motion` 14.14.0 por dentro. API: https://motion.dev/docs/react (context7 `/websites/motion_dev`). Trocar de versão
  exige rodar os testes de componente que usam o Motion (a lista do `motionUsage.test.ts`) e o `e2e/motion.spec.ts`.
- **Peso: `LazyMotion` + `m`.** O `MotionProvider` (`src/components/motion/MotionProvider.tsx`) carrega o `domAnimation`
  (animações, saídas e os gestos de toque, foco e hover; **sem layout nem arrasto**) com `strict`: um `motion.div` dentro
  dele lança. Componente importa `import * as m from "motion/react-m"`. Fora do provider (um teste sem a `MotionTree`), o
  `m` renderiza o `initial` e nunca anima.
- **Sem animação de layout.** O `domAnimation` não traz `layout` nem `layoutId` (só o `domMax`, que dobra o peso). O que
  desliza guarda o repouso no CSS e anima só a troca, por FLIP com `useSpring`: mede antes e depois (`offsetLeft`, ou a
  diferença de índice vezes a largura), `jump` para a diferença e `set(0)`. Em repouso o `x` é 0 (`transform: none`).
- **Só contexto na raiz, sem script.** O `MotionProvider` fica no `<body>` do `RootLayout`, por fora do `TooltipProvider` e
  do `Toaster`, e não renderiza elemento nem `<script>` (a lição do §18): o `renderToString` dele é o dos filhos.
  `MotionConfig reducedMotion="user"` (o aparelho que pede menos movimento desliga as transformações sozinho) e
  `transition={MOTION_DEFAULT_TRANSITION}`.
- **Hidratação.** O que vem do servidor sai do HTML no lugar: repouso no CSS com o `x` em 0, `initial={false}`, ou nenhum
  valor (o aperto do `Button` é só gesto). Valor em `initial` só em quem monta no cliente depois de uma ação (o painel do
  Sheet, o tooltip, a camada de cor). O ramo reduzido nunca muda o HTML: muda transição, gesto e o `initial` de quem
  monta no cliente.
- **Movimento reduzido: `usePrefersReducedMotion`** (`src/lib/usePrefersReducedMotion.ts`; `useSyncExternalStore` sobre
  `(prefers-reduced-motion: reduce)`, snapshot do servidor `false`). Cada componente escolhe o ramo por ele, com os presets
  puros de `src/lib/motion.ts` (`sheetMotion`, `overlayMotion`, `tooltipMotion`). O `useReducedMotion` do Motion não
  serve para escolher ramo, nem em teste: na primeira chamada ele cria a consulta `matchMedia("(prefers-reduced-motion)")`
  uma vez para o módulo inteiro e assina o `change`, que só atualiza um valor do módulo; cada componente lê esse valor
  uma vez, na montagem (`useState`), e não renderiza de novo quando ele muda. Um stub de `matchMedia` trocado depois da
  primeira chamada não chega a ele, e em desenvolvimento ele avisa no console quando o movimento reduzido está ligado
  (`framer-motion/dist/es/utils/reduced-motion/use-reduced-motion.mjs`, `motion-dom/dist/es/render/utils/reduced-motion/`).
  Todo stub de `matchMedia` precisa de `addEventListener` e `removeEventListener` (o Motion e o hook os chamam).
- **O `whileTap` do `PressButton` e o teclado.** Com o foco num `Button` que aperta (sem `aria-haspopup` e sem
  movimento reduzido), o Enter dispara `pointerdown` e `pointerup` sintéticos, que sobem pela árvore, e um blur no meio
  do aperto dispara `pointercancel` (`motion-dom/dist/es/gestures/press/utils/keyboard.mjs`): é assim que o aperto
  responde ao teclado. Um `onPointerDown` num ancestral de um `Button` ouviria o Enter; hoje nenhum ouve (os dois de
  `src/`, no `metric-card` da kokonutui e no `StockTrendChart`, não têm `Button` dentro). O Motion também põe
  `tabIndex={0}` em quem tem `whileTap` sem `tabIndex` (`framer-motion/dist/es/render/html/use-props.mjs`), mas no
  `Button` isso não muda nada: o Base UI já passa `tabIndex: 0` a todo botão fora de um composto
  (`useFocusableWhenDisabled`), e o `renderToStaticMarkup` dá `tabindex="0"` com e sem o provider, com e sem
  `aria-haspopup`.
- **Base UI (Dialog/Sheet, Tooltip).** O `render` do `Popup`/`Backdrop` recebe uma função `(props, state) => <m.div
  {...(props as HTMLMotionProps<"div">)} initial={…} animate={state.open ? … : …} />`. O Base UI só espera a saída antes
  de desmontar se ela tiver **opacidade** (a Motion a roda pela Web Animations API, que o `getAnimations()` vê); saída só
  de `transform` desmonta na hora (para isso há o desmonte manual com `actionsRef`, handbook "Animation" em
  `node_modules/@base-ui/react/docs/react/handbook/animation.md`). **Sem `keepMounted`** no portal: o popup montaria
  depois da hidratação, com ids `_r_`, e o `e2e/hydration.spec.ts` reprovaria. O tooltip anima só a entrada.
- **CSS e Motion não dividem propriedade.** O Motion escreve `transform` e `opacity` no `style` a cada quadro; uma
  `transition` de CSS na mesma propriedade corre atrás de cada quadro e atrasa tudo. Elemento com Motion não tem
  `transition-all` nem `transition` de `transform`/`opacity`, nem classes `data-starting-style`/`data-ending-style` ou
  `animate-in` do tw-animate-css.
- **Testes** (`test/motion.tsx`): `MotionTree` (o `MotionProvider` com `reducedMotion="never"`, para o Motion não reduzir
  pelo estado global dele), `stubReducedMotion(reduce)`, `recordStyle` (os valores do `style` quadro a quadro: o ramo
  normal tem valor no meio, o reduzido pula direto ao fim), `styleOnInsert` (o `style` no instante em que o elemento entra
  no DOM, antes do primeiro quadro), `translateOf`, `scaleOf` e `wait` (dentro de `act`). O jsdom não tem Web Animations:
  o Motion anima em JS pelo `requestAnimationFrame` (o Vitest liga o `pretendToBeVisual`), e o Base UI desmonta na hora
  (não há `getAnimations`). O que só o Chromium vê (a saída esperada pelo Base UI, o `transform` calculado) fica no
  `e2e/motion.spec.ts`.
- **Capturas do processo visual** (`scripts/visual/capture.mjs`, §22): todo contexto com `reducedMotion: "reduce"`
  (`CAPTURE_REDUCED_MOTION` de `scripts/visual/settle.mjs`, sem opção para desligar: o `newContext` do `capture.mjs` e o
  contexto que o `audit.mjs` monta); o `settle` (que o `shoot` e o `audit.mjs` chamam) espera as fontes, o
  `getAnimations()` e depois 200 ms sem escrita no `style` de nenhum elemento (`styleQuietScript`, até 3 s), mais os 300 ms.
- **Guarda:** `src/app/motionUsage.test.ts`: só `m`, nada de `framer-motion` nem de `motion/react-client`; nos arquivos que
  importam o Motion, nenhum número de duração ou mola e nenhuma curva fora de `src/lib/motion.ts`; o `RootLayout` com o
  provider e um script só.
- **ArcUI como referência, não dependência** (https://uiarc.dev/llms.txt; itens livres sob MIT): distribui itens do
  registry do shadcn sobre Radix e CSS modules com tokens próprios, e não se instala aqui. O comportamento de movimento (o
  que anima, a mola, o ramo reduzido) é portado para os nossos componentes (Base UI, Tailwind e `src/lib/motion.ts`), nunca
  o estilo nem os valores dela; trecho de código copiado leva o aviso de copyright MIT num comentário. O que as branches C
  a G vão olhar nela:
  - Dialog: o véu em fade; o painel sobe uns pixels e cresce de perto de 1 numa mola sem sobra; fecha mais rápido e volta
    de onde está; reduzido, só fade.
  - Select: o valor novo entra na direção da lista (o de baixo sobe, o de cima desce); reduzido, troca com fade.
  - Toast: entra subindo e crescendo; sai descendo com fade; arrasto para dispensar; reduzido, fades e sem arrasto.
  - Switch e Segmented control: o knob e a pílula numa mola rápida; reduzido, na hora. Gatilho de popup não encolhe ao
    apertar (responde com a cor).

## 24. Sonner (`sonner` 2.0.8) · toast da Passagem de turno (D)

Decisão: `architecture.md` (PD-E4 e PD-E5, 2026-12-01) e a spec de 2026-12-01 §4.3. Um `<Toaster />` só, no `RootLayout`
(`src/components/ui/sonner.tsx`). Quem dispara usa `toast.success(...)` ou `toast.error(...)` de `sonner`, ou
`showUndoToast` (`src/components/ui/toast-undo.tsx`) quando há "Desfazer". A verdade da API é o
`node_modules/sonner/dist/index.d.ts` e o `index.mjs` instalados (a doc do site pode estar à frente).

- **Estilo.** A pílula é do projeto (48px, `--primary`, `--shadow-toast`); a entrada, a saída, o arrasto e o empilhamento
  continuam os do sonner (o CSS dele, `styles.css`, já desliga transição e animação com `prefers-reduced-motion`). O
  CSS do sonner tem especificidade maior que a de uma classe (`[data-sonner-toast][data-styled=true]`): as
  `classNames` do `toastOptions` levam `!` nas propriedades que ele também declara (`h-auto!`, `rounded-[24px]!`,
  `py-2!`, `shadow-toast!`, `text-[15px]!`). As cores vão pelas variáveis `--normal-bg`, `--normal-text`,
  `--normal-border` e `--border-radius` no `style` do `Toaster`: o `style` inline vence as regras por tema do sonner.
  O erro troca para `bg-danger! text-danger-foreground!` pela `classNames.error`.
- **Deslocamento por variável.** `offset` e `mobileOffset` aceitam string por lado: `{ bottom: "var(--toast-offset, 24px)" }`
  (o sonner a copia para `--offset-bottom` e `--mobile-offset-bottom`; lado omitido cai em 24, ou 16 no celular). A
  barra fixa da Passagem de turno grava `--toast-offset: 96px` no `<html>` depois da hidratação e o apaga ao sumir
  (`ToastOffsetMarker`, `ui-registry.md`): o `Toaster` é global e fica fora do `@container/main`, então a variável é o
  único elo. O sonner corta para o layout de celular em 600px; entre 601 e 859 o deslocamento é o do desktop, o
  mesmo.
- **Ação.** `action` aceita um `ReactNode` (`isValidElement(toast.action)`): o "Desfazer" é um botão nosso, e o sonner
  não fecha o toast no clique de um nó (o `undo` chama `toast.dismiss(id)`). O objeto `{ label, onClick }` do sonner
  fecha sozinho, mas não aceita as nossas classes de foco e de alvo de toque (44px no celular).
- **Duração e pausa.** `duration` do toast vence a do `Toaster` (2600ms; com ação, 7000). `Infinity` desliga o relógio.
  O sonner pausa o relógio com o ponteiro sobre o toast e com a aba escondida; o foco não pausa: por isso o
  `showUndoToast` reemite o toast com o mesmo `id` e `duration: Infinity` no foco do botão e com 7000 no blur
  (WCAG 2.2.1). Reemitir com o `id` de um toast ativo o atualiza; depois de `toast.dismiss(id)` um novo `toast(...)` com
  o mesmo `id` cria outro: confira `toast.getToasts()` (só os ativos) antes de reemitir de um evento tardio. O `onUndo` que lança não deixa o toast preso: o `undo` fecha o toast num `finally`.
- **Fechar por fora.** `showUndoToast` devolve o id do toast; quem o dispara de um formulário guarda os ids e chama `dismissUndoToast(id)` (um `toast.dismiss` fino) ao desmontar, para um "Desfazer" inerte não ficar na tela depois de entregar, registrar ou descartar.
- **Texto.** `containerAriaLabel="Notificações"` (o padrão é inglês); nenhum botão de fechar. O ícone de sucesso é o
  círculo de 24 com o check de 13; o de erro é o `CircleAlert`.
- **Testes.** O `<ol data-sonner-toaster>` só existe com toast na tela. O sonner entrega o toast ao `Toaster` num
  `setTimeout(0)` (com `vi.useFakeTimers()`, ande 1ms) e a saída tem duas etapas (um quadro de `requestAnimationFrame`,
  o efeito do React e 200ms): dois `advance`, cada um dentro de `act`. Teste de tela que dispara toast mocka
  `sonner` (`vi.mock("sonner", ...)`) ou, se usa `showUndoToast`, `@/components/ui/toast-undo`. Fundo, cor, sombra, altura
  de 48 e o 24 ou 96 de distância da borda se provam por estilo calculado no E2E.

## 25. Arrastar e soltar nativo (HTML5) · Quadro de Solicitações (E)

Sem biblioteca: o Quadro usa os eventos nativos (`dragstart`, `dragenter`, `dragover`, `dragleave`, `drop`, `dragend`) num hook,
`useBoardDrag` (`src/components/solicitacoes/useBoardDrag.ts`; SO-D1, SE-E12). O `@dnd-kit` ficou de fora: três colunas fixas não
pedem o peso e o arrasto nunca é o único caminho.

- **Só atalho (WCAG 2.5.7).** Tudo que o arrasto faz o botão "Mover para…" também faz (teclado e toque). Arrastar chama o mesmo
  `move` do `useRequestMove`, e depois de mover (arrasto ou botão) o toast leva "Desfazer" (`showUndoToast`).
- **Links `draggable={false}`.** O link esticado do cartão e o ↗ levam `draggable={false}`: sem isso o navegador arrasta a URL em
  vez do cartão. O `draggable` fica no `<li>` (o `m.*` do Motion redefine `onDragStart`/`onDragEnd`; por isso o `<li>` é o casco e o
  `<article>` é o cartão). O clique sem arrasto continua abrindo o preview.
- **Ponteiro.** `matchMedia("(pointer: coarse)")` só é lido dentro do `dragstart` (nunca no render: o servidor não sabe o ponteiro e a
  hidratação divergiria); ponteiro grosso cancela o arrasto (`preventDefault`) e o "Mover para…" fica. `cursor-grab` só com
  `pointer-fine:`.
- **Alvo.** Só `preventDefault` no `dragenter` e no `dragover` torna a coluna um alvo, e só a coluna válida o chama
  (`moveTargets(status do cartão)`: as outras duas do Quadro; de Entregue volta a Solicitada ou Em separação; Cancelada não é
  coluna). A inválida mostra o cursor de "proibido" e o `drop` nem dispara. `dropEffect = "move"` e, no cartão,
  `effectAllowed = "move"` e `setData("text/plain", id)` (o Firefox só arrasta com um dado gravado).
- **Realce adiado.** O cartão a .4 e o contorno das colunas entram num `setTimeout(0)` depois do `dragstart`: mexer no DOM dentro do
  `dragstart` pode cancelar o arrasto e o navegador fotografaria o cartão já apagado. A lógica dos handlers usa uma ref (o `dragenter`
  chega antes de qualquer renderização); o estado só serve ao realce.
- **`dragleave` sobe dos filhos.** Só vale se `currentTarget.contains(relatedTarget)` for falso.
- **O cartão some no drop.** O movimento otimista o tira da coluna de origem: o `dragend` pode nunca chegar a um nó removido, então o
  `drop` também limpa o estado.
- **O drop confere o tipo e o id (revisão final, F1).** A ref `source` só é limpa no `drop` e no `dragend`; se o cartão sai do DOM no
  meio do arrasto (uma revalidação, outro movimento terminando) e o `dragend` nunca chega, ela fica velha e qualquer arrasto de fora
  (arquivo, link, texto) moveria a solicitação antiga. Por isso `dragenter` e `dragover` só aceitam o arrasto que carrega o tipo
  `text/plain` gravado pelo `dragstart` (só se lê `dataTransfer.types` ali: `getData` é protegido durante o arrasto) e o `drop` exige
  que o `getData("text/plain")` seja o id da ref; senão ele limpa o estado (`finish()`) e ignora. O servidor ainda confere o `from`.
- **O "Desfazer" fecha ao sair da tela (revisão final, F2).** O `useRequestMove` guarda o id que o `showUndoToast` devolve e chama
  `dismissUndoToast` na desmontagem (trocar de visão ou sair da tela): o botão não fica solto num hook que já não existe. Só o
  último toast é dispensado; um "Desfazer" anterior ainda aberto sobrevive (P131).
- **Testes.** O jsdom não tem `DataTransfer` nem `DragEvent`: `fireEvent.dragStart(el, { dataTransfer: { setData, effectAllowed } })`
  com objeto simples que grava o `setData` e responde `types` e `getData` como o navegador (sem isso o `drop` seria ignorado pelo F1); o `dragleave` com `relatedTarget` se monta com `createEvent` e `Object.defineProperty`; `fireEvent` devolve
  `false` quando o handler chamou `preventDefault`. O arrasto de verdade (Chromium, `dragTo`) e o estilo computado do contorno ficam
  no E2E.

## Como adicionar uma biblioteca nova

1. Justifique (o que resolve que o stack atual não resolve?) — YAGNI.
2. Instale com `bun add` e registre aqui uma seção com as regras do projeto.
3. Registre a decisão no `architecture.md §10`.
