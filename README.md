# InfoPad

A wall-mounted tablet dashboard for home. **Hjem** tab: departures towards Oslo (Entur), weather
(MET Norway) and the household's shared iCloud calendar (tap for the week). **Energi** tab: electricity spot price (NO1) vs. Norgespris, with today's and tomorrow's
price curve. **Kontroller** tab: everything you control on one page: Spotify (simple player that
expands to playlists, search and devices) plus lighting and heating (**mocked** until Home Assistant),
and a one-line mini player on Hjem.
Norwegian UI, Scandinavian warm style (light by day, dark 18–08, toggle in the header), landscape first. Runs on free tiers only (Vercel Hobby, GitHub Free).

Planning and decisions: Trello board "InfoPad" (cards marked `*C*` are written by Claude).

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack), TypeScript, Tailwind CSS 4, shadcn/ui
- pnpm, ESLint + Prettier, Vitest, GitHub Actions
- Hosting: Vercel (main → production, PRs → preview)

## Getting started

```bash
pnpm install
cp .env.example .env.local   # fill in the values, see comments in the file
pnpm dev                     # http://localhost:3000
```

Then open `http://127.0.0.1:3000` (not `localhost`: Spotify and Google redirect URIs use
127.0.0.1), sign in with an allowlisted Google account, and approve the device on **Enheter**.

## Commands

| Command          | What it does             |
| ---------------- | ------------------------ |
| `pnpm dev`       | Development server       |
| `pnpm build`     | Production build         |
| `pnpm test`      | Unit tests (Vitest)      |
| `pnpm lint`      | ESLint                   |
| `pnpm typecheck` | Route types + TypeScript |
| `pnpm format`    | Prettier (write)         |

CI runs lint, format check, typecheck and tests on every push and PR.

## Environment variables

Set them in `.env.local` locally and in Vercel (Settings → Environment Variables, Production + Preview).

| Variable                                      | Example                       | Notes                                                                   |
| --------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------- |
| `HOME_LAT`                                    | `59.8xxx`                     | Home latitude, max 4 decimals                                           |
| `HOME_LON`                                    | `10.8xxx`                     | Home longitude                                                          |
| `MET_USER_AGENT`                              | `infopad/1.0 you@example.com` | Required by MET's terms of service                                      |
| `ENTUR_CLIENT_NAME`                           | `privat-infopad`              | Optional, `<company>-<application>`                                     |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | from the Spotify app          | Secret: mark Sensitive in Vercel                                        |
| `DATABASE_URL` / `DATABASE_URL_UNPOOLED`      | from Vercel → Storage → Neon  | Pooled for the app, unpooled for migrations                             |
| `TOKEN_ENCRYPTION_KEY`                        | `openssl rand -base64 32`     | Encrypts Spotify tokens at rest. Changing it means reconnecting Spotify |

## How it works

- **Access** (`src/proxy.ts`): every request needs an **approved device** (its own random key in an
  httpOnly cookie, approved by a signed-in user on **Enheter**; only a SHA-256 hash is stored, and it
  can be revoked) or a **signed-in user** (Google via Better Auth, email in `ALLOWED_EMAILS`).
  Otherwise pages redirect to `/logg-inn` and API routes return 401. Fails closed if the check errors.
  Connecting/disconnecting Spotify and approving/revoking devices need a signed-in **admin**.
- **Rendering**: the page shell is static. Each widget is an async Server Component that calls
  `connection()` inside its own `<Suspense>`, so it renders per request and reads from the
  Next.js fetch cache, which persists across serverless instances on Vercel.
- **Refresh rates** (`src/config/infopad.ts`): departures 30 s, weather forecast 20 min, rain alert
  (nowcast) 5 min. The browser calls `router.refresh()` every 30 s (paused 00–05 and when the tab
  is hidden); only stale sources are fetched again.
- **"Oppdater" buttons** (`src/app/actions.ts`): Server Actions. Departures always refetch from Entur.
  Weather only refetches when MET's `Expires` has passed (MET terms), otherwise the cached copy is
  already MET's latest data.

## Robustness (runs unattended)

- **Stale data**: a widget is dimmed and its footer says "kan være utdatert" when its data is older
  than `STALE_AFTER_SECONDS` (departures 3 min, weather 60 min). During the night pause it says
  "nattpause til 05:00" instead.
- **Offline**: Next's experimental `useOffline` detects the browser's offline event and failed
  refreshes. A banner "Ingen nettilgang" shows while the last data stays on screen; when the
  connection is back the page refreshes immediately.
- **New deploy**: the commit SHA is inlined at build time (`INFOPAD_BUILD_ID` in `next.config.ts`).
  Every 5 minutes the browser compares it with `/api/version` and reloads when it differs.
- **Nightly reload** at 04:00 (Oslo) to clear memory leaks. Both reloads only happen after the
  server answered, so the tablet never ends up on the browser's offline error page.
- **Back to Hjem**: other tabs return to Hjem after 5 minutes without a touch (`KIOSK.returnHomeAfterSeconds`).
- **Error boundary per widget** (`catchError`): an unexpected render error shows a small error card
  that retries every minute; the rest of the dashboard keeps working.
- **Wake Lock API** keeps the screen on where supported (needs HTTPS, so not on plain `http://` LAN).

## Wall tablet setup (Samsung Galaxy Tab A7 Lite)

Uses **Fully Kiosk Browser** (free version, from Google Play) as a full-screen browser. The tablet
stays an ordinary tablet: Home / swipe up leaves InfoPad, the Fully Kiosk icon brings it back.

1. Android: Settings → Display → Screen timeout as you like for other apps (InfoPad keeps the
   screen on itself while it is in front). Turn off battery optimisation for Fully Kiosk
   (Settings → Apps → Fully Kiosk → Battery → Unrestricted). Keep the tablet on the charger;
   consider Settings → Battery → "Protect battery" (charge limit 85 %) for 24/7 use.
2. Fully Kiosk → Settings → Web Content: **Start URL** = `https://<app>.vercel.app/`. On the tablet,
   sign in with Google once, open **Enheter** (shield icon), name the device (e.g. "Nettbrett gang")
   and tap **Godkjenn denne enheten**. Then **Logg ut**: the tablet keeps working with its device key
   (one year, or until you revoke it on Enheter from any signed-in device).
3. Web Browsing: enable "Keep screen on"; Web Auto Reload: off (InfoPad reloads itself).
   Device Management: "Launch on boot" so InfoPad comes back after a reboot or power cut.
4. Locking the tablet to InfoPad (optional, only if people end up in other apps by accident):
   - free: Android **app pinning** (Settings → Security → Pin windows; unpin with Back + Recents,
     or swipe up and hold with gesture navigation),
   - or Fully Kiosk's **Kiosk Mode** with an exit PIN — a PLUS feature (one-time licence, needs the
     owner's approval). PLUS also adds scheduled screen off and "return to start page when idle".
5. Screen at night: stays on in dark mode while InfoPad is in front.

**Phones / other devices**: sign in with Google, approve the device on Enheter, then "Add to Home Screen" (Chrome: menu →
Install app; iPhone Safari: Share → Add to Home Screen). It opens without browser chrome.

App icons: `node scripts/generate-app-icons.mjs` regenerates `public/icons/` from one SVG.

## Electricity (Energi tab)

- Spot prices per hour from hvakosterstrommen.no (free, no key), averaged to hours when the source
  has 15-minute prices, shown **incl. 25 % VAT, without grid tariff**. Cached 1 h; tomorrow's prices
  (published ~13:00) are checked every 15 min until they appear.
- **Norgespris** is in `ELECTRICITY.norgespris` in `src/config/infopad.ts` (date-based, incl. VAT).
  2026: 0.50 kr/kWh. **Add the 2027 price when it is final.**
- "Billigste 3 timer": cheapest consecutive window from the current hour onwards (today + tomorrow),
  e.g. for deciding when to charge the car at a spot-priced public charger.

## Calendar (Hjem)

- Only the household's **shared iCloud calendar**, via its read-only "Public Calendar" link in
  `CALENDAR_ICS_URL` (only the calendar's owner can create it: Calendar app → Calendars → (i) → Public
  Calendar → Share Link). Fetched on the server every 15 min, never sent to the browser or logged.
  If the link leaks: turn Public Calendar off and on for a new link, then update the env var.
- Parsed with `ical.js`: recurring events (RRULE/EXDATE/moved occurrences), all-day and multi-day
  events, events across midnight, Europe/Oslo incl. DST (`src/lib/calendar/`, tested).
- **Compact** (under departures): today's remaining events, else the next one, else "Ingen avtaler
  denne uken". **Tap → week view** (7 days); departures and weather shrink to one-line tiles. Closes
  with "Lukk", a tile, Escape, or after 2 minutes without touch (`CALENDAR.autoCloseSeconds`).

## Sign-in and devices

- **Google sign-in** via [Better Auth](https://www.better-auth.com) (`src/lib/access/auth.ts`), sessions
  in Neon. Only emails in `ALLOWED_EMAILS` or `ADMIN_EMAILS` get an account or a session (checked in
  Better Auth hooks and again on every request). Google's OAuth tokens are encrypted at rest. No passwords.
- **Roles:** _admin_ (`ADMIN_EMAILS`) approves/revokes devices and connects/disconnects Spotify.
  _Allowed users_ use InfoPad while signed in. _Approved devices_ view and control without a sign-in.
  Anyone else only ever sees the sign-in page. Adding a person = add their email to the env var (and as a
  test user in Google), then redeploy.
- **Setup (Google Cloud Console, free):** OAuth consent screen _External_, publishing status **Testing**
  with your Google accounts as **test users** (Google then refuses everyone else too). OAuth client
  _Web application_ with redirect URIs `https://<your-vercel-domain>/api/auth/callback/google` and
  `http://127.0.0.1:3000/api/auth/callback/google`. Set the env vars above.
- **Devices** (`src/lib/access/devices.ts`): a signed-in user approves "this device" on **Enheter**.
  The device gets a random 32-byte key (cookie, one year); the database only stores its hash.
  Revoking takes effect within a minute. Last seen is recorded at most once an hour.
- **Secret scanning:** CI job `secrets` runs gitleaks over the full git history on every push/PR.
- **Headers:** Content-Security-Policy (no nonces, see `next.config.ts`), Permissions-Policy,
  no-referrer, nosniff, frame denial.

## Kontroller tab (Spotify + mocked lights/heating)

- Normal view: Musikk, Lys and Varme side by side. Tapping the player expands it (playlists, search,
  devices); Lys and Varme shrink to one-line tiles. "Lukk", tapping a tile or Escape goes back.
  `/kontroller?vis=musikk` opens the player directly (used by the mini player and after connecting).
- **Lys and Varme are mock data** (`src/lib/controls/mock.ts`), marked with a dashed outline and a
  "Mockdata" banner. Changes only live in the browser. Home Assistant replaces them (Milestone 6).
- One household Spotify Premium account. Approved devices can play/control music; connecting or
  disconnecting the account needs a signed-in user.
- **Setup:** create an app at developer.spotify.com (Web API, Development mode) with the redirect URIs
  `https://<your-vercel-domain>/api/spotify/callback` and `http://127.0.0.1:3000/api/spotify/callback`
  (Spotify rejects `localhost`, so open the dev server at `http://127.0.0.1:3000` and sign in there).
  Create a Neon database via Vercel → Storage, set the env vars above, then run the migration:
  `pnpm db:migrate`. Open Kontroller → "Koble til Spotify".
- **Flow:** `/api/spotify/login` → Spotify consent (Authorization Code flow, `state` cookie against
  CSRF) → `/api/spotify/callback` stores the tokens **encrypted** (AES-256-GCM) in the `spotify_auth`
  table. Access tokens are refreshed on the server; tokens never reach the browser or the logs.
- **Polling:** `/api/spotify/state` every 5 s while Kontroller is open; the mini player every 30 s on Hjem
  (landscape only), paused during the night pause. Controls are Server Actions (`src/app/spotify-actions.ts`).
- **Spotify limits for this app (Development mode):** `/artists/{id}/top-tracks` is forbidden, so an
  artist's songs come from `artist:"Name"` searches; artist albums allow at most `limit=10`; search
  can't use `market=from_token` without the `user-read-private` scope.
- **Schema changes:** edit `src/db/schema.ts`, then `pnpm db:generate` and `pnpm db:migrate`.

## Project layout

```
src/
  app/(tabs)/        tab layout (clock, tab bar, auto refresh) and the Hjem page
  app/actions.ts     Server Actions for the refresh buttons
  components/        widgets (departures, weather) and UI pieces
  config/infopad.ts  stops, places, refresh rates, tabs
  lib/entur/         Entur client + departure filtering (tested)
  lib/met/           MET client + forecast/nowcast/sunrise logic (tested)
  lib/power/         electricity prices client + hourly/cheapest-window logic (tested)
  components/controls/ Kontroller tab: board (expand/shrink), mocked lights + heating
  lib/calendar/      iCloud feed client, ICS parsing, week/compact logic (tested)
  components/home/   Hjem board (expand calendar, shrink departures/weather to tiles)
  lib/access/        sign-in (Better Auth), allowlist, device keys, safe redirects (tested)
  lib/spotify/       Spotify OAuth, token storage/refresh, Web API wrapper, mapping (tested)
  lib/crypto.ts      AES-256-GCM for tokens at rest (tested)
  db/                Drizzle schema + Neon client; migrations in drizzle/
  lib/kiosk.ts       staleness, nightly reload and new-build checks (tested)
  proxy.ts           device-cookie protection
scripts/            generate-weather-icons.py (Meteocons → static, palette-coloured icons),
                    generate-app-icons.mjs (PWA icons)
tools/               Trello helpers for Claude Code (not part of the app)
```

## Design

- Palette tokens in `src/app/globals.css` (sand/charcoal, sage = train, clay = bus, warm/cool
  temperature tints, dusty blue for rain). Theme logic in `src/lib/theme.ts`.
- Fluid scale: on tablets and larger the root font size follows the screen, so the 1280×800 design
  fits any tablet/TV without scrolling. Use rem-based sizes (Tailwind classes) to keep that working.
- Weather icons: Meteocons by Bas Milius (MIT), made static and recoloured with CSS variables.

## Data sources

- Entur JourneyPlanner v3: <https://developer.entur.org>
- Electricity prices: <https://www.hvakosterstrommen.no/strompris-api> (free, attribution shown in the app)
- Spotify Web API: <https://developer.spotify.com/documentation/web-api>
- MET Norway Locationforecast 2.0, Nowcast 2.0 and Sunrise 3.0: <https://api.met.no> (terms: identifying
  User-Agent, honour `Expires`)
