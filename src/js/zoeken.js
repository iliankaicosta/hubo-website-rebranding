import { searchProducts, STORES, getStore, eur } from './data.js';
import { settings, add } from './cart.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(window.location.search).get('q') || '';
$('main-q').value = q;

$('f-store').innerHTML = STORES.map(
  (s) => `<option value="${s.id}"${s.id === settings.getStore() ? ' selected' : ''}>${s.name}</option>`,
).join('');

function render() {
  const storeId = $('f-store').value;
  settings.setStore(storeId);
  const hits = searchProducts(q, {
    onlyInStock: $('f-stock').checked,
    storeId,
    maxPrice: Number($('f-price').value) || Infinity,
    size: $('f-size').value.trim(),
  });
  const store = getStore(storeId);
  $('results-title').textContent = q
    ? `${hits.length} ${hits.length === 1 ? 'resultaat' : 'resultaten'} voor "${q}"`
    : `${hits.length} producten`;
  $('empty').hidden = hits.length > 0;
  $('results').innerHTML = hits
    .map((p) => {
      const n = p.stock[storeId];
      const stock = n > 0 ? `<span class="badge badge-ok">${n} op voorraad in ${store.city}</span>` : `<span class="badge badge-warn">Niet in voorraad in ${store.city}</span>`;
      return `<li class="product">
  <div class="pic" aria-hidden="true">${p.category.split(' ')[0]}</div>
  <h3>${p.name}</h3>
  <p class="muted" style="margin:0">${p.size}</p>
  <p class="price" style="margin:0">${eur(p.price)}</p>
  <p style="margin:0">${stock}</p>
  <button class="btn" type="button" data-add="${p.id}">In mijn mandje</button>
  <a class="help-link" href="winkel.html#adviseurs">Hulp nodig? Vraag advies</a>
</li>`;
    })
    .join('');
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add]');
  if (!btn) return;
  add(btn.dataset.add);
  btn.textContent = 'Toegevoegd';
  setTimeout(() => {
    btn.textContent = 'In mijn mandje';
  }, 1200);
});

$('filters').addEventListener('input', render);
$('filters').addEventListener('submit', (e) => e.preventDefault());
render();
