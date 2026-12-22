// A page is see-through while it loads (class "loading", set in its head), so you never see a half page.
// Every page calls this once its content is there.
export const showPage = (document) => document.documentElement.classList.remove('loading');
