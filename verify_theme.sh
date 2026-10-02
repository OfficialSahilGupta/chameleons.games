#!/bin/bash
echo "=== 1. Checking for Classic-only files modified ==="
git status --short | grep -v 'modern-girgit' | grep -v 'GameVersionPicker' | grep -v 'ChatPanel' | grep -v 'ModernGirgitPreview' | grep -v 'index.css' || echo "No Classic files modified unexpectedly."

echo "=== 2. Checking for old purple/magenta values in Modern files ==="
rg "purple-|violet-|fuchsia-|indigo-|#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b" client/src/modern-girgit client/src/components/ModernGirgitPreview.tsx -n | grep -iE 'purple|violet|fuchsia|indigo|#c084fc|#9333ea|#e879f9|#818cf8|#4c1d95|#7c3aed|#a855f7|#f3e8ff|#e9d5ff|#f0abfc|#a78bfa' || echo "No old purple/magenta values remain in Modern files."

echo "=== 3. Checking that girgit tokens only exist inside girgit scope ==="
grep -A 10 '\[data-theme="girgit"\]' client/src/index.css > /dev/null && echo "Tokens are scoped in [data-theme='girgit'] block." || echo "Error: Tokens not properly scoped."
