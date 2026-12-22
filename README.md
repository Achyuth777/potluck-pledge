# Potluck Pledge

**One shared list. A full item stays full.**

A host creates a potluck, lists what is needed, and shares one link. Guests claim dishes with no account. When two people tap the last spot together, DynamoDB commits one claim and refuses the other.

Built for WeMakeDevs Winter Hacks (AWS). Live on AWS Amplify, API Gateway, Lambda, and DynamoDB in **ap-southeast-2 (Sydney)**.

[![CI](https://github.com/Achyuth777/potluck-pledge/actions/workflows/ci.yml/badge.svg)](https://github.com/Achyuth777/potluck-pledge/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Amplify-FF9900?logo=amazonaws&logoColor=white)](https://potluck-pledge.amplify.app)
[![YouTube Demo](https://img.shields.io/badge/Demo-YouTube-FF0000?logo=youtube&logoColor=white)](https://www.youtube.com/watch?v=sSMInjHrQSk)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](frontend/package.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](frontend/package.json)
[![AWS](https://img.shields.io/badge/AWS-SAM%20%2B%20DynamoDB-232F3E?logo=amazonaws&logoColor=white)](template.yaml)

**[Live app](https://potluck-pledge.amplify.app)** · **[Demo video](https://www.youtube.com/watch?v=sSMInjHrQSk)** · **[Writeup](docs/WRITEUP.md)** · **[Demo script](docs/DEMO.md)**

---

## Screenshots

Captured from the redesigned dark-theme UI, using a sample Diwali dinner with starter-menu items and guest claims. The host link is blurred on purpose.

<p align="center">
  <img src="docs/screenshots/home-desktop.webp" alt="Potluck Pledge home page with the orbiting dish hero and the create form" width="920" />
</p>

<p align="center"><em>Home: create a potluck from a template, a date, and a host name. No account.</em></p>

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/host-mobile-progress.webp" alt="Host board on a phone showing 8 of 13 spots covered and the guest list" width="260" />
      <br /><sub>Host board: coverage and who is bringing what</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/host-mobile.webp" alt="Host board Still needed section with dish photos, quantities, and Remove buttons" width="260" />
      <br /><sub>Still needed, with dish photos and quantities</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/host-mobile-share.webp" alt="Host share tools: WhatsApp, copy guest link, group status, and QR code" width="260" />
      <br /><sub>Share tools. The host link stays private</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/host-mobile-covered.webp" alt="Host board Covered section with full items and guest names" width="260" />
      <br /><sub>Covered items, with the names on each claim</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/guest-mobile-needed.webp" alt="Guest page Still needed section with dish photos and I'll bring this buttons" width="260" />
      <br /><sub>Guest page: dish cards and open spots</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/guest-mobile.webp" alt="Guest page Covered section showing Priya's biryani claim and a Release my claim button" width="260" />
      <br /><sub>A saved claim can be released on the same phone</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <img src="docs/screenshots/guest-mobile-full.webp" alt="Guest page refusing a claim on a full salad with the message This item is already fully claimed" width="260" />
      <br /><sub>A full item stays full: the API returns 409 and the page says it is already fully claimed</sub>
    </td>
  </tr>
</table>

---

## Why Potluck Pledge

Winter potlucks still get planned in a group chat. Three people promise cake, nobody brings plates, and the host scrolls the thread the night before to guess what is missing. A shared spreadsheet needs a sign-in and still lets two people type the same dish into one cell.

Potluck Pledge gives the host one board: **Still needed** and **Covered**. Guests open the link, type a name, and claim a spot. The last-spot rule lives in DynamoDB, so a full item cannot be taken twice even when two phones tap together.

It is for Christmas, New Year, Lohri, Pongal, office parties, and society get-togethers.

There is no account login in this version. The host link is the secret. Anyone with that link can edit the list. Guests only need the public link.

---

## Key Features

### Host

- Create an event with a name, a date, and a host name. Templates fill the event name; a starter menu adds seven items to an empty board in one tap.
- Add items with a quantity and a kind (dish, snack, supply, other). Remove an item, and its claims go with it.
- See **N of M spots covered** with a progress bar, then the list split into **Still needed** and **Covered**.
- Share the guest link on WhatsApp, copy it, copy a group-status message, or show a QR code. **Copy group status** never includes the host link.
- The board refreshes every 5 seconds while the tab is open, so a claim on another phone shows up without a manual reload.

### Guest

- Open one link, type a name, and tap **I'll bring this**. No app and no sign-in.
- Release a claim from the same phone and browser. The release token is returned once and stored there.
- A full item stays full. The page says **This item is already fully claimed.**
- **Add to calendar** downloads an all-day `.ics` file. A guest's entry lists what they claimed on that phone.

### Reliability and accessibility

- The claim rule is a DynamoDB transaction, not a hidden button. A backend test fires two claims at the last slot together and expects one `201` and one `409`.
- Create, add, claim, and release take a lock before the request, so a double tap sends one call.
- Categories, dish photos, filters, the QR code, and the calendar file are worked out in the browser. The API still stores the kind the host picked.
- Phone-first layout, checked at 375 px. Animation stops when the device asks for reduced motion. Local Lighthouse runs scored 100 for accessibility on the home, host, and guest pages.
- Claim logs in CloudWatch record accepted or refused, with event and item ids only. Guest names and tokens stay out of the logs.

---

## How Atomic Claims Work

The UI can hide a button. Two phones can still tap together. The rule lives in `backend/src/store.ts`.

A claim is one `TransactWriteItems` call with two writes:

1. Add 1 to `claimedCount`, only if `claimedCount < quantity`.
2. Save the guest's name on a new claim row.

DynamoDB commits both writes or neither. If two guests take the last spot together, one transaction commits and the other is canceled. The API returns `409` with `ITEM_FULL` and the message **"This item is already fully claimed."**

A cancel can also be `TransactionConflict` when two writes overlap. That is treated as `409` as well, with **"Someone else updated this item. Try again."** when a strongly consistent read shows a spot is still free. Reads that decide a race, and reads that paint the board, use `ConsistentRead: true`, so a full item is not described as still open.

Releasing a claim deletes that row and subtracts 1, only if the release token matches.

```mermaid
flowchart LR
  phones["Host and guest phones"]
  amplify["Amplify Hosting<br/>React + Vite"]
  api["API Gateway<br/>HTTP API"]
  fn["Lambda<br/>Node.js 22"]
  db[("DynamoDB<br/>on-demand")]

  phones --> amplify
  amplify -->|"HTTPS"| api
  api --> fn
  fn -->|"TransactWriteItems<br/>claimedCount < quantity"| db
```

```mermaid
sequenceDiagram
  participant Priya
  participant Rahul
  participant Lambda
  participant DynamoDB
  Priya->>Lambda: Claim the last plate
  Rahul->>Lambda: Claim the last plate
  Lambda->>DynamoDB: TransactWriteItems if claimedCount is below quantity
  DynamoDB-->>Lambda: Priya's write commits
  DynamoDB-->>Lambda: Rahul's write is canceled
  Lambda-->>Priya: 201 Claimed
  Lambda->>DynamoDB: Strongly consistent read of the item
  Lambda-->>Rahul: 409 ITEM_FULL
```

---

## AWS Architecture & Cost Safety

| Service | Role |
| --- | --- |
| Amplify Hosting | Builds the React app from GitHub and serves [potluck-pledge.amplify.app](https://potluck-pledge.amplify.app). Build settings and the SPA fallback live in `amplify.jsonc`. |
| API Gateway HTTP API | Public HTTPS endpoint, CORS, and the routes in `template.yaml`. |
| Lambda (Node.js 22) | One function, `backend/src/handler.ts`. Validates input, checks the host link (`x-admin-token`), and runs claim and release. |
| DynamoDB on-demand | One table, `potluck-pledge`, single-table design (`pk` / `sk`). Conditional transactions enforce "no doubles". |
| AWS SAM | The backend as code: HTTP API, Lambda, table, and stack outputs. |
| CloudWatch Logs | One JSON line per claim result: `{"evt":"claim","result":"accepted"\|"refused","eventId","itemId"}`. |

**Region:** Asia Pacific (Sydney), `ap-southeast-2`. The AWS account used for this project is limited to that region.

**No VPC.** The Lambda is not in a VPC. A function inside a VPC needs a NAT Gateway to reach DynamoDB unless a VPC endpoint is added, and a NAT Gateway is not free.

**Cost design.** On-demand DynamoDB, one 256 MB Lambda with no provisioned concurrency, an HTTP API, and Amplify Hosting. No EC2, no NAT Gateway, no provisioned database. Expected cost for a quiet demo is about $0 on the free tier. New accounts should still set a budget alarm.

<details>
<summary>Budget and teardown checklist</summary>

1. Sign in as the account owner. Turn on MFA for the root user.
2. Create every project resource in **ap-southeast-2**. The budget itself is account-wide: **Billing and Cost Management → Budgets → Create budget**.
3. A monthly cost budget of **$5**, with email alerts at **50%** and **100%**, is what this team used.
4. Stay on Lambda, API Gateway, on-demand DynamoDB, and Amplify Hosting. Do not create an EC2 instance, a NAT Gateway, or a provisioned database.
5. Do not put access keys in the repo. Lambda gets permission from its IAM role in `template.yaml`. `.env` and `samconfig.toml` are gitignored.
6. After judging, a human can run `sam delete --stack-name potluck-pledge` and delete the Amplify app.

</details>

---

## Project Structure

```text
potluck-pledge/
  template.yaml                 SAM: HTTP API, Lambda, DynamoDB
  samconfig.toml.example        Answers for sam deploy --guided
  docker-compose.yml            DynamoDB Local
  amplify.jsonc                 Amplify build and the fallback for shared links
  amplify.yml                   Build file for the older Amplify Hosting console (not used by the live site)
  package.json                  Shortcuts: setup, dev, test, lint
  backend/
    src/handler.ts              Routes and input checks
    src/store.ts                DynamoDB, including the conditional claim
    src/local.ts                Local API server on port 3001
    test/claims.test.ts         Claim rules, including two claims at once
    test/handler.test.ts        Handler edge cases
  frontend/
    src/pages/                  Home (create), host board, guest page
    src/components/             Home page sections, item list, QR dialog, buttons, dish photos
    src/menu.ts                 Starter menus, and the category and photo for an item name
    src/guests.ts               Guest summary and the group status text
    src/lib/ics.ts              Calendar file
    public/dishes/              The eighteen item photos
    src/mockApi.ts              Browser API used when AWS is not running
    src/smoke.test.tsx          Create, claim, refused claim, host board
  docs/
    WRITEUP.md                  Hackathon writeup
    DEMO.md                     Demo video script
    screenshots/                README screenshots of the redesigned UI
  .github/workflows/ci.yml      Lint, typecheck, and tests
```

API routes, all declared in `handler.ts` and `template.yaml`:

`GET /health`, `POST /events`, `GET /events/{eventId}`, `POST /events/{eventId}/items`, `DELETE /events/{eventId}/items/{itemId}`, `POST /events/{eventId}/items/{itemId}/claims`, `DELETE /events/{eventId}/items/{itemId}/claims/{claimId}`.

---

## Local Development

You need Node.js 22 (`nvm use` reads `.nvmrc`). Frontend-only work does not need Docker or an AWS account.

From the repo root:

```bash
npm run setup
```

### Mock API (frontend)

The site talks to a small fake API in the browser. Data stays in `localStorage` on that computer. Refresh keeps it. Another browser does not see it. This is the default. You do not need a `.env` file for it.

```bash
npm run dev
```

Open http://127.0.0.1:5173

Try this once:

1. Create an event.
2. Add "Cake" with quantity 1.
3. Open the guest page, enter a name, and claim it.
4. Change the name and choose **Try to claim**. The page says the item is already fully claimed.
5. Go back to the host link. Cake is under **Covered**.

The footer says `API: mock` while this mode is on.

### Real API on your laptop (DynamoDB Local)

This is the same handler the Lambda runs, against a local database, still with no AWS account.

```bash
docker compose up -d
npm run dev:api
```

The API listens on http://127.0.0.1:3001. Check it:

```bash
curl http://127.0.0.1:3001/health
```

`docker compose` starts DynamoDB Local in memory. Stopping the container deletes the rows. The image is `public.ecr.aws/aws-dynamodb-local/aws-dynamodb-local:3.3.2`.

In a second terminal, point the site at that API:

```bash
cat > frontend/.env.local << 'EOF'
VITE_API_MODE=http
VITE_API_URL=http://127.0.0.1:3001
EOF
npm run dev
```

Stop the dev server first if it is already running, then start it again. Vite reads `.env.local` at startup. The footer should show the local API URL.

`.env.local` is gitignored. Do not put real AWS keys in it. The values in `backend/.env.example` are fake keys that DynamoDB Local accepts. `npm run dev:api` already uses those defaults.

<details>
<summary>LocalStack</summary>

If you already run LocalStack, skip `docker compose` and start the API with its DynamoDB port:

```bash
DYNAMODB_ENDPOINT=http://127.0.0.1:4566 npm run dev:api
```

The server creates the table when it starts. Do not point `DYNAMODB_ENDPOINT` at real AWS.

</details>

---

## Testing & CI

```bash
npm run check
```

That runs lint, typecheck, and tests in `backend/` and `frontend/`. Backend tests need DynamoDB Local on port 8000 (`docker compose up -d`). They refuse to run if the endpoint looks like real AWS.

| Suite | What it covers |
| --- | --- |
| `backend/test/claims.test.ts` | Claim, refuse, release. Two claims for the last slot at once: one `201`, one `409`. Eight claims at once still produce one winner and no `500`. |
| `backend/test/handler.test.ts` | Bad JSON, quantity bounds, unknown routes, delete, release twice. |
| `frontend/src/smoke.test.tsx` | Create an event, claim the only cake, show the refused second claim, check the host board. |
| `frontend/src/home.test.tsx` | Home page sections. |
| `frontend/src/inner.test.tsx`, `frontend/src/lib/ics.test.ts` | Templates, filters, share tools, calendar file. |
| `frontend/src/doubleTap.test.tsx` | Two quick taps send one request. |
| `frontend/src/refresh.test.tsx`, `frontend/src/saveState.test.tsx` | Live refresh and claim save state. |

GitHub Actions (`.github/workflows/ci.yml`) runs the same checks on Node 22. The backend job starts DynamoDB Local itself.

---

## Deployment

A human deploys. Nothing in this repo deploys by itself, and there are no real credentials here. Install the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and the [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), then run `aws configure`. Turn on MFA for the root user before creating resources.

### API: SAM

From the repo root, in region Sydney (`ap-southeast-2`):

```bash
sam build
sam deploy --guided
```

`sam build` bundles `backend/src/handler.ts` into one CommonJS file. esbuild is a backend dependency because SAM installs production dependencies and then runs that binary. The running function does not include esbuild. The Lambda runtime already has AWS SDK v3, so the bundle leaves `@aws-sdk/*` out.

On Windows, SAM may not find esbuild ("Cannot find esbuild"). Put it on PATH for that terminal first: PowerShell `$env:Path = "$PWD\backend\node_modules\.bin;$env:Path"`.

| Prompt | Answer |
| --- | --- |
| Stack name | `potluck-pledge` |
| AWS Region | `ap-southeast-2` |
| Confirm changes before deploy | Y |
| Allow SAM CLI IAM role creation | Y |
| Disable rollback | N |
| Save arguments to configuration file | Y |

`sam deploy --guided` writes `samconfig.toml`. That file is gitignored because it can record an account id. `samconfig.toml.example` shows the same choices without an account.

When the deploy finishes, copy the `ApiUrl` output. It looks like `https://abc123.execute-api.ap-southeast-2.amazonaws.com`. No slash at the end.

The DynamoDB table is named `potluck-pledge`. Billing is on-demand. The stack does not create a NAT Gateway, an EC2 instance, or a provisioned database.

### Website: Amplify Hosting

1. Push the repo to GitHub.
2. In the Amplify console, region `ap-southeast-2`, create an app from GitHub → this repo, branch `main`.
3. Build settings match `amplify.jsonc`: install `npm ci --prefix frontend`, build `npm run build --prefix frontend`, output `frontend/dist`.
4. Environment variables:
   - `VITE_API_MODE` = `http`
   - `VITE_API_URL` = the `ApiUrl` from SAM, with no trailing slash
5. Deploy.
6. Open a guest link directly and refresh it. `spa_fallback` in `amplify.jsonc` makes `/e/...` and `/host/...` load the app instead of a 404.

Use the production address, https://potluck-pledge.amplify.app. A preview deployment without those two variables runs in mock mode, and its events stay in one browser.

Vite bakes `VITE_*` values into the build. If you change them, redeploy. Saving the variable alone does not update the site.

The API allows any website origin, so the Amplify URL can call it.

---

## AI Tools Used

List these in the hackathon writeup, and add any other tool the team uses.

- **Grok Build** — drafted the starting code: the SAM template, the Lambda and DynamoDB claim logic, the React screens, the tests, CI, and the first README.
- **Cursor Bugbot** — reviewed the first pull request and flagged claim, release and delete races, stale reads, and local `.env` loading.
- **Grok Build (Cursor cloud agent, Grok 4.7)** — fixed those findings and added the 5-second refresh, sharing, coverage summary, claim logs, the extra backend tests, and the Amplify Node 22 pin (PR #4). A later run tightened the Claude Code deny rules after Bugbot's review of PR #5. A later run rewrote this README and added the screenshots in `docs/screenshots/`.
- **Claude Code (Claude Opus 5.5 and Sonnet 5.5)** — wrote the team plan (`AGENTS.md`, `TASKS.md`, `docs/DEMO.md`), checked the local setup and `sam build`, reviewed PR #4, set the agent guardrails, tested the live API, fixed the 404 on shared links, built the redesign (PR #11) and the board tools (PR #12 and #13), and updated these docs. Achyuth ran every AWS deploy.
- **Grok** — made the eighteen photos in `frontend/public/dishes`.

Libraries are the normal ones (React, Vite, motion, qrcode.react, the AWS SDK, SAM, DynamoDB Local). The claim rule and the screens were written for this repo. No code was copied from an older project.

The fuller tool table is in [docs/WRITEUP.md](docs/WRITEUP.md).

---

## Roadmap / Stretch Ideas

These are not in this build. Hooks only: search the repo for `TODO(stretch)`.

<details>
<summary>Left for later</summary>

- Cognito user pool, so the host link is no longer the lock.
- EventBridge Scheduler and SNS (or SES), to remind the host about items that are still open the day before the event.
- A "Brought" tick on the day.
- Dietary tags: veg, Jain, no nuts.
- A Hindi language toggle.
- Edit an item's quantity. Today, delete the item and add it again. An edit has to reject a quantity below `claimedCount`, or the counter and the list can disagree.

</details>

---

## Troubleshooting

<details>
<summary>If something breaks</summary>

| What you see | What to check |
| --- | --- |
| Footer says mock, but you wanted the API | `frontend/.env.local` has `VITE_API_MODE=http`, and you restarted `npm run dev` |
| `npm run dev:api` cannot reach DynamoDB | `docker compose up -d`, then `curl http://127.0.0.1:8000` (a 400 from DynamoDB Local is fine) |
| Browser says failed to fetch | `VITE_API_URL` has no trailing slash, and `curl <ApiUrl>/health` returns `{"ok":true}` |
| Add item returns 401 | You are on the guest link. Open the host link |
| Claim returns 409 | The item is full. That is the rule. |
| Refresh on the Amplify site returns 404 | `spa_fallback` is missing from `amplify.jsonc` |
| Guest link works here and not on your phone | The link has `preview` in its address (mock mode), or the API URL was not baked into the Amplify build |
| Frontend smoke test fails | Use Node 22. The smoke test fails on Node 24. |

</details>

---

## Learn more

- [Amplify Hosting](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started.html)
- [Lambda](https://docs.aws.amazon.com/lambda/latest/dg/getting-started.html)
- [HTTP API with DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GettingStarted.html)
- [DynamoDB condition expressions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html)
- [DynamoDB transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html)
- [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) and the [AWS Free Tier](https://aws.amazon.com/free/)
