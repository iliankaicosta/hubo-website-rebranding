// Planner in the home hero (US-03.9): the start form turns into the klusplanner without leaving the page.
import { initPlanner } from './planner.js';

export function initHeroPlanner({ document, data }) {
  const form = document.querySelector('form.hero-planner');
  // Without projects the form stays a plain GET to klusplanner.html.
  if (!form || !data?.projects?.length) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const klus = form.querySelector('textarea').value.trim();
    const host = document.createElement('div');
    host.className = 'hero-planner-host';
    form.replaceWith(host);
    host.closest('.hero')?.classList.add('is-planning');
    document.querySelector('.hero-advisor')?.setAttribute('hidden', '');
    initPlanner({ document, data, search: klus ? `?klus=${encodeURIComponent(klus)}` : '', container: host });
    document.defaultView.location.hash = '#stap-1';
    host.querySelector('h2')?.focus();
  });
}
