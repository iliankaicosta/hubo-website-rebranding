// HUBO site scripts
document.addEventListener('DOMContentLoaded', () => {
  const search = document.querySelector('form.search');
  if (search) {
    search.addEventListener('submit', (event) => {
      event.preventDefault();
      const status = search.querySelector('[role="status"]');
      const hasText = search.querySelector('input[type="search"]').value.trim() !== '';
      status.textContent = hasText ? 'Zoeken is nog een voorbeeld. Er worden nog geen resultaten getoond.' : '';
    });
  }

  const toggle = document.querySelector('.menu-toggle');
  const menu = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!menu) return;
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
});
