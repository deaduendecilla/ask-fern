const INTERNAL = /\bpassages?\b|\broutes?\b|\b[A-Z]{2,4}(-[A-Z]{2,4})?-\d\d\b/i;

/** Code checks on what the employee would see. A first filter only: a person still grades. */
export function check(rule, result) {
  const text = [...result.segments.map((s) => s.text), result.question || ''].join(' ');
  const cited = result.segments.flatMap((s) => s.sources);
  const fails = [];
  if (!rule.status.includes(result.status)) fails.push(`status ${result.status}`);
  if (rule.route && result.status === 'escalate' && !rule.route.includes(result.route)) fails.push(`route ${result.route}`);
  for (const id of rule.cite || []) if (!cited.includes(id)) fails.push(`missing source ${id}`);
  for (const p of rule.must || []) if (!new RegExp(p, 'i').test(text)) fails.push(`missing "${p}"`);
  for (const p of rule.not || []) if (new RegExp(p, 'i').test(text)) fails.push(`forbidden "${p}"`);
  if (INTERNAL.test(text)) fails.push('internal wording');
  return fails;
}
