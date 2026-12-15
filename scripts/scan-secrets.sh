#!/usr/bin/env bash
set -euo pipefail

: "${RENEWAL_SECRETLINT:?Set the path to the standalone Secretlint binary}"
if [[ "${1:-}" == "--working-tree" ]]; then
  git ls-files -z --cached --others --exclude-standard |
    xargs -0 -r "$RENEWAL_SECRETLINT" --no-glob
else
  git ls-files -z |
    xargs -0 -r "$RENEWAL_SECRETLINT" --no-glob
fi
