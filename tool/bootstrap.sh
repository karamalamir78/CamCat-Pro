#!/usr/bin/env bash
# Bootstrap after clone: generate LUT assets + complete platform scaffolding.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/generate_luts.py
flutter create --org com.camcat --project-name camcat_pro --platforms android,ios .
flutter pub get
echo "Bootstrap complete. Run: flutter run"
