// Gemini function-calling loop with a time budget so answers always arrive within Vercel's limit.
import { TOOL_DECLARATIONS, executeTool, systemPrompt, contextPack } from './tools.js';

const FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const BUDGET_MS = 35000;      // stop gathering after this, then force a final answer
const CALL_TIMEOUT_MS = 28000; // max wait for one Gemini call

async function callGemini(model, body, key, timeoutMs) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ctl.signal });
    const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
    return { ok: r.ok, status: r.status, json };
  } catch (e) { return { ok: false, status: 408, json: { error: { message: 'Gemini call timed out' } } }; }
  finally { clearTimeout(t); }
}

function shrink(result) { // keep tool outputs small so the model stays fast
  const s = JSON.stringify(result);
  if (s.length <= 12000) return result;
  return { truncated: true, note: 'Output shortened; ask a narrower question for full detail.', data: s.slice(0, 12000) };
}

export async function runAnalyst({ messages, asOf, db, now = Date.now(), llm }) {
  const start = Date.now(), key = process.env.GEMINI_API_KEY;
  const ctx = { db, asOf, now, proposals: [] }, trace = [];
  const contents = [];
  for (const m of messages.slice(-16)) { const role = m.role === 'assistant' ? 'model' : 'user', text = String(m.text || '').slice(0, 6000);
    if (contents.length && contents.at(-1).role === role) contents.at(-1).parts[0].text += '\n' + text; else contents.push({ role, parts: [{ text }] }); }
  if (contents[0]?.role === 'model') contents.shift();
  let pack; try { pack = contextPack(db, asOf, now); } catch (e) { pack = { error: 'snapshot failed: ' + e.message }; }
  const sys = systemPrompt({ asOf, now, pack });
  const base = { systemInstruction: { parts: [{ text: sys }] }, tools: [{ functionDeclarations: TOOL_DECLARATIONS }] };
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter((m, i, a) => m && a.indexOf(m) === i);
  let model = models[0], mi = 0; const noThinking = new Set();
  const call = llm || (async body => {
    if (!key) return { ok: false, status: 0, json: { error: { message: 'GEMINI_API_KEY is not set on the server.' } } };
    for (;;) {
      const left = Math.max(5000, 55000 - (Date.now() - start));
      const thinking = /^gemini-3/.test(model) && !noThinking.has(model) ? { generationConfig: { thinkingConfig: { thinkingLevel: 'low' } } } : {};
      let r = await callGemini(model, { ...body, ...thinking }, key, Math.min(CALL_TIMEOUT_MS, left));
      if (r.status === 400 && thinking.generationConfig && /think/i.test(JSON.stringify(r.json))) { noThinking.add(model); r = await callGemini(model, body, key, Math.min(CALL_TIMEOUT_MS, left)); }
      const retry = r.status === 404 || r.status === 408 || r.status === 429 || r.status === 500 || r.status === 503 || (r.status === 400 && /model|not found|unsupported/i.test(JSON.stringify(r.json)));
      if (r.ok || !retry || mi >= models.length - 1 || Date.now() - start > 45000) return r;
      model = models[++mi];
    }
  });
  for (let round = 0; round < 8; round++) {
    const finalRound = Date.now() - start > BUDGET_MS || round >= 6;
    const r = await call({ ...base, contents, toolConfig: { functionCallingConfig: { mode: finalRound ? 'NONE' : 'AUTO' } } });
    if (!r.ok && r.status === 408 && !trace.length && Date.now() - start < 40000) {
      const r1 = await call({ ...base, contents, toolConfig: { functionCallingConfig: { mode: 'NONE' } } });
      const t1 = r1.ok ? (r1.json.candidates?.[0]?.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('').trim() : '';
      if (t1) return { reply: t1, trace, proposals: ctx.proposals, model };
    }
    if (!r.ok && trace.length && !finalRound && Date.now() - start < 48000) {
      const r2 = await call({ ...base, contents, toolConfig: { functionCallingConfig: { mode: 'NONE' } } });
      const t2 = r2.ok ? (r2.json.candidates?.[0]?.content?.parts || []).filter(p => p.text && !p.thought).map(p => p.text).join('').trim() : '';
      if (t2) return { reply: t2, trace, proposals: ctx.proposals, model };
    }
    if (!r.ok) {
      const msg = r.json?.error?.message || `HTTP ${r.status}`;
      return { reply: r.status === 429 ? 'The AI quota is exhausted for the moment (Gemini rate limit). Please retry in a minute.' : (r.status === 408 ? 'The AI took too long on this one. Please ask again, or split it into a shorter question.' : `AI service error: ${msg}`), error: true, trace, proposals: ctx.proposals, model };
    }
    const cand = r.json.candidates?.[0], content = cand?.content;
    if (!content?.parts?.length) return { reply: `The model returned no answer${cand?.finishReason ? ' (' + cand.finishReason + ')' : ''}. Try a narrower question.`, error: true, trace, proposals: ctx.proposals, model };
    contents.push(content);
    const calls = content.parts.filter(p => p.functionCall);
    if (!calls.length || finalRound) {
      const reply = content.parts.filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
      return { reply: reply || 'I gathered the data but could not finish the answer in time — please ask a narrower question.', trace, proposals: ctx.proposals, model };
    }
    const responses = [];
    for (const p of calls) {
      const { name, args = {}, id } = p.functionCall; let result;
      try { result = shrink(executeTool(name, args, ctx)); } catch (e) { result = { error: String(e.message || e) }; }
      trace.push({ tool: name, args, ok: !result?.error });
      responses.push({ functionResponse: { name, ...(id ? { id } : {}), response: { result } } });
    }
    contents.push({ role: 'user', parts: responses });
  }
  return { reply: 'Please narrow the question.', error: true, trace, proposals: ctx.proposals, model };
}
