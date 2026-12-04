// Site Cine Piauí rodando como Worker com arquivos estáticos.
// Os arquivos de site/ são servidos direto; só as rotas /api/ passam por aqui.
import { onRequestGet as poster } from '../functions/api/poster.js';

// Hash SHA-256 da chave do painel. A chave em si não fica no código.
const ADMIN_HASH = '1ea10608d491317c03af920614f7f8ab48d01172fa59fb31adaebdcfc318ba03';

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extra },
  });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function autorizado(request) {
  const h = request.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token) return false;
  return (await sha256(token)) === ADMIN_HASH;
}

// Fotos de atores e diretores: { "Nome": "https://link-da-foto" }
async function fotos(request, env) {
  if (!env.DADOS) return json({ erro: 'armazenamento não configurado' }, 500);

  if (request.method === 'GET') {
    const d = await env.DADOS.get('fotos', { type: 'json', cacheTtl: 60 });
    return json(d || {}, 200, { 'cache-control': 'public, max-age=60' });
  }

  if (request.method === 'PUT') {
    if (!(await autorizado(request))) return json({ erro: 'chave do painel inválida' }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ erro: 'formato inválido' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ erro: 'formato inválido' }, 400);
    const limpo = {};
    for (const [nome, link] of Object.entries(body).slice(0, 1000)) {
      const n = String(nome).trim().slice(0, 120);
      const l = String(link || '').trim();
      if (!n || !l) continue;
      if (!/^https:\/\/[^\s"'<>]+$/i.test(l) || l.length > 600) return json({ erro: `link inválido para ${n}` }, 400);
      limpo[n] = l;
    }
    await env.DADOS.put('fotos', JSON.stringify(limpo));
    return json({ ok: true, total: Object.keys(limpo).length });
  }

  return json({ erro: 'método não permitido' }, 405);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/poster' && request.method === 'GET') {
      return poster({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    if (url.pathname === '/api/fotos') return fotos(request, env);
    return env.ASSETS.fetch(request);
  },
};
