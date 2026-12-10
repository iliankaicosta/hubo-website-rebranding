// Fluid, cursor-reactive effects. Everything here is optional decoration:
// without JavaScript (or with animations off) the page still works and looks finished.

export function tiltFromPoint(rect, x, y, max = 8) {
  const nx = (x - (rect.left + rect.width / 2)) / (rect.width / 2);
  const ny = (y - (rect.top + rect.height / 2)) / (rect.height / 2);
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  return { rx: -clamp(ny) * max + 0, ry: clamp(nx) * max + 0 };
}

export function pointInRect(rect, x, y) {
  const pct = (v, size) => Math.max(0, Math.min(100, Math.round((v / size) * 100)));
  return { x: pct(x - rect.left, rect.width), y: pct(y - rect.top, rect.height) };
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function splitWords(text) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => `<span class="word" style="--i:${i}"><span>${esc(w)}</span></span>`)
    .join(' ');
}

const motionOff = (doc) =>
  doc.documentElement.dataset.motion === 'off' ||
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function initEffects(doc = document) {
  const root = doc.documentElement;
  if (motionOff(doc)) return;
  root.classList.add('fx');

  // 1. Scroll reveal
  const targets = [...doc.querySelectorAll('[data-reveal]')];
  if ('IntersectionObserver' in globalThis) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
            // Na de intro mag het element vrij bewegen (tilt/hover), dus de reveal-regel gaat eraf.
            setTimeout(() => e.target.removeAttribute('data-reveal'), 1600);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    targets.forEach((t) => io.observe(t));
  } else targets.forEach((t) => t.classList.add('in'));

  const fine = globalThis.matchMedia?.('(pointer: fine)').matches;
  if (!fine) return;

  // 2. Cursor glow that follows the mouse (one soft light on the whole page)
  const glow = doc.createElement('div');
  glow.className = 'cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(glow);
  let gx = 0;
  let gy = 0;
  let tx = 0;
  let ty = 0;
  let raf = 0;
  const loop = () => {
    gx += (tx - gx) * 0.14;
    gy += (ty - gy) * 0.14;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%)`;
    raf = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  doc.addEventListener('pointermove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    glow.classList.add('on');
    if (!raf) raf = requestAnimationFrame(loop);
    const over = e.target.closest?.('a, button, [data-tilt], input, label');
    glow.classList.toggle('big', Boolean(over));
  });
  doc.addEventListener('pointerleave', () => glow.classList.remove('on'));

  // 3. Spotlight + tilt on cards
  doc.querySelectorAll('[data-spot], [data-tilt], .tile').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const p = pointInRect(r, e.clientX, e.clientY);
      el.style.setProperty('--mx', `${p.x}%`);
      el.style.setProperty('--my', `${p.y}%`);
      if (el.hasAttribute('data-tilt')) {
        const t = tiltFromPoint(r, e.clientX, e.clientY, Number(el.dataset.tilt) || 6);
        el.style.setProperty('--rx', `${t.rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${t.ry.toFixed(2)}deg`);
      }
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });

  // 4. Magnetic buttons
  doc.querySelectorAll('[data-magnet]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.3;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });

  // 5. Hero parallax: floating cards drift with the cursor
  const hero = doc.querySelector('[data-parallax]');
  if (hero) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
      hero.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
    });
  }
}

if (typeof document !== 'undefined' && document.body) initEffects();
