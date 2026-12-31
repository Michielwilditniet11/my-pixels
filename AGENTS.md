# My Pixels: notes for coding agents

Pixel-art habit tracker. An installable web app that works offline, with no account, server or tracking.
Plain HTML, CSS and JavaScript modules. There is no framework, bundler or dependency, and it should stay that way.

`README.md` explains how to run it, put it on a phone and find each file.

## Commands

- `npm start`: run it at http://localhost:4173
- `npm test`: unit tests for `js/core.js`
- `npm run assets`: redraw the font and app icons

## Rules

- **Raise the number in `V` at the top of `sw.js` after changing any app file.** Otherwise phones keep the old copy.
  Add new files to `FILES` in `sw.js` as well.
- `js/core.js` holds pure logic (dates, streaks, badges). Keep the page and storage out of it, and test every change to it.
- Everything a person enters stays on their device: habits and entries in localStorage, photos in IndexedDB.
  Never add analytics, a remote call or an account.
- Saved data must survive updates. A change to its shape goes through `migrate` in `js/core.js` and `clean` in `js/store.js`.
- Check screens at phone width first.
- This repository is public. Never commit real habits, journal text, photos or backups.
- GitHub Pages serves `main` from the root folder, so a push to `main` can go live.
