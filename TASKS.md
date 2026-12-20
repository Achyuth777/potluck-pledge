# TASKS.md: Potluck Pledge board

Deadline: **Sun Dec 20, 2026, 23:59 IST**. Our target: **submitted by Sun 6:00 PM IST**. Six hours of buffer, never spent on features.

**Where we start.** The starter on `main` already does the whole product flow in mock mode and against DynamoDB Local: create, add items, claim, refuse a full item (transaction), release, host board. CI is green. So "Must ship" is mostly **getting it onto AWS and proving it works there**, not writing features.

Owner slots: **BE** Backend · **FE** Frontend · **INF** Infra (AWS account, SAM, Amplify) · **DW** Demo + Writeup.
Size: **S** ≤ 2 h · **M** ≤ half a day · **L** ≤ a day.
Status: `todo` · `doing` · `review` (PR open) · `done` (merged, `npm run check` green) · `blocked`.
Branch: `feat/<id>-<slug>`. Console-only tasks still get a branch for the notes they add to the repo.

Rules that gate this board (full list in `AGENTS.md`):
- Nothing in **Stretch** starts until every **Must ship** row is `done` **and** the app is live on Amplify.
- A human runs every `sam deploy` and every AWS console action. Agents never do.
- MVP freeze: **Sat 2:00 PM IST**. After that only bug fixes, demo and writeup.

---

## Must ship (MVP, deployed on AWS)

### Thu Dec 17, night

| ID | Goal | Owner | Branch | Size | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| M0 | Every laptop can run the full check | INF | `feat/m0-local-baseline` | S | Node 22 active (`node -v` → v22.x) via nvm/fnm/volta. Docker Desktop running, `docker compose up -d` works. `npm run check` passes locally with backend tests included (today's machine: Node 24 and no Docker, so the frontend smoke test fails and the backend tests can't run). Any setup gotchas added to `AGENTS.md`. | done (one machine; each teammate repeats it on theirs) |
| M1 | AWS account is safe to use | INF | `feat/m1-aws-account` | S | Root MFA on. $5 monthly budget with 50% and 100% email alerts. An IAM user or SSO profile for deploying (not root), with an access key kept only in `~/.aws`. AWS CLI and SAM CLI installed. `aws sts get-caller-identity` works for the deployer (run by a human, output not pasted anywhere). No keys in the repo. | done (confirmed by Achyuth) |
| M2 | `sam build` produces a Lambda that loads | INF + BE | `feat/m2-sam-build-check` | S | `sam validate --lint` passes. `sam build` succeeds. The bundled file in `.aws-sam/build/ApiFunction/` sits at the path `Handler: src/handler.handler` expects (if esbuild writes `handler.js` at the root, change `Handler` to `handler.handler`). Optional: `sam local invoke` on `/health` returns `{"ok":true}`. Write down the result in the PR. **Result:** `sam validate --lint` passes and `sam build` succeeds once esbuild is on the PATH (Windows gotcha in `AGENTS.md`). The bundle is `handler.js` at the root, and SAM rewrites `Handler` to `handler.handler` in `.aws-sam/build/template.yaml`, which is what `sam deploy` uses. No template change needed. | done |
| M3 | Merge this planning PR | DW | `feat/m3-plan-docs` | S | `AGENTS.md`, `CLAUDE.md`, `TASKS.md`, `docs/DEMO.md` and `docs/WRITEUP.md` merged through a PR. Every teammate has read `AGENTS.md`. | done (PR #2 merged) |

### Fri Dec 18

| ID | Goal | Owner | Branch | Size | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| M4 | API live on AWS (human deploys) | INF | `feat/m4-api-deploy` | M | `sam deploy --guided` in `ap-southeast-2`, stack `potluck-pledge`. `curl <ApiUrl>/health` → `{"ok":true}`. Against the real API, by curl: create an event, add an item with quantity 1, claim it (201), claim again (409 `ITEM_FULL`). The rows show in the DynamoDB console. `ApiUrl` kept in the team chat (not secret, but not committed). `samconfig.toml` not committed. | done Sat Dec 19. Live API checked: 201, 409 `ITEM_FULL`, and 5 of 5 races had one winner. DynamoDB rows to be seen in the console for D2 |
| M5 | Amplify build pins Node 22 | INF | `cursor/potluck-repo-tasks-7dda` | S | `amplify.yml` preBuild runs `nvm install 22 && nvm use 22` (or the Amplify image setting) before `npm ci`. `npm run build --prefix frontend` still passes in CI. | done in code (PR #4). The live site builds from `amplify.jsonc`, so the `amplify.yml` pin is not used there |
| M6 | Site live on Amplify, links survive refresh | INF + FE | `feat/m6-amplify-hosting` | M | Amplify app in `ap-southeast-2` connected to the GitHub repo, `main` branch. Env vars `VITE_API_MODE=http` and `VITE_API_URL=<ApiUrl>` (no trailing slash). `spa_fallback` set in `amplify.jsonc`. On the Amplify URL the footer shows the AWS API URL, not "mock". Refreshing `/e/<id>` and `/host/<id>/<token>` loads the page, not a 404. No CORS errors in the console. | done Sat Dec 19 (PR #8). Live at https://potluck-pledge.amplify.app |
| M7 | End-to-end on real phones | ALL | `feat/m7-e2e-phones` | S | On the Amplify URL, from 2 phones on mobile data: the host creates an event with 3 items, the guest link is shared, phone A claims, phone B is refused on a full item, a release frees the spot, and the host board shows Covered and Still needed correctly. Two people tap the last slot together: one 201, one "already fully claimed". Bugs filed as `B#` rows below. | done Sat Dec 19. Phone test passed, reported by Achyuth. A claim by a friend outside the team is not confirmed |

**Must ship is done when** M0 to M7 are `done` and a friend outside the team claimed an item from the Amplify link without help.

---

## Should (Fri evening to Sat 2 PM freeze, in this order)

| ID | Goal | Owner | Branch | Size | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | Host board and guest page update on their own | FE | `cursor/potluck-repo-tasks-7dda` | S | Both pages refetch the event every 5 s while the tab is visible (pause on `visibilitychange`) and on focus. No flicker or lost form input. In the demo, a claim on phone B shows up on the host board without a manual refresh. Smoke test still green. | done (PR #4, tested) |
| S2 | One-tap share to WhatsApp | FE | `cursor/potluck-repo-tasks-7dda` | S | The host board has a "Share on WhatsApp" button (`https://wa.me/?text=` + the event name + the guest link, URL-encoded), plus `navigator.share` where the browser supports it. Copy still works. Tested on Android Chrome. | done (PR #4). WhatsApp share used in the M7 phone test |
| S3 | Progress at a glance | FE | `cursor/potluck-repo-tasks-7dda` | S | The top of the host board reads "5 of 8 spots covered" with a progress bar. Updates after add, remove and claim. Readable at 375 px. Covered by an assertion in the smoke test. | done (PR #4, tested) |
| S4 | Claim log lines for the demo | BE | `cursor/potluck-repo-tasks-7dda` | S | The Lambda logs one JSON line per claim result: `{"evt":"claim","result":"accepted"|"refused","eventId","itemId"}`. No guest names and no tokens in the logs. Visible in CloudWatch Logs after a deploy. | done (PR #4). CloudWatch lines to be seen in the console for D2 |
| S5 | Handler edge-case tests | BE | `cursor/potluck-repo-tasks-7dda` | S | Backend tests for: bad JSON → 400, quantity 0 or 51 → 400, unknown route → 404, deleting an item removes its claims, releasing twice → 404. `npm run check` green. | done (PR #4, tested) |
| S6 | Phone and accessibility pass | FE | `cursor/potluck-repo-tasks-7dda` | S | Every page checked at 375 px with no horizontal scroll. Buttons ≥ 44 px tall. Lighthouse accessibility ≥ 90 on the home, host and guest pages (Amplify URL). Error banners read out (`role="alert"` already in place; check focus). | done in code (PR #4). After the redesign, local Lighthouse accessibility is 100 on all three pages. Live site still to do |
| S7 | Redesign: landing page, dark theme, dish photos | FE | `feat/ui-sherbet-redesign` | L | Home, host and guest pages match. No change to the backend, API or routes. No sideways scroll at 375 px. Reduced motion respected. `npm run check` green. | done Sun Dec 20 (PR #11, live). Create and claim on a real phone with the new design still to check in D7 |
| S8 | Board tools: starter menus, categories, filters, group status, QR code, calendar | FE | `feat/inner-app-upgrades` | M | Existing API only, no backend change. The status text and QR code never include the host link. No sideways scroll at 375 px. `npm run check` green. | done Sun Dec 20 (PR #12, live). QR scan and calendar file on a real phone still to check in D7 |
| S9 | Audit fixes: double taps, lazy photos, Tab in the QR dialog | FE | `fix/audit-polish` | S | Two quick taps on create, add, claim or release send one request, with tests. Tab stays inside the open QR dialog. | done Sun Dec 20 (PR #13, live) |

---

## Stretch (only after every Must ship row is `done` **and** deployed)

Pick one at most. Each must end deployed and in the video, or not be started.

| ID | Goal | Owner | Branch | Size | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| X1 | "Brought it" tick on the day | BE + FE | `feat/x1-brought-tick` | M | A guest marks their own claim as brought (release-token check, conditional update). The host board shows ✓. Backend test + mock API kept in step. | todo |
| X2 | Dietary tags (veg, Jain, no nuts) | FE + BE | `feat/x2-dietary-tags` | M | Optional tags on items, validated server-side, shown as chips. | todo |
| X3 | Edit an item's quantity safely | BE + FE | `feat/x3-edit-quantity` | M | `PATCH` the item with a condition `:q >= claimedCount`. Lowering below the claimed count → 409 with a clear message. Route added in `template.yaml` too. Test included. | todo |
| X4 | Reminder email to the host the day before | INF + BE | `feat/x4-reminder` | L | EventBridge Scheduler + SNS. Only if everything else is done by Sat noon. | todo |
| X5 | Host login with Cognito | INF + BE + FE | `feat/x5-cognito` | L | Replaces the `x-admin-token` check. Very unlikely to fit. Listed so it stays out of scope. | todo |
| X6 | Hindi toggle | FE | `feat/x6-hindi` | M | UI strings in an EN/HI table, toggle in the footer. | todo |

---

## Submission

### Sat Dec 19

| ID | Goal | Owner | Branch | Size | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | Running AI-tools list | DW | `cursor/potluck-repo-tasks-7dda` | S | `docs/WRITEUP.md` "AI tools used" lists every tool anyone used (Grok Build for the starter, Claude Code, Cursor, …) with what it did. Everyone confirms on Sat evening. Kept current until submission. | doing. List is in the writeup. Photo tool (Grok) added 20 Dec; teammates still to confirm nothing else is missing |
| D2 | Demo rehearsal + take 1 | DW | `feat/d2-demo-take1` | M | Follow `docs/DEMO.md` against the live Amplify URL with seeded data. Take 1 recorded by Sat 9 PM IST. Timed ≤ 2:50. Amplify, API Gateway/Lambda and the DynamoDB table each on screen ≥ 5 s. | todo |
| D3 | Writeup draft | DW | `cursor/potluck-repo-tasks-7dda` | S | Every section of `docs/WRITEUP.md` filled, with no placeholders except the links. | doing. Live link filled; video link and team names still to confirm |
| D4 | README updated for judges | DW + INF | `feat/d4-readme-live` | S | Top of the README: live Amplify link, a 1-line pitch, 2 phone screenshots, "How a claim stays single". Stale "starter" wording removed. | doing. Live link in; 2 phone screenshots still needed |

### Sun Dec 20 (submit by 6 PM IST)

| ID | Goal | Owner | Branch | Size | Acceptance criteria | Status |
| --- | --- | --- | --- | --- | --- | --- |
| D5 | Final video | DW | `feat/d5-demo-final` | M | Re-recorded or trimmed by **2 PM IST**. Under 3:00. Uploaded to YouTube (public or unlisted). Plays in an incognito window. 1080p, readable text, audio checked. | todo |
| D6 | Final writeup | DW | `feat/d6-writeup-final` | S | Links filled (repo, Amplify, video). AI tools final. Proofread by a second teammate by **4 PM IST**. | todo |
| D7 | Pre-submit check | ALL | `feat/d7-presubmit` | S | Repo public. Every link opened signed out. Amplify site creates and claims on a fresh phone. CI green on `main`. No real `.env`, `samconfig.toml` or keys in the git history (`git log --all --name-only --format= \| sort -u \| grep -E '\.env\|samconfig.toml$'` shows only the two `.env.example` files). Budget alarm under $1. | todo |
| D8 | Submit | DW | n/a | S | Form submitted by **6:00 PM IST**. Screenshot of the confirmation in the team chat. | todo |
| D9 | Teardown after judging (not before) | INF | n/a | S | After results: `sam delete --stack-name potluck-pledge`, delete the Amplify app, check that billing shows nothing running. Judges may open the link during judging, so leave it up until then. | todo |

---

## Bugs found during M7 / demo

| ID | What happened | Owner | Branch | Status |
| --- | --- | --- | --- | --- |
| B1 | Guest and host links returned 404 on Amplify when opened directly | INF | `fix/m6-spa-fallback` | done (PR #8, checked on the live site) |
| B2 | A WhatsApp link said "No potluck with that link". The event was made on a preview address, which runs in mock mode | ALL | n/a | closed, not a code bug. Use only the production address |
