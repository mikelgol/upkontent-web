/* UpKontent: lo poco que se mueve. Sin librerías. */
(() => {
  const d = document, root = d.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ahorro = navigator.connection && navigator.connection.saveData;

  // Cabecera: fondo al bajar y menú del móvil
  const top = d.querySelector('.top');
  const burger = d.querySelector('.burger');
  if (burger) burger.addEventListener('click', () => {
    const abierto = d.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', abierto);
  });
  d.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => {
    d.body.classList.remove('menu-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }));

  // Apariciones: una vez, con escalonado dentro del mismo grupo
  const reveal = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
  d.querySelectorAll('[data-r]').forEach(el => {
    const grupo = el.parentElement ? [...el.parentElement.children].filter(c => c.hasAttribute('data-r')) : [el];
    el.style.setProperty('--d', Math.min(grupo.indexOf(el), 6) * 90 + 'ms');
    reveal.observe(el);
  });

  // Visor: código de tiempo de cámara que corre desde que se abre la página
  const tc = d.querySelector('[data-tc]');
  if (tc) {
    const t0 = performance.now();
    const dos = n => String(n).padStart(2, '0');
    const pinta = () => {
      const f = Math.floor((performance.now() - t0) / 40);
      tc.textContent = `${dos(Math.floor(f / 90000) % 24)}:${dos(Math.floor(f / 1500) % 60)}:${dos(Math.floor(f / 25) % 60)}:${dos(f % 25)}`;
    };
    pinta();
    if (!quieto) setInterval(() => { if (!d.hidden) pinta(); }, 40);
  }

  // Progreso de scroll por sección: --p de 0 a 1
  const pistas = [...d.querySelectorAll('[data-scroll]')];
  const muro = d.querySelector('.wall');
  const contador = d.querySelector('[data-count-scroll]');
  const total = contador ? Number(contador.dataset.countScroll) : 0;
  const fmt = new Intl.NumberFormat('es-ES');
  const say = d.querySelector('.say');
  let palabras = [];
  if (say && !quieto) {
    const parte = (texto, azul) => texto.split(/(\s+)/).map(t => {
      if (!t.trim()) return d.createTextNode(t);
      const s = d.createElement('span'); s.className = azul ? 'w b' : 'w'; s.textContent = t; return s;
    });
    [...say.childNodes].forEach(n => {
      const nuevos = n.nodeType === 3 ? parte(n.textContent, false) : n.nodeName === 'B' ? parte(n.textContent, true) : null;
      if (nuevos) n.replaceWith(...nuevos);
    });
    palabras = [...say.querySelectorAll('.w')];
  }
  const barra = d.querySelector('.steps-side .bar');
  const pasos = d.querySelector('.steps');

  let pedido = false;
  const progreso = (el, modo) => {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    if (modo === 'dentro') return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
    if (modo === 'salida') return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    return Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
  };
  const frame = () => {
    pedido = false;
    if (top) top.classList.toggle('on', scrollY > 12);
    if (quieto) return;
    pistas.forEach(el => el.style.setProperty('--p', progreso(el, el.dataset.scroll).toFixed(4)));
    if (contador && muro) {
      const p = progreso(muro, 'dentro');
      const suave = 1 - Math.pow(1 - Math.min(1, p / .8), 3);
      contador.textContent = fmt.format(Math.round(total * suave / 1000) * 1000);
    }
    if (say) {
      const r = say.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * .9 - r.top) / (r.height + vh * .4)));
      const hasta = Math.round(p * palabras.length);
      palabras.forEach((w, i) => w.classList.toggle('on', i < hasta));
    }
    if (barra && pasos) barra.style.setProperty('--p', progreso(pasos, 'dentro').toFixed(4));
  };
  const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', pide, { passive: true });
  addEventListener('resize', pide);
  frame();

  // Pasos del método: se enciende el que está en el centro
  const vigila = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-40% 0px -40% 0px' });
  d.querySelectorAll('.step').forEach(s => vigila.observe(s));

  // Cifras que cuentan al aparecer
  const cuenta = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cuenta.unobserve(e.target);
    const el = e.target, fin = Number(el.dataset.count), t0 = performance.now(), dur = 1400;
    if (quieto) { el.textContent = fmt.format(fin); return; }
    const paso = t => {
      const k = Math.min(1, (t - t0) / dur), v = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt.format(Math.round(fin * v));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }), { threshold: .5 });
  d.querySelectorAll('[data-count]').forEach(el => cuenta.observe(el));

  // Vídeos en bucle: se cargan y suenan mudos solo cuando se ven
  const bucles = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.src && v.dataset.src) v.src = v.dataset.src;
      v.play().catch(() => {});
    } else v.pause();
  }), { threshold: .25 });
  if (!quieto && !ahorro) d.querySelectorAll('video[data-loop]').forEach(v => bucles.observe(v));

  // Testimonios en vídeo: al pulsar se abren en grande, centrados y con sonido; Esc, la X o fuera del vídeo cierran
  const caja = d.createElement('dialog'); caja.className = 'visor';
  caja.innerHTML = '<button class="visor-x" type="button" aria-label="Cerrar el vídeo">&times;</button><video controls playsinline></video>';
  const pantalla = caja.querySelector('video');
  const cerrar = () => { pantalla.pause(); pantalla.removeAttribute('src'); pantalla.load(); caja.close(); };
  caja.querySelector('.visor-x').addEventListener('click', cerrar);
  caja.addEventListener('click', e => { if (e.target === caja) cerrar(); });
  caja.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
  d.body.appendChild(caja);
  d.querySelectorAll('.vid').forEach(box => {
    const v = box.querySelector('video'), b = box.querySelector('.play');
    if (!v || !b) return;
    b.addEventListener('click', () => {
      const src = v.querySelector('source')?.src || v.src;
      pantalla.src = src; pantalla.poster = v.poster || '';
      caja.showModal(); pantalla.muted = false; pantalla.play().catch(() => {});
    });
  });

  // Servicios: la portada del vídeo sigue al ratón
  const peek = d.querySelector('.peek');
  if (peek && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const img = peek.querySelector('img');
    let x = 0, y = 0, px = 0, py = 0, vivo = false;
    const sigue = () => {
      px += (x - px) * .18; py += (y - py) * .18;
      peek.style.transform = `translate3d(${px + 48}px,${py - 151}px,0)`;
      if (vivo) requestAnimationFrame(sigue);
    };
    d.querySelectorAll('.svcs a').forEach(a => {
      a.addEventListener('pointerenter', ev => {
        if (a.dataset.peek) img.src = a.dataset.peek;
        if (!vivo) { px = ev.clientX; py = ev.clientY; vivo = true; requestAnimationFrame(sigue); }
        peek.classList.add('on');
      });
      a.addEventListener('pointerleave', () => { peek.classList.remove('on'); vivo = false; });
      a.addEventListener('pointermove', ev => { x = ev.clientX; y = ev.clientY; });
    });
  }
  // Reseñas de Google: flechas del carrusel y "Leer más" solo donde el texto no cabe
  d.querySelectorAll('.reviews').forEach(sec => {
    const track = sec.querySelector('.rev-track'), prev = sec.querySelector('.prev'), next = sec.querySelector('.next');
    if (!track) return;
    const paso = () => (track.querySelector('.rev')?.getBoundingClientRect().width || 320) + 16;
    const estado = () => {
      if (prev) prev.disabled = track.scrollLeft < 8;
      if (next) next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
    };
    prev && prev.addEventListener('click', () => track.scrollBy({ left: -paso(), behavior: quieto ? 'auto' : 'smooth' }));
    next && next.addEventListener('click', () => track.scrollBy({ left: paso(), behavior: quieto ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', estado, { passive: true });
    addEventListener('resize', estado);
    estado();
    sec.querySelectorAll('.rev').forEach(rev => {
      const q = rev.querySelector('blockquote'), b = rev.querySelector('.more');
      if (q && b && q.scrollHeight > q.clientHeight + 2) {
        b.hidden = false;
        b.addEventListener('click', () => { const abierta = rev.classList.toggle('open'); b.textContent = abierta ? 'Leer menos' : 'Leer más'; });
      }
    });
  });
})();
