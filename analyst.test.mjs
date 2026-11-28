import seed from '../lib/seed.js'; import { buildDb } from '../lib/engine.js'; import { runAnalyst, verifyFigures } from '../lib/gemini.js'; import { contextPack } from '../lib/tools.js';
const db = buildDb(seed, []), asOf = '2025-04-11';
const ev = { snapshot: contextPack(db, asOf), results: [] };
console.log('verify wrong in-kind:', verifyFigures('₹22.40L total, ₹20.00L cash and ₹24.40L in-kind; 85.7% of goal; 94.4% warm; 37%', ev));
console.log('verify correct:', verifyFigures('Beardo ₹2.00L; ₹93,333 average; cash ₹20.00L; 26% late; ₹5.80L', ev));
const mk = (plan, writes) => { let i = 0; return async ({ schema }) => { if (schema.properties.requests) return { ok: true, text: JSON.stringify(plan), model: 'mock' }; const w = writes[i++]; return w === 'FAIL' ? { ok: false, status: 503, error: 'x' } : { ok: true, text: JSON.stringify(w), model: 'mock' }; }; };
// 1 what-if + calc
let r = await runAnalyst({ messages: [{ role: 'user', text: 'If warm close is 55% what happens?' }], asOf, db, llm: mk({ intent: 'whatif', requests: [{ type: 'whatif', params_json: '{"scenario":"base","overrides":{"sign_warm":0.55}}' }, { type: 'calc', params_json: '{"expressions":["2630126/2720000*100"]}' }], wants_action: false },
  [{ answer: 'Base collected falls to ₹26.30L (−₹0.87L), 96.7% of the ₹27.20L target.\nAssumption: plan model.', actions: [], confidence: 'medium' }]) });
console.log('1:', r.reply, r.trace, r.checks);
// 2 wrong number -> repair
r = await runAnalyst({ messages: [{ role: 'user', text: 'status?' }], asOf, db, llm: mk({ intent: 's', requests: [], wants_action: false }, [{ answer: '₹22.40L with ₹24.40L in-kind', actions: [], confidence: 'high' }, { answer: '₹22.40L with ₹2.40L in-kind', actions: [], confidence: 'high' }]) });
console.log('2:', r.reply, r.checks.unverified);
// 3 writer failure -> digest
r = await runAnalyst({ messages: [{ role: 'user', text: 'compare 1 Mar vs 15 Mar' }], asOf, db, llm: mk({ intent: 'c', requests: [{ type: 'compare_dates', params_json: '{"from":"2025-03-01","to":"2025-03-15"}' }], wants_action: false }, ['FAIL']) });
console.log('3:', r.degraded, r.reply.slice(0, 200));
// 4 action
r = await runAnalyst({ messages: [{ role: 'user', text: 'which campaign to stop' }, { role: 'assistant', text: 'Stop Brand Discovery Email' }, { role: 'user', text: 'ok create a task for it' }], asOf, db, llm: mk({ intent: 'task', requests: [], wants_action: true },
  [{ answer: 'Task proposed below — confirm to save.', actions: [{ type: 'create_task', title: 'Pause Brand Discovery Email', owner_id: 'T02', due_date: '2026-12-01', priority: 'high', campaign_id: 'SC01', rationale: '223 touches, 7 meetings (3%), 0 wins' }], confidence: 'high' }]) });
console.log('4:', r.proposals);
// 5 records with aliases + deal + bad type
r = await runAnalyst({ messages: [{ role: 'user', text: 'x' }], asOf, db, llm: mk({ intent: 'x', requests: [{ type: 'records', params_json: '{"table":"opportunities","filters":[{"field":"status","op":"eq","value":"won"},{"field":"campaign","op":"eq","value":"Partner Interest Form"}],"metric":"avg","metric_field":"value"}' }, { type: 'deal', params_json: '{"query":"Cedar Pantry"}' }, { type: 'nonsense', params_json: '{}' }], wants_action: false }, [{ answer: 'ok', actions: [], confidence: 'high' }]) });
console.log('5:', r.trace);
