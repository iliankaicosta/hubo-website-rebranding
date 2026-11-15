# HUBO Website Rebranding

Rebrand of the HUBO website. Developed from two places that sync through GitHub:
- Desktop: Claude Code inside VS Code on the owner's MacBook.
- Mobile: Claude chats (Claude app / claude.ai/code) working on this repo.

## Structure
- `src/` – the website (plain static HTML/CSS/JS; open `src/index.html` or run `python3 -m http.server -d src`)
- `src/css/styles.css` – design tokens live in `:root` (colors, fonts). Change the brand there first.
- `src/assets/images/` – site images
- `brand/` – brand guidelines, logos, source files (reference only, not served)
- `docs/` – notes, decisions, content drafts

## Rules
- Keep it simple: no build step or framework unless the owner asks.
- Mobile-first, responsive, accessible (alt text, contrast, semantic HTML).
- Use the CSS variables in `:root`; don't hardcode brand colors elsewhere.
- Small, focused commits with clear messages.

## Workflow (important for sync)
- `main` is the stable, deployable branch. Don't commit broken work to it.
- Mobile/cloud sessions work on a branch (`claude/<topic>`) and open a PR.
- Desktop: run `git pull` before starting, `git push` when done.
- Record decisions and open TODOs in `docs/NOTES.md` so any session can pick up context.
