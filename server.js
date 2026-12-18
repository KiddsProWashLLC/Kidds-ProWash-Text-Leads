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

export const COMPANY = "Kidd's ProWash";
const DEFAULT_MESSAGE =
  process.env.MESSAGE_TEMPLATE ||
  "Hey {first_name}, this is Chase from {company}. We got your information and we're working on your estimate now!";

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
      }))
      // Jobs won before job dates existed were already done: their job date is the day they closed.
      .map((l) => (l.jobDate === undefined ? { ...l, jobDate: l.stage === "won" && l.closedAt ? l.closedAt : null } : l))
      .map((l) => (l.seq && !l.seq.kind ? { ...l, seq: { ...l.seq, kind: "followup" } } : l))
      // A closed date can't be in the future (a phone in another time zone once filled in "tomorrow").
      .map((l) => (l.closedAt && Date.parse(l.closedAt) > Date.now() + 3600e3 ? { ...l, closedAt: l.stageChangedAt && Date.parse(l.stageChangedAt) <= Date.now() ? l.stageChangedAt : new Date().toISOString() } : l));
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
    closedAt: stage === "won" ? ((dateToIso(fields.closedAt) && Date.parse(dateToIso(fields.closedAt)) <= Date.now() ? dateToIso(fields.closedAt) : null) || now) : null,
    followUpAt: stage === "follow_up" ? dateToIso(fields.followUpAt) : null,
    jobDate: stage === "won" ? dateToIso(fields.jobDate) : null,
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

// Fields the intro text can use. {firstName} still works for older saved wording.
const SERVICE_WORDS = {
  "House wash": "house wash", "Driveway / concrete": "driveway cleaning", "Roof": "roof cleaning",
  "Deck / fence": "deck and fence cleaning", "Gutters": "gutter cleaning", "Windows": "window cleaning",
  "Lights": "lighting install", "Commercial": "commercial cleaning", "Other": "project",
};
export function fillTemplate(t, lead) {
  return String(t)
    .replace(/\{(first_name|firstName|firstname)\}/g, lead.firstName || "there")
    .replace(/\{service\}/g, SERVICE_WORDS[lead.service] || "project")
    .replace(/\{company\}/g, COMPANY);
}

// Timeline on each lead: who changed what, and when.
function note(lead, who, text) {
  lead.history = [...(lead.history || []), { at: new Date().toISOString(), who, text }].slice(-100);
}

async function textLead(lead) {
  const message = fillTemplate(messageTemplate(), lead);
  try {
    await sendText(lead.phone, message);
    lead.text = { status: "sent", message, at: new Date().toISOString() };
    note(lead, "App", "Intro text sent");
  } catch (err) {
    lead.text = { status: "failed", error: err.message, at: new Date().toISOString() };
    note(lead, "App", "Intro text failed: " + err.message);
  }
}

// ---------- automatic texts ----------
// "estimate": a lead marked Estimate sent gets texts a few days later if nothing happens.
// "followup": a lead marked Follow up gets texts starting on its follow-up date.
// Both stop the moment the customer replies or the lead's status changes, and wait a day
// if someone texted the customer from Quo in the last 24 hours.
export const DEFAULT_FOLLOWUPS = {
  enabled: true, startHour: 9, endHour: 19, sendHour: 10,
  steps: [
    { day: 0, text: "Hey {first_name}, it's Chase with {company}. Just checking in on your {service}. Any questions I can answer?" },
    { day: 2, text: "Hi {first_name}, wanted to see if you're still interested in getting your {service} done. We have openings this week if you'd like to get on the schedule." },
    { day: 5, text: "Hey {first_name}, last check-in from {company}. If now's not a good time, no worries, just reply anytime and we'll get you taken care of." },
  ],
};
export const DEFAULT_ESTIMATE = {
  enabled: true, afterNoReply: "follow_up", followUpInDays: 14,
  steps: [
    { day: 1, text: "Hey {first_name}, it's Chase with {company}. Did you get a chance to look over the estimate for your {service}? Happy to answer any questions." },
    { day: 3, text: "Hi {first_name}, just following up on your {service} estimate. If it looks good, reply here and we'll get you on the schedule." },
    { day: 7, text: "Hey {first_name}, last check-in on your estimate. No pressure, it's here whenever you're ready. Just reply and we'll get you taken care of." },
  ],
};
const followupSettings = () => ({ ...DEFAULT_FOLLOWUPS, ...(quoConfig.followups || {}) });
const estimateSettings = () => ({ ...DEFAULT_ESTIMATE, ...(quoConfig.estimateFollowups || {}) });
const SEQ_KIND = { quoted: "estimate", follow_up: "followup" };
const KIND_STAGE = { estimate: "quoted", followup: "follow_up" };
const KIND_NAME = { estimate: "Estimate follow-up texts", followup: "Follow-up texts" };
const kindSettings = (k) => (k === "estimate" ? estimateSettings() : followupSettings());
const atHour = (d, h) => { const x = new Date(d); x.setHours(h, 0, 0, 0); return x; };
const fmtWhen = (iso) => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
function inWindow(t) {
  const fs = followupSettings(); let x = new Date(t);
  if (x.getHours() < fs.startHour) x = atHour(x, fs.startHour);
  else if (x.getHours() >= fs.endHour) { x.setDate(x.getDate() + 1); x = atHour(x, fs.startHour); }
  return x;
}
function stepTime(lead, i) {
  const q = lead.seq, ks = kindSettings(q.kind);
  const base = q.kind === "estimate" ? new Date(q.baseAt || q.startedAt) : (lead.followUpAt ? new Date(lead.followUpAt) : new Date());
  base.setDate(base.getDate() + (ks.steps[i]?.day || 0));
  let t = atHour(base, followupSettings().sendHour);
  const last = q.sent?.filter((x) => x.status === "sent").pop();
  if (last && t - Date.parse(last.at) < 20 * 3600e3) t = new Date(Date.parse(last.at) + 24 * 3600e3); // never two in one day
  if (t < new Date()) t = new Date();
  return inWindow(t);
}
function startSeq(lead, who, { fresh = false } = {}) {
  const kind = SEQ_KIND[lead.stage];
  if (!kind) return false;
  const ks = kindSettings(kind);
  if (!ks.enabled || !ks.steps.length || !lead.phone) return false;
  const prev = lead.seq;
  // Pick up where it left off (e.g. a status change was undone) instead of re-sending text 1.
  if (!fresh && prev && prev.kind === kind && prev.status === "stopped" && prev.sent?.length && prev.step < ks.steps.length) {
    Object.assign(prev, { status: "active", reason: null, stoppedAt: null });
    prev.nextAt = stepTime(lead, prev.step).toISOString();
    note(lead, who, `${KIND_NAME[kind]} resumed: next one ${fmtWhen(prev.nextAt)}`);
    return true;
  }
  if (!fresh && prev && prev.kind === kind && ["replied", "done"].includes(prev.status)) return false;
  if (prev?.sent?.length) lead.pastSeqs = [...(lead.pastSeqs || []), prev].slice(-5);
  const now = new Date().toISOString();
  lead.seq = { kind, status: "active", startedAt: now, baseAt: now, step: 0, sent: [] };
  lead.seq.nextAt = stepTime(lead, 0).toISOString();
  note(lead, who, `${KIND_NAME[kind]} scheduled: first one ${fmtWhen(lead.seq.nextAt)}`);
  return true;
}
function stopSeq(lead, who, reason, status = "stopped") {
  if (!lead.seq || !["active", "done"].includes(lead.seq.status)) return false;
  if (lead.seq.status === "done" && status !== "replied") return false;
  Object.assign(lead.seq, { status, nextAt: null, reason, stoppedAt: new Date().toISOString() });
  if (status === "replied") lead.seq.repliedAt = new Date().toISOString();
  note(lead, who, reason);
  return true;
}
// Before each text: did they reply, or did someone text them from Quo in the last day?
async function conversationCheck(lead) {
  if (!phoneNumberId() || !QUO_API_KEY) return null;
  const q = (params) => quo("GET", "/messages?" + new URLSearchParams({ phoneNumberId: phoneNumberId(), ...params }).toString());
  try {
    const inc = await q({ from: lead.phone, direction: "incoming", "createdAt[gt]": lead.seq.startedAt, limit: "5" });
    if (inc.ok && (inc.json?.data || []).length) return "replied";
    const dayAgo = new Date(Math.max(Date.parse(lead.seq.startedAt), Date.now() - 24 * 3600e3)).toISOString();
    const out = await q({ to: lead.phone, direction: "outgoing", "createdAt[gt]": dayAgo, limit: "20" });
    const ours = new Set((lead.seq.sent || []).map((x) => String(x.message).trim()));
    if (out.ok && (out.json?.data || []).some((m) => !ours.has(String(m.text || "").trim()))) return "recent";
  } catch (err) { console.log("[texts] conversation check failed:", err.message); }
  return null;
}
function finishSeq(lead) {
  const s = lead.seq, ks = kindSettings(s.kind), sentN = s.sent.filter((x) => x.status === "sent").length;
  Object.assign(s, { status: "done", nextAt: null, finishedAt: new Date().toISOString() });
  note(lead, "App", `${KIND_NAME[s.kind]} finished: no reply after ${sentN} text${sentN === 1 ? "" : "s"}`);
  if (s.kind === "estimate" && ks.afterNoReply === "follow_up") {
    const d = new Date(); d.setDate(d.getDate() + (ks.followUpInDays || 14));
    lead.stage = "follow_up"; lead.stageChangedAt = new Date().toISOString(); lead.followUpAt = dateToIso(ymd(d));
    note(lead, "App", `Moved to Follow up for ${dayLabel(lead.followUpAt)}`);
    startSeq(lead, "App", { fresh: true });
  }
}
let followupsRunning = false;
export async function runFollowups(now = new Date()) {
  if (followupsRunning) return;
  followupsRunning = true;
  try {
    const fs = followupSettings();
    if (now.getHours() < fs.startHour || now.getHours() >= fs.endHour) return;
    for (const lead of leads) {
      const s = lead.seq;
      if (!s || s.status !== "active" || !s.nextAt || Date.parse(s.nextAt) > now.getTime()) continue;
      const ks = kindSettings(s.kind);
      if (!ks.enabled) continue; // paused while turned off
      if (lead.stage !== KIND_STAGE[s.kind]) { stopSeq(lead, "App", `${KIND_NAME[s.kind]} stopped: status changed`); save(); continue; }
      const step = ks.steps[s.step];
      if (!step) { finishSeq(lead); save(); continue; }
      const chk = await conversationCheck(lead);
      if (chk === "replied") { stopSeq(lead, "App", `They replied, ${KIND_NAME[s.kind].toLowerCase()} stopped`, "replied"); save(); continue; }
      if (chk === "recent") {
        s.nextAt = inWindow(new Date(Date.now() + 24 * 3600e3)).toISOString();
        if (!s.waitedAt || Date.now() - Date.parse(s.waitedAt) > 20 * 3600e3) note(lead, "App", `Someone texted them in Quo, so the next text waits until ${fmtWhen(s.nextAt)}`);
        s.waitedAt = new Date().toISOString();
        save(); continue;
      }
      const message = fillTemplate(step.text, lead);
      try {
        await sendText(lead.phone, message);
        s.sent.push({ at: new Date().toISOString(), step: s.step, message, status: "sent" });
        note(lead, "App", `${s.kind === "estimate" ? "Estimate follow-up" : "Follow-up"} text ${s.step + 1} of ${ks.steps.length} sent`);
      } catch (err) {
        s.sent.push({ at: new Date().toISOString(), step: s.step, message, status: "failed", error: err.message });
        stopSeq(lead, "App", `${KIND_NAME[s.kind]} stopped: the text failed (${err.message})`);
        save(); continue;
      }
      s.step += 1;
      if (s.step >= ks.steps.length) finishSeq(lead);
      else s.nextAt = stepTime(lead, s.step).toISOString();
      save();
      await new Promise((r) => setTimeout(r, 1200));
    }
  } finally { followupsRunning = false; }
}
if (process.env.NODE_ENV !== "test") {
  const tick = Number(process.env.FOLLOWUP_TICK_MS) || 5 * 60e3; // how often to check for due texts
  setInterval(() => runFollowups().catch((e) => console.log("[texts]", e.message)), tick);
  setTimeout(() => runFollowups().catch((e) => console.log("[texts]", e.message)), Math.min(tick, 30e3));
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
  // A customer in a follow-up sequence wrote back: stop the texts so a person can take over.
  const replier = sender && leads.find((l) => l.phone === sender && ["active", "done"].includes(l.seq?.status));
  if (replier) {
    stopSeq(replier, "App", `They replied, ${KIND_NAME[replier.seq.kind || "followup"].toLowerCase()} stopped`, "replied");
    save();
    return logActivity({ ...base, result: `Reply from ${replier.name}: follow-up texts stopped`, ok: true });
  }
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
  note(lead, "App", `Came in by text from ${fmtUS(sender) || "the lead source"}`);
  leads.unshift(lead);
  save();
  await textLead(lead);
  save();
  logActivity({ ...base, result: lead.text.status === "sent" ? `Lead saved: ${lead.name}, intro text sent` : `Lead saved: ${lead.name}, but the text failed (${lead.text.error})`, ok: lead.text.status === "sent" });
});

// ----- logins: owner (everything), VA (leads + text wording), lead guy (his pay only) -----
const ownerToken = DASHBOARD_PASSWORD
  ? crypto.createHmac("sha256", "kpw-dashboard").update(DASHBOARD_PASSWORD).digest("hex")
  : null;
const partnerToken = () => quoConfig.pay?.partnerHash
  ? crypto.createHmac("sha256", "kpw-partner").update(quoConfig.pay.partnerHash).digest("hex")
  : null;
const vaToken = () => quoConfig.team?.vaHash
  ? crypto.createHmac("sha256", "kpw-va").update(quoConfig.team.vaHash).digest("hex")
  : null;
const ownerName = () => quoConfig.ownerName || "Chase";
const vaName = () => quoConfig.team?.vaName || "VA";

function roleOf(req) {
  const cookies = (req.headers.cookie || "").split(/;\s*/);
  const has = (t) => t && cookies.includes(`kpw_auth=${t}`);
  if (has(ownerToken)) return "owner";
  if (has(vaToken())) return "va";
  if (has(partnerToken())) return "partner";
  return null;
}
const whoIs = (role) => (role === "owner" ? ownerName() : role === "va" ? vaName() : "Lead guy");

function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 32).toString("hex") };
}
function checkHashed(pw, salt, hash) {
  if (!salt || !hash) return false;
  const a = Buffer.from(hashPassword(pw, salt).hash, "hex"), b = Buffer.from(hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sameText = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
// Shared rules for the VA's and lead guy's passwords.
function passwordProblem(pw, otherHashes = []) {
  if (String(pw).length < 6) return "Use at least 6 characters";
  if (DASHBOARD_PASSWORD && pw === DASHBOARD_PASSWORD) return "It can't be the same as your own password";
  for (const [salt, hash] of otherHashes) if (checkHashed(pw, salt, hash)) return "That password is already used by another login";
  return null;
}

// Slow down password guessing: 10 wrong tries per 15 minutes per device.
const failedLogins = new Map();
const tooManyTries = (ip) => (failedLogins.get(ip) || []).filter((t) => Date.now() - t < 15 * 60e3).length >= 10;
const noteFailure = (ip) => failedLogins.set(ip, [...(failedLogins.get(ip) || []).filter((t) => Date.now() - t < 15 * 60e3), Date.now()]);

const loginPage = (msg = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#2a1747">
<title>Sign in · Kidd's ProWash Leads</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px 16px calc(24px + env(safe-area-inset-bottom));
background:linear-gradient(160deg,#d23c08 0%,#7a2330 45%,#2a1747 100%);font:400 15px/1.4 Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#1f1235;-webkit-font-smoothing:antialiased}
form{background:#fff;padding:28px 24px 24px;border-radius:16px;box-shadow:0 12px 32px rgba(15,30,42,.12);width:min(380px,100%)}
.logo{width:44px;height:44px;border-radius:10px;background:#2a1747;color:#fff;display:grid;place-items:center;font-weight:700;font-size:15px;letter-spacing:-.02em;margin-bottom:16px}
h1{font:700 22px/1.2 Inter,sans-serif;letter-spacing:-.02em;margin:0}
p{margin:6px 0 20px;color:#5b6672;font-size:14px;line-height:1.5}
label{display:block;font:500 13px Inter,sans-serif;color:#3b4754;margin-bottom:6px}
input{width:100%;min-height:44px;padding:8px 12px;border:1px solid #dde1e6;border-radius:8px;font:400 16px Inter,sans-serif;color:#1f1235;background:#fff;outline:none}
input:focus{border-color:#d23c08;box-shadow:0 0 0 3px rgba(210,60,8,.35)}
button{margin-top:16px;width:100%;height:44px;border:1px solid #d23c08;border-radius:8px;background:#d23c08;color:#fff;font:600 15px Inter,sans-serif;cursor:pointer;transition:transform .1s}
button:hover{background:#a8300a;border-color:#a8300a}button:active{transform:scale(.97)}
button:focus-visible{outline:3px solid rgba(210,60,8,.4);outline-offset:0}
.err{display:flex;gap:8px;align-items:center;background:#fde2e1;color:#a1251f;font:500 13px Inter,sans-serif;padding:9px 12px;border-radius:8px;margin:-6px 0 16px}
@media (prefers-reduced-motion:reduce){button{transition:none}button:active{transform:none}}
</style></head><body>
<form method="post" action="/login"><div class="logo">KP</div><h1>Kidd's ProWash</h1><p>Sign in to your leads.</p>
${msg ? `<div class="err" role="alert">${msg}</div>` : ""}
<label for="pw">Password</label><input id="pw" type="password" name="password" autocomplete="current-password" autofocus required>
<button>Sign in</button></form></body></html>`;

app.get("/login", (req, res) => res.send(loginPage(ownerToken ? "" : "Set DASHBOARD_PASSWORD on your host to sign in.")));
app.post("/login", express.urlencoded({ extended: false }), (req, res) => {
  if (tooManyTries(req.ip)) return res.status(429).send(loginPage("Too many tries. Wait 15 minutes and try again."));
  const pw = String(req.body.password || "");
  let token = null;
  if (ownerToken && sameText(pw, DASHBOARD_PASSWORD)) token = ownerToken;
  else if (checkHashed(pw, quoConfig.team?.vaSalt, quoConfig.team?.vaHash)) token = vaToken();
  else if (checkHashed(pw, quoConfig.pay?.partnerSalt, quoConfig.pay?.partnerHash)) token = partnerToken();
  if (!token) { noteFailure(req.ip); return res.status(401).send(loginPage("Wrong password.")); }
  const secure = req.secure ? "; Secure" : "";
  res.setHeader("Set-Cookie", `kpw_auth=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 90}${secure}`);
  res.redirect("/");
});
app.get("/logout", (req, res) => {
  res.setHeader("Set-Cookie", "kpw_auth=; Path=/; Max-Age=0");
  res.redirect("/login");
});

// allow("owner", "va") -> only those roles get through
const allow = (...roles) => (req, res, next) => {
  const role = roleOf(req);
  if (role && roles.includes(role)) { req.role = role; return next(); }
  if (req.path.startsWith("/api/")) return res.status(role ? 403 : 401).json({ error: role ? "Not allowed" : "Sign in again" });
  res.redirect(role ? "/" : "/login");
};

// ----- the app (one page; the menu depends on who signed in) -----
app.use("/assets", express.static(path.join(__dirname, "public", "assets"), { maxAge: "5m" }));
app.get("/", allow("owner", "va", "partner"), (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(__dirname, "public", "app.html"));
});
app.get(["/partner", "/setup"], (req, res) => res.redirect(req.path === "/setup" ? "/#settings" : "/"));

app.get("/api/me", allow("owner", "va", "partner"), (req, res) => {
  res.json({ role: req.role, name: whoIs(req.role), company: COMPANY, ownerName: ownerName(), partnerName: paySettings().partnerName });
});

// ----- leads (owner + VA) -----
app.get("/api/leads", allow("owner", "va"), (req, res) => {
  const fsx = followupSettings(), esx = estimateSettings();
  const out = { leads, stages: STAGES, services: SERVICES, lostReasons: LOST_REASONS, connected: !!(phoneNumberId() && webhookKey()),
    followups: { enabled: fsx.enabled, count: fsx.steps.length }, estimate: { enabled: esx.enabled, count: esx.steps.length, firstDay: esx.steps[0]?.day || 0 } };
  if (req.role === "owner") {
    const pay = paySettings();
    out.pay = { leadFee: pay.leadFee, rate: pay.rate, partnerName: pay.partnerName, partnerLogin: !!pay.partnerHash };
    out.weeks = computeWeeks(leads, payouts, pay);
  }
  res.json(out);
});

app.post("/api/leads", allow("owner", "va"), express.json(), async (req, res) => {
  const b = req.body || {};
  if (!String(b.name || "").trim()) return res.status(400).json({ error: "Add the customer's name" });
  const phone = b.phone ? toE164(b.phone) : null;
  if (b.phone && !phone) return res.status(400).json({ error: "That phone number doesn't look right" });
  const lead = newLead({ ...b, name: String(b.name).trim(), phone, fromLeadGuy: req.role === "owner" ? b.fromLeadGuy : true }, "manual");
  note(lead, whoIs(req.role), "Added by hand");
  if (SEQ_KIND[lead.stage]) startSeq(lead, whoIs(req.role));
  leads.unshift(lead);
  if (b.sendText && phone) await textLead(lead);
  save();
  res.json(lead);
});

const STAGE_LABEL = { new: "New", contacted: "Contacted", quoted: "Estimate sent", follow_up: "Follow up", won: "Won", lost: "Lost", bad_fit: "Not a good fit" };
const usd = (n) => (n == null ? "none" : "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }));
const dayLabel = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "none");

app.patch("/api/leads/:id", allow("owner", "va"), express.json(), (req, res) => {
  const lead = leads.find((l) => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: "Lead not found" });
  const b = req.body || {}, who = whoIs(req.role), before = { ...lead };
  if ("stage" in b && STAGES.includes(b.stage) && b.stage !== lead.stage) {
    lead.stage = b.stage;
    lead.stageChangedAt = new Date().toISOString();
    lead.closedAt = lead.stage === "won" ? new Date().toISOString() : null;
  }
  if ("closedAt" in b && lead.stage === "won") {
    let iso = dateToIso(b.closedAt);
    if (iso && Date.parse(iso) > Date.now()) iso = ymd(new Date()) === b.closedAt ? new Date().toISOString() : null; // never in the future
    if (iso && (!lead.closedAt || ymd(lead.closedAt) !== b.closedAt)) lead.closedAt = iso;
  }
  if ("jobDate" in b && lead.stage === "won") lead.jobDate = dateToIso(b.jobDate);
  if ("fromLeadGuy" in b && req.role === "owner") lead.fromLeadGuy = !!b.fromLeadGuy;
  if ("followUpAt" in b) lead.followUpAt = dateToIso(b.followUpAt);
  if (lead.stage !== "follow_up") lead.followUpAt = null;
  if ("service" in b && SERVICES.includes(b.service)) lead.service = b.service;
  if ("quote" in b) lead.quote = num(b.quote);
  if ("wonAmount" in b) lead.wonAmount = num(b.wonAmount);
  if ("lostReason" in b) lead.lostReason = LOST_REASONS.includes(b.lostReason) ? b.lostReason : null;
  if ("notes" in b) lead.notes = String(b.notes ?? "").slice(0, 5000);
  for (const f of ["name", "address", "request"]) if (f in b) lead[f] = String(b[f] ?? "").slice(0, 2000);
  if ("name" in b) lead.firstName = lead.name.split(/\s+/)[0];
  if ("phone" in b) { const p = toE164(b.phone); if (p) lead.phone = p; }

  if (lead.stage !== before.stage) note(lead, who, `Status: ${STAGE_LABEL[before.stage]} → ${STAGE_LABEL[lead.stage]}`);
  // Automatic texts follow the status: Estimate sent -> estimate texts, Follow up -> follow-up texts.
  if (lead.seq?.status === "active" && KIND_STAGE[lead.seq.kind] !== lead.stage) stopSeq(lead, who, `${KIND_NAME[lead.seq.kind]} stopped: moved to ${STAGE_LABEL[lead.stage]}`);
  if (SEQ_KIND[lead.stage] && before.stage !== lead.stage) startSeq(lead, who);
  else if (lead.stage === "follow_up" && lead.seq?.status === "active" && lead.seq.kind === "followup" && lead.seq.step === 0 && lead.followUpAt !== before.followUpAt) {
    lead.seq.nextAt = stepTime(lead, 0).toISOString();
    note(lead, who, `Follow-up texts moved: first one ${fmtWhen(lead.seq.nextAt)}`);
  }
  // Conversation went quiet after a reply (or the texts ran out): a new follow-up date starts them over.
  else if (lead.stage === "follow_up" && lead.followUpAt && lead.followUpAt !== before.followUpAt && !(lead.seq?.status === "active" && lead.seq.kind === "followup") && !b.seqAction) {
    startSeq(lead, who, { fresh: true });
  }
  if (b.seqAction === "stop" && lead.seq) stopSeq(lead, who, `${KIND_NAME[lead.seq.kind]} stopped by ${who}`);
  if (b.seqAction === "start") {
    const kind = SEQ_KIND[lead.stage];
    if (!kind) return res.status(400).json({ error: "Automatic texts only run for leads marked Estimate sent or Follow up" });
    if (!kindSettings(kind).enabled) return res.status(400).json({ error: `${KIND_NAME[kind]} are turned off in Settings` });
    if (!lead.phone) return res.status(400).json({ error: "This lead has no phone number" });
    startSeq(lead, who, { fresh: true });
  }
  if (lead.followUpAt !== before.followUpAt && lead.followUpAt) note(lead, who, `Follow-up set for ${dayLabel(lead.followUpAt)}`);
  if (lead.quote !== before.quote) note(lead, who, `Estimate: ${usd(lead.quote)}`);
  if (lead.wonAmount !== before.wonAmount && lead.stage === "won") note(lead, who, `Job price: ${usd(lead.wonAmount)}`);
  if (lead.lostReason !== before.lostReason && lead.lostReason) note(lead, who, `Lost reason: ${lead.lostReason}`);
  if (lead.stage === "won" && lead.jobDate !== before.jobDate) note(lead, who, lead.jobDate ? `Job date: ${dayLabel(lead.jobDate)}` : "Job date cleared");
  if (lead.closedAt && before.closedAt && ymd(lead.closedAt) !== ymd(before.closedAt)) note(lead, who, `Closed date: ${dayLabel(lead.closedAt)}`);
  if ((lead.notes || "") !== (before.notes || "")) note(lead, who, "Notes updated");
  if (["name", "phone", "address", "request", "service"].some((f) => lead[f] !== before[f])) note(lead, who, "Details edited");
  lead.updatedAt = new Date().toISOString();
  save();
  res.json(lead);
});

app.delete("/api/leads/:id", allow("owner"), (req, res) => {
  const i = leads.findIndex((l) => l.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: "Lead not found" });
  const [removed] = leads.splice(i, 1);
  save();
  res.json({ ok: true, lead: removed });
});
// Undo a delete: put the lead back exactly as it was.
app.post("/api/leads/restore", allow("owner"), express.json({ limit: "1mb" }), (req, res) => {
  const l = req.body?.lead;
  if (!l || typeof l.id !== "string" || !l.createdAt || typeof l.name !== "string") return res.status(400).json({ error: "Nothing to restore" });
  if (leads.some((x) => x.id === l.id)) return res.json(leads.find((x) => x.id === l.id));
  leads.push(l);
  leads.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  save();
  res.json(l);
});

// ----- lead guy pay (owner) -----
app.post("/api/pay-settings", allow("owner"), express.json(), (req, res) => {
  const b = req.body || {};
  const pay = { ...(quoConfig.pay || {}) };
  if ("leadFee" in b) { const v = num(b.leadFee); if (v === null || v > 1000) return res.status(400).json({ error: "Per-lead pay doesn't look right" }); pay.leadFee = v; }
  if ("rate" in b) { const v = num(b.rate); if (v === null || v > 100) return res.status(400).json({ error: "Commission must be between 0 and 100%" }); pay.rate = v; }
  if ("partnerName" in b) pay.partnerName = String(b.partnerName).trim().slice(0, 60) || DEFAULT_PAY.partnerName;
  if (b.partnerPassword) {
    const problem = passwordProblem(b.partnerPassword, [[quoConfig.team?.vaSalt, quoConfig.team?.vaHash]]);
    if (problem) return res.status(400).json({ error: problem });
    const { salt, hash } = hashPassword(b.partnerPassword);
    pay.partnerSalt = salt; pay.partnerHash = hash; // changing it signs him out everywhere
  }
  if (b.removePartnerLogin) { delete pay.partnerSalt; delete pay.partnerHash; }
  quoConfig.pay = pay;
  saveConfig();
  const p = paySettings();
  res.json({ leadFee: p.leadFee, rate: p.rate, partnerName: p.partnerName, partnerLogin: !!p.partnerHash });
});

// ----- VA login (owner) -----
app.post("/api/team", allow("owner"), express.json(), (req, res) => {
  const b = req.body || {};
  const team = { ...(quoConfig.team || {}) };
  if ("vaName" in b) team.vaName = String(b.vaName).trim().slice(0, 60) || "VA";
  if ("ownerName" in b) quoConfig.ownerName = String(b.ownerName).trim().slice(0, 60) || "Chase";
  if (b.vaPassword) {
    const problem = passwordProblem(b.vaPassword, [[quoConfig.pay?.partnerSalt, quoConfig.pay?.partnerHash]]);
    if (problem) return res.status(400).json({ error: problem });
    const { salt, hash } = hashPassword(b.vaPassword);
    team.vaSalt = salt; team.vaHash = hash;
  }
  if (b.removeVaLogin) { delete team.vaSalt; delete team.vaHash; }
  quoConfig.team = team;
  saveConfig();
  res.json({ vaName: vaName(), vaLogin: !!quoConfig.team.vaHash, ownerName: ownerName() });
});

app.post("/api/payouts", allow("owner"), express.json(), (req, res) => {
  const key = String(req.body?.weekStart || "");
  const week = computeWeeks(leads, payouts, paySettings()).find((w) => w.weekStart === key);
  if (!week) return res.status(404).json({ error: "Week not found" });
  if (week.status === "in_progress") return res.status(400).json({ error: "This week isn't over yet" });
  payouts = payouts.filter((p) => p.weekStart !== key);
  payouts.push({ ...snapshotWeek(week, paySettings()), note: String(req.body?.note || "").slice(0, 200) });
  savePayouts();
  res.json({ ok: true });
});
app.delete("/api/payouts/:weekStart", allow("owner"), (req, res) => {
  payouts = payouts.filter((p) => p.weekStart !== req.params.weekStart);
  savePayouts();
  res.json({ ok: true });
});

// ----- lead guy's view (lead guy, or the owner previewing it) -----
const PARTNER_STATUS = { won: "Closed", lost: "Not closed", bad_fit: "Not a good fit", new: "In progress", contacted: "In progress", quoted: "In progress", follow_up: "In progress" };
export const shortName = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
};
app.get("/api/partner", allow("partner", "owner"), (req, res) => {
  const pay = paySettings();
  // Only what he needs. No customer phone numbers, addresses, last names, notes or messages ever leave the server.
  const mine = leads.filter((l) => l.fromLeadGuy).map((l) => {
    const e = leadEarning(l, pay);
    return {
      id: l.id, createdAt: l.createdAt, name: shortName(l.name), service: l.service,
      status: PARTNER_STATUS[l.stage] || "In progress",
      price: l.stage === "won" ? l.wonAmount : null, closedAt: l.stage === "won" ? l.closedAt : null,
      jobDate: l.stage === "won" ? l.jobDate : null,
      fee: e.fee, commission: e.commission, earned: e.total,
    };
  });
  res.json({ viewer: req.role, name: pay.partnerName, leadFee: pay.leadFee, rate: pay.rate, leads: mine, weeks: computeWeeks(leads, payouts, pay) });
});

// ----- settings -----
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
function fmtUS(e) { const d = String(e || "").replace(/\D/g, "").slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(e || ""); }
const quoError = (r) => `Quo said ${r.status}: ${r.json?.message || r.text.slice(0, 200)}`;

app.get("/api/settings", allow("owner", "va"), (req, res) => {
  const out = {
    message: messageTemplate(), defaultMessage: DEFAULT_MESSAGE, customMessage: !!quoConfig.messageTemplate,
    fromLine: quoConfig.phoneNumber ? fmtUS(quoConfig.phoneNumber) : null, company: COMPANY,
  };
  const fs = followupSettings();
  out.followups = { enabled: fs.enabled, steps: fs.steps, startHour: fs.startHour, endHour: fs.endHour, sendHour: fs.sendHour, custom: !!quoConfig.followups?.steps };
  out.defaultFollowups = DEFAULT_FOLLOWUPS.steps;
  const es = estimateSettings();
  out.estimateFollowups = { enabled: es.enabled, steps: es.steps, afterNoReply: es.afterNoReply, followUpInDays: es.followUpInDays, custom: !!quoConfig.estimateFollowups?.steps };
  if (req.role === "owner") {
    const pay = paySettings();
    Object.assign(out, {
      connected: !!(phoneNumberId() && webhookKey()), quoKeySet: !!QUO_API_KEY, canTest: !!quoConfig.webhookId,
      line: phoneNumberId() ? { id: phoneNumberId(), name: quoConfig.name || "Quo line", number: quoConfig.phoneNumber ? fmtUS(quoConfig.phoneNumber) : null } : null,
      lastReceivedAt: webhookStatus.lastReceivedAt,
      leadSources: leadSources().map(fmtUS),
      activity: activity.slice(0, 30),
      pay: { leadFee: pay.leadFee, rate: pay.rate, partnerName: pay.partnerName, partnerLogin: !!pay.partnerHash },
      team: { vaName: vaName(), vaLogin: !!quoConfig.team?.vaHash, ownerName: ownerName() },
    });
  }
  res.json(out);
});

app.post("/api/settings/message", allow("owner", "va"), express.json(), (req, res) => {
  const b = req.body || {};
  if (b.reset) delete quoConfig.messageTemplate;
  else {
    const text = String(b.message || "").trim();
    if (!text) return res.status(400).json({ error: "The text can't be empty" });
    if (text.length > 480) return res.status(400).json({ error: "Keep it under 480 characters" });
    quoConfig.messageTemplate = text;
  }
  saveConfig();
  res.json({ message: messageTemplate(), customMessage: !!quoConfig.messageTemplate });
});

app.post("/api/settings/followups", allow("owner", "va"), express.json(), (req, res) => {
  const b = req.body || {}, est = b.kind === "estimate";
  const key = est ? "estimateFollowups" : "followups";
  const next = { ...(quoConfig[key] || {}) };
  if (b.reset) delete next.steps;
  if ("enabled" in b) next.enabled = !!b.enabled;
  if (est && "afterNoReply" in b) next.afterNoReply = b.afterNoReply === "stay" ? "stay" : "follow_up";
  if (est && "followUpInDays" in b) {
    const d = Math.round(Number(b.followUpInDays));
    if (!Number.isFinite(d) || d < 1 || d > 60) return res.status(400).json({ error: "Pick between 1 and 60 days" });
    next.followUpInDays = d;
  }
  if ("steps" in b && !b.reset) {
    const steps = (Array.isArray(b.steps) ? b.steps : []).map((x) => ({ day: Math.round(Number(x.day)), text: String(x.text || "").trim() })).filter((x) => x.text);
    if (!steps.length) return res.status(400).json({ error: "Keep at least one text" });
    if (steps.length > 3) return res.status(400).json({ error: "Use up to 3 texts" });
    if (!est) steps[0].day = 0;
    for (let i = 0; i < steps.length; i++) {
      const d = steps[i].day;
      if (!Number.isFinite(d) || d < (est ? 1 : 0) || d > 30) return res.status(400).json({ error: est ? "Days must be between 1 and 30" : "Days must be between 0 and 30" });
      if (i && d <= steps[i - 1].day) return res.status(400).json({ error: "Each text has to go out on a later day than the one before" });
      if (steps[i].text.length > 480) return res.status(400).json({ error: "Keep each text under 480 characters" });
    }
    next.steps = steps;
  }
  quoConfig[key] = next;
  saveConfig();
  const ks = est ? estimateSettings() : followupSettings();
  res.json({ enabled: ks.enabled, steps: ks.steps, afterNoReply: ks.afterNoReply, followUpInDays: ks.followUpInDays, custom: !!quoConfig[key]?.steps });
});

app.post("/api/settings/lead-sources", allow("owner"), express.json(), (req, res) => {
  const list = Array.isArray(req.body?.numbers) ? req.body.numbers : String(req.body?.numbers || "").split(/[\n,;]+/);
  const raw = list.map((x) => String(x).trim()).filter(Boolean);
  const bad = raw.filter((x) => !toE164(x));
  if (bad.length) return res.status(400).json({ error: `These don't look like US phone numbers: ${bad.join(", ")}` });
  quoConfig.leadSources = [...new Set(raw.map(toE164))];
  saveConfig();
  res.json({ leadSources: leadSources().map(fmtUS) });
});

app.get("/api/settings/quo-lines", allow("owner"), async (req, res) => {
  if (!QUO_API_KEY) return res.status(400).json({ error: "QUO_API_KEY isn't set in Render yet" });
  const r = await quo("GET", "/phone-numbers");
  if (!r.ok) return res.status(502).json({ error: quoError(r) });
  res.json({ lines: (r.json?.data || []).map((n) => ({ id: n.id, name: n.name || "Quo line", number: fmtUS(n.phoneNumber || n.formattedNumber) })) });
});

app.post("/api/settings/quo-connect", allow("owner"), express.json(), async (req, res) => {
  const id = String(req.body?.phoneNumberId || "");
  const lines = await quo("GET", "/phone-numbers");
  const line = (lines.json?.data || []).find((n) => n.id === id);
  if (!line) return res.status(404).json({ error: "That line wasn't found in Quo" });
  const url = `${req.protocol}://${req.get("host")}/webhooks/quo`;
  // Remove any earlier webhook pointing at this app so leads aren't delivered twice.
  const existing = await quo("GET", "/webhooks");
  for (const w of existing.json?.data || []) if (w.url === url) await quo("DELETE", `/webhooks/${w.id}`);
  const created = await quo("POST", "/webhooks", { url, events: ["message.received"], resourceIds: [id], label: "Kidd's ProWash speed-to-lead" });
  if (!created.ok) return res.status(502).json({ error: quoError(created) });
  const key = findSigningKey(created.json);
  if (!key) return res.status(502).json({ error: "Quo made the connection but didn't send a signing key back" });
  quoConfig = {
    ...quoConfig,
    phoneNumberId: id, phoneNumber: line.phoneNumber || line.formattedNumber, name: line.name,
    webhookId: created.json?.data?.id || created.json?.id || null, webhookKey: key, connectedAt: new Date().toISOString(),
  };
  saveConfig();
  res.json({ ok: true, line: { id, name: line.name, number: fmtUS(line.phoneNumber || line.formattedNumber) } });
});

app.post("/api/settings/quo-test", allow("owner"), async (req, res) => {
  if (!quoConfig.webhookId) return res.status(400).json({ error: "Connect a Quo line first" });
  const r = await quo("POST", `/webhooks/${quoConfig.webhookId}/events/test`, { eventType: "message.received" });
  if (!r.ok) return res.status(502).json({ error: quoError(r) });
  res.json({ ok: true });
});

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => console.log(`Listening on ${PORT}`));
}
