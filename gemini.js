// AI Growth Analyst — plan → execute → write → verify.
//
// Why this design: letting a small LLM drive a free-form tool loop is slow (many round trips) and fragile
// (wrong tools, wrong field names, loops, timeouts). Here the LLM is used for what it is good at — understanding
// the question and writing — while all numbers come from deterministic code over the live records:
//   1. PLAN    one Gemini call, JSON output: which data requests (from a fixed catalog) answer the question.
//   2. EXECUTE deterministic engine runs every request in milliseconds (same engine as the dashboard).
//   3. WRITE   one Gemini call, JSON output: answer + proposed actions + confidence + missing data.
//   4. VERIFY  every ₹ / % figure in the answer must exist in the evidence; else one repair pass, else flagged.
// Exactly 2 LLM calls (3 with a repair), predictable latency, and graceful fallbacks if Gemini fails.
import { executeTool, contextPack, DATA_DICTIONARY, fmtL } from './tools.js';
import { fmtDate } from './engine.js';

const FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const HARD_LIMIT_MS = 52000; // stay inside the serverless time limit

// ---------------------------------------------------------------- Gemini client
function makeClient(start) {
  const key = process.env.GEMINI_API_KEY;
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter((m, i, a) => m && a.indexOf(m) === i);
  const noThinking = new Set(); let mi = 0;
  async function once(model, body, timeoutMs) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ctl.signal });
      const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
      return { ok: r.ok, status: r.status, json };
    } catch { return { ok: false, status: 408, json: { error: { message: 'timed out' } } }; } finally { clearTimeout(t); }
  }
  // returns { ok, text, model, status, error }
  return async function generate({ system, user, schema, maxMs, temperature = 0.2 }) {
    if (!key) return { ok: false, status: 0, error: 'GEMINI_API_KEY is not set on the server.' };
    for (;;) {
      const model = models[mi], left = HARD_LIMIT_MS - (Date.now() - start);
      if (left < 4000) return { ok: false, status: 408, error: 'out of time' };
      const gen = { temperature, responseMimeType: 'application/json', responseSchema: schema };
      if (/^gemini-3/.test(model) && !noThinking.has(model)) gen.thinkingConfig = { thinkingLevel: 'low' };
      const body = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: gen };
      let r = await once(model, body, Math.min(maxMs, left));
      if (r.status === 400 && gen.thinkingConfig && /think/i.test(JSON.stringify(r.json))) { noThinking.add(model); delete gen.thinkingConfig; r = await once(model, body, Math.min(maxMs, left)); }
      if (r.ok) {
        const parts = r.json.candidates?.[0]?.content?.parts || [];
        const text = parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
        if (text) return { ok: true, text, model };
        r = { ok: false, status: 502, json: { error: { message: 'empty response (' + (r.json.candidates?.[0]?.finishReason || 'unknown') + ')' } } };
      }
      const retry = [404, 408, 429, 500, 502, 503].includes(r.status) || (r.status === 400 && /model|not found|unsupported/i.test(JSON.stringify(r.json)));
      if (!retry || mi >= models.length - 1) return { ok: false, status: r.status, model, error: r.json?.error?.message || `HTTP ${r.status}` };
      mi++;
    }
  };
}
const parseJson = t => { try { return JSON.parse(t); } catch { const m = /\{[\s\S]*\}/.exec(t || ''); try { return m ? JSON.parse(m[0]) : null; } catch { return null; } } };

// ---------------------------------------------------------------- 1. planner
export const CATALOG = {
  overview: 'Headline KPIs at a date. params {as_of}',
  campaigns: 'KPIs per campaign, or grouped. params {as_of, group_by: campaign|channel_group|owner|industry, campaign_id}',
  funnel: 'Funnel with stage conversion. params {as_of, campaign_id}',
  bottlenecks: 'Leaks and stalls (qualified without proposal, stale negotiations, unqualified pipeline, stage conversion). params {as_of}',
  alerts: 'Scale/change/stop rules fired at a date. params {as_of}',
  trend: 'Weekly series of touches, meetings, cumulative confirmed count/value vs pace. params {as_of}',
  compare_dates: 'What changed between two dates (KPIs, per campaign, new wins). params {from, to}',
  deal: 'One brand or opportunity in detail: stage history, interactions, payments. params {query: brand name or opportunity id}',
  records: 'Filter/group/aggregate one table. params {table: opportunities|brands|interactions|contacts|campaigns|qualification_history|opportunity_history|activations|targets|tasks|team|payments|decisions|strategies, as_of, filters:[{field, op: eq|neq|gt|gte|lt|lte|in|contains|is_null|not_null, value}], group_by, metric: count|sum|avg|median|min|max|count_distinct, metric_field, sort_by, sort_dir, limit, fields}. Opportunity fields: brand_name, stage (prospecting|contacted|proposal_sent|negotiating|partner_confirmed|lost|withdrawn), value_inr, support_type (cash|in_kind), owner_name, originating_campaign_name, channel_group (warm|inbound|cold), industry, brand_status, days_in_stage, confirmed_at, days_before_event_signed. Brand fields: brand_name, industry, status (qualified|engaged|dormant|unqualified|none), qualified_since. Interaction fields: event_type (outreach_sent|delivered|replied|meeting_booked|meeting_held|opt_out|introduction_received|web_inbound), outcome, campaign_name, occurred_at, owner_id.',
  plan: '2027 plan: targets, strategies, model output, bridge. params {scenario: base|stretch}',
  whatif: '2027 plan model what-if. params {scenario, overrides: {sign_warm, sla, ren:[conv,qual,prop,sign], nm:[...], top:[...], add_warm, add_creator, add_inb, loc:[entries,conv,qual,prop,sign], upgrade, slots:{title,co,cat,assoc,act,loc}, price:{title,co,cat,assoc,act,loc} in ₹ lakh, mix:[early,mid,late], cap}, strategies_off:["S4"]}',
  sensitivity: 'Which 2027 assumptions the cash target is most sensitive to (one call). params {scenario}',
  tasks: 'Tasks and owner load. params {status: open|overdue|todo|in_progress|blocked|done, owner_id, strategy_id}',
  calc: 'Exact arithmetic for derived numbers. params {expressions: ["(2000000/2240000)*100", ...]} — plain numbers, no thousands separators',
  dictionary: 'Metric definitions and what the data cannot answer. params {}',
};
const PLAN_SCHEMA = { type: 'OBJECT', properties: {
  intent: { type: 'STRING', description: 'one line: what the user wants' },
  as_of: { type: 'STRING', description: 'YYYY-MM-DD date the question is about (default: the selected date)' },
  requests: { type: 'ARRAY', items: { type: 'OBJECT', properties: { type: { type: 'STRING', enum: Object.keys(CATALOG) }, params_json: { type: 'STRING', description: 'JSON object of params' } }, required: ['type', 'params_json'] } },
  wants_action: { type: 'BOOLEAN', description: 'true if the user asks to create/update/log something or agrees to a proposed action' },
}, required: ['intent', 'requests', 'wants_action'] };

function plannerPrompt(asOf, today) {
  return `You plan data retrieval for a sponsorship analytics copilot. Output JSON only.
Data: CampusFest 2025 sponsorship records (15 Jan–20 Apr 2025, festival 12–13 Apr 2025), edited live by the team; plus the CampusFest 2027 plan (assumptions).
Selected date in the app: ${asOf}. Real today: ${today}. A date like "1 March" means 2025-03-01.
The user message contains a DATA SNAPSHOT already computed for the selected date. Only request data that the snapshot does NOT contain or that needs another date, record-level detail, a what-if, or arithmetic.
Request catalog (type: purpose, params):
${Object.entries(CATALOG).map(([k, v]) => `- ${k}: ${v}`).join('\n')}
Rules: 0–4 requests. Use calc for any ratio/share/difference/average the answer needs, with the actual numbers from the snapshot. Never invent field names. For follow-ups, resolve "it/that/those" from the conversation.
Examples:
"which was our biggest deal" → requests [] (snapshot.top_confirmed_deals)
"how were we doing on 1 March" → [{"type":"overview","params_json":"{\\"as_of\\":\\"2025-03-01\\"}"},{"type":"alerts","params_json":"{\\"as_of\\":\\"2025-03-01\\"}"}]
"what changed in the first two weeks of March" → [{"type":"compare_dates","params_json":"{\\"from\\":\\"2025-03-01\\",\\"to\\":\\"2025-03-15\\"}"}]
"average confirmed deal from the interest form" → [{"type":"records","params_json":"{\\"table\\":\\"opportunities\\",\\"filters\\":[{\\"field\\":\\"originating_campaign_name\\",\\"op\\":\\"eq\\",\\"value\\":\\"Partner Interest Form\\"},{\\"field\\":\\"stage\\",\\"op\\":\\"eq\\",\\"value\\":\\"partner_confirmed\\"}],\\"metric\\":\\"avg\\",\\"metric_field\\":\\"value_inr\\"}"}]
"what share of value came from warm" → [{"type":"calc","params_json":"{\\"expressions\\":[\\"1570000/2240000*100\\"]}"}]
"what if warm close rate is 55%" → [{"type":"whatif","params_json":"{\\"scenario\\":\\"base\\",\\"overrides\\":{\\"sign_warm\\":0.55}}"}]
"tell me about Cedar Pantry" → [{"type":"deal","params_json":"{\\"query\\":\\"Cedar Pantry\\"}"}]
"create a task to chase the stale negotiations" → requests [] and wants_action true`;
}

// ---------------------------------------------------------------- 2. executor
function runRequest(req, ctx) {
  let p = {}; try { p = typeof req.params_json === 'string' ? JSON.parse(req.params_json || '{}') : (req.params || {}); } catch { return { error: 'bad params_json' }; }
  const asOf = p.as_of || ctx.asOf;
  switch (req.type) {
    case 'overview': return executeTool('get_overview', { as_of: asOf }, ctx);
    case 'campaigns': return executeTool('get_campaign_performance', { as_of: asOf, group_by: p.group_by, campaign_id: p.campaign_id }, ctx);
    case 'funnel': return executeTool('get_funnel', { as_of: asOf, campaign_id: p.campaign_id }, ctx);
    case 'bottlenecks': return executeTool('get_bottlenecks', { as_of: asOf }, ctx);
    case 'alerts': return executeTool('get_alerts', { as_of: asOf }, ctx);
    case 'trend': return executeTool('get_trend', { as_of: asOf }, ctx);
    case 'compare_dates': return executeTool('compare_dates', { from: p.from, to: p.to || ctx.asOf }, ctx);
    case 'deal': return executeTool('deal_detail', { query: p.query, as_of: asOf }, ctx);
    case 'records': return executeTool('query_records', { ...p, as_of: asOf }, ctx);
    case 'plan': return executeTool('get_plan_2027', { scenario: p.scenario }, ctx);
    case 'whatif': return executeTool('run_plan_scenario', { scenario: p.scenario, overrides_json: JSON.stringify(p.overrides || {}), strategies_off: p.strategies_off || [] }, ctx);
    case 'sensitivity': return executeTool('plan_sensitivity', { scenario: p.scenario }, ctx);
    case 'tasks': return executeTool('list_tasks', p, ctx);
    case 'calc': return { results: (p.expressions || [p.expression]).filter(Boolean).slice(0, 8).map(e => executeTool('calculate', { expression: e }, ctx)) };
    case 'dictionary': return DATA_DICTIONARY;
    default: return { error: `unknown request type ${req.type}` };
  }
}
const cap = (o, n = 7000) => { const s = JSON.stringify(o); return s.length <= n ? o : { truncated: true, partial: s.slice(0, n) }; };

// ---------------------------------------------------------------- 3. writer
const ACTION_SCHEMA = { type: 'OBJECT', properties: {
  type: { type: 'STRING', enum: ['create_task', 'update_task', 'log_decision', 'update_opportunity'] },
  title: { type: 'STRING' }, task_id: { type: 'STRING' }, owner_id: { type: 'STRING', description: 'T01–T06' }, due_date: { type: 'STRING', description: 'YYYY-MM-DD' },
  priority: { type: 'STRING', enum: ['high', 'medium', 'low'] }, status: { type: 'STRING' }, est_hours: { type: 'NUMBER' },
  strategy_id: { type: 'STRING' }, campaign_id: { type: 'STRING' }, opportunity_id: { type: 'STRING' },
  decision: { type: 'STRING', enum: ['SCALE', 'CHANGE', 'STOP'] }, stage: { type: 'STRING' }, value_inr: { type: 'NUMBER' }, rationale: { type: 'STRING' },
}, required: ['type', 'rationale'] };
const WRITE_SCHEMA = { type: 'OBJECT', properties: {
  answer: { type: 'STRING', description: 'Markdown answer for the user' },
  actions: { type: 'ARRAY', items: ACTION_SCHEMA, description: 'Only when the user asked for an action or agreed to one; otherwise empty' },
  confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
  data_gap: { type: 'STRING', description: 'What the data cannot answer for this question, or empty' },
}, required: ['answer', 'actions', 'confidence'] };

function calendar(now) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], out = [];
  const base = new Date(now + 5.5 * 3600e3); // IST
  for (let i = 0; i <= 14; i++) { const d = new Date(base.getTime() + i * 864e5); out.push(`${d.toISOString().slice(0, 10)} ${days[d.getUTCDay()]}${i === 0 ? ' (today)' : i === 1 ? ' (tomorrow)' : ''}`); }
  const dow = base.getUTCDay(), nextFri = (5 - dow + 7) % 7 || 7;
  return out.join(', ') + `. "Next <weekday>" = the first such day after today (next Friday = ${new Date(base.getTime() + nextFri * 864e5).toISOString().slice(0, 10)}). "End of week" = the coming Sunday. No date given → 3 days from today.`;
}

function writerPrompt(asOf, today, now = Date.now()) {
  return `You are the AI Growth Analyst for the CampusFest sponsorship team. Goal of the team: maximise sponsorship CASH COLLECTED before the festival.
You receive the user's question, the conversation, a live DATA SNAPSHOT (selected date ${asOf}) and EVIDENCE (results of data requests run just now). Real today: ${today}.
Write the answer as JSON {answer, actions, confidence, data_gap}.
RULES FOR answer (markdown):
1. First line: the direct answer in 1–2 sentences, with the key number(s).
2. Then 2–6 short bullets with the supporting figures: names of campaigns, brands, owners; counts with denominators ("8 of 9"); comparisons to the goal, the plan curve or other channels.
3. Use ONLY figures that appear in the snapshot or evidence, copied exactly as written there (₹ amounts in lakh like ₹7.85L, percentages as given). If a figure you need is not there, say so — do not compute it yourself.
4. Separate observed data from assumptions: end with "Data: …" (records, with date) and, if used, "Assumption: …" (2027 plan, stage probabilities, modelled cash collection).
5. If the data cannot answer (see data_cannot_answer: payments/cash received in 2025, loss reasons, 2025 spend or cost per deal, tiers/packages, contract terms, demographics, causal uplift, 2027 actuals), say so in the first sentence, give the closest proxy that does exist, and put the gap in data_gap.
6. Recommendations: concrete — what, who (team member name), by when, expected effect, and the rule/evidence behind it. 2025 campaigns are finished; frame recommendations as lessons for the 2027 plan or as actions in the app.
7. Diagnose, do not just list: say what is driving the result (e.g. channel mix, proposal leaks, late signing, stalled negotiations).
8. Be concise: under 170 words unless the user asks for detail. No generic marketing advice.
9. Name groups as groups: the channel_groups totals belong to a group of campaigns (e.g. "the warm group — Warm Partner Introductions and Creator Network Referrals — won 17"), never to one campaign.
10. "Assumption:" line only if the answer actually used a plan assumption, stage probability or the modelled cash estimate; otherwise omit it.
11. If the user is asking for an action (create/update/log), the answer is 1–2 lines: what you prepared and that it awaits confirmation below. No re-analysis.
RULES FOR actions: only when the user asks to create/update/log something, or clearly agrees to a recommendation. Always fill due_date (YYYY-MM-DD) using this calendar: ${calendar(now)} Use the owner the user names (Kabir = T02, Riya = T01, Meera = T03, Arjun = T04, Nisha = T05, Shubhayu = T06). Use team ids T01 Riya Kapoor, T02 Kabir Shah, T03 Meera Iyer, T04 Arjun Verma, T05 Nisha Rao, T06 Shubhayu Paul; campaign ids SC01–SC06; strategy ids S1–S5. Due dates on or after ${today}. Tell the user in the answer that the action is waiting for their confirmation below — never say it was saved.
confidence: high if every number is in the evidence; medium if partly modelled; low if the data is thin.
data_gap: empty string unless the question asks for something the data does not contain.`;
}

// ---------------------------------------------------------------- 4. verifier
export function verifyFigures(answer, evidence) {
  const text = JSON.stringify(evidence), bad = [];
  // rupee values: raw numbers ≥ 1000 in the evidence, plus every "₹x.xxL" string
  const rupees = [...text.matchAll(/(?<![\d.])-?\d{4,}(?:\.\d+)?/g)].map(m => Math.abs(parseFloat(m[0])));
  for (const m of text.matchAll(/₹(\d+(?:\.\d+)?)L/g)) rupees.push(parseFloat(m[1]) * 1e5);
  for (const m of text.matchAll(/\d{1,3}(?:,\d{2,3})+/g)) rupees.push(parseFloat(m[0].replace(/,/g, '')));
  // percentages: "x%" strings and ratios 0–1.5 (e.g. 0.857 → 85.7%)
  const pcts = [...text.matchAll(/(\d+(?:\.\d+)?)%/g)].map(m => parseFloat(m[1]));
  for (const m of text.matchAll(/(?<![\d.])(0\.\d+|1(?:\.\d+)?)(?![\d])/g)) pcts.push(parseFloat(m[1]) * 100);
  for (const r of evidence.results || []) if (r.type === 'calc') for (const x of r.result?.results || []) if (typeof x.result === 'number') { pcts.push(x.result); rupees.push(Math.abs(x.result)); }
  for (const m of answer.matchAll(/[−-]?₹\s?([\d,]+(?:\.\d+)?)\s?(L|lakh|k|K|Cr)?/g)) {
    const raw = parseFloat(m[1].replace(/,/g, '')), u = m[2];
    const v = u === 'L' || u === 'lakh' ? raw * 1e5 : u === 'k' || u === 'K' ? raw * 1e3 : u === 'Cr' ? raw * 1e7 : raw;
    if (v === 0) continue;
    const tol = u === 'L' || u === 'lakh' ? 600 : u ? Math.max(500, v * 0.01) : 1;
    if (!rupees.some(n => Math.abs(n - v) <= tol)) bad.push(m[0].trim());
  }
  for (const m of answer.matchAll(/(\d+(?:\.\d+)?)\s?%/g)) { const v = parseFloat(m[1]); if (!pcts.some(n => Math.abs(n - v) <= 0.6)) bad.push(m[0]); }
  return [...new Set(bad)];
}

// ---------------------------------------------------------------- fallback (no LLM): show the computed evidence
function evidenceDigest(pack, results) {
  const h = pack.headline_2025, lines = [`**Here is what the data shows** (AI writer unavailable, so this is the raw computed result):`,
    `- Confirmed: ${h.confirmed_partnerships}; value ${h.confirmed_value}`, `- Qualified: ${h.qualified_brands}`, `- Pipeline: ${h.open_pipeline}`, `- Cash collected: ${h.cash_collected}`];
  for (const r of results) lines.push(`- ${r.type}: \`${JSON.stringify(r.result).slice(0, 400)}\``);
  lines.push(`Data: records as of ${pack.snapshot_date}.`);
  return lines.join('\n');
}

// ---------------------------------------------------------------- pipeline
export async function runAnalyst({ messages, asOf, db, now = Date.now(), llm }) {
  const start = Date.now(), today = fmtDate(now), ctx = { db, asOf, now, proposals: [] };
  if (!llm && process.env.GC_MOCK_LLM === '1') llm = async ({ schema }) => schema.properties.requests
    ? { ok: true, model: 'local-mock', text: JSON.stringify({ intent: 'test', requests: [{ type: 'overview', params_json: '{}' }], wants_action: true }) }
    : { ok: true, model: 'local-mock', text: JSON.stringify({ answer: '**(local test)** 24 of 28 confirmed, ₹22.40L.\n- Cash ₹20.00L, in-kind ₹2.40L\n- Wrong on purpose: ₹24.40L\nData: records as of 2025-04-11.', actions: [{ type: 'create_task', title: 'Pause Brand Discovery Email', owner_id: 'T02', priority: 'high', rationale: '223 touches, 3% meetings, 0 wins' }], confidence: 'high', data_gap: '' }) };
  const generate = llm || makeClient(start);
  const pack = contextPack(db, asOf, now);
  const turns = messages.slice(-10), question = String(turns.at(-1)?.text || '').slice(0, 2000);
  const convo = turns.slice(0, -1).map(m => `${m.role === 'assistant' ? 'Analyst' : 'User'}: ${String(m.text).slice(0, 900)}`).join('\n') || '(none)';
  const snap = JSON.stringify(pack), trace = [];

  // 1. plan
  let plan = { intent: '', requests: [], wants_action: false }, model;
  const p = await generate({ system: plannerPrompt(asOf, today), user: `CONVERSATION SO FAR:\n${convo}\n\nDATA SNAPSHOT:\n${snap}\n\nQUESTION: ${question}`, schema: PLAN_SCHEMA, maxMs: 18000, temperature: 0 });
  if (p.ok) { plan = parseJson(p.text) || plan; model = p.model; } else if (p.status === 0) return { reply: p.error, error: true, trace, proposals: [] };
  const effAsOf = /^\d{4}-\d{2}-\d{2}$/.test(plan.as_of || '') ? plan.as_of : asOf;

  // 2. execute (deterministic, instant)
  const results = (plan.requests || []).slice(0, 5).map(r => { let result; try { result = runRequest(r, { ...ctx, asOf: effAsOf }); } catch (e) { result = { error: String(e.message || e) }; }
    let params = {}; try { params = JSON.parse(r.params_json || '{}'); } catch {}
    trace.push({ tool: r.type, args: params, ok: !result?.error }); return { type: r.type, params, result: cap(result) }; });
  const evidence = { snapshot: pack, results };

  // 3. write
  const wUser = `CONVERSATION SO FAR:\n${convo}\n\nDATA SNAPSHOT (selected date ${asOf}):\n${snap}\n\nEVIDENCE (data requests run for this question${effAsOf !== asOf ? `, date ${effAsOf}` : ''}):\n${JSON.stringify(results)}\n\nQUESTION: ${question}${plan.wants_action ? '\n(The user wants an action: include it in actions.)' : ''}`;
  let w = await generate({ system: writerPrompt(asOf, today, now), user: wUser, schema: WRITE_SCHEMA, maxMs: 26000 });
  if (!w.ok) {
    if (w.status === 429) return { reply: 'The AI quota is used up for this minute (Gemini free tier). Please retry in about a minute.', error: true, trace, proposals: [], model: w.model };
    return { reply: evidenceDigest(pack, results), error: false, degraded: true, trace, proposals: [], model: w.model || model };
  }
  let out = parseJson(w.text) || { answer: w.text, actions: [], confidence: 'medium' };
  model = w.model;

  // 4. verify figures; one repair pass if something is not grounded
  let unverified = verifyFigures(String(out.answer || ''), evidence);
  if (unverified.length && Date.now() - start < 30000) {
    const fix = await generate({ system: writerPrompt(asOf, today, now), user: wUser + `\n\nYOUR PREVIOUS ANSWER:\n${JSON.stringify(out)}\n\nThese figures in it are NOT in the snapshot or evidence: ${unverified.join(', ')}. Rewrite the answer using only figures that appear in the snapshot/evidence (copy them exactly). If a needed figure is missing, say it is not available instead of estimating.`, schema: WRITE_SCHEMA, maxMs: 18000 });
    if (fix.ok) { const o2 = parseJson(fix.text); if (o2?.answer) { const u2 = verifyFigures(o2.answer, evidence); if (u2.length <= unverified.length) { out = o2; unverified = u2; } } }
  }
  let reply = String(out.answer || '').trim();
  if (unverified.length) { reply += `\n\n⚠ Check: ${unverified.join(', ')} could not be matched to the data — treat as approximate.`; if (out.confidence === 'high') out.confidence = 'medium'; }
  const proposals = (out.actions || []).filter(a => a && a.type).slice(0, 5).map((a, i) => ({ ...a, proposal_id: `P${Date.now().toString(36)}${i}` }));
  const gap = String(out.data_gap || '').trim(), realGap = gap.length > 8 && !/^(none|n\/?a|no (data )?gap|not applicable|nothing)/i.test(gap) ? gap : '';
  return { reply, trace, proposals, model, confidence: out.confidence, data_gap: realGap, checks: { unverified, ms: Date.now() - start, plan: plan.intent } };
}
