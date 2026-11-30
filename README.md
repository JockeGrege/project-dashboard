# Hypomone

**Improve, never stop.**

A private, single-user board for capturing improvement ideas across many projects —
open the app, find the project, type a sentence, done. Concept in
[project-improvements-spec.md](project-improvements-spec.md); visual direction in
[DESIGN.md](DESIGN.md); module design in [ARCHITECTURE.md](ARCHITECTURE.md).

The name is Greek — *hypomonē*, endurance under pressure. The mark is an anvil
under a raised hammer, sparks between them: something shaped and strengthened by
repeated blows. Palette is warm charcoal `#151617`, antique gold `#C59A55`, warm
ivory `#F2EEE6`; the wordmark is Cinzel, the UI keeps IBM Plex Sans / Mono. Logo
source is [`public/symbol.svg`](public/symbol.svg) and
[`src/ui/AnvilMark.tsx`](src/ui/AnvilMark.tsx) (the favicon falls back to the
anvil alone, which stays legible at tab size); `node scripts/gen-icons.mjs`
rebuilds the PNG app icons.

Vite + React + TypeScript + CSS Modules, Firebase (Auth + Firestore), deployed to
GitHub Pages.

## Quick start

```bash
cp .env.example .env
npm install
npm run dev
```

That runs against a **seeded in-memory store** — no Firebase, no accounts. Set
`VITE_FIREBASE_TARGET` in `.env` to change backend:

| value | backend |
|---|---|
| `memory` (default) | seeded in-memory store |
| `emulator` | local Firebase Emulator Suite (`npm run emulators`) |
| `live` | production Firestore + Auth |

## Scripts

| command | what |
|---|---|
| `npm run dev` / `build` / `preview` | Vite |
| `npm test` | unit + component tests (Vitest) |
| `npm run e2e` | Playwright smoke (capture path, ⌘K) |
| `npm run test:emulator` | `FirestoreStore` + rules integration tests against the Emulator Suite |
| `npm run gen:rules` | write `firestore.rules` from the template + `VITE_ALLOWED_UID` |
| `./scripts/setup-image-upload.sh` | wizard: imgbb key + Cloudflare Worker for pasted images |
| `npm run deploy:rules` | generate, then `firebase deploy --only firestore:rules` |
| `npm run lint` / `typecheck` | ESLint / `tsc` |

## Project details

Each project expands to a **More details** panel: the full description, a
free-form list of labelled links (Firebase console, deploy board, a runbook), and
**maintenance notes** written in Markdown and rendered in place. The notes field
takes up to 400,000 characters — enough for a full per-project runbook — and the
inline editor shows a live character count that turns red and blocks Save if you
go over. Edit all of it (name, category, repo / website URL, host machine, links,
notes) from the meta editor on the project screen.

## Project lifecycle

Projects can be paused, put away or deleted, on the web and Android alike:

- **Deactivate** — dimmed and sorted last on the board; its issues stay in the feed.
- **Archive** — off the board and the feed, kept under the board's *archived* tab and in search.
- **Delete** — asks first, then offers Undo; it waits in Settings until you **Purge**.

Find the actions in a project's ⋯ menu, by right-clicking a card (web) or
long-pressing a tile (Android), or tick several with **select** on the board.

## Image attachments

Paste a screenshot straight into either issue composer (Cmd/Ctrl+V) — or drag an
image onto the field, or pick one with the ＋ control. It previews, uploads, and
files with the issue as a thumbnail you can click to enlarge. Only
the image URL is stored; the bytes go to imgbb via a Cloudflare Worker
([`worker/`](worker/)) that keeps the imgbb API key server-side. Set it up once:

```bash
./scripts/setup-image-upload.sh
```

Without `VITE_IMAGE_UPLOAD_URL` set (the default), paste still previews locally but
nothing is uploaded. **imgbb links are effectively public — don't paste secrets.**

## Going live

```bash
./scripts/go-live.sh
```

An interactive wizard: confirms the owner account UID, sets the GitHub Actions
secrets, deploys the Firestore rules, walks through the Firebase authorized-domain
and GitHub Pages settings, and pushes `main` to deploy. Idempotent — safe to re-run.

The account UID is kept out of this repo: `firestore.rules.template` carries a
placeholder, and the real `firestore.rules` is generated locally and git-ignored.
