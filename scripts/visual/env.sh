# Ambiente do processo visual (spec §5.3): banco PGlite na 54332 e app na 3202.
# Use com ". scripts/visual/env.sh" de dentro do repositório (ou de uma worktree). O app visual sobe por
# "bun run visual:app" (app.sh), que carrega este arquivo e o relógio visual; o VISUAL_NOW abaixo é o ÚNICO
# ponto do instante visual (o app de produção nunca o lê).
# Os valores exportados vencem o .env.local.
# O segredo do Better Auth fica fora do git, em <git-common-dir>/sdd/visual-db/secret: é gerado
# na primeira vez (32 bytes, base64) e nunca é impresso.
VISUAL_GIT_DIR="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)"
if [ -z "$VISUAL_GIT_DIR" ]; then
  echo "env.sh: rode dentro do repositório (o git não achou o diretório do repositório)" >&2
  unset VISUAL_GIT_DIR
  return 1 2>/dev/null || exit 1
fi
VISUAL_SECRET_FILE="$VISUAL_GIT_DIR/sdd/visual-db/secret"
if [ ! -s "$VISUAL_SECRET_FILE" ]; then
  mkdir -p "$VISUAL_GIT_DIR/sdd/visual-db"
  node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("base64"))' >"$VISUAL_SECRET_FILE"
fi
export DATABASE_URL="postgres://postgres:postgres@127.0.0.1:54332/postgres"
export DATABASE_URL_POOLED="$DATABASE_URL"
export DATABASE_POOL_MAX="1"
export VISUAL_NOW="2026-11-27T21:00:00.000Z"
export BETTER_AUTH_URL="http://localhost:3202"
BETTER_AUTH_SECRET="$(cat "$VISUAL_SECRET_FILE")"
export BETTER_AUTH_SECRET
# O painel de Tweaks do app visual (só o app da 3202 o lê): liga com o processo local (bun run visual:tweaks, na
# 3203). O token é o sha256 de "closery-tweaks:" mais o segredo, 32 hexadecimais: o mesmo de tweaksToken.mjs, que o
# processo local usa (test/visual/tweaksToken.test.ts confere). Sem o node, o token fica vazio e o painel não liga.
export VISUAL_TWEAKS="1"
export VISUAL_TWEAKS_URL="http://127.0.0.1:3203"
VISUAL_TWEAKS_TOKEN="$(node -e 'process.stdout.write(require("node:crypto").createHash("sha256").update("closery-tweaks:" + process.env.BETTER_AUTH_SECRET).digest("hex").slice(0, 32))')"
export VISUAL_TWEAKS_TOKEN
export GOOGLE_CLIENT_ID="" GOOGLE_CLIENT_SECRET="" FACEBOOK_CLIENT_ID="" FACEBOOK_CLIENT_SECRET=""
export NEXT_PUBLIC_SENTRY_DSN="" SENTRY_AUTH_TOKEN=""
unset VISUAL_GIT_DIR VISUAL_SECRET_FILE
