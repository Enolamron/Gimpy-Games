import { DurableObject } from 'cloudflare:workers';
import { createApi, json } from './tavern.mjs';

export class Tavern extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.api = createApi(ctx.storage.sql);
  }

  fetch(request) {
    return this.api(request);
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (origin && !env.ALLOWED_ORIGINS.split(',').map(value => value.trim()).includes(origin)) {
      return json({ error: 'This site is not connected to Gimpy Games online.' }, 403);
    }
    const cors = {
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    };
    if (origin) cors['Access-Control-Allow-Origin'] = origin;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const response = await env.TAVERN.getByName('gimpy-games').fetch(request);
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(cors)) headers.set(name, value);
    return new Response(response.body, { status: response.status, headers });
  },
};
