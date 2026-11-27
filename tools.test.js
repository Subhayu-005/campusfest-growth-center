import seed from '../lib/seed.js';
import { buildDb } from '../lib/engine.js';
import { executeTool, calculate } from '../lib/tools.js';
import { runAnalyst } from '../lib/gemini.js';
const db = buildDb(seed, []); const ctx = { db, asOf: '2025-04-11', now: Date.parse('2026-11-25T10:00:00+05:30'), proposals: [] };
const show = (n, a) => console.log('##', n, JSON.stringify(a), '\n', JSON.stringify(executeTool(n, a, ctx)).slice(0, 700));
console.log(calculate('round((2240000-2000000)/2240000*100,1)'), calculate('2^3+max(2,5)*-1'));
show('query_records', { table: 'opportunities', filters: [{ field: 'stage', op: 'eq', value: 'negotiating' }], sort_by: 'value_inr', sort_dir: 'desc', limit: 3 });
show('query_records', { table: 'opportunities', filters: [{ field: 'stage', op: 'eq', value: 'partner_confirmed' }], group_by: 'industry', metric: 'sum', metric_field: 'value_inr' });
show('query_records', { table: 'opportunities', filters: [{ field: 'is_won', op: 'eq', value: 'true' }], metric: 'avg', metric_field: 'value_inr' });
show('query_records', { table: 'brands', filters: [{ field: 'statuz', op: 'eq', value: 'x' }] });
show('get_plan_2027', {}); show('run_plan_scenario', { scenario: 'base', overrides_json: '{"sign_warm":0.55}', strategies_off: ['S5'] });
show('list_tasks', { status: 'open' }); show('get_campaign_performance', { group_by: 'industry' });
// Mock LLM to verify the function-calling loop plumbing end to end
let n = 0; const mock = async body => { n++; if (n === 1) return { ok: true, json: { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'get_overview', args: {} }, thoughtSignature: 'abc' }, { functionCall: { name: 'calculate', args: { expression: '24/28' } } }] } }] } };
  const last = body.contents.at(-1); if (n === 2) return { ok: true, json: { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'propose_actions', args: { actions: [{ type: 'create_task', title: 'x', rationale: 'y' }] } } }] } }] } };
  return { ok: true, json: { candidates: [{ content: { role: 'model', parts: [{ text: 'Got ' + JSON.stringify(last.parts[0].functionResponse.response).slice(0, 80) }] } }] } }; };
console.log(await runAnalyst({ messages: [{ role: 'user', text: 'hi' }], asOf: '2025-04-11', db, llm: mock }));
