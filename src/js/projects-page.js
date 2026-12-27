// Page "Mijn projecten" (US-03.8): running and finished jobs of the active profile, plus the visitor's own work.
import { getStoredProfileId, setStoredProfileId } from './profile.js';
import { STATUS, loadProjects, removeProject, saveChange, costOf, totalCost, leftoverText, progressOf, progressBar } from './project-state.js';
import { renameWork } from './plan-store.js';
import { roomPicture } from './room-draft.js';
import { areaLabel, surfaceArea } from './planner-logic.js';
import { showPage } from './show-page.js';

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

  function change(id, values) {
    saveChange(storage, id, values);
    render();
    focusCard(id);
  }
  // After a re-render the button that was pressed is gone: keep keyboard focus on the card.
  function focusCard(id) {
    const node = main.querySelector(`article.project-card[data-project="${id}"]`);
    (node?.querySelector('.project-more summary') ?? node)?.focus();
  }
  let asking = null; // { id, what }: the card that asks something: the reason it is stuck, a new name, or whether to remove it
  const stop = (id) => { asking = null; render(); focusCard(id); };
  const askOn = (id, what, focus) => {
    asking = { id, what };
    render();
    main.querySelector(focus)?.focus();
  };

  const projects = () => loadProjects(data, storage);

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
    cancel.addEventListener('click', () => stop(id));
    return [form, confirm, cancel];
  }

  function nameForm(id, title) {
    const input = el('input', { type: 'text', id: `naam-${id}`, className: 'project-reason-input', value: title, maxLength: 60, autocomplete: 'off' });
    const form = el('form', { className: 'project-stuck-form project-name-form' }, el('label', { htmlFor: input.id }, 'Nieuwe naam'), input,
      el('button', { type: 'submit', className: 'btn-primary' }, 'Bewaar'));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      renameWork(storage, id, input.value); // an empty name changes nothing
      stop(id);
    });
    const cancel = el('button', { type: 'button', className: 'btn-secondary' }, 'Annuleer');
    cancel.addEventListener('click', () => stop(id));
    return [form, cancel];
  }

  function removeQuestion(id, title) {
    const yes = el('button', { type: 'button', className: 'btn-secondary' }, 'Ja, verwijder');
    yes.addEventListener('click', () => {
      asking = null;
      removeProject(storage, id);
      render();
      main.querySelector('h1').focus();
    });
    const no = el('button', { type: 'button', className: 'btn-primary', id: `behoud-${id}` }, 'Behouden');
    no.addEventListener('click', () => stop(id));
    return [el('p', { className: 'project-remove-question' }, `${title} verwijderen, met de kamer en het plan? Dat kan niet ongedaan gemaakt worden.`), no, yes];
  }
  const question = (id, title) => ({ stuck: () => stuckForm(id), name: () => nameForm(id, title), remove: () => removeQuestion(id, title) })[asking.what]();

  // Everything but the main button sits behind "Meer", so a card asks one thing at a time.
  function moreMenu(title, buttons) {
    const summary = el('summary', { className: 'btn-secondary' }, 'Meer');
    summary.setAttribute('aria-label', `Meer, ${title}`);
    const menu = el('details', { className: 'project-more' }, summary, el('div', { className: 'project-more-list' }, ...buttons));
    menu.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      summary.focus();
    });
    return menu;
  }

  function moreActions(item) {
    const { id } = item;
    const act = (text, className, onClick) => {
      const button = el('button', { type: 'button', className }, text);
      button.addEventListener('click', onClick);
      return button;
    };
    const own = item.own ? [
      act('Wijzig de naam', '', () => askOn(id, 'name', `#naam-${id}`)),
      act('Verwijder project', '', () => askOn(id, 'remove', `#behoud-${id}`)),
    ] : [];
    if (item.status === 'afgerond') return [act('Heropen', 'project-reopen', () => change(id, { status: 'lopend', progress: 90, finalCost: undefined })), ...own];
    if (item.status === 'vastgelopen') return [act('Toch weer verder', '', () => change(id, { status: 'lopend', stuckReason: null })), ...own];
    return [
      act('Markeer als afgerond', 'project-finish', () => change(id, { status: 'afgerond', progress: 100, finalCost: costOf(item, data, storage) })),
      act('Meld vastgelopen', '', () => askOn(id, 'stuck', `#reden-${id}`)),
      ...own,
    ];
  }

  // One red button on the page: the first running job; the others get the quiet button.
  function card(item, primary) {
    const { id } = item;
    const job = data.projects.find((p) => p.id === item.projectId);
    const answers = item.draft ?? item.plan;
    let step = 'Plan klaar';
    let label = 'Bekijk mijn klusplan';
    let href = !item.own ? `klusplan.html?voorbeeld=${id}` : item.current ? 'klusplan.html' : `klusplan.html?project=${id}`;
    if (item.status === 'afgerond') {
      step = item.statusLabel ?? 'Afgerond';
      label = 'Bekijk plan opnieuw';
    } else if (item.draft) {
      const { step: stepNumber } = item.draft;
      step = `Planner bezig: stap ${stepNumber} van ${TOTAL_STEPS}`;
      label = 'Hervat';
      href = `klusplanner.html?hervat=${id}#stap-${stepNumber}`;
    }
    const area = areaLabel(job.id, surfaceArea(job.id, answers.width, answers.height, answers.room));
    const [key, statusText] = STATUS[item.status] ?? STATUS.lopend;
    const title = item.title ?? shortName(job.name);
    const progress = progressOf(item);
    const bar = progressBar(document, 'project-bar', `Voortgang ${title}`, progress);
    // A scanned room shows itself, any other job its photo.
    const photo = answers.room ? roomPicture(document, answers.room, `De kamer van ${title}`) : el('img', { className: 'project-photo', src: item.photo ?? job.image.src, alt: `${title}, ${shortName(job.name).toLowerCase()}` });
    if (!answers.room) for (const [name, value] of [['loading', 'lazy'], ['width', '640'], ['height', '480']]) photo.setAttribute(name, value);
    const fact = (className, name, value) => el('div', { className }, el('dt', {}, name), el('dd', {}, value));
    const node = el(
      'article',
      { className: 'project-card' },
      el('div', { className: 'project-photo-wrap' }, el('a', { className: 'project-photo-link', href, tabIndex: -1 }, photo)),
      el('h3', {}, title),
      el('p', { className: 'project-meta' }, `${shortName(job.name)}, ${area}`),
      el('p', { className: 'project-status' }, statusText),
      el('p', { className: 'project-step' }, step),
      el('div', { className: 'project-progress-line' }, el('span', {}, 'Voortgang'), el('strong', { className: 'project-progress-value' }, `${progress}%`)),
      bar,
      el('dl', { className: 'project-facts' }, fact('project-cost', 'Totale kost', totalCost(item, data, storage)), fact('project-leftover', 'Overschot', leftoverText(item))),
      ...(item.status === 'vastgelopen' ? [el('p', { className: 'project-stuck-reason' }, item.stuckReason), el('a', { href: `winkel.html?klus=${job.id}`, className: 'project-help' }, 'Vraag hulp van een expert')] : []),
      el('div', { className: 'project-actions' }, ...(asking?.id === id
        ? question(id, title)
        : [el('a', { href, className: primary ? 'btn-primary' : 'btn-secondary btn-solid' }, label), moreMenu(title, moreActions(item))]))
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
      el('div', { className: 'projects-grid' }, ...items.map((item, i) => card(item, className === 'projects-running' && i === 0)), ...rest)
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
      el('p', {}, 'Kies een profiel om de klussen van Emma, Jeroen of Karim te zien.'),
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
  document.addEventListener('click', (event) => {
    for (const menu of main.querySelectorAll('.project-more[open]')) if (!menu.contains(event.target)) menu.open = false;
  }, { signal: listener.signal });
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
    })
    .finally(() => showPage(document));
}
