// Fetches the pages of the menu ahead, with their scripts, so going to another page feels instant.
// The browser keeps them in its own cache; the 3D library is too heavy to fetch for nothing.
export async function warmPages(document, get = fetch) {
  const win = document.defaultView;
  if (win.navigator.connection?.saveData) return;
  const here = win.location;
  const done = new Set([here.origin + here.pathname]);
  const fetchOnce = async (address) => {
    const url = new URL(address, here.href);
    const plain = url.origin + url.pathname;
    if (url.origin !== here.origin || done.has(plain)) return '';
    done.add(plain);
    try {
      const response = await get(plain);
      return response.ok ? await response.text() : '';
    } catch {
      return ''; // offline: the page loads the normal way
    }
  };
  for (const link of document.querySelectorAll('header a[href*=".html"], nav a[href*=".html"]')) {
    const html = await fetchOnce(link.href);
    const scripts = [...html.matchAll(/<link rel="modulepreload" href="(js\/[^"]+)"/g)].map((m) => m[1]);
    await Promise.all(scripts.map(fetchOnce));
  }
}
