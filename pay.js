// Lead guy pay math. Weeks run Sunday–Saturday (Eastern time) and are paid the Sunday after.
//   - $leadFee for every lead he sends that we don't win (counted the week it came in)
//   - rate% of the job price for every Won job, counted the week of the job date (when we do the job).
//     A Won job with no job date isn't paid yet.

export const DEFAULT_PAY = { leadFee: 5, rate: 12, partnerName: "Lead partner" };

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

export function weekStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - x.getDay());
  return x;
}
export function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
export function ymd(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
export function fromYmd(s) {
  const [y, m, d] = String(s).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function leadEarning(lead, pay) {
  if (!lead.fromLeadGuy) return { fee: 0, commission: 0, total: 0 };
  const won = lead.stage === "won";
  const fee = won ? 0 : pay.leadFee;
  const commission = won && lead.wonAmount ? round2(lead.wonAmount * pay.rate / 100) : 0;
  return { fee, commission, total: round2(fee + commission) };
}

// One row per pay week, newest first. Weeks with no activity and no payment are left out.
export function computeWeeks(leads, payouts, pay, now = new Date()) {
  const mine = leads.filter((l) => l.fromLeadGuy);
  const current = weekStart(now);
  let first = current;
  const consider = (d) => { if (!d) return; const w = weekStart(d); if (w < first) first = w; };
  const won = (l) => l.stage === "won";
  for (const l of mine) { if (won(l)) { if (l.jobDate && Date.parse(l.jobDate) < addDays(current, 7).getTime()) consider(l.jobDate); } else consider(l.createdAt); }
  for (const p of payouts) consider(fromYmd(p.weekStart));

  const weeks = [];
  for (let w = first; w <= current; w = addDays(w, 7)) {
    const start = w.getTime(), end = addDays(w, 7).getTime();
    const inWeek = (iso) => { const t = Date.parse(iso); return t >= start && t < end; };
    const received = mine.filter((l) => !won(l) && inWeek(l.createdAt));
    const closed = mine.filter((l) => won(l) && l.jobDate && inWeek(l.jobDate));
    const closedRevenue = round2(closed.reduce((a, l) => a + (l.wonAmount || 0), 0));
    const leadFees = round2(received.length * pay.leadFee);
    const commission = round2(closedRevenue * pay.rate / 100);
    const total = round2(leadFees + commission);
    const key = ymd(w);
    const paid = payouts.find((p) => p.weekStart === key) || null;
    const isCurrent = start === current.getTime();
    if (!received.length && !closed.length && !paid && !isCurrent) continue;
    weeks.push({
      weekStart: key,
      weekEnd: ymd(addDays(w, 6)),
      payDate: ymd(addDays(w, 7)),
      leadCount: received.length,
      leadFees,
      closedCount: closed.length,
      closedRevenue,
      commission,
      total,
      missingPrice: closed.filter((l) => !l.wonAmount).length,
      status: paid ? "paid" : isCurrent ? "in_progress" : "due",
      paidAt: paid?.paidAt || null,
      paidTotal: paid ? paid.total : null,
      changedSincePaid: paid ? round2(total - paid.total) : 0,
      ...(isCurrent ? {
        needsJobDate: mine.filter((l) => won(l) && !l.jobDate).length,
        upcomingJobs: mine.filter((l) => won(l) && l.jobDate && Date.parse(l.jobDate) >= end).length,
      } : {}),
    });
  }
  return weeks.reverse();
}

export function snapshotWeek(week, pay) {
  return {
    weekStart: week.weekStart, weekEnd: week.weekEnd, payDate: week.payDate,
    leadCount: week.leadCount, leadFees: week.leadFees,
    closedCount: week.closedCount, closedRevenue: week.closedRevenue, commission: week.commission,
    total: week.total, leadFee: pay.leadFee, rate: pay.rate, paidAt: new Date().toISOString(),
  };
}
