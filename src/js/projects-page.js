// Page "Mijn projecten" (US-03.8): running and finished jobs of the active profile, plus the visitor's own work.
import { findProfile, getStoredProfileId, setStoredProfileId } from './profile.js';
import { loadDraft, loadPlan } from './plan-store.js';
import { buildMaterials } from './planner-logic.js';

const TOTAL_STEPS = 4;
const STATUS = { lopend: ['bezig', 'Bezig'], vastgelopen: ['vastgelopen', 'Vastgelopen'], afgerond: ['afgerond', 'Afgerond'] };
const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;
const shortName = (name) => name.replace(/^Een /, '').replace(/^./, (c) => c.toUpperCase());

// One profile listener per document, also when the page is started again.
const listeners = new WeakMap();

export async function initProjectsPage({ document, data, storage }) {
  const main = document.getElementById('inhoud');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  // Changes the visitor made (finished, stuck), kept per profile on top of the example data.
  const changesKey = () => `hubo-projecten:${getStoredProfileId(storage) ?? 'gast'}`;
  function loadChanges() {
    try {
      return JSON.parse(storage.getItem(changesKey())) ?? {};
    } catch {
      return {};
    }
  }
  function change(id, values) {
    const changes = loadChanges();
    changes[id] = { ...changes[id], ...values };
    try { storage.setItem(changesKey(), JSON.stringify(changes)); } catch { /* storage blocked: the change lasts until the page reloads */ }
    render();
    focusCard(id);
  }
  // After a re-render the button that was pressed is gone: keep keyboard focus on the card.
  function focusCard(id) {
    const node = main.querySelector(`article.project-card[data-project="${id}"]`);
    (node?.querySelector('.project-actions button') ?? node)?.focus();
  }
  let asking = null; // id of the card that asks for a reason

  // Own work replaces the example of the same job; a draft is newer than a plan.
  function projects() {
    const byId = new Map((findProfile(data, getStoredProfileId(storage))?.projects ?? []).map((p) => [p.projectId, p]));
    const plan = loadPlan(storage);
    if (plan) byId.set(plan.project, { projectId: plan.project, status: 'lopend', plan, own: true });
    const draft = loadDraft(storage);
    if (draft) byId.set(draft.project, { projectId: draft.project, status: 'lopend', draft, own: true });
    const changes = loadChanges();
    return [...byId.values()].map((p) => ({ ...p, ...changes[p.projectId] }));
  }

  function totalCost(item, answers) {
    if (typeof item.cost === 'number') return euro(item.cost);
    if (!item.plan || !answers.level) return 'Nog niet berekend';
    return euro(buildMaterials(item.projectId, answers.width, answers.height, data, answers.level).total);
  }

  function leftoverText(item) {
    if (item.leftover?.length) return item.leftover.join(', ');
    return item.status === 'afgerond' ? 'Niets over' : 'Nog niet bekend';
  }

  function stuckForm(id) {
    const input = el('input', { type: 'text', id: `reden-${id}`, className: 'project-reason-input' });
    const form = el('div', { className: 'project-stuck-form' }, el('label', { htmlFor: input.id }, 'Waar loop je op vast?'), input);
    const confirm = el('button', { type: 'button', className: 'btn-primary' }, 'Bevestig');
    confirm.addEventListener('click', () => {
      const reason = input.value.trim();
      if (!reason) {
        if (!form.querySelector('[role="alert"]')) {
          const alert = el('p', { id: `reden-fout-${id}`, className: 'project-reason-error', role: 'alert' }, 'Vul in waar je op vastloopt.');
          form.append(alert);
          input.setAttribute('aria-describedby', alert.id);
        }
        return input.focus();
      }
      asking = null;
      change(id, { status: 'vastgelopen', stuckReason: reason });
    });
    const cancel = el('button', { type: 'button', className: 'btn-secondary' }, 'Annuleer');
    cancel.addEventListener('click', () => { asking = null; render(); focusCard(id); });
    return [form, confirm, cancel];
  }

  function actions(item) {
    const id = item.projectId;
    const act = (text, className, onClick) => {
      const button = el('button', { type: 'button', className }, text);
      button.addEventListener('click', onClick);
      return button;
    };
    if (item.status === 'afgerond') return [act('Heropen', 'btn-secondary project-reopen', () => change(id, { status: 'lopend', progress: 90 }))];
    if (item.status === 'vastgelopen') return [act('Toch weer verder', 'btn-secondary', () => change(id, { status: 'lopend', stuckReason: null }))];
    if (asking === id) return stuckForm(id);
    return [
      act('Markeer als afgerond', 'btn-secondary project-finish', () => change(id, { status: 'afgerond', progress: 100 })),
      act('Meld vastgelopen', 'btn-secondary', () => { asking = id; render(); main.querySelector(`#reden-${id}`)?.focus(); }),
    ];
  }

  function card(item) {
    const id = item.projectId;
    const job = data.projects.find((p) => p.id === id);
    const answers = item.draft ?? item.plan;
    let step = 'Plan klaar';
    let label = 'Bekijk mijn klusplan';
    let href = item.own ? 'klusplan.html' : `klusplan.html?voorbeeld=${id}`;
    const extra = [];
    if (item.status === 'afgerond') {
      step = item.statusLabel ?? 'Afgerond';
      label = 'Bekijk plan opnieuw';
    } else if (item.draft) {
      const { step: stepNumber } = item.draft;
      step = `Planner bezig: stap ${stepNumber} van ${TOTAL_STEPS}`;
      label = 'Hervat';
      href = `klusplanner.html?hervat=${id}#stap-${stepNumber}`;
      const bar = el('div', { className: 'project-progress' }, ...Array.from({ length: TOTAL_STEPS }, (_, i) => el('span', { className: i < stepNumber - 1 ? 'is-done' : '' })));
      bar.setAttribute('aria-hidden', 'true');
      extra.push(bar);
    }
    const area = ((answers.width * answers.height) / 10000).toFixed(1).replace('.', ',');
    const [key, statusText] = STATUS[item.status] ?? STATUS.lopend;
    const title = item.title ?? shortName(job.name);
    const progress = item.status === 'afgerond' ? 100 : Math.min(100, Math.max(0, Number(item.progress) || 0));
    const bar = el('div', { className: 'project-bar' }, el('span', { style: `width: ${progress}%` }));
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', `Voortgang ${title}`);
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', String(progress));
    const photo = el('img', { className: 'project-photo', src: item.photo ?? job.image.src, alt: `Voorbeeldfoto: ${title}, ${shortName(job.name).toLowerCase()}` });
    for (const [name, value] of [['loading', 'lazy'], ['width', '640'], ['height', '480']]) photo.setAttribute(name, value);
    const badge = el('span', { className: 'project-badge' }, 'Voorbeeldfoto');
    badge.setAttribute('aria-hidden', 'true');
    const fact = (className, name, value) => el('div', { className }, el('dt', {}, name), el('dd', {}, value));
    const node = el(
      'article',
      { className: 'project-card' },
      el('div', { className: 'project-photo-wrap' }, photo, badge),
      el('h3', {}, title),
      el('p', { className: 'project-meta' }, `${shortName(job.name)}, ${area} m²`),
      el('p', { className: 'project-status' }, statusText),
      el('p', { className: 'project-step' }, step),
      ...extra,
      el('div', { className: 'project-progress-line' }, el('span', {}, 'Voortgang'), el('strong', { className: 'project-progress-value' }, `${progress}%`)),
      bar,
      el('dl', { className: 'project-facts' }, fact('project-cost', 'Totale kost', totalCost(item, answers)), fact('project-leftover', 'Overschot', leftoverText(item))),
      ...(item.status === 'vastgelopen' ? [el('p', { className: 'project-stuck-reason' }, item.stuckReason), el('a', { href: 'winkel.html', className: 'project-help' }, 'Vraag hulp van een expert')] : []),
      el('div', { className: 'project-actions' }, el('a', { href, className: 'btn-primary' }, label), ...actions(item))
    );
    node.dataset.status = key;
    node.dataset.project = id;
    return node;
  }

  function section(className, title, items, ...rest) {
    return el(
      'section',
      { className: `projects-section ${className}` },
      el('h2', {}, title),
      el('div', { className: 'projects-grid' }, ...items.map(card), ...rest)
    );
  }

  function chooser() {
    const buttons = data.profiles.map((profile) => {
      const button = el('button', { type: 'button', className: 'btn-secondary' }, `Kies ${profile.name}`);
      button.dataset.profile = profile.id;
      return button;
    });
    return el(
      'section',
      { className: 'projects-section projects-choose' },
      el('h2', {}, 'Wie klust er vandaag?'),
      el('p', {}, 'Kies een profiel (demo) om de klussen van Emma, Jeroen of Karim te zien.'),
      el('div', { className: 'projects-profiles' }, ...buttons)
    );
  }

  function render() {
    const all = projects();
    const running = all.filter((p) => p.status !== 'afgerond');
    const done = all.filter((p) => p.status === 'afgerond');
    const newProject = el('a', { href: 'klusplanner.html', className: 'project-new' }, el('strong', {}, '+ Nieuw project'), el('span', {}, 'Beschrijf je klus'));
    main.replaceChildren(
      el('h1', { tabIndex: -1 }, 'Mijn projecten'),
      el('p', {}, 'Hier staan al je klussen: wat loopt en wat klaar is.'),
      ...(getStoredProfileId(storage) ? [] : [chooser()]),
      section('projects-running', 'Lopende klussen', running, newProject),
      section('projects-done', 'Afgeronde projecten', done, ...(done.length ? [] : [el('p', {}, 'Nog geen afgeronde projecten.')]))
    );
  }

  render();
  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  // Header buttons store the profile in their own handler first; the buttons on this page store it here.
  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('button[data-profile]');
    if (!button) return;
    const onPage = main.contains(button);
    if (onPage) {
      setStoredProfileId(storage, button.dataset.profile);
      // Let the header menu show the new name too; its click comes back here and renders.
      const inHeader = document.querySelector(`header button[data-profile="${button.dataset.profile}"]`);
      if (inHeader) inHeader.click();
      else render();
      main.querySelector('h1').focus();
    } else {
      render();
    }
  }, { signal: listener.signal });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="mijn-projecten"]')) {
  let storage = { getItem: () => null, setItem: () => {} };
  try { storage = window.localStorage; } catch { /* storage blocked: only the chooser is shown */ }
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initProjectsPage({ document, data, storage }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Je projecten kunnen nu niet laden. Probeer het later opnieuw of vraag een adviseur.' })
      );
    });
}
