# Kidd's ProWash – Speed-to-Lead + Lead Dashboard

**1. Auto-text.** When your lead source texts a new lead to your Quo number, the app
saves the lead and texts them from the same Quo line:

> Hey Victor, this is Chase from Kidd's ProWash. We got your information and we're working on your estimate now!

The text shows up in Quo like any other message, so your VA sees it and takes it from
there. Replies from customers and your VA's texts are ignored. Only new lead texts
from the lead source trigger it, and the same person is never texted twice within 24 hours.

**2. Lead dashboard.** Every lead is saved. Open a lead to set its status
(New → Contacted → Estimate sent → Won / Lost / Not a good fit), the estimate,
the final job price, why it was lost, and notes. The top of the dashboard shows:

- Leads, with today's count
- Close rate (won ÷ won + lost)
- Revenue won and average job size
- Open estimates: dollars waiting on a decision
- Auto-text success rate and how fast it went out
- Leads per day (won shown in green)
- Where leads end up: % in each status
- By service: leads, won, close rate and revenue for house wash, driveway, roof, and so on
- Why we lose jobs
- Needs follow-up: leads still New after 4 hours, Contacted with no estimate after 2 days,
  or Estimate sent with no decision after 3 days

Switch between Today, 7, 30, 90 days or All. Use **+ Add lead** for leads that came in
another way, like a phone call, and optionally send them the intro text. Leads are
sorted into a service automatically from what they asked for, and you can change it.

## The app

One web app, styled to match ReWash Club. What you see depends on who signs in:

| Login | Menu |
|---|---|
| **Owner** (DASHBOARD_PASSWORD) | Overview · Leads · Payouts · Settings |
| **VA** (set in Settings → Team) | Leads · Follow-ups · Settings (text wording only) |
| **Lead guy** (set in Settings → Team) | My pay · My leads |

- **Overview:** six tiles (revenue, you keep, close rate, average job, leads, won jobs) with change
  vs the period before; revenue by day/week/month; results by service; why jobs are lost; leads
  that need a follow-up. Tapping a tile opens the exact leads behind it.
- **Leads:** search, status chips with counts, a Filters sheet (status, service, date added,
  follow-up date, lost reason, source), sorting, saved views and spreadsheet export. Tap a lead to
  open it: Call / Text / Directions, status, follow-up date, estimate, job price, lost reason, the
  instant text that went out, notes, and a history of every change.
- **Follow-ups (VA):** overdue, today, upcoming and undated follow-ups.
- **Estimate follow-ups:** a lead marked Estimate sent gets up to 3 texts from your Quo line
  (1, 3 and 7 days after it was marked, by default). If they never reply, the lead moves to
  Follow up with a date 14 days out (or stays in Estimate sent, your choice in Settings).
- **Follow-up texts:** a lead marked Follow up gets up to 3 texts (on the follow-up date, then
  2 and 5 days later by default).
- Both kinds go out around 10 AM, only 9 AM–7 PM Eastern. They stop the moment the customer
  replies or the status changes. If someone texted the customer from Quo in the last day, the
  next text waits a day. Replies show at the top of Follow-ups as "Replied". Wording, days and
  on/off are in Settings → Follow-up texts.
- **Payouts:** lead guy pay week by week (Sun–Sat, paid the Sunday after) with Mark paid and
  Undo, plus monthly and yearly totals.
- **Settings:** instant text wording (with {first_name}, {service}, {company}), lead source
  numbers, Quo line connection and test, team logins and pay rates, and recent Quo activity.
- **Lead guy:** sees only his pay and his leads as first name + last initial, service, status,
  job price and what he earned. Phone numbers, addresses, notes and messages never leave the
  server for his login.

Pay rules: $5 for every lead he sends that we don't win (counted the week it comes in). For a Won
job he gets 12% of the job price instead, counted the week of the job date (a Won job with no job
date isn't paid until one is set). Leads added by hand count only if
"Came from the lead guy" is checked.

## What the lead text must look like

```
Name: Victor Teasley
Phone: +1 404-602-2399
Address: 1332 Elmswood Glen Way, Lawrenceville, GA 30045
(anything after the Address line is saved as what they want)
```

## Setup (about 15 minutes)

### 1. Get your Quo API key
In Quo: **Settings → API → Generate API key**. Copy it.

### 2. Put the app online
Any Node host works. Render is the easiest:
1. Put this folder in a GitHub repo.
2. On render.com: **New → Web Service**, pick the repo.
3. Build command: `npm install`  ·  Start command: `npm start`
4. Instance type: **Starter** (about $7/month). Free instances sleep and can miss leads.
5. **Add a persistent disk** (Advanced → Add Disk), mount path `/var/data`, 1 GB
   (about $0.25/month). Without it, your leads are wiped every time the app restarts.
6. Add these environment variables:

| Name | Value |
|---|---|
| `QUO_API_KEY` | your key from step 1 |
| `QUO_PHONE_NUMBER_ID` | filled in at step 3 |
| `QUO_WEBHOOK_KEY` | filled in at step 3 |
| `LEAD_SOURCE_NUMBER` | the number that texts you leads, e.g. `+14045551234` |
| `DASHBOARD_PASSWORD` | the password you and your VA use to sign in |
| `DATA_FILE` | `/var/data/leads.json` |

### 3. Connect Quo to the app
On your computer, in this folder:

```bash
npm install
# Find your Quo line's ID (starts with PN):
QUO_API_KEY=your_key npm run create-webhook
# Then create the webhook:
QUO_API_KEY=your_key QUO_PHONE_NUMBER_ID=PNxxxx APP_URL=https://your-app.onrender.com npm run create-webhook
```

Copy the `PN…` ID into `QUO_PHONE_NUMBER_ID` and the signing key from the response
into `QUO_WEBHOOK_KEY` on Render, then redeploy.

### 4. Test it
Have a test lead sent in the format above from your lead source, then open
`https://your-app.onrender.com` and sign in. It should be listed with "Intro text sent".

## Notes
- Your Quo number must be registered for business texting (A2P 10DLC), which it already
  is if your VA texts customers from it. If a text fails, the lead shows why.
- The dashboard works on phones, so your VA can update leads from hers.
- Quo's webhook API is in open beta. If Quo changes it, `senderOf` in `server.js` is
  the place to look.
- Leads are saved in one JSON file (`DATA_FILE`). Download it from Render now and then
  as a backup.
