# Cine Piauí: palpites do José Belchior

Site com os meus palpites para a temporada de prêmios 2027 (Critics' Choice, Globo de Ouro, BAFTA, Actor Awards e Oscar).

- `site/` é o site em si (o que vai pro ar).
- `functions/api/poster.js` busca os pôsteres no TMDB. A chave fica na Cloudflare, como segredo `TMDB_TOKEN`.

Hospedagem: Cloudflare Pages, com Build command `exit 0` e Build output directory `site`.

Pôsteres: The Movie Database (TMDB). This product uses the TMDB API but is not endorsed or certified by TMDB.

Também roda como Worker com arquivos estáticos: `wrangler.jsonc` aponta para `site/` e `src/worker.js` atende `/api/poster`. Comando de implantação: `npx wrangler deploy`.

Painel de fotos: `/admin` (precisa da chave do painel, que chega pelo link e fica guardada só no aparelho). As fotos ficam no KV `DADOS`, que a Cloudflare cria sozinha na implantação.
