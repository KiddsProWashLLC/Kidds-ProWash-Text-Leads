// Kidd's ProWash – speed-to-lead auto-texter + lead dashboard for Quo (formerly OpenPhone)
// Quo calls this app when a text arrives on your number. If it's from your lead
// source, the app saves the lead and texts them from the same Quo line.

import express from "express";
import { Webhook } from "svix";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const {
  QUO_API_KEY,            // Quo > Settings > API
  QUO_WEBHOOK_KEY,        // signing key Quo gives you when the webhook is created
  QUO_PHONE_NUMBER_ID,    // your Quo line's ID, starts with PN
  LEAD_SOURCE_NUMBER,     // the number that texts you leads, e.g. +14045551234
  DASHBOARD_PASSWORD,     // password for the dashboard
  PORT = 3000,
} = process.env;

const MESSAGE_TEMPLATE =
  process.env.MESSAGE_TEMPLATE ||
  "Hey {firstName}, this is Chase from Kidd's ProWash. We got your information and we're working on your estimate now!";

const DATA_FILE = process.env.DATA_FILE || process.env.LOG_FILE || "./leads.json";
const QUO_API = process.env.QUO_API_BASE || "https://api.quo.com";
const QUO_VERSION = "2026-03-30";

export const STAGES = ["new", "contacted", "quoted", "won", "lost", "bad_fit"];
export const SERVICES = ["House wash", "Driveway / concrete", "Roof", "Deck / fence", "Gutters", "Windows", "Commercial", "Other"];
export const LOST_REASONS = ["Price too high", "Went with someone else", "Stopped responding", "Not ready yet", "Outside service area", "Other"];

// ---------- lead parsing ----------
export function toE164(raw) {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits.startsWith("1")) return "+" + digits;
  return null;
}

export function guessService(text = "") {
  const t = text.toLowerCase();
  if (/commercial|storefront|parking lot|business|restaurant|apartment/.test(t)) return "Commercial";
  if (/roof|shingle/.test(t)) return "Roof";
  if (/gutter/.test(t)) return "Gutters";
  if (/window/.test(t)) return "Windows";
  if (/deck|fence|pergola/.test(t)) return "Deck / fence";
  if (/driveway|concrete|sidewalk|walkway|patio|paver|stain|dumpster|oil|pool deck/.test(t)) return "Driveway / concrete";
  if (/house|home|siding|soft wash|brick|vinyl|exterior/.test(t)) return "House wash";
  return "Other";
}

export function parseLead(text) {
  const field = (label) => {
    const m = text.match(new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, "im"));
    return m ? m[1].trim() : null;
  };
  const name = field("Name");
  const phone = toE164(field("Phone"));
  if (!name || !phone) return null;

  const address = field("Address");
  const after = text.split(/^\s*Address\s*:.*$/im)[1];
  const request = after ? after.trim() : null;
  const firstName = name.split(/\s+/)[0];
  return { name, firstName, phone, address, request, service: guessService(request || "") };
}

// ---------- storage (one JSON file, written atomically) ----------
let leads = [];
function load() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    // Upgrade entries from the first version of the app (a simple send log).
    leads = raw
      .filter((e) => !String(e.status || "").startsWith("skipped"))
      .map((e) => (e.id ? e : {
        id: crypto.randomUUID(),
        createdAt: e.at,
        name: e.name, firstName: e.firstName, phone: e.phone, address: e.address, request: e.request,
        service: guessService(e.request || ""),
        source: "auto",
        text: { status: e.status, error: e.error || null, at: e.at },
        stage: "new", stageChangedAt: e.at,
        quote: null, wonAmount: null, lostReason: null, notes: "",
      }));
  } catch { leads = []; }
}
function save() {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(leads, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
load();

function newLead(fields, source) {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    name: fields.name || "", firstName: (fields.name || "").split(/\s+/)[0],
    phone: fields.phone || null, address: fields.address || "", request: fields.request || "",
    service: SERVICES.includes(fields.service) ? fields.service : guessService(fields.request || ""),
    source,
    text: null,
    stage: STAGES.includes(fields.stage) ? fields.stage : "new", stageChangedAt: now,
    quote: num(fields.quote), wonAmount: num(fields.wonAmount), lostReason: null, notes: fields.notes || "",
  };
}
function num(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

// ---------- Quo ----------
async function sendText(to, content) {
  const res = await fetch(`${QUO_API}/messages`, {
    method: "POST",
    headers: { Authorization: QUO_API_KEY, "Content-Type": "application/json", "Quo-Api-Version": QUO_VERSION },
    body: JSON.stringify({ content, from: QUO_PHONE_NUMBER_ID, to: [to] }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.title || ""}: ${body.message || ""}`);
  return body.data;
}

async function textLead(lead) {
  const message = MESSAGE_TEMPLATE.replaceAll("{firstName}", lead.firstName || "there");
  try {
    await sendText(lead.phone, message);
    lead.text = { status: "sent", message, at: new Date().toISOString() };
  } catch (err) {
    lead.text = { status: "failed", error: err.message, at: new Date().toISOString() };
  }
}

// Quo's payload shape for the sender may vary; check the likely spots.
function senderOf(event) {
  const d = event?.data || {};
  return (
    d.resource?.from ||
    d.context?.from ||
    d.context?.participantPhoneNumber ||
    d.context?.participants?.find?.((p) => p !== d.context?.phoneNumber) ||
    null
  );
}

// ---------- app ----------
const app = express();
app.set("trust proxy", 1);
const seenDeliveries = new Set();

app.post("/webhooks/quo", express.raw({ type: "application/json" }), async (req, res) => {
  let event;
  try {
    event = new Webhook(QUO_WEBHOOK_KEY).verify(req.body, {
      "webhook-id": req.header("webhook-id"),
      "webhook-timestamp": req.header("webhook-timestamp"),
      "webhook-signature": req.header("webhook-signature"),
    });
  } catch {
    return res.status(401).send("bad signature");
  }
  res.status(200).end(); // acknowledge right away so Quo doesn't retry

  const deliveryId = req.header("webhook-id");
  if (seenDeliveries.has(deliveryId)) return;
  seenDeliveries.add(deliveryId);

  if (event.type !== "message.received") return;
  const sender = toE164(senderOf(event) || "");
  if (LEAD_SOURCE_NUMBER && sender && sender !== toE164(LEAD_SOURCE_NUMBER)) return;

  const parsed = parseLead(event.data?.resource?.text || "");
  if (!parsed) return;

  // Same person again within 24h: don't create a duplicate or text them twice.
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  if (leads.some((l) => l.phone === parsed.phone && Date.parse(l.createdAt) > dayAgo)) {
    console.log(`[lead] ${parsed.name} ${parsed.phone} -> duplicate within 24h, skipped`);
    return;
  }

  const lead = newLead(parsed, "auto");
  leads.unshift(lead);
  save();
  await textLead(lead);
  save();
  console.log(`[lead] ${lead.name} ${lead.phone} -> ${lead.text.status}`);
});

// ----- dashboard login -----
const authToken = DASHBOARD_PASSWORD
  ? crypto.createHmac("sha256", "kpw-dashboard").update(DASHBOARD_PASSWORD).digest("hex")
  : null;
const isAuthed = (req) => !!authToken && (req.headers.cookie || "").split(/;\s*/).includes(`kpw_auth=${authToken}`);

const loginPage = (msg = "") => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Kidd's ProWash Leads</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f7fb;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}
form{background:#fff;padding:28px;border-radius:14px;box-shadow:0 1px 3px rgba(15,23,42,.08);width:min(320px,calc(100vw - 32px));box-sizing:border-box}
h1{font-size:18px;margin:0 0 4px}p{margin:0 0 18px;color:#64748b;font-size:14px}
input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;margin-bottom:12px}
button{width:100%;padding:11px;border:0;border-radius:8px;background:#0b6bcb;color:#fff;font-size:15px;font-weight:600;cursor:pointer}
.err{color:#b42318;font-size:13px;margin:-4px 0 12px}</style>
<form method="post" action="/login"><h1>Kidd's ProWash</h1><p>Lead dashboard</p>
${msg ? `<div class="err">${msg}</div>` : ""}
<input type="password" name="password" placeholder="Password" autofocus required><button>Sign in</button></form></html>`;

app.get("/login", (req, res) => res.send(loginPage(authToken ? "" : "Set DASHBOARD_PASSWORD on your host to sign in.")));
app.post("/login", express.urlencoded({ extended: false }), (req, res) => {
  if (!authToken || req.body.password !== DASHBOARD_PASSWORD) return res.status(401).send(loginPage("Wrong password."));
  const secure = req.secure ? "; Secure" : "";
  res.setHeader("Set-Cookie", `kpw_auth=${authToken}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 90}${secure}`);
  res.redirect("/");
});
app.get("/logout", (req, res) => {
  res.setHeader("Set-Cookie", "kpw_auth=; Path=/; Max-Age=0");
  res.redirect("/login");
});

const requireAuth = (req, res, next) => {
  if (isAuthed(req)) return next();
  if (req.path.startsWith("/api/")) return res.status(401).json({ error: "Sign in again" });
  res.redirect("/login");
};

app.get("/", requireAuth, (req, res) => res.sendFile(path.join(__dirname, "public", "dashboard.html")));

app.get("/api/leads", requireAuth, (req, res) => {
  res.json({ leads, stages: STAGES, services: SERVICES, lostReasons: LOST_REASONS });
});

app.post("/api/leads", requireAuth, express.json(), async (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: "Name is required" });
  const phone = b.phone ? toE164(b.phone) : null;
  if (b.phone && !phone) return res.status(400).json({ error: "That phone number doesn't look right" });
  const lead = newLead({ ...b, phone }, "manual");
  leads.unshift(lead);
  if (b.sendText && phone) await textLead(lead);
  save();
  res.json(lead);
});

app.patch("/api/leads/:id", requireAuth, express.json(), (req, res) => {
  const lead = leads.find((l) => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: "Lead not found" });
  const b = req.body || {};
  if ("stage" in b && STAGES.includes(b.stage) && b.stage !== lead.stage) {
    lead.stage = b.stage;
    lead.stageChangedAt = new Date().toISOString();
  }
  if ("service" in b && SERVICES.includes(b.service)) lead.service = b.service;
  if ("quote" in b) lead.quote = num(b.quote);
  if ("wonAmount" in b) lead.wonAmount = num(b.wonAmount);
  if ("lostReason" in b) lead.lostReason = LOST_REASONS.includes(b.lostReason) ? b.lostReason : null;
  if ("notes" in b) lead.notes = String(b.notes).slice(0, 5000);
  for (const f of ["name", "address", "request"]) if (f in b) lead[f] = String(b[f]).slice(0, 2000);
  if ("name" in b) lead.firstName = lead.name.split(/\s+/)[0];
  if ("phone" in b) { const p = toE164(b.phone); if (p) lead.phone = p; }
  lead.updatedAt = new Date().toISOString();
  save();
  res.json(lead);
});

app.delete("/api/leads/:id", requireAuth, (req, res) => {
  const i = leads.findIndex((l) => l.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: "Lead not found" });
  leads.splice(i, 1);
  save();
  res.json({ ok: true });
});

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => console.log(`Listening on ${PORT}`));
}
