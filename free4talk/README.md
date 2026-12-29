# Chameleons — Free4Talk External App

This directory is a **self-contained, Free4Talk-compliant** edition of **Chameleons & Modern Girgit** ready for Free4Talk Developer Mode and GitHub Pages publishing.

## Included Editions
- **Classic Chameleon** — 3×3 word grid (9 words), 1 blind Chameleon, optional asymmetric Clue Peek, turn-based or simultaneous clues, discussion + early vote call, Chameleon last-chance word guess, exact scoring (+100 Chameleon escape/guess, +50 Agents who voted right).
- **Modern Girgit** — 12-word board, semantic **decoy word** engine (`easy` / `medium` / `hard` closeness + Levenshtein fallback), multi-Girgit support, `aware` vs `blind` mode, encrypted **Girgit Chat** (relayed only between aware Girgits), clue emoji reactions (`sus`, `vague`, `agree`), **instant win** on exact secret word clue, `revote` (15s sudden death) vs `no_elimination` tiebreaker, multi-round elimination with ghost spectators, optional last-chance word guess.

## Free4Talk Compliance & Best Practices
- ✅ Zero external dependencies, zero CDNs, zero trackers, zero cookies, zero login/register/OAuth, zero ads/donations.
- ✅ Required `index.html` and exact **48 × 48 PNG** `icon.png`.
- ✅ Strict `window.postMessage` validation (`event.source === window.parent && event.origin === PARENT_ORIGIN`).
- ✅ Single `READY` handshake; waits for `ME` → `PARTICIPANT_LIST` → `DISPLAY_MODE` → `READY`.
- ✅ Uses verified `message.from` for sender identity and authority (never trusts sender IDs inside payload).
- ✅ Never sends `MESSAGE` payloads to self; keeps payloads compact (< 16 KB).
- ✅ Renders every participant name and avatar using Free4Talk's `external-app-client.html` iframe with `sandbox="allow-scripts allow-same-origin"`.
- ✅ Automatically mutes and suspends all Web Audio API output when `DISPLAY_MODE === 'MINIMIZED'`.
- ✅ XSS-safe DOM rendering (no raw `innerHTML` interpolation of user clues/chat).
- ✅ Graceful `OWNER` disconnect banner; mid-round joiners don't receive active secret words until the next round.
- ✅ Standalone Solo Preview mode (with bots) activates only outside an iframe.

## Quick Local Preview
Serve the `free4talk/` directory over HTTP and open it in a browser:

```bash
cd free4talk
python3 -m http.server 8080
# Open http://localhost:8080/?preview=1
```

## Test in Free4Talk Developer Mode
1. Push the contents of `free4talk/` to a **public GitHub repository** with **GitHub Pages** enabled (or test via Free4Talk's local dev server at `http://localhost:3456/apps/chameleons/`).
2. Open any Free4Talk room with Developer Mode enabled:
   ```text
   https://www.free4talk.com/room/abcde?app-store-dev=true
   ```
3. Inside the room, open **App Store → Add New App** and point it at your app URL.
4. Test with **3+ browser tabs/users** in the room:
   - Classic Chameleon round (reveal → clue → peek → discuss → vote → chameleon guess → reveal → game over)
   - Modern Girgit round (decoy word → clue turns → reactions → Girgit chat → revote/elimination → game over)
   - Minimize the app window and confirm audio is completely muted
   - Close & reopen the app as `OWNER` and confirm graceful pause/resume

## Publish to GitHub Pages (Dedicated Public Repo)
```bash
# Example: publish just the free4talk/ folder to a public repo named chameleons-free4talk
cp -R free4talk /tmp/chameleons-free4talk
cd /tmp/chameleons-free4talk
git init && git branch -M main
git add . && git commit -m "Initial Free4Talk External App: Chameleons"

# Authenticate with GitHub CLI if not already logged in:
# gh auth login
gh repo create chameleons-free4talk --public --source=. --push

# Enable GitHub Pages from main branch root
gh api -X POST "repos/$(gh api user -q .login)/chameleons-free4talk/pages" \
  -f source='{"branch":"main","path":"/"}'
```

Your live URL will be:
```text
https://<your-github-username>.github.io/chameleons-free4talk/
```
(Or place the folder inside a subdirectory `chameleons/` if you host multiple Free4Talk apps in one repo.)

## Submit to the Free4Talk App Store
Send an email to **`free4talk.help@gmail.com`**:

- **Subject:** `Request to Publish an External App on Free4Talk`
- **Body:**
```text
App Name: Chameleons
App Description: Classic Chameleon & Modern Girgit social deduction word game! Spot the impostor, react to clues, and bluff with friends in voice rooms.

GitHub Username: <your-github-username>
GitHub Repository: chameleons-free4talk
App Path: .

Contact Email: <your-email>
```
*(If you place it inside a subfolder such as `chameleons/`, set `App Path: chameleons` instead of `.`.)*

> Keep your repository **public**, GitHub Pages **enabled**, and do not remove/rename `index.html`, `icon.png`, or the app directory without notifying Free4Talk.
