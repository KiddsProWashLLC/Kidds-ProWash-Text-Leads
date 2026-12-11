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

## CEO dashboard

- **Overview:** revenue, what you keep after paying the lead guy, what he's paid, close rate, leads,
  jobs closed, average job, open estimates, revenue per lead, cost per job, days to close, charts,
  funnel, lost reasons, results by service, lead guy return, and follow-ups. Pick any period
  (this week, last month, this year, custom). Arrows compare with the period before.
- **Leads:** every lead, filtered by status (open, won, lost…), service, source, received or closed
  date, and search; sort by date, price or name; export to CSV.
- **Payouts:** lead guy pay week by week (Sun–Sat, paid the Sunday after), ready-to-pay weeks with a
  Mark paid button, monthly and yearly totals, CSV export, and his settings ($ per lead, commission %,
  his login password).

## Lead guy login

Set his password on the Payouts tab. He signs in at the same address with his own password and only
sees his page: this Sunday's payout so far, anything not paid yet, paid this month and year, weekly
and monthly history, and his leads (name, service, status, job price, what he earned). He can't see
customer phone numbers, addresses or notes, and can't change anything.

Pay rules: $5 for every lead he sends (counted the week it comes in) + 12% of the job price for every
job marked Won (counted the week it's marked Won). Leads you add by hand only count if
"Came from the lead guy" is checked.

## Settings page

Tap **Settings** on the dashboard to connect your Quo line with one tap, send a test,
and edit the intro text (with a live preview). Changes apply to the next lead.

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
