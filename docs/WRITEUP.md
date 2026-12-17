# Potluck Pledge

> One link. No doubles. A shared potluck list where every item can only be claimed as many times as it's needed, enforced by DynamoDB, not by hope.

- **Live app:** TODO(Amplify URL)
- **Demo video (≤ 3 min):** TODO(YouTube link)
- **Repo:** https://github.com/Achyuth777/potluck-pledge
- **Team:** TODO(names + roles)

## The problem

TODO (3 to 4 sentences). Draft:
Winter is potluck season: Christmas, New Year, Lohri, Pongal, office parties, housing-society get-togethers. They are planned in a group chat. Three people promise cake, nobody brings plates, and the host scrolls 200 messages the night before to work out what is missing. Shared spreadsheets need sign-ins and still let two people write "cake" in the same cell.

## Who it's for

TODO. Draft:
- **Hosts** who want one place that shows what is covered and what is still needed.
- **Guests** who want to tap once, without an app or an account, and know their dish is counted.
- Families, friend groups, office teams, RWAs/housing societies, college hostels.

## What it does

TODO (keep it to what actually works on the live link):
1. The host creates an event (name, date) and lists items with quantities: dishes, snacks, supplies.
2. The host gets a guest link to share and a private host link.
3. Guests type a name and claim an item. They can release their own claim.
4. A full item can't be claimed again, even if two phones tap at the same moment.
5. The host board splits **Still needed** and **Covered**.

## How we built it

TODO: tighten once deployed. Draft:
- **Frontend:** React + Vite + TypeScript, phone-first, no login.
- **API:** one Node.js 22 Lambda (TypeScript, bundled with esbuild) behind an API Gateway HTTP API, defined in AWS SAM.
- **Data:** a single DynamoDB table (`pk` = event, `sk` = META / ITEM# / CLAIM#), on-demand.
- **The core rule:** a claim is a `TransactWriteItems` with two writes: increment `claimedCount` **only if** `claimedCount < quantity`, and put the claim row. DynamoDB commits both or neither, so the last slot can't be taken twice. A test fires two claims at once for the last slot and expects exactly one `201` and one `409`.
- **Local dev without AWS:** a mock API in the browser, plus DynamoDB Local in Docker for the real handler.
- **CI:** GitHub Actions runs lint, typecheck, and tests (backend against DynamoDB Local).

## Where AWS fits

| Service | Role |
| --- | --- |
| AWS Amplify Hosting | Builds the React app from GitHub and serves it on a public URL (with an SPA rewrite for deep links) |
| Amazon API Gateway (HTTP API) | Public HTTPS endpoint, CORS, routes |
| AWS Lambda (Node.js 22) | Validation, the host-link check, and the claim/release logic |
| Amazon DynamoDB (on-demand) | Events, items, claims. Conditional transactions enforce "no doubles" |
| AWS SAM / CloudFormation | The whole backend as code in `template.yaml` |
| Amazon CloudWatch Logs | Lambda logs (claim accepted/refused) |

Region: ap-south-1 (Mumbai). No servers, no VPC, no NAT Gateway. Cost: TODO (expected ≈ $0 on the free tier; quote the actual bill on Sunday).

## Challenges

TODO: real ones from the weekend (for example SPA rewrites on Amplify, the SAM esbuild handler path, CORS, the race-condition test).

## What we learned

TODO

## AI tools used

Keep this list current. Every teammate adds what they used, the day they use it.

| Tool | Who | What it did |
| --- | --- | --- |
| Grok Build | TODO | Drafted the starter: SAM template, Lambda + DynamoDB claim logic, React screens, tests, CI, README |
| Claude Code (Claude Opus 5.5) | TODO | Read the repo and wrote the team plan: `AGENTS.md`, `TASKS.md`, `docs/DEMO.md`, this writeup skeleton |
| Cursor | TODO | TODO, or remove if unused |
| TODO | | |

All code was written for this hackathon. Libraries used are the usual ones (React, Vite, AWS SDK v3, SAM, DynamoDB Local). No code was copied from older projects.

## What's next

- Host login with Amazon Cognito instead of the secret host link.
- A reminder to the host the day before, about items that are still open (EventBridge Scheduler + SNS).
- "Brought it" tick on the day, dietary tags (veg, Jain, no nuts), a Hindi toggle.
- Edit quantities safely (never below what's already claimed).
