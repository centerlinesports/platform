#!/usr/bin/env bash
# Downloads the offline narration voice (Piper, a small neural text-to-speech engine) into .cache/.
# Runs on Linux x86_64 (GitHub Actions, cloud sessions). On a Mac, set PIPER=/path/to/piper instead,
# or let record.mjs fall back to the Mac's own `say` voice.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .cache && cd .cache
VOICE=${VOICE:-en-us-lessac-medium}
[ -x piper/piper ] || { curl -sSL https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz | tar xz; }
[ -d "voice-$VOICE" ] || { mkdir "voice-$VOICE" && curl -sSL "https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-$VOICE.tar.gz" | tar xz -C "voice-$VOICE"; }
echo "Piper ready: $(pwd)/piper/piper, voice $VOICE"
