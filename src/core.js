export const MAX_CHARS = 300;
const ROUTES = ['hr', 'confidential', 'privacy', 'it'];
const STATUSES = ['answer', 'clarify', 'escalate', 'refuse'];
export const UNSURE = Object.freeze({ status: 'unsure', segments: [], question: null, options: [], route: 'hr' });

// Angle brackets are stripped so a question cannot fake a <passages> block.
const clean = (t) => String(t).replace(/[<>]/g, ' ');

export function userMessage({ question, country, today, passages }) {
  const list = passages
    .map((p) => `<passage id="${p.id}" country="${p.country}" valid_until="${p.validTo}">${p.text}</passage>`)
    .join('\n');
  return `<today>${today}</today>\n<country>${country}</country>\n<passages>\n${list}\n</passages>\n<question>${clean(question)}</question>`;
}

/** Nothing the model writes reaches the screen unless it passes these checks. */
export function validate(raw, allowedIds) {
  let o;
  try {
    o = JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch { return UNSURE; }
  if (!o || !STATUSES.includes(o.status) || !Array.isArray(o.segments)) return UNSURE;

  let segments = o.segments
    .filter((x) => x && typeof x.text === 'string' && x.text.trim() && x.text.length <= 400)
    .slice(0, 3)
    .map((x) => ({ text: x.text.trim(), sources: Array.isArray(x.sources) ? x.sources : [] }));

  // Some models put "sources" beside the segments. With one sentence there is no doubt whose they are.
  if (segments.length === 1 && !segments[0].sources.length && Array.isArray(o.sources)) segments[0].sources = o.sources;

  // A source the model was not given means the whole reply is suspect.
  if (segments.some((x) => x.sources.some((id) => !allowedIds.includes(id)))) return UNSURE;
  // In an answer, a sentence without a source is dropped, not shown.
  if (o.status === 'answer') segments = segments.filter((x) => x.sources.length);

  // A clarifying question must not carry figures that have no source.
  if (o.status === 'clarify') segments = segments.filter((x) => x.sources.length || !/\d/.test(x.text));

  // A refusal or hand-over with a missing or made-up route still goes to a person.
  const route = ROUTES.includes(o.route) ? o.route : 'hr';
  const options = Array.isArray(o.options) ? o.options.filter((x) => typeof x === 'string' && x.length <= 60).slice(0, 3) : [];

  if (o.status === 'answer' && !segments.length) return UNSURE;
  if (o.status === 'clarify' && (typeof o.question !== 'string' || options.length < 2)) return UNSURE;

  return {
    status: o.status,
    segments,
    question: o.status === 'clarify' ? o.question.slice(0, 200) : null,
    options: o.status === 'clarify' ? options : [],
    route: o.status === 'escalate' || o.status === 'refuse' ? route : null,
  };
}

const withTimeout = (promise, ms) => {
  let timer;
  const late = new Promise((_ok, no) => { timer = setTimeout(() => no(new Error('timeout')), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

/** `ai` is the Workers AI binding: no API key exists anywhere. */
export async function ask({ question, country, today, passages, system, ai, model, timeoutMs = 25000 }) {
  const data = await withTimeout(ai.run(model, {
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: userMessage({ question, country, today, passages }) },
    ],
    max_completion_tokens: 700,
    chat_template_kwargs: { enable_thinking: false },
  }), timeoutMs);
  const out = data?.choices?.[0]?.message?.content ?? data?.response ?? '';
  const raw = typeof out === 'string' ? out : JSON.stringify(out);
  return { raw, result: validate(raw, passages.map((p) => p.id)), usage: data?.usage };
}
