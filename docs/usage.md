# Using Constellation Studio

## Write and connect

Select **New note**, give it a unique title, choose a collection, and write your content. Tags are comma-separated.

The renderer supports headings, bullet lists, bold text, inline code, and wiki links.

```md
# A small experiment

Build one interaction that makes this idea tangible.

- Sketch the input.
- Build the feedback.
- Record what you learned.

Connect it to [[Graph thinking]] and [[Small bets, real feedback]].
```

A matching note title creates a navigable connection. Titles match without case sensitivity. A missing note appears as an unresolved reference.

Renaming a note updates incoming wiki links. Deleting a note requires confirmation, and references to it become unresolved.

## Explore the atlas

Click a node to read its note. Drag a node to rearrange the map, or drag empty space to pan. Scroll or use the toolbar to zoom. The fit control restores the initial arrangement.

Pause the animated particles with the toolbar control. Reduced-motion preferences disable the animated effects.

The keyboard-accessible note selector provides another way to choose a graph node. **All notes** offers a searchable card view.

Press `/` to focus search. Search matches titles, content, and tags. Collection buttons filter the current view.

## Import and back up

Use **Import your notes** on desktop or **Import notes** below the workspace on mobile.

Markdown files use their filenames as note titles. Import up to 100 files at once, each smaller than 2 MB. Note bodies support up to 200,000 characters. An atlas supports up to 2,000 notes.

Imports validate the complete batch before changing notes. Duplicate Markdown titles and conflicting JSON note content produce an error. Rename the conflicting note or file before trying again.

**Export atlas** downloads a JSON backup containing every note. Import it into another browser or installation to merge the notes there. **Export .md** downloads the currently selected note.

Browser storage is tied to the current address. Different hosts or ports use different storage. Keep an exported backup before clearing site data or changing where the app runs.

## Spark lab

Choose two different notes and select **Find a spark**, or use **Surprise me** to select a pair.

The local template combines source excerpts with prompts for a small prototype and a success criterion. **Keep this spark** saves the brief as a new note linked to both sources.

## Focus space

Choose a note and start a 25-minute session. The timer uses a stored deadline, so navigating away from the view preserves the countdown.

Pause to store the remaining time. Reset starts a fresh 25-minute session. **Capture a thought** opens the editor with a link to the selected note.

A session completed while the page was closed is counted when the app next opens. Keep one tab active when using the timer across sessions.
