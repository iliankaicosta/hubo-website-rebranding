// "Hoe heet dit project?" (feedback Ilian, 25 Dec): after a scan, with a name to start from. replaces: the project whose
// room you scanned again; then you choose between a new project and a new room in that one.
import { openDialog } from './dialog.js';

export function askProjectName(document, { name, replaces = null, onName, onReplace, onClose = () => {} }) {
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const title = el('h2', { id: 'name-project-title', textContent: 'Hoe heet dit project?' });
  const input = el('input', { id: 'name-project-input', type: 'text', value: name, maxLength: 60, autocomplete: 'off', enterKeyHint: 'done' });
  const save = el('button', { type: 'submit', className: 'btn-primary', textContent: replaces ? 'Bewaar als nieuw project' : 'Bewaar project' });
  const form = el('form', {}, title,
    el('label', { htmlFor: input.id }, 'Naam'), input,
    el('p', { className: 'name-project-note' }, 'Je vindt de kamer, je meubels en je plan terug bij Mijn projecten.'),
    save);
  if (replaces) {
    const replace = el('button', { type: 'button', className: 'btn-secondary', textContent: `Vervang ‘${replaces}’` });
    replace.addEventListener('click', () => {
      onReplace();
      close();
    });
    form.append(replace);
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onName(input.value);
    close();
  });
  const dialog = el('dialog', { className: 'name-project' }, form);
  dialog.setAttribute('aria-labelledby', title.id);
  // Closing it keeps the name that was suggested: the project is already saved.
  const close = openDialog({ document, dialog, focus: input, onClose });
  input.select();
  return close;
}
