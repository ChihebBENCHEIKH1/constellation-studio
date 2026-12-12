# Architecture

Constellation Studio is a single-page TypeScript application. Vite serves development assets and creates the static production bundle.

## Modules

| Module                         | Responsibility                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `src/domain/notes.ts`          | Note and collection types, wiki-link extraction, validation of imported notes                          |
| `src/content/starter-notes.ts` | Thirteen original notes used when browser storage has no atlas                                         |
| `src/visualization/atlas.ts`   | Canvas rendering, graph links, hit testing, node dragging, panning, zoom, animation                    |
| `src/styles/main.css`          | Desktop and mobile layout, colour system, typography, reduced-motion treatment                         |
| `src/main.ts`                  | Views, event handling, Markdown rendering, local persistence, imports, exports, Spark lab, focus timer |

## Notes and links

A note contains an identifier, title, Markdown body, collection, tags, and update timestamp.

Wiki links resolve against titles without case sensitivity. Renaming a note rewrites matching incoming links. The graph caches resolved, deduplicated edges when a view is created. Each animation frame draws the existing edge and position data.

The side panel shows outgoing links and backlinks. The header link count totals resolved wiki-link occurrences. Repeated and reciprocal references can share a single drawn edge.

The graph uses an initial orbital arrangement. Dragged positions belong to the current view and reset when the graph is recreated.

## State and persistence

| Storage key              | Content                                                    |
| ------------------------ | ---------------------------------------------------------- |
| `constellation.v1`       | Array of notes                                             |
| `constellation.focus.v1` | Focus deadline, remaining seconds, completed session count |

Views render from application state. Note mutations are written to `localStorage`. If a save fails, the app keeps the in-memory state and asks the user to export it.

There is no cross-tab merge protocol. Simultaneous edits in multiple tabs can overwrite browser storage. Export important notes and use one editing tab.

## Rendering and input handling

Note text is HTML-escaped before the supported Markdown syntax is rendered. Imported notes are validated for shape, identifiers, title uniqueness, collection membership, and length constraints.

An import first stages and validates the complete batch. Only a valid batch reaches application state. JSON backups merge compatible notes and report content conflicts.

## Idea briefs and focus sessions

Spark lab uses excerpts from two selected notes and a fixed experiment template. The resulting note preserves links to both sources.

The focus timer derives remaining seconds from a stored deadline. Pausing stores remaining time. A completed deadline increments the local session count once when processed.

## Verification

`npm run build` checks application types and generates the bundle. `npm test` uses isolated Playwright browser contexts to exercise the main workflows.

`npm run screenshots` starts a temporary preview of the compiled bundle and captures the documented views. The screenshot browser uses fresh example content.

## Current constraints

Storage quotas depend on the browser. Large atlases create more visual density and rendering work. Spark lab, import, and search run locally. Search uses text matching. Google Fonts requests are optional to the layout because the CSS includes local font fallbacks.
