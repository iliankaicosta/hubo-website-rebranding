import { buildPlan, COLORS, LEVELS, eur } from './data.js';
import { settings } from './cart.js';
import { roomSVG } from './room.js';

const STEPS = ['Project', 'Ruimte', 'Stijl', 'Ervaring'];
const saved = settings.getAnswers();
const state = {
  step: 2, // stap 1 (het project) is al gekozen op de home
  method: null,
  width: saved.width ?? 3.5,
  length: saved.length ?? 4,
  color: saved.color ?? 'salie',
  level: saved.level ?? 'beginner',
};
const shown = new Set();

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n).toFixed(1).replace('.', ',');

function persist() {
  settings.setAnswers({ width: state.width, length: state.length, color: state.color, level: state.level });
}

function renderProgress() {
  $('progress').innerHTML = STEPS.map((name, i) => {
    const n = i + 1;
    const st = n < state.step ? 'done' : n === state.step ? 'current' : 'todo';
    return `<li data-state="${st === 'done' ? 'done' : st === 'current' ? 'current' : 'todo'}"${n === state.step ? ' aria-current="step"' : ''}>Stap ${n} van 4<br>${name}</li>`;
  }).join('');
}

function stepHTML() {
  if (state.step === 2) {
    const m = state.method;
    return `<h2 id="step-title" tabindex="-1">Hoe groot is je ruimte?</h2>
<fieldset class="field"><legend>Hoe wil je het doen?</legend>
<div class="choice-row">
  <label class="choice"><input type="radio" name="method" value="maten"${m === 'maten' ? ' checked' : ''}><span>Ik vul de maten in</span></label>
  <label class="choice"><input type="radio" name="method" value="foto"${m === 'foto' ? ' checked' : ''}><span>Ik upload een foto</span></label>
  <label class="choice"><input type="radio" name="method" value="hulp"${m === 'hulp' ? ' checked' : ''}><span>Een adviseur helpt me</span></label>
</div></fieldset>
${
  m === 'maten'
    ? `<div class="field"><label for="width">Breedte</label><div class="range-row"><input id="width" type="range" min="2" max="8" step="0.1" value="${state.width}"><output for="width" id="width-out">${fmt(state.width)} m</output></div></div>
<div class="field"><label for="length">Lengte</label><div class="range-row"><input id="length" type="range" min="2" max="8" step="0.1" value="${state.length}"><output for="length" id="length-out">${fmt(state.length)} m</output></div></div>`
    : m === 'foto'
      ? `<div class="field"><label for="photo">Kies een foto van je kamer</label><input id="photo" type="file" accept="image/*"><p class="muted">Voorbeeld: in dit prototype werken we met standaardmaten en schatten we de rest.</p></div>`
      : m === 'hulp'
        ? `<p>Een adviseur meet samen met jou op, in de winkel of bij je thuis. <a href="winkel.html#adviseurs">Plan een gesprek</a>. Ondertussen rekenen we met standaardmaten.</p>`
        : '<p class="muted">Kies hoe je ons je ruimte wil laten kennen.</p>'
}`;
  }
  if (state.step === 3) {
    return `<h2 id="step-title" tabindex="-1">Welke kleur wordt het?</h2>
<fieldset class="field"><legend>Kleur van de muren</legend><div class="choice-row">${COLORS.map(
      (c) =>
        `<label class="choice"><input type="radio" name="color" value="${c.id}"${c.id === state.color ? ' checked' : ''}><span><i class="swatch" style="background:${c.hex}"></i>${c.name}</span></label>`,
    ).join('')}</div></fieldset>
<p class="muted">Donkere kleuren vragen een voorstrijk. Die zetten we dan automatisch in je plan.</p>`;
  }
  return `<h2 id="step-title" tabindex="-1">Hoeveel ervaring heb je?</h2>
<fieldset class="field"><legend>Zo stemmen we je plan en advies af</legend><div class="choice-row">${LEVELS.map(
    (l) =>
      `<label class="choice"><input type="radio" name="level" value="${l.id}"${l.id === state.level ? ' checked' : ''}><span>${l.name}<small class="muted"> · ${l.hint}</small></span></label>`,
  ).join('')}</div></fieldset>
<p class="muted">Lukt het niet alleen? Je kan op elk moment advies of een vakman vragen.</p>`;
}

function blocks(plan) {
  const out = [];
  if (state.method) {
    out.push({
      id: 'ruimte',
      html: `<h3>Je ruimte</h3><p><strong>${plan.area.toString().replace('.', ',')} m²</strong> muur om te verven, in een kamer van ${fmt(plan.width)} × ${fmt(plan.length)} m.</p>`,
    });
    const top = plan.materials.slice(0, 4).map((m) => `<li><span>${m.qty} × ${m.name}</span><span>${eur(m.lineTotal)}</span></li>`).join('');
    out.push({
      id: 'materiaal',
      html: `<h3>Materiaal</h3><ul class="mini-list">${top}</ul><p class="muted">En nog ${plan.materials.length - 4} producten, alles gekoppeld aan echte voorraad.</p>`,
    });
  }
  if (state.method && state.step >= 3) {
    out.push({
      id: 'prijs',
      red: true,
      html: `<h3>Richtprijs</h3><p><span class="price-big">${eur(plan.priceAfterBenefit)}</span> <span class="price-old">${eur(plan.total)}</span></p><p class="muted">Inclusief projectvoordeel van ${eur(plan.benefit)}.</p>`,
    });
  }
  if (state.method && state.step >= 4) {
    const hours = Math.round((plan.minutes / 60) * 2) / 2;
    out.push({
      id: 'stappen',
      html: `<h3>Stappen en tijd</h3><p><strong>${plan.steps.length} stappen</strong>, samen ongeveer ${String(hours).replace('.', ',')} uur werk, met korte uitlegvideo's.</p><p>${plan.advice}</p>`,
    });
  }
  return out;
}

function renderBlocks() {
  const plan = buildPlan(state, settings.getStore());
  $('plan-blocks').innerHTML = blocks(plan)
    .map((b) => {
      const fresh = !shown.has(b.id);
      shown.add(b.id);
      return `<section class="block${b.red ? ' block-red' : ''}${fresh ? ' is-new' : ''}" data-block="${b.id}">${b.html}</section>`;
    })
    .join('');
}

function canContinue() {
  if (state.step === 2) return Boolean(state.method);
  return true;
}

function render({ focus = false } = {}) {
  renderProgress();
  $('step-card').innerHTML = stepHTML();
  $('room').innerHTML = roomSVG(state);
  renderBlocks();
  $('next').disabled = !canContinue();
  $('next').textContent = state.step === 4 ? 'Toon mijn klusplan' : 'Volgende';
  if (focus) $('step-title')?.focus();
}

function update() {
  $('room').innerHTML = roomSVG(state);
  renderBlocks();
  $('next').disabled = !canContinue();
  persist();
}

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'width' || t.id === 'length') {
    state[t.id] = Number(t.value);
    $(`${t.id}-out`).textContent = `${fmt(t.value)} m`;
    update();
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'method') {
    state.method = t.value;
    render();
    persist();
  } else if (t.name === 'color' || t.name === 'level') {
    state[t.name] = t.value;
    update();
  } else if (t.id === 'photo') {
    update();
  }
});

$('next').addEventListener('click', () => {
  if (!canContinue()) return;
  if (state.step < 4) {
    state.step += 1;
    persist();
    render({ focus: true });
  } else {
    persist();
    window.location.href = 'klusplan.html';
  }
});

$('back').addEventListener('click', () => {
  if (state.step > 2) {
    state.step -= 1;
    render({ focus: true });
  } else {
    window.location.href = 'index.html';
  }
});

render();

// Beschrijving uit de prompt op de home: in dit prototype tonen we ze alleen. Later leest een slimme assistent ze uit.
const note = document.getElementById('prompt-note');
const described = new URLSearchParams(globalThis.location?.search || '').get('beschrijving');
if (note && described && described.trim()) {
  note.textContent = `Jouw project: "${described.trim().slice(0, 300)}". Geef hieronder de maten en je stijl door, dan maken we je plan op maat (in dit prototype gebeurt dat met voorbeelddata).`;
  note.hidden = false;
}
