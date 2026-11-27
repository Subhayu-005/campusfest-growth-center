// CampusFest 2027 plan configuration. Every value here is a PLAN or ASSUMPTION,
// not sourced 2025 data. The strategy document is the source of these numbers.

export const PLAN_META = {
  event: 'CampusFest 2027',
  city: 'Bengaluru',
  festival_dates: '2027-04-10 to 2027-04-11',
  selling_window: { start: '2026-12-01', signing_cutoff: '2027-03-19', cash_cutoff: '2027-04-09' },
  objective: 'Maximise sponsorship cash collected before the festival',
  targets_cash_collected_inr: { downside: 1990000, base: 2720000, stretch: 4090000 },
  targets_signed_inr: { downside: 2420000, base: 3090000, stretch: 4530000 },
  targets_sponsors: { downside: 30, base: 34, stretch: 49 },
  baseline_2025: { confirmed_cash_inr: 2000000, confirmed_inkind_inr: 240000, confirmed_deals: 24, modelled_2025_cash_collected_inr: 1626000 },
  team: { members: 6, hours_per_week_each: 16, note: '2 h on weekdays + 3 h on weekend days ≈ 16 h a week each' },
  source: 'CampusFest 2027 Sponsorship Growth Strategy (strategy document)',
};

// Pace curve: share of the signed-value (or count) goal expected by N days before the festival.
// From the 50/40/10 timing assumption: ≥30% by T-69 (31 Jan), ≥50% by T-42 (27 Feb), ≥90% by T-22 (19 Mar).
export const PACE_CURVE = [ [87, 0], [69, 0.30], [42, 0.50], [22, 0.90], [0, 1.0] ];

// Collection before the festival by signing bucket (modelled assumption, E1 #4).
export const COLLECTION = { early_days: 42, late_days: 21, early: 0.95, mid: 0.85, late: 0.60 };

// Stage win probabilities for the weighted pipeline (assumption; editable in Settings).
export const STAGE_PROB = { prospecting: 0.10, contacted: 0.20, proposal_sent: 0.40, negotiating: 0.60, partner_confirmed: 1, lost: 0, withdrawn: 0 };

// Decision rules (D2/D3 of the strategy). Thresholds are editable in Settings.
export const RULES = {
  channel_stop_min_touches: 60,
  channel_stop_meeting_rate: 0.05,
  channel_scale_min_opps: 5,
  channel_scale_min_closed: 3,
  channel_scale_win_rate: 0.60,
  leak_warn_days: 2,          // S3: proposal within 48 h of qualification
  leak_escalate_days: 7,
  negotiation_max_days: 14,
  pace_tolerance_pts: 0.10,
  coverage_scale: 1.5,
  coverage_stop: 1.2,
  proposal_rate_scale: 0.85,
  proposal_rate_stop: 0.70,
  signed_rate_scale: 0.65,
  signed_rate_stop: 0.50,
  collection_overdue_days: 21,
};

export const STRATEGIES = [
  { id: 'S3', rank: 1, name: 'Proposal & close discipline', owner_id: 'T03', decision: 'Double down', status: 'planned',
    concept: '48-hour proposal rule, no opportunity without qualification, 14-day negotiation clock, one owner per deal to cash, ROI proof pack.',
    budget_inr: { base: 10000, stretch: 10000 }, hours: 30, spend_inr: 0,
    incremental_cash_inr: { base: 388000, stretch: 564000 }, rice: { impact_l: 4.76, confidence: 0.9, time_fit: 1.0, cost_l: 0.25, score: 17.1 },
    timeline: 'Live 1 Dec 2026, before the first conversation',
    kpis: ['Qualified → proposal rate (plan 85%)', 'Proposals sent within 48 h', 'Proposal → signed (plan 65%)', 'Negotiations older than 14 days'],
    scale_if: 'Qualified → proposal ≥85% and proposal → signed ≥65% over the last 10', change_if: 'Proposal rate 70–85% or signed 50–65%', stop_if: 'Proposal rate <70% two weeks running, or signed <50% over the last 10' },
  { id: 'S1', rank: 2, name: 'Renew & revive the known-brand book', owner_id: 'T01', decision: 'Double down', status: 'planned',
    concept: 'Renew the 24 sponsors of 2025 and revive the 36 qualified brands that never signed, in order of how far they got.',
    budget_inr: { base: 25000, stretch: 30000 }, hours: 200, spend_inr: 0,
    incremental_cash_inr: { base: 709000, stretch: 975000 }, rice: { impact_l: 8.42, confidence: 0.8, time_fit: 1.0, cost_l: 1.25, score: 5.4 },
    timeline: 'Renewals 1–20 Dec; revival 15 Dec–15 Feb',
    kpis: ['Renewal meetings booked (of 24)', 'Renewal close rate (plan 50%)', '₹ renewed', 'Revival reply rate'],
    scale_if: '≥18 of 24 renewal meetings by 20 Dec and ≥3 renewals signed by 15 Jan', change_if: '10–17 meetings', stop_if: '<10 meetings by 31 Dec, or <2 signed after 8 renewal proposals' },
  { id: 'S4', rank: 3, name: 'Tiered inventory, scarcity pricing & payment terms', owner_id: 'T06', decision: 'Invest behind a test', status: 'planned',
    concept: 'Five-tier rate card, category exclusivity, title/co-presenting pre-sale to 15 accounts, roadshow add-on, 5% early-bird for payment by 31 Jan.',
    budget_inr: { base: 74000, stretch: 108000 }, hours: 65, spend_inr: 0,
    incremental_cash_inr: { base: 205000, stretch: 786000 }, rice: { impact_l: 4.96, confidence: 0.6, time_fit: 0.9, cost_l: 1.07, score: 2.5 },
    timeline: 'Rate card 1 Dec; premium pitches by 15 Jan; price test after 10 proposals (31 Jan); title decision 15 Feb',
    kpis: ['Price-test win rate (of 10)', 'Premium sold', 'Signed price vs list', 'Share of value signed by 27 Feb', 'Collected ÷ signed'],
    scale_if: '≥6 of 10 sign at stretch price', change_if: '4–5 of 10', stop_if: '≤3 of 10 → revert associates to ₹90k' },
  { id: 'S5', rank: 4, name: 'Local campus partner packs', owner_id: 'T02', decision: 'Pilot', status: 'planned',
    concept: 'Self-serve ₹25k prepaid pack for Bengaluru businesses near target campuses, with student coupon codes.',
    budget_inr: { base: 20000, stretch: 30000 }, hours: 45, spend_inr: 0,
    incremental_cash_inr: { base: 129000, stretch: 301000 }, rice: { impact_l: 2.15, confidence: 0.5, time_fit: 0.9, cost_l: 0.45, score: 2.2 },
    timeline: 'Pilot 5–18 Jan with 25 businesses; scale decision 19 Jan; selling to 31 Mar',
    kpis: ['Packs sold per business contacted (plan ~10%)', 'Pilot sales of 25', 'Coupon redemptions'],
    scale_if: '≥4 of 25 sold', change_if: '2–3 sold', stop_if: '≤1 sold → move hours to S1 and S3' },
  { id: 'S2', rank: 5, name: 'Warm referral engine (hedge)', owner_id: 'T05', decision: 'Hedge', status: 'planned',
    concept: '25 referrers (alumni, 2025 sponsors, creators) with 3 named asks each; mid-January mixer; 10% fee on collected cash for creator/community referrals.',
    budget_inr: { base: 51000, stretch: 88000 }, hours: 70, spend_inr: 0,
    incremental_cash_inr: { base: 121000, stretch: 34000 }, rice: { impact_l: 0.78, confidence: 0.7, time_fit: 0.8, cost_l: 0.86, score: 0.5 },
    timeline: 'Asks from 15 Dec; mixer mid-Jan; intros accepted to 26 Feb',
    kpis: ['Active referrers', 'Qualified intros per week', 'Cost per qualified intro'],
    scale_if: '≥15 active referrers and ≥1.5 qualified intros/week, or S1 below its change line', change_if: '8–14 active referrers', stop_if: '<1 qualified intro per referrer in 4 weeks, or cost per qualified intro >₹5k' },
];

// Seed tasks: the 2027 kick-off workplan (real calendar dates).
export const SEED_TASKS = [
  { id: 'TK-001', title: 'Publish five-tier rate card and sponsor page', strategy_id: 'S4', owner_id: 'T06', due_date: '2026-12-01', status: 'in_progress', priority: 'high', est_hours: 8, source: 'plan' },
  { id: 'TK-002', title: 'Ship proposal templates for every tier (48-h rule)', strategy_id: 'S3', owner_id: 'T03', due_date: '2026-11-30', status: 'todo', priority: 'high', est_hours: 6, source: 'plan' },
  { id: 'TK-003', title: 'Build ROI proof pack from 2025 audience data (2,050 visitors, 2,775 visitor-days)', strategy_id: 'S3', owner_id: 'T03', due_date: '2026-12-03', status: 'todo', priority: 'high', est_hours: 5, source: 'plan' },
  { id: 'TK-004', title: 'Send impact reports to all 24 sponsors of 2025', strategy_id: 'S1', owner_id: 'T01', due_date: '2026-12-05', status: 'todo', priority: 'high', est_hours: 12, source: 'plan' },
  { id: 'TK-005', title: 'Book renewal calls with 2025 sponsors (target 18 of 24 by 20 Dec)', strategy_id: 'S1', owner_id: 'T01', due_date: '2026-12-20', status: 'todo', priority: 'high', est_hours: 20, source: 'plan' },
  { id: 'TK-006', title: 'Rank 36 near-miss brands by furthest 2025 stage and assign revival owners', strategy_id: 'S1', owner_id: 'T06', due_date: '2026-12-12', status: 'todo', priority: 'medium', est_hours: 4, source: 'plan' },
  { id: 'TK-007', title: 'Recruit 25 referrers with 3 named asks each', strategy_id: 'S2', owner_id: 'T05', due_date: '2026-12-18', status: 'todo', priority: 'medium', est_hours: 10, source: 'plan' },
  { id: 'TK-008', title: 'Shortlist 15 title / co-presenting target accounts and warm paths', strategy_id: 'S4', owner_id: 'T06', due_date: '2026-12-10', status: 'todo', priority: 'high', est_hours: 6, source: 'plan' },
  { id: 'TK-009', title: 'Set up invoicing template and payment-link flow (invoice within 2 working days of signing)', strategy_id: 'S4', owner_id: 'T04', due_date: '2026-12-04', status: 'todo', priority: 'medium', est_hours: 4, source: 'plan' },
  { id: 'TK-010', title: 'Map 25 local businesses in two neighbourhoods for the pack pilot', strategy_id: 'S5', owner_id: 'T02', due_date: '2027-01-04', status: 'todo', priority: 'low', est_hours: 6, source: 'plan' },
  { id: 'TK-011', title: 'Weekly Monday pipeline review (30 min) — pace, coverage, leaks', strategy_id: 'S3', owner_id: 'T06', due_date: '2026-12-07', status: 'todo', priority: 'medium', est_hours: 1, source: 'plan' },
];

// ---------- 2027 plan model (port of the strategy model, model4.py) ----------
const L = 1e5;
export function emin(d, c) { // Poisson expected min(D, c)
  if (d <= 0 || c <= 0) return 0;
  let p = Math.exp(-d), acc = 0, cdf = 0;
  for (let k = 0; k < Math.floor(c); k++) { acc += k * p; cdf += p; p *= d / (k + 1); }
  return acc + c * (1 - cdf);
}
function funnel(n, conv, qual, prop, sign) { const c = n * conv, q = c * qual, p = q * prop, s = p * sign; return { entries: n, conv: c, qual: q, prop: p, signed: s }; }

export const MODEL_PARAMS = {
  base: { sign_warm: .65, sla: .85, ren: [.70, .95, .80, .50], nm: [.45, .85, .70, .35], top: [.40, .85, .80, .25],
    add_warm: 6, add_creator: 3, add_inb: 1, loc: [50, .30, .85, .90, .45], upgrade: .15,
    slots: { title: 1, co: 2, cat: 8, assoc: 10, act: 9, loc: 15 },
    price: { title: 3.0, co: 1.75, cat: 1.25, assoc: .90, act: .55, loc: .25 },
    roadshow: [3, .40], mix: [.50, .40, .10], cap: 30 },
  stretch: { sign_warm: .80, sla: .90, ren: [.85, .95, .80, .65], nm: [.60, .85, .70, .50], top: [.50, .85, .80, .40],
    add_warm: 10, add_creator: 6, add_inb: 5, loc: [90, .35, .85, .90, .50], upgrade: .25,
    slots: { title: 1, co: 2, cat: 8, assoc: 13, act: 13, loc: 25 },
    price: { title: 4.0, co: 2.0, cat: 1.40, assoc: .95, act: .60, loc: .25 },
    roadshow: [6, .50], mix: [.60, .35, .05], cap: 37 },
};
export const MIX2025 = [.28, .46, .26];
const COLL3 = [.95, .85, .60];

export function runPlanModel(P, on = { S1: true, S2: true, S3: true, S4: true, S5: true }) {
  const pr = h => on.S3 ? Math.max(h, P.sla) : h, sw = P.sign_warm, ch = {};
  ch['Warm intros'] = funnel(8 + (on.S2 ? P.add_warm : 0), .95, .95, pr(.95), sw);
  ch['Creator/community'] = funnel(19 + (on.S2 ? P.add_creator : 0), .79, .95, pr(.60), sw);
  ch['Inbound form'] = funnel(17 + (on.S4 ? P.add_inb : 0), .76, .95, pr(.54), sw);
  if (on.S1) { let r = P.ren; ch['Renewals (2025 sponsors)'] = funnel(24, r[0], r[1], pr(r[2]), r[3]); r = P.nm; ch['Near-miss revival'] = funnel(36, r[0], r[1], pr(r[2]), r[3]); }
  if (on.S4) { const r = P.top; ch['Top-account program'] = funnel(15, r[0], r[1], pr(r[2]), r[3]); }
  const loc = on.S5 ? funnel(...P.loc) : funnel(0, 0, 0, 0, 0);
  let nl = 0; for (const [k, v] of Object.entries(ch)) if (k !== 'Top-account program') nl += v.signed;
  const top = on.S4 ? ch['Top-account program'].signed : 0;
  let rev, mix, sold_nl, sold = null;
  if (on.S4) {
    const s = P.slots, pz = P.price, u = P.upgrade;
    const prem_d = .08 * nl + top, cat_d = .125 * nl + u * .50 * nl, assoc_d = (1 - u) * .50 * nl, act_d = .295 * nl;
    const prem = emin(prem_d, s.title + s.co), title = 1 - Math.exp(-prem_d), co = prem - title;
    const cat_d2 = cat_d + (prem_d - prem), cat = emin(cat_d2, s.cat);
    const assoc_d2 = assoc_d + (cat_d2 - cat), assoc = emin(assoc_d2, s.assoc);
    const act_d2 = act_d + .6 * (assoc_d2 - assoc), act = emin(act_d2, s.act);
    sold_nl = prem + cat + assoc + act;
    const rs = Math.min(P.roadshow[0], sold_nl * .25);
    rev = { title: title * pz.title * L, co: co * pz.co * L, cat: cat * pz.cat * L, assoc: assoc * pz.assoc * L, act: act * pz.act * L, roadshow: rs * P.roadshow[1] * L };
    sold = { title, co, cat, assoc, act, roadshow: rs };
    mix = P.mix;
  } else { sold_nl = emin(nl, P.cap); rev = { untiered: sold_nl * L }; mix = MIX2025; }
  const loc_s = on.S5 ? emin(loc.signed, P.slots.loc) : 0;
  rev.local = loc_s * P.price.loc * L;
  const gross = Object.values(rev).reduce((a, b) => a + b, 0);
  const coll = mix[0] * COLL3[0] + mix[1] * COLL3[1] + mix[2] * COLL3[2];
  const collected = (gross - rev.local) * coll + rev.local;
  let hours = 0; for (const v of Object.values(ch)) hours += v.entries * .5 + v.conv * 1.5 + v.prop * 3;
  hours += sold_nl * 4 + loc.entries * .25 + loc.conv * .5 + loc.prop * .5 + loc_s * 1.5;
  return { channels: ch, local: loc, demand_nonlocal: nl + top, sold, sold_nonlocal: sold_nl, sold_local: loc_s, deals: sold_nl + loc_s, revenue: rev, gross_signed: gross, collection_rate: coll, collected, hours, slots_nonlocal: on.S4 ? (P.slots.title + P.slots.co + P.slots.cat + P.slots.assoc + P.slots.act) : P.cap };
}

export function planBridge(P) {
  const order = ['S3', 'S1', 'S2', 'S4', 'S5'], on = { S1: false, S2: false, S3: false, S4: false, S5: false };
  let prev = runPlanModel(P, on); const rows = [{ step: 'Business as usual (2025 channels, 2025 timing)', id: 'BAU', collected: prev.collected, delta: 0 }];
  for (const k of order) { on[k] = true; const x = runPlanModel(P, { ...on }); rows.push({ step: k, id: k, collected: x.collected, delta: x.collected - prev.collected, signed: x.gross_signed, deals: x.deals }); prev = x; }
  return rows;
}

export function deepMerge(a, b) {
  if (!b) return structuredClone(a);
  const out = Array.isArray(a) ? [...a] : { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && a && typeof a[k] === 'object' && !Array.isArray(a[k])) out[k] = deepMerge(a[k], v);
    else out[k] = v;
  }
  return out;
}
