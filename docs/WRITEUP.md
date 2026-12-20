# Potluck Pledge

> One link. No doubles. A shared potluck list where every item can only be claimed as many times as it's needed, enforced by DynamoDB, not by hope.

- **Live app:** https://potluck-pledge.amplify.app
- **Demo video (≤ 3 min):** [Watch on YouTube](https://www.youtube.com/watch?v=sSMInjHrQSk)
- **Repo:** https://github.com/Achyuth777/potluck-pledge
- **Team:** AWS-CULT: Achyuth PV (`Achyuth777`), Franklin Babu, Abhilash Reddy, and Vaishnav Verma

## The problem

Winter is potluck season: Christmas, New Year, Lohri, Pongal, office parties, housing-society get-togethers. They are planned in a group chat. Three people promise cake, nobody brings plates, and the host scrolls 200 messages the night before to work out what is missing. A shared spreadsheet needs a sign-in and still lets two people type "cake" into the same cell. The host has no single view of what is covered and what is still needed.

## Who it's for

- **Hosts** who want one place that shows what is covered and what is still needed.
- **Guests** who want to tap once, without an app or an account, and know their dish is counted.
- Families, friend groups, office teams, RWAs and housing societies, and college hostels.

## What it does

1. The host creates an event (name, date, host name) and lists items with quantities: dishes, snacks, and supplies.
2. The host gets a guest link to share and a private host link. Copy, WhatsApp, and the browser share sheet (where the phone supports it) all use that guest link.
3. Guests type a name and claim an item. They can release their own claim from the same phone.
4. A full item cannot be claimed again, even if two phones tap at the same moment. The loser gets "This item is already fully claimed."
5. The host board and the guest page show **X of Y spots covered**, then split the list into **Still needed** and **Covered**. Both refresh on their own every 5 seconds while the tab is open.
6. Starter menus fill an empty board in one tap. Items get a category and a photo or icon from their name, and filters narrow a long list.
7. The host can show the guest link as a QR code, or copy a status message for the group chat: who brings what, and what is still needed.
8. Anyone can add the potluck to their calendar. A guest's entry says what they are bringing.

## How we built it

- **Frontend:** React 19 + Vite + TypeScript, phone-first, no login. The default local mode is a mock API in the browser so the screens can be built without an AWS account.
- **Design:** a dark, warm theme on every page. The home page has the create form, a walkthrough of create, share and claim, and answers to common questions. The people, potlucks and counts inside its phone pictures are samples, not real users. Animation uses the `motion` library and stops when the phone asks for reduced motion. In local Lighthouse runs, the home, host and guest pages each scored 100 for accessibility.
- **No extra backend for the extras:** starter menus call the same add-item API. Categories, photos, the status message, the QR code and the calendar file are all worked out in the browser.
- **API:** one Node.js 22 Lambda (TypeScript, bundled with esbuild) behind an API Gateway HTTP API, defined in AWS SAM (`template.yaml`).
- **Data:** a single DynamoDB table (`pk` = event, `sk` = META / ITEM# / CLAIM#), on-demand.
- **The core rule:** a claim is a `TransactWriteItems` with two writes: increment `claimedCount` only if `claimedCount < quantity`, and put the claim row. DynamoDB commits both or neither, so the last slot cannot be taken twice. A test fires two claims at once for the last slot and expects exactly one `201` and one `409`. Eight claims at once still produce one winner and no `500`.
- **Lost races:** a transaction canceled with `TransactionConflict` (not only `ConditionalCheckFailed`) is a `409`, with a short "try again" message. Reads that decide a race, or that paint the board right after a claim, are strongly consistent, so a full item is not described as still open and a just-saved claim is not missing.
- **Deleting an item:** the delete transaction requires `claimedCount` to still match the value just read, and it deletes the claim rows in the same transaction. If a new claim lands in between, the delete cancels and retries with that claim included, instead of leaving an orphan row. If the race keeps losing, the host gets `409`, not `500`.
- **Local dev without AWS:** DynamoDB Local in Docker for the real handler. `npm run dev` in `backend/` loads `backend/.env` when that file exists, and does not override variables already set in the shell.
- **CI:** GitHub Actions runs lint, typecheck, and tests (backend against DynamoDB Local) on Node 22.

## Where AWS fits

| Service | Role |
| --- | --- |
| AWS Amplify Hosting | Builds the React app from GitHub and serves it on a public URL. `amplify.jsonc` holds the build commands and the fallback that lets shared guest links open directly. |
| Amazon API Gateway (HTTP API) | Public HTTPS endpoint, CORS, routes |
| AWS Lambda (Node.js 22) | Validation, the host-link check, and the claim/release logic |
| Amazon DynamoDB (on-demand) | Events, items, claims. Conditional transactions enforce "no doubles" |
| AWS SAM / CloudFormation | The whole backend as code in `template.yaml` |
| Amazon CloudWatch Logs | One JSON line per claim result: `{"evt":"claim","result":"accepted" or "refused","eventId","itemId"}`. No guest names and no tokens. |

Region: ap-southeast-2 (Sydney). No servers, no VPC, no NAT Gateway. A human ran every deploy. Expected cost for the hackathon weekend is about $0 on the free tier: on-demand DynamoDB, one Lambda, an HTTP API, and Amplify Hosting. The live bill is checked on Sunday before submit.

## Challenges

- **Node version.** The frontend smoke test fails on Node 24, so local work and CI use Node 22.
- **SAM and esbuild on Windows.** `sam build` cannot find esbuild unless `backend/node_modules/.bin` is on PATH. The bundle is `handler.js` at the root of the function folder, and SAM rewrites `Handler` to `handler.handler` in the built template. No template change was required.
- **Two different ways a transaction dies.** A full item cancels with `ConditionalCheckFailed`. Two writes that overlap can cancel with `TransactionConflict` instead. Treating only the first one as a normal race turned the second into a 500. Both are now `409`.
- **A read that is one step behind.** After the losing claim, the API reads the item to choose "already full" or "try again". An eventually consistent read can miss the winning write and call a full item a conflict. The same gap can hide a claim the guest just saved. Those reads are strongly consistent.
- **Delete versus a claim in flight.** Loading the claim list and then deleting only those rows lets a claim commit after the read and survive the delete. The delete now fails closed on `claimedCount` and retries.
- **The screen lying about a saved claim.** If the claim succeeded and the follow-up refresh failed, the page used to show the claim as failed, and a retry could take another slot. The claim stays on screen, and each item keeps its own pending state so one request cannot re-enable another item's button.
- **Two taps before the button turns off.** React disables a button on its next update, so two very quick taps could both get through. Our test of the starter menu added 14 items instead of 7. Create, add, claim and release now take a lock first, with tests that tap twice at once.
- **The region we planned was blocked.** We planned for Mumbai, but our new AWS account refused the deploy there. The account is limited to Sydney, so the whole stack runs in `ap-southeast-2`.
- **Every shared link was a 404.** The home page worked on Amplify, but a guest link opened directly did not, because `/e/...` is a React route and not a file. `spa_fallback` in `amplify.jsonc` fixed it.
- **Preview is not production.** Our first phone test used an Amplify preview address. It did not have our API settings, so it ran in mock mode and the shared link said "No potluck with that link." The same test passed on the production address.

## What we learned

The button can hide a full item, and two phones can still tap together. The rule has to be a DynamoDB condition inside a transaction, with a test that actually fires both claims. A lost race is a normal answer (`409`), not a server error. The mock API is enough to build and demo the screens on a laptop; DynamoDB Local is what proves the transaction. Leaving the Lambda out of a VPC, and leaving the table on-demand, is what keeps a weekend project off a NAT Gateway bill.

## AI tools used

Kept current through 20 Dec 2026. Teammates add a row if they use another tool before submission.

| Tool | Who | What it did |
| --- | --- | --- |
| Grok Build | Achyuth | Drafted the starter: SAM template, Lambda and DynamoDB claim logic, React screens, tests, CI, and the README |
| Claude Code (Claude Opus 5.5, then Sonnet 5.5) | Achyuth | Read the repo and wrote the team plan: `AGENTS.md`, `TASKS.md`, `docs/DEMO.md`, and the first writeup skeleton. Later checked the local setup and `sam build`, reviewed PR #4 (no changes needed), added the agent deny rules in `.claude/settings.json`, and rewrote the README top. Guided the AWS deploy (Achyuth ran every command), tested the live API, fixed the 404 on shared links, and updated the docs. Built the redesign in PR #11 (home page, dark theme, animation, home page tests) from Achyuth's briefs and reference screenshots. Built the starter menus, categories, filters, share tools, QR code and calendar file in PR #12, and the double-tap locks in PR #13 |
| TODO(name the tool that made the dish photos) | Achyuth | Made the eighteen item photos in `frontend/public/dishes` |
| Cursor Bugbot | Achyuth | Reviewed the starter pull request and flagged claim/release conflicts, stale reads, item-delete races, guest pending state, and local `.env` loading |
| Grok Build (Cursor cloud agent, Grok 4.7) | Achyuth | Fixed those review findings, pinned the Amplify build to Node 22, and added auto-refresh, WhatsApp share, the coverage bar, claim log lines, handler tests, and the phone and accessibility pass |
| Grok Build (Cursor cloud agent, Grok 4.7) | Achyuth | Tightened the Claude Code deny rules after Bugbot's review of PR #5: main pushes, force-push flags, SAM option order, Windows launchers, PowerShell, other `.env*` files, and subdirectory sessions |

All code was written for this hackathon. Libraries used are the usual ones (React, Vite, motion, qrcode.react, AWS SDK v3, SAM, DynamoDB Local). No code was copied from older projects.

## What's next

These are not in this build.

- Host login with Amazon Cognito instead of the secret host link.
- A reminder to the host the day before, about items that are still open (EventBridge Scheduler + SNS).
- A "Brought it" tick on the day, dietary tags (veg, Jain, no nuts), and a Hindi toggle.
- Edit quantities safely, never below what is already claimed.
