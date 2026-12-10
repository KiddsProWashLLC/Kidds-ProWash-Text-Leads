// One-time setup: tells Quo to send incoming texts on your line to this app.
// Usage: QUO_API_KEY=... QUO_PHONE_NUMBER_ID=PN... APP_URL=https://your-app.onrender.com npm run create-webhook
const { QUO_API_KEY, QUO_PHONE_NUMBER_ID, APP_URL } = process.env;
const headers = {
  Authorization: QUO_API_KEY,
  "Content-Type": "application/json",
  "Quo-Api-Version": "2026-03-30",
};

if (!QUO_PHONE_NUMBER_ID) {
  // Help find the PN id if it isn't known yet.
  const r = await fetch("https://api.quo.com/phone-numbers", { headers });
  console.log("Your Quo numbers:\n", JSON.stringify(await r.json(), null, 2));
  console.log("\nCopy the id (starts with PN) of the line that receives leads and run again.");
  process.exit(0);
}

const res = await fetch("https://api.quo.com/webhooks", {
  method: "POST",
  headers,
  body: JSON.stringify({
    url: `${APP_URL.replace(/\/$/, "")}/webhooks/quo`,
    events: ["message.received"],
    resourceIds: [QUO_PHONE_NUMBER_ID],
    label: "Kidd's ProWash speed-to-lead",
  }),
});
console.log(res.status, JSON.stringify(await res.json(), null, 2));
console.log("\nCopy the signing key from the response into QUO_WEBHOOK_KEY on your host.");
