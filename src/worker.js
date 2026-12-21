import { DurableObject } from 'cloudflare:workers';
import { handle } from './handler.js';
import { take } from './limit.js';

/** One shared counter for the whole demo, so limits hold across server instances. */
export class Limiter extends DurableObject {
  async take(ip, limits) {
    const day = new Date().toISOString().slice(0, 10);
    if ((await this.ctx.storage.get('day')) !== day) {
      await this.ctx.storage.deleteAll();
      await this.ctx.storage.put('day', day);
    }
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(day + ip));
    const id = [...new Uint8Array(hash)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
    return take(this.ctx.storage, {
      ip: id,
      now: Date.now(),
      ...limits,
    });
  }
}

export default {
  fetch(request, env) {
    const counter = (name, limits) => {
      const stub = env.LIMITER.get(env.LIMITER.idFromName(name));
      return { take: (ip) => stub.take(ip, limits) };
    };
    return handle(request, env,
      counter('global', { perMinute: Number(env.PER_MINUTE), perIpDay: Number(env.PER_IP_DAY), globalDay: Number(env.GLOBAL_DAY) }),
      { evalLimiter: counter('eval', { perMinute: 120, perIpDay: 300, globalDay: 300 }) });
  },
};
