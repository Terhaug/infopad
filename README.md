# InfoPad

A wall-mounted tablet dashboard for home: departures towards Oslo (Entur) and weather (MET Norway).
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

Then open `http://localhost:3000/unlock?key=<DEVICE_SECRET>` once. That sets a device cookie
(valid for 1 year). Without it every page returns 404.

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

| Variable            | Example                       | Notes                                         |
| ------------------- | ----------------------------- | --------------------------------------------- |
| `HOME_LAT`          | `59.8xxx`                     | Home latitude, max 4 decimals                 |
| `HOME_LON`          | `10.8xxx`                     | Home longitude                                |
| `DEVICE_SECRET`     | `openssl rand -hex 32`        | Unlock key. Rotating it logs out every device |
| `MET_USER_AGENT`    | `infopad/1.0 you@example.com` | Required by MET's terms of service            |
| `ENTUR_CLIENT_NAME` | `privat-infopad`              | Optional, `<company>-<application>`           |

## How it works

- **Protection** (`src/proxy.ts`): every request needs the `infopad_device` cookie (an HMAC of
  `DEVICE_SECRET`), otherwise 404. `/unlock?key=…` sets it.
- **Rendering**: the page shell is static. Each widget is an async Server Component that calls
  `connection()` inside its own `<Suspense>`, so it renders per request and reads from the
  Next.js fetch cache, which persists across serverless instances on Vercel.
- **Refresh rates** (`src/config/infopad.ts`): departures 30 s, weather forecast 20 min, rain alert
  (nowcast) 5 min. The browser calls `router.refresh()` every 30 s (paused 00–05 and when the tab
  is hidden); only stale sources are fetched again.
- **"Oppdater" buttons** (`src/app/actions.ts`): Server Actions. Departures always refetch from Entur.
  Weather only refetches when MET's `Expires` has passed (MET terms), otherwise the cached copy is
  already MET's latest data.

## Project layout

```
src/
  app/(tabs)/        tab layout (clock, tab bar, auto refresh) and the Hjem page
  app/actions.ts     Server Actions for the refresh buttons
  components/        widgets (departures, weather) and UI pieces
  config/infopad.ts  stops, places, refresh rates, tabs
  lib/entur/         Entur client + departure filtering (tested)
  lib/met/           MET client + forecast/nowcast logic (tested)
  proxy.ts           device-cookie protection
scripts/            generate-weather-icons.py (Meteocons → static, palette-coloured icons)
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
- MET Norway Locationforecast 2.0 and Nowcast 2.0: <https://api.met.no> (terms: identifying
  User-Agent, honour `Expires`)
