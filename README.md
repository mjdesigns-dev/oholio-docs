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
  reading and writing documents, printing and PDFs, opening .docx files from Finder or File Explorer, and updates.

## Documents are Word files

Every document is a real `.docx` that you save wherever you like (New document asks for a name and a folder
first). Word, Pages, Google Docs and LibreOffice open it like any Word file. Inside it, Oholio Docs also keeps its
own exact copy of the document (`customXml/item1.xml`, which Word ignores), so reopening the file here brings back
every detail. If the file was changed in another app since, Oholio Docs reads that app's version instead.
The installers register Oholio Docs as an app that opens `.docx` files.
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
