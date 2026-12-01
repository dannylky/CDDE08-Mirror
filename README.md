# CDDE08 Mirror — Standalone Docker App

Mirror v1 of the Muse space「東北三省雪鄉冰雪之旅 CDDE08」
(Miramar Travel tour CDDE08, departs 2026-12-25, returns 2027-01-01).
Live mirror URL (after deploy): **https://cdde08.dannylky.cloud/**

Rebuilt from the Miramar source documents only — the Muse space's own
source was NOT read or copied. Content: itinerary leaflet CDDE08_DEC.pdf
(2026-11-03 version), TandC.pdf, plus Harbin Ice and Snow World 2026–27
press reporting (China Daily / Xinhua, Nov 2026) for the background card.

## What is in this folder

| File | What it is |
|---|---|
| `server.js` | Node server (zero deps except `pg`): serves the frontend, the two PDFs under `/docs/`, and the packing API |
| `public/` | Single-page frontend: `index.html`, `style.css`, `app.js`, `features.js`, `tips.js`, `data.js` (all tour content) |
| `docs/Insurance_detail.pdf` | Chubb travel insurance policy wording (40 pp, bilingual) — download only |
| `docs/` | Only `Insurance_detail.pdf` (Chubb wording). The tour receipt is NOT in this repo or the mirror, per Danny's decision (c) on 2026-12-01 — it stays in the Muse space only. |
| `package.json` | `pg` dependency only; `npm start` runs `node server.js` |
| `Dockerfile` | Local/manual image builds (the Hostinger deploy does not use it) |
| `docker-compose.yml` | Local run (builds the image; env-var password) |
| `docker-compose.deploy.yml` | **Production deploy compose — contains the generated Postgres password. NEVER push this file to any repo.** Submit its contents to the Hostinger Docker API as inline content for project `cdde08` on VPS 2223976 |
| `.gitignore` | Excludes `node_modules/`, `data/` and `docker-compose.deploy.yml` |

## Architecture

- `app` service: `node:20-alpine`, clones the app repo on start (same pattern
  as the support-portal mirror), `npm install --omit=dev`, runs `server.js`
  on port 3000. No ports published; Traefik routes by Host header.
- `db` service: `postgres:17-alpine`, its own named volume `cdde08_pgdata`,
  own database/user `cdde08`. This is a SEPARATE Postgres from the existing
  `postgres` project on the VPS (that one belongs to Hermes) — nothing is
  shared with it.
- Traefik labels on `app` (same pattern as support-portal):
  `Host(cdde08.dannylky.cloud)`, entrypoint `websecure`,
  `tls.certresolver=letsencrypt`, loadbalancer port 3000.
- Packing API (mirrors the space's getPackingState / setPackingItem):
  `GET /api/packing` → `{ items, checkedCount, totalCount }`;
  `POST /api/packing/:key { checked: bool }` → full state.
  The server creates the `packing` table on first start and seeds the 29
  items unchecked; existing checked state is never overwritten.
  If `DATABASE_URL` is set but Postgres is unreachable, the server retries
  for ~60 s then exits so Docker restarts it — it never silently falls back
  to file storage in production. Without `DATABASE_URL` (local dev only)
  it uses `./data/packing.json`.
- All other interactive features are client-side (localStorage keys prefixed
  `cdde08-mirror-`, so they never clash with the Muse space's keys).

## Deploy steps (for Danny / parent agent — NOT done yet)

1. **Create the GitHub repo `dannylky/CDDE08-Mirror`** and push this folder's
   contents EXCEPT `docker-compose.deploy.yml` (it is gitignored).
   ⚠️ Repo visibility decision needed (see below).
2. **Add DNS**: `cdde08` A record → `187.127.204.52` (TTL 300) in the
   `dannylky.cloud` zone (Hostinger DNS API: PUT `/api/dns/v1/zones/dannylky.cloud`,
   `overwrite: false`).
3. **Deploy**: POST `/api/vps/v1/virtual-machines/2223976/docker` with
   `project_name: "cdde08"` and `content:` = the full text of
   `docker-compose.deploy.yml` (1,538 chars, under the 8,192 limit).
4. **Verify**: project `cdde08` running (2 containers), then open
   https://cdde08.dannylky.cloud/ — expect a valid Let's Encrypt cert and
   the CDDE08 portal homepage, packing 0/29.

### Repo visibility — DECIDED (Danny, 2026-12-01): option (c)

The deploy compose clones the repo with no credentials, so it is a
**public** repo (same as the public Support-Portal repo). The tour receipt
PDF is NOT in the repo or the mirror — it stays in the Muse space only.
The server only serves `docs/Insurance_detail.pdf`; all receipt links were
removed from the frontend on 2026-12-01. `docs/receipt.pdf` is also in
`.gitignore` so it can never be committed by accident.

## Updates

The mirror is **frozen at v1** and does NOT auto-follow the Muse space's
daily 12:42 improvements. To update: edit the files, push to the repo, then
redeploy/update the `cdde08` Docker project (re-clones the repo).
Packing state lives in the `cdde08_pgdata` Postgres volume and is NOT reset
by a redeploy — verify this on the first redeploy, and keep a backup of the
volume before any destructive action.

## Local run (for testing)

```sh
cd cdde08-app
npm install
# with Postgres (needs a local server):
POSTGRES_PASSWORD=<local-pw> docker compose up --build
# or without a DB (JSON-file fallback, dev only):
PORT=3000 node server.js
# then open http://127.0.0.1:3000/
```

## Known facts / discrepancies found while rebuilding

Read these before treating the mirror as identical to the Muse space:

1. **Service fee is HK$1,360, not HK$1,260.** The current leaflet
   (2026-11-03 version, supersedes the 2026-10-30 version) states
   「導遊、司機及領隊服務費全程每位元合共港幣$1360」. The Muse space
   says HK$1,260 (from the older leaflet). The mirror uses **$1,360** and
   notes the change on the costs page.
2. **No 23KG baggage figure in the current leaflet.** It states only
   「每人寄艙行李 1 件及手提行李 1 件，重量及體積以交通供應商之規定作準」.
   The mirror does NOT print 23KG. (CZ = 中國南方航空, 瀋陽或哈爾濱往返;
   no flight numbers/times in the leaflet.)
3. **No total tour price in the leaflet** — the mirror states this plainly
   and never invents one. Group discount (6+ −$60, 10+ −$100) and senior
   ticket discounts (60+ −$120, 65+ −$440) are printed on the leaflet cover
   and are shown as such; note 23 of the leaflet also says group attraction
   tickets have no discounts — both statements are shown, with a note to
   check with the branch.
4. **Harbin Ice Festival edition is unconfirmed.** The 28th Ice and Snow
   World, ~1.25M m², Songhua River ice, mid-Dec 2026 opening (exact date
   not announced as of 1 Dec 2026) are confirmed. The Jan 2027 festival is
   called the 43rd by arithmetic/guides, but Nov 2026 municipal material
   still calls it the 42nd — the mirror does NOT assert "43rd" and says the
   opening ceremony is traditionally 5 January, date to be confirmed.
5. **Tourist_Info page / 東北・長白山 notice PDF could not be retrieved**
   with text tools. No content from them is included; nothing was invented
   to fill the gap. The leaflet's own notices (SMS 4 days before departure,
   leader contact after 14:00 the day before, 12306 ticket notice, 回鄉證
   copy requirement) ARE included.
6. **Packing state on the public mirror is shared by all visitors.**
   The Muse space's packing state is Danny's own; on the mirror there are
   no user accounts, so anyone opening the mirror toggles the same shared
   29-item list. This matches the rebuild brief (server-synced, not
   localStorage) but is a behaviour change to be aware of.
7. **D5–D7 dinners disagree inside the leaflet itself.** The p. 2 meal
   table says D5 郭姥爺・東北燒烤 / D6 慶赫隆帝王蟹 / D7 東北鐵鍋燉,
   while the day-by-day narrative says D5 鐵鍋燉 / D6 郭姥爺 / D7 帝王蟹
   (same three dishes, rotated). The mirror follows the narrative and flags
   the conflict on the itinerary and costs pages. Route B's table likewise
   has no 地區 stated for Day 7 (its hotel column is shared with Day 6's
   Harbin 5-star group) — the mirror states that instead of assuming
   Shenyang. Reference copies of the extracted leaflet are kept at
   `~/workspace/cdde08-itinerary/` (PDF + extracted text).

## QA performed locally (2026-12-01)

- Real PostgreSQL 16 installed on the QA VM; app started with
  `DATABASE_URL` → table created, 29 items seeded, `GET /api/packing`
  29 items 0/29; `POST` toggle → 1/29, persisted across `GET` and across
  page reload in the browser; unknown key → 400; toggled back to 0/29.
  DB check: 29 rows, 0 checked at end of QA.
- JSON-file fallback (no `DATABASE_URL`) also verified: toggle persisted.
- Playwright (VM-local Chromium): page loads, title/H1 correct, header
  countdown "距離出發尚有 24 日" (correct for 1 Dec), all 8 tabs render
  with content, packing 29 checkboxes, itinerary search "霧凇" → 2 days,
  layering advisor and ID-expiry checker produce results, both PDFs
  return 200 with correct sizes (608,304 and 919,408 bytes).
- After fixing the favicon, a re-run showed **zero console/page errors**.
- Screenshots of the overview and itinerary tabs checked visually: layout
  clean, no overflow, Traditional Chinese throughout.
- NOT verified (needs the real VPS): the Hostinger deploy itself, DNS
  propagation, Traefik routing, Let's Encrypt issuance for
  `cdde08.dannylky.cloud`, and that a redeploy preserves the Postgres
  volume. The repo does not exist yet, so the clone-on-start step could
  not be exercised end-to-end.
