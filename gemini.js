// Gemini function-calling loop (REST generateContent). The model decides which tools to call;
// tools run on the live records; the loop ends when the model answers in text.
import { TOOL_DECLARATIONS, executeTool, systemPrompt } from './tools.js';

const FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];

async function callGemini(model, body, key) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) });
  const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return { ok: r.ok, status: r.status, json };
}

export async function runAnalyst({ messages, asOf, db, now = Date.now(), llm }) {
  const key = process.env.GEMINI_API_KEY;
  const ctx = { db, asOf, now, proposals: [] }, trace = [];
  const contents = [];
  for (const m of messages.slice(-16)) { const role = m.role === 'assistant' ? 'model' : 'user', text = String(m.text || '').slice(0, 6000);
    if (contents.length && contents.at(-1).role === role) contents.at(-1).parts[0].text += '\n' + text; else contents.push({ role, parts: [{ text }] }); }
  if (contents[0]?.role === 'model') contents.shift();
  const base = { systemInstruction: { parts: [{ text: systemPrompt({ asOf, now }) }] }, tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } } };
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter((m, i, a) => m && a.indexOf(m) === i);
  let model = models[0], mi = 0;
  if (!llm && process.env.GC_MOCK_LLM === '1') { llm = mockLlm; }
  const call = llm || (async body => {
    if (!key) return { ok: false, status: 0, json: { error: { message: 'GEMINI_API_KEY is not set on the server.' } } };
    for (;;) {
      const r = await callGemini(model, body, key);
      const retry = r.status === 404 || r.status === 429 || r.status === 503 || (r.status === 400 && /model|not found|unsupported/i.test(JSON.stringify(r.json)));
      if (r.ok || !retry || mi >= models.length - 1) return r;
      model = models[++mi];
    }
  });
  for (let round = 0; round < 10; round++) {
    const r = await call({ ...base, contents });
    if (!r.ok) {
      const msg = r.json?.error?.message || `HTTP ${r.status}`;
      return { reply: r.status === 429 ? 'The AI quota is exhausted for the moment (Gemini rate limit). Please retry in a minute.' : `AI service error: ${msg}`, error: true, trace, proposals: ctx.proposals, model };
    }
    const cand = r.json.candidates?.[0], content = cand?.content;
    if (!content?.parts?.length) return { reply: cand?.finishReason ? `The model returned no answer (${cand.finishReason}). Try rephrasing.` : 'The model returned no answer.', error: true, trace, proposals: ctx.proposals, model };
    contents.push(content); // echo verbatim (keeps thought signatures intact)
    const calls = content.parts.filter(p => p.functionCall);
    if (!calls.length) {
      const reply = content.parts.filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
      return { reply: reply || '(no text)', trace, proposals: ctx.proposals, model: llm ? 'local-mock' : model };
    }
    const responses = [];
    for (const p of calls) {
      const { name, args = {}, id } = p.functionCall; let result;
      try { result = executeTool(name, args, ctx); } catch (e) { result = { error: String(e.message || e) }; }
      trace.push({ tool: name, args, ok: !result?.error, preview: JSON.stringify(result).slice(0, 400) });
      responses.push({ functionResponse: { name, ...(id ? { id } : {}), response: { result } } });
    }
    contents.push({ role: 'user', parts: responses });
  }
  return { reply: 'I stopped after 10 tool rounds without a final answer. Please narrow the question.', error: true, trace, proposals: ctx.proposals, model };
}

// Local test double used ONLY when GC_MOCK_LLM=1 (never in production): calls real tools, then summarises.
async function mockLlm(body) {
  const c = body.contents, last = c.at(-1);
  if (last.role === 'user' && last.parts[0].text) return { ok: true, json: { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'get_overview', args: {} } }, { functionCall: { name: 'get_alerts', args: {} } }] } }] } };
  const res = Object.fromEntries(last.parts.map(p => [p.functionResponse.name, p.functionResponse.response.result]));
  if (res.get_overview) { const o = res.get_overview, a = res.get_alerts.alerts;
    return { ok: true, json: { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'propose_actions', args: { actions: [{ type: 'create_task', title: a[0]?.suggested_task?.title || 'Review pipeline', owner_id: a[0]?.suggested_task?.owner_id || 'T06', priority: 'high', strategy_id: 'S3', rationale: a[0]?.title || '' }] } } }],
      _o: o } }], _o: o, _a: a } }; }
  const o = c.find(x => x.parts?.[0]?.functionResponse?.name === 'get_overview')?.parts[0].functionResponse.response.result, a = c.find(x => x.parts?.[1]?.functionResponse?.name === 'get_alerts')?.parts[1].functionResponse.response.result.alerts || [];
  return { ok: true, json: { candidates: [{ content: { role: 'model', parts: [{ text: `**(Mock analyst — local test mode)** As of ${o.as_of}: **${o.confirmed_partnerships} of ${o.confirmed_goal}** partnerships confirmed, worth **₹${(o.confirmed_value_inr/1e5).toFixed(2)}L** (cash ₹${(o.confirmed_cash_inr/1e5).toFixed(2)}L).\n\n- Top alert: ${a[0]?.title}\n- ${a.length} rules fired\n\n| Metric | Value |\n|---|---|\n| Qualified brands | ${o.qualified_brands} |\n| Open pipeline | ₹${(o.open_pipeline_inr/1e5).toFixed(2)}L |\n\nEvidence: get_overview, get_alerts. Caveat: cash collected is modelled.` }] } }] } };
}
