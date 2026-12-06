# Oholio Docs

A simple word processor from Oholio by MJ Designs, for Windows and Mac. It works like Word: a start screen with
your recent documents, ribbon tabs (Home, Insert, Draw, Layout, References, Review, View), real pages, styles,
lists, tables, pictures, comments, find and replace, light and dark mode, and it opens and saves Word files.

**Download:** https://mjdesigns-dev.github.io/oholio-docs/

## How it's put together

- `src/` is the app itself: `shell.html` (markup), `app.css`, `app.js`, `logo.png` and `sprite.svg` (icons).
- `python3 build.py` turns `src/` into `app/index.html`, the page the desktop app opens.
  `app/vendor/` holds the two libraries it uses for Word files (JSZip and Mammoth), so it works offline.
- `main.js` and `preload.js` are the desktop shell (Electron): the window, menus, spelling suggestions,
  documents saved as files in the app's library folder, and updates.
- `docs/` is the download page (GitHub Pages, from the `docs` folder on `main`).

## Releasing a new version

1. Make the change in `src/` and run `python3 build.py`.
2. Raise `"version"` in `package.json` (for example 0.1.0 to 0.2.0).
3. Push to `main`. The **Build and release** workflow builds the Windows installer and the Mac disk image and
   publishes them on the Releases page as `v<version>`.

Every installed copy checks for a new release when it opens and every hour. A notice appears at the bottom right;
clicking **Update** downloads it with a progress bar, installs it and reopens Oholio Docs on the new version.

The app is not signed by Apple or Microsoft, so the first install asks for a confirmation once (the download page
explains the clicks). Updates after that install themselves.
