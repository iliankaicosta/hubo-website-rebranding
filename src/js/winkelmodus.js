import { buildPlan, getStore, getProduct, ADVISERS, PRODUCTS } from './data.js';
import { settings } from './cart.js';
import { qrSVG } from './qr.js';

const $ = (id) => document.getElementById(id);
const storeId = settings.getStore();
const store = getStore(storeId);
const plan = buildPlan(settings.getAnswers(), storeId);
const list = [...plan.materials].sort((a, b) => a.aisle.localeCompare(b.aisle, 'nl', { numeric: true }));

const TITLES = ['Toon je project aan de expert', 'Vind je producten', 'Controleer je keuze', 'Bevestiging'];
const state = { screen: 1, idx: 0, shared: { visualisatie: true, maten: true, fotos: false }, wrong: false, aiGuess: null, lastResult: null, notice: '' };

const adviser = ADVISERS.find((a) => a.store === storeId) || ADVISERS[0];
const meter = (done, total, label) =>
  `<div><p style="margin:0 0 var(--space-xs)"><strong>${label}</strong></p><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${label}"><span style="width:${(done / total) * 100}%"></span></div></div>`;

const screens = {
  1: () => `<h2 id="t1">${TITLES[0]}</h2>
<div class="qr-big">${qrSVG(plan.id)}</div>
<p class="muted" style="text-align:center;margin:0">Scan met het kluspunt (voorbeeld-QR)</p>
<fieldset><legend><strong>Wat deel je met de expert?</strong></legend>
${[
  ['visualisatie', 'Visualisatie van mijn ruimte'],
  ['maten', `Maten (${plan.width.toFixed(1).replace('.', ',')} × ${plan.length.toFixed(1).replace('.', ',')} m)`],
  ['fotos', "Foto's van mijn kamer"],
]
  .map(
    ([k, label]) =>
      `<label class="check-row"><input type="checkbox" data-share="${k}"${state.shared[k] ? ' checked' : ''}> ${label}</label>`,
  )
  .join('')}
</fieldset>
<div><strong>Mijn vragen voor de expert</strong><ul style="margin:var(--space-xs) 0 0"><li>Welke verf past bij een beginner?</li><li>Heb ik echt een voorstrijk nodig?</li></ul></div>
<button class="btn btn-start" type="button" data-act="expert">Roep een expert</button>
${state.notice ? `<p class="notice notice-ok" role="status">${state.notice}</p>` : ''}
<button class="btn btn-secondary" type="button" data-act="goto-2">Naar mijn producten</button>`,

  2: () => {
    const item = list[state.idx];
    const done = Math.min(state.idx, list.length);
    if (!item)
      return `<h2 id="t2">${TITLES[1]}</h2><p class="notice notice-ok">Alles gevonden en gecontroleerd. Goed gedaan!</p><button class="btn" type="button" data-act="checkout">Reken mijn lijst af</button>${state.notice ? `<p class="notice" role="status">${state.notice}</p>` : ''}`;
    return `<h2 id="t2">${TITLES[1]}</h2>
${meter(done, list.length, `${done} van ${list.length} nagekeken`)}
<ul class="route" aria-label="Looproute">${list
      .map((m, i) => `<li data-state="${i < state.idx ? 'done' : i === state.idx ? 'next' : 'todo'}"><span>${m.qty} × ${m.name}</span><span>${m.aisle.split(',')[0]}</span></li>`)
      .join('')}</ul>
<div class="result"><strong>Volgend product</strong><br>${item.qty} × ${item.name}<br>${item.aisle}<br><span class="badge ${item.stock > 0 ? 'badge-ok' : 'badge-warn'}">${item.stock > 0 ? `${item.stock} op voorraad` : 'Niet in voorraad'}</span></div>
<button class="btn" type="button" data-act="goto-3">Gevonden: controleer</button>
<button class="btn btn-ghost" type="button" data-act="help">Niet gevonden? Vraag hulp</button>
${state.notice ? `<p class="notice notice-ok" role="status">${state.notice}</p>` : ''}`;
  },

  3: () => {
    const item = list[state.idx];
    return `<h2 id="t3">${TITLES[2]}</h2>
<div class="camera" role="img" aria-label="Camerabeeld (voorbeeld)"><span style="position:relative;z-index:1">Richt op de barcode van<br><strong>${item ? item.name : 'je product'}</strong></span></div>
<button class="btn" type="button" data-act="scan">Scan barcode</button>
<button class="btn btn-secondary" type="button" data-act="photo">Neem een foto</button>
${
  state.aiGuess
    ? `<div class="result"><strong>De camera denkt:</strong> ${state.aiGuess.name}.<br>Ik keur nooit zelf goed. Is dit het product dat je in je hand hebt?<div class="stack"><button class="btn btn-small" type="button" data-act="ai-yes">Ja, dat klopt</button><button class="btn btn-small btn-ghost" type="button" data-act="ai-no">Nee, ander product</button></div></div>`
    : ''
}
<button class="btn btn-ghost" type="button" data-act="help">Twijfel? Vraag de expert</button>
<label class="check-row muted"><input type="checkbox" data-act="wrong"${state.wrong ? ' checked' : ''}> Demo: ik pak het verkeerde product</label>
${state.notice ? `<p class="notice notice-ok" role="status">${state.notice}</p>` : ''}`;
  },

  4: () => {
    const item = list[state.idx];
    const r = state.lastResult;
    const inCart = Math.min(state.idx + (r?.ok ? 1 : 0), list.length);
    if (!item || !r) return `<h2 id="t4">${TITLES[3]}</h2><p>Scan eerst een product.</p><button class="btn" type="button" data-act="goto-3">Naar het scannen</button>`;
    const body = r.ok
      ? `<div class="result good"><strong>Klopt met je plan</strong><br>${item.name}<br>Formaat: ${getProduct(item.productId).size} · Aantal: ${item.qty}</div>`
      : `<div class="result bad"><strong>Klopt het niet?</strong><br>Je hebt <em>${r.scanned.name}</em> in je hand, maar in je plan staat <em>${item.name}</em> (${getProduct(item.productId).size}, ${item.qty} stuks).<br><strong>Juiste product:</strong> ${item.aisle}.</div>`;
    return `<h2 id="t4">${TITLES[3]}</h2>${body}
${meter(inCart, list.length, `${inCart} van ${list.length} in je kar`)}
${r.ok ? '<button class="btn" type="button" data-act="next">Naar volgend product</button>' : '<button class="btn" type="button" data-act="goto-3">Opnieuw scannen</button>'}
<button class="btn btn-secondary" type="button" data-act="checkout">Reken mijn lijst af</button>
${state.notice ? `<p class="notice" role="status">${state.notice}</p>` : ''}`;
  },
};

function render({ focus = false } = {}) {
  $('bar-store').textContent = store.name;
  $('tabs').innerHTML = TITLES.map(
    (t, i) => `<li><button type="button" data-tab="${i + 1}"${state.screen === i + 1 ? ' aria-current="step"' : ''}>${i + 1}. ${t}</button></li>`,
  ).join('');
  for (let i = 1; i <= 4; i++) {
    const el = $(`screen-${i}`);
    el.classList.toggle('active', state.screen === i);
    el.innerHTML = state.screen === i ? screens[i]() : '';
  }
  if (focus) document.querySelector('.screen.active h2')?.setAttribute('tabindex', '-1'), document.querySelector('.screen.active h2')?.focus();
}

function go(n) {
  state.screen = n;
  state.notice = '';
  render({ focus: true });
}

function scanResult(forceOk) {
  const expected = list[state.idx];
  let scanned = getProduct(expected.productId);
  let ok = true;
  if (state.wrong && !forceOk) {
    scanned = PRODUCTS.find((p) => p.id !== expected.productId && p.category === scanned.category) || PRODUCTS.find((p) => p.id !== expected.productId);
    ok = false;
  }
  state.lastResult = { ok, scanned };
  state.aiGuess = null;
  go(4);
}

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) return go(Number(tab.dataset.tab));
  const b = e.target.closest('[data-act]');
  if (!b || b.type === 'checkbox') return;
  switch (b.dataset.act) {
    case 'goto-2': go(2); break;
    case 'goto-3': go(3); break;
    case 'expert':
      state.notice = `${adviser.name} komt eraan en ziet alleen wat je deelt.`;
      render();
      break;
    case 'help':
      state.notice = `Hulp onderweg: ${adviser.name} komt naar ${list[state.idx]?.aisle.split(',')[0] ?? 'jou'}.`;
      render();
      break;
    case 'scan': scanResult(false); break;
    case 'photo': {
      const expected = list[state.idx];
      const guess = state.wrong ? PRODUCTS.find((p) => p.id !== expected.productId) : getProduct(expected.productId);
      state.aiGuess = guess;
      render();
      break;
    }
    case 'ai-yes': {
      const expected = list[state.idx];
      state.lastResult = { ok: state.aiGuess.id === expected.productId, scanned: state.aiGuess };
      state.aiGuess = null;
      go(4);
      break;
    }
    case 'ai-no':
      state.aiGuess = null;
      state.notice = 'Geen probleem. Probeer de barcode te scannen of vraag de expert.';
      render();
      break;
    case 'next':
      state.idx += 1;
      state.lastResult = null;
      go(2);
      break;
    case 'checkout':
      state.notice = 'Afrekenen is in dit prototype nog niet uitgewerkt.';
      render();
      break;
    default:
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.share) state.shared[t.dataset.share] = t.checked;
  if (t.dataset.act === 'wrong') state.wrong = t.checked;
});

render();
