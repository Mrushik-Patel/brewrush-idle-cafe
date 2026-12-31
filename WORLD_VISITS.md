# World visits (V9.0) — real player snapshots

## Run locally (same existing save address)
Use Node.js 22.13+ (Node.js 24 recommended), from the repo root:
```powershell
node server/dev.mjs
```
Open the same URL/profile used previously: for example http://localhost:8303 on the PC, and **the same previous LAN URL** on the phone. Stop the old Python server first if port 8303 is occupied. Port, hostname, browser profile and device determine the existing local save; changing them opens a different storage namespace. The same Wi-Fi PC/phone can now share cities through the same local server. Do not forward the development server's port onto the public internet. If you still use Python's static server, solo plays normally and World reports unavailable.

1. Profile A → My City → World → Share my city (explicit disclosure and action).
2. Profile B, another browser/device sharing the same server → My City → World → Visit city. An empty directory is honest; there are no seeded users.
3. Pan/zoom and select the other city's actual café, factory or property ownership models and read their details. No buying, order tapping, editing or collecting in a visit.
4. Return home: your original city and ongoing order simulation remain yours.
5. Update snapshot manually after changes, or Remove sharing. A generated 32-character public code can be sent independently; it is not the private authorization key.

The developer server persists anonymous published snapshots in `.world-local/world.sqlite` (ignored and never served). It uses Node's bundled SQLite and needs no npm dependencies. Tests use disposable databases and browser saves; no owner save is read or uploaded.

## Data and security
The client creates a 256-bit random ownership capability only when the player chooses to share. The server stores only its SHA-256 digest and an independent random public city ID. Only a bearer of the original private key can update/remove that snapshot. No email, real name, chat, user-written text, precise location, cash, gems, purchases, personal profile, analytics or raw save are published. Published layouts are bounded, versioned visual representations of client saves, not server-verified economic achievements. There is no trading, leaderboard or reward tied to them. Private keys remain in the original device/browser; clearing storage loses management access. Unrefreshed snapshots expire at 90 days and are pruned; deleting a snapshot is immediate. A cached picture already seen by another person cannot be recalled.

The API uses bounded JSON, strict allowed IDs and levels, bound SQL, paginated directory, atomic token-scoped update, rate limiting, exact allowed origins, HTTPS in production, and explicit opt-in. No device key is sent while merely viewing a public list or city. Local test HTTP is not intended for public hosting.

## Real internet deployment (not performed)
The Worker entry is `server/worker.mjs` with D1 schema in `server/migrations/0001_world.sql` and example configuration `server/wrangler.toml.example`. These use the same SQL and API test suite as the Node development service. The owner must approve a **separate** BrewRush Cloudflare project on the Free plan before creating a D1 database, selecting an unused numeric rate-limit namespace, setting exact game origins (including a later packaged Android app origin), and deploying. Configure the HTTPS endpoint in `world-config.js` only after verified health, two remote-device tests, unpublish, rate limiter and privacy-policy review; no paid plan or live deployment is authorized by this source change. Verify actual account quotas and plan terms at deployment. Cloudflare docs: https://developers.cloudflare.com/d1/worker-api/ and https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/.

For production: review child-directed audience requirements, abuse controls and owner deletion/recovery design before broad access. Future authenticated sign-in, server-authoritative progression and consent-based friends/likes are separate changes. Global multiplayer is not live merely because the code is present.

## Verification
`node --test tests/*.test.mjs`
For the two-context landscape end-to-end check: start the dev server with a disposable database on a unique port, then run `python tests/browser_world_visits.py` with `BREWRUSH_QA_ORIGIN`, `BREWRUSH_QA_OUTPUT`, `CHROMIUM_EXECUTABLE` configured. Browser capture software rendering validates visible interactions, not Android device FPS.

V9.2 snapshots may additionally include a bounded completed café `expansion` stage of 1 or 2 (omitted for original plots). Older snapshots without that property remain compatible with the revised reader. Private construction timers, stock, contract history and cash are not shared. All clients and the server should be updated together before public hosting.

V10 café-first opt-in shares schema 2: `{version:2,cafe:{tier,stations,staff,upgrades}}`. Legacy v1 snapshots are still accepted by the revised API and reader, but the updated game renders only one café, never the other players' factories/property lots. Existing anonymous ownership capabilities continue to work; updating a previously shared layout publishes the new café-only representation. No automatic share, deployment or disclosure of local cash.

## V10.1
Friends are locally saved real café codes, not mutual friend requests. Share publishes the currently managed café only, explicitly. Server demo endpoints /api/world/demos and /api/world/demos/:id are separate from real player discovery and return labelled curated snapshots (not fake player rows). Game startup and active sessions check GET /api/world/health; the game is paused behind a reconnect screen if that endpoint cannot be reached. Local Node/LAN server required for testing; global HTTPS hosting is still pending.
