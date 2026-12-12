# Screenshot gallery

These captures show the application running with its original example notes.

## Interactive atlas

The graph connects note titles through wiki links. The selected note and its neighbouring connections are highlighted.

![Interactive atlas and selected note](screenshots/atlas.png)

## Notes library

Cards provide a readable view of notes, collections, and connection counts.

![Notes library](screenshots/notes.png)

## Spark lab

Two notes form an experiment brief that can be saved back into the atlas.

![Spark lab with an experiment brief](screenshots/spark.png)

## Focus space

A selected note anchors a 25-minute focus session.

![Focus session and note selector](screenshots/focus.png)

## Mobile layout

The graph and note panel stack vertically. Import and export controls appear below the workspace.

<img src="screenshots/mobile.png" alt="Constellation Studio on a 390-pixel mobile viewport" width="390">

## Refresh the captures

```sh
npx playwright install chromium
npm run screenshots
```

The script writes all five PNG files into this directory and uses a temporary production preview.
