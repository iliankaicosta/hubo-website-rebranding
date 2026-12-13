import { STORES, ADVISERS, PROS, getStore, buildPlan } from './data.js';
import { settings } from './cart.js';

const $ = (id) => document.getElementById(id);
let storeId = settings.getStore();

const pinSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z" fill="currentColor"/><circle cx="12" cy="9" r="2.6" style="fill:var(--color-surface)"/></svg>';

function renderStores() {
  $('map').innerHTML =
    `<svg viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%"><path d="M10 40 C20 20 40 15 60 10 S90 18 92 35 S75 62 50 64 S15 62 10 40z" style="fill:var(--color-surface);stroke:var(--color-line);stroke-width:0.6"/></svg>` +
    STORES.map(
      (s) => `<button class="pin" type="button" data-store="${s.id}" aria-pressed="${s.id === storeId}" aria-label="${s.name}" style="left:${s.x}%;top:${s.y * 1.6 + 20}%">${pinSVG}</button>`,
    ).join('');
  $('store-list').innerHTML = STORES.map(
    (s) => `<li><button class="store-item" type="button" data-store="${s.id}" aria-pressed="${s.id === storeId}"><strong>${s.name}</strong><br><span class="muted">${s.address}, ${s.city} · ${s.hours}</span></button></li>`,
  ).join('');
  const s = getStore(storeId);
  const plan = buildPlan(settings.getAnswers(), storeId);
  const ok = plan.materials.filter((m) => m.inStock).length;
  $('store-detail').innerHTML = `<h3>${s.name}</h3><p>${s.address}, ${s.city}<br>Open: ${s.hours}</p>
<p><span class="badge ${ok === plan.materials.length ? 'badge-ok' : 'badge-warn'}">${ok} van ${plan.materials.length} producten uit je klusplan op voorraad</span></p>
<p><a class="link-block" href="klusplan.html">Bekijk mijn klusplan met deze winkel</a></p>`;
}

$('advisers').innerHTML = ADVISERS.map(
  (a, i) => `<article class="card person"><div class="avatar${i % 2 ? ' red' : ''}" aria-hidden="true">${a.initials}</div>
<h3>${a.name}</h3><p class="muted" style="margin:0">${a.expertise}<br>${getStore(a.store).name}</p>
<button class="btn btn-secondary" type="button" data-appt="${a.id}">Maak een afspraak</button></article>`,
).join('');

$('pros').innerHTML = PROS.map(
  (p) => `<article class="card person"><span class="badge">${p.type}</span><h3>${p.name}</h3><p class="muted" style="margin:0">${p.area}<br>${p.detail}</p>
<button class="btn btn-ghost" type="button" data-pro="${p.id}">Vraag een offerte op mijn plan</button></article>`,
).join('');

document.addEventListener('click', (e) => {
  const st = e.target.closest('[data-store]');
  if (st) {
    storeId = st.dataset.store;
    settings.setStore(storeId);
    renderStores();
    return;
  }
  const appt = e.target.closest('[data-appt]');
  if (appt) {
    const a = ADVISERS.find((x) => x.id === appt.dataset.appt);
    $('appointment').innerHTML = `<div class="confirm"><strong>Afspraak aangevraagd.</strong> ${a.name} contacteert je om een moment te kiezen, in ${getStore(a.store).name}. Je klusplan gaat mee, zodat je niets opnieuw moet uitleggen (voorbeeld).</div>`;
    return;
  }
  const pro = e.target.closest('[data-pro]');
  if (pro) {
    const p = PROS.find((x) => x.id === pro.dataset.pro);
    pro.textContent = `Aanvraag verstuurd naar ${p.name}`;
    pro.disabled = true;
  }
});

$('reserve').addEventListener('click', () => {
  const s = getStore(storeId);
  const plan = buildPlan(settings.getAnswers(), storeId);
  $('reserve-result').innerHTML = `<div class="confirm"><strong>Je klusbox is gereserveerd (voorbeeld).</strong><br>${plan.materials.filter((m) => m.inStock).length} van ${plan.materials.length} producten liggen klaar in ${s.name}${plan.materials.every((m) => m.inStock) ? '' : '; de rest bestellen we voor je bij'}. Je kan ze per fase ophalen of laten leveren.</div>`;
});

renderStores();
