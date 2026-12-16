// Page "Mijn klusplan" (US-03.5): summary of the answers and the material list.
import { buildMaterials } from './planner-logic.js';
import { loadPlan } from './plan-store.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;
const COLUMNS = ['Product', 'Aantal', 'Waar in de winkel', 'Prijs'];

// One profile listener per document, also when the page is started again.
const listeners = new WeakMap();

export async function initKlusplan({ document, data, storage }) {
  const main = document.getElementById('inhoud');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }
  const plannerLink = (label) => el('p', {}, el('a', { href: 'klusplanner.html' }, label));

  function materialRow(line) {
    const stock = line.stock > 0 ? `${line.stock} op voorraad` : 'Niet op voorraad';
    return el(
      'tr',
      {},
      el('td', {}, line.name, ' ', el('span', { className: 'plan-stock' }, stock)),
      el('td', {}, `${line.quantity}×`),
      el('td', {}, `Gang ${line.aisle}, ${line.shelf}`),
      el('td', {}, euro(line.lineTotal))
    );
  }

  function planContent(plan) {
    const project = data.projects.find((p) => p.id === plan.project);
    const { lines, total, areaM2 } = buildMaterials(plan.project, plan.width, plan.height, data);
    const chips = [`${areaM2.toFixed(1).replace('.', ',')} m²`, plan.answer3, plan.answer4, plan.level || 'Beginner'].filter(Boolean);
    return [
      el('h1', {}, `Jouw klusplan: ${project.name.replace(/^Een /, '').toLowerCase()}`),
      el('ul', { className: 'plan-chips' }, ...chips.map((chip) => el('li', {}, chip))),
      el(
        'section',
        { className: 'plan-section' },
        el('h2', {}, '1. Dit heb je nodig'),
        el(
          'table',
          { className: 'plan-materials' },
          el('thead', {}, el('tr', {}, ...COLUMNS.map((name) => el('th', { scope: 'col' }, name)))),
          el('tbody', {}, ...lines.map(materialRow)),
          el('tfoot', {}, el('tr', { className: 'plan-total' }, el('th', { scope: 'row', colSpan: 3 }, 'Totaal'), el('td', {}, euro(total))))
        )
      ),
      plannerLink('Terug naar de klusplanner'),
    ];
  }

  function render() {
    const plan = loadPlan(storage);
    main.replaceChildren(
      ...(plan
        ? planContent(plan)
        : [el('h1', {}, 'Mijn klusplan'), el('p', {}, 'Je hebt nog geen klusplan.'), plannerLink('Maak je klusplan in de klusplanner')])
    );
  }

  render();
  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  // Runs after the profile menu's own handler on the button, so the new profile is already stored.
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('button[data-profile]')) render();
  }, { signal: listener.signal });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="klusplan"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: there is no saved plan */ }
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initKlusplan({ document, data, storage }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Je klusplan kan nu niet laden. Probeer het later opnieuw of vraag een adviseur.' })
      );
    });
}
