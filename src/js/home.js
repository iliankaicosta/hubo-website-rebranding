import { CATEGORIES, PROJECTS } from './data.js';

const cats = document.getElementById('categories');
if (cats) {
  const promo = `<a class="tile promo" href="zoeken.html?q=verf">Actie op verf<br><small>Tot 20% voordeel (voorbeeld)</small></a>`;
  cats.innerHTML =
    CATEGORIES.map((c) => `<a class="tile" href="zoeken.html?q=${encodeURIComponent(c.query)}">${c.name}</a>`).join('') + promo;
}

const projects = document.getElementById('projects');
if (projects) {
  projects.innerHTML = PROJECTS.map(
    (p) => `<article class="project-card">
  <div class="thumb" aria-hidden="true"><svg viewBox="0 0 24 24" width="48" height="48"><path d="M4 10l8-6 8 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></div>
  <div class="body">
    <h3>${p.title}</h3>
    <p>${p.blurb}</p>
    <div class="meta"><span class="badge">${p.level}</span><span class="badge">${p.time}</span></div>
    ${
      p.ready
        ? `<a class="btn" href="planner.html?project=${p.id}">Maak er mijn plan van</a>`
        : `<button class="btn btn-ghost" type="button" disabled>Binnenkort beschikbaar</button>`
    }
  </div>
</article>`,
  ).join('');
}

const play = document.getElementById('play-video');
const caption = document.getElementById('caption');
if (play && caption) {
  const lines = [
    'Ondertitel: "Vertel maar, wat wil je maken?"',
    'Ondertitel: "Ik wil mijn slaapkamer verven, maar ik weet niet waar ik moet beginnen."',
    'Ondertitel: "Geen probleem. We maken samen een plan met alles erop en eraan."',
  ];
  let i = 0;
  play.addEventListener('click', () => {
    i = (i + 1) % lines.length;
    caption.textContent = lines[i];
    play.setAttribute('aria-pressed', 'true');
  });
}

const prompt = document.getElementById('beschrijving');
document.querySelectorAll('[data-example]').forEach((chip) => {
  chip.addEventListener('click', () => {
    if (!prompt) return;
    prompt.value = chip.dataset.example;
    prompt.focus();
  });
});
