# McKee's Palms website

Website for a wholesale palm, bamboo and cycad nursery in La Puente, California.

## Save points (git)

The owner has never used git. Handle every git command for them and explain things in plain English.

- After each change that works, make a new save point (commit) with a short plain-English note. Check that it works first.
- Never save passwords, API keys or big junk folders like `node_modules`. Check what is about to be saved, and keep `.gitignore` up to date.
- If they say "undo that", take the project back to the last good save point. Prefer `git revert`, which keeps the history.
- Check with them before deleting anything, including unsaved changes, files git isn't tracking, and old save points.
- The backup is on GitHub at `jasonwrk23-gif/McKee-s-Palms`, which is public. Upload each new save point there (`git push origin main`), and never put private or customer details in it. Tags can't be uploaded from a cloud session, so list named versions below.
- Don't send the project anywhere else online unless they ask.

## How the site is built

- Edit the files in `src/`. Don't edit `index.html` by hand: `node build.js` makes it from `src/` (needs `npm i esbuild`).
- `3d/` turns a visitor's photo into a 3D model on their own device. It loads only when they add a photo, and needs a web server, so it doesn't work when `index.html` is opened as a file.
- `original.html` is the owner's first version. Keep it.
- The phone number in `src/app.js` is a placeholder. The email there isn't confirmed.

## Named versions the owner can come back to

- `public-site-2026-12-27` (save point `83e20e6`): exact copy of the owner's live public page (the one with the 3D simulator page) as it was on December 27, 2026. The files are in `saved-versions/public-site-2026-12-27/`. Never edit that folder: copy it somewhere else to work on it.
- `our-build-2026-12-27` (save point `e572e72`): the version in `src/`, with the sharper plant photos.
- If they ask to go back to one, save the current state first, then check with them before replacing the live page.

## The Yard Book

- `yard-book/` holds the program files of "McKee's Yard Book", the owner's private inventory page (artifact `7ce8517a-deb7-4d6f-a1f5-b17b2e431a4d`). Keep it in step with the live page: save it here after every change.
- Its data (plants, jobs, customers, inquiries) lives in the page's own private database. Never put customer details in git.

## The hosted version (website and Yard Book connected)

- `hosted/` and `wrangler.jsonc` are for Cloudflare: `hosted/public/` is the website, `hosted/public/yard/` is the Yard Book, and `hosted/worker.js` takes inquiries, reports stock and guards the Yard Book. It started from the live site of December 27, 2026, plus the sharper photos.
- The Yard Book password is a Cloudflare secret called `YARD_PASSWORD` (10 characters or more). Never write it in a file or in chat.
- Test here with `npx wrangler dev` before each save point. If connected to Cloudflare, every upload to GitHub's `main` updates the real site.
- The simulator's photo reading and chat helper need Claude, so they fall back to simpler behavior here.
- Full check: `npm install`, then `npm test` (about 1 to 2 minutes; needs Playwright with Chromium). It runs a private copy of the site, never the real one: 15 made-up customers (carts, 3D designs, questions) and two phones changing stock at once. Run it before each save point that touches `hosted/`.
