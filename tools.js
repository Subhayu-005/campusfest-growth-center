// AI analyst tool layer: every number the chatbot states comes from these functions,
// which run the same engine as the dashboard on the current (edited) records.
import * as E from './engine.js';
import { PLAN_META, STRATEGIES, MODEL_PARAMS, runPlanModel, planBridge, deepMerge } from './plan.js';

const T = (type, description, extra = {}) => ({ type, description, ...extra });
const ASOF = T('STRING', 'Snapshot date YYYY-MM-DD (end of day IST). Omit to use the date selected in the app.');

export const TOOL_DECLARATIONS = [
  { name: 'get_overview', description: 'Headline KPIs at a date: qualified brands and confirmed partnerships vs goal, confirmed value (cash vs in-kind), open and weighted pipeline, pace vs plan curve, coverage, win rate, modelled and projected cash collected.', parameters: { type: 'OBJECT', properties: { as_of: ASOF } } },
  { name: 'get_funnel', description: 'Brand-to-deal funnel with stage-to-stage conversion, overall or for one campaign.', parameters: { type: 'OBJECT', properties: { as_of: ASOF, campaign_id: T('STRING', 'Optional campaign id SC01–SC06 (or new ids).') } } },
  { name: 'get_campaign_performance', description: 'Per-campaign KPIs (touches, replies, meetings, qualified brands, opportunities, proposals, confirmed, value, win rate, budget, spend, cost per confirmed) or grouped by channel_group, owner or industry.', parameters: { type: 'OBJECT', properties: { as_of: ASOF, group_by: T('STRING', 'campaign (default), channel_group, owner or industry', { enum: ['campaign', 'channel_group', 'owner', 'industry'] }), campaign_id: T('STRING', 'Optional single campaign id') } } },
  { name: 'get_bottlenecks', description: 'Leaks and stalls: qualified brands with no opportunity/proposal (days waiting), negotiations older than the clock, open opportunities on unqualified brands, stage conversion, owner load.', parameters: { type: 'OBJECT', properties: { as_of: ASOF } } },
  { name: 'get_alerts', description: 'Run the scale/change/stop decision rules at a date and return fired alerts with evidence and a suggested task.', parameters: { type: 'OBJECT', properties: { as_of: ASOF } } },
  { name: 'get_trend', description: 'Weekly series from the season start to the date: touches (cold vs warm/inbound), meetings, cumulative confirmed count and value, expected pace.', parameters: { type: 'OBJECT', properties: { as_of: ASOF } } },
  { name: 'query_records', description: 'Record-level query over one table, ONLY for questions the DATA SNAPSHOT cannot answer. Opportunities fields: opportunity_id, brand_name, stage (prospecting|contacted|proposal_sent|negotiating|partner_confirmed|lost|withdrawn), value_inr, support_type (cash|in_kind), owner_name, originating_campaign_name, channel_group, industry, brand_status, days_in_stage, confirmed_at. Brands fields: brand_name, industry, status, qualified_since. Filter, group, aggregate, sort. Tables: opportunities (current stage/value as of date, with derived fields), brands (current qualification), interactions, contacts, campaigns, qualification_history, opportunity_history, activations, targets, tasks, team, payments, decisions, strategies.', parameters: { type: 'OBJECT', properties: {
    table: T('STRING', 'Table name', { enum: ['opportunities', 'brands', 'interactions', 'contacts', 'campaigns', 'qualification_history', 'opportunity_history', 'activations', 'targets', 'tasks', 'team', 'payments', 'decisions', 'strategies'] }),
    as_of: ASOF,
    filters: T('ARRAY', 'AND-combined filters', { items: { type: 'OBJECT', properties: { field: T('STRING', 'Field name'), op: T('STRING', 'eq, neq, gt, gte, lt, lte, in, contains, is_null, not_null', { enum: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains', 'is_null', 'not_null'] }), value: T('STRING', 'Value (numbers as text; for "in" a comma-separated list)') }, required: ['field', 'op'] } }),
    group_by: T('STRING', 'Optional field to group by'),
    metric: T('STRING', 'count (default), sum, avg, median, min, max, count_distinct', { enum: ['count', 'sum', 'avg', 'median', 'min', 'max', 'count_distinct'] }),
    metric_field: T('STRING', 'Field for the metric (e.g. value_inr)'),
    sort_by: T('STRING', 'Field to sort rows by (or "metric" when grouped)'), sort_dir: T('STRING', 'asc or desc', { enum: ['asc', 'desc'] }),
    fields: T('ARRAY', 'Fields to return for rows (default: key fields)', { items: { type: 'STRING' } }),
    limit: T('INTEGER', 'Max rows (default 25, max 100)'),
  }, required: ['table'] } },
  { name: 'get_plan_2027', description: 'The CampusFest 2027 plan (assumptions, not data): targets (base/stretch/downside cash collected), strategies S1–S5 with budgets, owners, KPIs, scale/change/stop thresholds, priority scores (value × confidence × timing ÷ cost), team capacity, model output and contribution bridge.', parameters: { type: 'OBJECT', properties: { scenario: T('STRING', 'base or stretch', { enum: ['base', 'stretch'] }) } } },
  { name: 'run_plan_scenario', description: 'What-if on the 2027 plan model: change assumptions (e.g. sign_warm close rate, cap/slots, prices in ₹ lakh, timing mix) and/or switch strategies off; returns cash collected, signed, deals, hours and the delta vs the unchanged scenario.', parameters: { type: 'OBJECT', properties: {
    scenario: T('STRING', 'base or stretch', { enum: ['base', 'stretch'] }),
    overrides_json: T('STRING', 'JSON object of parameter overrides, e.g. {"sign_warm":0.55,"slots":{"assoc":8},"price":{"title":2.5},"mix":[0.28,0.46,0.26],"add_warm":0}. Keys: sign_warm, sla, ren[conv,qual,prop,sign], nm[...], top[...], add_warm, add_creator, add_inb, loc[entries,conv,qual,prop,sign], upgrade, slots{title,co,cat,assoc,act,loc}, price{title,co,cat,assoc,act,loc}, roadshow[n,price], mix[early,mid,late], cap'),
    strategies_off: T('ARRAY', 'Strategies to switch off, e.g. ["S4"]', { items: { type: 'STRING' } }),
  } } },
  { name: 'plan_sensitivity', description: 'Which 2027 plan assumptions the cash-collected target is most sensitive to: re-runs the plan model with each key assumption moved down and up, ranked by downside. One call answers any sensitivity / risk / "what if X misses" question.', parameters: { type: 'OBJECT', properties: { scenario: T('STRING', 'base or stretch', { enum: ['base', 'stretch'] }) } } },
  { name: 'calculate', description: 'Exact arithmetic. Use for every derived number (ratios, gaps, percentages, sums). Supports + - * / ^ % ( ) and round(x,d), min, max, abs, sqrt. Write numbers without thousands separators.', parameters: { type: 'OBJECT', properties: { expression: T('STRING', 'e.g. (2240000-2000000)/2240000*100') }, required: ['expression'] } },
  { name: 'get_data_dictionary', description: 'What the data contains, how metrics are defined, and what it cannot answer (gaps). Call when unsure whether a question is answerable.' },
  { name: 'list_tasks', description: 'Execution tasks with owner, due date, status, priority, linked strategy/campaign/opportunity, plus owner load vs weekly capacity.', parameters: { type: 'OBJECT', properties: { status: T('STRING', 'Optional: todo, in_progress, blocked, done, open (=not done), overdue'), owner_id: T('STRING', 'Optional team id T01–T06'), strategy_id: T('STRING', 'Optional S1–S5') } } },
  { name: 'propose_actions', description: 'Propose changes for the user to CONFIRM in the app (nothing is written until they click confirm): create_task, update_task, log_decision (scale/change/stop on a campaign or strategy), update_opportunity (stage/value/owner). Use after a diagnosis when an action is warranted, or when the user asks to create/update something.', parameters: { type: 'OBJECT', properties: { actions: T('ARRAY', 'Proposed actions', { items: { type: 'OBJECT', properties: {
    type: T('STRING', 'Action type', { enum: ['create_task', 'update_task', 'log_decision', 'update_opportunity'] }),
    title: T('STRING', 'Task title (create_task) or short label'), task_id: T('STRING', 'For update_task'),
    owner_id: T('STRING', 'Team id T01–T06'), due_date: T('STRING', 'YYYY-MM-DD'), priority: T('STRING', 'high, medium, low'), status: T('STRING', 'todo, in_progress, blocked, done'), est_hours: T('NUMBER', 'Estimated hours'),
    strategy_id: T('STRING', 'S1–S5'), campaign_id: T('STRING', 'Campaign id'), opportunity_id: T('STRING', 'Opportunity id'),
    decision: T('STRING', 'SCALE, CHANGE or STOP (log_decision)'), stage: T('STRING', 'New stage (update_opportunity)'), value_inr: T('NUMBER', 'New value (update_opportunity)'),
    rationale: T('STRING', 'Why, citing the evidence'),
  }, required: ['type', 'rationale'] } }) }, required: ['actions'] } },
];

// ---------- plan sensitivity (one call instead of many what-ifs) ----------
const SENS = [
  ['sign_warm', 'Warm close rate', -0.10, +0.10], ['ren.3', 'Renewal sign rate (S1)', -0.15, +0.15], ['nm.3', 'Near-miss revival sign rate (S1)', -0.10, +0.10],
  ['sla', 'Qualified→proposal rate with S3', -0.15, +0.05], ['top.3', 'Top-account close rate (S4)', -0.10, +0.10], ['slots.assoc', 'Associate slots', -3, +3],
  ['slots.act', 'Activation slots', -3, +3], ['price.assoc', 'Associate price (₹ lakh)', -0.10, +0.10], ['price.title', 'Title price (₹ lakh)', -1.0, +1.0],
  ['upgrade', 'Associate→category upgrade share', -0.10, +0.10], ['loc.0', 'Local businesses contacted (S5)', -25, +25], ['add_warm', 'Extra warm intros (S2)', -4, +4],
];
const getP = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
function withP(o, p, v) { const out = structuredClone(o), ks = p.split('.'); let c = out; ks.slice(0, -1).forEach(k => c = c[k]); c[ks.at(-1)] = v; return out; }
export function planSensitivity(P) {
  const base = runPlanModel(P).collected;
  const rows = SENS.map(([path, label, dn, up]) => { const v = getP(P, path);
    const lo = runPlanModel(withP(P, path, Math.max(0, +(v + dn).toFixed(3)))).collected, hi = runPlanModel(withP(P, path, +(v + up).toFixed(3))).collected;
    return { assumption: label, base_value: v, tested: `${+(v + dn).toFixed(3)} / ${+(v + up).toFixed(3)}`, if_lower_inr: Math.round(lo - base), if_higher_inr: Math.round(hi - base), if_lower: fmtL(lo - base), if_higher: fmtL(hi - base) }; });
  rows.sort((a, b) => Math.abs(b.if_lower_inr) - Math.abs(a.if_lower_inr));
  const mix = runPlanModel(withP(P, 'mix', [0.28, 0.46, 0.26])).collected;
  return { base_collected: fmtL(base), ranked_by_downside: rows, timing: { assumption: 'Signing timing slips back to 2025 pattern (28/46/26)', impact: fmtL(mix - base), impact_inr: Math.round(mix - base) } };
}
export const fmtL = x => (x == null || isNaN(x) ? null : (x < 0 ? '−' : '') + '₹' + (Math.abs(x) / 1e5).toFixed(2) + 'L');

// ---------- safe calculator ----------
export function calculate(expr) {
  const s = String(expr).replace(/₹/g, ''); let i = 0;
  const peek = () => s[i], ws = () => { while (/\s/.test(s[i])) i++; };
  const fns = { round: (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d, min: Math.min, max: Math.max, abs: Math.abs, sqrt: Math.sqrt, floor: Math.floor, ceil: Math.ceil };
  function num() { ws(); const m = /^\d*\.?\d+(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw new Error('number expected at ' + i); i += m[0].length; return parseFloat(m[0]); }
  function atom() { ws(); if (peek() === '(') { i++; const v = add(); ws(); if (s[i++] !== ')') throw new Error('missing )'); return v; }
    if (peek() === '-') { i++; return -atom(); } if (peek() === '+') { i++; return atom(); }
    const m = /^[a-z]+/i.exec(s.slice(i)); if (m) { i += m[0].length; const f = fns[m[0].toLowerCase()]; if (!f) throw new Error('unknown function ' + m[0]); ws(); if (s[i++] !== '(') throw new Error('( expected'); const args = [add()]; ws(); while (s[i] === ',') { i++; args.push(add()); ws(); } if (s[i++] !== ')') throw new Error(') expected'); return f(...args); }
    return num(); }
  function pow() { const b = atom(); ws(); if (peek() === '^') { i++; return b ** pow(); } return b; }
  function mul() { let v = pow(); for (;;) { ws(); const c = peek(); if (c === '*') { i++; v *= pow(); } else if (c === '/') { i++; v /= pow(); } else if (c === '%') { i++; v %= pow(); } else return v; } }
  function add() { let v = mul(); for (;;) { ws(); const c = peek(); if (c === '+') { i++; v += mul(); } else if (c === '-') { i++; v -= mul(); } else return v; } }
  const v = add(); ws(); if (i < s.length) throw new Error('unexpected "' + s.slice(i) + '"');
  return Math.round(v * 1e6) / 1e6;
}

// ---------- generic query over snapshot views ----------
const KEY_FIELDS = {
  opportunities: ['opportunity_id', 'brand_name', 'originating_campaign_name', 'channel_group', 'support_type', 'stage', 'value_inr', 'owner_name', 'brand_status', 'days_in_stage', 'confirmed_at', 'last_update'],
  brands: ['brand_id', 'brand_name', 'industry', 'owner_name', 'status', 'qual_campaign_id', 'qualified_since', 'status_at'],
  interactions: ['interaction_id', 'occurred_at', 'brand_name', 'contact_name', 'campaign_name', 'channel', 'event_type', 'outcome'],
  contacts: ['contact_id', 'contact_name', 'job_title', 'brand_name'],
  campaigns: ['sponsor_campaign_id', 'campaign_name', 'channel', 'channel_group', 'owner_name', 'status', 'budget_inr', 'spend_inr'],
  qualification_history: ['history_id', 'brand_name', 'qualification_status', 'reason', 'source_campaign_name', 'effective_at'],
  opportunity_history: ['history_id', 'opportunity_id', 'brand_name', 'stage', 'proposed_value_inr', 'confirmed_value_inr', 'owner_name', 'effective_at'],
  tasks: ['id', 'title', 'owner_id', 'due_date', 'status', 'priority', 'strategy_id', 'est_hours', 'source'],
};
function viewRows(S, table) {
  switch (table) {
    case 'opportunities': return S.opps;
    case 'brands': return S.brands;
    case 'interactions': return S.interactions;
    case 'qualification_history': return S.db.qualification_history.filter(r => E.ts(r.effective_at) <= S.cut);
    case 'opportunity_history': return S.db.opportunity_history.filter(r => E.ts(r.effective_at) <= S.cut);
    case 'contacts': return S.db.contacts.filter(r => !(E.ts(r.created_at) > S.cut));
    case 'activations': return S.db.activations.filter(r => E.ts(r.linked_at) <= S.cut);
    default: return S.db[table] || [];
  }
}
function test(row, f) {
  const v = row[f.field], q = f.value, n = Number(q), isNum = q !== undefined && q !== '' && !isNaN(n) && typeof v === 'number';
  switch (f.op) {
    case 'eq': return isNum ? v === n : String(v ?? '').toLowerCase() === String(q ?? '').toLowerCase();
    case 'neq': return isNum ? v !== n : String(v ?? '').toLowerCase() !== String(q ?? '').toLowerCase();
    case 'gt': return isNum ? v > n : String(v) > String(q); case 'gte': return isNum ? v >= n : String(v) >= String(q);
    case 'lt': return isNum ? v < n : String(v) < String(q); case 'lte': return isNum ? v <= n : String(v) <= String(q);
    case 'in': return String(q).split(',').map(x => x.trim().toLowerCase()).includes(String(v ?? '').toLowerCase());
    case 'contains': return String(v ?? '').toLowerCase().includes(String(q ?? '').toLowerCase());
    case 'is_null': return v == null || v === ''; case 'not_null': return !(v == null || v === '');
    default: return true;
  }
}
function agg(rows, metric = 'count', field) {
  const vals = rows.map(r => r[field]).filter(v => typeof v === 'number');
  switch (metric) {
    case 'sum': return vals.reduce((a, b) => a + b, 0);
    case 'avg': return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 100) / 100 : null;
    case 'median': { if (!vals.length) return null; const s = [...vals].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
    case 'min': return vals.length ? Math.min(...vals) : null; case 'max': return vals.length ? Math.max(...vals) : null;
    case 'count_distinct': return new Set(rows.map(r => r[field])).size;
    default: return rows.length;
  }
}
const ALIASES = {
  opportunities: { status: 'stage', name: 'brand_name', brand: 'brand_name', type: 'support_type', id: 'opportunity_id', value: 'value_inr', owner: 'owner_name', campaign: 'originating_campaign_name', campaign_id: 'sponsor_campaign_id', group: 'channel_group', channel: 'channel_group' },
  brands: { name: 'brand_name', brand: 'brand_name', qualification_status: 'status', id: 'brand_id', owner: 'owner_name', campaign_id: 'qual_campaign_id' },
  interactions: { type: 'event_type', event: 'event_type', brand: 'brand_name', campaign: 'campaign_name', date: 'occurred_at', id: 'interaction_id' },
  campaigns: { name: 'campaign_name', id: 'sponsor_campaign_id', owner: 'owner_name', group: 'channel_group' },
  tasks: { owner: 'owner_id', due: 'due_date', strategy: 'strategy_id' },
  qualification_history: { status: 'qualification_status', brand: 'brand_name', date: 'effective_at' },
  opportunity_history: { status: 'stage', brand: 'brand_name', date: 'effective_at' },
  contacts: { name: 'contact_name', brand: 'brand_name', title: 'job_title' },
};
const VALUE_ALIASES = { confirmed: 'partner_confirmed', won: 'partner_confirmed', signed: 'partner_confirmed', proposal: 'proposal_sent', negotiation: 'negotiating', inkind: 'in_kind', 'in-kind': 'in_kind' };
export function queryRecords(S, a) {
  const all = viewRows(S, a.table); if (!all) return { error: `Unknown table ${a.table}` };
  const fieldsAvail = [...new Set(all.slice(0, 50).flatMap(r => Object.keys(r)))].filter(k => !k.startsWith('_') && k !== 'versions');
  const al = ALIASES[a.table] || {}, fix = f => (f == null ? f : fieldsAvail.includes(f) ? f : al[f] && fieldsAvail.includes(al[f]) ? al[f] : f);
  const bad = [];
  const filters = (a.filters || []).map(x => { const field = fix(x.field); if (!fieldsAvail.includes(field)) bad.push(x.field); const v = String(x.value ?? '').toLowerCase(); return { ...x, field, value: VALUE_ALIASES[v] || x.value }; });
  const group_by = fix(a.group_by), metric_field = fix(a.metric_field), sort_by = a.sort_by === 'metric' ? 'metric' : fix(a.sort_by);
  if (a.group_by && !fieldsAvail.includes(group_by)) bad.push(a.group_by);
  if (a.metric_field && !fieldsAvail.includes(metric_field)) bad.push(a.metric_field);
  if (bad.length) return { error: `Unknown field(s) ${bad.join(', ')} in ${a.table}. Valid fields: ${fieldsAvail.join(', ')}` };
  const rows = all.filter(r => filters.every(f => test(r, f)));
  const limit = Math.min(a.limit || 25, 100), metric = a.metric || 'count';
  if (group_by) {
    const g = {}; for (const r of rows) (g[r[group_by] ?? '(blank)'] ||= []).push(r);
    let out = Object.entries(g).map(([k, rs]) => ({ [group_by]: k, metric: agg(rs, metric, metric_field), rows: rs.length }));
    out.sort((x, y) => (a.sort_dir === 'asc' ? 1 : -1) * ((x.metric ?? 0) - (y.metric ?? 0)));
    return { table: a.table, as_of: S.asOf, matched_rows: rows.length, metric: `${metric}${metric_field ? '(' + metric_field + ')' : ''}`, groups: out.slice(0, limit) };
  }
  let rs = rows;
  if (sort_by && sort_by !== 'metric') rs = [...rs].sort((x, y) => { const p = x[sort_by], q = y[sort_by]; const c = typeof p === 'number' && typeof q === 'number' ? p - q : String(p ?? '').localeCompare(String(q ?? '')); return a.sort_dir === 'asc' ? c : -c; });
  const req = (a.fields || []).map(fix).filter(f => fieldsAvail.includes(f));
  const fields = [...new Set([...(KEY_FIELDS[a.table] || fieldsAvail.slice(0, 10)), ...req])];
  return { table: a.table, as_of: S.asOf, matched_rows: rows.length, ...(metric_field || metric !== 'count' ? { metric: `${metric}(${metric_field || ''})`, value: agg(rows, metric, metric_field) } : {}),
    rows: rs.slice(0, limit).map(r => Object.fromEntries(fields.map(f => [f, r[f]]))), truncated: rows.length > limit, valid_fields: fieldsAvail };
}

export const DATA_DICTIONARY = {
  season_in_data: 'CampusFest 2025 (fictional, synthetic), 12–13 Apr 2025; records 15 Jan–20 Apr 2025. Default snapshot 11 Apr 2025 (day before the festival).',
  rules: ['Deduplicated by stable ID (3 interactions, 1 qualification row, 2 opportunity-history rows were import retries).', 'Histories are full-state versions: the latest version on or before the snapshot date is used; nothing after the date leaks in.', 'Confirmed value is a reported amount, NOT cash received. In-kind is separated from cash.', 'Each deal has one source channel: the campaign recorded when the opportunity was created.'],
  metric_definitions: {
    touches: 'Root touch events: outreach_sent, introduction_received, web_inbound', positive_signal_brands: 'Brands with a positive reply, an introduction or an inbound form',
    qualified_brands: 'Brands whose latest qualification status is "qualified", attributed to the campaign on that qualification record', confirmed: 'Opportunities whose latest stage is partner_confirmed (withdrawn deals excluded)',
    win_rate_closed: 'confirmed ÷ (confirmed + lost + withdrawn)', weighted_pipeline: 'Σ open value × stage probability (assumption)', pace: 'Confirmed count ÷ goal vs the plan curve (30% at T-69d, 50% at T-42d, 90% at T-22d)',
    modelled_cash_collected: 'Confirmed cash × collection rate by days before the event at signing (>42 d 95%, 21–42 d 85%, <21 d 60%) — an ASSUMPTION, unless payments are recorded',
  },
  not_in_data: ['Payments / invoices / bank receipts for 2025 (cash actually collected is unknown; only a modelled estimate exists)', 'Sponsor acquisition spend or budget for 2025 campaigns (no cost per deal for 2025)', 'Loss reasons (why deals were lost or stalled)', 'Sponsorship tiers, packages, inventory or price lists for 2025', 'Contract terms, payment terms, GST/tax', 'Brand revenue, size or marketing budgets', 'Causal uplift from sponsor activations (only an association is recorded)', 'Demographics of attendees (sponsor dataset only)', 'Anything about CampusFest 2027 actuals — 2027 numbers are plan assumptions'],
  plan_vs_data: 'get_plan_2027 and run_plan_scenario return PLAN ASSUMPTIONS from the strategy, not observed data. Always label them as such.',
};

// ---------- executor ----------
export function executeTool(name, args, ctx) {
  const db = ctx.db, snap = d => E.snapshot(db, d || ctx.asOf);
  switch (name) {
    case 'get_overview': { const S = snap(args.as_of); return { ...E.overview(S), plan_2027_targets_cash_collected_inr: PLAN_META.targets_cash_collected_inr }; }
    case 'get_funnel': return { as_of: args.as_of || ctx.asOf, campaign_id: args.campaign_id || 'all', funnel: E.funnel(snap(args.as_of), args.campaign_id || null) };
    case 'get_campaign_performance': { const S = snap(args.as_of); if (args.group_by && args.group_by !== 'campaign') return { as_of: S.asOf, group_by: args.group_by, rows: E.groupKpis(S, args.group_by) };
      let rows = E.campaignKpis(S); if (args.campaign_id) rows = rows.filter(r => r.campaign_id === args.campaign_id || r.campaign.toLowerCase().includes(String(args.campaign_id).toLowerCase())); return { as_of: S.asOf, rows }; }
    case 'get_bottlenecks': { const S = snap(args.as_of); return { as_of: S.asOf, rules: S.settings.rules, ...E.bottlenecks(S) }; }
    case 'get_alerts': { const S = snap(args.as_of); return { as_of: S.asOf, alerts: E.alerts(S, ctx.now).map(({ task, ...a }) => ({ ...a, suggested_task: task })) }; }
    case 'get_trend': { const S = snap(args.as_of); return { as_of: S.asOf, weeks: E.weeklyTrend(S) }; }
    case 'query_records': return queryRecords(snap(args.as_of), args);
    case 'get_plan_2027': { const sc = args.scenario || 'base', S = snap(); const P = E.planParams(S, sc), m = runPlanModel(P);
      return { label: 'PLAN ASSUMPTIONS (not observed data)', ...PLAN_META, strategies: db.strategies, rules: S.settings.rules, scenario: sc,
        model: { collected_inr: Math.round(m.collected), gross_signed_inr: Math.round(m.gross_signed), deals: +m.deals.toFixed(1), nonlocal_demand: +m.demand_nonlocal.toFixed(1), nonlocal_slots: m.slots_nonlocal, hours_needed: Math.round(m.hours), collection_rate: +m.collection_rate.toFixed(3) },
        team_capacity_hours: { per_week: db.team.reduce((a, t) => a + (+t.weekly_hours || 0), 0), selling_window_weeks: 15.4, total: Math.round(db.team.reduce((a, t) => a + (+t.weekly_hours || 0), 0) * 15.4) },
        bridge: planBridge(P).map(r => ({ step: r.id, collected_inr: Math.round(r.collected), increment_inr: Math.round(r.delta) })) }; }
    case 'run_plan_scenario': { const sc = args.scenario || 'base', S = snap(); let ov = {}; try { ov = args.overrides_json ? JSON.parse(args.overrides_json) : {}; } catch { return { error: 'overrides_json is not valid JSON' }; }
      const P0 = E.planParams(S, sc), P = deepMerge(P0, ov), on = { S1: true, S2: true, S3: true, S4: true, S5: true }; for (const s of args.strategies_off || []) on[s] = false;
      const a = runPlanModel(P0), b = runPlanModel(P, on);
      return { label: 'PLAN MODEL WHAT-IF (assumptions)', scenario: sc, overrides: ov, strategies_off: args.strategies_off || [],
        before: { collected_inr: Math.round(a.collected), signed_inr: Math.round(a.gross_signed), deals: +a.deals.toFixed(1), hours: Math.round(a.hours) },
        after: { collected_inr: Math.round(b.collected), signed_inr: Math.round(b.gross_signed), deals: +b.deals.toFixed(1), hours: Math.round(b.hours), nonlocal_demand: +b.demand_nonlocal.toFixed(1), nonlocal_slots: b.slots_nonlocal },
        delta_collected_inr: Math.round(b.collected - a.collected) }; }
    case 'plan_sensitivity': { const S = snap(); return { label: 'PLAN MODEL SENSITIVITY (assumptions)', scenario: args.scenario || 'base', ...planSensitivity(E.planParams(S, args.scenario || 'base')) }; }
    case 'calculate': try { return { expression: args.expression, result: calculate(args.expression) }; } catch (e) { return { error: e.message }; }
    case 'get_data_dictionary': return DATA_DICTIONARY;
    case 'deal_detail': { const S = snap(args.as_of); const q = String(args.query || '').toLowerCase().trim();
      const opps = S.opps.filter(o => o.opportunity_id.toLowerCase() === q || o.brand_name.toLowerCase().includes(q));
      const brands = S.brands.filter(b => b.brand_name.toLowerCase().includes(q) || b.brand_id.toLowerCase() === q);
      if (!opps.length && !brands.length) return { error: `No brand or opportunity matching "${args.query}". Try the exact brand name.` };
      const ids = new Set([...opps.map(o => o.brand_id), ...brands.map(b => b.brand_id)]);
      return { as_of: S.asOf,
        brands: brands.slice(0, 5).map(b => ({ brand: b.brand_name, industry: b.industry, qualification: b.status, reason: b.status_reason, qualified_since: b.qualified_since, source_campaign: S.campById[b.qual_campaign_id]?.campaign_name || null })),
        opportunities: opps.slice(0, 6).map(o => ({ id: o.opportunity_id, brand: o.brand_name, stage: o.stage, value: fmtL(o.value_inr), support_type: o.support_type, owner: o.owner_name, source_campaign: o.originating_campaign_name, created: o.created_at?.slice(0, 10), confirmed_at: o.confirmed_at, days_in_stage: o.days_in_stage, brand_status: o.brand_status,
          stage_history: S.db.opportunity_history.filter(h => h.opportunity_id === o.opportunity_id && E.ts(h.effective_at) <= S.cut).sort((a, b) => E.ts(a.effective_at) - E.ts(b.effective_at)).map(h => `${h.effective_at.slice(0, 10)} ${h.stage} ${fmtL(h.stage === 'partner_confirmed' ? h.confirmed_value_inr : h.proposed_value_inr)}`) })),
        payments: S.db.payments.filter(p => opps.some(o => o.opportunity_id === p.opportunity_id)),
        recent_interactions: S.interactions.filter(i => ids.has(i.brand_id)).sort((a, b) => E.ts(b.occurred_at) - E.ts(a.occurred_at)).slice(0, 10).map(i => `${i.occurred_at.slice(0, 10)} ${i.campaign_name}: ${i.event_type} (${i.outcome}) ${i.contact_name || ''}`),
        activations: S.db.activations.filter(a => ids.has(a.brand_id)).map(a => `${a.brand_name} → ${a.attendee_campaign_name}: ${a.activation_note}`),
        note: 'No loss reasons, tiers or contract terms exist in the data.' }; }
    case 'compare_dates': { const a = snap(args.from), b = snap(args.to), oa = E.overview(a), ob = E.overview(b);
      const keys = ['confirmed_partnerships', 'confirmed_value_inr', 'confirmed_cash_inr', 'qualified_brands', 'open_opportunities', 'open_pipeline_inr', 'weighted_pipeline_inr', 'modelled_cash_collected_inr'];
      const ka = Object.fromEntries(E.campaignKpis(a).map(c => [c.campaign_id, c])), kb = E.campaignKpis(b);
      const newWins = b.opps.filter(o => o.is_won && !(a.oppById[o.opportunity_id]?.is_won));
      return { from: a.asOf, to: b.asOf, goal_from: `${oa.confirmed_goal} (${oa.target_version})`, goal_to: `${ob.confirmed_goal} (${ob.target_version})`,
        change: Object.fromEntries(keys.map(k => [k, { from: oa[k], to: ob[k], change: (ob[k] ?? 0) - (oa[k] ?? 0) }])),
        by_campaign: kb.map(c => ({ campaign: c.campaign, touches_added: c.touches - (ka[c.campaign_id]?.touches || 0), wins_added: c.confirmed - (ka[c.campaign_id]?.confirmed || 0), value_added: fmtL(c.confirmed_value_inr - (ka[c.campaign_id]?.confirmed_value_inr || 0)) })),
        new_confirmed_deals: newWins.map(o => `${o.brand_name} ${fmtL(o.value_inr)} (${o.originating_campaign_name}) on ${o.confirmed_at}`) }; }
    case 'list_tasks': { const S = snap(); const today = E.fmtDate(ctx.now); let t = db.tasks;
      if (args.status === 'open') t = t.filter(x => x.status !== 'done'); else if (args.status === 'overdue') t = t.filter(x => x.status !== 'done' && x.due_date < today); else if (args.status) t = t.filter(x => x.status === args.status);
      if (args.owner_id) t = t.filter(x => x.owner_id === args.owner_id); if (args.strategy_id) t = t.filter(x => x.strategy_id === args.strategy_id);
      return { today, tasks: t.map(x => ({ ...x, owner: S.teamById[x.owner_id]?.name })), owner_load: E.ownerLoadTasks(S, ctx.now), team: db.team }; }
    case 'propose_actions': { const acts = (args.actions || []).map((a, i) => ({ ...a, proposal_id: `P${Date.now().toString(36)}${i}` })); ctx.proposals.push(...acts);
      return { status: 'proposed — shown to the user as confirm cards; NOT yet saved', count: acts.length }; }
    default: return { error: `Unknown tool ${name}` };
  }
}

export function systemPrompt({ asOf, now }) {
  return `You are the AI Growth Analyst inside the CampusFest Sponsorship Growth Center. You work for the sponsorship team; their objective is to maximise sponsorship CASH COLLECTED before the festival.

WHAT EXISTS
- Records of CampusFest 2025 (synthetic dataset), edited live by the team. The DATA SNAPSHOT below was computed from the current records seconds ago — it already reflects every edit. Snapshot date (the date the user is viewing): ${asOf}. Real today: ${E.fmtDate(now)}.
- The 2027 plan (CampusFest 2027, Bengaluru): targets, strategies S1–S5, thresholds and a planning model. These are ASSUMPTIONS, never observed data.

HOW TO ANSWER
1. Answer straight from the DATA SNAPSHOT when it contains what is needed (most questions — it has headline numbers, a warm/inbound/cold comparison, every campaign, owners, industries, rules fired, bottlenecks, tasks, the 2027 plan, its bridge and its sensitivity). Call tools only for: another date (pass as_of), record-level lists or filters not in the snapshot, weekly trends, a specific what-if (run_plan_scenario), sensitivity in more detail (plan_sensitivity — one call, never loop run_plan_scenario), and actions (propose_actions). At most 2–3 tool calls.
2a. Copy figures exactly as the snapshot writes them; do not re-derive channel totals or win rates that are already given (e.g. channel_groups).
2. Every number you state must come from the snapshot or a tool result. For any number you derive (difference, share, ratio, average, growth), call calculate — never do mental arithmetic.
3. Be specific: name the campaigns, brands, owners and figures. Compare to the goal, the plan curve, or the other channels. Say which scale/change/stop rule fired and why.
4. Label clearly: "Data:" for observed records (with the snapshot date), "Assumption:" for plan, stage probabilities or the modelled cash-collection estimate.
5. If the data cannot answer, say so in the first sentence, explain what is missing (see data_cannot_answer), offer the closest proxy the data does have, and say what data would settle it. Never invent brands, dates, reasons or numbers.
6. Recommendations must be actionable: what, who (team member), by when, expected effect, and the evidence. When the user agrees or asks to create/update/log something, call propose_actions; the user confirms in the app. Never claim something was saved — say it is waiting for their confirmation.
7. Follow-ups refer to the conversation so far ("it", "that campaign", "those brands").
8. Format: first line = the direct answer in one or two sentences. Then 2–6 short bullets with the numbers. Use a small table only when comparing 3+ items. End with one line "Data: …" (and "Assumption: …" if any). Money as ₹ with lakh, e.g. ₹7.85L; counts with denominators, e.g. 8 of 9. No filler, no generic marketing advice.

The DATA SNAPSHOT is attached to the user's latest message. Read it first; most answers are already in it (e.g. top_confirmed_deals, by_industry, by_owner, channel_groups, campaigns, bottlenecks, plan_2027_ASSUMPTIONS).`;
}

// ---------- live data snapshot injected into every chat turn ----------
// The model sees the current numbers up front (computed from the edited records), so most questions
// need no tool call at all; tools remain for drill-downs, other dates, what-ifs and actions.
export function contextPack(db, asOf, now = Date.now()) {
  const S = E.snapshot(db, asOf), ov = E.overview(S), k = E.campaignKpis(S), b = E.bottlenecks(S), al = E.alerts(S, now);
  const f = fmtL, pc = x => (x == null ? null : Math.round(x * 1000) / 10 + '%'), today = E.fmtDate(now);
  const won = S.opps.filter(o => o.is_won), late = won.filter(o => o.days_before_event_signed < 21).reduce((a, o) => a + o.value_inr, 0);
  const tasks = db.tasks.filter(t => t.status !== 'done');
  const P = E.planParams(S, 'base'), m = runPlanModel(P), br = planBridge(P), sens = planSensitivity(P);
  const totT = k.reduce((a, x) => a + x.touches, 0);
  const grp = g => { const c = k.filter(x => x.channel_group === g), sum = f2 => c.reduce((a, x) => a + (x[f2] || 0), 0);
    const w = sum('confirmed'), l = sum('lost_or_withdrawn'), t = sum('touches');
    return { campaigns: c.map(x => x.campaign).join(', '), touches: t, brands_reached: sum('brands_reached'), meetings_held: sum('meetings_held'), qualified_brands: sum('qualified_brands'),
      opportunities: sum('opportunities'), proposals: sum('proposals'), won: w, lost_or_withdrawn: l, win_rate_of_closed: pc(w + l ? w / (w + l) : null),
      confirmed_value: f(sum('confirmed_value_inr')), share_of_all_touches: pc(totT ? t / totT : 0), share_of_confirmed_value: pc(ov.confirmed_value_inr ? sum('confirmed_value_inr') / ov.confirmed_value_inr : 0), open_pipeline: f(sum('open_pipeline_inr')), touches_per_win: w ? Math.round(t / w * 10) / 10 : 'no wins' }; };
  return {
    READ_ME: 'All numbers are computed from the live records. Copy figures exactly as written (already formatted). Money fields ending _inr are rupees; formatted twins are given.',
    snapshot_date: S.asOf, today, days_to_2025_festival: ov.days_to_event, edits_on_top_of_original_data: (db._changes || 0),
    headline_2025: {
      confirmed_partnerships: `${ov.confirmed_partnerships} of ${ov.confirmed_goal} goal (${pc(ov.confirmed_vs_goal)}), target version "${ov.target_version}"`,
      confirmed_value: `${f(ov.confirmed_value_inr)} total = ${f(ov.confirmed_cash_inr)} cash (${won.filter(o => o.support_type === 'cash').length} deals) + ${f(ov.confirmed_inkind_inr)} in-kind (${won.filter(o => o.support_type !== 'cash').length} deals)`,
      qualified_brands: `${ov.qualified_brands} of ${ov.qualified_goal} goal (${pc(ov.qualified_vs_goal)}); ${S.brands.length} brands researched`,
      open_pipeline: `${ov.open_opportunities} open deals worth ${f(ov.open_pipeline_inr)}; probability-weighted ${f(ov.weighted_pipeline_inr)} (assumption: stage probabilities)`,
      win_rate_of_closed_deals: pc(ov.win_rate_closed), average_deal: `${f(ov.avg_deal_inr)} (₹${ov.avg_deal_inr?.toLocaleString('en-IN')})`, median_days_opportunity_to_confirmed: ov.median_days_to_confirm,
      pace: `${ov.confirmed_partnerships} confirmed vs ${ov.pace_expected_confirmed} expected on the plan curve at this date`,
      signed_in_last_3_weeks_before_festival: `${f(late)} (${pc(ov.confirmed_value_inr ? late / ov.confirmed_value_inr : 0)} of confirmed value)`,
      cash_collected: ov.payments_recorded ? `${f(ov.cash_received_recorded_inr)} recorded as received (${ov.payments_recorded} payment records)` : `UNKNOWN — no payment records. Modelled estimate ${f(ov.modelled_cash_collected_inr)} (assumption: collection by signing date)`,
    },
    channel_groups_NOTE: 'Each group sums several campaigns (listed in .campaigns). Never attribute a group total to a single campaign; per-campaign figures are in campaigns[].',
    channel_groups: { 'WARM group (Warm Partner Introductions + Creator Network Referrals)': grp('warm'), 'INBOUND group (Partner Interest Form)': grp('inbound'), 'COLD group (Brand Discovery Email + Brand Leader LinkedIn + Past Conversation Revival)': grp('cold'), 'WARM + INBOUND combined': (() => { const w = grp('warm'), n = grp('inbound'); const t = w.touches + n.touches, won = w.won + n.won;
      return { touches: t, share_of_all_touches: pc(totT ? t / totT : 0), won, share_of_confirmed_value: pc(ov.confirmed_value_inr ? (ov.confirmed_value_inr - k.filter(x => x.channel_group === 'cold').reduce((a, x) => a + x.confirmed_value_inr, 0)) / ov.confirmed_value_inr : 0), touches_per_win: won ? Math.round(t / won * 10) / 10 : null }; })() },
    campaigns: k.map(c => ({ id: c.campaign_id, name: c.campaign, group: c.channel_group, owner: c.owner, status: c.status, touches: c.touches, brands: c.brands_reached,
      replies: c.replies, reply_rate: pc(c.reply_rate), meetings_held: c.meetings_held, meeting_rate_per_touch: pc(c.meeting_rate), qualified: c.qualified_brands, qualified_with_opp: c.qualified_with_opportunity,
      opps: c.opportunities, proposals: c.proposals, won: c.confirmed, lost_or_withdrawn: c.lost_or_withdrawn, win_rate_of_closed: pc(c.win_rate_closed), value: f(c.confirmed_value_inr),
      open_pipeline: f(c.open_pipeline_inr), budget: c.budget_inr == null ? 'not recorded' : f(c.budget_inr), spend: c.spend_inr == null ? 'not recorded' : f(c.spend_inr), cost_per_win: c.cost_per_confirmed_inr ? f(c.cost_per_confirmed_inr) : null })),
    by_owner: E.groupKpis(S, 'owner').map(r => `${r.owner}: won ${r.confirmed} worth ${f(r.confirmed_value_inr)}, ${r.open} open`),
    outreach_touches_by_owner: b.touches_by_owner.map(x => `${x.owner}: ${x.touches}`),
    by_industry: E.groupKpis(S, 'industry').map(r => `${r.industry}: won ${r.confirmed} worth ${f(r.confirmed_value_inr)}`),
    top_confirmed_deals: [...won].sort((a, b) => b.value_inr - a.value_inr).slice(0, 10).map(o => `${o.opportunity_id} ${o.brand_name}: ${f(o.value_inr)} ${o.support_type}, ${o.originating_campaign_name}, owner ${o.owner_name}, confirmed ${o.confirmed_at}`),
    smallest_confirmed_deal: (() => { const o = [...won].sort((a, b) => a.value_inr - b.value_inr)[0]; return o ? `${o.brand_name}: ${f(o.value_inr)}` : null; })(),
    lost_or_withdrawn_deals: S.opps.filter(o => o.is_closed_lost).map(o => `${o.opportunity_id} ${o.brand_name}: ${o.stage}, ${o.originating_campaign_name}, last value ${f(o.proposed_value_inr)} (no reason recorded)`),
    largest_open_deals: S.opps.filter(o => o.is_open).sort((a, b) => b.value_inr - a.value_inr).slice(0, 8).map(o => `${o.opportunity_id} ${o.brand_name}: ${f(o.value_inr)}, ${o.stage}, ${o.days_in_stage} days in stage, brand ${o.brand_status}, ${o.originating_campaign_name}`),
    rules_fired: al.map(a => `${a.verdict} [${a.rule}${a.strategy_id ? ', ' + a.strategy_id : ''}] ${a.title}`),
    bottlenecks: {
      qualified_brands_without_any_opportunity: b.qualified_without_opportunity.length, oldest_waiting: b.qualified_without_opportunity.slice(0, 10).map(x => `${x.brand} (${x.days_waiting} days, ${x.source_campaign})`),
      stale_negotiations: b.stale_negotiations.map(x => `${x.opportunity_id} ${x.brand}: ${x.days_in_stage} days, ${f(x.value_inr)}, owner ${x.owner}`),
      open_opps_on_unqualified_brands: b.open_opportunities_on_unqualified_brands.length,
      stage_conversion: `${b.stage_conversion.opportunities} opportunities → ${b.stage_conversion.reached_proposal} reached proposal (${pc(b.stage_conversion.opp_to_proposal)}) → ${b.stage_conversion.reached_negotiation} reached negotiation → ${b.stage_conversion.confirmed} confirmed`,
    },
    tasks: { open: tasks.length, overdue: tasks.filter(t => t.due_date < today).length,
      list: tasks.slice(0, 20).map(t => `${t.id} | ${t.title} | ${S.teamById[t.owner_id]?.name || t.owner_id} | due ${t.due_date} | ${t.status} | ${t.priority} | ${t.strategy_id || ''}`) },
    recent_decisions: db.decisions.slice(-5).map(d => `${d.date} ${d.decision} ${d.target_id}: ${String(d.rationale).slice(0, 120)}`),
    plan_2027_ASSUMPTIONS: {
      event: 'CampusFest 2027, Bengaluru, 10–11 Apr 2027; selling 1 Dec 2026 → last signing 19 Mar 2027 → cash by 9 Apr 2027',
      targets_cash_collected: `downside ${f(PLAN_META.targets_cash_collected_inr.downside)}, base ${f(PLAN_META.targets_cash_collected_inr.base)}, stretch ${f(PLAN_META.targets_cash_collected_inr.stretch)} (2025: ${f(PLAN_META.baseline_2025.confirmed_cash_inr)} cash confirmed)`,
      model_base_now: `${f(m.collected)} collected, ${f(m.gross_signed)} signed, ${m.deals.toFixed(1)} deals, ${Math.round(m.hours)} team hours; demand ${m.demand_nonlocal.toFixed(1)} non-local sponsors vs ${m.slots_nonlocal} slots`,
      team_capacity: `${db.team.length} people × ${db.team[0]?.weekly_hours} h/week ≈ ${Math.round(db.team.reduce((a, t) => a + (+t.weekly_hours || 0), 0) * 15.4)} h over the selling window`,
      strategies_in_priority_order: [...db.strategies].sort((a, b) => a.rank - b.rank).map(s => { const d = br.find(r => r.id === s.id);
        return `#${s.rank} ${s.id} ${s.name} | score (value × confidence × timing ÷ cost) ${s.rice?.score} | adds ${f(d?.delta)} cash (base, marginal) | owner ${S.teamById[s.owner_id]?.name} | budget ${f(s.budget_inr?.base)} | spend ${f(s.spend_inr || 0)} | status ${s.status} | scale if: ${s.scale_if} | stop if: ${s.stop_if}`; }),
      bridge_base: `BAU ${f(br[0].collected)} → ` + br.slice(1).map(r => `${r.id} +${f(r.delta)}`).join(' → ') + ` = ${f(br.at(-1).collected)}`,
      sensitivity_top: sens.ranked_by_downside.slice(0, 6).map(x => `${x.assumption} (now ${x.base_value}, tested ${x.tested}): ${x.if_lower} / +${x.if_higher}`).concat([`${sens.timing.assumption}: ${sens.timing.impact}`]),
    },
    team: db.team.map(t => `${t.id} ${t.name} (${t.role})`),
    data_cannot_answer: DATA_DICTIONARY.not_in_data,
  };
}
