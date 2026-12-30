# Free4Talk Games Folder — Rules & Commands (`free4talk/RULES.md`)

These rules apply **strictly** to everything inside `free4talk/` and to the published repo `trinetra-world/chameleons-free4talk`.

---

## 1. Visual & UI Design Rules

- **Modern Girgit rules (NO word board, sequential turns, ally awareness):**
  - **No 3×3 or category word grid** in Modern Girgit — Agents get the secret word, Girgits get a separate closely-related decoy word privately. Players deduce roles purely from comparing live clues.
  - Sequential **turn-by-turn** clues (`CLUE_TURNS`): players submit one by one in `clueOrder` (if a Girgit is first, they must write first).
  - **Everyone sees every clue live** as it is submitted (with `Sus` / `Vague` / `Agree` reactions).
  - Default **30s per-player clue timer** (host-configurable).
  - **Multiple Girgits see each other** (ally indicators + encrypted Girgit Faction Chat); **Agents never see** who the Girgits are.
  - **Eliminated players stay visible with strikethrough + `OUT` badge:** In subsequent rounds, eliminated innocent Agents (and any eliminated player) must remain **visible** in the Turn Order strip, Discussion Ready-to-Vote roster, Voting grid (disabled/non-votable), Previous Round Clues card, and Navbar Players list — marked with a clear **strikethrough line across their name** (overlay bar so it works across Free4Talk profile iframes), muted styling, and an **`OUT`** badge, and excluded from active clue/ready/vote counters.
  - **Elimination loop (SAME word persists!):** When an innocent Agent is eliminated (or on a tie with no elimination), the **exact same category, secret word, and decoy word(s) continue into the next round**. Remaining alive Agents and Girgits give new clues (previous round clues remain visible for comparison), discuss, and vote again until:
    1. All Girgits are caught (**Agents win**),
    2. Alive Girgits ≥ alive Agents / all Agents eliminated (**Girgits win**),
    3. Configured max rounds finish (**Girgits win**), or
    4. A Girgit hits exact-word Instant Win / Last-Chance Guess (**Girgits win** — displays the centered `gw-card` spotlight showing the winning Girgit, **Secret Word** vs **Decoy Word**, winning Girgit team when 2+ Girgits, clean Standings, and Rounds recap).
  - **23 curated Excel word-pair categories (`4,245` deduplicated pairs)** compiled from `Word pairs game bank.xlsx` via `python3 free4talk/scripts/build-girgit-pairs.py` into `free4talk/assets/girgit-pairs.js`:
    - **Exact pairing:** Agents always receive **`Word 1`** (`secretWord`), Girgit(s) always receive that row's exact **`Word 2`** (`decoyWord`).
    - **Deduplicated cleanly:** Removed `1` self-identical pair (`Bollywood: Kuch→Kuch`), `2` exact duplicate pairs, and `472` duplicate `Word 1` entries within the same sheet; cross-sheet overlaps remain allowed because the Category provides context.
    - **Non-repeating shuffle bag:** `secrets.usedPairKeys` tracks `category::w1::w2` across consecutive matches (uniform probability across all selected pairs) and auto-refills cleanly when exhausted.
    - **Classic stays untouched:** Classic Chameleon continues using its separate 17-category 3×3 word grid (`CATEGORIES`).
  - **Host settings (typeable numeric inputs + smart Girgit recommendation):**
    - **Rounds**, **Girgits**, **Turn Timer (Each) / Clue Timer**, and **Discussion Timer** must be **free-type numeric inputs** (not fixed dropdown options) so the Host can enter exact values like `13`, `60`, or `65`.
    - Bounds clamped safely in `engine.js`: `roundCount` `1–15`, `clueTimerSeconds` `10–300`, `discussionSeconds` `15–600`, `girgitCount` `1–floor((players - 1) / 2)`.
    - **Girgit count recommendation:** Display a clear live recommendation based on player count (`3–6p → 1`, `7–10p → 2`, `11–14p → 3`, `15+p → floor(N / 4)`, clamped to max) with a 1-click apply option for the Host.
    - Keep named mode pickers (**Decoy Closeness**, **Tie Breaker**) as custom glass dropdowns.
    - Do **not** expose `Aware Girgits` or `Last-chance guess` toggles in Modern Girgit lobby: multiple Girgits always see each other (with encrypted Girgit Faction Chat), and catching the Girgit(s) wins immediately for Agents with no last-chance guess.
- **Classic Chameleon uses simultaneous clues + 1 private Agent peek + caught final word guess:**
  - All players submit clues at the same time during the clue timer window (never turn-by-turn).
  - Do **not** expose the `Give Chameleon 1 random Agent hint peek` toggle in Classic lobby; 1 random Agent hint peek is always enabled.
  - Public `STATE` must **never** leak clue text during Classic `CLUE_TURNS` — send live `CLUE_FEED` strictly to Agents and a single `CLUE_PEEK` hint from one random Agent strictly to the Chameleon. Full clue text becomes public when `DISCUSSION` starts.
  - **Caught Chameleon Final Word Guess (`CHAMELEON_GUESS`):**
    - When the majority votes out the **actual Chameleon**, enter the centered `CHAMELEON_GUESS` screen (30s countdown) where the Chameleon gets **one final chance** to guess the secret word — either by **typing it** in the center input box or **tapping a word** from the 3×3 quick-pick chips.
    - **If Chameleon guesses correctly** (case-insensitive, normalized whitespace): **Chameleon wins the round (+100 pts)**.
    - **If Chameleon guesses wrong or times out:** **Agents win the round and every Agent scores +50 pts**.
    - **If an innocent Agent is voted out or vote ties:** Chameleon escapes immediately (**+100 pts**), reveals who the Chameleon was, and all players continue to the next round (no permanent elimination in Classic).
  - **Classic Match-End Leaderboard (`GAME_OVER`):**
    - Because Chameleon rotates each round in Classic, **never** display only the final round's faction result (e.g. `"Chameleon Wins / Top score: 100 pts"`).
    - Determine the overall **Match Champion** (or **`Tie for 1st Place!`**) from cumulative player scores using competition ranking (`1, 1, 3`), display the live winner chip(s) in the hero banner, show the exact **`Agents X – Y Chameleon`** round tally, list each player's round wins (`Cham wins` / `Agent wins`), and show each round's guess result (`Missed: <word>`, `Guess: <word>`, or `Guess timed out`) in the Match Recap.
- **Two-Step Lobby Edition Picker (Launcher Flow):**
  - On opening `LOBBY`, display **only two large side-by-side edition visual cards** (`Classic Chameleon` and `Modern Girgit`) — **no** Match Settings, Categories, or Start Match bar on the initial screen.
  - Clicking either edition card opens that edition's **Setup Screen** (showing **only** that edition's Match Settings, Categories, and Start Match control), with an **`All Editions`** back button to return to the two-card picker.
  - On Host click, switch the authoritative room `mode` to the clicked edition and open Setup; on Guest click, open Setup read-only (`Waiting for Host`).
  - Returning to `LOBBY` resets smoothly to the two-card picker.
- **No "Call Vote Early" (BOTH editions).** During `DISCUSSION`, players may **not** force voting early. The match transitions to `VOTING` **only when every online alive player clicks `Ready to Vote`** (or when the Discussion timer expires). During `DISCUSSION`, display a live **Ready to Vote** roster visible to everyone showing exactly who has clicked `Ready to Vote` (with an `X / Y Ready` counter).
- **Clear, high-contrast typography rule (BOTH editions):**
  - Use crisp, legible UI font stacks with clear sizing and high-contrast solid colors across every screen — especially the **Final Leaderboard & Match Recap** (`#f8fafc` / `#ffffff` for primary words & round labels, `#e2e8f0` / `#cbd5e1` for categories/metadata, rose `#fda4af` for decoy words; never use dim `#64748b` for readable game words).
  - **Do NOT override Free4Talk participant profile iframe fonts** (`fontFamily`, `fontSize`, `fontWeight`, `fontStyle`, `lineHeight`, `letterSpacing`). Only pass color/ellipsis layout styles and let Free4Talk render each user's native font automatically.
- **Host always visible in Players list:** Both `engine.js` and `renderNavbarPlayers()` must guarantee the room Host (`OWNER`) is always present in the Players list (sorted first, with `HOST` badge), even if Free4Talk sends a partial `PARTICIPANT_LIST` that omits self.
- **No "Room Chat" inside the Free4Talk app.** Free4Talk already provides a built-in default room chat sidebar — do **not** duplicate it inside the game iframe.
  - Exception: **Encrypted Girgit Faction Chat** (Modern Girgit aware impostors only) is allowed **strictly when there are 2 or more Girgits** (never for a sole Girgit). Render it as a **floating bottom-right chat icon** with an unread count badge that toggles a compact floating chat drawer (never as a right sidebar or inline stage card).
- **No right-side Players sidebar (BOTH editions).** Neither Classic Chameleon nor Modern Girgit may reserve a persistent Players column on the right. Give the game stage the full width, and place a compact **clickable player-count pill** in the top navbar showing **only the number of joined users** (users icon + count). Clicking it opens a dark-glass popover listing joined player names (with avatar, host crown, online dot, Ally/Out/submitted indicators, and score); clicking outside, pressing `Escape`, or clicking the pill again closes it.
- **Brand icon is the Classic + Modern Girgit fusion mark** (split Emerald Classic Chameleon on the left, Indigo armored Modern Girgit with rose cyber-lens on the right), mirrored identically in `free4talk/assets/favicon.svg`, `icons.js` (`faviconMark`), and rendered via headless Chrome to exact 48×48 RGBA PNG `free4talk/icon.png`.
- **Branch-first workflow:** All iterative updates inside `trinetra-world/chameleons-free4talk` must be committed and pushed to a **separate feature branch** (never directly to `main`). Only merge into `main` after explicit user approval.
- **Single solid color rule (NO multi-color gradient text or blended buttons):** Never style text (`background-clip: text`), titles (like top-left `CHAMELEONS` / `MODERN GIRGIT`), buttons, tags, badges, or progress bars with multi-color combinations. Use **one simple, crisp, high-contrast solid color** everywhere (e.g. `#f8fafc` for brand/headings, `#22c55e` for Classic accent, `#6366f1` for Girgit accent & `Decoy` badge — never yellow, `#fb7185` / `#f43f5e` for Chameleon/danger).
- **No emojis anywhere in the UI or code.** Never use Unicode emoji characters (e.g. lizard, fire, eye, trophy, lock, speaker, clock, ghost, checkmark, warning, etc.) in HTML, CSS `content:`, JS strings, labels, chat placeholders, or buttons.
- **Always use bespoke, high-gradient SVGs** from `assets/icons.js`. Every SVG must:
  - Use crisp `<linearGradient>` or `<radialGradient>` fills/strokes matching the active edition palette.
  - Generate **unique gradient IDs** per render so multiple instances on the same page never clash.
  - Scale cleanly (`viewBox` defined, explicit width/height classes).
  - Have `aria-hidden="true"` when decorative.
- **Faithful parity with the main website:**
  - **Classic Chameleon** (`data-mode="classic"`): deep slate glassmorphism arena (`#060b12` → `#0d1522`), emerald/teal + royal-blue ambient glows, holographic status pills with pulsing indicator dots (`CATEGORY`, `TARGET` / `CHAMELEON`, `ROUND`), framed 3×3 word grid with shimmer hover & glowing emerald `TARGET` badge, podium leaderboard with Gold / Silver / Bronze rank medallions.
  - **Modern Girgit** (`data-mode="girgit"`): **Graphite + Cool Indigo** palette (`#090B12` base, `#121624` surface, `#6366F1` primary accent, `#FB7185` impostor/Girgit alert), sleek encrypted Girgit Faction Chat panel.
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
