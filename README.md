# Constellation Studio

An interactive workspace for connecting notes, exploring ideas, and turning a thought into a small experiment.

Built with TypeScript, Canvas 2D, and Vite. Notes stay in your browser, with portable Markdown and JSON exports.

![Constellation Studio showing an interactive atlas beside an editable note](docs/screenshots/atlas.png)

## What you can do

- **Explore your atlas.** Follow links, move notes, pan across the canvas, and zoom into a connection.
- **Write connected notes.** Use Markdown and `[[note titles]]`. Incoming links update when you rename a note.
- **Find a thought.** Search titles, note content, and tags, or filter by collection.
- **Mix ideas in Spark lab.** Combine two notes into a template-based experiment brief and save it with source links.
- **Focus for 25 minutes.** Pause and resume a session, then capture a thought linked to your chosen note.
- **Keep a portable copy.** Import Markdown, merge an atlas backup, or export individual notes and the complete atlas.

Thirteen editable example notes make the workspace explorable on first launch.

## Quick start

Use Node.js 20.19 or later and npm.

```sh
git clone https://github.com/ChihebBENCHEIKH1/constellation-studio.git
cd constellation-studio
npm ci
npm run dev
```

Open [localhost on port 5188](http://127.0.0.1:5188).

```sh
npm run build
npm run preview
```

The production preview runs on [localhost on port 4198](http://127.0.0.1:4198).

## A spark becomes a project

Choose two notes, review the suggested experiment, and keep the brief in your atlas. The saved brief links back to both sources.

![Spark lab combining two notes into a project experiment](docs/screenshots/spark.png)

Spark lab assembles your note excerpts into an explicit local template. Its output is a starting point for your judgment.

## Project structure

```text
constellation-studio/
├── src/
│   ├── content/
│   │   └── starter-notes.ts     # Original example content
│   ├── domain/
│   │   └── notes.ts             # Note types, link parsing, import validation
│   ├── styles/
│   │   └── main.css             # Responsive visual system
│   ├── visualization/
│   │   └── atlas.ts             # Canvas graph and pointer interactions
│   └── main.ts                  # Application views, persistence, import/export, timer
├── tests/
│   └── workspace.spec.ts        # Browser acceptance tests
├── scripts/
│   └── capture-screenshots.mjs  # Captures the running production build
├── docs/
│   ├── screenshots/            # Actual desktop and mobile captures
│   ├── usage.md
│   ├── architecture.md
│   └── gallery.md
├── index.html
├── playwright.config.ts
├── package.json
└── tsconfig.json
```

## Documentation

- [Usage guide](docs/usage.md) covers note links, importing, backups, and focus sessions.
- [Architecture](docs/architecture.md) explains state, rendering, storage, and implementation limits.
- [Screenshot gallery](docs/gallery.md) shows the atlas, library, Spark lab, focus space, and mobile layout.

## Verification

Install the browser once, then run the acceptance tests.

```sh
npx playwright install chromium
npm test
```

The eight tests exercise note persistence, safe Markdown rendering, link updates, atomic imports, backup restoration, saved sparks, focus sessions, mobile layouts, and an empty workspace.

To use an existing Google Chrome installation, set `PLAYWRIGHT_CHANNEL=chrome` when running the tests or screenshot command.

```sh
npm run screenshots
```

The screenshot script builds the app, serves a temporary production preview, captures five views, and closes its browser and server.

## Data and current scope

Notes and focus state are stored in `localStorage` for the current browser and origin. Clearing site data removes them. Export important work.

The current version provides a personal workspace with manual backups. Collaboration, automatic device synchronization, semantic search, and language-model generation are possible future work.

Google Fonts supplies the interface fonts, with local fallbacks. Note content is processed in the browser.

## Inspiration

The project grew from linked-note practices in [Kepano’s Obsidian vault](https://github.com/kepano/kepano-obsidian), discovered through [a post by @rvaniaaaa](https://x.com/rvaniaaaa/status/2131729676854874304). The implementation, interface, and sample notes were created for Constellation Studio.
