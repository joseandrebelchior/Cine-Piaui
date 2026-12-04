// Usado quando o site roda como Worker (com arquivos estáticos) em vez de Pages.
// Os arquivos de site/ são servidos direto; só /api/poster passa por aqui.
import { onRequestGet } from '../functions/api/poster.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/poster' && request.method === 'GET') {
      return onRequestGet({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    return env.ASSETS.fetch(request);
  },
};
