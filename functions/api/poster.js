// Busca o pôster de um filme no TMDB.
// Uso: /api/poster?q=The%20Odyssey&y=2026
// A chave fica guardada na Cloudflare como segredo TMDB_TOKEN (nunca no código).

const IMG = 'https://image.tmdb.org/t/p/w500';

function json(body, status, maxAge) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${maxAge}`,
    },
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
  const y = Number((url.searchParams.get('y') || '').replace(/\D/g, '').slice(0, 4)) || 0;

  if (!q) return json({ poster: null, erro: 'faltou o título' }, 400, 60);
  if (!env.TMDB_TOKEN) return json({ poster: null, erro: 'TMDB_TOKEN não configurado na Cloudflare' }, 500, 60);

  // Cache na borda da Cloudflare: cada filme só é procurado uma vez por semana
  const cache = caches.default;
  const key = new Request(`${url.origin}/api/poster?q=${encodeURIComponent(q.toLowerCase())}&y=${y}`);
  const hit = await cache.match(key);
  if (hit) return hit;

  // Procura primeiro pelo ano informado e anos vizinhos, pra não pegar um filme antigo com o mesmo nome
  const tries = y
    ? [{ primary_release_year: y }, { year: y }, { year: y + 1 }, { primary_release_year: y - 1 }]
    : [{}];

  let found = null;
  for (const extra of tries) {
    const p = new URLSearchParams({ query: q, include_adult: 'false', language: 'pt-BR', ...extra });
    const r = await fetch(`https://api.themoviedb.org/3/search/movie?${p}`, {
      headers: { Authorization: `Bearer ${env.TMDB_TOKEN}`, accept: 'application/json' },
    });
    if (r.status === 401) return json({ poster: null, erro: 'TMDB_TOKEN inválido' }, 500, 60);
    if (!r.ok) continue;
    const d = await r.json();
    const m = (d.results || []).find((x) => x.poster_path);
    if (m) {
      found = { poster: IMG + m.poster_path, tmdb: m.id, titulo: m.title, data: m.release_date || null };
      break;
    }
  }

  const res = found
    ? json(found, 200, 604800)
    : json({ poster: null }, 200, 21600);
  context.waitUntil(cache.put(key, res.clone()));
  return res;
}
