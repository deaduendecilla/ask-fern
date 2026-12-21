const $ = (id) => document.getElementById(id);
const view = $('view'), input = $('q'), form = $('form'), country = $('country'), status = $('status');
let meta = { aiOn: true, sources: [] };
let controller = null;
let answerNodes = [];

// Text only, never innerHTML: model output cannot become markup.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'onClick') node.addEventListener('click', v);
    else node[k] = v;
  }
  node.append(...children.filter(Boolean));
  return node;
}
const button = (label, onClick, className = '') => el('button', { type: 'button', className, onClick }, label);
const box = (kind, title, text) => el('div', { className: `box ${kind}` }, el('h2', {}, title), el('p', {}, text));
const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// Replies can be in Spanish. Mark them so a screen reader uses the right voice.
const lang = (text) => (/[¿¡ñ]/.test(text) || (text.match(/\b(el|los|las|del|que|para|puede|una|por|su)\b/gi) || []).length >= 2 ? 'es' : 'en');

function show(nodes, announce, moveFocus = true) {
  const hadFocus = view.contains(document.activeElement);
  view.replaceChildren(...nodes.filter(Boolean));
  // Every screen needs one top heading, also the ones that only show a reply.
  if (!view.querySelector('h1')) view.prepend(el('h1', { className: 'sr-only' }, 'Ask Fern reply'));
  status.lang = lang(announce || '');
  view.scrollTop = 0;
  status.textContent = announce || '';
  if (moveFocus || hadFocus) view.focus();
}

function home(moveFocus = true) {
  controller?.abort();
  if (!meta.aiOn) return helpCentre(moveFocus);
  const examples = ['What should I do in my first week?', 'How much notice do I need for holiday?', 'I haven’t been trained on a system', 'Who do I talk to in confidence?'];
  show([
    el('h1', {}, 'What do you need to find?'),
    el('p', { className: 'muted' }, 'AI answers from approved company guidance and shows where each line comes from. It can be wrong, and it can’t approve or send anything.'),
    ...examples.map((q) => button(q, () => submit(q), 'soft')),
    el('p', { className: 'muted' }, 'Your question is sent to an AI provider to be answered and this demo doesn’t save it. Please leave out names and health details.'),
    el('p', { className: 'muted', lang: 'es' }, 'Puedes preguntar en español. Los botones y las fuentes están en inglés.'),
  ], '', moveFocus);
}

function helpCentre(moveFocus = true) {
  show([
    !meta.aiOn && el('div', { className: 'box' }, 'AI answers are off. Everything here works without them.'),
    el('h1', {}, 'Help centre'),
    ...meta.sources.map((s) => sourceCard(s, () => helpCentre())),
    !meta.sources.length && el('p', {}, 'Guidance could not load. Please reload the page or ask HR.'),
  ], 'Help centre', moveFocus);
}

const sourceCard = (s, back) =>
  el('button', { type: 'button', className: 'card', onClick: () => source(s, back) },
    `${s.title} ›`, el('span', {}, `${s.owner} · updated ${day(s.updated)}`));

function source(s, back) {
  show([
    el('div', {}, button('‹ Back', back, 'link')),
    el('h1', {}, s.title),
    el('p', { className: 'muted' }, `Owner: ${s.owner} · Updated: ${day(s.updated)} · Valid until: ${day(s.validTo)} · Applies to: ${s.country === 'all' ? 'everyone' : s.country}`),
    el('blockquote', {}, s.text),
    ...portal([s]),
  ], `Source: ${s.title}`);
}

function person(route) {
  const who = { hr: 'HR (human resources)', it: 'IT', privacy: 'the privacy team', confidential: 'someone in confidence' }[route] || 'HR (human resources)';
  const address = { confidential: ' At a real company: speakup@example.com (fictional).', privacy: ' At a real company: privacy@example.com (fictional).' }[route] || '';
  const note = el('p', { className: 'muted', hidden: true }, `This is a demo, so nothing was sent. At a real company your question would go to ${who}.${address}`);
  return [button(`Contact ${who}`, () => { note.hidden = false; status.textContent = note.textContent; }, 'primary'), note];
}

// The demo has no People portal. Say so where a reply sends people there.
function portal(segments) {
  // Any language: replies say "People portal", "portal People" and so on, and there is no other portal.
  if (!segments.some((s) => /\bportal\b/i.test(s.text))) return [];
  const note = el('p', { className: 'muted', hidden: true }, 'This is a demo, so the People portal isn’t built. At a real company this would open it.');
  return [button('Open People portal', () => { note.hidden = false; status.textContent = note.textContent; }), note];
}

const countryOf = (o) => (/spain|españa/i.test(o) ? 'Spain' : /\buk\b|united kingdom|reino unido/i.test(o) ? 'UK' : null);

function render(question, data, asked = 0) {
  const byId = Object.fromEntries((data.sources || []).map((s) => [s.id, s]));
  const order = [...new Set(data.segments.flatMap((s) => s.sources))];
  const back = () => show(answerNodes, 'Back to the answer');
  const sentences = data.segments.flatMap((seg) => [
    el('p', { lang: lang(seg.text) }, seg.text),
    ...seg.sources.map((id) => button(`${order.indexOf(id) + 1} · ${byId[id].title}`, () => source(byId[id], back), 'source-chip')),
  ]);
  const nodes = [el('p', { className: 'question', lang: lang(question) }, question)];
  let announce = data.segments.map((s) => s.text).join(' ');

  if (data.status === 'answer') {
    nodes.push(...sentences, ...order.map((id) => sourceCard(byId[id], back)), ...portal(data.segments),
      el('div', { className: 'row' }, button('This didn’t help', () => helpCentre(), 'link'), button('Ask HR', () => show([...nodes, ...person('hr')], 'Contact HR'), 'link')));
  } else if (data.status === 'clarify') {
    announce = data.question;
    const spoken = lang(data.question);
    nodes.push(el('p', { lang: spoken }, data.question), ...data.options.map((o) => Object.assign(button(o, () => {
      const pick = countryOf(o);
      if (pick) { country.value = pick; return submit(question, asked + 1); }
      // Any other choice answers the follow-up question, so ask again with it.
      submit(`${question.slice(0, 295 - o.length)} (${o})`, asked + 1);
    }), { lang: spoken })));
  } else if (data.status === 'escalate' || data.status === 'refuse') {
    const title = data.status === 'refuse' ? 'I can’t help with that' : 'A person has to answer this';
    announce = `${title}. ${announce}`;
    nodes.push(el('div', { className: 'box warn stack' }, el('h2', {}, title), ...sentences), ...portal(data.segments), ...person(data.route));
  } else {
    announce = 'I couldn’t give a checked answer.';
    nodes.push(box('warn', 'I couldn’t give a checked answer', 'I can’t back this up with company guidance, so I’m not showing a guess.'),
      button('Find it in the help centre', () => helpCentre()), ...person('hr'));
  }
  answerNodes = nodes;
  show(nodes, announce);
}

function failed(question, reason) {
  const text = {
    too_fast: 'You’re asking quickly. Wait a minute and try again.',
    your_daily_limit: 'You’ve reached today’s limit for this demo. The help centre still works.',
    daily_budget: 'The demo has reached its limit for today. The help centre still works.',
    too_long: 'Please keep your question under 300 characters.',
  }[reason] || 'Your question is still here. Nothing was sent to HR or anyone else.';
  input.value = question;
  show([
    el('p', { className: 'question' }, question),
    box('error', 'I couldn’t give a checked answer', text),
    button('Try again', () => submit(question), 'primary'),
    button('Find it in the help centre', () => helpCentre()),
  ], text);
}

async function submit(raw, asked = 0) {
  const question = raw.trim();
  if (!question) { status.textContent = 'Type a question first.'; input.focus(); return; }
  controller?.abort();
  if (!meta.aiOn) return helpCentre();
  const mine = (controller = new AbortController());
  input.value = '';
  show([
    el('p', { className: 'question' }, question),
    el('p', { className: 'muted' }, 'Searching approved guidance…'),
    el('div', { className: 'skeleton' }), el('div', { className: 'skeleton' }), el('div', { className: 'skeleton' }),
    el('div', {}, button('Stop', () => { mine.abort(); input.value = question; home(false); input.focus(); })),
  ], 'Searching approved guidance', false);
  try {
    const res = await fetch('/api/ask', {
      method: 'POST', signal: mine.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, country: country.value }),
    });
    const data = await res.json();
    if (mine.signal.aborted) return;
    if (data.error === 'ai_off') { meta.aiOn = false; return helpCentre(); }
    if (!res.ok) return failed(question, data.error);
    // The model sometimes asks for a country it already has, or keeps asking. Never go round in circles.
    const knownCountry = data.status === 'clarify' && country.value !== 'unknown' && data.options.every(countryOf);
    const named = `(${country.value})`;
    if (knownCountry && !question.endsWith(named)) return submit(`${question.slice(0, 285)} ${named}`, asked);
    if (knownCountry || (data.status === 'clarify' && asked > 1)) {
      return render(question, { ...data, status: 'escalate', route: 'hr', segments: [], question: null, options: [] });
    }
    render(question, data, asked);
  } catch {
    if (!mine.signal.aborted) failed(question);
  }
}

form.addEventListener('submit', (e) => { e.preventDefault(); submit(input.value); });
$('home').addEventListener('click', () => home());
$('help').addEventListener('click', () => { controller?.abort(); helpCentre(); });

try {
  meta = await (await fetch('/api/meta')).json();
} catch {
  meta = { aiOn: false, sources: [] };
}
home(false);
