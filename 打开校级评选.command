#!/bin/zsh
set -eu
cd "${0:A:h}"
runtime_python="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
if [[ ! -x "$runtime_python" ]]; then
  runtime_python="$(command -v python3)"
fi
if [[ ! -f .review-build/index.html ]] || [[ -n "$(find src/views/school-review school-review/client vite.review.config.js -newer .review-build/index.html -print -quit)" ]]; then
  if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
    source "$HOME/.nvm/nvm.sh"
  fi
  node node_modules/vite/bin/vite.js build --config vite.review.config.js
fi
exec "$runtime_python" school-review/service.py "$@"
