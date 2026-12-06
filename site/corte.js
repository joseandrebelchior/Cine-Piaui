/* Recorte de fotos do Cine Piauí: arrastar pra posicionar, dois dedos, barra ou rodinha pra dar zoom.
   cortarImagem(arquivo, {w, h, forma, titulo, maxBytes}) devolve um JPEG do tamanho w×h, ou null se a pessoa cancelar. */
(function () {
  const CSS = `
.ct-ov{position:fixed;inset:0;z-index:1000;background:rgba(12,8,6,.84);display:flex;align-items:center;justify-content:center;padding:12px}
.ct-bx{background:#f7f2e9;color:#1b1411;border-radius:10px;padding:16px 16px 14px;width:min(580px,100%);max-height:100%;overflow:auto;font-family:'Roboto Condensed',system-ui,sans-serif;box-sizing:border-box}
.ct-t{margin:0;font:600 22px/1.1 Oswald,'Roboto Condensed',sans-serif;text-transform:uppercase}
.ct-h{margin:4px 0 12px;font-size:15px;line-height:1.35;color:#6d5d50}
.ct-vp{position:relative;margin:0 auto;overflow:hidden;background:#1b1411;touch-action:none;cursor:grab;border-radius:4px;user-select:none;-webkit-user-select:none}
.ct-vp:active{cursor:grabbing}
.ct-vp img{position:absolute;left:0;top:0;max-width:none!important;max-height:none!important;transform-origin:0 0;pointer-events:none;user-select:none;-webkit-user-drag:none}
.ct-vp::after{content:'';position:absolute;inset:0;pointer-events:none}
.ct-circ::after{border-radius:50%;box-shadow:0 0 0 9999px rgba(0,0,0,.5),inset 0 0 0 2px rgba(255,255,255,.7)}
.ct-mold::after{border-radius:18% 3% 40% 3%/14% 3% 32% 3%;box-shadow:0 0 0 9999px rgba(0,0,0,.5),inset 0 0 0 2px rgba(255,255,255,.7)}
.ct-ret::after{box-shadow:inset 0 0 0 2px rgba(255,255,255,.7)}
.ct-zl{display:flex;align-items:center;gap:10px;margin-top:14px;font-size:14px;color:#6d5d50}
.ct-z{flex:1;accent-color:#c8102e;min-height:32px}
.ct-a{display:flex;gap:10px;justify-content:flex-end;margin-top:12px}
.ct-a button{min-height:46px;padding:0 18px;border-radius:4px;font:700 15px 'Roboto Condensed',sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}
.ct-c{background:transparent;border:2px solid #1b1411;color:#1b1411}
.ct-ok{background:#c8102e;border:0;color:#fff}
.ct-ok:disabled{opacity:.5}
.ct-a button:focus-visible,.ct-z:focus-visible{outline:3px solid #c8102e;outline-offset:2px}`;
  let estilo = false;
  const injeta = () => {
    if (estilo) return;
    estilo = true;
    const s = document.createElement('style');
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  window.cortarImagem = function (file, o = {}) {
    const W = o.w || 400, H = o.h || 400, forma = o.forma || 'ret', maxBytes = o.maxBytes || 400000;
    const titulo = o.titulo || 'Ajustar foto';
    return new Promise((resolve, reject) => {
      injeta();
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não consegui abrir essa imagem. Tenta uma foto em JPG ou PNG.')); };
      img.onload = abre;
      img.src = url;

      function abre() {
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const ov = document.createElement('div');
        ov.className = 'ct-ov';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-label', titulo);
        ov.innerHTML = `<div class="ct-bx"><p class="ct-t"></p><p class="ct-h">Arraste a foto pra posicionar. Pra dar zoom, use dois dedos ou a barra.</p>
          <div class="ct-vp ct-${forma}"><img alt=""></div>
          <label class="ct-zl"><span>Zoom</span><input class="ct-z" type="range" min="1" max="5" step="0.01" value="1"></label>
          <div class="ct-a"><button type="button" class="ct-c">Cancelar</button><button type="button" class="ct-ok">Usar foto</button></div></div>`;
        ov.querySelector('.ct-t').textContent = titulo;
        document.body.appendChild(ov);
        const vp = ov.querySelector('.ct-vp'), im = vp.querySelector('img'), z = ov.querySelector('.ct-z'), bx = ov.querySelector('.ct-bx');
        im.src = url;
        let VW, VH, base, s, x, y;

        // a área de recorte sempre tem a proporção final (W×H), cabendo na tela
        function medir() {
          const maxW = bx.clientWidth - 32, maxH = Math.max(180, window.innerHeight * 0.56);
          VW = Math.floor(Math.min(maxW, maxH * W / H));
          VH = Math.round(VW * H / W);
          vp.style.width = VW + 'px';
          vp.style.height = VH + 'px';
          base = Math.max(VW / iw, VH / ih);
        }
        const prender = () => {
          x = Math.min(0, Math.max(VW - iw * s, x));
          y = Math.min(0, Math.max(VH - ih * s, y));
        };
        const pinta = () => {
          im.style.width = iw * s + 'px';
          im.style.height = ih * s + 'px';
          im.style.transform = `translate(${x}px,${y}px)`;
        };
        function zoomPara(ns, cx, cy) {
          ns = Math.max(base, Math.min(base * 5, ns));
          const k = ns / s;
          x = cx - (cx - x) * k;
          y = cy - (cy - y) * k;
          s = ns;
          prender(); pinta();
          z.value = String(s / base);
        }
        medir();
        s = base; x = (VW - iw * s) / 2; y = (VH - ih * s) / 2;
        pinta();

        // arrastar com um dedo, pinça com dois
        const pts = new Map();
        let d0 = 0, s0 = 0;
        const baseline = () => {
          if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; s0 = s; }
        };
        vp.addEventListener('pointerdown', (e) => {
          try { vp.setPointerCapture(e.pointerId); } catch (err) {}
          pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
          baseline();
          e.preventDefault();
        });
        vp.addEventListener('pointermove', (e) => {
          const p = pts.get(e.pointerId);
          if (!p) return;
          const dx = e.clientX - p.x, dy = e.clientY - p.y;
          pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pts.size === 1) { x += dx; y += dy; prender(); pinta(); }
          else if (pts.size === 2) {
            const [a, b] = [...pts.values()];
            const r = vp.getBoundingClientRect();
            zoomPara(s0 * Math.hypot(a.x - b.x, a.y - b.y) / d0, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
          }
        });
        const solta = (e) => { pts.delete(e.pointerId); baseline(); };
        vp.addEventListener('pointerup', solta);
        vp.addEventListener('pointercancel', solta);
        vp.addEventListener('wheel', (e) => {
          e.preventDefault();
          const r = vp.getBoundingClientRect();
          zoomPara(s * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - r.left, e.clientY - r.top);
        }, { passive: false });
        z.addEventListener('input', () => zoomPara(base * parseFloat(z.value), VW / 2, VH / 2));

        const aoRedimensionar = () => {
          const fx = (VW / 2 - x) / (iw * s), fy = (VH / 2 - y) / (ih * s), rel = s / base;
          medir();
          s = base * rel;
          x = VW / 2 - fx * iw * s;
          y = VH / 2 - fy * ih * s;
          prender(); pinta();
        };
        window.addEventListener('resize', aoRedimensionar);
        const tecla = (e) => { if (e.key === 'Escape') fecha(null); };
        document.addEventListener('keydown', tecla);
        const rolagem = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        function fecha(v) {
          window.removeEventListener('resize', aoRedimensionar);
          document.removeEventListener('keydown', tecla);
          document.documentElement.style.overflow = rolagem;
          ov.remove();
          URL.revokeObjectURL(url);
          resolve(v);
        }
        ov.querySelector('.ct-c').addEventListener('click', () => fecha(null));
        const ok = ov.querySelector('.ct-ok');
        ok.addEventListener('click', async () => {
          ok.disabled = true;
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const g = c.getContext('2d');
          g.fillStyle = '#fff';
          g.fillRect(0, 0, W, H);
          g.imageSmoothingQuality = 'high';
          g.drawImage(img, -x / s, -y / s, VW / s, VH / s, 0, 0, W, H);
          for (const q of [0.88, 0.8, 0.7, 0.6, 0.5]) {
            const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
            if (b && b.size <= maxBytes) return fecha(b);
          }
          ok.disabled = false;
          reject(new Error('Essa imagem ficou grande demais. Tenta outra.'));
          fecha(null);
        });
        ok.focus();
      }
    });
  };
})();
