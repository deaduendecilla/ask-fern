import { ask, MAX_CHARS } from './core.js';
import { SOURCES, TEST_ONLY, current } from './sources.js';
import { check } from '../eval/check.js';
import cases from '../eval/cases.json' with { type: 'json' };
import { PROMPTS, LIVE_PROMPT } from './prompts.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const aiOn = (env) => env.AI_ENABLED !== 'false' && Boolean(env.AI);
const EVAL_DATE = '2026-12-16'; // frozen reference date from Unit 24
const VERSIONS = ['v2', LIVE_PROMPT];

/** Only the stored cases can be run: a visitor cannot send their own text through here. */
async function evalRoute(request, env, limiter) {
  if (env.EVAL_ENABLED !== 'true' || !aiOn(env)) return json({ error: 'eval_off' }, 404);
  if (request.method === 'GET') return json({ versions: VERSIONS, model: env.MODEL, cases: cases.map(({ id, type }) => ({ id, type })) });
  if (request.method !== 'POST' || !(request.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'method' }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const c = cases.find((x) => x.id === body?.id);
  if (!c || !VERSIONS.includes(body.version)) return json({ error: 'unknown_case' }, 400);
  const gate = await limiter.take('eval');
  if (!gate.ok) return json({ error: gate.reason }, 429);
  const all = [...SOURCES, ...TEST_ONLY];
  const started = Date.now();
  try {
    const out = await ask({
      question: c.input, country: c.country, today: EVAL_DATE,
      passages: current(c.fixture.map((id) => all.find((s) => s.id === id)), EVAL_DATE),
      system: PROMPTS[body.version], ai: env.AI, model: env.MODEL, timeoutMs: 60000,
    });
    return json({ input: c.input, expected: c.expected, raw: out.raw, result: out.result, fails: check(c.check, out.result), ms: Date.now() - started });
  } catch (err) {
    const detail = `${err.name}: ${String(err.message).slice(0, 160)}`;
    console.error('eval_failed', detail);
    return json({ error: 'unavailable', detail }, 502);
  }
}

export async function handle(request, env, limiter, { evalLimiter = limiter, timeoutMs, now = Date.now() } = {}) {
  const url = new URL(request.url);
  const today = new Date(now).toISOString().slice(0, 10);

  if (url.pathname === '/api/meta' && request.method === 'GET') {
    return json({ aiOn: aiOn(env), maxChars: MAX_CHARS, sources: current(SOURCES, today) });
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'origin' }, 403);
  if (url.pathname === '/api/eval') return evalRoute(request, env, evalLimiter);
  if (url.pathname !== '/api/ask') return json({ error: 'not_found' }, 404);
  if (request.method !== 'POST') return json({ error: 'method' }, 405);

  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return json({ error: 'type' }, 415);

  const text = await request.text();
  if (text.length > 2000) return json({ error: 'too_long' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }

  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  const country = ['UK', 'Spain', 'unknown'].includes(body?.country) ? body.country : 'unknown';
  if (!question) return json({ error: 'empty' }, 400);
  if (question.length > MAX_CHARS) return json({ error: 'too_long' }, 413);
  if (!aiOn(env)) return json({ error: 'ai_off' }, 503);

  const gate = await limiter.take(request.headers.get('cf-connecting-ip') || 'local');
  if (!gate.ok) return json({ error: gate.reason }, 429);

  try {
    const passages = current(SOURCES, today);
    const { result } = await ask({
      question, country, today, passages,
      system: PROMPTS[LIVE_PROMPT],
      ai: env.AI,
      model: env.MODEL,
      timeoutMs,
    });
    const used = new Set(result.segments.flatMap((s) => s.sources));
    return json({ ...result, sources: passages.filter((p) => used.has(p.id)) });
  } catch (err) {
    // The question is never logged.
    console.error('ask_failed', err.name, String(err.message).slice(0, 40));
    return json({ error: 'unavailable' }, 502);
  }
}
