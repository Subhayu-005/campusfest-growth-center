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
  { name: 'query_records', description: 'Flexible query over one table for questions the other tools do not cover. Filter, group, aggregate, sort. Tables: opportunities (current stage/value as of date, with derived fields), brands (current qualification), interactions, contacts, campaigns, qualification_history, opportunity_history, activations, targets, tasks, team, payments, decisions, strategies.', parameters: { type: 'OBJECT', properties: {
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
  { name: 'get_plan_2027', description: 'The CampusFest 2027 plan (assumptions, not data): targets (base/stretch/downside cash collected), strategies S1–S5 with budgets, owners, KPIs, scale/change/stop thresholds, RICE scores, team capacity, model output and contribution bridge.', parameters: { type: 'OBJECT', properties: { scenario: T('STRING', 'base or stretch', { enum: ['base', 'stretch'] }) } } },
  { name: 'run_plan_scenario', description: 'What-if on the 2027 plan model: change assumptions (e.g. sign_warm close rate, cap/slots, prices in ₹ lakh, timing mix) and/or switch strategies off; returns cash collected, signed, deals, hours and the delta vs the unchanged scenario.', parameters: { type: 'OBJECT', properties: {
    scenario: T('STRING', 'base or stretch', { enum: ['base', 'stretch'] }),
    overrides_json: T('STRING', 'JSON object of parameter overrides, e.g. {"sign_warm":0.55,"slots":{"assoc":8},"price":{"title":2.5},"mix":[0.28,0.46,0.26],"add_warm":0}. Keys: sign_warm, sla, ren[conv,qual,prop,sign], nm[...], top[...], add_warm, add_creator, add_inb, loc[entries,conv,qual,prop,sign], upgrade, slots{title,co,cat,assoc,act,loc}, price{title,co,cat,assoc,act,loc}, roadshow[n,price], mix[early,mid,late], cap'),
    strategies_off: T('ARRAY', 'Strategies to switch off, e.g. ["S4"]', { items: { type: 'STRING' } }),
  } } },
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
export function queryRecords(S, a) {
  const all = viewRows(S, a.table); if (!all) return { error: `Unknown table ${a.table}` };
  const sample = all[0] || {};
  for (const f of a.filters || []) if (all.length && !(f.field in sample) && !all.some(r => f.field in r)) return { error: `Field "${f.field}" does not exist in ${a.table}. Available: ${Object.keys(sample).filter(k => !k.startsWith('_')).join(', ')}` };
  const rows = all.filter(r => (a.filters || []).every(f => test(r, f)));
  const limit = Math.min(a.limit || 25, 100), metric = a.metric || 'count';
  if (a.group_by) {
    const g = {}; for (const r of rows) (g[r[a.group_by] ?? '(blank)'] ||= []).push(r);
    let out = Object.entries(g).map(([k, rs]) => ({ [a.group_by]: k, metric: agg(rs, metric, a.metric_field), rows: rs.length }));
    out.sort((x, y) => (a.sort_dir === 'asc' ? 1 : -1) * ((x.metric ?? 0) - (y.metric ?? 0)));
    return { table: a.table, as_of: S.asOf, matched_rows: rows.length, metric: `${metric}${a.metric_field ? '(' + a.metric_field + ')' : ''}`, groups: out.slice(0, limit) };
  }
  let rs = rows;
  if (a.sort_by) rs = [...rs].sort((x, y) => { const p = x[a.sort_by], q = y[a.sort_by]; const c = typeof p === 'number' && typeof q === 'number' ? p - q : String(p ?? '').localeCompare(String(q ?? '')); return a.sort_dir === 'asc' ? c : -c; });
  const fields = a.fields?.length ? a.fields : (KEY_FIELDS[a.table] || Object.keys(sample).filter(k => !k.startsWith('_')).slice(0, 10));
  return { table: a.table, as_of: S.asOf, matched_rows: rows.length, ...(a.metric_field || metric !== 'count' ? { metric: `${metric}(${a.metric_field || ''})`, value: agg(rows, metric, a.metric_field) } : {}),
    rows: rs.slice(0, limit).map(r => Object.fromEntries(fields.map(f => [f, r[f]]))), truncated: rows.length > limit };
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
    case 'calculate': try { return { expression: args.expression, result: calculate(args.expression) }; } catch (e) { return { error: e.message }; }
    case 'get_data_dictionary': return DATA_DICTIONARY;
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
  return `You are the AI Growth Analyst inside the CampusFest Sponsorship Growth Center. Objective of the team: maximise sponsorship CASH COLLECTED before the festival.
Today is ${E.fmtDate(now)}. The dashboard date selected by the user is ${asOf} — use it unless the user names another date.

DATA YOU WORK ON
- The app holds the CampusFest 2025 sponsor records (synthetic) as edited by the team; edits are live, so ALWAYS fetch with tools — never rely on memory or earlier answers for numbers.
- 2027 targets, strategies S1–S5, thresholds and the plan model are PLAN ASSUMPTIONS from the strategy, not observed data.

HOW TO ANSWER
1. Call tools before stating any number. Prefer the specific tools (overview, funnel, campaign performance, bottlenecks, alerts, trend); use query_records for anything else (it can filter, group and aggregate any table).
2. Use calculate for every derived number (differences, ratios, percentages, averages you compute yourself). Do not do mental math.
3. Separate EVIDENCE (from records, with the date) from ASSUMPTIONS (plan, stage probabilities, collection rates). Label modelled cash as modelled.
4. If the data cannot answer (e.g. payments/bank receipts for 2025, loss reasons, 2025 spend or cost per deal, tiers/packages, contract terms, demographics, causal uplift), say so plainly, say what proxy exists if any, and what data would be needed. Check get_data_dictionary when unsure. Never invent records, brands, dates or reasons.
5. Diagnose like a growth manager: compare against goals, the plan curve and the scale/change/stop thresholds; name the bottleneck and the rule that fired.
6. Recommend concrete actions with owner and date. When an action should become work, call propose_actions — the user confirms in the app; never claim something was saved.
7. Follow-ups refer to the previous turns; resolve "it", "that campaign", "those brands" from context.
8. Money in Indian format: ₹ with lakh (L) for large amounts, e.g. ₹7.85L; show raw counts with their denominator (e.g. 8 of 9).
9. Be concise: lead with the answer in 1–2 sentences, then short bullets with the numbers, then "Evidence:" (tools/date) and, if relevant, "Caveat:". No marketing fluff, no generic advice that is not tied to the data.
Team ids: T01 Riya Kapoor, T02 Kabir Shah, T03 Meera Iyer, T04 Arjun Verma, T05 Nisha Rao, T06 Shaurya Raghaw (growth lead). Campaign ids: SC01 Brand Discovery Email (cold), SC02 Warm Partner Introductions (warm), SC03 Brand Leader LinkedIn (cold), SC04 Partner Interest Form (inbound), SC05 Creator Network Referrals (warm), SC06 Past Conversation Revival (cold); new campaigns may exist.`;
}
