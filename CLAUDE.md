# InfoPad

Project planning lives on the Trello board https://trello.com/b/VWm9lvRu/infopad.
At the start of a session, read it with the `trello` MCP tools (always pass `boardId: "VWm9lvRu"`).
Fallback without MCP: `python3 tools/trello.py dump`.

## Trello rules (from the owner)

- Only touch the InfoPad board. Never any other board.
- Everything Claude writes goes on separate cards whose title contains `*C*`.
  Never edit, move, archive or delete the owner's cards. The owner copies content over manually.
- Exception (granted 2026-11-28): Claude may edit the **description only** of the owner's three
  Information cards: Idea, Technology, Possible implementations (IDs in `OWNER_EDITABLE` in the guard).
  When calling `update_card_details` on them, pass only `cardId` + `description` (no `boardId`).
- Enforced by `tools/trello_guard.py` (PreToolUse hook) + deny list in `.claude/settings.json`.
- Credentials are in `.env` (gitignored). Never commit them.

## Where to start

- Read the Information list. Owner cards: Idea, Technology, Possible implementations.
  Claude cards: `*C* Decisions log` (source of truth; newest decisions win over the Analysis card),
  `*C* Proposed roadmap (phases)`, `*C* Data sources & stops`, `*C* Open questions`.
- The next work item is the `*C* Milestone …` card in the Todo list (scope + done criteria).
- Working mode: plan in Trello first; implement a milestone only when the owner says to start it.

## Code

- See `README.md` for stack, commands, env vars and layout. See `AGENTS.md`: Next.js 16 differs from
  older versions; read `node_modules/next/dist/docs/` before using an API you're unsure about
  (e.g. `proxy.ts` instead of middleware, Cache Components, `updateTag`, `refresh`).
- Before committing: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build`.
- Local env lives in `.env.local` (app) and `.env` (Trello). Never print or commit their values.
- Stops/places/refresh rates: `src/config/infopad.ts`. When changing stops, verify quays/lines against
  Entur with a **weekday** timetable, and update the `*C* Data sources & stops` card.
- Pushing: ask the owner first (they approve each push). Vercel deploys `main` automatically.

## Standing principles (from the owner)

- As cheap as possible, preferably free: free tiers and free APIs only, unless the owner approves a cost.
- The owner keeps control of accounts: no `gh auth login` / Vercel CLI tokens; the owner sets up GitHub/Vercel in the browser.
- Personal data (email, home coordinates) only in env vars, never in the repo or on Trello.
