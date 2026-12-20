# Demo video script: Potluck Pledge (≤ 3:00)

Target length **2:45**. That leaves 15 s of slack under the 3:00 limit. If a take runs long, cut from shot 6, never from shot 7.

The judges look for three AWS services on screen: **Amplify** (the site), **API Gateway + Lambda** (the rule runs here), **DynamoDB** (the row that proves it). If the video does not show it, it does not count.

## Before you hit record (do this 30 min ahead)

- [ ] https://potluck-pledge.amplify.app loads on both phones and on the laptop. The footer (scroll to the bottom) shows the AWS API URL, **not** "mock". Never record on an address with `preview` in it.
- [ ] A fresh demo event is ready to create (do not reuse a messy one). Event name: **"New Year's Eve on the terrace"**, date **2026-12-31**, host **Achyuth**.
- [ ] **Keep the host link private.** It is in the address bar of the host board and in the "Host link" box, and anyone who reads it can change that potluck. Record with the address bar hidden (F11), and blur or crop the box. Use one potluck for the video only.
- [ ] Add the three items in shot 2 by hand. The starter menus work too, but they add 7 items, and the counts in shots 3 to 6 would no longer match.
- [ ] Two guest phones (or two browser windows side by side, one normal and one incognito): **Priya** and **Rahul**.
- [ ] AWS console tabs open in **ap-southeast-2** (Sydney), logged in, zoomed to 125%:
  1. Amplify → the app → the latest deployment (green "Succeeded").
  2. API Gateway → `potluck-pledge` HttpApi → Routes.
  3. Lambda → the `ApiFunction` → Code or Monitor tab. If S4 is done, CloudWatch Logs with the `"evt":"claim"` lines.
  4. DynamoDB → Tables → `potluck-pledge` → Explore items.
- [ ] Hide the account ID (console top right) and close unrelated tabs and bookmarks. Turn on Do Not Disturb.
- [ ] Screen recorder at 1080p. Mic tested. One person talks, one person drives.
- [ ] Never show an `.env` file, a terminal with keys, `~/.aws`, or the account ID.

## Shot list

| # | Time | On screen | Say (roughly) |
| --- | --- | --- | --- |
| 1 | 0:00 to 0:20 | A fake WhatsApp group: "I'll bring cake!" ×3, nobody on plates. Then the Potluck Pledge home page on a phone: "One list. No doubles." with the dishes circling. Hold it for 3 s. No need to scroll the whole page. | "Every winter potluck has the same group chat. Three cakes, no plates, no chairs. Potluck Pledge fixes that with one shared list where each item can only be claimed as many times as it's needed." |
| 2 | 0:20 to 0:50 | Laptop. Fill in **Create a potluck** on the home page → **Create event** → host board. Add **Cake ×1**, **Paper plates ×2**, **Speaker ×1**. Point at **Share on WhatsApp**, then open **QR code**. Do not show the host link. | "The host creates the event and lists what's needed, with quantities. They get two links: a guest link for the group, as a message or a QR code, and a private host link. No sign-up for anyone." |
| 3 | 0:50 to 1:20 | Phone A (Priya) scans the QR code, types her name and taps **I'll bring this** on **Cake**. Cake moves to Covered and the card says "It's yours. The host can see it now." Then claims one **Paper plates**. | "Priya scans the code, types her name, and taps 'I'll bring this'. The cake is taken. Plates need two, so one spot is still open." |
| 4 | 1:20 to 1:45 | Phone B (Rahul) taps **Try to claim** on Cake → banner: "This item is already fully claimed." The Cake card says "This one is full. Pick something still needed." | "Rahul also wants to bring cake. The app refuses him, and not because the button was hidden. The server said no." |
| 5 | 1:45 to 2:00 | Host board on the laptop (it refreshes by itself within about 5 seconds). The top reads **2 of 4 spots covered**. Still needed: Paper plates (1 of 2) and Speaker. Covered: Cake, with Priya's name. | "The host sees exactly what's covered and what's still missing." |
| 6 | 2:00 to 2:35 | **AWS console.** (a) Amplify app, deployed from GitHub, 4 s. (b) API Gateway routes list, 4 s. (c) Lambda function (and the CloudWatch "refused" log line if S4 is done), 6 s. (d) DynamoDB `potluck-pledge` → Explore items → the Cake item row with `claimedCount = 1`, `quantity = 1`, and the claim row. Zoom in on it. | "The site is on Amplify. Every tap goes through API Gateway to one Lambda function. The claim is a DynamoDB transaction: add one to claimedCount **only if** claimedCount is below quantity, and save the claim row. If two people tap the last slot at the same moment, DynamoDB commits one and cancels the other. That's why Rahul got refused. It's all serverless and on-demand." |
| 7 | 2:35 to 2:50 | Back to the phone, guest page full screen. Repo URL and team names on a title card. | "Potluck Pledge: one link, no doubles. Next we'd add host login with Cognito and a reminder the day before. Thanks for watching." |

## Backup plan

- If the live claim fails mid-take, stop and re-record that shot. Do not narrate over an error.
- If the console is slow, record shot 6 separately and splice it in.
- Keep the first full take that works, even if it is not perfect. It is the fallback for Sunday evening.

## After recording

- [ ] Length < 3:00 (check the uploaded file, not the editor).
- [ ] Upload to YouTube as **Unlisted** (or Public). Title: "Potluck Pledge | WeMakeDevs Winter Hacks (AWS)".
- [ ] Open the link in an incognito window. It plays, and the audio is fine.
- [ ] Paste the link into `docs/WRITEUP.md` and the README.
