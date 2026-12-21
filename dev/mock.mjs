// Interface preview with canned replies. No key, no network, no real AI. Never use it for testing results.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { handle } from '../src/handler.js';

const reply = (q) => /holiday|leave/i.test(q)
  ? { status: 'answer', segments: [{ text: 'Request annual leave in the People portal under Leave, at least 10 working days ahead.', sources: ['LV-UK-02'] }, { text: 'You can book it during probation if your manager approves.', sources: ['LV-UK-02'] }] }
  : /sick|pay/i.test(q)
    ? { status: 'escalate', route: 'hr', segments: [{ text: 'HR confirms sick pay eligibility for each person.', sources: ['SICK-01'] }] }
    : { status: 'nonsense' };

const AI = { run: async (_model, { messages }) => {
  const q = messages[1].content.split('<question>')[1];
  await new Promise((r) => setTimeout(r, 700));
  return { choices: [{ message: { content: JSON.stringify(reply(q)) } }] };
} };
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' };

createServer(async (req, res) => {
  if (req.url.startsWith('/api/')) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const r = await handle(
      new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }),
      { AI, MODEL: 'mock', EVAL_ENABLED: 'true' }, { take: async () => ({ ok: true }) });
    res.writeHead(r.status, { 'content-type': 'application/json' });
    return res.end(await r.text());
  }
  const name = req.url === '/' ? 'index.html' : req.url.slice(1);
  if (!['index.html', 'app.js', 'styles.css', 'eval.html', 'eval.js'].includes(name)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[name.split('.').pop()] });
  res.end(await readFile(new URL(`../public/${name}`, import.meta.url)));
}).listen(8788, () => console.log('Preview with canned replies: http://localhost:8788'));
