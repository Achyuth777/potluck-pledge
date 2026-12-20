# Potluck Pledge

One shared list for a winter potluck. The host writes what is needed (dishes, snacks, chairs, a speaker) and how many of each. Guests open one link, type their name, and claim an item. When an item is full, the next claim is refused, even if two people tap at the same time. The host sees what is covered and what is still missing.

It is for hosts of Christmas, New Year, Lohri, Pongal, office parties, and society get-togethers.

Built by a beginner team for WeMakeDevs Winter Hacks (AWS). One feature, done properly: a claim can never be taken twice.

- **Live app:** https://potluck-pledge.amplify.app
- **Demo video (under 3 minutes):** [Watch on YouTube](https://www.youtube.com/watch?v=sSMInjHrQSk)
- **Writeup:** [docs/WRITEUP.md](docs/WRITEUP.md)

Login and reminder emails are not built. They are listed under Stretch below.

## What works today

- The host creates an event with a name, a date, and their name.
- The host adds items with a quantity and a kind (dish, snack, supply, other).
- A guest link and a secret host link.
- A guest enters a name and claims an item.
- A full item stays full. The API refuses the extra claim.
- A guest can release their own claim.
- The host board splits **Still needed** and **Covered**.
- The host board and the guest page refresh on their own every 5 seconds, so a claim on one phone appears on the other.
- The host board and the guest page show "N of M spots covered" with a progress bar.
- The home page has the create form, a short walkthrough, and answers to common questions.
- The host can share the guest link to WhatsApp (or the phone's share sheet) in one tap, copy it, or show it as a QR code.
- **Copy group status** copies who is bringing what, what is still needed, and the guest link. It never includes the host link.
- Templates fill in the event name, and one tap adds a seven-item starter menu to an empty host board.
- Each item shows a category and a dish photo or icon, worked out from its name in the browser. Filters narrow the list.
- **Add to calendar** downloads an all-day `.ics` event, with the dishes claimed on that phone.
- A quick double tap on create, add, claim or release sends one request.
- The API logs one line per claim result (accepted or refused, with ids only, never names or tokens) so the refusal is visible in CloudWatch.
- The pages fit a phone screen, and animation stops when the phone asks for reduced motion.

There is no account login in this version. The host link is the secret. Anyone with that link can edit the list. Guests only need the public link.

## How a claim stays single

The UI can hide a button, but two phones can still tap together. The rule lives in DynamoDB, in `backend/src/store.ts`.

A claim is a transaction with two writes:

1. Add 1 to `claimedCount`, only if `claimedCount < quantity`.
2. Save the guest's name on a new claim row.

DynamoDB applies that as one transaction. If two guests take the last spot together, one write commits and the other is canceled. The API returns `409` with `ITEM_FULL` and the message "This item is already fully claimed."

Releasing a claim deletes that row and subtracts 1, only if the release token matches. The token is returned once, to the guest who claimed, and the browser stores it on that phone.

## Architecture

```mermaid
flowchart LR
  phones["Host and guest phones"]
  amplify["Amplify Hosting<br/>React + Vite"]
  api["API Gateway<br/>HTTP API"]
  fn["Lambda<br/>Node.js"]
  db[("DynamoDB<br/>on-demand")]

  phones --> amplify
  amplify -->|"HTTPS"| api
  api --> fn
  fn -->|"claim only if count is below quantity"| db
```

```mermaid
sequenceDiagram
  participant Guest
  participant Lambda
  participant DynamoDB
  Guest->>Lambda: Claim the last plate
  Lambda->>DynamoDB: Add 1 to claimedCount if claimedCount is below quantity
  alt A spot was free
    DynamoDB-->>Lambda: Write succeeded
    Lambda-->>Guest: 201 Claimed
  else The item was already full
    DynamoDB-->>Lambda: Condition failed
    Lambda-->>Guest: 409 Already fully claimed
  end
```

| Service | What it does | Status |
| --- | --- | --- |
| Amplify Hosting | Puts the React site on a public URL | Yes. Build and routing settings are in `amplify.jsonc` |
| API Gateway HTTP API | Receives "create", "claim", and the other calls | Yes. Defined in `template.yaml` |
| Lambda (Node.js 22) | Checks the rules and talks to the database | Yes. One function, `backend/src/handler.ts` |
| DynamoDB on-demand | Stores events, items, and claims | Yes. Table name `potluck-pledge` |
| Cognito | Host login, instead of the secret link | Not built. TODO in the handler and template |
| EventBridge Scheduler + SNS | Email the host about items still open | Not built. TODO in the handler and template |

Use one region for everything: **Asia Pacific (Sydney), `ap-southeast-2`.** Our AWS account is limited to that region, so Mumbai was not available.

The Lambda is not in a VPC. A Lambda inside a VPC needs a NAT Gateway to reach DynamoDB (unless you add a VPC endpoint), and a NAT Gateway is not free. Leave the function out of any VPC.

## Project structure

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
  frontend/
    src/pages/                  Home (create), host board, guest page
    src/components/             Home page sections, item list, QR dialog, buttons, dish photos
    src/menu.ts                 Starter menus, and the category and photo for an item name
    src/guests.ts               Guest summary and the group status text
    src/lib/ics.ts              Calendar file
    public/dishes/              The eighteen item photos
    src/mockApi.ts              Browser API used when AWS is not running
    src/smoke.test.tsx          Create, claim, refused claim, host board
    src/home.test.tsx           Home page sections
    src/inner.test.tsx          Templates, filters, share tools, calendar button
    src/doubleTap.test.tsx      Two quick taps send one request
  .github/workflows/ci.yml      Lint, typecheck, and tests
```

## Local setup

You need Node.js 22 (`nvm use` reads `.nvmrc`). Frontend-only work does not need Docker or an AWS account.

From the repo root:

```bash
npm run setup
```

### 1. Mock API (frontend)

The site talks to a small fake API in the browser. Data stays in `localStorage` on that computer. Refresh keeps it. Another browser does not see it.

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

The footer says `API: mock` while this mode is on. It is the default. You do not need a `.env` file for it.

### 2. Real API on your laptop (DynamoDB Local)

This is the same code the Lambda runs, against a local database, still with no AWS account.

```bash
docker compose up -d
npm run dev:api
```

The API listens on http://127.0.0.1:3001. Check it:

```bash
curl http://127.0.0.1:3001/health
```

`docker compose` starts DynamoDB Local in memory. Stopping the container deletes the rows. That is what you want while practicing. The image is `public.ecr.aws/aws-dynamodb-local/aws-dynamodb-local:3.3.2`.

In a second terminal, point the site at that API:

```bash
cat > frontend/.env.local << 'EOF'
VITE_API_MODE=http
VITE_API_URL=http://127.0.0.1:3001
EOF
npm run dev
```

Stop the dev server first if it is already running, then start it again. Vite reads `.env.local` at startup. The footer should show the local API URL.

`.env.local` is gitignored. Do not put real AWS keys in it. The values in `backend/.env.example` are fake keys that DynamoDB Local accepts. `npm run dev:api` already uses those defaults, so you can skip the backend env file.

**LocalStack.** If you already run LocalStack, you can skip `docker compose` and start the API with its DynamoDB port:

```bash
DYNAMODB_ENDPOINT=http://127.0.0.1:4566 npm run dev:api
```

The server creates the table when it starts. Do not point `DYNAMODB_ENDPOINT` at real AWS.

## Tests

```bash
npm run check
```

That runs lint, typecheck, and tests in `backend/` and `frontend/`.

- `backend/test/claims.test.ts` needs DynamoDB Local on port 8000 (`docker compose up -d`). It refuses to run if the endpoint looks like real AWS. One test sends two claims for the last slot at the same time and expects a single `201` and a single `409`.
- `frontend/src/smoke.test.tsx` uses the mock API. It creates an event, claims the only cake, shows the refused second claim, and checks the host board.
- `frontend/src/home.test.tsx` checks the home page.
- `frontend/src/inner.test.tsx` and `frontend/src/lib/ics.test.ts` check the templates, filters, share tools and calendar file.
- `frontend/src/doubleTap.test.tsx` taps each button twice at once and expects one request.

GitHub Actions (`.github/workflows/ci.yml`) runs the same checks. The backend job starts DynamoDB Local itself.

## Deploy

Do this on the team's AWS account. Nothing in this repo deploys by itself, and there are no real credentials here. Install the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and the [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), then run `aws configure` on that computer. Turn on MFA for the root user before you create resources.

### API: SAM

From the repo root, in region Sydney (`ap-southeast-2`):

```bash
sam build
sam deploy --guided
```

`sam build` bundles `backend/src/handler.ts` into one CommonJS file. esbuild is listed as a backend dependency because SAM installs production dependencies and then runs that binary. The running function does not include esbuild, and you do not install it yourself. The Lambda runtime already has AWS SDK v3, so the bundle leaves `@aws-sdk/*` out.

Answer the prompts like this:

| Prompt | Answer |
| --- | --- |
| Stack name | `potluck-pledge` |
| AWS Region | `ap-southeast-2` |
| Confirm changes before deploy | Y |
| Allow SAM CLI IAM role creation | Y |
| Disable rollback | N |
| Save arguments to configuration file | Y |

`sam deploy --guided` writes `samconfig.toml`. That file is gitignored on purpose, because it can record an account id. `samconfig.toml.example` shows the same choices without an account.

When the deploy finishes, copy the `ApiUrl` output. It looks like `https://abc123.execute-api.ap-southeast-2.amazonaws.com`. No slash at the end.

The DynamoDB table is named `potluck-pledge`. Open that table in the console when you record the demo. Billing is on-demand. The stack does not create a NAT Gateway, an EC2 instance, or a provisioned database.

Delete it after the hackathon:

```bash
sam delete --stack-name potluck-pledge
```

That deletes the table too.

### Website: Amplify Hosting

1. Push the repo to GitHub. Make the repo public before you submit.
2. In the Amplify console, region `ap-southeast-2`, create an app from GitHub → this repo, branch `main`.
3. Set the build settings to match `amplify.jsonc`: install `npm ci --prefix frontend`, build `npm run build --prefix frontend`, output `frontend/dist`. The values in that file override the console.
4. Under environment variables, set:
   - `VITE_API_MODE` = `http`
   - `VITE_API_URL` = the `ApiUrl` from SAM, with no trailing slash
5. Deploy.
6. Open a guest link directly and refresh it. `spa_fallback` in `amplify.jsonc` makes `/e/...` and `/host/...` load the app instead of a 404.

Use the production address, https://potluck-pledge.amplify.app. Our preview deployment did not have the two variables, so it ran in mock mode and its events stayed in one browser.

Vite bakes `VITE_*` values into the build. If you change them, choose **Redeploy this version** (or trigger a new build). Saving the variable alone does not update the site.

The API allows any website origin, so the Amplify URL can call it.

Open the Amplify link on a phone. Create an event, claim from a second phone, and try to claim a full item.

## Split the work

Up to four people. Everyone should be able to explain the claim rule.

| Person | Owns | Done when |
| --- | --- | --- |
| 1. Frontend | Event page, claim buttons, host board, phone layout, Amplify deploy | A phone can open the Amplify link and claim an item |
| 2. Backend | Lambda routes, DynamoDB, the conditional claim. A good fit for Achyuth | A claim is saved, a full item returns 409, release frees the spot |
| 3. AWS and testing | The account, the budget alarm, SAM deploy, edge cases, this README | The stack is in `ap-southeast-2`, the alarm exists, `npm run check` passes |
| 4. Demo and writeup | Script, screen recording, YouTube upload, writeup, submission form, links opened signed out | Video is under 3:00, public or unlisted, and shows Amplify, Lambda, and the DynamoDB table |

With three people, merge roles 3 and 4. With two, one person takes frontend plus the demo, the other takes backend plus AWS.

Suggested order, from the team plan: get one claim saving and loading on Friday, connect the site and deploy it Friday evening, finish the full-item check and the host board Saturday morning. Freeze the MVP on Saturday afternoon. Do not start Cognito or email reminders before a friend outside the team can claim an item without help.

A three-minute video can follow this shape: the group-chat problem (0:00), the host creates an event and shows the link (0:20), two guests claim and a full item is refused (0:50), the host board (1:40), Amplify, Lambda, and the DynamoDB table with one sentence on the condition (2:05), what works today and one stretch idea (2:40). If the video does not show it, it does not count. Show the AWS console.

## Cost safety

New AWS accounts get up to $200 in credits. Set an alarm anyway, and look at the bill once a day.

1. Sign in as the account owner. Turn on MFA for the root user (account menu → **Security credentials**).
2. Create every project resource in **ap-southeast-2**. The budget itself is account-wide. You will not find it by switching the region dropdown. Open **Billing and Cost Management → Budgets → Create budget**.
3. Choose a monthly cost budget of **$5**. Add email alerts at **50%** and **100%**. Send them to the account owner.
4. Stay on Lambda, API Gateway, on-demand DynamoDB, Amplify Hosting, and (only if you add it later) Cognito. Do not create an EC2 instance, a NAT Gateway, or a provisioned database.
5. Do not put access keys in the repo. Lambda gets permission from its IAM role in `template.yaml`. `.env` and `samconfig.toml` are gitignored.
6. After the event, run `sam delete --stack-name potluck-pledge` and delete the Amplify app so nothing keeps running.

The SAM template uses on-demand billing, a 256 MB function with no provisioned concurrency, and no VPC.

## Stretch, left for the team

Hooks only. Search the repo for `TODO(stretch)`.

- Cognito user pool, so the host link is no longer the lock.
- EventBridge Scheduler and SNS (or SES), to remind the host about items that are still open the day before the event.
- A "Brought" tick on the day.
- Dietary tags: veg, Jain, no nuts.
- A Hindi language toggle.

Changing an item's quantity is not in the MVP. Delete the item and add it again. If you add an edit box, the update has to reject a quantity below `claimedCount`, or the counter and the list can disagree.

## AI tools used

List these in the hackathon writeup, and add any other tool the team uses before you submit.

- **Grok Build** — drafted the starting code: the SAM template, the Lambda and DynamoDB claim logic, the React screens, the tests, CI, and the first README.
- **Cursor Bugbot** — reviewed the first pull request and flagged claim, release and delete races, stale reads, and local `.env` loading.
- **Grok Build (Cursor cloud agent, Grok 4.7)** — fixed those findings and added the 5-second refresh, sharing, coverage summary, claim logs, the extra backend tests, and the Amplify Node 22 pin (PR #4). A later run tightened the Claude Code deny rules after Bugbot's review of PR #5.
- **Claude Code (Claude Opus 5.5 and Sonnet 5.5)** — wrote the team plan (`AGENTS.md`, `TASKS.md`, `docs/DEMO.md`), checked the local setup and `sam build`, reviewed PR #4, set the agent guardrails, tested the live API, fixed the 404 on shared links, built the redesign (PR #11) and the board tools (PR #12 and #13), and updated these docs. Achyuth ran every AWS deploy.
- **TODO(name the tool that made the dish photos)** — made the eighteen photos in `frontend/public/dishes`.

Libraries are the normal ones (React, Vite, motion, qrcode.react, the AWS SDK, SAM, DynamoDB Local). The claim rule and the screens were written for this repo. No code was copied from an older project.

## Learn more

- [Amplify Hosting](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started.html)
- [Lambda](https://docs.aws.amazon.com/lambda/latest/dg/getting-started.html)
- [HTTP API with DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GettingStarted.html)
- [DynamoDB condition expressions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html)
- [Cognito user pools](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-identity-pools.html)
- [EventBridge Scheduler](https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html)
- [SNS email](https://docs.aws.amazon.com/sns/latest/dg/sns-email-notifications.html)
- [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html) and the [AWS Free Tier](https://aws.amazon.com/free/)

## If something breaks

| What you see | What to check |
| --- | --- |
| Footer says mock, but you wanted the API | `frontend/.env.local` has `VITE_API_MODE=http`, and you restarted `npm run dev` |
| `npm run dev:api` cannot reach DynamoDB | `docker compose up -d`, then `curl http://127.0.0.1:8000` (a 400 from DynamoDB Local is fine) |
| Browser says failed to fetch | `VITE_API_URL` has no trailing slash, and `curl <ApiUrl>/health` returns `{"ok":true}` |
| Add item returns 401 | You are on the guest link. Open the host link |
| Claim returns 409 | The item is full. That is the rule, not a bug |
| Refresh on the Amplify site returns 404 | `spa_fallback` is missing from `amplify.jsonc` |
| Guest link works here and not on your phone | The link has `preview` in its address (mock mode), or the API URL was not baked into the Amplify build |
