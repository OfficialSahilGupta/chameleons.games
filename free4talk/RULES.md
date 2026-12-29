# Free4Talk Games Folder — Rules & Commands (`free4talk/RULES.md`)

These rules apply **strictly** to everything inside `free4talk/` and to the published repo `trinetra-world/chameleons-free4talk`.

---

## 1. Visual & UI Design Rules

- **Classic Chameleon uses simultaneous clues + 1 private Agent peek:**
  - All players submit clues at the same time during the clue timer window (never turn-by-turn).
  - Public `STATE` must **never** leak clue text during Classic `CLUE_TURNS` — send live `CLUE_FEED` strictly to Agents and a single `CLUE_PEEK` hint from one random Agent strictly to the Chameleon. Full clue text becomes public when `DISCUSSION` starts.
- **No "Room Chat" inside the Free4Talk app.** Free4Talk already provides a built-in default room chat sidebar — do **not** duplicate it inside the game iframe.
  - Exception: **Encrypted Girgit Chat** (Modern Girgit aware impostors only) is allowed because Free4Talk has no private faction channel.
- **Brand icon must match the main `chameleons` favicon exactly** (`client/public/favicon.svg`, mirrored in `free4talk/assets/favicon.svg` and rendered to exact 48×48 PNG `free4talk/icon.png`).
- **Branch-first workflow:** All iterative updates inside `trinetra-world/chameleons-free4talk` must be committed and pushed to a **separate feature branch** (never directly to `main`). Only merge into `main` after explicit user approval.
- **No emojis anywhere in the UI or code.** Never use Unicode emoji characters (e.g. lizard, fire, eye, trophy, lock, speaker, clock, ghost, checkmark, warning, etc.) in HTML, CSS `content:`, JS strings, labels, chat placeholders, or buttons.
- **Always use bespoke, high-gradient SVGs** from `assets/icons.js`. Every SVG must:
  - Use crisp `<linearGradient>` or `<radialGradient>` fills/strokes matching the active edition palette.
  - Generate **unique gradient IDs** per render so multiple instances on the same page never clash.
  - Scale cleanly (`viewBox` defined, explicit width/height classes).
  - Have `aria-hidden="true"` when decorative.
- **Faithful parity with the main website:**
  - **Classic Chameleon** (`data-mode="classic"`): deep slate glassmorphism arena (`#060b12` → `#0d1522`), emerald/teal + royal-blue ambient glows, holographic status pills with pulsing indicator dots (`CATEGORY`, `TARGET` / `CHAMELEON`, `ROUND`), framed 3×3 word grid with shimmer hover & glowing emerald `TARGET` badge, podium leaderboard with Gold / Silver / Bronze rank medallions.
  - **Modern Girgit** (`data-mode="girgit"`): warm obsidian/ember palette (`#0C0A09`, `#FF6B35`, `#FFB347`), amber accents, sleek encrypted Girgit Chat panel.
- **Zero external CDNs or fonts:** use native system font stacks and inline SVGs only.
- **Smooth, responsive iframe layout:** must look crisp inside narrow Free4Talk side/modal iframes (`≥ 360px`) AND render a dedicated compact muted floating pill when `DISPLAY_MODE === 'MINIMIZED'`.

---

## 2. Free4Talk Protocol, Security & Privacy Rules

- Validate every incoming message with `event.source === window.parent && event.origin === PARENT_ORIGIN`.
- Send `{ cmd: 'READY' }` **exactly once** after listeners are attached.
- Trust **`message.from`** for sender identity and authority — never trust sender IDs inside `message.data`.
- Never send a `MESSAGE` payload to `me.id`.
- Keep all JSON messages well below Free4Talk's **~16 KB** chunk threshold.
- Render **every** participant name & avatar strictly via Free4Talk's `external-app-client.html` iframe with `sandbox="allow-scripts allow-same-origin"` (cache iframe nodes to prevent reload flicker).
- **Mute immediately on `MINIMIZED`:** block new tones, clear queued timers, and suspend `AudioContext`.
- **Forbidden:** login/register/OAuth/passwords, ads, donations/coffee/payment links, analytics, cookies, tracking, cross-room IDs, or personal developer info (names/emails) inside any file or git commit.
- **XSS safety:** never inject dynamic text via `innerHTML`. Use `textContent` / DOM helpers.
- **Mid-round joiner safety:** never send active private `REVEAL` payloads to latecomers who aren't in the current round's `clueOrder` or impostor list.
- Required files at app root: `index.html` and **exact 48 × 48 PNG** `icon.png`.

---

## 3. Standard Commands (Local Test, Audit, & Publish)

### Local Solo Preview
```bash
cd "/Volumes/Sahil's Space/Trinetra/chameleons/free4talk"
python3 -m http.server 8080
# Open http://localhost:8080/?preview=1
```

### Mandatory Pre-Push Audit (Syntax + Zero Emojis + Icon + Policy)
```bash
DIR="/Volumes/Sahil's Space/Trinetra/chameleons/free4talk"
for f in "$DIR"/assets/*.js; do node --check "$f" && echo "OK: $(basename "$f")"; done
python3 -c "
import os, re
from PIL import Image
d = os.environ['DIR']
im = Image.open(d + '/icon.png')
assert im.format == 'PNG' and im.size == (48, 48), im
emoji_re = re.compile('[\U0001F300-\U0001FAFF\u2600-\u27BF]')
for root, _, files in os.walk(d):
  for name in files:
    if name.endswith(('.html', '.css', '.js')):
      text = open(os.path.join(root, name), encoding='utf-8').read()
      hits = emoji_re.findall(text)
      assert not hits, f'Emoji found in {name}: {hits}'
print('OK: icon 48x48 PNG, zero emojis')
"
```

### Cache-Busting Rule
Whenever `assets/*.js` or `assets/style.css` changes, increment the `?v=N` query parameter on every `<link>` and `<script>` inside `free4talk/index.html` so Free4Talk players immediately receive the updated bundle.

### Publish Update to `trinetra-world/chameleons-free4talk`
*(Always commit with the neutral org author — never personal name/email.)*
```bash
rm -rf /tmp/trinetra-chameleons-free4talk
gh repo clone trinetra-world/chameleons-free4talk /tmp/trinetra-chameleons-free4talk
rm -rf /tmp/trinetra-chameleons-free4talk/chameleons/*
cp -R "/Volumes/Sahil's Space/Trinetra/chameleons/free4talk/index.html" \
      "/Volumes/Sahil's Space/Trinetra/chameleons/free4talk/icon.png" \
      "/Volumes/Sahil's Space/Trinetra/chameleons/free4talk/assets" \
      /tmp/trinetra-chameleons-free4talk/chameleons/
cp "/Volumes/Sahil's Space/Trinetra/chameleons/free4talk/README.md" /tmp/trinetra-chameleons-free4talk/README.md

cd /tmp/trinetra-chameleons-free4talk
git config user.name "trinetra-world"
git config user.email "trinetra-world@users.noreply.github.com"
git add . && git commit -m "Update Chameleons UI" && git push origin main
```

### Verify Live GitHub Pages
```bash
curl -s -o /dev/null -w 'index: %{http_code}\n' "https://trinetra-world.github.io/chameleons-free4talk/chameleons/index.html"
curl -s -o /dev/null -w 'icon:  %{http_code}\n' "https://trinetra-world.github.io/chameleons-free4talk/chameleons/icon.png"
```
