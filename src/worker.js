// Site Cine Piauí rodando como Worker com arquivos estáticos.
// Os arquivos de site/ são servidos direto; só as rotas /api/ passam por aqui.
import { DurableObject } from 'cloudflare:workers';
import { onRequestGet as poster } from '../functions/api/poster.js';
import PAINEL from './admin.html';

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

// ---------- segurança do painel ----------
// O painel só abre com sessão: a chave é conferida uma vez no login (com limite de tentativas
// e, se estiver ligada, a verificação em duas etapas) e vira um cookie assinado que o
// JavaScript não lê (HttpOnly), só vale neste site (__Host-, SameSite=Strict) e expira em 12 horas.
const ADM_COOKIE = '__Host-cp_adm';
const ADM_HORAS = 12;
const enc = new TextEncoder();

async function admCfg(env) {
  let c = (await env.DADOS.get('adm:cfg', { type: 'json' })) || {};
  if (!c.seg) {
    c = { ...c, seg: hex(aleatorio(32)), ver: c.ver || 1 };
    await env.DADOS.put('adm:cfg', JSON.stringify(c));
  }
  return c;
}
const salvaCfg = (env, c) => env.DADOS.put('adm:cfg', JSON.stringify(c));

async function hmacHex(chaveHex, texto) {
  const k = await crypto.subtle.importKey('raw', fromHex(chaveHex), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto))));
}

async function chaveConfere(env, cfg, chave) {
  chave = String(chave || '').slice(0, 200);
  if (!chave) return false;
  if (cfg.hash) return iguais(await derivar(chave, fromHex(cfg.salt), cfg.iter), cfg.hash);
  return iguais(await sha256(chave), ADMIN_HASH);
}

// verificação em duas etapas (TOTP, o mesmo do Google Authenticator)
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32enc = (bytes) => { let bits = '', out = ''; for (const b of bytes) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)]; return out; };
const b32dec = (s) => { let bits = ''; for (const ch of s.replace(/[^A-Z2-7]/gi, '').toUpperCase()) bits += B32.indexOf(ch).toString(2).padStart(5, '0'); const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return new Uint8Array(out); };
async function totp(segredo, passo) {
  const k = await crypto.subtle.importKey('raw', b32dec(segredo), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const msg = new Uint8Array(8); let x = passo;
  for (let i = 7; i >= 0; i--) { msg[i] = x & 255; x = Math.floor(x / 256); }
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1000000).padStart(6, '0');
}
async function codigoConfere(segredo, codigo) {
  codigo = String(codigo || '').replace(/\D/g, '');
  if (codigo.length !== 6) return false;
  const p = Math.floor(Date.now() / 30000);
  for (const d of [-1, 0, 1]) if (iguais(await totp(segredo, p + d), codigo)) return true;
  return false;
}

async function sessaoAdm(request, env) {
  const v = lerCookie(request, ADM_COOKIE);
  const m = /^(\d{10,13})\.(\d{1,6})\.([0-9a-f]{64})$/.exec(v || '');
  if (!m || +m[1] < Date.now()) return false;
  const cfg = await admCfg(env);
  if (+m[2] !== (cfg.ver || 1)) return false;
  return iguais(await hmacHex(cfg.seg, `adm.${m[1]}.${m[2]}`), m[3]);
}
async function cookieAdm(cfg) {
  const exp = Date.now() + ADM_HORAS * 3600000, ver = cfg.ver || 1;
  const sig = await hmacHex(cfg.seg, `adm.${exp}.${ver}`);
  return `${ADM_COOKIE}=${exp}.${ver}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${ADM_HORAS * 3600}`;
}
const cookieAdmFora = `${ADM_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

// pedidos do painel que mudam algo precisam vir do próprio site, com Origin
function origemDoSite(request) {
  if (['GET', 'HEAD'].includes(request.method)) return true;
  const o = request.headers.get('origin');
  return !!o && o === new URL(request.url).origin;
}

async function autorizado(request, env) {
  if (!env || !env.DADOS) return false;
  if (!origemDoSite(request)) return false;
  return sessaoAdm(request, env);
}

// registro dos acessos ao painel (os 40 mais recentes)
async function logAdm(env, request, evento, ok) {
  try {
    const ip = request.headers.get('cf-connecting-ip') || '';
    const ipc = ip.includes(':') ? ip.split(':').slice(0, 3).join(':') + ':…' : ip.split('.').slice(0, 2).join('.') + '.x.x';
    const ua = (request.headers.get('user-agent') || '').replace(/\s+/g, ' ');
    const disp = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'outro';
    const l = (await env.DADOS.get('adm:log', { type: 'json' })) || [];
    l.unshift({ t: Date.now(), e: evento, ok: !!ok, ip: ipc, pais: (request.cf && request.cf.country) || '', cid: (request.cf && request.cf.city) || '', d: disp });
    await env.DADOS.put('adm:log', JSON.stringify(l.slice(0, 40)));
  } catch {}
}

async function limiteAdm(request, env, tipo, max) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const r = await stubDe(env).fetch('https://do/lim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k: 'adm-' + tipo + ':' + (await sha256('ip:' + ip)), n: max }) });
  const r2 = await stubDe(env).fetch('https://do/lim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k: 'adm-' + tipo + ':todos', n: max * 6 }) });
  return (await r.json()).ok && (await r2.json()).ok;
}

const PAG_SEG = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
};

const LOGIN_HTML = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Entrar · Cine Piauí</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#121f12;color:#f3ead6;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:20px}
form{width:100%;max-width:360px;background:#1b2e1a;border:1px solid rgba(231,193,119,.35);padding:26px 22px}img{display:block;width:64px;height:64px;margin:0 auto 14px}
h1{font-size:20px;text-align:center;margin:0 0 18px;letter-spacing:.04em;text-transform:uppercase}label{display:block;font-size:13px;margin:12px 0 6px;color:#e7c177;letter-spacing:.06em;text-transform:uppercase}
input{width:100%;padding:12px;font:inherit;background:#121f12;color:#fff;border:1px solid rgba(231,193,119,.45);border-radius:0}input:focus{outline:2px solid #e7c177;outline-offset:1px}
button{width:100%;margin-top:18px;padding:13px;font:700 15px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;background:#e7c177;color:#121f12;border:0;cursor:pointer}button:disabled{opacity:.6}
#m{min-height:1.4em;margin:12px 0 0;font-size:14px;color:#ffb4a8;text-align:center}[hidden]{display:none}</style></head>
<body><form id="f" autocomplete="off"><img src="/a/logo-160.png" alt=""><h1>Painel</h1>
<label for="k">Chave do painel</label><input id="k" type="password" autocomplete="current-password" required maxlength="200">
<div id="cw" hidden><label for="c">Código do app autenticador</label><input id="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"></div>
<button id="b">Entrar</button><p id="m" role="alert"></p></form>
<script>
const f=document.getElementById('f'),k=document.getElementById('k'),c=document.getElementById('c'),m=document.getElementById('m'),b=document.getElementById('b');
try{localStorage.removeItem('jb-admin')}catch(e){}
if(location.hash.length>10){k.value=decodeURIComponent(location.hash.slice(1));history.replaceState(null,'',location.pathname)}
async function entrar(){b.disabled=true;m.textContent='';
  try{const r=await fetch('/api/adm/entrar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chave:k.value,codigo:c.value})});const d=await r.json().catch(()=>({}));
    if(r.ok){location.replace('/admin.html');return}
    if(d.codigo){document.getElementById('cw').hidden=false;c.focus()}
    m.textContent=d.erro||'Não deu certo.';}catch(e){m.textContent='Sem conexão.'}
  b.disabled=false}
f.addEventListener('submit',e=>{e.preventDefault();entrar()});
if(k.value)entrar();
</script></body></html>`;

async function paginaAdmin(request, env) {
  if (await sessaoAdm(request, env)) return new Response(PAINEL, { headers: PAG_SEG });
  return new Response(LOGIN_HTML, { headers: PAG_SEG });
}

async function rotasSeguranca(request, env, url) {
  const p = url.pathname, m = request.method;
  if (!p.startsWith('/api/adm/') || !env.DADOS) return null;
  const corpo = async () => { try { return (await request.json()) || {}; } catch { return {}; } };

  if (p === '/api/adm/entrar' && m === 'POST') {
    if (!origemDoSite(request)) return json({ erro: 'origem não permitida' }, 403, NOSTORE);
    if (!(await limiteAdm(request, env, 'entrar', 8))) {
      await logAdm(env, request, 'bloqueado', false);
      return json({ erro: 'Muitas tentativas. O acesso deste aparelho está travado por até 1 hora.' }, 429, NOSTORE);
    }
    const b = await corpo();
    const cfg = await admCfg(env);
    if (!(await chaveConfere(env, cfg, b.chave))) {
      await logAdm(env, request, 'chave errada', false);
      return json({ erro: 'Chave errada.' }, 401, NOSTORE);
    }
    if (cfg.totp) {
      if (!String(b.codigo || '').trim()) return json({ erro: 'Digite o código de 6 números do app autenticador.', codigo: true }, 401, NOSTORE);
      if (!(await codigoConfere(cfg.totp, b.codigo))) {
        await logAdm(env, request, 'código errado', false);
        return json({ erro: 'Código errado ou vencido.', codigo: true }, 401, NOSTORE);
      }
    }
    await logAdm(env, request, 'entrou', true);
    return json({ ok: true }, 200, { ...NOSTORE, 'set-cookie': await cookieAdm(cfg) });
  }

  if (p === '/api/adm/sair' && m === 'POST') {
    if (!origemDoSite(request)) return json({ erro: 'origem não permitida' }, 403, NOSTORE);
    return json({ ok: true }, 200, { ...NOSTORE, 'set-cookie': cookieAdmFora });
  }

  // daqui pra baixo, só com sessão
  const seg = ['/api/adm/seguranca', '/api/adm/sair-todos', '/api/adm/2fa/iniciar', '/api/adm/2fa/confirmar', '/api/adm/2fa/desligar', '/api/adm/chave/nova'];
  if (!seg.includes(p)) return null;
  if (!(await autorizado(request, env))) return json({ erro: 'sessão expirada' }, 401, NOSTORE);
  const cfg = await admCfg(env);

  if (p === '/api/adm/seguranca' && m === 'GET') {
    const log = (await env.DADOS.get('adm:log', { type: 'json' })) || [];
    return json({ totp: !!cfg.totp, chavePropria: !!cfg.hash, horas: ADM_HORAS, log }, 200, NOSTORE);
  }
  if (p === '/api/adm/sair-todos' && m === 'POST') {
    cfg.ver = (cfg.ver || 1) + 1;
    await salvaCfg(env, cfg);
    await logAdm(env, request, 'desconectou todos', true);
    return json({ ok: true }, 200, { ...NOSTORE, 'set-cookie': cookieAdmFora });
  }
  if (p === '/api/adm/2fa/iniciar' && m === 'POST') {
    const segredo = b32enc(aleatorio(20));
    cfg.totpPend = segredo;
    await salvaCfg(env, cfg);
    const uri = `otpauth://totp/${encodeURIComponent('Cine Piauí:painel')}?secret=${segredo}&issuer=${encodeURIComponent('Cine Piauí')}&digits=6&period=30`;
    return json({ segredo, uri }, 200, NOSTORE);
  }
  if (p === '/api/adm/2fa/confirmar' && m === 'POST') {
    const b = await corpo();
    if (!cfg.totpPend) return json({ erro: 'comece de novo a ativação' }, 400, NOSTORE);
    if (!(await limiteAdm(request, env, 'codigo', 10))) return json({ erro: 'muitas tentativas, espera um pouco' }, 429, NOSTORE);
    if (!(await codigoConfere(cfg.totpPend, b.codigo))) return json({ erro: 'código errado, confere o app e tenta de novo' }, 400, NOSTORE);
    cfg.totp = cfg.totpPend; delete cfg.totpPend;
    await salvaCfg(env, cfg);
    await logAdm(env, request, 'ligou 2 etapas', true);
    return json({ ok: true }, 200, NOSTORE);
  }
  if (p === '/api/adm/2fa/desligar' && m === 'POST') {
    const b = await corpo();
    if (!cfg.totp) return json({ ok: true }, 200, NOSTORE);
    if (!(await limiteAdm(request, env, 'codigo', 10))) return json({ erro: 'muitas tentativas, espera um pouco' }, 429, NOSTORE);
    if (!(await codigoConfere(cfg.totp, b.codigo))) return json({ erro: 'código errado' }, 400, NOSTORE);
    delete cfg.totp;
    await salvaCfg(env, cfg);
    await logAdm(env, request, 'desligou 2 etapas', true);
    return json({ ok: true }, 200, NOSTORE);
  }
  if (p === '/api/adm/chave/nova' && m === 'POST') {
    const b = await corpo();
    if (!(await chaveConfere(env, cfg, b.atual))) return json({ erro: 'a chave atual está errada' }, 400, NOSTORE);
    const nova = b64url(aleatorio(24));
    const salt = aleatorio(16);
    cfg.hash = await derivar(nova, salt, ITER); cfg.salt = hex(salt); cfg.iter = ITER;
    cfg.ver = (cfg.ver || 1) + 1; // derruba as outras sessões
    await salvaCfg(env, cfg);
    await logAdm(env, request, 'trocou a chave', true);
    return json({ ok: true, chave: nova }, 200, { ...NOSTORE, 'set-cookie': await cookieAdm(cfg) });
  }
  return json({ erro: 'método não permitido' }, 405, NOSTORE);
}

// Fotos de atores e diretores: { "Nome": "https://link-da-foto" }
async function fotos(request, env) {
  if (!env.DADOS) return json({ erro: 'armazenamento não configurado' }, 500);

  if (request.method === 'GET') {
    const d = await env.DADOS.get('fotos', { type: 'json', cacheTtl: 60 });
    return json(d || {}, 200, { 'cache-control': 'public, max-age=60' });
  }

  if (request.method === 'PUT') {
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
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
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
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
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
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
// nota dos críticos em estrelas: de 0 a 5, de meia em meia
const nota10 = (v) => {
  const s = String(v ?? '').trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(Math.max(0, Math.min(5, n)) * 2) / 2 : null;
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
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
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
      const id = String(p.id ?? '');
      x.id = /^[a-z0-9]{6,20}$/.test(id) ? id : Math.random().toString(36).slice(2, 12).padEnd(8, '0');
      const desc = txt(p.desc, 160); if (desc) x.desc = desc;
      const fv = Number(p.fv); if (Number.isInteger(fv) && fv > 0) x.fv = fv;
      const u = String(p.u ?? '').trim().toLowerCase().replace(/^@/, ''); if (/^[a-z0-9_.]{3,20}$/.test(u)) x.u = u;
      if (p.criador === true && !perfis.some((y) => y.criador)) x.criador = true;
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

// Notícias: as que eu (Claude) escrevo ficam em site/noticias.json; as do painel ficam no KV
// e valem por cima (mesmo id = versão editada; oculta = some do site).
const NOT_ID_RE = /^[a-z0-9][a-z0-9-]{2,79}$/;
const limpaNoticia = (r) => {
  if (!r || typeof r !== 'object') return null;
  const id = String(r.id ?? '').trim().toLowerCase();
  if (!NOT_ID_RE.test(id)) return null;
  const x = { id, t: txt(r.t, 160) };
  if (r.oculta === true) { x.oculta = true; if (!x.t) return { id, oculta: true }; }
  if (!x.t) return null;
  const l = txt(r.l, 320); if (l) x.l = l;
  const c = txt(r.c, 40); if (c) x.c = c;
  const corpo = String(r.x ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 24000); if (corpo) x.x = corpo;
  const a = txt(r.a, 60); if (a) x.a = a;
  const ft = txt(r.ft, 180); if (ft) x.ft = ft;
  const rs = String(r.rs ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 900); if (rs) x.rs = rs;
  const d = String(r.d ?? '').trim();
  x.d = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)?)?$/.test(d) ? d : new Date().toISOString().slice(0, 16);
  const fv = Number(r.fv); if (Number.isInteger(fv) && fv > 0) x.fv = fv;
  const fc = txt(r.fc, 140); if (fc) x.fc = fc;
  const f = txt(r.f, 100); if (f) x.f = f;
  const fq = txt(r.fq, 120); if (fq) x.fq = fq;
  const fy = Number(r.fy); if (Number.isInteger(fy) && fy >= 1900 && fy <= 2100) x.fy = fy;
  const fi = Number(r.fi); if (Number.isInteger(fi) && fi > 0 && fi < 10) x.fi = fi;
  if (r.destaque === true) x.destaque = true;
  return x;
};
// Link da cena do filme de uma notícia: o mesmo que o site usa (título original quando eu conheço o filme)
const cenaDe = (n) => {
  const q = n.fq || n.f;
  if (!q) return '';
  return `/api/cena?q=${encodeURIComponent(q)}${n.fy ? `&y=${n.fy}` : ''}${n.fi ? `&i=${n.fi}` : ''}`;
};

// Cena de um filme: a imagem vem do TMDB mas sai pelo próprio site, pra poder entrar na arte do Instagram
// (o navegador não deixa desenhar imagem de outro site no canvas e depois salvar).
async function cenaFilme(request, env, ctx, url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
  const y = Number((url.searchParams.get('y') || '').replace(/\D/g, '').slice(0, 4)) || 0;
  const i = Math.max(0, Math.min(9, parseInt(url.searchParams.get('i') || '0', 10) || 0));
  if (!q) return new Response('faltou o filme', { status: 400 });
  if (!env.TMDB_TOKEN) return new Response('sem TMDB', { status: 404 });
  const cache = caches.default;
  const key = new Request(`${url.origin}/api/cena?q=${encodeURIComponent(q.toLowerCase())}&y=${y}&i=${i}`);
  const hit = await cache.match(key);
  if (hit) return hit;
  const API = env.TMDB_API || 'https://api.themoviedb.org/3';
  const IMGB = env.TMDB_IMGB || 'https://image.tmdb.org/t/p';
  const H = { Authorization: `Bearer ${env.TMDB_TOKEN}`, accept: 'application/json' };
  const pega = async (path, params) => {
    const r = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, { headers: H });
    return r.ok ? r.json() : null;
  };
  let res = null;
  try {
    let achado = null;
    const tries = y ? [{ primary_release_year: y }, { year: y }, { year: y + 1 }, { primary_release_year: y - 1 }, {}] : [{}];
    for (const extra of tries) {
      const d = await pega('search/movie', { query: q, include_adult: 'false', language: 'pt-BR', ...extra });
      const m = d && (d.results || []).find((x) => x.backdrop_path || x.poster_path);
      if (m) { achado = m; break; }
    }
    let caminho = null;
    if (achado) {
      // cenas sem texto por cima (sem idioma), da mais votada pra menos
      const im = await pega(`movie/${achado.id}/images`, { include_image_language: 'null' });
      const bs = ((im && im.backdrops) || []).filter((b) => b && b.file_path);
      if (bs.length) caminho = bs[Math.min(i, bs.length - 1)].file_path;
      if (!caminho) caminho = achado.backdrop_path || achado.poster_path;
    }
    if (caminho && /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(caminho)) {
      const r = await fetch(`${IMGB}/w1280${caminho}`);
      const tipo = r.headers.get('content-type') || '';
      if (r.ok && tipo.startsWith('image/')) {
        res = new Response(await r.arrayBuffer(), { headers: { 'content-type': tipo, 'cache-control': 'public, max-age=604800', 'x-content-type-options': 'nosniff' } });
      }
    }
  } catch { res = null; }
  if (!res) res = new Response('sem imagem', { status: 404, headers: { 'cache-control': 'public, max-age=3600' } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
async function noticias(request, env) {
  if (!env.DADOS) return json({ erro: 'armazenamento não configurado' }, 500);
  if (request.method === 'GET') {
    const fresco = new URL(request.url).searchParams.has('fresco');
    const d = await env.DADOS.get('noticias', fresco ? { type: 'json' } : { type: 'json', cacheTtl: 30 });
    return json({ itens: Array.isArray(d) ? d : [] }, 200, { 'cache-control': fresco ? 'no-store' : 'public, max-age=30' });
  }
  if (request.method === 'PUT') {
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
    const raw = await request.text();
    if (raw.length > 3000000) return json({ erro: 'grande demais' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ erro: 'formato inválido' }, 400); }
    const lista = Array.isArray(body) ? body : body && Array.isArray(body.itens) ? body.itens : null;
    if (!lista) return json({ erro: 'formato inválido' }, 400);
    const vistos = new Set();
    const itens = [];
    for (const r of lista.slice(0, 600)) {
      const x = limpaNoticia(r);
      if (!x || vistos.has(x.id)) continue;
      vistos.add(x.id);
      itens.push(x);
    }
    await env.DADOS.put('noticias', JSON.stringify(itens));
    return json({ ok: true, total: itens.length });
  }
  return json({ erro: 'método não permitido' }, 405);
}

// Link de cada notícia (cinepiaui.com.br/n/slug): a prévia no WhatsApp/Instagram sai com o título,
// e quem abre cai direto na matéria dentro do site.
const escHTML = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function paginaNoticia(request, env, url) {
  const id = decodeURIComponent(url.pathname.slice(3)).replace(/\/+$/, '').toLowerCase();
  const destino = NOT_ID_RE.test(id) ? '/#n/' + id : '/#noticias';
  let n = null;
  if (NOT_ID_RE.test(id)) {
    try {
      const r = await env.ASSETS.fetch(new Request(url.origin + '/noticias.json'));
      const base = r.ok ? await r.json() : [];
      n = (Array.isArray(base) ? base : []).find((x) => x && x.id === id) || null;
    } catch { n = null; }
    try {
      const kv = env.DADOS ? await env.DADOS.get('noticias', { type: 'json', cacheTtl: 30 }) : null;
      const m = Array.isArray(kv) ? kv.find((x) => x && x.id === id) : null;
      if (m) n = m.oculta ? null : m;
    } catch {}
  }
  if (!n) return Response.redirect(url.origin + '/#noticias', 302);
  const titulo = n.t + ' · Cine Piauí';
  const desc = n.l || String(n.x || '').replace(/\s+/g, ' ').slice(0, 200);
  const img = n.fv ? `${url.origin}/api/img?k=${encodeURIComponent('n:' + n.id)}&v=${n.fv}` : cenaDe(n) ? url.origin + cenaDe(n) : `${url.origin}/a/capa.png`;
  const link = `${url.origin}/n/${n.id}`;
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escHTML(titulo)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${escHTML(desc)}">
<link rel="canonical" href="${escHTML(link)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Cine Piauí"><meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${escHTML(link)}"><meta property="og:title" content="${escHTML(n.t)}"><meta property="og:description" content="${escHTML(desc)}">
<meta property="og:image" content="${escHTML(img)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${escHTML(img)}">
<meta http-equiv="refresh" content="0;url=${escHTML(destino)}">
<style>body{font:17px/1.5 system-ui,sans-serif;background:#f7f2e9;color:#1b1411;padding:40px 20px}a{color:#c8102e}</style>
</head><body><p><a href="${escHTML(destino)}">${escHTML(n.t)}</a></p><script>location.replace(${JSON.stringify(destino)})</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' } });
}

// ---------------------------------------------------------------------------
// Tudo que é do público fica num Durable Object só (SQLite): notas, críticas,
// contas, sessões, fotos, previsões. O Worker só valida a entrada e repassa.
// ---------------------------------------------------------------------------

// As cartelas de previsão fecham às 18h (Brasília) do dia de cada cerimônia.
const PRAZOS = {
  cc: '2027-01-03T18:00:00-03:00',
  gg: '2027-01-10T18:00:00-03:00',
  oscar: '2027-03-14T18:00:00-03:00',
};
const RESERVADOS = new Set(['admin', 'adm', 'api', 'cinepiaui', 'cine.piaui', 'cine_piaui', 'conta', 'contas', 'perfil', 'suporte', 'oficial', 'moderador', 'root', 'null', 'undefined']);
const USER_RE = /^[a-z0-9_][a-z0-9_.]{2,19}$/;
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,120}\.[a-z]{2,24}$/i;
const limpaEmail = (v) => String(v ?? '').trim().toLowerCase().slice(0, 190);
const IMG_KEY_RE = /^(c:[a-z0-9]{10}:(foto|banner)|p:[a-z0-9]{6,20}|n:[a-z0-9][a-z0-9-]{2,79})$/;

const stubDe = (env) => env.NOTAS.get(env.NOTAS.idFromName('cine-piaui'));

function lerCookie(request, nome) {
  const c = request.headers.get('cookie') || '';
  for (const part of c.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === nome) return v.join('=');
  }
  return '';
}

// Repassa para o Durable Object com cabeçalhos montados aqui (nada do cliente passa direto)
async function paraDO(request, env, rota, { corpo, adm = false } = {}) {
  const h = new Headers();
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  h.set('x-ip', await sha256('ip:' + ip));
  const s = lerCookie(request, 'cp_s');
  if (/^[A-Za-z0-9_-]{30,64}$/.test(s)) h.set('x-s', s);
  if (adm) h.set('x-adm', '1');
  if (env.RESEND_KEY) h.set('x-mail', '1');
  const ct = request.headers.get('content-type');
  if (ct) h.set('content-type', ct);
  const init = { method: request.method, headers: h };
  if (corpo !== undefined) {
    init.body = corpo;
    if (['GET', 'HEAD'].includes(init.method)) init.method = 'POST';
  }
  else if (!['GET', 'HEAD'].includes(request.method)) init.body = await request.arrayBuffer();
  return stubDe(env).fetch('https://do' + rota, init);
}

// Pedidos que mudam algo só valem vindos do próprio site
function mesmaOrigem(request) {
  if (['GET', 'HEAD'].includes(request.method)) return true;
  const o = request.headers.get('origin');
  if (!o) {
    const sf = request.headers.get('sec-fetch-site');
    return !sf || sf === 'same-origin' || sf === 'none';
  }
  return o === new URL(request.url).origin;
}

async function mandarCodigo(env, { para, codigo, nome }) {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM || 'Cine Piauí <conta@cinepiaui.com.br>',
        to: [para],
        subject: `${codigo} é o seu código do Cine Piauí`,
        text: `Oi, ${nome}!\n\nSeu código pra confirmar o e-mail no Cine Piauí é ${codigo}.\nEle vale por 30 minutos.\n\nSe não foi você que criou essa conta, é só ignorar este e-mail.\n\ncinepiaui.com.br`,
        html: `<div style="font-family:Arial,sans-serif;font-size:16px;color:#1b1411"><p>Oi, ${String(nome).replace(/[<>&"]/g, '')}!</p><p>Seu código pra confirmar o e-mail no <b>Cine Piauí</b> é:</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#c8102e">${codigo}</p><p>Ele vale por 30 minutos.</p><p style="color:#6d5d50">Se não foi você que criou essa conta, é só ignorar este e-mail.</p><p><a href="https://cinepiaui.com.br" style="color:#c8102e">cinepiaui.com.br</a></p></div>`,
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

async function vencedores(request, env) {
  if (request.method === 'GET') {
    const d = await env.DADOS.get('vencedores', { type: 'json', cacheTtl: 60 });
    return json(d || {}, 200, { 'cache-control': 'public, max-age=60' });
  }
  if (request.method === 'PUT') {
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ erro: 'formato inválido' }, 400); }
    const out = {};
    for (const [p, cats] of Object.entries(body || {})) {
      if (!PRAZOS[p] || !cats || typeof cats !== 'object') continue;
      for (const [c, e] of Object.entries(cats)) {
        const v = txt(e, 120);
        if (/^[a-z_]{2,30}$/.test(c) && v) (out[p] ||= {})[c] = v;
      }
    }
    await env.DADOS.put('vencedores', JSON.stringify(out));
    return json({ ok: true });
  }
  return json({ erro: 'método não permitido' }, 405);
}

// ---------- filmes do ano (TMDB) pra todo mundo poder registrar ----------
const ANO_TEMPORADA = 2026;
const TMDB_IMG = 'https://image.tmdb.org/t/p/w342';
const IMG_TMDB_RE = /^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+\/[A-Za-z0-9_.-]+$/;
async function tmdb(env, path, params = {}) {
  const q = new URLSearchParams({ language: 'pt-BR', ...params });
  const r = await fetch(`https://api.themoviedb.org/3/${path}?${q}`, { headers: { Authorization: `Bearer ${env.TMDB_TOKEN}`, accept: 'application/json' } });
  if (!r.ok) throw new Error('tmdb ' + r.status);
  return r.json();
}
const resumoTMDB = (m) => ({ id: 't' + m.id, t: m.title || m.original_title || '', o: m.original_title || '', y: (m.release_date || '').slice(0, 4), img: m.poster_path ? TMDB_IMG + m.poster_path : '', l: m.original_language || '', g: m.genre_ids || (m.genres || []).map((x) => x.id) });
async function comCache(request, ctx, chave, maxAge, gerar) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).origin + chave);
  const hit = await cache.match(key);
  if (hit) return hit;
  let body;
  try { body = await gerar(); } catch (e) { return json({ erro: 'não deu pra buscar os filmes agora' }, 502, { 'cache-control': 'no-store' }); }
  const res = json(body, 200, { 'cache-control': `public, max-age=${maxAge}` });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
async function filmeMeta(request, env, ctx, id) {
  const r = await comCache(request, ctx, `/api/filme?id=${id}`, 604800, async () => resumoTMDB(await tmdb(env, `movie/${id.slice(1)}`)));
  return r.ok ? r.json() : null;
}
async function filmes(request, env, ctx, url) {
  if (!['/api/filmes-ano', '/api/buscar', '/api/filme', '/api/pessoas', '/api/elenco'].includes(url.pathname)) return null;
  if (!env.TMDB_TOKEN) return json({ erro: 'TMDB_TOKEN não configurado' }, 500);
  if (url.pathname === '/api/filmes-ano' && url.searchParams.get('tipo')) {
    // listas por categoria: animação, documentário, internacional (fora do inglês) e brasileiro
    const tipo = url.searchParams.get('tipo');
    const filtros = {
      anim: { with_genres: '16', 'vote_count.gte': '3' },
      doc: { with_genres: '99', 'vote_count.gte': '1' },
      intl: { 'vote_count.gte': '10' },
      br: { with_origin_country: 'BR', 'vote_count.gte': '0' },
    }[tipo];
    if (!filtros) return json({ erro: 'tipo inválido' }, 400);
    return comCache(request, ctx, `/api/filmes-ano?a=${ANO_TEMPORADA}&tipo=${tipo}&v=2`, 43200, async () => {
      const paginas = tipo === 'intl' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5];
      const pags = await Promise.all(paginas.map((page) => tmdb(env, 'discover/movie', {
        primary_release_year: String(ANO_TEMPORADA), sort_by: 'popularity.desc', include_adult: 'false', include_video: 'false', page: String(page), ...filtros,
      }).catch(() => ({ results: [] }))));
      const vistos = new Set();
      return pags.flatMap((d) => d.results || [])
        .filter((m) => m.poster_path && !vistos.has(m.id) && vistos.add(m.id) && (tipo !== 'intl' || (m.original_language && m.original_language !== 'en')))
        .map(resumoTMDB);
    });
  }
  if (url.pathname === '/api/pessoas') {
    // busca de atores e diretores pelo nome (só nome e filmes conhecidos)
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
    if (q.length < 2) return json([]);
    return comCache(request, ctx, `/api/pessoas?q=${encodeURIComponent(q.toLowerCase())}`, 86400, async () => {
      const d = await tmdb(env, 'search/person', { query: q, include_adult: 'false' });
      return (d.results || []).slice(0, 20).map((x) => ({
        n: x.name, dep: x.known_for_department || '', g: x.gender || 0,
        s: (x.known_for || []).filter((k) => k.media_type === 'movie').slice(0, 2).map((k) => k.title || k.original_title).filter(Boolean).join(', '),
      }));
    });
  }
  if (url.pathname === '/api/elenco') {
    // elenco principal e direção de até 12 filmes por vez; cada filme fica guardado uma semana
    const ids = [...new Set((url.searchParams.get('ids') || '').split(',').filter((x) => /^t\d{1,9}$/.test(x)))].slice(0, 12);
    const out = await Promise.all(ids.map(async (id) => {
      const r = await comCache(request, ctx, `/api/elenco1?id=${id}`, 604800, async () => {
        const c = await tmdb(env, `movie/${id.slice(1)}/credits`);
        return {
          c: (c.cast || []).filter((x) => x.order < 14).map((x) => [x.name, x.gender || 0, x.order]),
          d: (c.crew || []).filter((x) => x.job === 'Director').map((x) => x.name),
        };
      });
      return r.ok ? { id, ...(await r.json()) } : { id, c: [], d: [] };
    }));
    return json(out, 200, { 'cache-control': 'public, max-age=86400' });
  }
  if (url.pathname === '/api/filmes-ano') {
    return comCache(request, ctx, `/api/filmes-ano?a=${ANO_TEMPORADA}&v=2`, 43200, async () => {
      const pags = await Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((page) => tmdb(env, 'discover/movie', {
        primary_release_year: String(ANO_TEMPORADA), sort_by: 'popularity.desc', include_adult: 'false', include_video: 'false', 'vote_count.gte': '15', page: String(page),
      }).catch(() => ({ results: [] }))));
      const vistos = new Set();
      return pags.flatMap((d) => d.results || []).filter((m) => m.poster_path && !vistos.has(m.id) && vistos.add(m.id)).map(resumoTMDB);
    });
  }
  if (url.pathname === '/api/buscar') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
    if (q.length < 2) return json([]);
    return comCache(request, ctx, `/api/buscar?q=${encodeURIComponent(q.toLowerCase())}`, 86400, async () => {
      const d = await tmdb(env, 'search/movie', { query: q, include_adult: 'false' });
      return (d.results || []).filter((m) => m.poster_path).slice(0, 24).map(resumoTMDB);
    });
  }
  if (url.pathname === '/api/filme') {
    const id = url.searchParams.get('id') || '';
    if (!/^t\d{1,9}$/.test(id)) return json({ erro: 'filme inválido' }, 400);
    return comCache(request, ctx, `/api/filme?id=${id}`, 604800, async () => resumoTMDB(await tmdb(env, `movie/${id.slice(1)}`)));
  }
  return null;
}

async function rotasPublico(request, env, url, ctx) {
  if (!env.NOTAS) return json({ erro: 'não configurado' }, 500);
  if (!mesmaOrigem(request)) return json({ erro: 'origem não permitida' }, 403);
  const p = url.pathname, m = request.method;

  if (p === '/api/notas' && m === 'GET') return paraDO(request, env, '/lista');
  if (p === '/api/notas' && m === 'POST') {
    let b;
    try { b = await request.json(); } catch { return json({ erro: 'formato inválido' }, 400); }
    const f = String(b?.f ?? '');
    if (/^t\d{1,9}$/.test(f)) {
      const meta = env.TMDB_TOKEN ? await filmeMeta(request, env, ctx, f) : null;
      if (!meta || !meta.t) return json({ erro: 'não achei esse filme' }, 400);
      b.meta = meta;
    }
    return paraDO(request, env, '/votar', { corpo: JSON.stringify(b) });
  }
  if (p === '/api/criticas' && m === 'GET') {
    const f = url.searchParams.get('f') || '';
    if (!/^[a-z0-9-]{1,60}$/.test(f)) return json({ erro: 'filme inválido' }, 400);
    return paraDO(request, env, '/criticas?f=' + f);
  }
  if (p === '/api/previsoes' && m === 'GET') return paraDO(request, env, '/previsoes');
  if (p === '/api/previsoes' && m === 'POST') return paraDO(request, env, '/prever');
  if (p === '/api/favoritos' && m === 'GET') return paraDO(request, env, '/favoritos');
  if (p === '/api/favoritos' && m === 'POST') return paraDO(request, env, '/favoritar');
  if (p === '/api/criticos-contas' && m === 'GET') return paraDO(request, env, '/criticos-contas');
  if (p === '/api/ranking' && m === 'GET') {
    const venc = (await env.DADOS.get('vencedores', { type: 'json', cacheTtl: 60 })) || {};
    return paraDO(request, env, '/ranking', { corpo: JSON.stringify(venc) });
  }
  if (p === '/api/perfil' && m === 'GET') {
    const u = (url.searchParams.get('u') || '').toLowerCase();
    if (!USER_RE.test(u)) return json({ erro: 'perfil não encontrado' }, 404);
    return paraDO(request, env, '/perfil?u=' + encodeURIComponent(u));
  }
  if (p === '/api/img' && m === 'GET') {
    const k = url.searchParams.get('k') || '';
    if (!IMG_KEY_RE.test(k)) return new Response('não encontrado', { status: 404 });
    return paraDO(request, env, '/img?k=' + encodeURIComponent(k));
  }
  if (p === '/api/eu' && m === 'GET') return paraDO(request, env, '/eu');
  const conta = {
    'POST /api/conta/criar': '/criar', 'POST /api/conta/entrar': '/entrar', 'POST /api/conta/sair': '/sair',
    'PATCH /api/conta': '/editar', 'POST /api/conta/senha': '/senha', 'POST /api/conta/excluir': '/excluir',
    'POST /api/conta/recuperar': '/recuperar', 'POST /api/conta/codigo': '/codigo',
    'POST /api/conta/email-confirmar': '/email-confirmar', 'POST /api/conta/email-reenviar': '/email-reenviar',
    'PUT /api/conta/foto': '/img-conta?t=foto', 'DELETE /api/conta/foto': '/img-conta?t=foto',
    'PUT /api/conta/banner': '/img-conta?t=banner', 'DELETE /api/conta/banner': '/img-conta?t=banner',
  }[m + ' ' + p];
  if (conta) {
    const r = await paraDO(request, env, conta);
    if (!['/criar', '/editar', '/email-reenviar'].includes(conta) || !r.ok) return r;
    // o código de confirmação nunca volta pro navegador: o Worker manda por e-mail e tira da resposta
    const body = await r.json();
    const envio = body._envio;
    delete body._envio;
    if (envio && env.RESEND_KEY) body.emailEnviado = await mandarCodigo(env, envio);
    const h = new Headers(r.headers);
    h.delete('content-length');
    return new Response(JSON.stringify(body), { status: r.status, headers: h });
  }

  // Painel (chave do admin)
  if (p.startsWith('/api/adm/') || p === '/api/criticos/foto') {
    if (!(await autorizado(request, env))) return json({ erro: 'chave do painel inválida' }, 401);
    if (p === '/api/adm/noticia-foto' && (m === 'PUT' || m === 'DELETE')) {
      const id = (url.searchParams.get('id') || '').toLowerCase();
      if (!NOT_ID_RE.test(id)) return json({ erro: 'notícia inválida' }, 400);
      return paraDO(request, env, '/img-noticia?id=' + id, { adm: true });
    }
    if (p === '/api/criticos/foto' && m === 'PUT') {
      const id = url.searchParams.get('id') || '';
      if (!/^[a-z0-9]{6,20}$/.test(id)) return json({ erro: 'perfil inválido' }, 400);
      return paraDO(request, env, '/img-perfil?id=' + id, { adm: true });
    }
    if (p === '/api/adm/contas' && m === 'GET') return paraDO(request, env, '/adm/contas?q=' + encodeURIComponent(url.searchParams.get('q') || ''), { adm: true });
    if (p === '/api/adm/conta' && m === 'POST') return paraDO(request, env, '/adm/conta', { adm: true });
    if (p === '/api/adm/criticas' && m === 'GET') return paraDO(request, env, '/adm/criticas', { adm: true });
  }
  return null;
}

// ---------- utilidades do Durable Object ----------
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const aleatorio = (n) => crypto.getRandomValues(new Uint8Array(n));
const novoId = () => [...aleatorio(10)].map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const ITER = 100000;
// código de recuperação: 16 letras e números sem os parecidos (0/O, 1/l), em 4 grupos
const novoCodigo = () => [...aleatorio(16)].map((b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('').replace(/(.{4})(?=.)/g, '$1-');
const novoCodEmail = () => String(100000 + (new DataView(aleatorio(4).buffer).getUint32(0) % 900000));
const hashCodigo = (c) => sha256('r:' + String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));

async function derivar(senha, salt, iter) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return hex(new Uint8Array(bits));
}
function iguais(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const ehJPEG = (u8) => u8.length > 3 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff;
const cookieSessao = (token, maxAge) => `cp_s=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const NOSTORE = { 'cache-control': 'no-store' };
const imgUrl = (k, v) => (v ? `/api/img?k=${encodeURIComponent(k)}&v=${v}` : null);
const fotoDe = (c) => imgUrl(`c:${c.id}:foto`, c.fotov);
const bannerDe = (c) => imgUrl(`c:${c.id}:banner`, c.bannerv);
const autorDe = (c) => ({ user: c.user, nome: c.nome || c.user, foto: fotoDe(c), crit: !!c.crit, critd: c.critd || '' });

export class Notas extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = (this.sql = ctx.storage.sql);
    sql.exec(`CREATE TABLE IF NOT EXISTS votos (filme TEXT NOT NULL, quem TEXT NOT NULL, nota INTEGER NOT NULL, em INTEGER NOT NULL, PRIMARY KEY (filme, quem))`);
    try { sql.exec('ALTER TABLE votos ADD COLUMN texto TEXT'); } catch {}
    sql.exec(`CREATE TABLE IF NOT EXISTS limite (ip TEXT NOT NULL, hora INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (ip, hora))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS contas (id TEXT PRIMARY KEY, user TEXT NOT NULL UNIQUE, nome TEXT, bio TEXT, hash TEXT NOT NULL, salt TEXT NOT NULL, iter INTEGER NOT NULL,
      crit INTEGER NOT NULL DEFAULT 0, critd TEXT, fotov INTEGER NOT NULL DEFAULT 0, bannerv INTEGER NOT NULL DEFAULT 0, favs TEXT, criado INTEGER NOT NULL)`);
    try { sql.exec('ALTER TABLE contas ADD COLUMN rec TEXT'); } catch {}
    // e-mail: obrigatório nas contas novas, só o dono e o painel veem
    try { sql.exec('ALTER TABLE contas ADD COLUMN email TEXT'); } catch {}
    sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS contas_email ON contas(email)');
    for (const col of ['email_ok INTEGER NOT NULL DEFAULT 0', 'ecod TEXT', 'eexp INTEGER', 'etent INTEGER NOT NULL DEFAULT 0']) { try { sql.exec('ALTER TABLE contas ADD COLUMN ' + col); } catch {} }
    sql.exec(`CREATE TABLE IF NOT EXISTS sessoes (th TEXT PRIMARY KEY, conta TEXT NOT NULL, expira INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS imagens (k TEXT PRIMARY KEY, dado BLOB NOT NULL, v INTEGER NOT NULL)`);
    sql.exec(`CREATE TABLE IF NOT EXISTS filmes (id TEXT PRIMARY KEY, t TEXT NOT NULL, o TEXT, y TEXT, img TEXT)`);
    // previsões: cada linha é um nome que a pessoa pôs nos indicados (tipo i) ou escolheu como vencedor (tipo v, que também conta como indicado)
    sql.exec(`CREATE TABLE IF NOT EXISTS previsoes (premio TEXT NOT NULL, quem TEXT NOT NULL, cat TEXT NOT NULL, escolha TEXT NOT NULL, tipo TEXT NOT NULL, em INTEGER NOT NULL, PRIMARY KEY (premio, quem, cat, escolha))`);
    try { sql.exec('ALTER TABLE previsoes ADD COLUMN pos INTEGER NOT NULL DEFAULT 0'); } catch {}
    sql.exec(`CREATE TABLE IF NOT EXISTS favoritos (quem TEXT NOT NULL, cat TEXT NOT NULL, escolha TEXT NOT NULL, ref TEXT, em INTEGER NOT NULL, PRIMARY KEY (quem, cat))`);
    try { sql.exec('ALTER TABLE favoritos ADD COLUMN info TEXT'); } catch {}
    // favoritos do ano como uma cédula: até 10 em Filme, 5 nas outras, e um vencedor
    sql.exec(`CREATE TABLE IF NOT EXISTS favs (quem TEXT NOT NULL, cat TEXT NOT NULL, pos INTEGER NOT NULL, escolha TEXT NOT NULL, ref TEXT, info TEXT, img TEXT, venc INTEGER NOT NULL DEFAULT 0, em INTEGER NOT NULL, PRIMARY KEY (quem, cat, pos))`);
    sql.exec(`CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)`);
    if (!this.um("SELECT v FROM meta WHERE k = 'favs1'")) {
      sql.exec('INSERT OR IGNORE INTO favs (quem, cat, pos, escolha, ref, info, venc, em) SELECT quem, cat, 0, escolha, ref, info, 1, em FROM favoritos');
      sql.exec("INSERT INTO meta (k, v) VALUES ('favs1', '1')");
    }
  }

  um(q, ...a) { return [...this.sql.exec(q, ...a)][0]; }
  todos(q, ...a) { return [...this.sql.exec(q, ...a)]; }

  // limite por janela de uma hora; devolve true se ainda pode
  pode(chave, max) {
    const hora = Math.floor(Date.now() / 3600000);
    this.sql.exec('DELETE FROM limite WHERE hora < ?', hora - 1);
    const lim = this.um('SELECT n FROM limite WHERE ip = ? AND hora = ?', chave, hora);
    if (lim && lim.n >= max) return false;
    this.sql.exec('INSERT INTO limite (ip, hora, n) VALUES (?, ?, 1) ON CONFLICT(ip, hora) DO UPDATE SET n = n + 1', chave, hora);
    return true;
  }

  async contaDaSessao(request) {
    const s = request.headers.get('x-s');
    if (!s) return null;
    const th = await sha256('s:' + s);
    const r = this.um('SELECT c.* FROM sessoes s JOIN contas c ON c.id = s.conta WHERE s.th = ? AND s.expira > ?', th, Date.now());
    return r || null;
  }

  async novaSessao(contaId) {
    const token = b64url(aleatorio(32));
    const dias = 90;
    this.sql.exec('DELETE FROM sessoes WHERE expira < ?', Date.now());
    this.sql.exec('INSERT INTO sessoes (th, conta, expira) VALUES (?, ?, ?)', await sha256('s:' + token), contaId, Date.now() + dias * 86400000);
    return cookieSessao(token, dias * 86400);
  }

  favsDe(quem) {
    const out = {};
    for (const r of this.todos('SELECT cat, pos, escolha, ref, info, img, venc, em FROM favs WHERE quem = ? ORDER BY cat, pos', quem)) {
      const x = (out[r.cat] ||= { i: [], v: -1, e: 0 });
      const it = { t: r.escolha };
      if (r.ref) it.r = r.ref;
      if (r.info) it.s = r.info;
      if (r.img) it.img = r.img;
      if (r.venc) x.v = x.i.length;
      x.i.push(it);
      if (r.em > x.e) x.e = r.em;
    }
    return out;
  }

  fm(ids) {
    const out = {};
    const lista = [...new Set(ids.filter((i) => /^t\d+$/.test(i)))];
    for (let i = 0; i < lista.length; i += 90) {
      const parte = lista.slice(i, i + 90);
      for (const r of this.todos(`SELECT * FROM filmes WHERE id IN (${parte.map(() => '?').join(',')})`, ...parte)) out[r.id] = { t: r.t, o: r.o, y: r.y, img: r.img };
    }
    return out;
  }

  resumo(filme) {
    const base = 'SELECT filme, AVG(nota) AS m, COUNT(*) AS n, SUM(CASE WHEN texto IS NOT NULL AND texto <> \'\' THEN 1 ELSE 0 END) AS t FROM votos';
    const q = filme ? this.sql.exec(base + ' WHERE filme = ? GROUP BY filme', filme) : this.sql.exec(base + ' GROUP BY filme');
    const out = {};
    for (const r of q) out[r.filme] = [Math.round(r.m * 10) / 10, r.n, r.t || 0];
    return out;
  }

  meusDados(c) {
    const notas = {}, criticas = {}, previsoes = {};
    for (const r of this.todos('SELECT filme, nota, texto FROM votos WHERE quem = ?', 'c:' + c.id)) {
      notas[r.filme] = r.nota;
      if (r.texto) criticas[r.filme] = r.texto;
    }
    for (const r of this.todos('SELECT premio, cat, escolha, tipo, em FROM previsoes WHERE quem = ? ORDER BY premio, cat, pos, em', 'c:' + c.id)) {
      const x = ((previsoes[r.premio] ||= {})[r.cat] ||= { i: [], v: '', e: 0 });
      x.i.push(r.escolha);
      if (r.tipo === 'v') x.v = r.escolha;
      if (r.em > x.e) x.e = r.em;
    }
    const favoritos = this.favsDe('c:' + c.id);
    let favs = [];
    try { favs = JSON.parse(c.favs || '[]'); } catch {}
    return { temCodigo: !!c.rec, email: c.email || '', emailOk: !!c.email_ok, user: c.user, nome: c.nome || '', bio: c.bio || '', crit: !!c.crit, critd: c.critd || '', foto: fotoDe(c), banner: bannerDe(c), favs, desde: c.criado, notas, criticas, previsoes, favoritos, fm: this.fm(Object.keys(notas)) };
  }

  // conta nova com e-mail ainda não confirmado (só vale quando o envio de e-mail está ligado)
  restrito(c, request) {
    return !!(c && c.email && !c.email_ok && request.headers.get('x-mail') === '1');
  }

  async codigoEmail(c) {
    const cod = novoCodEmail();
    this.sql.exec('UPDATE contas SET ecod = ?, eexp = ?, etent = 0 WHERE id = ?', await sha256('e:' + cod), Date.now() + 30 * 60000, c.id);
    return { para: c.email, codigo: cod, nome: c.nome || c.user };
  }

  apagarConta(id) {
    this.sql.exec('DELETE FROM sessoes WHERE conta = ?', id);
    this.sql.exec('DELETE FROM imagens WHERE k = ? OR k = ?', `c:${id}:foto`, `c:${id}:banner`);
    this.sql.exec('DELETE FROM votos WHERE quem = ?', 'c:' + id);
    this.sql.exec('DELETE FROM previsoes WHERE quem = ?', 'c:' + id);
    this.sql.exec('DELETE FROM favoritos WHERE quem = ?', 'c:' + id);
    this.sql.exec('DELETE FROM favs WHERE quem = ?', 'c:' + id);
    this.sql.exec('DELETE FROM contas WHERE id = ?', id);
  }

  async fetch(request) {
    try {
      return await this.rota(request);
    } catch (e) {
      return json({ erro: 'deu um erro aqui, tenta de novo' }, 500);
    }
  }

  async corpoJSON(request) {
    try { return (await request.json()) || {}; } catch { return {}; }
  }

  async rota(request) {
    const url = new URL(request.url);
    const p = url.pathname, m = request.method;
    const ip = request.headers.get('x-ip') || 'local';
    const adm = request.headers.get('x-adm') === '1';
    if (p === '/lim' && m === 'POST') {
      const b = await this.corpoJSON(request);
      return json({ ok: this.pode(String(b.k || '').slice(0, 120), Math.max(1, Math.min(1000, +b.n || 1))) });
    }

    // ---------- notas e críticas ----------
    if (p === '/lista') {
      const r = this.resumo();
      return json({ notas: r, fm: this.fm(Object.keys(r)) }, 200, { 'cache-control': 'public, max-age=15' });
    }
    if (p === '/votar') {
      const b = await this.corpoJSON(request);
      const f = String(b.f ?? ''), u = String(b.u ?? ''), n = Number(b.n);
      if (!/^[a-z0-9-]{1,60}$/.test(f)) return json({ erro: 'filme inválido' }, 400);
      if (!Number.isInteger(n) || n < 1 || n > 10) return json({ erro: 'a nota vai de 1 a 10' }, 400);
      const c = await this.contaDaSessao(request);
      if (!c && !/^[A-Za-z0-9-]{12,64}$/.test(u)) return json({ erro: 'aparelho inválido' }, 400);
      if (b.meta && /^t\d{1,9}$/.test(f)) this.sql.exec('INSERT INTO filmes (id, t, o, y, img) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET t = excluded.t, o = excluded.o, y = excluded.y, img = excluded.img', f, txt(b.meta.t, 160), txt(b.meta.o, 160), txt(b.meta.y, 4), IMG_TMDB_RE.test(b.meta.img || '') ? b.meta.img : '');
      if (!this.pode('n:' + ip, 60)) return json({ erro: 'muitas notas seguidas, tenta daqui a pouco' }, 429);
      const aparelho = /^[A-Za-z0-9-]{12,64}$/.test(u) ? await sha256('v:' + u) : null;
      if (c) {
        // com conta, a nota fica na conta; a nota anônima deste aparelho sai pra não contar duas vezes
        if (aparelho) this.sql.exec('DELETE FROM votos WHERE filme = ? AND quem = ?', f, aparelho);
        const atual = this.um('SELECT texto FROM votos WHERE filme = ? AND quem = ?', f, 'c:' + c.id);
        let texto = atual ? atual.texto : null;
        if (b.t !== undefined) texto = txt(b.t, 3000) || null;
        if (texto && texto !== (atual ? atual.texto : null) && this.restrito(c, request)) return json({ erro: 'confirme seu e-mail na aba Conta pra publicar críticas' }, 403);
        this.sql.exec('INSERT INTO votos (filme, quem, nota, em, texto) VALUES (?, ?, ?, ?, ?) ON CONFLICT(filme, quem) DO UPDATE SET nota = excluded.nota, em = excluded.em, texto = excluded.texto', f, 'c:' + c.id, n, Date.now(), texto);
      } else {
        if (b.t) return json({ erro: 'entre na sua conta pra escrever uma crítica' }, 401);
        this.sql.exec('INSERT INTO votos (filme, quem, nota, em) VALUES (?, ?, ?, ?) ON CONFLICT(filme, quem) DO UPDATE SET nota = excluded.nota, em = excluded.em', f, aparelho, n, Date.now());
      }
      return json({ ok: true, filme: f, nota: this.resumo(f)[f] || null });
    }
    if (p === '/criticas') {
      const f = url.searchParams.get('f');
      const rows = this.todos(`SELECT v.nota, v.texto, v.em, c.* FROM votos v JOIN contas c ON v.quem = 'c:' || c.id
        WHERE v.filme = ? AND v.texto IS NOT NULL AND v.texto <> '' ORDER BY c.crit DESC, v.em DESC LIMIT 200`, f);
      return json(rows.map((r) => ({ ...autorDe(r), n: r.nota, t: r.texto, em: r.em })), 200, { 'cache-control': 'public, max-age=20' });
    }

    // ---------- previsões ----------
    if (p === '/previsoes') {
      // pub/crit: { premio: { cat: { q: quem participou, qv: quem escolheu vencedor, o: { nome: [indicações, vitórias] } } } }
      const out = { pub: {}, crit: {}, criticos: {}, n: {} };
      const lado = (cr) => out[cr ? 'crit' : 'pub'];
      for (const r of this.todos('SELECT premio, COUNT(DISTINCT quem) AS n FROM previsoes GROUP BY premio')) out.n[r.premio] = r.n;
      for (const r of this.todos(`SELECT p.premio, p.cat, COALESCE(c.crit, 0) AS cr, COUNT(DISTINCT p.quem) AS q, COUNT(DISTINCT CASE WHEN p.tipo = 'v' THEN p.quem END) AS qv
        FROM previsoes p LEFT JOIN contas c ON p.quem = 'c:' || c.id GROUP BY p.premio, p.cat, cr`)) ((lado(r.cr)[r.premio] ||= {})[r.cat] = { q: r.q, qv: r.qv, o: {} });
      for (const r of this.todos(`SELECT p.premio, p.cat, p.escolha, COALESCE(c.crit, 0) AS cr, COUNT(*) AS ni, SUM(CASE WHEN p.tipo = 'v' THEN 1 ELSE 0 END) AS nv
        FROM previsoes p LEFT JOIN contas c ON p.quem = 'c:' || c.id GROUP BY p.premio, p.cat, p.escolha, cr`)) {
        const x = lado(r.cr)[r.premio]?.[r.cat];
        if (x) x.o[r.escolha] = [r.ni, r.nv];
      }
      // em que posição cada nome foi colocado (1º, 2º, 3º...), pro gráfico da ficha
      for (const r of this.todos(`SELECT p.premio, p.cat, p.escolha, p.pos, COALESCE(c.crit, 0) AS cr, COUNT(*) AS n FROM previsoes p
        LEFT JOIN contas c ON p.quem = 'c:' || c.id WHERE p.pos < 15 GROUP BY p.premio, p.cat, p.escolha, p.pos, cr`)) {
        const x = lado(r.cr)[r.premio]?.[r.cat]?.o?.[r.escolha];
        if (x) { const d = (x[2] ||= []); while (d.length <= r.pos) d.push(0); d[r.pos] += r.n; }
      }
      for (const r of this.todos(`SELECT DISTINCT p.premio, c.* FROM previsoes p JOIN contas c ON p.quem = 'c:' || c.id WHERE c.crit = 1`)) (out.criticos[r.premio] ||= []).push(autorDe(r));
      return json(out, 200, { 'cache-control': 'public, max-age=20' });
    }
    if (p === '/prever') {
      const b = await this.corpoJSON(request);
      const premio = String(b.p ?? '');
      if (!PRAZOS[premio]) return json({ erro: 'premiação inválida' }, 400);
      if (Date.now() >= Date.parse(PRAZOS[premio])) return json({ erro: 'as previsões dessa premiação já fecharam' }, 409);
      const e = b.e && typeof b.e === 'object' ? b.e : {};
      // e: { cat: { i: [indicados], v: vencedor } }
      const linhas = [];
      for (const [cat, x] of Object.entries(e).slice(0, 40)) {
        if (!/^[a-z_]{2,30}$/.test(cat) || !x || typeof x !== 'object') continue;
        const v = txt(x.v, 120);
        const ind = [...new Set((Array.isArray(x.i) ? x.i : []).slice(0, 12).map((s) => txt(s, 120)).filter(Boolean))];
        if (v && !ind.includes(v)) ind.push(v);
        for (const [k, s] of ind.entries()) linhas.push([cat, s, s === v ? 'v' : 'i', k]);
      }
      const c = await this.contaDaSessao(request);
      const u = String(b.u ?? '');
      if (!c && !/^[A-Za-z0-9-]{12,64}$/.test(u)) return json({ erro: 'aparelho inválido' }, 400);
      if (!this.pode('p:' + ip, 40)) return json({ erro: 'muitas tentativas seguidas, tenta daqui a pouco' }, 429);
      const aparelho = /^[A-Za-z0-9-]{12,64}$/.test(u) ? await sha256('v:' + u) : null;
      const quem = c ? 'c:' + c.id : aparelho;
      if (c && aparelho) this.sql.exec('DELETE FROM previsoes WHERE premio = ? AND quem = ?', premio, aparelho);
      this.sql.exec('DELETE FROM previsoes WHERE premio = ? AND quem = ?', premio, quem);
      const agora = Date.now();
      for (const [cat, s, tipo, pos] of linhas) this.sql.exec('INSERT OR REPLACE INTO previsoes (premio, quem, cat, escolha, tipo, em, pos) VALUES (?, ?, ?, ?, ?, ?, ?)', premio, quem, cat, s, tipo, agora, pos);
      return json({ ok: true, total: linhas.length, conta: !!c });
    }
    if (p === '/favoritos') {
      // por categoria: q = quem votou, qv = quem escolheu vencedor, o = [[nome, indicações, vitórias, ref, info, img]]
      const chave = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
      const out = { q: {}, qv: {}, o: {} };
      for (const r of this.todos('SELECT cat, COUNT(DISTINCT quem) AS q, COUNT(DISTINCT CASE WHEN venc = 1 THEN quem END) AS qv FROM favs GROUP BY cat')) { out.q[r.cat] = r.q; out.qv[r.cat] = r.qv; }
      const g = {};
      for (const r of this.todos('SELECT cat, escolha, ref, MAX(info) AS info, MAX(img) AS img, COUNT(*) AS n, SUM(venc) AS v FROM favs GROUP BY cat, escolha, ref')) {
        const k = r.ref || chave(r.escolha);
        const x = ((g[r.cat] ||= {})[k] ||= { n: 0, v: 0, nomes: {}, ref: r.ref || '', info: r.info || '', img: r.img || '' });
        x.n += r.n; x.v += r.v || 0;
        x.nomes[r.escolha] = (x.nomes[r.escolha] || 0) + r.n;
        if (!x.img && r.img) x.img = r.img;
      }
      for (const [cat, m] of Object.entries(g)) {
        out.o[cat] = Object.values(m).sort((a, b) => b.v - a.v || b.n - a.n).slice(0, 15)
          .map((x) => [Object.entries(x.nomes).sort((a, b) => b[1] - a[1])[0][0], x.n, x.v, x.ref, x.info, x.img]);
      }
      return json(out, 200, { 'cache-control': 'public, max-age=20' });
    }
    if (p === '/favoritar') {
      const b = await this.corpoJSON(request);
      const c = await this.contaDaSessao(request);
      const u = String(b.u ?? '');
      if (!c && !/^[A-Za-z0-9-]{12,64}$/.test(u)) return json({ erro: 'aparelho inválido' }, 400);
      if (!this.pode('f:' + ip, 60)) return json({ erro: 'muitas tentativas seguidas, tenta daqui a pouco' }, 429);
      const aparelho = /^[A-Za-z0-9-]{12,64}$/.test(u) ? await sha256('v:' + u) : null;
      const quem = c ? 'c:' + c.id : aparelho;
      if (c && aparelho) this.sql.exec('DELETE FROM favs WHERE quem = ?', aparelho);
      this.sql.exec('DELETE FROM favs WHERE quem = ?', quem);
      const e = b.e && typeof b.e === 'object' ? b.e : {};
      const agora = Date.now();
      let n = 0;
      for (const [cat, x] of Object.entries(e).slice(0, 24)) {
        if (!/^[a-z_]{2,20}$/.test(cat) || !x || typeof x !== 'object' || !Array.isArray(x.i)) continue;
        const max = cat === 'filme' ? 10 : 5;
        const vistos = new Set();
        let pos = 0;
        for (const [k, it] of x.i.slice(0, max).entries()) {
          if (!it || typeof it !== 'object') continue;
          const nome = txt(it.t, 120);
          if (!nome) continue;
          const ref = /^[a-z0-9-]{1,60}$/.test(String(it.r || '')) ? String(it.r) : null;
          const chave = ref || nome.toLowerCase();
          if (vistos.has(chave)) continue;
          vistos.add(chave);
          const img = IMG_TMDB_RE.test(it.img || '') ? it.img : null;
          this.sql.exec('INSERT INTO favs (quem, cat, pos, escolha, ref, info, img, venc, em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', quem, cat, pos++, nome, ref, txt(it.s, 120) || null, img, Number(x.v) === k ? 1 : 0, agora);
          n++;
        }
      }
      return json({ ok: true, total: n, conta: !!c });
    }
    if (p === '/criticos-contas') {
      // contas verificadas como crítico e as críticas que escreveram no site
      const contas = this.todos('SELECT * FROM contas WHERE crit = 1 ORDER BY criado');
      const criticas = this.todos(`SELECT v.filme, v.nota, v.texto, v.em, c.user FROM votos v JOIN contas c ON v.quem = 'c:' || c.id
        WHERE c.crit = 1 AND v.texto IS NOT NULL AND v.texto <> '' ORDER BY v.em DESC LIMIT 500`);
      return json({ contas: contas.map(autorDe), criticas: criticas.map((r) => ({ user: r.user, f: r.filme, n: r.nota, t: r.texto, em: r.em })), fm: this.fm(criticas.map((r) => r.filme)) }, 200, { 'cache-control': 'public, max-age=20' });
    }
    if (p === '/ranking') {
      const venc = await this.corpoJSON(request);
      const contas = new Map(this.todos('SELECT * FROM contas').map((c) => [c.id, c]));
      const placar = new Map();
      let possivel = 0;
      for (const cats of Object.values(venc)) possivel += Object.keys(cats || {}).length;
      if (possivel) {
        for (const r of this.todos(`SELECT quem, premio, cat, escolha FROM previsoes WHERE quem LIKE 'c:%' AND tipo = 'v'`)) {
          const v = venc[r.premio] && venc[r.premio][r.cat];
          if (!v) continue;
          const id = r.quem.slice(2);
          const x = placar.get(id) || { n: 0, tot: 0 };
          x.tot++;
          if (v === r.escolha) x.n++;
          placar.set(id, x);
        }
      }
      const acertos = [...placar.entries()].filter(([id]) => contas.has(id)).map(([id, x]) => ({ ...autorDe(contas.get(id)), n: x.n, tot: x.tot }))
        .sort((a, b) => b.n - a.n || a.tot - b.tot || a.nome.localeCompare(b.nome)).slice(0, 50);
      const criticas = this.todos(`SELECT c.*, COUNT(*) AS n FROM votos v JOIN contas c ON v.quem = 'c:' || c.id
        WHERE v.texto IS NOT NULL AND v.texto <> '' GROUP BY c.id ORDER BY n DESC, MAX(v.em) DESC LIMIT 50`).map((r) => ({ ...autorDe(r), n: r.n }));
      return json({ acertos, criticas, possivel }, 200, { 'cache-control': 'public, max-age=60' });
    }

    // ---------- imagens ----------
    if (p === '/img') {
      const r = this.um('SELECT dado, v FROM imagens WHERE k = ?', url.searchParams.get('k'));
      if (!r) return new Response('não encontrado', { status: 404 });
      return new Response(r.dado, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    }

    // ---------- perfil público ----------
    if (p === '/perfil') {
      const c = this.um('SELECT * FROM contas WHERE user = ?', url.searchParams.get('u'));
      if (!c) return json({ erro: 'perfil não encontrado' }, 404, { 'cache-control': 'public, max-age=10' });
      const d = this.meusDados(c);
      const notas = this.todos('SELECT filme, nota, texto, em FROM votos WHERE quem = ? ORDER BY em DESC', 'c:' + c.id);
      return json({
        user: d.user, nome: d.nome || d.user, bio: d.bio, crit: d.crit, critd: d.critd, foto: d.foto, banner: d.banner, favs: d.favs, desde: d.desde,
        notas: notas.map((r) => ({ f: r.filme, n: r.nota, em: r.em, ...(r.texto ? { t: r.texto } : {}) })),
        previsoes: d.previsoes, favoritos: d.favoritos, fm: this.fm(notas.map((r) => r.filme)),
      }, 200, NOSTORE);
    }

    // ---------- minha conta ----------
    if (p === '/eu') {
      const c = await this.contaDaSessao(request);
      return json({ conta: c ? { ...this.meusDados(c), mailAtivo: request.headers.get('x-mail') === '1' } : null }, 200, NOSTORE);
    }
    if (p === '/criar') {
      const b = await this.corpoJSON(request);
      const user = String(b.user ?? '').trim().toLowerCase().replace(/^@/, '');
      const senha = String(b.senha ?? '');
      const nome = txt(b.nome, 40);
      const email = limpaEmail(b.email);
      if (!EMAIL_RE.test(email)) return json({ erro: 'coloque um e-mail válido' }, 400);
      if (this.um('SELECT id FROM contas WHERE email = ?', email)) return json({ erro: 'esse e-mail já tem uma conta. Entre com ela' }, 409);
      if (!USER_RE.test(user)) return json({ erro: 'o usuário precisa ter de 3 a 20 letras, números, ponto ou _' }, 400);
      if (RESERVADOS.has(user)) return json({ erro: 'esse usuário não está disponível' }, 409);
      if (senha.length < 8) return json({ erro: 'a senha precisa ter pelo menos 8 caracteres' }, 400);
      if (senha.length > 200) return json({ erro: 'senha longa demais' }, 400);
      if (this.um('SELECT id FROM contas WHERE user = ?', user)) return json({ erro: 'esse usuário já existe' }, 409);
      if (!this.pode('c:' + ip, 8)) return json({ erro: 'muitas contas criadas daqui, tenta mais tarde' }, 429);
      const salt = aleatorio(16);
      const id = novoId();
      const codigo = novoCodigo();
      this.sql.exec('INSERT INTO contas (id, user, nome, hash, salt, iter, criado, rec, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', id, user, nome || null, await derivar(senha, salt, ITER), hex(salt), ITER, Date.now(), await hashCodigo(codigo), email);
      const c = this.um('SELECT * FROM contas WHERE id = ?', id);
      const _envio = await this.codigoEmail(c);
      return json({ ok: true, conta: { ...this.meusDados(c), mailAtivo: request.headers.get('x-mail') === '1' }, codigo, _envio }, 200, { ...NOSTORE, 'set-cookie': await this.novaSessao(id) });
    }
    if (p === '/entrar') {
      const b = await this.corpoJSON(request);
      const user = String(b.user ?? '').trim().toLowerCase().replace(/^@/, '');
      const senha = String(b.senha ?? '');
      if (!this.pode('e:' + ip, 30) || !this.pode('u:' + user, 12)) return json({ erro: 'muitas tentativas, espera um pouco e tenta de novo' }, 429);
      const c = USER_RE.test(user) ? this.um('SELECT * FROM contas WHERE user = ?', user) : null;
      const salt = c ? fromHex(c.salt) : aleatorio(16);
      const h = await derivar(senha.slice(0, 200), salt, c ? c.iter : ITER);
      if (!c || !iguais(h, c.hash)) return json({ erro: 'usuário ou senha errados' }, 401);
      return json({ ok: true, conta: this.meusDados(c) }, 200, { ...NOSTORE, 'set-cookie': await this.novaSessao(c.id) });
    }
    if (p === '/recuperar') {
      const b = await this.corpoJSON(request);
      const user = String(b.user ?? '').trim().toLowerCase().replace(/^@/, '');
      if (!this.pode('e:' + ip, 30) || !this.pode('u:' + user, 12)) return json({ erro: 'muitas tentativas, espera um pouco e tenta de novo' }, 429);
      const c = USER_RE.test(user) ? this.um('SELECT * FROM contas WHERE user = ?', user) : null;
      const h = await hashCodigo(b.codigo);
      if (!c || !c.rec || !iguais(h, c.rec)) return json({ erro: 'usuário ou código de recuperação errados' }, 401);
      const nova = String(b.nova ?? '');
      if (nova.length < 8 || nova.length > 200) return json({ erro: 'a senha nova precisa ter pelo menos 8 caracteres' }, 400);
      const salt = aleatorio(16), codigo = novoCodigo();
      this.sql.exec('UPDATE contas SET hash = ?, salt = ?, iter = ?, rec = ? WHERE id = ?', await derivar(nova, salt, ITER), hex(salt), ITER, await hashCodigo(codigo), c.id);
      this.sql.exec('DELETE FROM sessoes WHERE conta = ?', c.id);
      return json({ ok: true, conta: this.meusDados(this.um('SELECT * FROM contas WHERE id = ?', c.id)), codigo }, 200, { ...NOSTORE, 'set-cookie': await this.novaSessao(c.id) });
    }
    if (p === '/sair') {
      const s = request.headers.get('x-s');
      if (s) this.sql.exec('DELETE FROM sessoes WHERE th = ?', await sha256('s:' + s));
      return json({ ok: true }, 200, { ...NOSTORE, 'set-cookie': cookieSessao('', 0) });
    }

    const c = await this.contaDaSessao(request);
    if (['/editar', '/senha', '/excluir', '/img-conta', '/codigo', '/email-confirmar', '/email-reenviar'].includes(p) && !c) return json({ erro: 'entre na sua conta de novo' }, 401, NOSTORE);
    if (p === '/editar') {
      const b = await this.corpoJSON(request);
      const nome = b.nome !== undefined ? txt(b.nome, 40) || null : c.nome;
      const bio = b.bio !== undefined ? txt(b.bio, 300) || null : c.bio;
      let email = c.email;
      if (b.email !== undefined) {
        const e2 = limpaEmail(b.email);
        if (e2 && !EMAIL_RE.test(e2)) return json({ erro: 'coloque um e-mail válido' }, 400);
        if (e2 && this.um('SELECT id FROM contas WHERE email = ? AND id <> ?', e2, c.id)) return json({ erro: 'esse e-mail já está em outra conta' }, 409);
        if (!e2 && c.email) return json({ erro: 'o e-mail não pode ficar em branco' }, 400);
        email = e2 || null;
      }
      const trocouEmail = email !== c.email;
      if (b.bio !== undefined && txt(b.bio, 300) && txt(b.bio, 300) !== (c.bio || '') && this.restrito(c, request) && !trocouEmail) return json({ erro: 'confirme seu e-mail pra escrever a bio' }, 403);
      let favs = c.favs;
      if (Array.isArray(b.favs)) favs = JSON.stringify(b.favs.slice(0, 4).filter((x) => x && /^[a-z0-9-]{1,60}$/.test(String(x.id || ''))).map((x) => ({ id: String(x.id), t: txt(x.t, 120), img: IMG_TMDB_RE.test(x.img || '') ? x.img : '' })));
      this.sql.exec('UPDATE contas SET nome = ?, bio = ?, favs = ?, email = ? WHERE id = ?', nome, bio, favs, email, c.id);
      let _envio;
      if (trocouEmail && email) {
        this.sql.exec('UPDATE contas SET email_ok = 0 WHERE id = ?', c.id);
        _envio = await this.codigoEmail(this.um('SELECT * FROM contas WHERE id = ?', c.id));
      }
      return json({ ok: true, conta: { ...this.meusDados(this.um('SELECT * FROM contas WHERE id = ?', c.id)), mailAtivo: request.headers.get('x-mail') === '1' }, _envio }, 200, NOSTORE);
    }
    if (p === '/senha') {
      const b = await this.corpoJSON(request);
      if (!this.pode('u:' + c.user, 12)) return json({ erro: 'muitas tentativas, espera um pouco' }, 429);
      if (!iguais(await derivar(String(b.atual ?? '').slice(0, 200), fromHex(c.salt), c.iter), c.hash)) return json({ erro: 'a senha atual está errada' }, 401);
      const nova = String(b.nova ?? '');
      if (nova.length < 8 || nova.length > 200) return json({ erro: 'a senha nova precisa ter pelo menos 8 caracteres' }, 400);
      const salt = aleatorio(16);
      this.sql.exec('UPDATE contas SET hash = ?, salt = ?, iter = ? WHERE id = ?', await derivar(nova, salt, ITER), hex(salt), ITER, c.id);
      this.sql.exec('DELETE FROM sessoes WHERE conta = ?', c.id);
      return json({ ok: true }, 200, { ...NOSTORE, 'set-cookie': await this.novaSessao(c.id) });
    }
    if (p === '/email-confirmar') {
      const b = await this.corpoJSON(request);
      if (!c.email) return json({ erro: 'coloque um e-mail primeiro' }, 400);
      if (c.email_ok) return json({ ok: true, conta: this.meusDados(c) }, 200, NOSTORE);
      if (!c.ecod || !c.eexp || Date.now() > c.eexp) return json({ erro: 'o código venceu. Peça outro' }, 410);
      if (c.etent >= 6) return json({ erro: 'muitas tentativas. Peça outro código' }, 429);
      const ok = iguais(await sha256('e:' + String(b.codigo ?? '').replace(/\D/g, '')), c.ecod);
      if (!ok) { this.sql.exec('UPDATE contas SET etent = etent + 1 WHERE id = ?', c.id); return json({ erro: 'código errado' }, 401); }
      this.sql.exec('UPDATE contas SET email_ok = 1, ecod = NULL, eexp = NULL, etent = 0 WHERE id = ?', c.id);
      return json({ ok: true, conta: { ...this.meusDados(this.um('SELECT * FROM contas WHERE id = ?', c.id)), mailAtivo: request.headers.get('x-mail') === '1' } }, 200, NOSTORE);
    }
    if (p === '/email-reenviar') {
      if (!c.email) return json({ erro: 'coloque um e-mail primeiro' }, 400);
      if (c.email_ok) return json({ ok: true }, 200, NOSTORE);
      if (!this.pode('m:' + c.id, 4) || !this.pode('m:' + ip, 10)) return json({ erro: 'já mandamos vários códigos. Espera um pouco' }, 429);
      return json({ ok: true, _envio: await this.codigoEmail(c) }, 200, NOSTORE);
    }
    if (p === '/codigo') {
      const b = await this.corpoJSON(request);
      if (!this.pode('u:' + c.user, 12)) return json({ erro: 'muitas tentativas, espera um pouco' }, 429);
      if (!iguais(await derivar(String(b.senha ?? '').slice(0, 200), fromHex(c.salt), c.iter), c.hash)) return json({ erro: 'senha errada' }, 401);
      const codigo = novoCodigo();
      this.sql.exec('UPDATE contas SET rec = ? WHERE id = ?', await hashCodigo(codigo), c.id);
      return json({ ok: true, codigo }, 200, NOSTORE);
    }
    if (p === '/excluir') {
      const b = await this.corpoJSON(request);
      if (!iguais(await derivar(String(b.senha ?? '').slice(0, 200), fromHex(c.salt), c.iter), c.hash)) return json({ erro: 'senha errada' }, 401);
      this.apagarConta(c.id);
      return json({ ok: true }, 200, { ...NOSTORE, 'set-cookie': cookieSessao('', 0) });
    }
    if (p === '/img-conta') {
      const t = url.searchParams.get('t');
      const col = t === 'foto' ? 'fotov' : 'bannerv';
      const k = `c:${c.id}:${t}`;
      if (m === 'DELETE') {
        this.sql.exec('DELETE FROM imagens WHERE k = ?', k);
        this.sql.exec(`UPDATE contas SET ${col} = 0 WHERE id = ?`, c.id);
      } else {
        const u8 = new Uint8Array(await request.arrayBuffer());
        if (this.restrito(c, request)) return json({ erro: 'confirme seu e-mail na aba Conta pra colocar foto e banner' }, 403);
        if (!ehJPEG(u8)) return json({ erro: 'formato de imagem inválido' }, 400);
        if (u8.length > (t === 'foto' ? 400000 : 900000)) return json({ erro: 'imagem grande demais' }, 413);
        if (!this.pode('i:' + c.id, 30)) return json({ erro: 'muitas trocas seguidas, tenta daqui a pouco' }, 429);
        const v = (c[col] || 0) + 1;
        this.sql.exec('INSERT INTO imagens (k, dado, v) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET dado = excluded.dado, v = excluded.v', k, u8, v);
        this.sql.exec(`UPDATE contas SET ${col} = ? WHERE id = ?`, v, c.id);
      }
      return json({ ok: true, conta: this.meusDados(this.um('SELECT * FROM contas WHERE id = ?', c.id)) }, 200, NOSTORE);
    }

    // ---------- painel ----------
    if (!adm) return json({ erro: 'não encontrado' }, 404);
    if (p === '/img-noticia') {
      if (request.headers.get('x-adm') !== '1') return json({ erro: 'não autorizado' }, 401);
      const k = 'n:' + url.searchParams.get('id');
      if (request.method === 'DELETE') {
        this.sql.exec('DELETE FROM imagens WHERE k = ?', k);
        return json({ ok: true });
      }
      const u8 = new Uint8Array(await request.arrayBuffer());
      if (!ehJPEG(u8)) return json({ erro: 'formato de imagem inválido' }, 400);
      if (u8.length > 900000) return json({ erro: 'imagem grande demais' }, 413);
      const atual = this.um('SELECT v FROM imagens WHERE k = ?', k);
      const v = (atual ? atual.v : 0) + 1;
      this.sql.exec('INSERT INTO imagens (k, dado, v) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET dado = excluded.dado, v = excluded.v', k, u8, v);
      return json({ ok: true, fv: v });
    }
    if (p === '/img-perfil') {
      const id = url.searchParams.get('id');
      const u8 = new Uint8Array(await request.arrayBuffer());
      if (!ehJPEG(u8)) return json({ erro: 'formato de imagem inválido' }, 400);
      if (u8.length > 600000) return json({ erro: 'imagem grande demais' }, 413);
      const atual = this.um('SELECT v FROM imagens WHERE k = ?', 'p:' + id);
      const v = (atual ? atual.v : 0) + 1;
      this.sql.exec('INSERT INTO imagens (k, dado, v) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET dado = excluded.dado, v = excluded.v', 'p:' + id, u8, v);
      return json({ ok: true, fv: v });
    }
    if (p === '/adm/contas') {
      const q = (url.searchParams.get('q') || '').toLowerCase().replace(/^@/, '');
      const rows = q
        ? this.todos(`SELECT * FROM contas WHERE user LIKE ? OR lower(nome) LIKE ? OR email LIKE ? ORDER BY crit DESC, criado DESC LIMIT 100`, `%${q}%`, `%${q}%`, `%${q}%`)
        : this.todos('SELECT * FROM contas ORDER BY criado DESC LIMIT 100');
      const total = this.um('SELECT COUNT(*) AS n FROM contas').n;
      return json({ total, contas: rows.map((c) => ({ ...autorDe(c), email: c.email || '', emailOk: !!c.email_ok, banner: bannerDe(c), bio: c.bio || '', desde: c.criado,
        criticas: this.um(`SELECT COUNT(*) AS n FROM votos WHERE quem = ? AND texto IS NOT NULL AND texto <> ''`, 'c:' + c.id).n })) }, 200, NOSTORE);
    }
    if (p === '/adm/criticas') {
      const rows = this.todos(`SELECT v.filme, v.nota, v.texto, v.em, c.* FROM votos v JOIN contas c ON v.quem = 'c:' || c.id
        WHERE v.texto IS NOT NULL AND v.texto <> '' ORDER BY v.em DESC LIMIT 200`);
      return json({ lista: rows.map((r) => ({ ...autorDe(r), f: r.filme, n: r.nota, t: r.texto, em: r.em })), fm: this.fm(rows.map((r) => r.filme)) }, 200, NOSTORE);
    }
    if (p === '/adm/conta') {
      const b = await this.corpoJSON(request);
      const alvo = this.um('SELECT * FROM contas WHERE user = ?', String(b.user ?? '').toLowerCase());
      if (!alvo) return json({ erro: 'conta não encontrada' }, 404);
      const a = b.acao;
      if (a === 'verificar') this.sql.exec('UPDATE contas SET crit = 1, critd = ? WHERE id = ?', txt(b.critd, 80) || null, alvo.id);
      else if (a === 'desverificar') this.sql.exec('UPDATE contas SET crit = 0, critd = NULL WHERE id = ?', alvo.id);
      else if (a === 'tirarfoto' || a === 'tirarbanner') {
        const t = a === 'tirarfoto' ? 'foto' : 'banner';
        this.sql.exec('DELETE FROM imagens WHERE k = ?', `c:${alvo.id}:${t}`);
        this.sql.exec(`UPDATE contas SET ${t}v = 0 WHERE id = ?`, alvo.id);
      } else if (a === 'tirarbio') this.sql.exec('UPDATE contas SET bio = NULL WHERE id = ?', alvo.id);
      else if (a === 'apagarcritica') this.sql.exec('UPDATE votos SET texto = NULL WHERE quem = ? AND filme = ?', 'c:' + alvo.id, String(b.f ?? ''));
      else if (a === 'novasenha') {
        const senha = [...aleatorio(10)].map((x) => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
        const salt = aleatorio(16);
        this.sql.exec('UPDATE contas SET hash = ?, salt = ?, iter = ? WHERE id = ?', await derivar(senha, salt, ITER), hex(salt), ITER, alvo.id);
        this.sql.exec('DELETE FROM sessoes WHERE conta = ?', alvo.id);
        return json({ ok: true, senha }, 200, NOSTORE);
      } else if (a === 'excluir') this.apagarConta(alvo.id);
      else return json({ erro: 'ação inválida' }, 400);
      return json({ ok: true }, 200, NOSTORE);
    }
    return json({ erro: 'não encontrado' }, 404);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    return comCabecalhos(await rotear(request, env, ctx, url));
  },
};

// cabeçalhos de segurança em tudo que o Worker responde
const CABECALHOS = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'cross-origin-opener-policy': 'same-origin',
};
function comCabecalhos(r) {
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(CABECALHOS)) if (!h.has(k)) h.set(k, v);
  if (!h.has('x-frame-options')) h.set('x-frame-options', 'SAMEORIGIN');
  if ((h.get('content-type') || '').includes('text/html') && !h.has('content-security-policy')) h.set('content-security-policy', "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'");
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h, webSocket: r.webSocket });
}

async function rotear(request, env, ctx, url) {
  {
    if (url.pathname === '/admin.html' || url.pathname === '/admin' || url.pathname === '/admin/') {
      if (!['GET', 'HEAD'].includes(request.method)) return json({ erro: 'método não permitido' }, 405);
      return paginaAdmin(request, env);
    }
    const seg = await rotasSeguranca(request, env, url);
    if (seg) return seg;
    if (url.pathname === '/api/poster' && request.method === 'GET') {
      return poster({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    if (url.pathname === '/api/fotos') return fotos(request, env);
    if (url.pathname === '/api/palpites') return palpites(request, env);
    if (url.pathname === '/api/carreira') return carreira(request, env);
    if (url.pathname === '/api/criticos') return criticos(request, env);
    if (url.pathname === '/api/vencedores') return vencedores(request, env);
    if (url.pathname === '/api/noticias') return noticias(request, env);
    if (url.pathname === '/api/cena' && request.method === 'GET') return cenaFilme(request, env, ctx, url);
    if (url.pathname.startsWith('/n/') && request.method === 'GET') return paginaNoticia(request, env, url);
    if (url.pathname.startsWith('/api/')) {
      const r = (await filmes(request, env, ctx, url)) || (await rotasPublico(request, env, url, ctx));
      if (r) return r;
      return json({ erro: 'não encontrado' }, 404);
    }
    return env.ASSETS.fetch(request);
  }
}
