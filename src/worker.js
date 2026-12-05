// Site Cine Piauí rodando como Worker com arquivos estáticos.
// Os arquivos de site/ são servidos direto; só as rotas /api/ passam por aqui.
import { DurableObject } from 'cloudflare:workers';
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

// Oscar na carreira: { "Nome": [indicações, vitórias, "observação"] }
async function carreira(request, env) {
  if (!env.DADOS) return json({ erro: 'armazenamento não configurado' }, 500);
  if (request.method === 'GET') {
    const fresco = new URL(request.url).searchParams.has('fresco');
    const d = await env.DADOS.get('carreira', fresco ? { type: 'json' } : { type: 'json', cacheTtl: 60 });
    return json(d || {}, 200, { 'cache-control': fresco ? 'no-store' : 'public, max-age=60' });
  }
  if (request.method === 'PUT') {
    if (!(await autorizado(request))) return json({ erro: 'chave do painel inválida' }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ erro: 'formato inválido' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ erro: 'formato inválido' }, 400);
    const limpo = {};
    for (const [nome, v] of Object.entries(body).slice(0, 2000)) {
      const n = String(nome).trim().slice(0, 120);
      if (!n || !Array.isArray(v)) continue;
      const i = Math.max(0, Math.min(99, parseInt(v[0], 10) || 0));
      const w = Math.max(0, Math.min(i, parseInt(v[1], 10) || 0));
      const obs = String(v[2] ?? '').trim().slice(0, 120);
      limpo[n] = obs ? [i, w, obs] : [i, w];
    }
    await env.DADOS.put('carreira', JSON.stringify(limpo));
    return json({ ok: true });
  }
  return json({ erro: 'método não permitido' }, 405);
}

// Palpites: { premiação: { fase?: 'cotados'|'indicados', categoria: { upd, rows: [{n,s,i,v,j,ok,o}] } } }
const PREMIOS = ['oscar', 'cc', 'gg', 'bafta', 'aa'];
const txt = (v, max) => String(v ?? '').trim().slice(0, max);
const pc = (v) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; };

function limparPalpites(body) {
  const out = { _t: Number(body._t) || Date.now() };
  for (const aw of PREMIOS) {
    const a = body[aw];
    if (!a || typeof a !== 'object') continue;
    const o = {};
    if (a.fase === 'indicados' || a.fase === 'cotados') o.fase = a.fase;
    for (const [key, cat] of Object.entries(a)) {
      if (key === 'fase' || !/^[a-z_]{2,20}$/.test(key) || !cat || !Array.isArray(cat.rows)) continue;
      const rows = cat.rows.slice(0, 80).map((r) => {
        const x = { n: txt(r.n, 120), s: txt(r.s, 160), i: pc(r.i) };
        // % de vitória em branco fica de fora: antes das indicações eu só dou chance de indicação
        if (r.v != null && String(r.v).trim() !== '') x.v = pc(r.v);
        const j = txt(r.j, 3000); if (j) x.j = j;
        const or = txt(r.o, 160); if (or) x.o = or;
        if (r.ok) x.ok = true;
        return x;
      }).filter((r) => r.n);
      o[key] = { upd: txt(cat.upd, 30), rows };
    }
    out[aw] = o;
  }
  return out;
}

async function palpites(request, env) {
  if (!env.DADOS) return json({ erro: 'armazenamento não configurado' }, 500);
  if (request.method === 'GET') {
    // o painel pede ?fresco=1 pra não pegar a versão guardada em cache
    const fresco = new URL(request.url).searchParams.has('fresco');
    const d = await env.DADOS.get('palpites', fresco ? { type: 'json' } : { type: 'json', cacheTtl: 60 });
    return json(d || {}, 200, { 'cache-control': fresco ? 'no-store' : 'public, max-age=60' });
  }
  if (request.method === 'PUT') {
    if (!(await autorizado(request))) return json({ erro: 'chave do painel inválida' }, 401);
    const raw = await request.text();
    if (raw.length > 500000) return json({ erro: 'grande demais' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ erro: 'formato inválido' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ erro: 'formato inválido' }, 400);
    const limpo = limparPalpites(body);
    await env.DADOS.put('palpites', JSON.stringify(limpo));
    return json({ ok: true });
  }
  return json({ erro: 'método não permitido' }, 405);
}

// Críticos que eu insiro no painel:
// { perfis: [{ nome, desc, foto }], criticas: [{ c: crítico, v: veículo, f: filme, n: nota 0-10, t: trecho, l: link }] }
const nota10 = (v) => {
  const s = String(v ?? '').trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(Math.max(0, Math.min(10, n)) * 10) / 10 : null;
};

async function criticos(request, env) {
  if (!env.DADOS) return json({ erro: 'armazenamento não configurado' }, 500);
  if (request.method === 'GET') {
    const fresco = new URL(request.url).searchParams.has('fresco');
    const d = await env.DADOS.get('criticos', fresco ? { type: 'json' } : { type: 'json', cacheTtl: 60 });
    const out = Array.isArray(d) ? { perfis: [], criticas: d } : { perfis: (d && d.perfis) || [], criticas: (d && d.criticas) || [] };
    return json(out, 200, { 'cache-control': fresco ? 'no-store' : 'public, max-age=60' });
  }
  if (request.method === 'PUT') {
    if (!(await autorizado(request))) return json({ erro: 'chave do painel inválida' }, 401);
    const raw = await request.text();
    if (raw.length > 400000) return json({ erro: 'grande demais' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ erro: 'formato inválido' }, 400); }
    if (Array.isArray(body)) body = { criticas: body };
    if (!body || typeof body !== 'object') return json({ erro: 'formato inválido' }, 400);
    const okLink = (l) => /^https:\/\/[^\s"'<>]+$/i.test(l);
    const perfis = [];
    for (const p of (Array.isArray(body.perfis) ? body.perfis : []).slice(0, 120)) {
      if (!p || typeof p !== 'object') continue;
      const x = { nome: txt(p.nome, 80) };
      if (!x.nome) continue;
      const desc = txt(p.desc, 160); if (desc) x.desc = desc;
      const foto = txt(p.foto, 600);
      if (foto) {
        if (!okLink(foto)) return json({ erro: `link da foto inválido para ${x.nome}` }, 400);
        x.foto = foto;
      }
      perfis.push(x);
    }
    const limpo = [];
    for (const r of (Array.isArray(body.criticas) ? body.criticas : []).slice(0, 600)) {
      if (!r || typeof r !== 'object') continue;
      const x = { c: txt(r.c, 80), v: txt(r.v, 80), f: txt(r.f, 120) };
      if (!x.c || !x.f) continue;
      const n = nota10(r.n); if (n != null) x.n = n;
      const t = txt(r.t, 500); if (t) x.t = t;
      const l = txt(r.l, 600);
      if (l) {
        if (!okLink(l)) return json({ erro: `link inválido na crítica de ${x.c}` }, 400);
        x.l = l;
      }
      limpo.push(x);
    }
    await env.DADOS.put('criticos', JSON.stringify({ perfis, criticas: limpo }));
    return json({ ok: true, perfis: perfis.length, total: limpo.length });
  }
  return json({ erro: 'método não permitido' }, 405);
}

// Notas do público: um Durable Object guarda os votos (um por filme em cada aparelho)
async function notas(request, env) {
  if (!env.NOTAS) return json({ erro: 'notas não configuradas' }, 500);
  if (request.method !== 'GET' && request.method !== 'POST') return json({ erro: 'método não permitido' }, 405);
  const stub = env.NOTAS.get(env.NOTAS.idFromName('cine-piaui'));
  if (request.method === 'GET') return stub.fetch('https://notas/lista');
  let body;
  try { body = await request.json(); } catch { return json({ erro: 'formato inválido' }, 400); }
  const f = String(body?.f ?? ''), u = String(body?.u ?? ''), n = Number(body?.n);
  if (!/^[a-z0-9-]{1,60}$/.test(f)) return json({ erro: 'filme inválido' }, 400);
  if (!/^[A-Za-z0-9-]{12,64}$/.test(u)) return json({ erro: 'aparelho inválido' }, 400);
  if (!Number.isInteger(n) || n < 1 || n > 10) return json({ erro: 'a nota vai de 1 a 10' }, 400);
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const voter = await sha256('v:' + u);
  const quem = await sha256('ip:' + ip);
  return stub.fetch('https://notas/votar', { method: 'POST', body: JSON.stringify({ f, n, voter, quem }) });
}

export class Notas extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS votos (filme TEXT NOT NULL, quem TEXT NOT NULL, nota INTEGER NOT NULL, em INTEGER NOT NULL, PRIMARY KEY (filme, quem))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS limite (ip TEXT NOT NULL, hora INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (ip, hora))`);
  }

  resumo(filme) {
    const q = filme
      ? this.sql.exec('SELECT filme, AVG(nota) AS m, COUNT(*) AS n FROM votos WHERE filme = ? GROUP BY filme', filme)
      : this.sql.exec('SELECT filme, AVG(nota) AS m, COUNT(*) AS n FROM votos GROUP BY filme');
    const out = {};
    for (const r of q) out[r.filme] = [Math.round(r.m * 10) / 10, r.n];
    return out;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/lista') return json(this.resumo(), 200, { 'cache-control': 'public, max-age=15' });
    if (url.pathname === '/votar') {
      const { f, n, voter, quem } = await request.json();
      const hora = Math.floor(Date.now() / 3600000);
      this.sql.exec('DELETE FROM limite WHERE hora < ?', hora - 1);
      const lim = [...this.sql.exec('SELECT n FROM limite WHERE ip = ? AND hora = ?', quem, hora)][0];
      // até 60 votos por hora vindo da mesma conexão, pra ninguém inflar uma nota
      if (lim && lim.n >= 60) return json({ erro: 'muitas notas seguidas, tenta daqui a pouco' }, 429);
      this.sql.exec('INSERT INTO limite (ip, hora, n) VALUES (?, ?, 1) ON CONFLICT(ip, hora) DO UPDATE SET n = n + 1', quem, hora);
      this.sql.exec('INSERT INTO votos (filme, quem, nota, em) VALUES (?, ?, ?, ?) ON CONFLICT(filme, quem) DO UPDATE SET nota = excluded.nota, em = excluded.em', f, voter, n, Date.now());
      return json({ ok: true, filme: f, nota: this.resumo(f)[f] || null });
    }
    return json({ erro: 'não encontrado' }, 404);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/poster' && request.method === 'GET') {
      return poster({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    if (url.pathname === '/api/fotos') return fotos(request, env);
    if (url.pathname === '/api/palpites') return palpites(request, env);
    if (url.pathname === '/api/carreira') return carreira(request, env);
    if (url.pathname === '/api/criticos') return criticos(request, env);
    if (url.pathname === '/api/notas') return notas(request, env);
    return env.ASSETS.fetch(request);
  },
};
