#!/usr/bin/env sh
# ==============================================================================
# Vercel Ignored Build Step — Taj Platform Frontend (Monorepo Safe)
# Exit 0 => Skip Vercel build (no relevant frontend changes)
# Exit 1 => Proceed with Vercel build (frontend code, config, or public assets changed)
# ==============================================================================

set -eu

# Resolve the absolute path to the frontend/ directory regardless of caller CWD
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
FRONTEND_DIR="$(CDPATH= cd -- "${SCRIPT_DIR}/.." && pwd)"
cd "$FRONTEND_DIR"

BASE_SHA="${VERCEL_GIT_PREVIOUS_SHA:-}"
HEAD_SHA="$(git rev-parse HEAD 2>/dev/null || echo "")"

# 1. Manual Redeploy from Vercel Dashboard or initial branch deployment -> Build
if [ -z "$BASE_SHA" ] || [ -z "$HEAD_SHA" ] || [ "$BASE_SHA" = "$HEAD_SHA" ]; then
  echo "🚀 [vercel-ignore] Initial or manual deployment detected — proceeding with build."
  exit 1
fi

# 2. Ensure BASE_SHA is reachable (handle Vercel's --depth=10 shallow clone safely)
DIFF_BASE="$BASE_SHA"
if ! git cat-file -e "${BASE_SHA}^{commit}" 2>/dev/null; then
  git fetch -q --deepen=50 2>/dev/null || true
  if ! git cat-file -e "${BASE_SHA}^{commit}" 2>/dev/null; then
    SHALLOW_ROOT="$(git rev-list --max-parents=0 HEAD 2>/dev/null | tail -n 1 || echo "")"
    if [ -z "$SHALLOW_ROOT" ] || [ "$SHALLOW_ROOT" = "$HEAD_SHA" ]; then
      echo "🚀 [vercel-ignore] Shallow history boundary reached — proceeding with build safely."
      exit 1
    fi
    DIFF_BASE="$SHALLOW_ROOT"
  fi
fi

# 3. List changed files strictly inside frontend/ (raw UTF-8 paths for Arabic/English names)
CHANGED_FILES="$(git -c core.quotepath=false diff --name-only "$DIFF_BASE" "$HEAD_SHA" -- .)"

if [ -z "$CHANGED_FILES" ]; then
  echo "⏭️ [vercel-ignore] No changes inside frontend/ since ${DIFF_BASE} — skipping build."
  exit 0
fi

# 4. Inspect changed files inside frontend/:
#    - Always build on ANY change in frontend/src/**, frontend/public/**, configs, or package files.
#    - Ignore ONLY pure documentation files (*.md, *.docx) outside src/ and public/.
HAS_RELEVANT_CHANGE=0
OLD_IFS="$IFS"
IFS='
'
for file in $CHANGED_FILES; do
  case "$file" in
    frontend/src/*|src/*|frontend/public/*|public/*)
      HAS_RELEVANT_CHANGE=1
      break
      ;;
    *.md|*.MD|*.docx|*.DOCX)
      ;;
    *)
      HAS_RELEVANT_CHANGE=1
      break
      ;;
  esac
done
IFS="$OLD_IFS"

if [ "$HAS_RELEVANT_CHANGE" -eq 1 ]; then
  echo "🚀 [vercel-ignore] Relevant frontend changes detected — proceeding with build."
  exit 1
fi

echo "⏭️ [vercel-ignore] Only documentation files (*.md / *.docx) changed — skipping build."
exit 0
