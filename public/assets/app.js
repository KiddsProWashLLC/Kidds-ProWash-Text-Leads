"use strict";
/* Kidd's ProWash Leads — one app, three menus (owner, VA, lead guy). Styled to the ReWash Club brief. */

// ---------- helpers ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ICONS = {
  overview: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  leads: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  calendar: '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  nav: '<path d="M3 11 22 2l-9 19-2-8-8-2z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  sort: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
const DAY = 864e5;
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const money = (n, cents) => n == null || n === "" ? "—" : Number(n).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
const money2 = (n) => n == null ? "—" : money(n, Math.round(Number(n) * 100) % 100 !== 0);
const sod = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const wkStart = (d) => { const x = sod(d); x.setDate(x.getDate() - x.getDay()); return x; };
const ymdL = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const fromYmd = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
// Everything is shown and decided in Eastern time, whatever time zone the phone is in.
const ET = "America/New_York";
const etYmd = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: ET });
const fmtD = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: ET }) : "—";
const fmtDY = (d) => d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: ET }) : "—";
const fmtDT = (d) => d ? new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: ET }) : "—";
const ago = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 6e4); if (m < 1) return "just now"; if (m < 60) return `${m}m ago`; const h = Math.round(m / 60); if (h < 24) return `${h}h ago`; const d = Math.round(h / 24); return d < 30 ? `${d}d ago` : fmtD(iso); };
const fmtPhone = (p) => { const d = String(p || "").replace(/\D/g, "").slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : (p || ""); };
const initials = (n) => String(n || "?").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
const plural = (n, w, ws) => `${n.toLocaleString("en-US")} ${n === 1 ? w : (ws || w + "s")}`;
const inR = (iso, r) => { if (!r || !r.start) return true; if (!iso) return false; const t = Date.parse(iso); return t >= +r.start && t < +r.end; };
const store = { get(k, d) { try { const v = localStorage.getItem("kpw_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("kpw_" + k, JSON.stringify(v)); } catch {} } };

async function api(path, opts = {}) {
  const r = await fetch(path, { method: opts.method || "GET", headers: opts.body ? { "Content-Type": "application/json" } : {}, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: "no-store" });
  if (r.status === 401) { location.href = "/login"; throw new Error("Signed out"); }
  let j = {}; try { j = await r.json(); } catch {}
  if (!r.ok) throw new Error(j.error || "Something went wrong. Try again.");
  return j;
}

// ---------- state ----------
const S = { role: null, me: null, preview: false, data: null, partner: null, settings: null, view: null };
const STAGE = { new: ["New", "brand"], contacted: ["Contacted", "idle"], quoted: ["Estimate sent", "info"], follow_up: ["Follow up", "warn"], won: ["Won", "ok"], lost: ["Lost", "bad"], bad_fit: ["Not a good fit", "idle"] };
const STAGE_ORDER = ["new", "contacted", "quoted", "follow_up", "won", "lost", "bad_fit"];
const OPEN = ["new", "contacted", "quoted", "follow_up"];
const today0 = () => sod(new Date());
const fuState = (l) => {
  if (l.stage !== "follow_up") return null;
  if (!l.followUpAt) return "none";
  const d = etYmd(l.followUpAt), t = etYmd(new Date());
  return d < t ? "overdue" : d === t ? "today" : "upcoming";
};
const replied = (l) => ["follow_up", "quoted"].includes(l.stage) && l.seq?.status === "replied";
const KIND_TITLE = { estimate: "Estimate follow-up texts", followup: "Follow-up texts" };
function seqPill(l) {
  const q = l.seq; if (!q) return "";
  if (q.status === "active") return `<span class="pill info">${q.kind === "estimate" ? "Estimate texts" : "Texts"} scheduled</span>`;
  if (q.status === "replied") return `<span class="pill ok">Replied</span>`;
  if (q.status === "done") return `<span class="pill idle">No reply after ${q.sent.filter((x) => x.status === "sent").length} texts</span>`;
  return `<span class="pill idle">Texts stopped</span>`;
}
function stagePill(stage, l) {
  let [t, c] = STAGE[stage] || ["—", "idle"];
  if (l && fuState(l) === "overdue") c = "bad";
  return `<span class="pill ${c}">${t}</span>`;
}
const earning = (l) => {
  const pay = S.data?.pay; if (!pay || !l.fromLeadGuy) return 0;
  return r2(l.stage === "won" ? (l.wonAmount ? l.wonAmount * pay.rate / 100 : 0) : pay.leadFee);
};

// ---------- nav ----------
const NAV = {
  owner: [["overview", "Overview", "overview"], ["leads", "Leads", "leads"], ["payouts", "Payouts", "wallet"], ["settings", "Settings", "settings"]],
  va: [["leads", "Leads", "leads"], ["followups", "Follow-ups", "calendar"], ["settings", "Settings", "settings"]],
  partner: [["mypay", "My pay", "wallet"], ["myleads", "My leads", "leads"]],
};
const navRole = () => (S.preview ? "partner" : S.role);
function badgeFor(key) {
  if (key === "followups" && S.data) {
    const n = S.data.leads.filter((l) => replied(l) || ["overdue", "today"].includes(fuState(l))).length;
    const bad = S.data.leads.some((l) => replied(l) || fuState(l) === "overdue");
    return n ? { n, tone: bad ? "bad" : "warn" } : null;
  }
  if (key === "payouts" && S.data?.weeks) {
    const n = S.data.weeks.filter((w) => w.status === "due").length;
    return n ? { n, tone: S.data.weeks.some((w) => w.status === "due" && fromYmd(w.payDate) < today0()) ? "bad" : "warn" } : null;
  }
  return null;
}
function renderNav() {
  const items = NAV[navRole()];
  const roleLabel = { owner: "Owner", va: "VA", partner: "Lead partner" }[S.role];
  $("#sideNav").innerHTML = items.map(([k, t, i]) => { const b = badgeFor(k); return `<a href="#${k}" class="${S.view === k ? "on" : ""}" ${S.view === k ? 'aria-current="page"' : ""}>${ic(i)}<span>${t}</span>${b ? `<span class="cnt ${b.tone}">${b.n}</span>` : ""}</a>`; }).join("");
  $("#sideMe").innerHTML = `<span class="av">${esc(initials(S.me.name))}</span><div><b>${esc(S.me.name)}</b><span>${roleLabel}</span></div><a class="iconbtn" href="/logout" title="Sign out" aria-label="Sign out">${ic("out")}</a>`;
  const tab = items.map(([k, t, i]) => { const b = badgeFor(k); return `<a href="#${k}" class="${S.view === k ? "on" : ""}" ${S.view === k ? 'aria-current="page"' : ""} aria-label="${t}">${ic(i)}<span>${t}</span>${b ? `<span class="dot">${b.n}</span>` : ""}</a>`; }).join("");
  $("#tabbar").innerHTML = tab;
  $("#rail").innerHTML = items.map(([k, t, i]) => { const b = badgeFor(k); return `<a href="#${k}" class="${S.view === k ? "on" : ""}" aria-label="${t}" title="${t}">${ic(i)}${b ? `<span class="dot">${b.n}</span>` : ""}</a>`; }).join("");
  const canAdd = ["owner", "va"].includes(S.role) && !S.preview;
  $("#topActs").innerHTML = (canAdd ? `<button class="rb" data-act="add-lead" aria-label="Add lead">${ic("plus")}</button>` : "") + `<a class="rb" href="/logout" aria-label="Sign out">${ic("out")}</a>`;
}

// ---------- layers: drawers, sheets, confirm (phone back swipe closes the top one) ----------
const layers = [];
function openLayer(nodes, { onClose, focus } = {}) {
  const host = $("#layer"), opener = document.activeElement;
  const els = nodes.map((html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); const el = t.content.firstElementChild; host.appendChild(el); return el; });
  layers.push({ els, onClose, opener });
  history.pushState({ kpwLayer: layers.length }, "", location.href);
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => { const f = focus ? $(focus, els[els.length - 1]) : els[els.length - 1].querySelector("button,[href],input,select,textarea"); f?.focus({ preventScroll: true }); });
  return els[els.length - 1];
}
function closeLayer() { if (layers.length) history.back(); }
window.addEventListener("popstate", () => {
  const L = layers.pop();
  if (!L) { route(); return; }
  L.els.forEach((e) => e.remove());
  if (!layers.length) document.body.style.overflow = "";
  L.onClose?.();
  L.opener?.focus?.({ preventScroll: true });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if ($(".menu")) return closeMenu(); if (layers.length) closeLayer(); }
});

function confirmSheet({ title, text, ok = "Delete", danger = true, icon = "trash" }) {
  return new Promise((resolve) => {
    let answer = false;
    const el = openLayer([`<div class="backdrop top" data-cancel></div>`, `<div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="cfT">
      <div class="ci ${danger ? "bad" : "brand"}">${ic(icon)}</div><h3 id="cfT">${esc(title)}</h3><p>${esc(text)}</p>
      <div class="ca"><button class="btn" data-cancel>Cancel</button><button class="btn ${danger ? "danger" : "primary"} main-act" data-ok>${esc(ok)}</button></div></div>`],
    { onClose: () => resolve(answer), focus: "[data-cancel].btn" });
    const host = el.parentElement;
    host.querySelectorAll("[data-cancel]").forEach((b) => b.addEventListener("click", closeLayer));
    $("[data-ok]", el).addEventListener("click", () => { answer = true; closeLayer(); });
  });
}

// ---------- toasts ----------
function toast(msg, { tone = "ok", undo, ms = 5000 } = {}) {
  const icon = { ok: "check", warn: "alert", bad: "alert", brand: "info" }[tone];
  const el = document.createElement("div");
  el.className = "toast" + (tone === "bad" ? " badt" : "");
  el.innerHTML = `<span class="ti ${tone}">${ic(icon)}</span><span class="tm">${esc(msg)}</span>${undo ? `<button class="btn sm ghost" data-undo>Undo</button>` : ""}<button class="tx" aria-label="Dismiss">${ic("x")}</button><span class="bar" style="background:var(--${tone === "brand" ? "brand" : tone});animation-duration:${ms}ms"></span>`;
  const done = () => { el.remove(); };
  el.querySelector(".tx").onclick = done;
  el.querySelector(".bar").addEventListener("animationend", done);
  if (undo) el.querySelector("[data-undo]").onclick = async () => { done(); try { await undo(); } catch (e) { toast(e.message, { tone: "bad" }); } };
  $("#toasts").prepend(el);
  const all = $$("#toasts .toast"); all.slice(3).forEach((t) => t.remove());
}

// ---------- menus ----------
let menuEl = null;
function closeMenu() { menuEl?.remove(); menuEl = null; }
function openMenu(btn, html, onClick) {
  closeMenu();
  menuEl = document.createElement("div");
  menuEl.className = "menu"; menuEl.setAttribute("role", "menu");
  menuEl.innerHTML = html;
  document.body.appendChild(menuEl);
  const r = btn.getBoundingClientRect(), w = menuEl.offsetWidth, h = menuEl.offsetHeight;
  let left = Math.min(window.innerWidth - w - 12, Math.max(12, r.right - w));
  let top = r.bottom + 6; if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 6);
  menuEl.style.left = left + "px"; menuEl.style.top = top + "px";
  menuEl.addEventListener("click", (e) => { const b = e.target.closest("[data-m]"); if (b) { const v = b.dataset.m; closeMenu(); onClick(v, b); } });
  menuEl.querySelector("button")?.focus();
}
document.addEventListener("click", (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest("[data-menu]")) closeMenu(); }, true);
window.addEventListener("resize", closeMenu);

// ---------- period control ----------
const PKEYS = [["today", "Today"], ["week", "This week"], ["month", "This month"], ["quarter", "This quarter"], ["year", "This year"], ["custom", "Custom"], ["all", "All time"]];
function rangeOf(p, full) {
  const t = today0(), tomorrow = addD(t, 1);
  let r;
  switch (p.k) {
    case "today": { const s = addD(t, p.off); r = { start: s, end: addD(s, 1) }; break; }
    case "week": { const s = addD(wkStart(t), 7 * p.off); r = { start: s, end: addD(s, 7) }; break; }
    case "month": { const s = new Date(t.getFullYear(), t.getMonth() + p.off, 1); r = { start: s, end: new Date(s.getFullYear(), s.getMonth() + 1, 1) }; break; }
    case "quarter": { const q = Math.floor(t.getMonth() / 3) + p.off; const s = new Date(t.getFullYear(), q * 3, 1); r = { start: s, end: new Date(s.getFullYear(), s.getMonth() + 3, 1) }; break; }
    case "year": { const s = new Date(t.getFullYear() + p.off, 0, 1); r = { start: s, end: new Date(s.getFullYear() + 1, 0, 1) }; break; }
    case "custom": { const s = p.from ? fromYmd(p.from) : addD(t, -29); let e = p.to ? addD(fromYmd(p.to), 1) : tomorrow; if (e <= s) e = addD(s, 1); return { start: s, end: e, custom: true }; }
    default: return { start: null, end: null, all: true };
  }
  r.current = p.off === 0 && r.end > tomorrow;
  if (r.current && !full) r.end = tomorrow; // this week / month / year so far
  return r;
}
function prevRange(p) {
  if (p.k === "all") return null;
  const r = rangeOf(p);
  if (p.k === "custom") { const days = Math.round((r.end - r.start) / DAY); return { start: addD(r.start, -days), end: r.start }; }
  const full = rangeOf({ ...p, off: p.off - 1 });
  if (!r.current) return full;
  const days = Math.round((r.end - r.start) / DAY);
  const end = addD(full.start, days);
  return { start: full.start, end: end < full.end ? end : full.end };
}
function periodName(p) {
  if (p.k === "all") return "All time";
  if (p.k === "custom") return "Custom";
  const r = rangeOf(p);
  if (p.off === 0) return PKEYS.find((x) => x[0] === p.k)[1];
  if (p.off === -1) return { today: "Yesterday", week: "Last week", month: "Last month", quarter: "Last quarter", year: "Last year" }[p.k];
  if (p.k === "today") return r.start.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  if (p.k === "week") return `${fmtD(r.start)} – ${fmtD(addD(r.end, -1))}`;
  if (p.k === "month") return r.start.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  if (p.k === "quarter") return `Q${Math.floor(r.start.getMonth() / 3) + 1} ${r.start.getFullYear()}`;
  return String(r.start.getFullYear());
}
const rangeText = (r) => r.start ? `${fmtDY(r.start)} – ${fmtDY(addD(r.end, -1))}` : "Every lead so far";
function periodHtml(id, p) {
  const name = periodName(p);
  return `<div class="period" id="${id}"><button type="button" data-step="-1" aria-label="Earlier" ${p.k === "all" || p.k === "custom" ? "disabled" : ""}>${ic("left")}</button>
    <select aria-label="Period">${PKEYS.map(([k, t]) => `<option value="${k}" ${p.k === k ? "selected" : ""}>${k === p.k ? esc(name) : t}</option>`).join("")}</select>
    <button type="button" data-step="1" aria-label="Later" ${p.k === "all" || p.k === "custom" || p.off >= 0 ? "disabled" : ""}>${ic("right")}</button></div>
    ${p.k === "custom" ? `<span class="custom"><input type="date" aria-label="From" data-from value="${p.from || ymdL(addD(today0(), -29))}"><input type="date" aria-label="To" data-to value="${p.to || ymdL(today0())}"></span>` : ""}`;
}
function wirePeriod(root, id, p, save, rerender) {
  const box = $("#" + id, root); if (!box) return;
  box.querySelector("select").addEventListener("change", (e) => { p.k = e.target.value; p.off = 0; if (p.k === "custom") { p.from ||= ymdL(addD(today0(), -29)); p.to ||= ymdL(today0()); } save(p); rerender(); });
  box.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => { p.off = Math.min(0, p.off + Number(b.dataset.step)); save(p); rerender(); }));
  const c = box.nextElementSibling;
  if (c?.classList.contains("custom")) {
    c.querySelector("[data-from]").addEventListener("change", (e) => { p.from = e.target.value; save(p); rerender(); });
    c.querySelector("[data-to]").addEventListener("change", (e) => { p.to = e.target.value; save(p); rerender(); });
  }
}

// ---------- shared UI pieces ----------
const emptyHtml = (icon, title, text, btn) => `<div class="empty"><span class="ic">${ic(icon)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>${btn || ""}</div>`;
// tone: "good" (green) / "bad" (red) / "" (gray); dir: which way the arrow points
const tileHtml = ({ label, value, change, tone, dir, go, title }) => {
  const tag = go ? "button" : "div";
  const arrow = dir === "up" ? ic("up") : dir === "down" ? ic("down") : "";
  const cls = tone === "good" ? "up" : tone === "bad" ? "down" : "";
  return `<${tag} class="tile" ${go ? `type="button" data-go="${esc(go)}" title="${esc(title || "See the list")}"` : ""}><div class="l">${esc(label)}</div><div class="v">${value}</div><div class="c ${cls}">${arrow}<span>${esc(change || "")}</span></div></${tag}>`;
};
function changeLine(cur, prev, { kind = "pct", goodWhenUp = true, label = "the period before" } = {}) {
  if (prev == null || cur == null) return { text: "", dir: "", good: null };
  let d, text;
  if (kind === "pts") { d = Math.round((cur - prev) * 100); text = `${Math.abs(d)} pts vs ${label}`; }
  else if (!prev) { if (!cur) return { text: `same as ${label}`, dir: "", good: null }; return { text: `up from 0 ${label}`, dir: "up", good: goodWhenUp }; }
  else { d = Math.round((cur - prev) / Math.abs(prev) * 100); text = `${Math.abs(d)}% vs ${label}`; }
  if (!d) return { text: `same as ${label}`, dir: "", good: null };
  return { text, dir: d > 0 ? "up" : "down", good: goodWhenUp ? d > 0 : d < 0 };
}
const changeTile = (t, ch) => ({ ...t, change: ch.text, dir: ch.dir, tone: ch.good == null ? "" : ch.good ? "good" : "bad" });
function downloadCsv(name, rows) {
  const csv = rows.map((r) => r.map((v) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast("Spreadsheet downloaded");
}

// column chart: groups [{label, tip, v: [..]}], series [{name, color}]
function columnChart(el, groups, series, { money: isMoney = true } = {}) {
  const draw = () => {
    const W = Math.max(260, el.clientWidth), H = el.clientHeight || 220, L = 52, T = 8, B = 24;
    const shown = series.map((s, i) => ({ ...s, i })).filter((s) => !s.hidden);
    const max = Math.max(1, ...groups.flatMap((g) => shown.map((s) => g.v[s.i] || 0)));
    const nice = (v) => { const m = Math.pow(10, Math.floor(Math.log10(v))); for (const f of [1, 2, 2.5, 5, 10]) if (f * m >= v) return f * m; return v; };
    const yMax = nice(max), y = (v) => T + (H - T - B) * (1 - v / yMax);
    const gw = (W - L) / Math.max(1, groups.length);
    const bw = Math.max(2, Math.min(28, (gw * 0.7 - 2 * (shown.length - 1)) / Math.max(1, shown.length)));
    const fmtAxis = (v) => isMoney ? (v >= 1000 ? `$${(v / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : `$${v}`) : v;
    let g = "";
    for (let i = 0; i <= 4; i++) { const v = yMax * i / 4, yy = y(v); g += `<line x1="${L}" x2="${W}" y1="${yy}" y2="${yy}" stroke="${i ? "#eef0f3" : "#e4e7eb"}"/><text x="${L - 8}" y="${yy + 4}" text-anchor="end">${fmtAxis(v)}</text>`; }
    const every = Math.ceil(groups.length / Math.max(2, Math.floor((W - L) / 64)));
    groups.forEach((gr, gi) => {
      const total = shown.length * bw + (shown.length - 1) * 2, x0 = L + gi * gw + (gw - total) / 2;
      shown.forEach((s, si) => {
        const v = gr.v[s.i] || 0, x = x0 + si * (bw + 2), top = y(v), h = y(0) - top;
        if (h > 0.5) { const rr = Math.min(4, bw / 2, h); g += `<path d="M${x},${y(0)} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + bw - rr} Q${x + bw},${top} ${x + bw},${top + rr} V${y(0)} Z" fill="${s.color}"/>`; }
      });
      g += `<rect x="${L + gi * gw}" y="${T}" width="${gw}" height="${H - T - B}" fill="transparent" data-g="${gi}"/>`;
      if (gi % every === 0) g += `<text x="${L + gi * gw + gw / 2}" y="${H - 6}" text-anchor="middle" style="text-anchor:middle">${esc(gr.label)}</text>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Chart">${g}</svg>`;
    const tip = el.parentElement.querySelector(".tip");
    const show = (e) => {
      const r = e.target.closest("[data-g]"); if (!r) { tip.classList.add("hide"); return; }
      const gr = groups[+r.dataset.g];
      tip.innerHTML = `<b>${esc(gr.tip || gr.label)}</b>` + shown.map((s) => `<div><span>${esc(s.name)}</span><span>${isMoney ? money2(gr.v[s.i] || 0) : gr.v[s.i] || 0}</span></div>`).join("") + (gr.extra || "");
      tip.classList.remove("hide");
      const box = el.parentElement.getBoundingClientRect(), rb = r.getBoundingClientRect();
      let left = rb.left - box.left + rb.width / 2 - tip.offsetWidth / 2;
      left = Math.max(8, Math.min(box.width - tip.offsetWidth - 8, left));
      tip.style.left = left + "px"; tip.style.top = Math.max(4, rb.top - box.top - 8) + "px";
    };
    el.onmousemove = show; el.onclick = show; el.onmouseleave = () => tip.classList.add("hide");
  };
  draw();
  if (el._ro) el._ro.disconnect();
  el._ro = new ResizeObserver(() => { if (Math.abs((el._w || 0) - el.clientWidth) > 2) { el._w = el.clientWidth; draw(); } });
  el._ro.observe(el);
  return draw;
}
const rankedHtml = (rows, fmt) => {
  if (!rows.length) return "";
  const max = Math.max(...rows.map((r) => r.v)) || 1;
  return `<div class="ranked">${rows.map((r) => `<div class="rk"><span class="lb" title="${esc(r.label)}">${esc(r.label)}</span><span class="tr"><span class="bar" style="display:block;width:${Math.max(2, r.v / max * 100)}%"></span></span><span class="vl">${fmt(r.v, r)}</span></div>`).join("")}</div>`;
};

// ---------- data ----------
async function loadData() {
  if (S.role === "owner" || S.role === "va") S.data = await api("/api/leads");
  if (S.role === "partner" || S.preview) S.partner = await api("/api/partner");
}
async function refresh() { try { await loadData(); renderNav(); VIEWS[S.view]?.(true); } catch {} }

// ====================================================================
// OVERVIEW (owner)
// ====================================================================
function metrics(r) {
  const L = S.data.leads, pay = S.data.pay;
  const added = L.filter((l) => inR(l.createdAt, r));
  const won = L.filter((l) => l.stage === "won" && inR(l.closedAt, r));
  const priced = won.filter((l) => l.wonAmount != null);
  const revenue = r2(priced.reduce((a, l) => a + l.wonAmount, 0));
  const guyFees = added.filter((l) => l.fromLeadGuy).length * pay.leadFee;
  const guyCom = r2(won.filter((l) => l.fromLeadGuy).reduce((a, l) => a + (l.wonAmount || 0), 0) * pay.rate / 100);
  const decided = added.filter((l) => l.stage === "won" || l.stage === "lost");
  return {
    added, won, priced, revenue, guyPay: r2(guyFees + guyCom), keep: r2(revenue - guyFees - guyCom),
    closeRate: decided.length ? added.filter((l) => l.stage === "won").length / decided.length : null, decided,
    avgJob: priced.length ? revenue / priced.length : null,
  };
}
function goLeads(filters) {
  const F = leadsState();
  Object.assign(F, { status: [], service: [], lost: [], fu: [], source: "", closed: null, q: "", shown: 50 }, filters);
  if (!filters.p) F.p = { k: "all", off: 0 };
  store.set("p_leads", F.p);
  location.hash = "#leads";
}
function viewOverview() {
  const p = S.ovP ||= store.get("p_overview", { k: "month", off: 0 });
  const r = rangeOf(p), pr = prevRange(p);
  const M = metrics(r), P = pr ? metrics(pr) : null;
  const cmpLabel = p.k === "all" ? "" : (p.off === 0 && p.k !== "custom" ? { today: "yesterday", week: "last week", month: "last month", quarter: "last quarter", year: "last year" }[p.k] : "the period before");
  const cl = (a, b, o) => P ? changeLine(a, b, { label: cmpLabel, ...o }) : { text: "", tone: "" };
  const closedRange = r.start ? { start: +r.start, end: +r.end, label: periodName(p) } : null;
  const wonFilter = { status: ["won"], closed: closedRange, p: { k: "all", off: 0 } };
  const addedFilter = { p: { ...p } };
  const tiles = [
    changeTile({ label: "Revenue", value: money(M.revenue), go: JSON.stringify(wonFilter), title: "See the won jobs" }, cl(M.revenue, P?.revenue)),
    changeTile({ label: "You keep", value: money(M.keep), go: JSON.stringify(wonFilter), title: "After lead guy pay" }, cl(M.keep, P?.keep)),
    changeTile({ label: "Close rate", value: M.closeRate == null ? "—" : Math.round(M.closeRate * 100) + "%", go: JSON.stringify({ ...addedFilter, status: ["won", "lost"] }), title: "Won and lost leads" }, cl(M.closeRate, P?.closeRate, { kind: "pts" })),
    changeTile({ label: "Average job", value: M.avgJob == null ? "—" : money(M.avgJob), go: JSON.stringify(wonFilter) }, cl(M.avgJob, P?.avgJob)),
    changeTile({ label: "Leads", value: M.added.length.toLocaleString("en-US"), go: JSON.stringify(addedFilter) }, cl(M.added.length, P?.added.length)),
    changeTile({ label: "Won jobs", value: M.won.length.toLocaleString("en-US"), go: JSON.stringify(wonFilter) }, cl(M.won.length, P?.won.length)),
  ];
  // chart buckets
  const span = r.start ? (r.end - r.start) / DAY : 400;
  const auto = span <= 14 ? "day" : span <= 120 ? "week" : "month";
  const grain = S.ovGroup || auto;
  const first = r.start || sod(Math.min(Date.now(), ...S.data.leads.map((l) => Date.parse(l.createdAt))));
  const end = r.end || addD(today0(), 1);
  const buckets = [];
  let s = grain === "day" ? sod(first) : grain === "week" ? wkStart(first) : new Date(first.getFullYear(), first.getMonth(), 1);
  while (s < end && buckets.length < 120) {
    const e = grain === "day" ? addD(s, 1) : grain === "week" ? addD(s, 7) : new Date(s.getFullYear(), s.getMonth() + 1, 1);
    buckets.push({ start: s, end: e }); s = e;
  }
  const shiftDays = pr ? Math.round((r.start - pr.start) / DAY) : 0;
  const groups = buckets.map((b0) => {
    // clip the first and last bucket to the period so nothing outside it is counted
    const b = { start: r.start && b0.start < r.start ? r.start : b0.start, end: r.end && b0.end > r.end ? r.end : b0.end };
    const m = metrics(b), pm = pr ? metrics({ start: addD(b.start, -shiftDays), end: addD(b.end, -shiftDays) }) : null;
    const label = grain === "month" ? b0.start.toLocaleDateString("en-US", { month: "short" }) : fmtD(b.start);
    const tip = grain === "week" ? `${fmtD(b.start)} – ${fmtD(addD(b.end, -1))}` : grain === "month" ? b0.start.toLocaleDateString("en-US", { month: "long", year: "numeric" }) : b.start.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    return { label, tip, v: [m.revenue, m.guyPay, pm ? pm.revenue : 0], extra: `<div><span>You keep</span><span>${money2(m.keep)}</span></div>` };
  });
  const series = [{ name: "Revenue", color: "#d23c08" }, { name: "Lead guy pay", color: "#2a1747" }, { name: "Previous period", color: "#c3cad3", hidden: !S.ovPrev || !pr }];

  const svc = {}; M.won.forEach((l) => { svc[l.service] = (svc[l.service] || 0) + (l.wonAmount || 0); });
  const svcRows = Object.entries(svc).map(([label, v]) => ({ label, v, n: M.won.filter((l) => l.service === label).length })).sort((a, b) => b.v - a.v);
  const lostL = M.added.filter((l) => l.stage === "lost"); const lr = {}; lostL.forEach((l) => { const k = l.lostReason || "No reason given"; lr[k] = (lr[k] || 0) + 1; });
  const lostRows = Object.entries(lr).map(([label, v]) => ({ label, v })).sort((a, b) => b.v - a.v);
  const due = S.data.leads.filter((l) => replied(l) || ["overdue", "today"].includes(fuState(l)))
    .sort((a, b) => (replied(b) - replied(a)) || Date.parse(a.followUpAt) - Date.parse(b.followUpAt));

  $("#page").innerHTML = `
  <div class="ph"><div><h1>Overview</h1><p>${esc(rangeText(r))}${P ? ` · compared with ${esc(cmpLabel)}` : ""}</p></div>
    <div class="acts">${periodHtml("ovP", p)}
      <select class="sel" id="ovGroup" aria-label="Group by">${["day", "week", "month"].map((g) => `<option value="${g}" ${grain === g ? "selected" : ""}>By ${g}</option>`).join("")}</select></div></div>
  <div class="stack">
    <div class="tiles six">${tiles.map(tileHtml).join("")}</div>
    <div class="cols">
      <div class="stack">
        <section class="card"><div class="card-h"><h2>Revenue by ${grain}</h2><span class="meta">${esc(periodName(p))}</span></div>
          <div class="chart"><div class="legend">${series.map((sr, i) => i === 2 ? (pr ? `<button type="button" id="prevT" aria-pressed="${!sr.hidden}"><i style="background:${sr.color}"></i>${sr.name}</button>` : "") : `<span><i style="background:${sr.color}"></i>${sr.name}</span>`).join("")}</div>
          <div class="plot" id="ovChart" style="height:var(--ph,220px)"></div><div class="tip hide"></div></div></section>
        <section class="card"><div class="card-h"><h2>Needs a follow-up</h2><span class="meta">${due.length ? plural(due.length, "lead") : ""}</span>${due.length ? `<span class="r"><button class="btn sm ghost" data-go='${esc(JSON.stringify({ status: ["follow_up"], fu: ["overdue", "today"] }))}'>See all</button></span>` : ""}</div>
          ${due.length ? `<div class="rows" style="display:block">${due.slice(0, 8).map((l) => { const st = fuState(l); return `<button class="row" data-open="${l.id}"><b>${esc(l.name)}</b><span class="rt">${replied(l) ? `<span class="pill ok">Replied</span>` : `<span class="pill ${st === "overdue" ? "bad" : "warn"}">${st === "overdue" ? `Overdue · ${fmtD(l.followUpAt)}` : "Today"}</span>`}</span><span class="s">${esc(l.service)}${l.quote != null ? ` · est. ${money(l.quote)}` : ""} · ${esc(fmtPhone(l.phone))}</span></button>`; }).join("")}</div>` : emptyHtml("calendar", "No follow-ups due", "Leads with a follow-up date show up here on the day they're due.")}
        </section>
      </div>
      <div class="stack">
        <section class="card"><div class="card-h"><h2>Results by service</h2><span class="meta">won jobs</span></div><div class="card-b">${svcRows.length ? rankedHtml(svcRows, (v) => money(v)) : emptyHtml("overview", "No won jobs yet", "Revenue by service shows up once jobs are marked Won in this period.")}</div></section>
        <section class="card"><div class="card-h"><h2>Why jobs are lost</h2><span class="meta">${lostL.length ? plural(lostL.length, "lead") : ""}</span></div><div class="card-b">${lostRows.length ? rankedHtml(lostRows, (v) => v) : emptyHtml("check", "No lost jobs", "Reasons show up here when leads from this period are marked Lost.")}</div></section>
      </div>
    </div>
  </div>`;
  const ph = window.matchMedia("(max-width:900px),(max-width:1000px) and (max-height:500px) and (pointer:coarse)").matches ? 180 : 220;
  $("#ovChart").style.height = ph + "px";
  columnChart($("#ovChart"), groups, series);
  wirePeriod($("#page"), "ovP", p, (v) => store.set("p_overview", v), () => { S.ovGroup = null; viewOverview(); });
  $("#ovGroup").addEventListener("change", (e) => { S.ovGroup = e.target.value; viewOverview(); });
  $("#prevT")?.addEventListener("click", () => { S.ovPrev = !S.ovPrev; viewOverview(); });
}

// ====================================================================
// LEADS (owner + VA)
// ====================================================================
function leadsState() {
  return S.leadsF ||= { q: "", status: [], service: [], lost: [], fu: [], source: "", closed: null, sort: store.get("sort_leads", "added_desc"), shown: 50, p: store.get("p_leads", { k: "all", off: 0 }) };
}
function leadPass(l, F, skipStatus) {
  if (!skipStatus && F.status.length && !F.status.includes(l.stage)) return false;
  if (F.service.length && !F.service.includes(l.service)) return false;
  if (F.lost.length && !(l.stage === "lost" && F.lost.includes(l.lostReason || "No reason given"))) return false;
  if (F.fu.length && !F.fu.includes(fuState(l))) return false;
  if (F.source && (F.source === "guy") !== !!l.fromLeadGuy) return false;
  const r = rangeOf(F.p); if (r.start && !inR(l.createdAt, r)) return false;
  if (F.closed && !(l.stage === "won" && inR(l.closedAt, { start: F.closed.start, end: F.closed.end }))) return false;
  if (F.q) {
    const q = F.q.toLowerCase(), qd = q.replace(/\D/g, "");
    if (![l.name, l.address, l.request, l.notes, l.service].some((v) => String(v || "").toLowerCase().includes(q)) && !(qd.length >= 3 && String(l.phone || "").includes(qd))) return false;
  }
  return true;
}
const SORTS = [["added_desc", "Newest first"], ["added_asc", "Oldest first"], ["name", "Name A–Z"], ["fu", "Follow-up date"], ["quote", "Estimate, high to low"], ["price", "Job price, high to low"], ["closed", "Recently closed"]];
function sortLeads(rows, k) {
  const by = {
    added_desc: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt), added_asc: (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
    name: (a, b) => a.name.localeCompare(b.name), fu: (a, b) => (Date.parse(a.followUpAt) || 9e15) - (Date.parse(b.followUpAt) || 9e15),
    quote: (a, b) => (b.quote ?? -1) - (a.quote ?? -1), price: (a, b) => (b.stage === "won" ? b.wonAmount ?? -1 : -2) - (a.stage === "won" ? a.wonAmount ?? -1 : -2),
    closed: (a, b) => (Date.parse(b.closedAt) || 0) - (Date.parse(a.closedAt) || 0),
  };
  return rows.sort(by[k] || by.added_desc);
}
const FU_LABEL = { overdue: "Overdue", today: "Due today", upcoming: "Upcoming", none: "No date" };
function activePills(F) {
  const out = [];
  if (F.status.length > 1) out.push(["status", `Status: ${F.status.map((s) => STAGE[s][0]).join(", ")}`]);
  F.service.forEach((s) => out.push(["service:" + s, s]));
  F.lost.forEach((s) => out.push(["lost:" + s, `Lost: ${s}`]));
  F.fu.forEach((s) => out.push(["fu:" + s, `Follow-up: ${FU_LABEL[s]}`]));
  if (F.source) out.push(["source", F.source === "guy" ? "From lead guy" : "Other sources"]);
  if (F.closed) out.push(["closed", `Closed: ${F.closed.label}`]);
  if (F.p.k !== "all") out.push(["p", `Added: ${periodName(F.p)}`]);
  return out;
}
function viewLeads() {
  const F = leadsState();
  F.p = store.get("p_leads", F.p);
  $("#page").innerHTML = `
  <div class="ph"><div><h1>Leads</h1><p>${S.role === "va" ? "Your working list. Tap a lead to update it." : "Every lead, with what happened to it."}</p></div>
    <div class="acts">${periodHtml("lP", F.p)}<button class="btn primary" data-act="add-lead">${ic("plus")}Add lead</button></div></div>
  <section class="card">
    <div class="lbar">
      <div class="lrow"><label class="search">${ic("search")}<span class="sr">Search leads</span><input type="search" id="lQ" placeholder="Search name, phone, address" value="${esc(F.q)}" autocomplete="off"><button class="clear ${F.q ? "" : "hide"}" id="lQx" type="button" aria-label="Clear search">${ic("x")}</button></label>
        <button class="fbtn" id="lF" type="button">${ic("filter")}<span class="w">Filters</span><span class="badge hide"></span></button></div>
      <div class="chips" id="lChips" role="toolbar" aria-label="Status"></div>
      <div class="afs hide" id="lAf"></div>
      <div class="sum"><p id="lSum"></p><button class="more sortbtn" data-menu id="lSort" aria-label="Sort">${ic("sort")}</button><button class="more" data-menu id="lMore" aria-label="More">${ic("dots")}</button></div>
    </div>
    <div id="lList"></div>
  </section>`;
  wirePeriod($("#page"), "lP", F.p, (v) => store.set("p_leads", v), () => viewLeads());
  const q = $("#lQ");
  q.addEventListener("input", () => { F.q = q.value.trim(); F.shown = 50; $("#lQx").classList.toggle("hide", !q.value); renderLeadsList(); });
  $("#lQx").addEventListener("click", () => { q.value = ""; F.q = ""; $("#lQx").classList.add("hide"); renderLeadsList(); q.focus(); });
  $("#lF").addEventListener("click", () => openLeadFilters());
  $("#lSort").addEventListener("click", (e) => openMenu(e.currentTarget, `<div class="mh">Sort by</div>` + SORTS.map(([k, t]) => `<button data-m="${k}" role="menuitemradio" aria-checked="${F.sort === k}">${F.sort === k ? ic("check") : `<span style="width:18px"></span>`}${t}</button>`).join(""), (k) => { F.sort = k; store.set("sort_leads", k); renderLeadsList(); }));
  $("#lMore").addEventListener("click", (e) => {
    const views = store.get("views_leads", []);
    openMenu(e.currentTarget, `<button data-m="export">${ic("download")}Export to spreadsheet</button><hr><div class="mh">Saved views</div>`
      + views.map((v, i) => `<div class="sv"><button data-m="view:${i}">${ic("eye")}${esc(v.name)}</button><button class="x" data-m="del:${i}" aria-label="Remove ${esc(v.name)}">${ic("x")}</button></div>`).join("")
      + `<button data-m="save">${ic("save")}Save this view</button>`, (m) => {
      if (m === "export") return exportLeads();
      if (m === "save") {
        const name = [F.status.map((s) => STAGE[s][0]).join(" + ") || "All", ...F.service, F.p.k !== "all" ? periodName(F.p) : null, F.q ? `“${F.q}”` : null].filter(Boolean).join(" · ");
        views.push({ name, F: { ...F, shown: 50 } }); store.set("views_leads", views.slice(-12)); toast(`View saved: ${name}`); return;
      }
      const [a, i] = m.split(":");
      if (a === "view") { Object.assign(F, views[+i].F); store.set("p_leads", F.p); viewLeads(); }
      if (a === "del") { views.splice(+i, 1); store.set("views_leads", views); toast("View removed"); }
    });
  });
  renderLeadsList();
}
function filteredLeads(F, skipStatus) { return S.data.leads.filter((l) => leadPass(l, F, skipStatus)); }
function renderLeadsList() {
  const F = leadsState();
  const base = filteredLeads(F, true);
  const chips = [["all", "All", base.length], ...STAGE_ORDER.map((k) => [k, STAGE[k][0], base.filter((l) => l.stage === k).length])];
  const overdue = base.some((l) => fuState(l) === "overdue"), dueToday = base.some((l) => fuState(l) === "today");
  $("#lChips").innerHTML = chips.map(([k, t, n]) => {
    const on = k === "all" ? F.status.length === 0 : F.status.length === 1 && F.status[0] === k;
    const tone = k === "follow_up" ? (overdue ? "bad" : dueToday ? "warn" : "") : "";
    return `<button class="chip" type="button" data-chip="${k}" aria-pressed="${on}">${t}<span class="n ${tone}">${n}</span></button>`;
  }).join("");
  $$("#lChips .chip").forEach((b) => b.addEventListener("click", () => { F.status = b.dataset.chip === "all" ? [] : [b.dataset.chip]; F.shown = 50; renderLeadsList(); }));
  const pills = activePills(F);
  const fb = $("#lF"), badge = fb.querySelector(".badge");
  fb.classList.toggle("on", pills.length > 0); badge.classList.toggle("hide", !pills.length); badge.textContent = pills.length;
  $("#lAf").classList.toggle("hide", !pills.length);
  $("#lAf").innerHTML = pills.map(([k, t]) => `<span class="af">${esc(t)}<button type="button" data-rm="${esc(k)}" aria-label="Remove ${esc(t)}">${ic("x")}</button></span>`).join("") + (pills.length ? `<button class="linkbtn" type="button" data-rm="all">Clear all</button>` : "");
  $$("#lAf [data-rm]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.rm;
    if (k === "all") Object.assign(F, { status: [], service: [], lost: [], fu: [], source: "", closed: null, p: { k: "all", off: 0 } });
    else if (k === "status") F.status = [];
    else if (k === "source") F.source = "";
    else if (k === "closed") F.closed = null;
    else if (k === "p") F.p = { k: "all", off: 0 };
    else { const [g, ...v] = k.split(":"); F[g] = F[g].filter((x) => x !== v.join(":")); }
    store.set("p_leads", F.p);
    if (k === "p" || k === "all") return viewLeads();
    renderLeadsList();
  }));
  const rows = sortLeads(filteredLeads(F), F.sort);
  const wonSum = rows.filter((l) => l.stage === "won").reduce((a, l) => a + (l.wonAmount || 0), 0);
  $("#lSum").innerHTML = `<b>${rows.length.toLocaleString("en-US")}</b> ${rows.length === 1 ? "lead" : "leads"} · <b>${money(wonSum)}</b> in won jobs`;
  const shown = rows.slice(0, F.shown);
  const sortTh = (k, t, r) => `<th class="${r ? "r" : ""}"><button type="button" data-sort="${k}">${t}${F.sort === k ? ic("down") : ""}</button></th>`;
  $("#lList").innerHTML = rows.length ? `
    <table class="tbl lt"><thead><tr>${sortTh("name", "Name")}<th>Service</th><th>Status</th>${sortTh("fu", "Follow-up")}${sortTh("quote", "Estimate", 1)}${sortTh("price", "Job price", 1)}${sortTh("added_desc", "Added")}</tr></thead>
    <tbody>${shown.map((l) => { const st = fuState(l); return `<tr data-open="${l.id}" tabindex="0"><td><div class="who"><span class="av">${esc(initials(l.name))}</span><div><b>${esc(l.name)}</b><span>${esc(fmtPhone(l.phone))}</span></div></div></td>
      <td>${esc(l.service)}</td><td>${stagePill(l.stage, l)}</td>
      <td>${replied(l) ? `<span class="pill ok">Replied</span>` : st && st !== "none" ? `<span class="pill ${st === "overdue" ? "bad" : st === "today" ? "warn" : "idle"}">${st === "today" ? "Today" : fmtD(l.followUpAt)}</span>` : st === "none" ? `<span class="help">No date</span>` : "—"}</td>
      <td class="r">${money(l.quote)}</td><td class="r">${l.stage === "won" ? `<b>${money(l.wonAmount)}</b>` : "—"}</td><td><span title="${esc(fmtDT(l.createdAt))}">${fmtD(l.createdAt)}</span></td></tr>`; }).join("")}</tbody></table>
    <div class="rows">${shown.map((l) => { const st = fuState(l); return `<button class="row" data-open="${l.id}"><b>${esc(l.name)}</b><span class="rt">${stagePill(l.stage, l)}</span>
      <span class="s">${esc(l.service)}${l.stage === "won" ? ` · ${money(l.wonAmount)}` : l.quote != null ? ` · est. ${money(l.quote)}` : ""} · ${st === "overdue" || st === "today" || st === "upcoming" ? `follow up ${st === "today" ? "today" : fmtD(l.followUpAt)}` : fmtD(l.createdAt)}</span></button>`; }).join("")}</div>
    ${rows.length > shown.length ? `<div class="morewrap"><button class="btn" id="lMoreRows">Show ${Math.min(50, rows.length - shown.length)} more</button></div>` : ""}`
    : (S.data.leads.length ? emptyHtml("search", "No leads match", "Try another search or clear some filters.", `<button class="btn" id="lClearAll">Clear filters</button>`) : emptyHtml("inbox", "No leads yet", "New leads show up here the moment they're texted in.", `<button class="btn primary" data-act="add-lead">${ic("plus")}Add lead</button>`));
  $$("#lList [data-sort]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.sort; F.sort = F.sort === k && k === "added_desc" ? "added_asc" : k; store.set("sort_leads", F.sort); renderLeadsList(); }));
  $("#lMoreRows")?.addEventListener("click", () => { F.shown += 50; renderLeadsList(); });
  $("#lClearAll")?.addEventListener("click", () => { Object.assign(F, { q: "", status: [], service: [], lost: [], fu: [], source: "", closed: null, p: { k: "all", off: 0 } }); store.set("p_leads", F.p); viewLeads(); });
}
function exportLeads() {
  const F = leadsState(), rows = sortLeads(filteredLeads(F), F.sort), owner = S.role === "owner";
  downloadCsv(`kidds-prowash-leads-${ymdL(new Date())}.csv`, [
    ["Added", "Name", "Phone", "Address", "Service", "What they want", "Status", "Follow-up", "Estimate", "Job price", "Closed", "Lost reason", "Notes", "Instant text", ...(owner ? ["From lead guy", "Lead guy earns"] : [])],
    ...rows.map((l) => [etYmd(l.createdAt), l.name, fmtPhone(l.phone), l.address, l.service, l.request, STAGE[l.stage][0], l.followUpAt ? etYmd(l.followUpAt) : "", l.quote ?? "", l.stage === "won" ? l.wonAmount ?? "" : "", l.closedAt ? etYmd(l.closedAt) : "", l.lostReason || "", l.notes || "", l.text?.status || "", ...(owner ? [l.fromLeadGuy ? "Yes" : "No", earning(l) || ""] : [])]),
  ]);
}
function openLeadFilters() {
  const F = leadsState();
  const W = JSON.parse(JSON.stringify({ status: F.status, service: F.service, lost: F.lost, fu: F.fu, source: F.source, closed: F.closed, p: F.p }));
  const phone = window.matchMedia("(max-width:900px),(max-width:1000px) and (max-height:500px) and (pointer:coarse)").matches;
  const groups = () => `
    <div class="fg"><h4>Status</h4><div class="opts">${STAGE_ORDER.map((k) => `<button type="button" class="opt" data-g="status" data-v="${k}" aria-pressed="${W.status.includes(k)}">${STAGE[k][0]}</button>`).join("")}</div></div>
    <div class="fg"><h4>Service</h4><div class="opts">${S.data.services.map((k) => `<button type="button" class="opt" data-g="service" data-v="${esc(k)}" aria-pressed="${W.service.includes(k)}">${esc(k)}</button>`).join("")}</div></div>
    <div class="fg"><h4>Date added</h4><div class="dates"><input class="inp" type="date" id="fFrom" aria-label="Added from" value="${W.p.k === "custom" ? W.p.from || "" : W.p.k !== "all" ? ymdL(rangeOf(W.p).start) : ""}"><input class="inp" type="date" id="fTo" aria-label="Added to" value="${W.p.k === "custom" ? W.p.to || "" : W.p.k !== "all" ? ymdL(addD(rangeOf(W.p).end, -1)) : ""}"></div></div>
    <div class="fg"><h4>Follow-up date</h4><div class="opts">${Object.entries(FU_LABEL).map(([k, t]) => `<button type="button" class="opt" data-g="fu" data-v="${k}" aria-pressed="${W.fu.includes(k)}">${t}</button>`).join("")}</div></div>
    <div class="fg"><h4>Lost reason</h4><div class="opts">${[...S.data.lostReasons, "No reason given"].map((k) => `<button type="button" class="opt" data-g="lost" data-v="${esc(k)}" aria-pressed="${W.lost.includes(k)}">${esc(k)}</button>`).join("")}</div></div>
    ${S.role === "owner" ? `<div class="fg"><h4>Source</h4><div class="field"><select id="fSrc" aria-label="Source"><option value="">All sources</option><option value="guy" ${W.source === "guy" ? "selected" : ""}>From the lead guy</option><option value="other" ${W.source === "other" ? "selected" : ""}>Other sources</option></select></div></div>` : ""}`;
  const count = () => S.data.leads.filter((l) => leadPass(l, { ...F, ...W }, false)).length;
  const el = openLayer([`<div class="backdrop" data-close></div>`, `<div class="${phone ? "sheet" : "drawer wide"} fs" role="dialog" aria-modal="true" aria-labelledby="fsT">
    ${phone ? `<div class="grab"></div>` : ""}<div class="dh"><h2 id="fsT">Filters</h2><span style="flex:1"></span><button class="dclose" data-close aria-label="Close">${ic("x")}</button></div>
    <div class="db" id="fsBody">${groups()}</div>
    <div class="df"><button class="btn" id="fsClear">Clear</button><button class="btn primary" id="fsShow"></button></div></div>`]);
  const host = el.parentElement;
  const upd = () => { const n = count(); $("#fsShow").textContent = `Show ${plural(n, "lead")}`; };
  host.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeLayer));
  const wire = () => {
    $$("#fsBody .opt").forEach((b) => b.addEventListener("click", () => {
      const g = b.dataset.g, v = b.dataset.v, arr = W[g];
      const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v);
      b.setAttribute("aria-pressed", i < 0); upd();
    }));
    const dt = () => { const f = $("#fFrom").value, t = $("#fTo").value; W.p = f || t ? { k: "custom", off: 0, from: f || ymdL(addD(today0(), -365)), to: t || ymdL(today0()) } : { k: "all", off: 0 }; upd(); };
    $("#fFrom").addEventListener("change", dt); $("#fTo").addEventListener("change", dt);
    $("#fSrc")?.addEventListener("change", (e) => { W.source = e.target.value; upd(); });
  };
  wire(); upd();
  $("#fsClear").addEventListener("click", () => { Object.assign(W, { status: [], service: [], lost: [], fu: [], source: "", closed: null, p: { k: "all", off: 0 } }); $("#fsBody").innerHTML = groups(); wire(); upd(); });
  $("#fsShow").addEventListener("click", () => { Object.assign(F, W, { shown: 50 }); store.set("p_leads", F.p); closeLayer(); setTimeout(viewLeads, 0); });
}

// ====================================================================
// FOLLOW-UPS (VA; owner can open it from Overview)
// ====================================================================
function viewFollowups() {
  const F = S.fuF ||= { q: "", f: "all", shown: 50 };
  $("#page").innerHTML = `
  <div class="ph"><div><h1>Follow-ups</h1><p>Leads waiting on a callback. Anyone who replied to a follow-up text is at the top.</p></div></div>
  <section class="card"><div class="lbar">
    <div class="lrow"><label class="search">${ic("search")}<span class="sr">Search follow-ups</span><input type="search" id="fQ" placeholder="Search name, phone, address" value="${esc(F.q)}" autocomplete="off"><button class="clear ${F.q ? "" : "hide"}" id="fQx" type="button" aria-label="Clear search">${ic("x")}</button></label></div>
    <div class="chips" id="fChips" role="toolbar" aria-label="Follow-up date"></div>
    <div class="sum"><p id="fSum"></p></div></div><div id="fList"></div></section>`;
  const q = $("#fQ");
  q.addEventListener("input", () => { F.q = q.value.trim(); $("#fQx").classList.toggle("hide", !q.value); draw(); });
  $("#fQx").addEventListener("click", () => { q.value = ""; F.q = ""; $("#fQx").classList.add("hide"); draw(); q.focus(); });
  const draw = () => {
    const base = S.data.leads.filter((l) => (l.stage === "follow_up" || replied(l)) && leadPass(l, { ...leadsState(), q: F.q, status: [], service: [], lost: [], fu: [], source: "", closed: null, p: { k: "all", off: 0 } }, true));
    const cnt = (k) => base.filter((l) => fuState(l) === k).length;
    const chips = [["all", "All", base.length, ""], ["replied", "Replied", base.filter(replied).length, "bad"], ["overdue", "Overdue", cnt("overdue"), "bad"], ["today", "Today", cnt("today"), "warn"], ["upcoming", "Upcoming", cnt("upcoming"), ""], ["none", "No date", cnt("none"), ""]];
    $("#fChips").innerHTML = chips.map(([k, t, n, tone]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${F.f === k}">${t}<span class="n ${n ? tone : ""}">${n}</span></button>`).join("");
    $$("#fChips .chip").forEach((b) => b.addEventListener("click", () => { F.f = b.dataset.f; F.shown = 50; draw(); }));
    const order = { overdue: 0, today: 1, upcoming: 2, none: 3 };
    const rows = base.filter((l) => F.f === "all" || (F.f === "replied" ? replied(l) : fuState(l) === F.f)).sort((a, b) => (replied(b) - replied(a)) || order[fuState(a)] - order[fuState(b)] || (Date.parse(a.followUpAt) || 0) - (Date.parse(b.followUpAt) || 0));
    $("#fSum").innerHTML = `<b>${rows.length}</b> ${rows.length === 1 ? "follow-up" : "follow-ups"}`;
    const shown = rows.slice(0, F.shown);
    const pillOf = (l) => { if (replied(l)) return `<span class="pill ok">Replied</span>`; const s = fuState(l); return `<span class="pill ${s === "overdue" ? "bad" : s === "today" ? "warn" : "idle"}">${s === "overdue" ? `Overdue · ${fmtD(l.followUpAt)}` : s === "today" ? "Today" : s === "none" ? "No date" : fmtD(l.followUpAt)}</span>`; };
    $("#fList").innerHTML = rows.length ? `
      <table class="tbl lt"><thead><tr><th>Name</th><th>Service</th><th>Follow-up</th><th>Texts</th><th class="r">Estimate</th><th>Added</th><th class="r"><span class="sr">Call</span></th></tr></thead><tbody>
      ${shown.map((l) => `<tr data-open="${l.id}" tabindex="0"><td><div class="who"><span class="av">${esc(initials(l.name))}</span><div><b>${esc(l.name)}</b><span>${esc(fmtPhone(l.phone))}</span></div></div></td><td>${esc(l.service)}</td><td>${pillOf(l)}</td><td>${l.seq && !replied(l) ? seqPill(l) : "—"}</td><td class="r">${money(l.quote)}</td><td>${fmtD(l.createdAt)}</td>
        <td class="r">${l.phone ? `<a class="btn sm" href="tel:${esc(l.phone)}" data-stop>${ic("phone")}Call</a>` : ""}</td></tr>`).join("")}</tbody></table>
      <div class="rows">${shown.map((l) => `<button class="row" data-open="${l.id}"><b>${esc(l.name)}</b><span class="rt">${pillOf(l)}</span><span class="s">${esc(l.service)}${l.quote != null ? ` · est. ${money(l.quote)}` : ""} · ${esc(fmtPhone(l.phone))}</span></button>`).join("")}</div>
      ${rows.length > shown.length ? `<div class="morewrap"><button class="btn" id="fMore">Show more</button></div>` : ""}`
      : emptyHtml("calendar", F.f === "all" ? "No follow-ups" : "Nothing here", "Leads you mark Follow up, with a date, show up here.");
    $("#fMore")?.addEventListener("click", () => { F.shown += 50; draw(); });
  };
  draw();
}

// ====================================================================
// PAYOUTS (owner) and MY PAY (lead guy) share the week list
// ====================================================================
function weekStatus(w) {
  if (w.status === "paid") return ["ok", `Paid ${fmtD(w.paidAt)}`];
  if (w.status === "in_progress") return ["warn", "Due Sunday"];
  const pd = fromYmd(w.payDate);
  return +pd === +today0() ? ["warn", "Due today"] : ["bad", "Overdue"];
}
const weekRange = (w) => `${fmtD(fromYmd(w.weekStart))} – ${fmtD(fromYmd(w.weekEnd))}`;
function weeksTable(weeks, fee, rate, canPay) {
  if (!weeks.length) return emptyHtml("wallet", "No weeks here", "Weeks with leads or closed jobs show up here.");
  return `<table class="tbl lt"><thead><tr><th>Week</th><th>Leads × ${money2(fee)}</th><th>Jobs done × ${rate}%</th><th class="r">Total</th><th>Status</th>${canPay ? `<th class="r"><span class="sr">Action</span></th>` : ""}</tr></thead><tbody>
    ${weeks.map((w) => { const [tone, label] = weekStatus(w); const total = w.status === "paid" ? w.paidTotal : w.total; return `<tr><td><b>${weekRange(w)}</b><div class="help">Pays Sun ${fmtD(fromYmd(w.payDate))}</div></td>
      <td><span class="wk-math">${w.leadCount} × ${money2(fee)} = </span><b>${money2(w.leadFees)}</b></td>
      <td><span class="wk-math">${money(w.closedRevenue)} × ${rate}% = </span><b>${money2(w.commission)}</b>${w.missingPrice ? `<div class="help" style="color:var(--warn)">${w.missingPrice} job${w.missingPrice === 1 ? " has" : "s have"} no price</div>` : ""}${w.needsJobDate ? `<div class="help" style="color:var(--warn)">${w.needsJobDate} won job${w.needsJobDate === 1 ? " needs" : "s need"} a job date</div>` : ""}${w.upcomingJobs ? `<div class="help">${w.upcomingJobs} won job${w.upcomingJobs === 1 ? "" : "s"} scheduled for later weeks</div>` : ""}</td>
      <td class="r"><b>${money2(total)}</b>${w.status === "paid" && w.changedSincePaid ? `<div class="help">${w.changedSincePaid > 0 ? "+" : ""}${money2(w.changedSincePaid)} since paid</div>` : ""}</td>
      <td><span class="pill ${tone}">${label}</span></td>
      ${canPay ? `<td class="r">${w.status === "due" ? `<button class="btn sm primary" data-pay="${w.weekStart}">Mark paid</button>` : w.status === "paid" ? `<button class="btn sm ghost" data-unpay="${w.weekStart}">Mark unpaid</button>` : ""}</td>` : ""}</tr>`; }).join("")}</tbody></table>
    <div class="rows">${weeks.map((w) => { const [tone, label] = weekStatus(w); const total = w.status === "paid" ? w.paidTotal : w.total; return `<div class="row"><b>${weekRange(w)}</b><span class="rt"><b>${money2(total)}</b></span>
      <span class="s">${w.leadCount} leads × ${money2(fee)} + ${rate}% of ${money(w.closedRevenue)}${w.needsJobDate ? ` · ${w.needsJobDate} need a job date` : ""}</span><span><span class="pill ${tone}">${label}</span></span>
      ${canPay ? `<span class="rt">${w.status === "due" ? `<button class="btn sm primary" data-pay="${w.weekStart}">Mark paid</button>` : w.status === "paid" ? `<button class="btn sm ghost" data-unpay="${w.weekStart}">Mark unpaid</button>` : ""}</span>` : ""}</div>`; }).join("")}</div>`;
}
function monthsTable(weeks, year) {
  const rows = Array.from({ length: 12 }, (_, m) => {
    const ws = weeks.filter((w) => { const d = fromYmd(w.payDate); return d.getFullYear() === year && d.getMonth() === m; });
    const sum = (k) => ws.reduce((a, w) => a + w[k], 0);
    return { m, n: ws.length, leads: sum("leadCount"), closed: sum("closedCount"), earned: sum("total"), paid: ws.filter((w) => w.status === "paid").reduce((a, w) => a + w.paidTotal, 0) };
  }).filter((r) => r.n);
  if (!rows.length) return emptyHtml("wallet", `Nothing in ${year} yet`, "Monthly totals show up once a week pays out.");
  const T = rows.reduce((a, r) => ({ leads: a.leads + r.leads, closed: a.closed + r.closed, earned: a.earned + r.earned, paid: a.paid + r.paid }), { leads: 0, closed: 0, earned: 0, paid: 0 });
  const mName = (m) => new Date(year, m, 1).toLocaleDateString("en-US", { month: "long" });
  return `<table class="tbl lt"><thead><tr><th>Month</th><th class="r">Leads</th><th class="r">Closed jobs</th><th class="r">Earned</th><th class="r">Paid</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${mName(r.m)}</td><td class="r">${r.leads}</td><td class="r">${r.closed}</td><td class="r">${money2(r.earned)}</td><td class="r"><b>${money2(r.paid)}</b></td></tr>`).join("")}
    <tr><td><b>${year} total</b></td><td class="r"><b>${T.leads}</b></td><td class="r"><b>${T.closed}</b></td><td class="r"><b>${money2(T.earned)}</b></td><td class="r"><b>${money2(T.paid)}</b></td></tr></tbody></table>
    <div class="rows">${rows.map((r) => `<div class="row"><b>${mName(r.m)}</b><span class="rt"><b>${money2(r.paid)}</b> paid</span><span class="s">${r.leads} leads · ${r.closed} closed · ${money2(r.earned)} earned</span></div>`).join("")}
    <div class="row"><b>${year} total</b><span class="rt"><b>${money2(T.paid)}</b> paid</span><span class="s">${T.leads} leads · ${T.closed} closed · ${money2(T.earned)} earned</span></div></div>`;
}
function payTiles(weeks, { owner }) {
  const cur = weeks.find((w) => w.status === "in_progress");
  const due = weeks.filter((w) => w.status === "due");
  const now = new Date();
  const inMonth = weeks.filter((w) => { const d = fromYmd(w.payDate); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); });
  const inYear = weeks.filter((w) => fromYmd(w.payDate).getFullYear() === now.getFullYear());
  const paidOf = (ws) => ws.filter((w) => w.status === "paid").reduce((a, w) => a + w.paidTotal, 0);
  const earnOf = (ws) => ws.reduce((a, w) => a + (w.status === "paid" ? w.paidTotal : w.total), 0);
  const nextSun = cur ? fromYmd(cur.payDate) : addD(wkStart(now), 7);
  const tiles = [
    { label: owner ? "This week owed" : "Coming Sunday", value: money2(cur?.total || 0), change: `pays Sun ${fmtD(nextSun)} · so far` },
  ];
  if (due.length) tiles.push({ label: owner ? "Ready to pay" : "Not paid yet", value: money2(due.reduce((a, w) => a + w.total, 0)), change: plural(due.length, "week"), tone: due.some((w) => fromYmd(w.payDate) < today0()) ? "bad" : "" });
  tiles.push({ label: owner ? "This month" : "Paid this month", value: money2(owner ? earnOf(inMonth) : paidOf(inMonth)), change: owner ? `${money2(paidOf(inMonth))} paid` : now.toLocaleDateString("en-US", { month: "long" }) });
  tiles.push({ label: owner ? "This year" : "Paid this year", value: money2(owner ? earnOf(inYear) : paidOf(inYear)), change: owner ? `${money2(paidOf(inYear))} paid` : String(now.getFullYear()) });
  return tiles;
}
function viewPayouts() {
  const D = S.data, pay = D.pay;
  const st = S.payF ||= { f: "all", p: store.get("p_payouts", { k: "year", off: 0 }) };
  const r = rangeOf(st.p);
  const inRange = D.weeks.filter((w) => !r.start || inR(fromYmd(w.payDate).toISOString(), rangeOf(st.p, true)));
  const list = inRange.filter((w) => st.f === "all" || (st.f === "unpaid" ? w.status !== "paid" : w.status === "paid"));
  const years = [...new Set(D.weeks.map((w) => fromYmd(w.payDate).getFullYear()))].sort((a, b) => b - a);
  if (!years.length) years.push(new Date().getFullYear());
  st.year = years.includes(st.year) ? st.year : years[0];
  $("#page").innerHTML = `
  <div class="ph"><div><h1>Payouts</h1><p>${esc(pay.partnerName)}: ${money2(pay.leadFee)} per lead we don't win, or ${pay.rate}% of the job when we do, counted the week of the job date. Paid each Sunday for the Sunday–Saturday week before.</p></div>
    <div class="acts">${periodHtml("pP", st.p)}</div></div>
  <div class="stack">
    <div class="tiles auto">${payTiles(D.weeks, { owner: true }).map(tileHtml).join("")}</div>
    <section class="card"><div class="lbar">
      <div class="chips" id="wChips"></div>
      <div class="sum"><p><b>${list.length}</b> ${list.length === 1 ? "week" : "weeks"} · <b>${money2(list.reduce((a, w) => a + (w.status === "paid" ? w.paidTotal : w.total), 0))}</b> total</p><button class="more" data-menu id="wMore" aria-label="More">${ic("dots")}</button></div></div>
      <div id="wList">${weeksTable(list, pay.leadFee, pay.rate, true)}</div></section>
    <section class="card"><div class="card-h"><h2>By month</h2><span class="meta">by pay date</span><span class="r"><select class="sel" id="yr" aria-label="Year">${years.map((y) => `<option ${y === st.year ? "selected" : ""}>${y}</option>`).join("")}</select></span></div>${monthsTable(D.weeks, st.year)}</section>
  </div>`;
  const cnt = (f) => inRange.filter((w) => f === "all" || (f === "unpaid" ? w.status !== "paid" : w.status === "paid")).length;
  $("#wChips").innerHTML = [["all", "All"], ["unpaid", "Unpaid"], ["paid", "Paid"]].map(([k, t]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${st.f === k}">${t}<span class="n ${k === "unpaid" && inRange.some((w) => w.status === "due") ? "warn" : ""}">${cnt(k)}</span></button>`).join("");
  $$("#wChips .chip").forEach((b) => b.addEventListener("click", () => { st.f = b.dataset.f; viewPayouts(); }));
  wirePeriod($("#page"), "pP", st.p, (v) => store.set("p_payouts", v), viewPayouts);
  $("#yr").addEventListener("change", (e) => { st.year = +e.target.value; viewPayouts(); });
  $("#wMore").addEventListener("click", (e) => openMenu(e.currentTarget, `<button data-m="export">${ic("download")}Export to spreadsheet</button>`, () => exportWeeks(D.weeks)));
  $$("[data-pay]").forEach((b) => b.addEventListener("click", () => markPaid(b.dataset.pay, b)));
  $$("[data-unpay]").forEach((b) => b.addEventListener("click", async () => {
    const w = D.weeks.find((x) => x.weekStart === b.dataset.unpay);
    if (!(await confirmSheet({ title: "Mark this week unpaid?", text: `${weekRange(w)} goes back to unpaid. Use this if the payment didn't go through.`, ok: "Mark unpaid", danger: true, icon: "alert" }))) return;
    await api(`/api/payouts/${w.weekStart}`, { method: "DELETE" });
    await refresh();
    toast(`${weekRange(w)} marked unpaid`, { tone: "warn", undo: async () => { await api("/api/payouts", { method: "POST", body: { weekStart: w.weekStart } }); await refresh(); } });
  }));
}
async function markPaid(weekStart, btn) {
  const w = S.data.weeks.find((x) => x.weekStart === weekStart);
  btn && (btn.disabled = true);
  try {
    await api("/api/payouts", { method: "POST", body: { weekStart } });
    await refresh();
    toast(`${money2(w.total)} marked paid for ${weekRange(w)}`, { undo: async () => { await api(`/api/payouts/${weekStart}`, { method: "DELETE" }); await refresh(); toast("Payment undone", { tone: "brand" }); } });
  } catch (e) { toast(e.message, { tone: "bad" }); btn && (btn.disabled = false); }
}
function exportWeeks(weeks) {
  downloadCsv(`kidds-prowash-payouts-${ymdL(new Date())}.csv`, [["Week start", "Week end", "Pay date", "Leads", "Lead pay", "Closed jobs", "Closed job total", "Commission", "Total", "Status", "Paid on", "Amount paid"],
    ...weeks.map((w) => [w.weekStart, w.weekEnd, w.payDate, w.leadCount, w.leadFees, w.closedCount, w.closedRevenue, w.commission, w.total, weekStatus(w)[1], w.paidAt ? ymdL(w.paidAt) : "", w.paidTotal ?? ""])]);
}

// ---------- lead guy ----------
function previewBar() {
  return S.preview ? `<div class="preview-bar"><span>${ic("eye")} You're seeing exactly what ${esc(S.partner?.name || "the lead guy")} sees.</span><button class="btn sm" id="endPreview">Back to my view</button></div>` : "";
}
function wirePreview() { $("#endPreview")?.addEventListener("click", () => { S.preview = false; location.hash = "#settings"; }); }
function viewMyPay() {
  const D = S.partner;
  const st = S.myPayF ||= { p: store.get("p_mypay", { k: "year", off: 0 }) };
  const r = rangeOf(st.p);
  const list = D.weeks.filter((w) => !r.start || inR(fromYmd(w.payDate).toISOString(), rangeOf(st.p, true)));
  const years = [...new Set(D.weeks.map((w) => fromYmd(w.payDate).getFullYear()))].sort((a, b) => b - a);
  if (!years.length) years.push(new Date().getFullYear());
  st.year = years.includes(st.year) ? st.year : years[0];
  $("#page").innerHTML = `${previewBar()}
  <div class="ph"><div><h1>My pay</h1><p>${money2(D.leadFee)} for every lead + ${D.rate}% of every job closed, paid each Sunday.</p></div><div class="acts">${periodHtml("mpP", st.p)}</div></div>
  <div class="stack">
    <div class="tiles auto">${payTiles(D.weeks, { owner: false }).map(tileHtml).join("")}</div>
    <section class="card"><div class="card-h"><h2>Weekly payouts</h2><span class="meta">Sunday–Saturday, paid the Sunday after</span><span class="r"><button class="more" data-menu id="mpMore" aria-label="More">${ic("dots")}</button></span></div>${weeksTable(list, D.leadFee, D.rate, false)}</section>
    <section class="card"><div class="card-h"><h2>By month</h2><span class="r"><select class="sel" id="yr" aria-label="Year">${years.map((y) => `<option ${y === st.year ? "selected" : ""}>${y}</option>`).join("")}</select></span></div>${monthsTable(D.weeks, st.year)}</section>
    <p class="help">You earn ${money2(D.leadFee)} the week a lead comes in, and ${D.rate}% of the job price the week the job is marked closed.</p>
  </div>`;
  wirePreview();
  wirePeriod($("#page"), "mpP", st.p, (v) => store.set("p_mypay", v), viewMyPay);
  $("#yr").addEventListener("change", (e) => { st.year = +e.target.value; viewMyPay(); });
  $("#mpMore").addEventListener("click", (e) => openMenu(e.currentTarget, `<button data-m="export">${ic("download")}Export to spreadsheet</button>`, () => downloadCsv("my-payouts.csv", [["Week start", "Week end", "Pay date", "Leads", "Lead pay", "Closed jobs", "Commission", "Total", "Status"], ...D.weeks.map((w) => [w.weekStart, w.weekEnd, w.payDate, w.leadCount, w.leadFees, w.closedCount, w.commission, w.status === "paid" ? w.paidTotal : w.total, weekStatus(w)[1]])])));
}
const P_STATUS = { "Closed": "ok", "Not closed": "bad", "In progress": "info", "Not a good fit": "idle" };
const rateTxt = (l) => (l.jobDate && Date.parse(l.jobDate) > Date.now() ? "paid after the job" : l.jobDate ? "job commission" : "paid once the job is scheduled");
function viewMyLeads() {
  const D = S.partner;
  const F = S.myLeadsF ||= { q: "", f: "all", shown: 50 };
  $("#page").innerHTML = `${previewBar()}
  <div class="ph"><div><h1>My leads</h1><p>Every lead you sent and what you earned on it.</p></div></div>
  <section class="card"><div class="lbar">
    <div class="lrow"><label class="search">${ic("search")}<span class="sr">Search my leads</span><input type="search" id="mQ" placeholder="Search name or service" value="${esc(F.q)}" autocomplete="off"><button class="clear ${F.q ? "" : "hide"}" id="mQx" type="button" aria-label="Clear search">${ic("x")}</button></label></div>
    <div class="chips" id="mChips"></div>
    <div class="sum"><p id="mSum"></p><button class="more" data-menu id="mMore" aria-label="More">${ic("dots")}</button></div></div><div id="mList"></div></section>`;
  wirePreview();
  const q = $("#mQ");
  q.addEventListener("input", () => { F.q = q.value.trim(); $("#mQx").classList.toggle("hide", !q.value); draw(); });
  $("#mQx").addEventListener("click", () => { q.value = ""; F.q = ""; $("#mQx").classList.add("hide"); draw(); q.focus(); });
  const pass = (l) => !F.q || [l.name, l.service].some((v) => String(v).toLowerCase().includes(F.q.toLowerCase()));
  const draw = () => {
    const base = D.leads.filter(pass).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const chips = [["all", "All"], ["Closed", "Closed"], ["Not closed", "Not closed"], ["In progress", "In progress"], ["Not a good fit", "Not a good fit"]];
    $("#mChips").innerHTML = chips.map(([k, t]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="${F.f === k}">${t}<span class="n">${k === "all" ? base.length : base.filter((l) => l.status === k).length}</span></button>`).join("");
    $$("#mChips .chip").forEach((b) => b.addEventListener("click", () => { F.f = b.dataset.f; F.shown = 50; draw(); }));
    const rows = base.filter((l) => F.f === "all" || l.status === F.f);
    $("#mSum").innerHTML = `<b>${rows.length}</b> ${rows.length === 1 ? "lead" : "leads"} · <b>${money2(rows.reduce((a, l) => a + l.earned, 0))}</b> earned`;
    const shown = rows.slice(0, F.shown);
    $("#mList").innerHTML = rows.length ? `
      <table class="tbl lt"><thead><tr><th>Name</th><th>Service</th><th>Status</th><th class="r">Job price</th><th class="r">You earn</th><th>Date</th></tr></thead><tbody>
      ${shown.map((l) => `<tr><td><div class="who"><span class="av">${esc(initials(l.name))}</span><div><b>${esc(l.name)}</b></div></div></td><td>${esc(l.service)}</td><td><span class="pill ${P_STATUS[l.status] || "idle"}">${esc(l.status)}</span></td>
        <td class="r">${l.price != null ? money(l.price) : "—"}</td><td class="r"><b>${money2(l.earned)}</b>${l.commission ? `<div class="help">${rateTxt(l)}</div>` : ""}</td><td>${l.jobDate ? `Job ${fmtD(l.jobDate)}` : l.status === "Closed" ? "Job not scheduled" : fmtD(l.createdAt)}</td></tr>`).join("")}</tbody></table>
      <div class="rows">${shown.map((l) => `<div class="row"><b>${esc(l.name)}</b><span class="rt"><b>${money2(l.earned)}</b></span><span class="s">${esc(l.service)}${l.price != null ? ` · ${money(l.price)} job` : ""} · ${fmtD(l.createdAt)}</span><span><span class="pill ${P_STATUS[l.status] || "idle"}">${esc(l.status)}</span></span></div>`).join("")}</div>
      ${rows.length > shown.length ? `<div class="morewrap"><button class="btn" id="mMoreRows">Show more</button></div>` : ""}`
      : emptyHtml("inbox", D.leads.length ? "Nothing here" : "No leads yet", D.leads.length ? "Try another filter or search." : "Leads you send show up here with what you earned.");
    $("#mMoreRows")?.addEventListener("click", () => { F.shown += 50; draw(); });
  };
  $("#mMore").addEventListener("click", (e) => openMenu(e.currentTarget, `<button data-m="export">${ic("download")}Export to spreadsheet</button>`, () => downloadCsv("my-leads.csv", [["Date", "Name", "Service", "Status", "Job price", "Lead pay", "Commission", "You earn"], ...D.leads.filter(pass).map((l) => [etYmd(l.createdAt), l.name, l.service, l.status, l.price ?? "", l.fee, l.commission, l.earned])])));
  draw();
}

// ====================================================================
// SETTINGS
// ====================================================================
const SAMPLE = { firstName: "Victor", service: "House wash" };
const SERVICE_WORDS = { "House wash": "house wash", "Driveway / concrete": "driveway cleaning", "Roof": "roof cleaning", "Deck / fence": "deck and fence cleaning", "Gutters": "gutter cleaning", "Windows": "window cleaning", "Lights": "lighting install", "Commercial": "commercial cleaning", "Other": "project" };
const fillTemplate = (t, l, company) => String(t).replace(/\{(first_name|firstName|firstname)\}/g, l.firstName).replace(/\{service\}/g, SERVICE_WORDS[l.service] || "project").replace(/\{company\}/g, company);
async function viewSettings() {
  if (!S.settings) { $("#page").innerHTML = `<div class="ph"><div><h1>Settings</h1><p>Loading…</p></div></div>`; S.settings = await api("/api/settings"); }
  const T = S.settings, owner = S.role === "owner";
  const tabs = owner ? [["text", "Instant text"], ["followups", "Follow-up texts"], ["numbers", "Lead numbers"], ["quo", "Quo line"], ["team", "Team"], ["activity", "Activity"]] : [["text", "Instant text"], ["followups", "Follow-up texts"]];
  S.setTab = tabs.some((t) => t[0] === S.setTab) ? S.setTab : "text";
  $("#page").innerHTML = `<div class="ph"><div><h1>Settings</h1><p>${owner ? "How leads come in, what they're texted, and who can sign in." : "The texts leads get automatically."}</p></div></div>
    ${tabs.length > 1 ? `<div class="chips" role="tablist" style="margin-bottom:18px">${tabs.map(([k, t]) => `<button class="chip" role="tab" type="button" data-tab="${k}" aria-pressed="${S.setTab === k}" aria-selected="${S.setTab === k}">${t}</button>`).join("")}</div>` : ""}
    <div id="setBody"></div>`;
  $$("[data-tab]").forEach((b) => b.addEventListener("click", () => { S.setTab = b.dataset.tab; viewSettings(); }));
  ({ text: setText, followups: setFollowups, numbers: setNumbers, quo: setQuo, team: setTeam, activity: setActivity })[S.setTab]();
}
function setText() {
  const T = S.settings;
  $("#setBody").innerHTML = `<section class="card">
    <div class="card-h"><h2>Instant text</h2><span class="meta">sent the moment a new lead comes in</span></div>
    <div class="card-b" style="display:grid;gap:14px">
      <p class="help" style="margin:0">${T.fromLine ? `Texts go out from <b style="color:var(--ink)">${esc(T.fromLine)}</b>.` : "Connect a Quo line to start sending."} Nobody gets it twice within 24 hours, and replies go to your Quo inbox.</p>
      <div class="field"><span class="lab">Tap to insert</span><div class="insert">${["first_name", "service", "company"].map((f) => `<button type="button" data-ins="{${f}}">${ic("plus")}{${f}}</button>`).join("")}</div></div>
      <div class="field"><label for="msg">Message</label><textarea id="msg" class="inp" maxlength="480" rows="4">${esc(T.message)}</textarea><span class="help" id="msgCount"></span></div>
      <div class="field"><span class="lab">Preview</span><div class="phone"><span class="to">To Victor · House wash lead</span><div class="bubble" id="msgPv"></div></div></div>
    </div>
    <div class="card-f savebar"><button class="btn" id="msgReset" ${T.customMessage ? "" : "disabled"}>Reset to original</button><button class="btn primary" id="msgSave" disabled>Save</button></div></section>`;
  const m = $("#msg");
  const upd = () => {
    const t = fillTemplate(m.value, SAMPLE, T.company); $("#msgPv").textContent = t || " ";
    const n = t.length; $("#msgCount").textContent = `${n} characters${n > 160 ? ` · sends as ${Math.ceil(n / 153)} texts` : ""}${/\{(first_name|firstName)\}/.test(m.value) ? "" : " · tip: add {first_name} to use their name"}`;
    $("#msgSave").disabled = !m.value.trim() || m.value.trim() === T.message;
  };
  m.addEventListener("input", upd); upd();
  $$("[data-ins]").forEach((b) => b.addEventListener("click", () => {
    const s = m.selectionStart ?? m.value.length, e = m.selectionEnd ?? m.value.length, ins = b.dataset.ins;
    m.value = m.value.slice(0, s) + ins + m.value.slice(e); m.focus(); m.setSelectionRange(s + ins.length, s + ins.length); upd();
  }));
  $("#msgSave").addEventListener("click", async () => {
    const prev = T.message;
    try { Object.assign(T, await api("/api/settings/message", { method: "POST", body: { message: m.value.trim() } })); setText();
      toast("Instant text saved. The next lead gets this version.", { undo: async () => { Object.assign(T, await api("/api/settings/message", { method: "POST", body: { message: prev } })); setText(); } }); }
    catch (e) { toast(e.message, { tone: "bad" }); }
  });
  $("#msgReset").addEventListener("click", async () => {
    const prev = T.message;
    Object.assign(T, await api("/api/settings/message", { method: "POST", body: { reset: true } })); setText();
    toast("Back to the original wording", { tone: "brand", undo: async () => { Object.assign(T, await api("/api/settings/message", { method: "POST", body: { message: prev } })); setText(); } });
  });
}
function setFollowups() {
  $("#setBody").innerHTML = `<div class="stack"><div id="seqEst"></div><div id="seqFu"></div></div>`;
  seqCard("estimate", $("#seqEst"));
  seqCard("followup", $("#seqFu"));
}
function seqCard(kind, host) {
  const T = S.settings, F = kind === "estimate" ? T.estimateFollowups : T.followups, est = kind === "estimate";
  let enabled = F.enabled, steps = F.steps.map((x) => ({ ...x })), after = F.afterNoReply, inDays = F.followUpInDays, lastFocus = 0;
  const hr = (h) => new Date(2000, 0, 1, h).toLocaleTimeString("en-US", { hour: "numeric" });
  const fu = T.followups;
  const dirty = () => enabled !== F.enabled || JSON.stringify(steps) !== JSON.stringify(F.steps) || (est && (after !== F.afterNoReply || +inDays !== +F.followUpInDays));
  const id = (x) => `${kind}-${x}`;
  const draw = () => {
    host.innerHTML = `<section class="card">
      <div class="card-h"><h2>${est ? "Estimate follow-ups" : "Follow-up texts"}</h2><span class="meta">${est ? "for leads marked Estimate sent" : "for leads marked Follow up"}</span>
        <span class="r"><div class="seg" role="group" aria-label="${est ? "Estimate follow-ups" : "Follow-up texts"}"><button type="button" data-en="1" aria-pressed="${enabled}">On</button><button type="button" data-en="0" aria-pressed="${!enabled}">Off</button></div></span></div>
      <div class="card-b" style="display:grid;gap:16px">
        <p class="help" style="margin:0">${est
          ? `When a lead is marked <b style="color:var(--ink)">Estimate sent</b> and nothing happens, these go out from ${T.fromLine ? `<b style="color:var(--ink)">${esc(T.fromLine)}</b>` : "your Quo line"}, counted from the day it was marked.`
          : `When a lead is marked <b style="color:var(--ink)">Follow up</b>, these go out from ${T.fromLine ? `<b style="color:var(--ink)">${esc(T.fromLine)}</b>` : "your Quo line"}, starting on the follow-up date.`}
          Around ${hr(fu.sendHour)}, only between ${hr(fu.startHour)} and ${hr(fu.endHour)} Eastern. They stop the moment the customer replies or the lead's status changes, and wait a day if someone texted them in Quo.</p>
        <div class="field"><span class="lab">Tap to insert</span><div class="insert">${["first_name", "service", "company"].map((f) => `<button type="button" data-ins="{${f}}">${ic("plus")}{${f}}</button>`).join("")}</div></div>
        ${steps.map((st, i) => `<div class="field" style="gap:8px;padding-top:${i ? 16 : 0}px;border-top:${i ? "1px solid var(--line-soft)" : "0"}">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><label for="${id("t" + i)}" style="font:600 14px Inter,sans-serif;color:var(--ink)">Text ${i + 1}</label>
            ${!est && i === 0 ? `<span class="help">on the follow-up date</span>` : `<span class="help">sent</span><span class="box" style="min-height:32px;width:74px;padding:0 8px"><input data-day="${i}" inputmode="numeric" value="${st.day}" aria-label="Days for text ${i + 1}" style="height:30px;text-align:center"></span><span class="help">${est ? "days after it's marked Estimate sent" : "days after the follow-up date"}</span>`}
            <span style="flex:1"></span>${steps.length > 1 ? `<button type="button" class="btn sm ghost" data-del="${i}" aria-label="Remove text ${i + 1}">${ic("trash")}</button>` : ""}</div>
          <textarea id="${id("t" + i)}" class="inp" data-i="${i}" maxlength="480" rows="3">${esc(st.text)}</textarea>
          <div class="phone"><div class="bubble">${esc(fillTemplate(st.text, SAMPLE, T.company))}</div></div></div>`).join("")}
        ${steps.length < 3 ? `<div><button type="button" class="btn" data-add>${ic("plus")}Add a text</button></div>` : ""}
        ${est ? `<div class="field" style="padding-top:16px;border-top:1px solid var(--line-soft)"><span class="lab">If they never reply</span>
          <div class="opts"><button type="button" class="opt" data-after="follow_up" aria-pressed="${after === "follow_up"}">Move to Follow up</button><button type="button" class="opt" data-after="stay" aria-pressed="${after === "stay"}">Leave in Estimate sent</button></div>
          ${after === "follow_up" ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="help">with a follow-up date</span><span class="box" style="min-height:32px;width:74px;padding:0 8px"><input id="${id("in")}" inputmode="numeric" value="${inDays}" aria-label="Days until the follow-up date" style="height:30px;text-align:center"></span><span class="help">days later. Your follow-up texts then take over on that date.</span></div>` : `<span class="help">The lead stays in Estimate sent, marked "No reply", for your VA to call.</span>`}</div>` : ""}
      </div>
      <div class="card-f"><button class="btn" data-reset ${F.custom ? "" : "disabled"}>Reset to suggested</button><button class="btn primary" data-save ${dirty() ? "" : "disabled"}>Save</button></div></section>`;
    const save = $("[data-save]", host);
    const upd = () => { save.disabled = !dirty(); };
    $$("[data-en]", host).forEach((b) => b.addEventListener("click", () => { enabled = b.dataset.en === "1"; draw(); }));
    $$("[data-after]", host).forEach((b) => b.addEventListener("click", () => { after = b.dataset.after; draw(); }));
    $(`#${id("in")}`)?.addEventListener("input", (e) => { inDays = Number(e.target.value.replace(/\D/g, "")) || 0; upd(); });
    $$("textarea[data-i]", host).forEach((t) => {
      t.addEventListener("focus", () => { lastFocus = +t.dataset.i; });
      t.addEventListener("input", () => { steps[+t.dataset.i].text = t.value; t.parentElement.querySelector(".bubble").textContent = fillTemplate(t.value, SAMPLE, T.company) || " "; upd(); });
    });
    $$("[data-day]", host).forEach((d) => d.addEventListener("input", () => { steps[+d.dataset.day].day = Number(d.value.replace(/\D/g, "")) || 0; upd(); }));
    $$("[data-ins]", host).forEach((b) => b.addEventListener("click", () => {
      const t = $(`#${id("t" + lastFocus)}`), s0 = t.selectionStart ?? t.value.length, e0 = t.selectionEnd ?? t.value.length, ins = b.dataset.ins;
      t.value = t.value.slice(0, s0) + ins + t.value.slice(e0); t.focus(); t.setSelectionRange(s0 + ins.length, s0 + ins.length); t.dispatchEvent(new Event("input"));
    }));
    $$("[data-del]", host).forEach((b) => b.addEventListener("click", () => { steps.splice(+b.dataset.del, 1); if (!est) steps[0].day = 0; draw(); }));
    $("[data-add]", host)?.addEventListener("click", () => { steps.push({ day: (steps[steps.length - 1]?.day || 0) + 3, text: "" }); draw(); $(`#${id("t" + (steps.length - 1))}`).focus(); });
    save.addEventListener("click", async () => {
      const prev = { kind, enabled: F.enabled, steps: F.steps, afterNoReply: F.afterNoReply, followUpInDays: F.followUpInDays };
      try {
        const r = await api("/api/settings/followups", { method: "POST", body: { kind, enabled, steps, afterNoReply: after, followUpInDays: inDays } });
        Object.assign(F, r); steps = F.steps.map((x) => ({ ...x })); enabled = F.enabled; after = F.afterNoReply; inDays = F.followUpInDays; draw(); refresh();
        const name = est ? "Estimate follow-ups" : "Follow-up texts";
        toast(enabled ? `${name} saved` : `${name} are off. Scheduled ones won't go out.`, { tone: enabled ? "ok" : "warn", undo: async () => { Object.assign(F, await api("/api/settings/followups", { method: "POST", body: prev })); steps = F.steps.map((x) => ({ ...x })); enabled = F.enabled; after = F.afterNoReply; inDays = F.followUpInDays; draw(); } });
      } catch (e) { toast(e.message, { tone: "bad" }); }
    });
    $("[data-reset]", host).addEventListener("click", async () => {
      Object.assign(F, await api("/api/settings/followups", { method: "POST", body: { kind, reset: true } })); steps = F.steps.map((x) => ({ ...x })); draw(); toast("Back to the suggested texts", { tone: "brand" });
    });
  };
  draw();
}
function setNumbers() {
  const T = S.settings; let nums = [...T.leadSources];
  const draw = () => {
    $("#setBody").innerHTML = `<section class="card"><div class="card-h"><h2>Lead source numbers</h2><span class="meta">only texts from these become leads</span></div>
      <div class="card-b" style="display:grid;gap:14px">
        <p class="help" style="margin:0">Leave the list empty to read leads from any number. Customer replies never count as leads either way.</p>
        <div class="numlist">${nums.length ? nums.map((n, i) => `<div class="nr"><span>${esc(n)}</span><button class="iconbtn" type="button" data-rm="${i}" aria-label="Remove ${esc(n)}">${ic("x")}</button></div>`).join("") : `<p class="help" style="margin:0">No numbers. Leads are read from any number.</p>`}</div>
        <div class="field"><label for="numIn">Add a number</label><div class="inrow"><input id="numIn" class="inp" type="tel" inputmode="tel" placeholder="(540) 739-7886" autocomplete="off"><button class="btn" id="numAdd" type="button">${ic("plus")}Add</button></div><span class="help" id="numErr"></span></div>
      </div>
      <div class="card-f savebar"><button class="btn primary" id="numSave" ${JSON.stringify(nums) === JSON.stringify(T.leadSources) ? "disabled" : ""}>Save numbers</button></div></section>`;
    $$("[data-rm]").forEach((b) => b.addEventListener("click", () => { nums.splice(+b.dataset.rm, 1); draw(); }));
    // Turn what's typed in the box into a number on the list. Returns false if it isn't a valid number.
    const takeTyped = () => {
      const v = $("#numIn").value.trim(); if (!v) return true;
      const d = v.replace(/\D/g, ""), ten = d.length === 11 && d[0] === "1" ? d.slice(1) : d;
      if (ten.length !== 10) { $("#numErr").textContent = "Enter a 10-digit US number, like (540) 739-7886"; $("#numErr").style.color = "var(--bad)"; $("#numIn").focus(); return false; }
      const f = `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
      if (!nums.includes(f)) nums.push(f);
      return true;
    };
    const add = () => { if (takeTyped()) { draw(); $("#numIn").focus(); } };
    $("#numAdd").addEventListener("click", add);
    $("#numIn").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
    $("#numIn").addEventListener("input", () => { $("#numErr").textContent = ""; $("#numSave").disabled = !$("#numIn").value.trim() && JSON.stringify(nums) === JSON.stringify(T.leadSources); });
    $("#numSave").addEventListener("click", async () => {
      if (!takeTyped()) return;
      const prev = [...T.leadSources];
      try { Object.assign(T, await api("/api/settings/lead-sources", { method: "POST", body: { numbers: nums } })); nums = [...T.leadSources]; draw();
        toast("Lead numbers saved", { undo: async () => { Object.assign(T, await api("/api/settings/lead-sources", { method: "POST", body: { numbers: prev } })); nums = [...T.leadSources]; draw(); } }); }
      catch (e) { toast(e.message, { tone: "bad" }); }
    });
  };
  draw();
}
async function setQuo() {
  const T = S.settings;
  $("#setBody").innerHTML = `<div class="stack">
    <section class="card"><div class="card-h"><h2>Quo connection</h2><span class="r">${T.canTest ? `<button class="btn sm" id="qTest">${ic("zap")}Send a test</button>` : ""}</span></div>
      <div class="setrow"><span class="k">Status</span><span class="pill ${T.connected ? "ok" : "bad"}">${T.connected ? "Connected" : "Not connected"}</span></div>
      <div class="setrow"><span class="k">Line</span><span class="v">${T.line ? esc(`${T.line.name} ${T.line.number || ""}`) : "None"}</span></div>
      <div class="setrow"><span class="k">Last message from Quo</span><span class="v">${T.lastReceivedAt ? ago(T.lastReceivedAt) : "None since the last restart"}</span></div></section>
    <section class="card"><div class="card-h"><h2>Your Quo lines</h2><span class="meta">the line leads come in on</span></div><div id="qLines">${emptyHtml("phone", "Loading lines…", "Asking Quo for your phone numbers.")}</div></section></div>`;
  $("#qTest")?.addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    try { await api("/api/settings/quo-test", { method: "POST" }); toast("Test sent. It shows under Activity in a few seconds."); setTimeout(async () => { S.settings = await api("/api/settings"); if (S.view === "settings" && S.setTab === "quo") setQuo(); }, 4000); }
    catch (er) { toast(er.message, { tone: "bad" }); e.currentTarget.disabled = false; }
  });
  try {
    const { lines } = await api("/api/settings/quo-lines");
    $("#qLines").innerHTML = lines.length ? lines.map((l) => `<div class="setrow"><span><b>${esc(l.name)}</b><span class="help" style="display:block">${esc(l.number)}</span></span>${T.line?.id === l.id ? `<span class="pill ok">Connected</span>` : `<button class="btn sm" data-use="${esc(l.id)}">Use this line</button>`}</div>`).join("") : emptyHtml("phone", "No lines found", "Quo didn't return any phone numbers for this API key.");
    $$("[data-use]").forEach((b) => b.addEventListener("click", async () => {
      if (T.connected && !(await confirmSheet({ title: "Switch Quo lines?", text: "New leads will be read from, and texted from, the line you pick. The current line stops sending leads to this app.", ok: "Switch line", danger: false, icon: "phone" }))) return;
      b.disabled = true;
      try { await api("/api/settings/quo-connect", { method: "POST", body: { phoneNumberId: b.dataset.use } }); S.settings = await api("/api/settings"); setQuo(); toast("Connected. New leads get the instant text automatically."); }
      catch (e) { toast(e.message, { tone: "bad" }); b.disabled = false; }
    }));
  } catch (e) { $("#qLines").innerHTML = emptyHtml("alert", "Couldn't load your Quo lines", e.message); }
}
function setTeam() {
  const T = S.settings, pay = T.pay, team = T.team;
  $("#setBody").innerHTML = `<div class="stack">
  <section class="card"><div class="card-h"><h2>Lead guy</h2><span class="meta">${pay.partnerLogin ? "can sign in" : "no login yet"}</span><span class="r"><button class="btn sm" id="seeHim">${ic("eye")}See his view</button></span></div>
    <form class="card-b fgrid" id="payForm">
      <div class="field"><label for="pName">His name</label><input class="inp" id="pName" name="partnerName" maxlength="60" value="${esc(pay.partnerName)}"></div>
      <div class="field"><label for="pPw">${pay.partnerLogin ? "New password" : "Password"}</label><input class="inp" id="pPw" name="partnerPassword" type="password" autocomplete="new-password" placeholder="${pay.partnerLogin ? "Leave blank to keep it" : "At least 6 characters"}"></div>
      <div class="field"><label for="pFee">Pay per lead</label><div class="box"><span>$</span><input id="pFee" name="leadFee" inputmode="decimal" value="${pay.leadFee}"></div></div>
      <div class="field"><label for="pRate">Commission on closed jobs</label><div class="box"><input id="pRate" name="rate" inputmode="decimal" value="${pay.rate}"><span>%</span></div></div>
      <p class="help full" style="margin:0">He signs in at ${esc(location.host)} and only sees his pay and his leads: first name and last initial, service, status and job price. Never phone numbers or addresses.</p>
    </form>
    <div class="card-f">${pay.partnerLogin ? `<button class="btn danger" id="pRm">Remove his login</button><span style="flex:1"></span>` : ""}<button class="btn primary" id="pSave">Save</button></div></section>
  <section class="card"><div class="card-h"><h2>VA</h2><span class="meta">${team.vaLogin ? "can sign in" : "no login yet"}</span></div>
    <form class="card-b fgrid" id="vaForm">
      <div class="field"><label for="vName">Her name</label><input class="inp" id="vName" maxlength="60" value="${esc(team.vaName)}"></div>
      <div class="field"><label for="vPw">${team.vaLogin ? "New password" : "Password"}</label><input class="inp" id="vPw" type="password" autocomplete="new-password" placeholder="${team.vaLogin ? "Leave blank to keep it" : "At least 6 characters"}"></div>
      <p class="help full" style="margin:0">She sees Leads, Follow-ups and the text wording. No revenue, payouts or settings.</p>
    </form>
    <div class="card-f">${team.vaLogin ? `<button class="btn danger" id="vRm">Remove her login</button><span style="flex:1"></span>` : ""}<button class="btn primary" id="vSave">Save</button></div></section>
  <section class="card"><div class="card-h"><h2>You</h2></div>
    <div class="card-b fgrid"><div class="field"><label for="oName">Your name</label><input class="inp" id="oName" maxlength="60" value="${esc(team.ownerName)}"><span class="help">Shows in each lead's history when you change something.</span></div></div>
    <div class="card-f"><button class="btn primary" id="oSave">Save</button></div></section></div>`;
  const reload = async () => { S.settings = await api("/api/settings"); S.data = await api("/api/leads"); setTeam(); };
  $("#seeHim").addEventListener("click", async () => { S.preview = true; S.partner = await api("/api/partner"); location.hash = "#mypay"; });
  $("#pSave").addEventListener("click", async () => {
    const body = { partnerName: $("#pName").value, leadFee: $("#pFee").value, rate: $("#pRate").value };
    if ($("#pPw").value) body.partnerPassword = $("#pPw").value;
    try { await api("/api/pay-settings", { method: "POST", body }); await reload(); toast(body.partnerPassword ? "Saved. Send him his password privately." : "Lead guy settings saved"); } catch (e) { toast(e.message, { tone: "bad" }); }
  });
  $("#pRm")?.addEventListener("click", async () => { if (!(await confirmSheet({ title: "Remove his login?", text: "He's signed out everywhere and can't sign in until you set a new password. His pay history stays.", ok: "Remove login" }))) return; await api("/api/pay-settings", { method: "POST", body: { removePartnerLogin: true } }); await reload(); toast("His login was removed", { tone: "warn" }); });
  $("#vSave").addEventListener("click", async () => {
    const body = { vaName: $("#vName").value }; if ($("#vPw").value) body.vaPassword = $("#vPw").value;
    try { await api("/api/team", { method: "POST", body }); await reload(); toast(body.vaPassword ? "Saved. Send her the password privately." : "VA saved"); } catch (e) { toast(e.message, { tone: "bad" }); }
  });
  $("#vRm")?.addEventListener("click", async () => { if (!(await confirmSheet({ title: "Remove her login?", text: "She's signed out everywhere and can't sign in until you set a new password.", ok: "Remove login" }))) return; await api("/api/team", { method: "POST", body: { removeVaLogin: true } }); await reload(); toast("Her login was removed", { tone: "warn" }); });
  $("#oSave").addEventListener("click", async () => { try { await api("/api/team", { method: "POST", body: { ownerName: $("#oName").value } }); await reload(); S.me = await api("/api/me"); renderNav(); toast("Saved"); } catch (e) { toast(e.message, { tone: "bad" }); } });
  [["payForm", "pSave"], ["vaForm", "vSave"]].forEach(([f, b]) => $("#" + f).addEventListener("submit", (e) => { e.preventDefault(); $("#" + b).click(); }));
}
function setActivity() {
  const A = S.settings.activity;
  $("#setBody").innerHTML = `<section class="card"><div class="card-h"><h2>Recent activity</h2><span class="meta">every message Quo sent the app, newest first</span><span class="r"><button class="btn sm" id="actRef">Refresh</button></span></div>
    ${A.length ? A.map((e) => `<div class="act"><div class="top"><b style="color:${e.ok === false ? "var(--bad)" : "var(--ink)"}">${esc(e.result)}</b><span>${ago(e.at)}</span></div>${e.from ? `<span class="m">From ${esc(fmtPhone(e.from))}</span>` : ""}${e.text ? `<span class="m">${esc(e.text)}</span>` : ""}</div>`).join("") : emptyHtml("inbox", "Nothing yet", "Messages that reach the app from Quo show up here, with what happened to each one.")}</section>`;
  $("#actRef").addEventListener("click", async () => { S.settings = await api("/api/settings"); setActivity(); });
}

// ====================================================================
// LEAD DRAWER
// ====================================================================
function seqSection(l) {
  const q = l.seq, kind = q?.kind || (l.stage === "quoted" ? "estimate" : "followup");
  const cfg = kind === "estimate" ? S.data.estimate : S.data.followups, on = cfg?.enabled;
  const canStart = on && l.phone && ((kind === "estimate" && l.stage === "quoted") || (kind === "followup" && l.stage === "follow_up"));
  const sent = (q?.sent || []).filter((x) => x.status === "sent");
  const earlier = (l.pastSeqs || []).flatMap((p) => (p.sent || []).filter((x) => x.status === "sent"));
  let line = "", btn = "";
  if (!q || (q.kind !== kind && q.status !== "active")) { line = on ? "No automatic texts for this lead right now." : `${KIND_TITLE[kind]} are turned off in Settings.`; btn = canStart ? `<button type="button" class="btn sm" data-seq="start">${ic("text")}Start ${kind === "estimate" ? "estimate " : ""}follow-up texts</button>` : ""; }
  else if (q.status === "active") { line = `Next: ${esc(fmtDT(q.nextAt))} · text ${q.step + 1} of ${cfg?.count || q.step + 1}`; btn = `<button type="button" class="btn sm danger" data-seq="stop">Stop these texts</button>`; }
  else if (q.status === "replied") { line = `They replied ${esc(fmtDT(q.repliedAt))}.${kind === "followup" ? " If they go quiet, pick a new follow-up date to start the texts again." : " Take it from here in Quo."}`; btn = canStart ? `<button type="button" class="btn sm" data-seq="start">Start again now</button>` : ""; }
  else if (q.status === "done") { line = `All ${sent.length} texts sent, no reply.`; btn = canStart ? `<button type="button" class="btn sm" data-seq="start">Start again</button>` : ""; }
  else { line = esc(q.reason || "Stopped."); btn = canStart ? `<button type="button" class="btn sm" data-seq="start">Start again</button>` : ""; }
  const title = q && (q.kind === kind || q.status === "active") ? KIND_TITLE[q.kind] : KIND_TITLE[kind];
  return `<div class="dsec"><h3>${title}</h3><div class="sms">
    <div class="smeta" style="font-size:13px;color:var(--ink-2)"><span>${line}</span>${q && q.kind === kind ? seqPill(l) : ""}</div>
    ${earlier.length ? `<span class="help">Earlier texts</span>${earlier.map((x) => `<div class="bubble">${esc(x.message)}</div><div class="smeta" style="justify-content:flex-end"><span>${esc(fmtDT(x.at))}</span></div>`).join("")}` : ""}
    ${sent.map((x) => `<div class="bubble">${esc(x.message)}</div><div class="smeta" style="justify-content:flex-end"><span>${esc(fmtDT(x.at))}</span></div>`).join("")}
    ${q?.sent?.some((x) => x.status === "failed") ? `<span class="help" style="color:var(--bad)">${esc(q.sent.find((x) => x.status === "failed").error || "")}</span>` : ""}
    ${btn ? `<div>${btn}</div>` : ""}</div></div>`;
}
function openLead(id) {
  const D = S.data, l = id ? D.leads.find((x) => x.id === id) : null;
  if (id && !l) return;
  const isNew = !l, owner = S.role === "owner";
  const phone = l?.phone ? String(l.phone).replace(/[^\d+]/g, "") : "";
  let stage = l?.stage || "new";
  const el = openLayer([`<div class="backdrop" data-close></div>`, `<div class="drawer" role="dialog" aria-modal="true" aria-labelledby="ldT">
    <div class="dh"><button class="dback" data-close>${ic("left")}Back</button><div class="t">${isNew ? `<h2 class="plain" id="ldT">Add a lead</h2><p>For a lead that came in another way, or one the app missed.</p>` : `<span id="ldPill">${stagePill(l.stage, l)}</span><h2 id="ldT">${esc(l.name)}</h2><p>${esc(l.service)} · added ${esc(fmtDT(l.createdAt))}</p>`}</div><button class="dclose x" data-close aria-label="Close">${ic("x")}</button></div>
    <form class="db" id="ldForm" novalidate>
      ${!isNew ? `<div class="qa">${phone ? `<a class="btn" href="tel:${esc(phone)}">${ic("phone")}Call</a><a class="btn" href="sms:${esc(phone)}">${ic("text")}Text</a>` : ""}${l.address ? `<a class="btn" target="_blank" rel="noopener" href="https://maps.apple.com/?daddr=${encodeURIComponent(l.address)}">${ic("nav")}Directions</a>` : ""}</div>` : ""}
      <div class="dsec"><h3>Status</h3><div class="opts" id="ldStages">${STAGE_ORDER.map((k) => `<button type="button" class="opt" data-st="${k}" aria-pressed="${stage === k}">${STAGE[k][0]}</button>`).join("")}</div></div>
      <div class="fgrid">
        <div class="field full" id="fuWrap"><label for="ldFu">Follow-up date</label><input class="inp" type="date" id="ldFu" value="${l?.followUpAt ? etYmd(l.followUpAt) : ""}"></div>
        <div class="field"><label for="ldQuote">Estimate</label><div class="box"><span>$</span><input id="ldQuote" inputmode="decimal" placeholder="0" value="${l?.quote ?? ""}"></div></div>
        <div class="field" id="priceWrap"><label for="ldPrice">Job price</label><div class="box"><span>$</span><input id="ldPrice" inputmode="decimal" placeholder="0" value="${l?.wonAmount ?? ""}"></div></div>
        <div class="field" id="jobWrap"><label for="ldJob">Job date</label><input class="inp" type="date" id="ldJob" value="${l?.jobDate ? etYmd(l.jobDate) : ""}"></div>
        <div class="field" id="closedWrap"><label for="ldClosed">Closed on</label><input class="inp" type="date" id="ldClosed" max="${etYmd(new Date())}" value="${l?.closedAt ? etYmd(l.closedAt) : etYmd(new Date())}"></div>
        <div class="field full" id="lostWrap"><label for="ldLost">Why we lost it</label><select id="ldLost"><option value="">Pick a reason</option>${D.lostReasons.map((r) => `<option ${l?.lostReason === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div>
      </div>
      ${!isNew && (l.seq || l.stage === "follow_up" || l.stage === "quoted") ? seqSection(l) : ""}
      <p class="help hide" id="seqHint" style="margin:-8px 0 0"></p>
      ${!isNew && l.text ? `<div class="dsec"><h3>Instant text</h3><div class="sms"><div class="bubble">${esc(l.text.message || "")}</div><div class="smeta"><span>${esc(fmtDT(l.text.at))}</span><span class="pill ${l.text.status === "sent" ? "ok" : "bad"}">${l.text.status === "sent" ? "Sent" : "Failed"}</span></div>${l.text.status !== "sent" && l.text.error ? `<span class="help" style="color:var(--bad)">${esc(l.text.error)}</span>` : ""}</div></div>` : ""}
      <div class="dsec"><h3>Details</h3><div class="fgrid">
        <div class="field"><label for="ldName">Name</label><input class="inp" id="ldName" value="${esc(l?.name || "")}" autocomplete="off"></div>
        <div class="field"><label for="ldPhone">Phone</label><input class="inp" id="ldPhone" type="tel" inputmode="tel" value="${esc(fmtPhone(l?.phone || ""))}"></div>
        <div class="field full"><label for="ldAddr">Address</label><input class="inp" id="ldAddr" value="${esc(l?.address || "")}"></div>
        <div class="field"><label for="ldSvc">Service</label><select id="ldSvc">${D.services.map((s) => `<option ${(l?.service || "Other") === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
        ${owner ? `<div class="field" style="align-content:end"><label class="check"><input type="checkbox" id="ldGuy" ${(l ? l.fromLeadGuy : true) ? "checked" : ""}>Came from the lead guy</label></div>` : ""}
        <div class="field full"><label for="ldReq">What they want</label><textarea id="ldReq" class="inp">${esc(l?.request || "")}</textarea></div>
      </div></div>
      ${owner ? `<p class="help" id="ldEarn" style="margin:0"></p>` : ""}
      <div class="field"><label for="ldNotes">Notes</label><textarea id="ldNotes" class="inp" placeholder="Anything worth remembering">${esc(l?.notes || "")}</textarea></div>
      ${isNew ? `<label class="check"><input type="checkbox" id="ldSend">Send the instant text now</label>` : ""}
      ${!isNew && l.history?.length ? `<div class="dsec"><h3>History</h3><div class="tl">${[...l.history].reverse().map((h) => `<div>${esc(h.text)}<span>${esc(h.who)} · ${esc(fmtDT(h.at))}</span></div>`).join("")}</div></div>` : ""}
      <button type="submit" hidden></button>
    </form>
    <div class="df">${!isNew && owner ? `<button class="btn danger" id="ldDel">${ic("trash")}<span class="hide-sm">Delete</span></button>` : ""}<span class="sp"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="ldSave">${isNew ? "Add lead" : "Save"}</button></div></div>`], { focus: isNew ? "#ldName" : ".dclose.x" });
  const host = el.parentElement;
  host.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); closeLayer(); }));
  const showFields = () => {
    $("#fuWrap", el).classList.toggle("hide", stage !== "follow_up");
    $("#priceWrap", el).classList.toggle("hide", stage !== "won");
    $("#closedWrap", el).classList.toggle("hide", stage !== "won");
    $("#jobWrap", el).classList.toggle("hide", stage !== "won");
    $("#lostWrap", el).classList.toggle("hide", stage !== "lost");
    if (stage === "won" && !$("#ldPrice", el).value && $("#ldQuote", el).value) $("#ldPrice", el).value = $("#ldQuote", el).value;
    if (stage === "follow_up" && !$("#ldFu", el).value) $("#ldFu", el).value = etYmd(Date.now() + 864e5);
    const hint = $("#seqHint", el), fon = D.followups?.enabled, hasPhone = $("#ldPhone", el).value.replace(/\D/g, "").length >= 10;
    const willStart = stage === "follow_up" && (isNew || l.stage !== "follow_up") && fon && hasPhone;
    const willEst = stage === "quoted" && (isNew || l.stage !== "quoted") && D.estimate?.enabled && hasPhone;
    const fuVal = $("#ldFu", el).value;
    const willRestart = !willStart && !isNew && stage === "follow_up" && l.stage === "follow_up" && fon && l.seq && l.seq.status !== "active" && fuVal && fuVal !== (l.followUpAt ? etYmd(l.followUpAt) : "");
    hint.classList.toggle("hide", !willStart && !willRestart && !willEst);
    if (willEst) hint.textContent = `If they don't reply, ${D.estimate.count} estimate follow-up text${D.estimate.count === 1 ? "" : "s"} go out, the first one ${D.estimate.firstDay} day${D.estimate.firstDay === 1 ? "" : "s"} after you save. They stop as soon as the customer replies.`;
    if (willStart) hint.textContent = `Saving starts ${D.followups.count} follow-up text${D.followups.count === 1 ? "" : "s"} on the follow-up date. They stop as soon as the customer replies.`;
    if (willRestart) hint.textContent = `Saving starts the follow-up texts over on ${fmtD(fromYmd(fuVal))}. They stop again if the customer replies.`;
    const ep = $("#ldEarn", el);
    if (ep) {
      const pay = D.pay, guy = $("#ldGuy", el).checked, price = Number(String($("#ldPrice", el).value).replace(/[$,]/g, "")) || 0;
      const jd = $("#ldJob", el).value;
      ep.textContent = !guy ? "This lead doesn't count toward the lead guy's pay."
        : stage !== "won" ? `Lead guy earns ${money2(pay.leadFee)} for this lead.`
        : `Lead guy earns ${pay.rate}% of the job (${money2(price * pay.rate / 100)}) instead of the ${money2(pay.leadFee)} lead fee, ${jd ? `in his pay for the week of ${fmtD(fromYmd(jd))}` : "once you put in the job date"}.`;
    }
  };
  $$("#ldStages .opt", el).forEach((b) => b.addEventListener("click", () => { stage = b.dataset.st; $$("#ldStages .opt", el).forEach((x) => x.setAttribute("aria-pressed", x.dataset.st === stage)); showFields(); }));
  $$("[data-seq]", el).forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      await api(`/api/leads/${l.id}`, { method: "PATCH", body: { seqAction: b.dataset.seq } });
      closeLayer(); await refresh(); setTimeout(() => openLead(l.id), 60);
      toast(b.dataset.seq === "stop" ? "Follow-up texts stopped" : "Follow-up texts scheduled", { tone: b.dataset.seq === "stop" ? "warn" : "ok" });
    } catch (e) { toast(e.message, { tone: "bad" }); b.disabled = false; }
  }));
  ["#ldPrice", "#ldQuote", "#ldJob"].forEach((s) => $(s, el).addEventListener("input", showFields));
  $("#ldFu", el).addEventListener("change", showFields);
  $("#ldGuy", el)?.addEventListener("change", showFields);
  showFields();
  const body = () => {
    const b = { stage, quote: $("#ldQuote", el).value, name: $("#ldName", el).value.trim(), phone: $("#ldPhone", el).value, address: $("#ldAddr", el).value, service: $("#ldSvc", el).value, request: $("#ldReq", el).value, notes: $("#ldNotes", el).value };
    if (stage === "won") { b.wonAmount = $("#ldPrice", el).value; b.closedAt = $("#ldClosed", el).value; b.jobDate = $("#ldJob", el).value; }
    if (stage === "follow_up") b.followUpAt = $("#ldFu", el).value;
    if (stage === "lost") b.lostReason = $("#ldLost", el).value || null;
    if (owner) b.fromLeadGuy = $("#ldGuy", el).checked;
    return b;
  };
  const save = async () => {
    const b = body(); const btn = $("#ldSave", el.parentElement);
    if (!b.name) { toast("Add the customer's name", { tone: "bad" }); $("#ldName", el).focus(); return; }
    btn.disabled = true;
    try {
      if (isNew) {
        b.sendText = $("#ldSend", el).checked;
        const created = await api("/api/leads", { method: "POST", body: b });
        closeLayer(); await refresh();
        toast(created.text?.status === "sent" ? `${created.name} added and texted` : `${created.name} added`);
      } else {
        const prev = { stage: l.stage, quote: l.quote ?? "", wonAmount: l.wonAmount ?? "", followUpAt: l.followUpAt ? etYmd(l.followUpAt) : "", lostReason: l.lostReason, closedAt: l.closedAt ? etYmd(l.closedAt) : undefined, jobDate: l.jobDate ? etYmd(l.jobDate) : "", name: l.name, phone: l.phone, address: l.address, service: l.service, request: l.request, notes: l.notes, fromLeadGuy: l.fromLeadGuy };
        const changedStage = b.stage !== l.stage;
        await api(`/api/leads/${l.id}`, { method: "PATCH", body: b });
        closeLayer(); await refresh();
        toast(changedStage ? `${l.name} moved to ${STAGE[b.stage][0]}` : `${l.name} saved`, { undo: async () => { await api(`/api/leads/${l.id}`, { method: "PATCH", body: prev }); await refresh(); toast("Change undone", { tone: "brand" }); } });
      }
    } catch (e) { toast(e.message, { tone: "bad" }); btn.disabled = false; }
  };
  $("#ldSave", el.parentElement).addEventListener("click", save);
  $("#ldForm", el).addEventListener("submit", (e) => { e.preventDefault(); save(); });
  $("#ldDel", el.parentElement)?.addEventListener("click", async () => {
    if (!(await confirmSheet({ title: `Delete ${l.name}?`, text: "The lead and its history are removed. You can undo this right after." }))) return;
    try {
      const { lead } = await api(`/api/leads/${l.id}`, { method: "DELETE" });
      closeLayer(); await refresh();
      toast(`${l.name} deleted`, { tone: "warn", undo: async () => { await api("/api/leads/restore", { method: "POST", body: { lead } }); await refresh(); toast(`${l.name} is back`, { tone: "brand" }); } });
    } catch (e) { toast(e.message, { tone: "bad" }); }
  });
}

// ---------- routing ----------
const VIEWS = { overview: viewOverview, leads: viewLeads, followups: viewFollowups, payouts: viewPayouts, settings: viewSettings, mypay: viewMyPay, myleads: viewMyLeads };
function route() {
  const h = location.hash.slice(1);
  if (S.preview && !["mypay", "myleads"].includes(h)) S.preview = false;
  const nav = NAV[navRole()].map((n) => n[0]);
  const extra = S.role === "owner" && h === "followups" ? ["followups"] : [];
  S.view = [...nav, ...extra].includes(h) ? h : nav[0];
  if (location.hash.slice(1) !== S.view) history.replaceState(null, "", "#" + S.view);
  renderNav();
  const p = VIEWS[S.view]();
  if (p?.catch) p.catch((e) => toast(e.message, { tone: "bad" }));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", () => { while (layers.length) { const L = layers.pop(); L.els.forEach((e) => e.remove()); } document.body.style.overflow = ""; route(); });

document.addEventListener("click", (e) => {
  const add = e.target.closest("[data-act=add-lead]"); if (add) { e.preventDefault(); openLead(null); return; }
  if (e.target.closest("[data-stop]")) return;
  const go = e.target.closest("[data-go]"); if (go) { goLeads(JSON.parse(go.dataset.go)); return; }
  const open = e.target.closest("[data-open]"); if (open && !e.target.closest("a")) { openLead(open.dataset.open); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("tr[data-open]")) openLead(e.target.dataset.open);
});

(async function start() {
  try {
    S.me = await api("/api/me"); S.role = S.me.role;
    await loadData();
    if (S.role === "owner" && S.data.connected === false) toast("Quo isn't connected, so new leads won't be texted. Open Settings → Quo line.", { tone: "warn", ms: 9000 });
    route();
    setInterval(() => { if (!layers.length && document.visibilityState === "visible" && !document.activeElement?.matches("input,textarea,select")) refresh(); }, 60000);
  } catch (e) { $("#page").innerHTML = emptyHtml("alert", "Couldn't load", e.message); }
})();
