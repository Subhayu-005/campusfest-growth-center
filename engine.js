// Growth Center analytics engine. Pure functions, shared by the browser UI and the AI analyst API,
// so the dashboard and the chatbot always compute the same numbers from the same records.
import { PACE_CURVE, COLLECTION, STAGE_PROB, RULES, STRATEGIES, SEED_TASKS, PLAN_META, MODEL_PARAMS, deepMerge } from './plan.js';

export const DAY = 86400000;
export const STAGES = ['prospecting', 'contacted', 'proposal_sent', 'negotiating', 'partner_confirmed', 'lost', 'withdrawn'];
export const OPEN_STAGES = ['prospecting', 'contacted', 'proposal_sent', 'negotiating'];
const STAGE_RANK = { prospecting: 0, contacted: 1, proposal_sent: 2, negotiating: 3, partner_confirmed: 4 };
const ROOT_EVENTS = ['outreach_sent', 'introduction_received', 'web_inbound'];

export const TABLES = {
  // name: [primary key, editable, description]
  campaigns: ['sponsor_campaign_id', 'Sponsor acquisition campaigns (2025 source + editable budget/status)'],
  brands: ['brand_id', 'Target sponsor brands'],
  contacts: ['contact_id', 'People at sponsor brands'],
  interactions: ['interaction_id', 'Outreach events and responses (actuals)'],
  qualification_history: ['history_id', 'Full-state brand qualification versions'],
  opportunities: ['opportunity_id', 'Partnership opportunities (static record)'],
  opportunity_history: ['history_id', 'Full-state opportunity stage/value versions'],
  activations: ['activation_id', 'Sponsor ↔ attendee campaign links'],
  targets: ['id', 'Dated target versions'],
  team: ['id', 'Sponsorship team and weekly capacity'],
  tasks: ['id', 'Execution tasks and action items'],
  strategies: ['id', '2027 strategies 1–5 (plan)'],
  payments: ['id', 'Invoices and cash received (new; empty in 2025 source)'],
  decisions: ['id', 'Scale / change / stop decision log'],
  settings: ['id', 'Editable rules, stage probabilities and plan assumptions'],
};

export const ts = s => (s ? Date.parse(s) : NaN);
export const endOfDay = d => Date.parse(`${d}T23:59:59.999+05:30`);
export const fmtDate = ms => new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10);
const uniq = a => [...new Set(a)];
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r1 = x => Math.round(x * 10) / 10, r3 = x => Math.round(x * 1000) / 1000;
const rate = (a, b) => (b ? r3(a / b) : null);

// ---------- state: original seed + overlay of persisted changes ----------
export function buildDb(seed, changes = []) {
  const db = {};
  for (const t of Object.keys(TABLES)) db[t] = (seed[t] || []).map(r => ({ ...r }));
  if (!seed.tasks) db.tasks = SEED_TASKS.map(r => ({ ...r }));
  if (!seed.strategies) db.strategies = STRATEGIES.map(r => ({ ...r }));
  if (!seed.settings) db.settings = [{ id: 'main', rules: RULES, stage_prob: STAGE_PROB, collection: COLLECTION, pace_curve: PACE_CURVE, model_overrides: {} }];
  db.event = seed.event; db.meta = seed.meta; db._changes = changes.length;
  const idx = {};
  for (const t of Object.keys(TABLES)) { idx[t] = new Map(); db[t].forEach((r, i) => idx[t].set(String(r[TABLES[t][0]]), i)); }
  for (const c of changes) {
    const t = c.table; if (!TABLES[t]) continue;
    const key = TABLES[t][0], id = String(c.record_id ?? c.data?.[key]);
    if (c.op === 'delete') { if (idx[t].has(id)) { db[t][idx[t].get(id)] = null; idx[t].delete(id); } continue; }
    const rec = { ...(idx[t].has(id) ? db[t][idx[t].get(id)] : {}), ...c.data, [key]: c.data?.[key] ?? id };
    if (idx[t].has(id)) db[t][idx[t].get(id)] = rec; else { idx[t].set(id, db[t].length); db[t].push(rec); }
  }
  for (const t of Object.keys(TABLES)) db[t] = db[t].filter(Boolean);
  db.settingsObj = deepMerge({ rules: RULES, stage_prob: STAGE_PROB, collection: COLLECTION, pace_curve: PACE_CURVE, model_overrides: {} }, db.settings.find(s => s.id === 'main') || {});
  return db;
}

// ---------- as-of snapshot (no future leakage) ----------
export function snapshot(db, asOf) {
  asOf = asOf || db.meta?.default_as_of || db.event.history_end;
  const cut = endOfDay(asOf), ev = ts(db.event.event_starts_at);
  const S = { asOf, cut, eventStart: ev, daysToEvent: Math.ceil((ev - cut) / DAY), db, settings: db.settingsObj };
  S.campaigns = db.campaigns;
  S.campById = Object.fromEntries(db.campaigns.map(c => [c.sponsor_campaign_id, c]));
  S.team = db.team; S.teamById = Object.fromEntries(db.team.map(t => [t.id, t]));
  S.interactions = db.interactions.filter(i => ts(i.occurred_at) <= cut);
  // targets: latest version effective on or before the cutoff (first version if none yet)
  const tg = [...db.targets].sort((a, b) => ts(a.effective_at) - ts(b.effective_at));
  S.target = tg.filter(t => ts(t.effective_at) <= cut).pop() || tg[0];
  // brands + latest qualification
  const qh = db.qualification_history.filter(q => ts(q.effective_at) <= cut).sort((a, b) => ts(a.effective_at) - ts(b.effective_at) || String(a.history_id).localeCompare(String(b.history_id)));
  const qByBrand = {}, firstQualified = {};
  for (const q of qh) { qByBrand[q.brand_id] = q; if (q.qualification_status === 'qualified' && !firstQualified[q.brand_id]) firstQualified[q.brand_id] = ts(q.effective_at); }
  // qualified-since = start of the current uninterrupted qualified run
  const qualSince = {};
  for (const q of qh) { if (q.qualification_status === 'qualified') { if (qualSince[q.brand_id] == null) qualSince[q.brand_id] = ts(q.effective_at); } else qualSince[q.brand_id] = null; }
  S.brands = db.brands.filter(b => !(ts(b.created_at) > cut)).map(b => {
    const q = qByBrand[b.brand_id];
    return { ...b, status: q ? q.qualification_status : 'none', status_reason: q?.reason || null, status_at: q?.effective_at || null,
      qual_campaign_id: q?.sponsor_campaign_id || null, qualified_since: qualSince[b.brand_id] ? fmtDate(qualSince[b.brand_id]) : null, _qs: qualSince[b.brand_id] || null };
  });
  S.brandById = Object.fromEntries(S.brands.map(b => [b.brand_id, b]));
  // opportunities + latest stage version
  const oh = db.opportunity_history.filter(h => ts(h.effective_at) <= cut).sort((a, b) => ts(a.effective_at) - ts(b.effective_at) || String(a.history_id).localeCompare(String(b.history_id)));
  const versions = {}; for (const h of oh) (versions[h.opportunity_id] ||= []).push(h);
  S.opps = db.opportunities.filter(o => ts(o.created_at) <= cut).map(o => {
    const v = versions[o.opportunity_id] || [], cur = v[v.length - 1];
    const stage = cur?.stage || 'prospecting';
    const firstAt = {}; let maxRank = -1;
    for (const h of v) { if (!(h.stage in firstAt)) firstAt[h.stage] = ts(h.effective_at); if (STAGE_RANK[h.stage] > maxRank) maxRank = STAGE_RANK[h.stage]; }
    const lastChange = cur ? ts(cur.effective_at) : ts(o.created_at);
    // last time the stage itself changed
    let stageSince = lastChange; for (let i = v.length - 1; i >= 0; i--) { if (v[i].stage !== stage) break; stageSince = ts(v[i].effective_at); }
    const confirmed = stage === 'partner_confirmed';
    const value = confirmed ? (cur?.confirmed_value_inr || 0) : (cur?.proposed_value_inr || 0);
    const brand = S.brandById[o.brand_id];
    return { ...o, stage, owner_id: cur?.owner_id || null, owner_name: cur?.owner_name || null, value_inr: value,
      proposed_value_inr: cur?.proposed_value_inr || 0, confirmed_value_inr: confirmed ? (cur?.confirmed_value_inr || 0) : 0,
      is_open: OPEN_STAGES.includes(stage), is_won: confirmed, is_closed_lost: stage === 'lost' || stage === 'withdrawn',
      reached_proposal: maxRank >= 2, reached_negotiation: maxRank >= 3, ever_confirmed: 'partner_confirmed' in firstAt,
      confirmed_at: confirmed ? fmtDate(firstAt.partner_confirmed) : null, _confirmedAt: confirmed ? firstAt.partner_confirmed : null,
      proposal_at: firstAt.proposal_sent ? fmtDate(firstAt.proposal_sent) : null,
      last_update: fmtDate(lastChange), days_since_update: Math.floor((cut - lastChange) / DAY), days_in_stage: Math.floor((cut - stageSince) / DAY),
      days_open_to_confirm: confirmed ? r1((firstAt.partner_confirmed - ts(o.created_at)) / DAY) : null,
      days_before_event_signed: confirmed ? Math.floor((ev - firstAt.partner_confirmed) / DAY) : null,
      brand_status: brand?.status || 'none', industry: brand?.industry || null, channel_group: S.campById[o.sponsor_campaign_id]?.channel_group || 'unknown', versions: v.length };
  });
  S.oppById = Object.fromEntries(S.opps.map(o => [o.opportunity_id, o]));
  S.payments = db.payments || [];
  S.tasks = db.tasks; S.strategies = db.strategies; S.decisions = db.decisions;
  return S;
}

// ---------- measures ----------
function brandActivity(S, filterFn = () => true) {
  const ints = S.interactions.filter(filterFn);
  const by = ev => uniq(ints.filter(ev).map(i => i.brand_id));
  return {
    ints,
    touches: ints.filter(i => ROOT_EVENTS.includes(i.event_type)).length,
    outreach_sent: ints.filter(i => i.event_type === 'outreach_sent').length,
    delivered: ints.filter(i => i.event_type === 'delivered').length,
    replies: ints.filter(i => i.event_type === 'replied').length,
    positive_replies: ints.filter(i => i.event_type === 'replied' && i.outcome === 'positive').length,
    meetings_booked: ints.filter(i => i.event_type === 'meeting_booked').length,
    meetings_held: ints.filter(i => i.event_type === 'meeting_held').length,
    opt_outs: ints.filter(i => i.event_type === 'opt_out').length,
    brands_reached: by(i => ROOT_EVENTS.includes(i.event_type)),
    brands_responded: by(i => i.event_type === 'replied' || i.event_type === 'introduction_received' || i.event_type === 'web_inbound'),
    brands_positive: by(i => (i.event_type === 'replied' && i.outcome === 'positive') || i.event_type === 'introduction_received' || i.event_type === 'web_inbound'),
    brands_meeting: by(i => i.event_type === 'meeting_held'),
  };
}

function oppStats(opps) {
  const won = opps.filter(o => o.is_won), lost = opps.filter(o => o.is_closed_lost), open = opps.filter(o => o.is_open);
  const sum = a => a.reduce((x, o) => x + (o.value_inr || 0), 0);
  return {
    opportunities: opps.length, open: open.length, proposals: opps.filter(o => o.reached_proposal).length, negotiations: opps.filter(o => o.reached_negotiation).length,
    confirmed: won.length, lost_or_withdrawn: lost.length,
    confirmed_value_inr: sum(won), confirmed_cash_inr: sum(won.filter(o => o.support_type === 'cash')), confirmed_inkind_inr: sum(won.filter(o => o.support_type !== 'cash')),
    open_pipeline_inr: sum(open), win_rate_closed: rate(won.length, won.length + lost.length), proposal_to_signed: rate(won.length, opps.filter(o => o.reached_proposal).length),
    avg_deal_inr: won.length ? Math.round(sum(won) / won.length) : null, median_days_to_confirm: median(won.map(o => o.days_open_to_confirm)),
  };
}

export function campaignKpis(S) {
  return S.campaigns.map(c => {
    const id = c.sponsor_campaign_id, a = brandActivity(S, i => i.sponsor_campaign_id === id);
    const qualified = S.brands.filter(b => b.status === 'qualified' && b.qual_campaign_id === id);
    const opps = S.opps.filter(o => o.sponsor_campaign_id === id), os = oppStats(opps);
    const qualifiedWithOpp = qualified.filter(b => S.opps.some(o => o.brand_id === b.brand_id)).length;
    const spend = c.spend_inr ?? null;
    return {
      campaign_id: id, campaign: c.campaign_name, channel: c.channel, channel_group: c.channel_group, owner_id: c.owner_id, owner: c.owner_name, status: c.status,
      budget_inr: c.budget_inr ?? null, spend_inr: spend,
      touches: a.touches, outreach_sent: a.outreach_sent, delivered: a.delivered, replies: a.replies, positive_replies: a.positive_replies,
      meetings_booked: a.meetings_booked, meetings_held: a.meetings_held, opt_outs: a.opt_outs,
      brands_reached: a.brands_reached.length, brands_positive: a.brands_positive.length, brands_meeting: a.brands_meeting.length,
      qualified_brands: qualified.length, qualified_with_opportunity: qualifiedWithOpp,
      reply_rate: rate(a.replies, a.outreach_sent), positive_rate: rate(a.brands_positive.length, a.brands_reached.length), meeting_rate: rate(a.meetings_held, a.touches),
      qualification_rate: rate(qualified.length, a.brands_reached.length), qualified_to_opportunity: rate(qualifiedWithOpp, qualified.length),
      ...os,
      cost_per_confirmed_inr: spend != null && os.confirmed ? Math.round(spend / os.confirmed) : null,
      budget_used: spend != null && c.budget_inr ? rate(spend, c.budget_inr) : null,
    };
  });
}

export function groupKpis(S, by) {
  // by: channel_group | owner | industry
  const keyOf = { channel_group: o => o.channel_group, owner: o => o.owner_name || 'Unassigned', industry: o => S.brandById[o.brand_id]?.industry || 'Unknown' }[by];
  const groups = {}; for (const o of S.opps) (groups[keyOf(o)] ||= []).push(o);
  return Object.entries(groups).map(([k, opps]) => ({ [by]: k, ...oppStats(opps) })).sort((a, b) => b.confirmed_value_inr - a.confirmed_value_inr);
}

export function funnel(S, campaignId = null) {
  const inCamp = i => !campaignId || i.sponsor_campaign_id === campaignId;
  const a = brandActivity(S, inCamp);
  const brands = campaignId ? uniq(a.ints.map(i => i.brand_id)).length : S.brands.length;
  const qualified = S.brands.filter(b => b.status === 'qualified' && (!campaignId || b.qual_campaign_id === campaignId)).length;
  const opps = S.opps.filter(o => !campaignId || o.sponsor_campaign_id === campaignId), os = oppStats(opps);
  return [
    { stage: 'Brands in research', unit: 'brands', count: brands },
    { stage: 'Contacted / arrived', unit: 'brands', count: a.brands_reached.length },
    { stage: 'Positive signal', unit: 'brands', count: a.brands_positive.length },
    { stage: 'Meeting held', unit: 'brands', count: a.brands_meeting.length },
    { stage: 'Qualified (current)', unit: 'brands', count: qualified },
    { stage: 'Opportunity created', unit: 'opportunities', count: os.opportunities },
    { stage: 'Proposal sent', unit: 'opportunities', count: os.proposals },
    { stage: 'Confirmed', unit: 'opportunities', count: os.confirmed, value_inr: os.confirmed_value_inr },
  ].map((s, i, arr) => ({ ...s, conversion_from_previous: i ? rate(s.count, arr[i - 1].count) : null }));
}

export function paceExpected(S, daysBefore) {
  const c = S.settings.pace_curve; if (daysBefore >= c[0][0]) return 0;
  for (let i = 1; i < c.length; i++) { const [d0, p0] = c[i - 1], [d1, p1] = c[i]; if (daysBefore >= d1) return p0 + (p1 - p0) * (d0 - daysBefore) / (d0 - d1); }
  return 1;
}

export function collectionRate(S, daysBeforeSigned) {
  const C = S.settings.collection; return daysBeforeSigned > C.early_days ? C.early : daysBeforeSigned >= C.late_days ? C.mid : C.late;
}

export function overview(S) {
  const os = oppStats(S.opps), P = S.settings.stage_prob, goalQ = S.target.qualified_brands_goal, goalC = S.target.confirmed_partnerships_goal;
  const qualified = S.brands.filter(b => b.status === 'qualified').length;
  const open = S.opps.filter(o => o.is_open);
  const weightedDeals = open.reduce((x, o) => x + (P[o.stage] ?? 0), 0);
  const weightedValue = open.reduce((x, o) => x + (P[o.stage] ?? 0) * o.value_inr, 0);
  const remaining = Math.max(0, goalC - os.confirmed);
  // cash: actual payments where recorded; otherwise modelled collection by signing bucket (assumption)
  const paid = {}; for (const p of S.db.payments || []) if (p.paid_date && endOfDay(p.paid_date.slice(0, 10)) <= S.cut) paid[p.opportunity_id] = (paid[p.opportunity_id] || 0) + (+p.paid_amount_inr || 0);
  const cashWon = S.opps.filter(o => o.is_won && o.support_type === 'cash');
  const received = Object.values(paid).reduce((a, b) => a + b, 0);
  const modelledCollected = cashWon.reduce((x, o) => x + (paid[o.opportunity_id] != null ? paid[o.opportunity_id] : o.value_inr * collectionRate(S, o.days_before_event_signed)), 0);
  const openCash = open.filter(o => o.support_type === 'cash');
  const projectedSigned = os.confirmed_cash_inr + openCash.reduce((x, o) => x + (P[o.stage] ?? 0) * o.value_inr, 0);
  const projectedCollected = modelledCollected + openCash.reduce((x, o) => x + (P[o.stage] ?? 0) * o.value_inr * collectionRate(S, Math.max(0, S.daysToEvent - 10)), 0);
  const expectedShare = paceExpected(S, S.daysToEvent);
  return {
    as_of: S.asOf, days_to_event: S.daysToEvent, event: S.db.event.event_name, target_version: S.target.target_version,
    qualified_brands: qualified, qualified_goal: goalQ, qualified_vs_goal: rate(qualified, goalQ),
    confirmed_partnerships: os.confirmed, confirmed_goal: goalC, confirmed_vs_goal: rate(os.confirmed, goalC),
    confirmed_value_inr: os.confirmed_value_inr, confirmed_cash_inr: os.confirmed_cash_inr, confirmed_inkind_inr: os.confirmed_inkind_inr,
    open_opportunities: os.open, open_pipeline_inr: os.open_pipeline_inr, weighted_pipeline_inr: Math.round(weightedValue), weighted_pipeline_deals: r1(weightedDeals),
    coverage_ratio: remaining ? Math.round(weightedDeals / remaining * 100) / 100 : null, remaining_to_goal: remaining,
    pace_expected_share: r3(expectedShare), pace_expected_confirmed: r1(goalC * expectedShare), pace_actual_share: rate(os.confirmed, goalC),
    win_rate_closed: os.win_rate_closed, proposal_to_signed: os.proposal_to_signed, avg_deal_inr: os.avg_deal_inr, median_days_to_confirm: os.median_days_to_confirm,
    cash_received_recorded_inr: received, payments_recorded: (S.db.payments || []).length,
    modelled_cash_collected_inr: Math.round(modelledCollected), projected_signed_cash_inr: Math.round(projectedSigned), projected_cash_collected_inr: Math.round(projectedCollected),
    notes: {
      cash: received ? 'Recorded payments are used where present; other confirmed cash deals use the modelled collection rate.' : 'No payment records exist in the data; cash collected is a MODELLED estimate (collection by signing bucket: >6 wk 95%, 3–6 wk 85%, <3 wk 60%).',
      projection: 'Projection = confirmed + open pipeline × stage probability (assumption, editable in Settings).',
    },
  };
}

export function bottlenecks(S) {
  const R = S.settings.rules, hasOpp = new Set(S.opps.map(o => o.brand_id));
  const qualifiedNoOpp = S.brands.filter(b => b.status === 'qualified' && !hasOpp.has(b.brand_id)).map(b => ({
    brand_id: b.brand_id, brand: b.brand_name, industry: b.industry, source_campaign: S.campById[b.qual_campaign_id]?.campaign_name || b.qual_campaign_id,
    qualified_since: b.qualified_since, days_waiting: Math.floor((S.cut - b._qs) / DAY) })).sort((a, b) => b.days_waiting - a.days_waiting);
  const staleNeg = S.opps.filter(o => o.stage === 'negotiating' && o.days_in_stage > R.negotiation_max_days)
    .map(o => ({ opportunity_id: o.opportunity_id, brand: o.brand_name, campaign: o.originating_campaign_name, owner: o.owner_name, value_inr: o.value_inr, days_in_stage: o.days_in_stage })).sort((a, b) => b.days_in_stage - a.days_in_stage);
  const unqualOpen = S.opps.filter(o => o.is_open && o.brand_status !== 'qualified')
    .map(o => ({ opportunity_id: o.opportunity_id, brand: o.brand_name, brand_status: o.brand_status, stage: o.stage, campaign: o.originating_campaign_name, value_inr: o.value_inr }));
  const unqualAll = S.opps.filter(o => o.brand_status !== 'qualified').length;
  // stage conversion (opportunity level)
  const n = S.opps.length, prop = S.opps.filter(o => o.reached_proposal).length, neg = S.opps.filter(o => o.reached_negotiation).length, won = S.opps.filter(o => o.is_won).length;
  const ownerLoad = Object.values(S.opps.filter(o => o.is_open).reduce((m, o) => { const k = o.owner_name || 'Unassigned'; (m[k] ||= { owner: k, open_opportunities: 0, open_value_inr: 0 }); m[k].open_opportunities++; m[k].open_value_inr += o.value_inr; return m; }, {}));
  const touchesByOwner = Object.entries(S.interactions.filter(i => ROOT_EVENTS.includes(i.event_type)).reduce((m, i) => (m[i.owner_id] = (m[i.owner_id] || 0) + 1, m), {})).map(([id, t]) => ({ owner: S.teamById[id]?.name || id, touches: t }));
  return {
    qualified_without_opportunity: qualifiedNoOpp, stale_negotiations: staleNeg, open_opportunities_on_unqualified_brands: unqualOpen,
    opportunities_on_unqualified_brands_total: unqualAll,
    stage_conversion: { opportunities: n, reached_proposal: prop, reached_negotiation: neg, confirmed: won, opp_to_proposal: rate(prop, n), proposal_to_negotiation: rate(neg, prop), negotiation_to_confirmed: rate(won, neg) },
    owner_open_load: ownerLoad, touches_by_owner: touchesByOwner,
  };
}

export function weeklyTrend(S) {
  const start = Date.parse(`${S.db.event.history_start}T00:00:00+05:30`), weeks = [];
  for (let w = start; w <= S.cut; w += 7 * DAY) weeks.push(w);
  return weeks.map((w, i) => {
    const end = Math.min(w + 7 * DAY, S.cut + 1), ints = S.interactions.filter(x => ts(x.occurred_at) >= w && ts(x.occurred_at) < end);
    const touches = g => ints.filter(x => ROOT_EVENTS.includes(x.event_type) && (!g || S.campById[x.sponsor_campaign_id]?.channel_group === g)).length;
    const conf = S.opps.filter(o => o._confirmedAt && o._confirmedAt < end);
    return { week: i + 1, week_start: fmtDate(w), touches: touches(), touches_cold: touches('cold'), touches_warm_inbound: touches('warm') + touches('inbound'),
      meetings_held: ints.filter(x => x.event_type === 'meeting_held').length,
      confirmed_cumulative: conf.length, confirmed_value_cumulative_inr: conf.reduce((a, o) => a + o.value_inr, 0),
      pace_expected_confirmed: r1(S.target.confirmed_partnerships_goal * paceExpected(S, Math.ceil((S.eventStart - end) / DAY))) };
  });
}

// ---------- decision rules → alerts ----------
export function alerts(S, today = Date.now()) {
  const R = S.settings.rules, out = [], k = campaignKpis(S), b = bottlenecks(S), ov = overview(S);
  const L = x => '₹' + (x / 1e5).toFixed(2) + 'L';
  for (const c of k) {
    if (c.outreach_sent >= R.channel_stop_min_touches && (c.meeting_rate ?? 0) < R.channel_stop_meeting_rate)
      out.push({ id: `stop-${c.campaign_id}`, rule: 'Channel stop', verdict: 'STOP', severity: 'critical', strategy_id: 'S3', campaign_id: c.campaign_id,
        title: `${c.campaign}: ${c.touches} touches, ${c.meetings_held} meetings (${pct(c.meeting_rate)})`,
        detail: `Meeting rate is below the ${pct(R.channel_stop_meeting_rate)} stop line after ≥${R.channel_stop_min_touches} touches. ${c.confirmed} confirmed so far. Move these hours to warm/inbound follow-up.`,
        evidence: { touches: c.touches, meetings_held: c.meetings_held, meeting_rate: c.meeting_rate, confirmed: c.confirmed },
        task: { title: `Pause ${c.campaign} and move its hours to warm follow-up`, owner_id: c.owner_id, strategy_id: 'S3', priority: 'high' } });
    if (c.opportunities >= R.channel_scale_min_opps && (c.confirmed + c.lost_or_withdrawn) >= (R.channel_scale_min_closed ?? 3) && (c.win_rate_closed ?? 0) >= R.channel_scale_win_rate)
      out.push({ id: `scale-${c.campaign_id}`, rule: 'Channel scale', verdict: 'SCALE', severity: 'positive', strategy_id: c.channel_group === 'warm' ? 'S2' : 'S3', campaign_id: c.campaign_id,
        title: `${c.campaign}: ${c.confirmed}/${c.confirmed + c.lost_or_withdrawn} closed deals won, ${L(c.confirmed_value_inr)}`,
        detail: `Win rate ${pct(c.win_rate_closed)} is above the ${pct(R.channel_scale_win_rate)} scale line. Only ${c.qualified_with_opportunity} of ${c.qualified_brands} qualified brands have an opportunity — feed it more entries and proposals.`,
        evidence: { win_rate_closed: c.win_rate_closed, confirmed: c.confirmed, qualified_brands: c.qualified_brands, qualified_with_opportunity: c.qualified_with_opportunity },
        task: { title: `Scale ${c.campaign}: add warm entries and propose to every qualified brand`, owner_id: c.owner_id, strategy_id: 'S2', priority: 'high' } });
  }
  const leaks = b.qualified_without_opportunity.filter(x => x.days_waiting >= R.leak_escalate_days);
  if (leaks.length) out.push({ id: 'leak', rule: 'Qualified, no proposal', verdict: 'CHANGE', severity: 'critical', strategy_id: 'S3',
    title: `${leaks.length} qualified brand${leaks.length > 1 ? 's' : ''} waiting >${R.leak_escalate_days} days with no proposal`,
    detail: `Breaks the 48-hour proposal rule. Oldest: ${leaks.slice(0, 3).map(x => `${x.brand} (${x.days_waiting}d, ${x.source_campaign})`).join('; ')}.`,
    evidence: { count: leaks.length, brands: leaks.map(x => x.brand) }, task: { title: `Send proposals to ${leaks.length} waiting qualified brands: ${leaks.slice(0, 4).map(x => x.brand).join(', ')}${leaks.length > 4 ? '…' : ''}`, owner_id: 'T03', strategy_id: 'S3', priority: 'high' } });
  const warn = b.qualified_without_opportunity.filter(x => x.days_waiting >= R.leak_warn_days && x.days_waiting < R.leak_escalate_days);
  if (warn.length) out.push({ id: 'leak-warn', rule: 'Proposal due (48 h)', verdict: 'WATCH', severity: 'warning', strategy_id: 'S3',
    title: `${warn.length} qualified brand${warn.length > 1 ? 's' : ''} past 48 h without a proposal`, detail: warn.map(x => `${x.brand} (${x.days_waiting}d)`).join('; '),
    evidence: { count: warn.length }, task: { title: `Proposals due: ${warn.map(x => x.brand).join(', ')}`, owner_id: 'T03', strategy_id: 'S3', priority: 'medium' } });
  if (b.stale_negotiations.length) out.push({ id: 'stale', rule: 'Negotiation clock', verdict: 'CHANGE', severity: 'warning', strategy_id: 'S3',
    title: `${b.stale_negotiations.length} negotiation${b.stale_negotiations.length > 1 ? 's' : ''} older than ${R.negotiation_max_days} days (${L(b.stale_negotiations.reduce((a, x) => a + x.value_inr, 0))})`,
    detail: b.stale_negotiations.slice(0, 4).map(x => `${x.brand} ${x.days_in_stage}d, ${L(x.value_inr)}`).join('; ') + '. Send proof pack, ask for a decision-maker call, or close as lost.',
    evidence: { deals: b.stale_negotiations }, task: { title: `Decision-maker push on stale negotiations: ${b.stale_negotiations.slice(0, 3).map(x => x.brand).join(', ')}`, owner_id: 'T01', strategy_id: 'S3', priority: 'high' } });
  if (b.open_opportunities_on_unqualified_brands.length) out.push({ id: 'unqual', rule: 'No opportunity without qualification', verdict: 'STOP', severity: 'warning', strategy_id: 'S3',
    title: `${b.open_opportunities_on_unqualified_brands.length} open opportunit${b.open_opportunities_on_unqualified_brands.length > 1 ? 'ies' : 'y'} on brands that are not qualified`,
    detail: `Pipeline pollution: ${L(b.open_opportunities_on_unqualified_brands.reduce((a, x) => a + x.value_inr, 0))} of open value. Qualify or close.`,
    evidence: { count: b.open_opportunities_on_unqualified_brands.length }, task: { title: 'Qualify or close open opportunities on unqualified brands', owner_id: 'T06', strategy_id: 'S3', priority: 'medium' } });
  if (ov.days_to_event > 0 && ov.pace_expected_share - (ov.pace_actual_share ?? 0) > R.pace_tolerance_pts)
    out.push({ id: 'pace', rule: 'Pace vs plan curve', verdict: 'CHANGE', severity: 'critical', strategy_id: 'S4',
      title: `Behind pace: ${ov.confirmed_partnerships} confirmed vs ${ov.pace_expected_confirmed} expected by now (goal ${ov.confirmed_goal})`,
      detail: `Actual ${pct(ov.pace_actual_share)} of goal vs ${pct(ov.pace_expected_share)} on the plan curve (${ov.days_to_event} days to the festival). Bring forward renewals and premium decisions.`,
      evidence: { actual_share: ov.pace_actual_share, expected_share: ov.pace_expected_share }, task: { title: 'Pull forward renewal and premium decisions to recover pace', owner_id: 'T06', strategy_id: 'S1', priority: 'high' } });
  if (ov.remaining_to_goal > 0 && ov.coverage_ratio != null && ov.coverage_ratio < R.coverage_stop && ov.days_to_event > 21)
    out.push({ id: 'coverage', rule: 'Pipeline coverage', verdict: 'CHANGE', severity: 'warning', strategy_id: 'S3',
      title: `Weighted pipeline covers ${ov.coverage_ratio}× the remaining goal (stop line ${R.coverage_stop}×)`,
      detail: `${ov.weighted_pipeline_deals} weighted deals for ${ov.remaining_to_goal} still needed. ${ov.days_to_event > 42 ? 'Before 27 Feb there is time for new deals: reopen reach (referrals, revivals).' : 'Too late for new prospects to close: work every open opportunity.'}`,
      evidence: { coverage: ov.coverage_ratio }, task: { title: ov.days_to_event > 42 ? 'Reopen reach: add referral asks and revive near-miss brands this week' : 'Work every open opportunity this week', owner_id: 'T06', strategy_id: ov.days_to_event > 42 ? 'S2' : 'S3', priority: 'high' } });
  const closed = S.opps.filter(o => o.is_won || o.is_closed_lost).sort((a, b) => ts(b.last_update) - ts(a.last_update)).slice(0, 10);
  if (closed.length >= 10) { const sr = closed.filter(o => o.is_won).length / closed.length;
    if (sr < R.signed_rate_stop) out.push({ id: 'signed', rule: 'Signed rate (last 10)', verdict: 'STOP', severity: 'warning', strategy_id: 'S4', title: `Only ${pct(sr)} of the last 10 closed deals were won`, detail: 'Below the 50% line: send to the tiered-pricing review.', evidence: { signed_rate: sr }, task: { title: 'Pricing review on recent losses', owner_id: 'T06', strategy_id: 'S4', priority: 'medium' } }); }
  // execution
  const todayStr = fmtDate(today), overdue = (S.tasks || []).filter(t => t.status !== 'done' && t.due_date && t.due_date < todayStr);
  if (overdue.length) out.push({ id: 'overdue', rule: 'Overdue tasks', verdict: 'WATCH', severity: 'warning', title: `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}`, detail: overdue.slice(0, 4).map(t => t.title).join('; '), evidence: { count: overdue.length } });
  const load = ownerLoadTasks(S, today).filter(o => o.utilisation > 1);
  for (const o of load) out.push({ id: `load-${o.owner_id}`, rule: 'Owner overload', verdict: 'CHANGE', severity: 'warning', title: `${o.owner} has ${o.hours_due_7d} h due in 7 days vs ${o.capacity_week} h capacity`, detail: 'Reassign or reschedule tasks.', evidence: o });
  if (!(S.db.payments || []).length && ov.confirmed_cash_inr > 0) out.push({ id: 'nopay', rule: 'Cash tracking', verdict: 'WATCH', severity: 'info', strategy_id: 'S4', title: 'No payments recorded: cash collected is modelled, not observed', detail: `${L(ov.confirmed_cash_inr)} confirmed cash has no invoice/payment record. Record payments on the Pipeline page to track real collection.`, evidence: {} });
  const order = { critical: 0, warning: 1, positive: 2, info: 3 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}
const pct = x => (x == null ? '—' : Math.round(x * 100) + '%');

export function ownerLoadTasks(S, today = Date.now()) {
  const t0 = fmtDate(today), t7 = fmtDate(today + 7 * DAY);
  return S.team.map(m => {
    const mine = (S.tasks || []).filter(t => t.owner_id === m.id && t.status !== 'done');
    const due7 = mine.filter(t => t.due_date && t.due_date <= t7).reduce((a, t) => a + (+t.est_hours || 0), 0);
    return { owner_id: m.id, owner: m.name, open_tasks: mine.length, overdue: mine.filter(t => t.due_date && t.due_date < t0).length, hours_due_7d: due7, capacity_week: m.weekly_hours, utilisation: m.weekly_hours ? r3(due7 / m.weekly_hours) : null };
  });
}

// ---------- 2027 plan with live overrides ----------
export function planParams(S, scenario = 'base') { return deepMerge(MODEL_PARAMS[scenario], S.settings.model_overrides?.[scenario] || {}); }
export { PLAN_META };
