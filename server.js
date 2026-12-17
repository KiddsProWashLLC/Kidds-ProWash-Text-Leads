// Kidd's ProWash – speed-to-lead auto-texter + lead dashboard for Quo (formerly OpenPhone)
// Quo calls this app when a text arrives on your number. If it's from your lead
// source, the app saves the lead and texts them from the same Quo line.

// Pay weeks, "this month" and so on are counted in Eastern time.
process.env.TZ = process.env.TZ || "America/New_York";

import express from "express";
import { Webhook } from "svix";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { DEFAULT_PAY, computeWeeks, snapshotWeek, leadEarning, round2, ymd, fromYmd } from "./pay.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const {
  QUO_API_KEY,            // Quo > Settings > API
  QUO_WEBHOOK_KEY,        // signing key Quo gives you when the webhook is created
  QUO_PHONE_NUMBER_ID,    // your Quo line's ID, starts with PN
  LEAD_SOURCE_NUMBER,     // the number that texts you leads, e.g. +14045551234
  DASHBOARD_PASSWORD,     // password for the dashboard
  PORT = 3000,
} = process.env;

const DEFAULT_MESSAGE =
  process.env.MESSAGE_TEMPLATE ||
  "Hey {firstName}, this is Chase from Kidd's ProWash. We got your information and we're working on your estimate now!";

const DATA_FILE = process.env.DATA_FILE || process.env.LOG_FILE || "./leads.json";
const QUO_API = process.env.QUO_API_BASE || "https://api.quo.com";
const QUO_VERSION = "2026-03-30";

// Quo connection saved by the /setup page (stored next to the leads file).
// Environment variables, if set, take priority.
const CONFIG_FILE = path.join(path.dirname(DATA_FILE), "quo-connection.json");
let quoConfig = {};
try { quoConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch {}
const phoneNumberId = () => QUO_PHONE_NUMBER_ID || quoConfig.phoneNumberId;
const webhookKey = () => QUO_WEBHOOK_KEY || quoConfig.webhookKey;
const messageTemplate = () => quoConfig.messageTemplate || DEFAULT_MESSAGE;
// Numbers that text us leads. Set on the Settings page; LEAD_SOURCE_NUMBER is the starting value.
// Empty list = accept leads from any number.
const leadSources = () => Array.isArray(quoConfig.leadSources)
  ? quoConfig.leadSources
  : (LEAD_SOURCE_NUMBER && toE164(LEAD_SOURCE_NUMBER) ? [toE164(LEAD_SOURCE_NUMBER)] : []);
const paySettings = () => ({ ...DEFAULT_PAY, ...(quoConfig.pay || {}) });
function saveConfig() {
  fs.writeFileSync(CONFIG_FILE + ".tmp", JSON.stringify(quoConfig, null, 2));
  fs.renameSync(CONFIG_FILE + ".tmp", CONFIG_FILE);
}

export const STAGES = ["new", "contacted", "quoted", "follow_up", "won", "lost", "bad_fit"];
export const SERVICES = ["House wash", "Driveway / concrete", "Roof", "Deck / fence", "Gutters", "Windows", "Lights", "Commercial", "Other"];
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
  if (/govee|christmas light|holiday light|permanent light|lights? install|led light|\blights\b/.test(t)) return "Lights";
  if (/roof|shingle/.test(t)) return "Roof";
  if (/gutter/.test(t)) return "Gutters";
  if (/window/.test(t)) return "Windows";
  if (/deck|fence|pergola/.test(t)) return "Deck / fence";
  if (/driveway|concrete|sidewalk|walkway|patio|paver|stain|dumpster|oil|pool deck/.test(t)) return "Driveway / concrete";
  if (/house|home|siding|soft wash|brick|vinyl|exterior/.test(t)) return "House wash";
  return "Other";
}

// Layout 1 (labeled):          Layout 2 (unlabeled):
//   Name: Victor Teasley          NEW LEAD:
//   Phone: +1 404-602-2399        Juan wants 200ft of lights installed...
//   Address: 1332 Elmswood...     Give them a call to set up the estimate.
//   <what they want>              303 Lane Drive, Winder, GA 30680
//                                 Juan Madiedo
//                                 (678) 227-1234
export function parseLead(text) {
  return parseLabeled(text) || parseUnlabeled(text);
}

function parseLabeled(text) {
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
  return finish({ name, phone, address, request });
}

const PHONE_LINE = /^\+?1?[\s.-]*\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}$/;
const ADDRESS_LINE = /^\d+\s+\S.*|.*\b[A-Z]{2}\s+\d{5}(-\d{4})?\b.*/;
const HEADER_LINE = /^(new\s+)?lead\s*[:!.-]*\s*$/i;
const INSTRUCTION_LINE = /^(give them a call|call them|please call|reply|respond)\b/i;

function parseUnlabeled(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  // Must look like a lead notification, not a customer chatting.
  if (!lines.length || !/\b(new\s+)?lead\b/i.test(lines[0])) return null;
  const phoneIdx = lines.map((l, i) => (PHONE_LINE.test(l) && toE164(l) ? i : -1)).filter((i) => i >= 0).pop();
  if (phoneIdx === undefined) return null;
  const phone = toE164(lines[phoneIdx]);

  // Name: the closest line above the phone that is just a few words with no digits.
  let nameIdx = -1;
  for (let i = phoneIdx - 1; i >= 0; i--) {
    const l = lines[i];
    if (!/\d/.test(l) && /^[\p{L}'.\- ]+$/u.test(l) && l.split(/\s+/).length <= 5 && !HEADER_LINE.test(l)) { nameIdx = i; break; }
  }
  if (nameIdx === -1) return null;
  const name = lines[nameIdx];

  let addressIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (i !== phoneIdx && i !== nameIdx && ADDRESS_LINE.test(lines[i]) && /\d/.test(lines[i])) addressIdx = i;
  }
  const address = addressIdx >= 0 ? lines[addressIdx] : null;
  const request = lines
    .filter((l, i) => i !== phoneIdx && i !== nameIdx && i !== addressIdx && !HEADER_LINE.test(l) && !INSTRUCTION_LINE.test(l))
    .map((l) => l.replace(/^(new\s+)?lead\s*:\s*/i, ""))
    .join("\n").trim() || null;
  return finish({ name, phone, address, request });
}

function finish({ name, phone, address, request }) {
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
      }))
      .map((l) => ({
        ...l,
        fromLeadGuy: l.fromLeadGuy ?? l.source === "auto",
        closedAt: l.stage === "won" ? (l.closedAt || l.stageChangedAt || l.createdAt) : null,
      }));
  } catch { leads = []; }
}

// Lead guy payments we've marked as sent (one per pay week).
const PAYOUTS_FILE = path.join(path.dirname(DATA_FILE), "payouts.json");
let payouts = [];
try { payouts = JSON.parse(fs.readFileSync(PAYOUTS_FILE, "utf8")); } catch {}
function savePayouts() {
  fs.writeFileSync(PAYOUTS_FILE + ".tmp", JSON.stringify(payouts, null, 2));
  fs.renameSync(PAYOUTS_FILE + ".tmp", PAYOUTS_FILE);
}
function save() {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(leads, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}
load();

function newLead(fields, source) {
  const now = new Date().toISOString();
  const stage = STAGES.includes(fields.stage) ? fields.stage : "new";
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    name: fields.name || "", firstName: (fields.name || "").split(/\s+/)[0],
    phone: fields.phone || null, address: fields.address || "", request: fields.request || "",
    service: SERVICES.includes(fields.service) ? fields.service : guessService(fields.request || ""),
    source,
    text: null,
    stage, stageChangedAt: now,
    closedAt: stage === "won" ? (dateToIso(fields.closedAt) || now) : null,
    followUpAt: stage === "follow_up" ? dateToIso(fields.followUpAt) : null,
    fromLeadGuy: source === "auto" ? true : !!fields.fromLeadGuy,
    quote: num(fields.quote), wonAmount: num(fields.wonAmount),
    lostReason: LOST_REASONS.includes(fields.lostReason) ? fields.lostReason : null, notes: fields.notes || "",
  };
}
// "2026-12-11" from a date box -> noon that day, Eastern
function dateToIso(v) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return null;
  const d = fromYmd(v); d.setHours(12, 0, 0, 0);
  return d.toISOString();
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
    body: JSON.stringify({ content, from: phoneNumberId(), to: [to] }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${body.title || ""}: ${body.message || ""}`);
  return body.data;
}

async function textLead(lead) {
  const message = messageTemplate().replaceAll("{firstName}", lead.firstName || "there");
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
const webhookStatus = { lastReceivedAt: null, lastRejectedAt: null };

// Activity log: every message Quo sends this app, and what the app did with it.
const ACTIVITY_FILE = path.join(path.dirname(DATA_FILE), "quo-activity.json");
let activity = [];
try { activity = JSON.parse(fs.readFileSync(ACTIVITY_FILE, "utf8")); } catch {}
function logActivity(entry) {
  activity.unshift({ at: new Date().toISOString(), ...entry });
  activity = activity.slice(0, 50);
  try { fs.writeFileSync(ACTIVITY_FILE, JSON.stringify(activity, null, 2)); } catch {}
  console.log(`[quo] ${entry.result}${entry.from ? " from " + entry.from : ""}`);
}

app.post("/webhooks/quo", express.raw({ type: "*/*" }), async (req, res) => {
  let event;
  try {
    if (!webhookKey()) throw new Error("not connected");
    event = new Webhook(webhookKey()).verify(req.body, {
      "webhook-id": req.header("webhook-id"),
      "webhook-timestamp": req.header("webhook-timestamp"),
      "webhook-signature": req.header("webhook-signature"),
    });
  } catch (err) {
    webhookStatus.lastRejectedAt = new Date().toISOString();
    const sigHeaders = Object.keys(req.headers).filter((h) => /sig|webhook|openphone|quo|svix/i.test(h)).join(", ") || "none";
    logActivity({ result: `Rejected: couldn't verify it came from Quo (${err.message}; headers: ${sigHeaders})`, ok: false });
    return res.status(401).send("bad signature");
  }
  webhookStatus.lastReceivedAt = new Date().toISOString();
  res.status(200).end(); // acknowledge right away so Quo doesn't retry

  const deliveryId = req.header("webhook-id");
  if (seenDeliveries.has(deliveryId)) return;
  seenDeliveries.add(deliveryId);

  const rawText = event.data?.resource?.text ?? event.data?.object?.text ?? event.data?.object?.body ?? "";
  const sender = toE164(senderOf(event) || "");
  const base = { from: sender || senderOf(event) || "unknown", text: String(rawText).slice(0, 160) };

  if (event.type !== "message.received") return logActivity({ ...base, result: `Ignored: event type ${event.type}`, ok: true });
  const sources = leadSources();
  if (sources.length && sender && !sources.includes(sender)) {
    return logActivity({ ...base, result: "Ignored: not from the lead source number", ok: true });
  }

  const parsed = parseLead(String(rawText));
  if (!parsed) return logActivity({ ...base, result: "Ignored: no Name and Phone lines found", ok: !sources.includes(sender) });

  // Same person again within 24h: don't create a duplicate or text them twice.
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  if (leads.some((l) => l.phone === parsed.phone && Date.parse(l.createdAt) > dayAgo)) {
    return logActivity({ ...base, result: `Skipped: ${parsed.name} already came in within 24h`, ok: true });
  }

  const lead = newLead(parsed, "auto");
  leads.unshift(lead);
  save();
  await textLead(lead);
  save();
  logActivity({ ...base, result: lead.text.status === "sent" ? `Lead saved: ${lead.name}, intro text sent` : `Lead saved: ${lead.name}, but the text failed (${lead.text.error})`, ok: lead.text.status === "sent" });
});

// ----- logins: owner (full access) and lead guy (his pay only) -----
const ownerToken = DASHBOARD_PASSWORD
  ? crypto.createHmac("sha256", "kpw-dashboard").update(DASHBOARD_PASSWORD).digest("hex")
  : null;
const partnerToken = () => quoConfig.pay?.partnerHash
  ? crypto.createHmac("sha256", "kpw-partner").update(quoConfig.pay.partnerHash).digest("hex")
  : null;
function roleOf(req) {
  const cookies = (req.headers.cookie || "").split(/;\s*/);
  if (ownerToken && cookies.includes(`kpw_auth=${ownerToken}`)) return "owner";
  const pt = partnerToken();
  if (pt && cookies.includes(`kpw_auth=${pt}`)) return "partner";
  return null;
}
function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 32).toString("hex") };
}
function checkPartnerPassword(pw) {
  const p = quoConfig.pay;
  if (!p?.partnerHash || !p?.partnerSalt) return false;
  const a = Buffer.from(hashPassword(pw, p.partnerSalt).hash, "hex"), b = Buffer.from(p.partnerHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sameText = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Slow down password guessing: 10 wrong tries per 15 minutes per device.
const failedLogins = new Map();
const tooManyTries = (ip) => (failedLogins.get(ip) || []).filter((t) => Date.now() - t < 15 * 60e3).length >= 10;
const noteFailure = (ip) => failedLogins.set(ip, [...(failedLogins.get(ip) || []).filter((t) => Date.now() - t < 15 * 60e3), Date.now()]);

const loginPage = (msg = "") => `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Kidd's ProWash Leads</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f7fb;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}
form{background:#fff;padding:28px;border-radius:14px;box-shadow:0 1px 3px rgba(15,23,42,.08);width:min(320px,calc(100vw - 32px));box-sizing:border-box}
h1{font-size:18px;margin:0 0 4px}p{margin:0 0 18px;color:#64748b;font-size:14px}
input{width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;margin-bottom:12px}
button{width:100%;padding:11px;border:0;border-radius:8px;background:#0b6bcb;color:#fff;font-size:15px;font-weight:600;cursor:pointer}
.err{color:#b42318;font-size:13px;margin:-4px 0 12px}</style>
<form method="post" action="/login"><h1>Kidd's ProWash</h1><p>Sign in</p>
${msg ? `<div class="err">${msg}</div>` : ""}
<input type="password" name="password" placeholder="Password" autocomplete="current-password" autofocus required><button>Sign in</button></form></html>`;

app.get("/login", (req, res) => res.send(loginPage(ownerToken ? "" : "Set DASHBOARD_PASSWORD on your host to sign in.")));
app.post("/login", express.urlencoded({ extended: false }), (req, res) => {
  if (tooManyTries(req.ip)) return res.status(429).send(loginPage("Too many tries. Wait 15 minutes and try again."));
  const pw = String(req.body.password || "");
  let token = null, home = "/";
  if (ownerToken && sameText(pw, DASHBOARD_PASSWORD)) token = ownerToken;
  else if (checkPartnerPassword(pw)) { token = partnerToken(); home = "/partner"; }
  if (!token) { noteFailure(req.ip); return res.status(401).send(loginPage("Wrong password.")); }
  const secure = req.secure ? "; Secure" : "";
  res.setHeader("Set-Cookie", `kpw_auth=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 90}${secure}`);
  res.redirect(home);
});
app.get("/logout", (req, res) => {
  res.setHeader("Set-Cookie", "kpw_auth=; Path=/; Max-Age=0");
  res.redirect("/login");
});

const requireAuth = (req, res, next) => { // owner only
  const role = roleOf(req);
  if (role === "owner") return next();
  if (req.path.startsWith("/api/")) return res.status(role ? 403 : 401).json({ error: role ? "Not allowed" : "Sign in again" });
  res.redirect(role === "partner" ? "/partner" : "/login");
};
const requirePartner = (req, res, next) => { // lead guy, or the owner previewing his page
  const role = roleOf(req);
  if (role) { req.role = role; return next(); }
  if (req.path.startsWith("/api/")) return res.status(401).json({ error: "Sign in again" });
  res.redirect("/login");
};

app.get("/", requireAuth, (req, res) => res.sendFile(path.join(__dirname, "public", "dashboard.html")));

app.get("/api/leads", requireAuth, (req, res) => {
  const pay = paySettings();
  res.json({
    leads, stages: STAGES, services: SERVICES, lostReasons: LOST_REASONS, connected: !!(phoneNumberId() && webhookKey()),
    pay: { leadFee: pay.leadFee, rate: pay.rate, partnerName: pay.partnerName, partnerLogin: !!pay.partnerHash },
    weeks: computeWeeks(leads, payouts, pay),
  });
});

// ----- lead guy pay (owner) -----
app.post("/api/pay-settings", requireAuth, express.json(), (req, res) => {
  const b = req.body || {};
  const pay = { ...(quoConfig.pay || {}) };
  if ("leadFee" in b) { const v = num(b.leadFee); if (v === null || v > 1000) return res.status(400).json({ error: "Per-lead pay doesn't look right" }); pay.leadFee = v; }
  if ("rate" in b) { const v = num(b.rate); if (v === null || v > 100) return res.status(400).json({ error: "Commission % must be between 0 and 100" }); pay.rate = v; }
  if ("partnerName" in b) pay.partnerName = String(b.partnerName).trim().slice(0, 60) || DEFAULT_PAY.partnerName;
  if (b.partnerPassword) {
    const pw = String(b.partnerPassword);
    if (pw.length < 6) return res.status(400).json({ error: "Use at least 6 characters for his password" });
    if (DASHBOARD_PASSWORD && pw === DASHBOARD_PASSWORD) return res.status(400).json({ error: "His password can't be the same as yours" });
    const { salt, hash } = hashPassword(pw);
    pay.partnerSalt = salt; pay.partnerHash = hash; // changing it signs him out everywhere
  }
  if (b.removePartnerLogin) { delete pay.partnerSalt; delete pay.partnerHash; }
  quoConfig.pay = pay;
  saveConfig();
  const p = paySettings();
  res.json({ leadFee: p.leadFee, rate: p.rate, partnerName: p.partnerName, partnerLogin: !!p.partnerHash });
});

app.post("/api/payouts", requireAuth, express.json(), (req, res) => {
  const key = String(req.body?.weekStart || "");
  const week = computeWeeks(leads, payouts, paySettings()).find((w) => w.weekStart === key);
  if (!week) return res.status(404).json({ error: "Week not found" });
  if (week.status === "in_progress") return res.status(400).json({ error: "This week isn't over yet" });
  payouts = payouts.filter((p) => p.weekStart !== key);
  payouts.push({ ...snapshotWeek(week, paySettings()), note: String(req.body?.note || "").slice(0, 200) });
  savePayouts();
  res.json({ ok: true });
});
app.delete("/api/payouts/:weekStart", requireAuth, (req, res) => {
  payouts = payouts.filter((p) => p.weekStart !== req.params.weekStart);
  savePayouts();
  res.json({ ok: true });
});

// ----- lead guy's own page -----
const PARTNER_STATUS = { won: "Closed", lost: "Not closed", bad_fit: "Not a good fit", new: "In progress", contacted: "In progress", quoted: "In progress", follow_up: "In progress" };
app.get("/partner", requirePartner, (req, res) => res.sendFile(path.join(__dirname, "public", "partner.html")));
app.get("/api/partner", requirePartner, (req, res) => {
  const pay = paySettings();
  // Only what he needs: no customer phone numbers, addresses, notes or messages.
  const mine = leads.filter((l) => l.fromLeadGuy).map((l) => {
    const e = leadEarning(l, pay);
    return {
      id: l.id, createdAt: l.createdAt, name: l.name, service: l.service,
      status: PARTNER_STATUS[l.stage] || "In progress",
      price: l.stage === "won" ? l.wonAmount : null, closedAt: l.closedAt,
      fee: e.fee, commission: e.commission, earned: e.total,
    };
  });
  res.json({
    viewer: req.role, name: pay.partnerName, leadFee: pay.leadFee, rate: pay.rate,
    leads: mine, weeks: computeWeeks(leads, payouts, pay),
  });
});

// ----- one-tap Quo setup -----
async function quo(method, p, body) {
  const r = await fetch(QUO_API + p, {
    method,
    headers: { Authorization: QUO_API_KEY, "Content-Type": "application/json", "Quo-Api-Version": QUO_VERSION },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { ok: r.ok, status: r.status, json, text };
}
function findSigningKey(obj) {
  let found = null;
  (function walk(o) {
    if (found || !o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === "string" && v.startsWith("whsec_")) { found = v; return; }
      if (typeof v === "string" && /^(key|secret|signingKey|signingSecret|webhookKey)$/i.test(k) && v.length > 16) { found = v; return; }
      walk(v);
    }
  })(obj);
  return found;
}
const fmtUS = (e) => { const d = String(e || "").replace(/\D/g, "").slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(e || ""); };
const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ago = (iso) => { if (!iso) return null; const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };

function setupPage({ numbers = [], msg = "", err = "" }) {
  const connected = phoneNumberId() && webhookKey();
  const current = numbers.find((n) => n.id === phoneNumberId());
  const lines = numbers.map((n) => `
    <form method="post" action="/setup/connect" class="line ${n.id === phoneNumberId() ? "on" : ""}">
      <input type="hidden" name="phoneNumberId" value="${escHtml(n.id)}">
      <div><b>${escHtml(n.symbol || "")} ${escHtml(n.name || "Quo line")}</b><br><span>${escHtml(n.formattedNumber || n.phoneNumber || n.id)}</span></div>
      <button>${n.id === phoneNumberId() ? "Reconnect" : "Use this line"}</button>
    </form>`).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect Quo · Kidd's ProWash</title>
<style>body{margin:0;background:#f4f7fb;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}
main{max-width:560px;margin:0 auto;padding:20px 16px}h1{font-size:20px;margin:0 0 4px}p{color:#64748b;margin:0 0 16px}
.card{background:#fff;border:1px solid #e9eef5;border-radius:14px;padding:16px;margin-bottom:14px}
.line{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid #f1f5f9}
.line:first-of-type{border-top:0}.line span{color:#64748b;font-size:14px}.line.on b{color:#0b6bcb}
button{border:0;border-radius:9px;background:#0b6bcb;color:#fff;font-weight:600;padding:10px 14px;font-size:14px;white-space:nowrap}
.btn2{background:#fff;color:#0f172a;border:1px solid #e2e8f0}.ok{background:#e8f7ee;color:#166534;border-color:#bbf7d0}
.bad{background:#fdecec;color:#991b1b;border-color:#fecaca;word-break:break-word}.st{display:flex;justify-content:space-between;padding:4px 0}
.st span:first-child{color:#64748b}a{color:#0b6bcb}</style>
<main><h1>Settings</h1><p>Kidd's ProWash lead app</p>
${msg ? `<div class="card ok">${msg}</div>` : ""}${err ? `<div class="card bad">${err}</div>` : ""}
<div class="card">
  <div class="st"><span>Status</span><b style="color:${connected ? "#16a34a" : "#b45309"}">${connected ? "Connected" : "Not connected yet"}</b></div>
  ${connected ? `<div class="st"><span>Line</span><span>${escHtml(current ? `${current.name} ${current.formattedNumber || ""}` : quoConfig.phoneNumber || phoneNumberId())}</span></div>` : ""}
  <div class="st"><span>Last message from Quo</span><span>${ago(webhookStatus.lastReceivedAt) || "none yet"}</span></div>
  <div class="st"><span>Lead source numbers</span><span style="text-align:right">${leadSources().length ? leadSources().map((n) => escHtml(fmtUS(n))).join("<br>") : "any number"}</span></div>
  ${connected && quoConfig.webhookId ? `<form method="post" action="/setup/test" style="margin-top:10px"><button class="btn2">Send a test from Quo</button></form>` : ""}
</div>
<h2 style="font-size:16px;margin:22px 0 4px">Lead source numbers</h2><p>Only texts from these numbers are read as new leads. Put each number on its own line. Leave it empty to accept leads from any number.</p>
<form method="post" action="/setup/lead-sources" class="card">
  <textarea name="numbers" rows="3" inputmode="tel" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:9px;font:inherit;font-size:16px" placeholder="(540) 739-7886">${escHtml(leadSources().map(fmtUS).join("\n"))}</textarea>
  <div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="submit">Save numbers</button></div>
</form>
<h2 style="font-size:16px;margin:22px 0 4px">Intro text</h2><p>Sent to every new lead the moment they come in. <b>{firstName}</b> becomes their first name.</p>
<form method="post" action="/setup/message" class="card">
  <textarea name="message" id="msg" maxlength="480" rows="4" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:9px;font:inherit;font-size:16px;resize:vertical">${escHtml(messageTemplate())}</textarea>
  <div style="color:#64748b;font-size:13px;margin:8px 0 4px">Preview</div>
  <div id="pv" style="background:#e8f0fb;border-radius:14px 14px 14px 4px;padding:10px 12px;white-space:pre-wrap"></div>
  <div id="cc" style="color:#64748b;font-size:12px;margin:6px 0 12px"></div>
  <div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap">
    <button type="submit" name="reset" value="1" class="btn2" ${quoConfig.messageTemplate ? "" : "disabled style=\"opacity:.5\""}>Reset to original</button>
    <button type="submit">Save text</button>
  </div>
</form>
<script>
const m=document.getElementById("msg"),pv=document.getElementById("pv"),cc=document.getElementById("cc");
function up(){const t=m.value.split("{firstName}").join("Victor");pv.textContent=t||" ";const n=t.length;
cc.textContent=n+" characters"+(n>160?" · sends as "+Math.ceil(n/153)+" texts":"")+(m.value.includes("{firstName}")?"":" · tip: add {firstName} to use their name");}
m.addEventListener("input",up);up();
</script>
<h2 style="font-size:16px;margin:22px 0 4px">Quo line</h2><p>The line your leads come in on.</p>
<div class="card">${lines || "No Quo lines found."}</div>
<h2 style="font-size:16px;margin:22px 0 4px">Recent activity</h2><p>Every message Quo sent to the app, newest first.</p>
<div class="card">${activity.length ? activity.slice(0, 25).map((e) => `<div style="padding:9px 0;border-top:1px solid #f1f5f9">
  <div style="display:flex;justify-content:space-between;gap:8px"><b style="color:${e.ok ? "#0f172a" : "#b42318"};font-size:14px">${escHtml(e.result)}</b><span style="color:#64748b;font-size:12px;white-space:nowrap">${escHtml(ago(e.at) || "")}</span></div>
  ${e.from ? `<div style="color:#64748b;font-size:13px">From ${escHtml(e.from)}</div>` : ""}
  ${e.text ? `<div style="color:#475569;font-size:13px;white-space:pre-wrap;word-break:break-word">${escHtml(e.text)}</div>` : ""}</div>`).join("") : "Nothing yet. Messages that reach the app from Quo will show up here."}</div>
<p><a href="/">← Back to leads</a></p></main></html>`;
}

app.get("/setup", requireAuth, async (req, res) => {
  if (!QUO_API_KEY) return res.send(setupPage({ err: "QUO_API_KEY isn't set in Render's Environment settings yet." }));
  const r = await quo("GET", "/phone-numbers");
  const numbers = r.json?.data || [];
  const msg = req.query.sources ? "Lead source numbers saved. They apply to the next text that comes in." : req.query.saved ? "Intro text saved. New leads will get this version." : req.query.ok ? "Connected. New leads will now get the intro text automatically."
    : req.query.tested ? "Test sent. Refresh in a few seconds: “Last message from Quo” should say just now." : "";
  res.send(setupPage({ numbers, msg, err: r.ok ? "" : `Quo said ${r.status}: ${escHtml(r.json?.message || r.text.slice(0, 200))}. Check QUO_API_KEY.` }));
});

app.post("/setup/connect", requireAuth, express.urlencoded({ extended: false }), async (req, res) => {
  const id = String(req.body.phoneNumberId || "");
  const numbersRes = await quo("GET", "/phone-numbers");
  const numbers = numbersRes.json?.data || [];
  const line = numbers.find((n) => n.id === id);
  if (!line) return res.send(setupPage({ numbers, err: "That line wasn't found in Quo." }));

  const url = `${req.protocol}://${req.get("host")}/webhooks/quo`;
  // Remove any earlier webhook pointing at this app so leads aren't delivered twice.
  const existing = await quo("GET", "/webhooks");
  for (const w of existing.json?.data || []) if (w.url === url) await quo("DELETE", `/webhooks/${w.id}`);

  const created = await quo("POST", "/webhooks", {
    url, events: ["message.received"], resourceIds: [id], label: "Kidd's ProWash speed-to-lead",
  });
  if (!created.ok) return res.send(setupPage({ numbers, err: `Quo said ${created.status}: ${escHtml(created.json?.message || created.text.slice(0, 300))}` }));
  const key = findSigningKey(created.json);
  if (!key) return res.send(setupPage({ numbers, err: `Quo created the connection but didn't return a signing key. Send this to Claude: ${escHtml(created.text.slice(0, 600))}` }));

  quoConfig = {
    ...quoConfig,
    phoneNumberId: id, phoneNumber: line.formattedNumber || line.phoneNumber, name: line.name,
    webhookId: created.json?.data?.id || created.json?.id || null, webhookKey: key, connectedAt: new Date().toISOString(),
  };
  saveConfig();
  res.redirect("/setup?ok=1");
});

app.post("/setup/lead-sources", requireAuth, express.urlencoded({ extended: false }), async (req, res) => {
  const raw = String(req.body.numbers || "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
  const bad = raw.filter((x) => !toE164(x));
  if (bad.length) {
    const numbers = (await quo("GET", "/phone-numbers")).json?.data || [];
    return res.send(setupPage({ numbers, err: `These don't look like US phone numbers: ${escHtml(bad.join(", "))}. Nothing was changed.` }));
  }
  quoConfig.leadSources = [...new Set(raw.map(toE164))];
  saveConfig();
  res.redirect("/setup?sources=1");
});

app.post("/setup/message", requireAuth, express.urlencoded({ extended: false }), async (req, res) => {
  const text = String(req.body.message || "").trim().slice(0, 480);
  if (req.body.reset) delete quoConfig.messageTemplate;
  else if (text) quoConfig.messageTemplate = text;
  saveConfig();
  res.redirect("/setup?saved=1");
});

app.post("/setup/test", requireAuth, async (req, res) => {
  if (!quoConfig.webhookId) return res.redirect("/setup");
  const r = await quo("POST", `/webhooks/${quoConfig.webhookId}/events/test`, { eventType: "message.received" });
  if (!r.ok) {
    const numbers = (await quo("GET", "/phone-numbers")).json?.data || [];
    return res.send(setupPage({ numbers, err: `Test failed, Quo said ${r.status}: ${escHtml(r.json?.message || r.text.slice(0, 200))}` }));
  }
  res.redirect("/setup?tested=1");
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
    lead.closedAt = lead.stage === "won" ? new Date().toISOString() : null;
  }
  if ("closedAt" in b && lead.stage === "won") {
    const iso = dateToIso(b.closedAt);
    if (iso && (!lead.closedAt || ymd(lead.closedAt) !== b.closedAt)) lead.closedAt = iso;
  }
  if ("fromLeadGuy" in b) lead.fromLeadGuy = !!b.fromLeadGuy;
  if ("followUpAt" in b) lead.followUpAt = dateToIso(b.followUpAt);
  if (lead.stage !== "follow_up") lead.followUpAt = null;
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
