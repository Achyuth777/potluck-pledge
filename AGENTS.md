# AGENTS.md

Shared context for every coding agent on this repo (Claude Code reads it through `CLAUDE.md`, Cursor reads it directly). Humans: this is the short version of `README.md`.

## The product in one line

A host creates a potluck with items and quantities and shares one link. Guests claim items. A full item cannot be claimed twice, because the check is a DynamoDB transaction on the server. The host sees **Covered** and **Still needed**.

Hackathon: WeMakeDevs Winter Hacks (AWS). Deadline **Sun Dec 20, 2026, 23:59 IST**. Team target: **submit by Sun 6 PM IST**. Board: `TASKS.md`.

## Stack

| Layer | What | Where |
| --- | --- | --- |
| Frontend | React 19 + Vite 6 + TypeScript, React Router 7, `motion` for animation | `frontend/` |
| API | One Lambda (Node.js 22, TypeScript, bundled by esbuild through SAM) behind an API Gateway HTTP API | `backend/src/handler.ts` |
| Data | DynamoDB, one table `potluck-pledge`, on-demand, `pk`/`sk` single-table design | `backend/src/store.ts` |
| Infra | AWS SAM | `template.yaml` |
| Hosting | AWS Amplify (Gen 3), live at https://potluck-pledge.amplify.app | `amplify.jsonc` |
| Local DB | DynamoDB Local 3.3.2 in Docker | `docker-compose.yml` |
| Tests | Vitest (backend against DynamoDB Local, frontend with jsdom + Testing Library) | `backend/test/`, `frontend/src/*.test.tsx` |
| CI | GitHub Actions: lint, typecheck, test, build | `.github/workflows/ci.yml` |

Region for everything: **ap-southeast-2 (Sydney)**, because the AWS account is limited to it. Node **22** (`.nvmrc`). Use Node 22 locally: on Node 24 the frontend smoke test fails (see M0 in `TASKS.md`).

## Commands

All from the repo root unless noted.

| Command | What it does | Needs |
| --- | --- | --- |
| `npm run setup` | `npm install` in `backend/` and `frontend/` | Node 22 |
| `npm run dev` | Vite dev server on http://127.0.0.1:5173, mock API in `localStorage` (default) | nothing else |
| `docker compose up -d` | Start DynamoDB Local on port 8000 (in memory) | Docker |
| `npm run dev:api` | Local API on http://127.0.0.1:3001, same handler the Lambda runs, creates the table | DynamoDB Local |
| `npm run lint` | ESLint in both packages | |
| `npm run typecheck` | `tsc --noEmit` in both packages | |
| `npm test` | Vitest in both packages. The backend tests need DynamoDB Local | DynamoDB Local |
| `npm run check` | lint, typecheck, test. **Must pass before a task is called done** | DynamoDB Local |
| `npm run build --prefix frontend` | Production build into `frontend/dist` (what Amplify runs) | |
| `sam validate --lint` | Check `template.yaml` (local only) | SAM CLI |
| `sam build` | Bundle the Lambda into `.aws-sam/` (local only, no AWS calls). **Windows:** SAM can't find esbuild by itself ("Cannot find esbuild"), so first put it on the PATH for that terminal: PowerShell `$env:Path = "$PWD\backend\node_modules\.bin;$env:Path"` | SAM CLI |
| `sam deploy --guided` / `sam deploy` | **Humans only.** Creates real AWS resources | AWS account |
| `sam delete --stack-name potluck-pledge` | **Humans only.** Tears the stack down after judging | AWS account |

To point the local frontend at the local API, create `frontend/.env.local` with `VITE_API_MODE=http` and `VITE_API_URL=http://127.0.0.1:3001`, then restart `npm run dev`. Agents: do not create, read or print this file. Ask a human to do it.

## Folder map

```text
template.yaml               SAM: HttpApi, ApiFunction, EventsTable, Outputs (ApiUrl, TableName, Region)
samconfig.toml.example      Answers for sam deploy --guided (real samconfig.toml is gitignored)
amplify.jsonc               Amplify Gen 3: build commands, output folder, spa_fallback for /e and /host links
amplify.yml                 Build file for the older Amplify Hosting console (not used by the live site)
docker-compose.yml          DynamoDB Local
backend/
  src/handler.ts            Routing, input validation, host check (x-admin-token), error -> JSON
  src/store.ts              All DynamoDB access. claimItem/releaseClaim are the transactions
  src/errors.ts             ApiError, isConditionalFailure
  src/types.ts              Shared API types (PublicEvent, PublicItem, ApiEvent)
  src/local.ts              Node http server that wraps the handler for local dev
  test/claims.test.ts       Claim rules incl. two simultaneous claims for the last slot
frontend/
  src/App.tsx               Routes: /, /host/:eventId/:adminToken, /e/:eventId, *
  src/api.ts                PotluckApi interface, http client, picks mock vs http by VITE_API_MODE
  src/mockApi.ts            In-browser API with the same rules (dev and tests only)
  src/pages/                HomePage (create), HostPage (board + add/remove), GuestPage (claim/release)
  src/components.tsx        Shell, CoverageSummary, Fill (progress bar), ErrorBanner
  src/components/           Home page sections, ItemBoard (filters, Still needed / Covered), QuickFill, QrDialog,
                            GuestStrip, LiveBadge, CalendarButton, Button, DishTile, DishThumb
  src/menu.ts               Starter menus, and an item's category and photo from its name (display only, never sent)
  src/guests.ts             Who brings what, coverage counts, group status text. Must never include the host link
  src/lib/ics.ts            Calendar file (RFC 5545)
  src/springs.ts            The shared spring and scroll-reveal settings for motion
  src/styles.css            All styles. The dark theme colors are variables on :root
  public/dishes/            Eighteen item photos (WebP), used as /dishes/<name>.webp
  src/storage.ts            Guest name + release tokens in localStorage
  src/smoke.test.tsx        End-to-end flow on the mock API
  src/home.test.tsx         Home page sections
  src/inner.test.tsx        Templates, filters, share tools, calendar button
  src/doubleTap.test.tsx    Two quick taps send one request
docs/                       DEMO.md (video script), WRITEUP.md (submission text)
TASKS.md                    The board. Update status there when you start or finish a task
```

API routes (all in `handler.ts`, all declared in `template.yaml`; add a route in **both**):

`GET /health`, `POST /events`, `GET /events/{eventId}`, `POST /events/{eventId}/items`, `DELETE /events/{eventId}/items/{itemId}`, `POST /events/{eventId}/items/{itemId}/claims`, `DELETE /events/{eventId}/items/{itemId}/claims/{claimId}`.

## Code style

- TypeScript strict. No `any`. Validate every request field in `handler.ts` with the existing `requiredText` / `requiredQuantity` style helpers.
- All DynamoDB calls live in `store.ts`. Anything that must stay consistent (counts, claims) uses a condition expression or `TransactWriteCommand`. Never read-then-write for a rule.
- Errors: throw `ApiError(status, CODE, "Plain sentence for a guest.")`. Messages are short, plain English, no jargon.
- Buttons that save: set a `useRef` lock before the `await` and clear it in `finally`. `disabled` alone is too late for a double tap.
- Frontend: function components, hooks, no state library. Keep `mockApi.ts` behaviour in step with the Lambda when you change a rule.
- If you change an API shape, update `backend/src/types.ts`, `frontend/src/types.ts`, `api.ts`, and `mockApi.ts` together.
- CSS lives in `frontend/src/styles.css`. Phone first. Check at 375 px wide.
- Tests: a new rule gets a backend test; a new screen flow gets a line in the smoke test.
- Keep diffs small. No drive-by refactors. No new dependencies without saying why in the PR.

## Rules (hackathon + team). Agents follow these without being told

1. **New work only.** Do not copy in code from old projects. Do not rewrite git history (no force-push, no rebase of shared branches).
2. **AWS must be used and visible** in the 3-minute video: Amplify, API Gateway/Lambda, the DynamoDB table. See `docs/DEMO.md`.
3. **List every AI tool** used in `docs/WRITEUP.md` under "AI tools used". If you are an agent, make sure your tool is on that list.
4. **One feature that runs beats five that almost do.** Finish and deploy Must ship before anything else.
5. **Never read, print or commit** `.env*` files, AWS keys, `samconfig.toml`, or anything from `~/.aws`. `.env.example` is the readable exception (it is committed on purpose). Other `.env*` files are gitignored; keep them that way.
6. **Never run `sam deploy`, `sam delete`, or any `aws` command that creates, changes or deletes resources.** Never spend money. A human deploys. Claude Code enforces this with deny rules in `.claude/settings.json`, plus the same rules copied to `frontend/.claude/settings.json` and `backend/.claude/settings.json` because project settings are not inherited from a parent directory. Those files deny `sam deploy` / `delete` / `sync` (including `sam.cmd` and options before the subcommand), every `aws` command, force-pushes, pushes to `main`, and reads or edits of `.env*` (except `.env.example`), `samconfig.toml` and `~/.aws`, in both Bash and PowerShell. A PreToolUse hook in `.claude/hooks/guard.mjs` also blocks a bare `git push` while HEAD is `main`. Start Claude Code from the repo root, `frontend/`, or `backend/`. Cursor and other agents do not read those files, so the rule still applies to them by instruction.
7. **Never push to `main`.** One branch per task: `feat/<id>-<slug>` (for example `feat/m3-amplify-rewrite`). Small commits. Open a PR; CI must be green.
8. `npm run check` must pass (with DynamoDB Local running) before a task is marked done in `TASKS.md`.
9. **No stretch work** (Cognito, reminders, EventBridge, SNS, dietary tags, i18n) until every Must ship task is done **and deployed**.
10. If something is unclear, ask. Do not guess.
11. No VPC, no NAT Gateway, no EC2, no provisioned DynamoDB, no provisioned concurrency.
