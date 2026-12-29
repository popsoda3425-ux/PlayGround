#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-3000}"
SOURCE_DIR="$PROJECT_DIR/public"
BUILD_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

/usr/bin/time -p test -f "$SOURCE_DIR/index.html"
/usr/bin/time -p mkdir -p "$BUILD_DIR"
/usr/bin/time -p cp -a "$SOURCE_DIR/." "$BUILD_DIR/"
# The public source folder has no runtime dependencies or compilation step.
# Publish only the static browser assets, not its local convenience package file.
/usr/bin/time -p rm -f "$BUILD_DIR/package.json"
/usr/bin/time -p mkdir -p "$(dirname "$DEPLOYMENT_FILE")"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const [file,project,directory]=process.argv.slice(1); fs.writeFileSync(file, JSON.stringify({project,directory}))' "$DEPLOYMENT_FILE" "$PROJECT_DIR" "$BUILD_DIR"

# Keep the server in the foreground so the controller-owned tmux session tracks it.
/usr/bin/time -p bash -c 'cd "$1" && exec python3 -m http.server "$2" --bind 0.0.0.0' _ "$BUILD_DIR" "$PORT"
