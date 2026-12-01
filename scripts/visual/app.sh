#!/bin/sh
# Sobe o app visual (build + next start na 3202) com o relógio visual (clock.cjs por --require).
# Uso: bun run visual:app            (build + next start; os números finais)
#      bun run visual:app dev        (next dev, para iterar numa correção; NÃO é de medição)
# De dentro do repositório; deixe em segundo plano. Pare só o processo da 3202.
# O tempo corre a partir do VISUAL_NOW do env.sh (o único ponto do instante visual); a âncora (ms reais
# de agora) vai para <git-common-dir>/sdd/visual-db/clock.json, de onde o seed e as páginas das
# ferramentas tiram o mesmo deslocamento. Build e start usam o mesmo relógio.
# Antes de gravar o relógio: o argumento é conferido e a porta 3202 precisa estar livre (um app visual
# antigo ainda no ar teria a âncora velha, e o clock.json novo desmentiria o relógio dele).
set -e
cd "$(git rev-parse --show-toplevel)"
MODE="${1:-start}"
case "$MODE" in
  start | dev) ;;
  *)
    echo "uso: bun run visual:app [start|dev]" >&2
    exit 1
    ;;
esac
if ! node scripts/visual/portBusy.mjs 3202; then
  echo "a porta 3202 já está ocupada: pare o app visual que está nela (só ele) e rode de novo." >&2
  exit 1
fi
. scripts/visual/env.sh
VISUAL_CLOCK_ANCHOR="$(node scripts/visual/clockFile.mjs write)"
export VISUAL_CLOCK_ANCHOR
export VISUAL_CLOCK_INSTALL=1
CLOCK_FILE="$(node -p 'require("node:path").resolve("scripts/visual/clock.cjs").split("\\").join("/")')"
export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--require \"$CLOCK_FILE\""
case "$MODE" in
  start)
    bun run build
    exec bunx next start -H localhost -p 3202
    ;;
  dev)
    exec bunx next dev -H localhost -p 3202
    ;;
esac
