# My Pixels

A personal pixel habit tracker that installs on your phone and works without internet.
No account, no ads, no tracking. All data stays on the device it is entered on.

## Try it on this computer

    npm start

Then open http://localhost:4173

## Put it on your phone (GitHub Pages)

1. Put these files in a GitHub repository.
2. In the repository: Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.
3. Open the address it gives you in Chrome on your phone, then menu > Add to Home screen > Install.

On a free GitHub plan the repository has to be public. That shows the app's code, never your habits or journal.

## After changing a file

Raise the number in `V` at the top of `sw.js`, or phones keep using the old copy.

## Where things are

- `js/core.js`: streaks, strength, badges and dates (tested: `npm test`)
- `js/art.js`: icons, pet, outfits and badges
- `js/habits.js`, `left.js`, `journal.js`, `analytics.js`, `settings.js`: one per screen
- `js/stoic.js`: the daily Marcus Aurelius texts (George Long's 1862 translation, public domain)
- `tools/`: draws the font and app icons (`npm run assets`)
