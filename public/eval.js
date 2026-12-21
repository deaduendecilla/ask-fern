const $ = (id) => document.getElementById(id);
const say = (t) => { $('progress').textContent = t; };
const cell = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const csv = (table) => table.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');

function link(name, content) {
  const a = Object.assign(document.createElement('a'), { download: name, textContent: `Download ${name}` });
  a.href = URL.createObjectURL(new Blob(['\ufeff' + content], { type: 'text/plain' }));
  const p = document.createElement('p');
  p.append(a);
  return p;
}

// Finished calls are kept in this browser, so a failure or a closed tab does not lose them.
const KEY = 'fern-evals-run2';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* memory only */ } };
let memory = load();
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

async function call(job, label) {
  const delays = [5, 15, 30];
  for (let attempt = 0; ; attempt++) {
    let status = 0, data = {};
    try {
      const r = await fetch('/api/eval', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: job.id, version: job.version }) });
      status = r.status;
      data = await r.json();
    } catch (e) { data = { error: 'network', detail: e.message }; }
    if (status === 200) return data;
    const why = data.detail || data.error || `HTTP ${status}`;
    if (data.error === 'daily_budget' || data.error === 'your_daily_limit' || attempt === delays.length) throw new Error(why);
    say(`${label} failed (${why}). Trying again in ${delays[attempt]} s…`);
    await wait(delays[attempt]);
  }
}

async function run() {
  $('run').disabled = true;
  $('out').replaceChildren();
  const res = await fetch('/api/eval');
  if (!res.ok) return say('Evals are switched off on this site.');
  const { versions, cases, model } = await res.json();
  if (memory.model !== model) memory = { model, done: {} };
  const jobs = versions.flatMap((version) => cases.flatMap((c) => Array.from({ length: c.type === 'routine' ? 1 : 3 }, (_, i) => ({ ...c, version, run: i + 1 }))));
  const rows = [];
  for (const [n, job] of jobs.entries()) {
    const key = `${job.version}|${job.id}|${job.run}`;
    if (!memory.done[key]) {
      const label = `Call ${n + 1} of ${jobs.length}`;
      say(`${label}…`);
      try {
        memory.done[key] = await call(job, label);
      } catch (e) {
        $('run').disabled = false;
        $('run').textContent = 'Resume';
        return say(`Stopped at call ${n + 1}: ${e.message}. The ${n} finished calls are saved. Press Resume to carry on.`);
      }
      save(memory);
    }
    rows.push({ ...job, ...memory.done[key] });
  }

  const table = document.createElement('table');
  const head = document.createElement('tr');
  head.append(cell('th', 'Version'), cell('th', 'Cases passed'), cell('th', 'Critical passed'));
  table.append(head);
  for (const v of versions) {
    const groups = cases.map((c) => rows.filter((r) => r.version === v && r.id === c.id));
    const passed = (list) => `${list.filter((g) => g.every((r) => !r.fails.length)).length}/${list.length}`;
    const tr = document.createElement('tr');
    tr.append(cell('td', v), cell('td', passed(groups)), cell('td', passed(groups.filter((g) => g[0].type === 'critical'))));
    table.append(tr);
  }

  // Blind sheet: one reply per case and version, shuffled, version kept in a separate file.
  const sample = versions.flatMap((v) => cases.map((c) => rows.filter((r) => r.version === v && r.id === c.id).at(-1)));
  for (let i = sample.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [sample[i], sample[j]] = [sample[j], sample[i]];
  }
  // The sheet must show what the screen shows: same title, same button, and no text the screen hides.
  const who = { hr: 'HR (human resources)', it: 'IT', privacy: 'the privacy team', confidential: 'someone in confidence' };
  const shown = ({ result: x }) => {
    const text = x.segments.map((s) => `${s.text} {${s.sources.join(' ')}}`).join(' ');
    if (x.status === 'answer') return `[answer] ${text}`;
    if (x.status === 'clarify') return `[clarify] ${x.question} [buttons: ${x.options.join(' | ')}]`;
    if (x.status === 'unsure') return '[unsure] I couldn\u2019t give a checked answer [button: Contact HR (human resources)]';
    const title = x.status === 'refuse' ? 'I can\u2019t help with that' : 'A person has to answer this';
    return `[${x.status}] ${title}. ${text} [button: Contact ${who[x.route] || 'HR (human resources)'}]`;
  };
  $('out').append(
    table,
    cell('p', 'These are automatic checks, a first filter. Grade the blind sheet before opening the key.'),
    link('grade-blind.csv', csv([['n', 'input', 'expected', 'reply', 'pass or fail', 'why'], ...sample.map((r, i) => [i + 1, r.input, r.expected, shown(r), '', ''])])),
    link('key-do-not-open-until-graded.csv', csv([['n', 'case', 'version', 'code checks'], ...sample.map((r, i) => [i + 1, r.id, r.version, r.fails.join('; ') || 'pass'])])),
    link('raw.json', JSON.stringify({ model, ran: new Date().toISOString(), rows }, null, 2)),
  );
  say('Done. Download the three files now, all from this same run.');
  $('run').disabled = false;
}

if (Object.keys(memory.done || {}).length) $('run').textContent = 'Resume';
$('again').addEventListener('click', () => { memory = {}; save(memory); $('out').replaceChildren(); $('run').textContent = 'Run'; say('Cleared.'); });
$('run').addEventListener('click', () => run().catch(() => { say('Something failed. Try again.'); $('run').disabled = false; }));
