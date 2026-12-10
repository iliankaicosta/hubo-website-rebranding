import { buildPlan, STORES, getStore, getProduct, COLORS, eur } from './data.js';
import { settings, addAll } from './cart.js';
import { qrSVG } from './qr.js';

const $ = (id) => document.getElementById(id);
let storeId = settings.getStore();

function otherStore(productId, qty) {
  const p = getProduct(productId);
  return STORES.find((s) => s.id !== storeId && p.stock[s.id] >= qty);
}

function render() {
  const answers = settings.getAnswers();
  const plan = buildPlan(answers, storeId);
  const color = COLORS.find((c) => c.id === plan.color)?.name.toLowerCase() ?? plan.color;
  const hours = Math.round((plan.minutes / 60) * 2) / 2;
  const f = (n) => Number(n).toFixed(1).replace('.', ',');

  $('plan-sub').textContent = `${f(plan.width)} × ${f(plan.length)} m, ${color} muren, ongeveer ${String(hours).replace('.', ',')} uur werk.`;
  $('qr-box').innerHTML = `${qrSVG(plan.id)}<p><strong>Neem je plan mee</strong><br>Scan in de winkel (voorbeeld-QR).</p>`;

  $('lines').innerHTML = `<thead><tr><th>Product</th><th class="num">Aantal</th><th class="num">Prijs</th><th>Voorraad in ${getStore(storeId).city}</th></tr></thead><tbody>${plan.materials
    .map((m) => {
      const alt = m.inStock ? null : otherStore(m.productId, m.qty);
      const badge = m.inStock
        ? `<span class="badge badge-ok">Op voorraad (${m.stock})</span>`
        : `<span class="badge badge-warn">Niet in voorraad</span>${alt ? `<br><small>Wel in ${alt.city}</small>` : ''}`;
      return `<tr><td>${m.name}</td><td class="num">${m.qty}</td><td class="num">${eur(m.lineTotal)}</td><td>${badge}</td></tr>`;
    })
    .join('')}</tbody><tfoot><tr><th colspan="2">Totaal</th><th class="num">${eur(plan.total)}</th><td></td></tr></tfoot>`;

  $('steps').innerHTML = plan.steps
    .map(
      (s, i) => `<li><div><strong>${s.title}</strong> <span class="muted">· ${s.minutes} min</span><br>${s.caption}
<button class="vid" type="button" aria-expanded="false" aria-controls="tr-${i}"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>Bekijk de uitleg (voorbeeld, ondertiteld)</button>
<p class="transcript" id="tr-${i}" hidden>Ondertitel: ${s.caption}</p></div></li>`,
    )
    .join('');

  $('advice').textContent = plan.advice;
  $('price').textContent = eur(plan.priceAfterBenefit);
  $('price-old').textContent = eur(plan.total);
  $('benefit').textContent = `Projectvoordeel ${eur(plan.benefit)}`;
  return plan;
}

function say(text) {
  const el = $('feedback');
  el.textContent = text;
  el.hidden = false;
}

$('store-select').innerHTML = STORES.map(
  (s) => `<option value="${s.id}"${s.id === storeId ? ' selected' : ''}>${s.name}</option>`,
).join('');

$('store-select').addEventListener('change', (e) => {
  storeId = e.target.value;
  settings.setStore(storeId);
  render();
});

document.addEventListener('click', (e) => {
  const vid = e.target.closest('.vid');
  if (vid) {
    const tr = document.getElementById(vid.getAttribute('aria-controls'));
    const open = vid.getAttribute('aria-expanded') !== 'true';
    vid.setAttribute('aria-expanded', String(open));
    tr.hidden = !open;
  }
});

$('add-all').addEventListener('click', () => {
  const plan = buildPlan(settings.getAnswers(), storeId);
  addAll(plan.materials.map((m) => ({ productId: m.productId, qty: m.qty })));
  say(`Klaar: ${plan.materials.length} producten staan in je mandje.`);
});

$('save-price').addEventListener('click', () => {
  const d = new Date(Date.now() + 14 * 86400000);
  say(`Prijs bewaard tot ${d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'long' })} (voorbeeld). Voor echt vastleggen maak je een gratis account.`);
});

render();
