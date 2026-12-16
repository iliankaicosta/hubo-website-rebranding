// Page "Mijn projecten" (US-03.8): running and finished jobs of the active profile, plus the visitor's own work.
import { findProfile, getStoredProfileId, setStoredProfileId } from './profile.js';
import { loadDraft, loadPlan } from './plan-store.js';

const TOTAL_STEPS = 4;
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

  // Own work replaces the example of the same job; a draft is newer than a plan.
  function projects() {
    const byId = new Map((findProfile(data, getStoredProfileId(storage))?.projects ?? []).map((p) => [p.projectId, p]));
    const plan = loadPlan(storage);
    if (plan) byId.set(plan.project, { projectId: plan.project, status: 'lopend', plan, own: true });
    const draft = loadDraft(storage);
    if (draft) byId.set(draft.project, { projectId: draft.project, status: 'lopend', draft, own: true });
    return [...byId.values()];
  }

  function card(item) {
    const id = item.projectId;
    const job = data.projects.find((p) => p.id === id);
    const answers = item.draft ?? item.plan;
    let status = 'Plan klaar';
    let label = 'Bekijk mijn klusplan';
    let href = item.own ? 'klusplan.html' : `klusplan.html?voorbeeld=${id}`;
    const extra = [];
    if (item.status === 'afgerond') {
      status = item.statusLabel ?? 'Afgerond';
      label = 'Bekijk plan opnieuw';
    } else if (item.draft) {
      const { step } = item.draft;
      status = `Planner bezig: stap ${step} van ${TOTAL_STEPS}`;
      label = 'Hervat';
      href = `klusplanner.html?hervat=${id}#stap-${step}`;
      const bar = el('div', { className: 'project-progress' }, ...Array.from({ length: TOTAL_STEPS }, (_, i) => el('span', { className: i < step - 1 ? 'is-done' : '' })));
      bar.setAttribute('aria-hidden', 'true');
      extra.push(bar);
    }
    const area = ((answers.width * answers.height) / 10000).toFixed(1).replace('.', ',');
    const node = el(
      'article',
      { className: 'project-card' },
      el('img', { src: job.image.src, alt: job.image.alt }),
      el('h3', {}, item.title ?? shortName(job.name)),
      el('p', { className: 'project-meta' }, `${shortName(job.name)}, ${area} m²`),
      el('p', { className: 'project-status' }, status),
      ...extra,
      el('a', { href, className: 'btn-primary' }, label)
    );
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
