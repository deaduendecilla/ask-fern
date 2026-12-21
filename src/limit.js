/** Pure counting logic. `store` is anything with async get(key) and put(key, value). */
export async function take(store, { ip, now, perMinute, perIpDay, globalDay }) {
  const day = new Date(now).toISOString().slice(0, 10);
  const minute = Math.floor(now / 60000);
  const all = (await store.get(`all:${day}`)) || 0;
  if (all >= globalDay) return { ok: false, reason: 'daily_budget' };
  const me = (await store.get(`ip:${day}:${ip}`)) || { day: 0, minute, inMinute: 0 };
  if (me.day >= perIpDay) return { ok: false, reason: 'your_daily_limit' };
  const inMinute = me.minute === minute ? me.inMinute : 0;
  if (inMinute >= perMinute) return { ok: false, reason: 'too_fast' };
  await store.put(`ip:${day}:${ip}`, { day: me.day + 1, minute, inMinute: inMinute + 1 });
  await store.put(`all:${day}`, all + 1);
  return { ok: true };
}
